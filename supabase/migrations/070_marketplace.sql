-- =============================================================================
-- 070 — Marketplace „Zlecenia i usługi”
--
-- Odpal PO 069. Idempotentna. Słownik: GLOSSARY.md, decyzja o pieniądzach:
-- docs/adr/0001-marketplace-stripe-connect.md, reguły: docs/marketplace.md.
--
-- ZASTĘPUJE pierwszą wersję marketplace'u z gałęzi `feature/founder-tools`
-- (055, 064, 068 — zlecenia zespołów bez płatności). Sekcja 0 usuwa jej
-- tabele, funkcje i widoki, jeśli są w bazie; zostają `market_bans`
-- (ten sam kształt) i ogólne `content_reports` (role, profile). Dane tamtej
-- wersji NIE są przenoszone — były testowe (ustalenie z 2026-12-08).
--
-- Co jest w środku:
--   0. Sprzątanie po pierwszej wersji.
--   1. Moderatorzy platformy (`platform_moderators`) — wzór z 053.
--   2. Ustawienia (`market_settings`): tryb płatności, prowizja, limity, terminy.
--   3. Konta wypłat osób i zespołów.
--   4. Ogłoszenia (zlecenia i usługi), zapytania, oferty.
--   5. Zamówienia, ich oś zdarzeń, spory, opinie, zgłoszenia ogłoszeń.
--   6. Widoki dla obcych: karty ogłoszeń, nazwy stron, opinie.
--   7. Funkcje — JEDYNA droga zapisu. Tabele mają wyłącznie polityki SELECT.
--   8. Zegar (`market_tick`): wygasanie, przypomnienia, automatyczna akceptacja.
--   9. Funkcje systemowe dla webhooka i crona (tylko `service_role`).
--  10. Pliki: `market-files` (prywatne, oddania) i `market-portfolio` (obrazy).
--  11. Usuwanie: konto i startup nie znikną w trakcie opłaconego zamówienia.
--
-- Kwoty są w groszach (integer). Waluta: wyłącznie PLN.
--
-- TRYB PŁATNOŚCI (`market_settings.payments_mode`) ustawia się wyłącznie tutaj
-- albo w SQL Editorze:
--   'off'    — marketplace nie istnieje (menu, adresy) — domyślnie;
--   'mock'   — pełny przepływ z symulowaną płatnością i wypłatą (testy);
--   'stripe' — Stripe Connect; aplikacja potrzebuje kluczy (docs/marketplace.md).
--
--   update public.market_settings set payments_mode = 'mock';
--
-- Moderatora dopisuje się ręcznie, jak testera:
--   insert into public.platform_moderators (email, note)
--   values ('ktos@example.com', 'spory marketplace') on conflict do nothing;
-- =============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 0. Sprzątanie po pierwszej wersji (055/064/068 z `feature/founder-tools`)
-- ---------------------------------------------------------------------------
-- Rozpoznajemy ją po `market_listings` bez kolumny `kind`. Przy ponownym
-- odpaleniu 070 tabela ma już `kind`, więc tabele zostają nietknięte.
-- Funkcje tamtej wersji mają inne nazwy niż nasze — kasujemy je zawsze.

do $$
declare
  fn record;
begin
  if to_regclass('public.market_listings') is not null and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'market_listings' and column_name = 'kind'
  ) then
    drop view if exists public.public_market_listings cascade;
    drop view if exists public.public_market_reviews cascade;
    drop table if exists public.market_reviews cascade;
    drop table if exists public.market_listing_skills cascade;
    drop table if exists public.market_offers cascade;
    drop table if exists public.market_listings cascade;
    -- Powiadomienia prowadziły do zleceń, których już nie ma.
    delete from public.notifications where kind like 'market\_%';
    raise notice '070: usunięto pierwszą wersję marketplace (055/064/068)';
  end if;

  for fn in
    select p.oid::regprocedure as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'market_listing_touch', 'market_offer_guard', 'respond_market_offer',
        'notify_market_offer', 'is_market_contractor', 'market_work_guard',
        'deliver_market_work', 'respond_market_delivery', 'leave_market_review',
        'notify_market_work', 'notify_market_review', 'auto_accept_market_deliveries',
        'market_listing_ban_guard'
      )
  loop
    execute format('drop function if exists %s cascade', fn.sig);
  end loop;

  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'vairo-market-auto-accept';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 1. Moderatorzy
-- ---------------------------------------------------------------------------
-- Moderator to NIE rola w zespole i NIE tester. Lista bez polityk RLS —
-- nikt jej nie odczyta ani nie zmieni z aplikacji.

create table if not exists public.platform_moderators (
  email    text primary key,
  note     text,
  added_at timestamptz not null default now(),
  constraint platform_moderators_email_lower check (email = lower(trim(email)))
);

alter table public.platform_moderators enable row level security;
revoke all on public.platform_moderators from anon, authenticated;

create or replace function public.is_platform_moderator()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.platform_moderators m
    join auth.users u on lower(u.email) = m.email
    where u.id = auth.uid()
  );
$$;

revoke all on function public.is_platform_moderator() from public;
grant execute on function public.is_platform_moderator() to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Ustawienia — jeden wiersz
-- ---------------------------------------------------------------------------

create table if not exists public.market_settings (
  id                  boolean primary key default true,
  payments_mode       text not null default 'off',
  -- Prowizja Vairo w punktach bazowych (100 = 1%). Potrącana z wypłaty.
  commission_bps      integer not null default 0,
  -- Szacunek opłaty Stripe pokazywany przy ofercie („ok.”). Prawdziwą
  -- opłatę zapisuje webhook po płatności.
  fee_estimate_bps    integer not null default 150,
  fee_estimate_fixed  integer not null default 100,
  min_amount          integer not null default 5000,
  max_amount          integer not null default 2000000,
  auto_accept_days    integer not null default 7,
  late_cancel_days    integer not null default 3,
  review_days         integer not null default 14,
  -- Ostatni przebieg zegara wołanego przy wejściu na marketplace
  -- (`market_tick_light`) — żeby każde wejście nie liczyło wszystkiego od nowa.
  last_tick_at        timestamptz,
  updated_at          timestamptz not null default now(),
  constraint market_settings_singleton check (id),
  constraint market_settings_mode check (payments_mode in ('off', 'mock', 'stripe')),
  constraint market_settings_commission check (commission_bps between 0 and 5000),
  constraint market_settings_amounts check (min_amount > 0 and max_amount >= min_amount)
);

insert into public.market_settings (id) values (true) on conflict (id) do nothing;

alter table public.market_settings enable row level security;
revoke all on public.market_settings from anon, authenticated;
grant select on public.market_settings to authenticated;

drop policy if exists market_settings_read on public.market_settings;
create policy market_settings_read on public.market_settings
  for select to authenticated using (true);

create or replace function public.market_mode()
returns text
language sql stable security definer
set search_path = public
as $$
  select coalesce((select payments_mode from public.market_settings where id), 'off');
$$;

revoke all on function public.market_mode() from public;
grant execute on function public.market_mode() to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Konta wypłat
-- ---------------------------------------------------------------------------
-- Osoba: własne konto (Stripe Express albo symulowane w trybie 'mock').
-- Zespół: wskazanie JEDNEJ osoby (Founder/Admin) z gotowym kontem — zespoły
-- na wczesnym etapie zwykle nie mają spółki.

create table if not exists public.market_payout_accounts (
  profile_id  uuid primary key references public.profiles (id) on delete cascade,
  provider    text not null,
  account_ref text,
  ready       boolean not null default false,
  updated_at  timestamptz not null default now(),
  constraint market_payout_provider check (provider in ('mock', 'stripe'))
);

alter table public.market_payout_accounts enable row level security;
revoke all on public.market_payout_accounts from anon, authenticated;
grant select on public.market_payout_accounts to authenticated;

drop policy if exists market_payout_own on public.market_payout_accounts;
create policy market_payout_own on public.market_payout_accounts
  for select to authenticated using (profile_id = auth.uid());

create table if not exists public.market_team_payouts (
  startup_id uuid primary key references public.startups (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  updated_at timestamptz not null default now()
);

alter table public.market_team_payouts enable row level security;
revoke all on public.market_team_payouts from anon, authenticated;
grant select on public.market_team_payouts to authenticated;

drop policy if exists market_team_payouts_members on public.market_team_payouts;
create policy market_team_payouts_members on public.market_team_payouts
  for select to authenticated using (public.is_startup_member(startup_id));

-- Kto dostaje pieniądze w imieniu strony: osoba albo wskazany członek zespołu.
create or replace function public.market_payee(p_profile uuid, p_startup uuid)
returns uuid
language sql stable security definer
set search_path = public
as $$
  select case
    when p_startup is null then p_profile
    else (
      select tp.profile_id from public.market_team_payouts tp
      join public.startup_members m
        on m.startup_id = tp.startup_id and m.profile_id = tp.profile_id
       and m.role in ('founder', 'admin')
      where tp.startup_id = p_startup
    )
  end;
$$;

create or replace function public.market_payee_ready(p_profile uuid, p_startup uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select coalesce((
    select a.ready from public.market_payout_accounts a
    where a.profile_id = public.market_payee(p_profile, p_startup)
      and a.provider = case public.market_mode() when 'stripe' then 'stripe' else 'mock' end
  ), false);
$$;

revoke all on function public.market_payee(uuid, uuid) from public;
revoke all on function public.market_payee_ready(uuid, uuid) from public;
grant execute on function public.market_payee_ready(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Ogłoszenia, zapytania, oferty
-- ---------------------------------------------------------------------------

create table if not exists public.market_listings (
  id             uuid primary key default gen_random_uuid(),
  kind           text not null,
  author_id      uuid not null references public.profiles (id) on delete cascade,
  -- W imieniu zespołu (Founder/Admin). NULL = osoba prywatnie.
  startup_id     uuid references public.startups (id) on delete cascade,
  title          text not null,
  description    text not null,
  category       text not null,
  skills         text[] not null default '{}',
  -- Zlecenie: budżet. Usługa: cena „od”.
  budget_kind    text,
  budget_min     integer,
  budget_max     integer,
  price_from     integer,
  -- Zlecenie: termin realizacji (opcjonalny). Usługa: typowy czas w dniach.
  due_date       date,
  delivery_days  integer,
  first_gig      boolean not null default false,
  -- Poprawki w cenie (wzór Fiverr). Po ich wykorzystaniu zostaje akceptacja
  -- albo spór. Przechodzi do zamówienia w chwili przyjęcia oferty.
  revisions_included integer not null default 2,
  -- „Bez wynagrodzenia” (np. za portfolio) — tylko zlecenie, jawna etykieta.
  -- Kolumna wyliczana, bo panel wyników (069) liczy po niej.
  is_unpaid      boolean generated always as (coalesce(budget_kind = 'unpaid', false)) stored,
  portfolio_links  text[] not null default '{}',
  portfolio_images text[] not null default '{}',
  status         text not null default 'open',
  expires_at     timestamptz,
  hidden_reason  text,
  hidden_at      timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint market_listing_kind check (kind in ('job', 'service')),
  constraint market_listing_status check (status in ('open', 'paused', 'closed', 'hidden')),
  constraint market_listing_title check (char_length(trim(title)) between 5 and 120),
  constraint market_listing_description check (char_length(trim(description)) between 20 and 4000),
  constraint market_listing_category check (category in (
    'web', 'dev', 'design', 'marketing', 'media', 'legal', 'pitch', 'research'
  )),
  constraint market_listing_skills check (cardinality(skills) <= 10),
  constraint market_listing_budget_kind check (
    budget_kind is null or budget_kind in ('fixed', 'range', 'negotiable', 'unpaid')
  ),
  constraint market_listing_unpaid_job check (budget_kind is distinct from 'unpaid' or kind = 'job'),
  constraint market_listing_revisions check (revisions_included between 0 and 10),
  constraint market_listing_portfolio check (
    cardinality(portfolio_links) <= 5 and cardinality(portfolio_images) <= 5
  ),
  constraint market_listing_delivery check (delivery_days is null or delivery_days between 1 and 365)
);

create index if not exists market_listings_open_idx
  on public.market_listings (kind, status, created_at desc);
create index if not exists market_listings_author_idx on public.market_listings (author_id);
create index if not exists market_listings_startup_idx on public.market_listings (startup_id);

create table if not exists public.market_inquiries (
  id          uuid primary key default gen_random_uuid(),
  listing_id  uuid not null references public.market_listings (id) on delete cascade,
  buyer_id    uuid not null references public.profiles (id) on delete cascade,
  buyer_startup_id uuid references public.startups (id) on delete cascade,
  message     text not null,
  status      text not null default 'pending',
  decline_reason text,
  created_at  timestamptz not null default now(),
  responded_at timestamptz,
  constraint market_inquiry_status check (status in ('pending', 'offered', 'declined', 'withdrawn')),
  constraint market_inquiry_message check (char_length(trim(message)) between 20 and 2000)
);

create index if not exists market_inquiries_listing_idx on public.market_inquiries (listing_id);
create index if not exists market_inquiries_buyer_idx on public.market_inquiries (buyer_id);

create table if not exists public.market_offers (
  id          uuid primary key default gen_random_uuid(),
  listing_id  uuid not null references public.market_listings (id) on delete cascade,
  inquiry_id  uuid references public.market_inquiries (id) on delete cascade,
  seller_id   uuid not null references public.profiles (id) on delete cascade,
  seller_startup_id uuid references public.startups (id) on delete cascade,
  -- Strona kupująca jest zapisana w ofercie, żeby RLS nie musiał zgadywać
  -- (zlecenie: autor ogłoszenia; usługa: autor zapytania).
  buyer_id    uuid not null references public.profiles (id) on delete cascade,
  buyer_startup_id uuid references public.startups (id) on delete cascade,
  amount      integer not null,
  days        integer not null,
  message     text not null,
  status      text not null default 'pending',
  created_at  timestamptz not null default now(),
  responded_at timestamptz,
  constraint market_offer_status check (status in ('pending', 'accepted', 'rejected', 'withdrawn')),
  constraint market_offer_days check (days between 1 and 365),
  constraint market_offer_message check (char_length(trim(message)) between 20 and 2000),
  -- 0 wyłącznie przy zleceniu „Bez wynagrodzenia” (pilnuje market_send_offer).
  constraint market_offer_amount check (amount >= 0)
);

create index if not exists market_offers_listing_idx on public.market_offers (listing_id, status);
create index if not exists market_offers_seller_idx on public.market_offers (seller_id);
create index if not exists market_offers_buyer_idx on public.market_offers (buyer_id);

-- ---------------------------------------------------------------------------
-- 5. Zamówienia
-- ---------------------------------------------------------------------------
-- Klucze do profili i startupów: `set null`. Zakończone zamówienie zostaje
-- u drugiej strony jako ślad płatności („Konto usunięte”). Zamówienia W TOKU
-- nie da się w ten sposób osierocić — pilnuje tego sekcja 11.

create table if not exists public.market_orders (
  id               uuid primary key default gen_random_uuid(),
  offer_id         uuid unique references public.market_offers (id) on delete set null,
  listing_id       uuid references public.market_listings (id) on delete set null,
  listing_kind     text not null,
  title            text not null,
  brief            text not null,
  offer_message    text not null,
  buyer_id         uuid references public.profiles (id) on delete set null,
  buyer_startup_id uuid references public.startups (id) on delete set null,
  seller_id        uuid references public.profiles (id) on delete set null,
  seller_startup_id uuid references public.startups (id) on delete set null,
  payout_profile_id uuid references public.profiles (id) on delete set null,
  amount           integer not null,
  days             integer not null,
  revisions_included integer not null default 2,
  revisions_used   integer not null default 0,
  commission_bps   integer not null default 0,
  fee_amount       integer not null default 0,
  status           text not null default 'awaiting_payment',
  payment_provider text not null,
  checkout_ref     text,
  payment_ref      text,
  paid_at          timestamptz,
  due_at           timestamptz,
  delivered_at     timestamptz,
  completed_at     timestamptz,
  completion_kind  text,
  cancelled_at     timestamptz,
  refunded_at      timestamptz,
  cancel_requested_by uuid references public.profiles (id) on delete set null,
  reminder_level   integer not null default 0,
  payout_status    text not null default 'none',
  payout_amount    integer,
  payout_ref       text,
  payout_at        timestamptz,
  payout_error     text,
  refund_status    text not null default 'none',
  refund_ref       text,
  refund_error     text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint market_order_status check (status in (
    'awaiting_payment', 'in_progress', 'delivered', 'disputed',
    'completed', 'refunded', 'cancelled'
  )),
  constraint market_order_completion check (
    completion_kind is null or completion_kind in ('buyer', 'auto', 'moderator')
  ),
  constraint market_order_payout check (payout_status in ('none', 'pending', 'paid', 'failed')),
  constraint market_order_refund check (refund_status in ('none', 'pending', 'done', 'failed')),
  -- 'none' = zlecenie „Bez wynagrodzenia”: bez płatności, wypłaty i sporu.
  constraint market_order_provider check (payment_provider in ('mock', 'stripe', 'none'))
);

create index if not exists market_orders_buyer_idx on public.market_orders (buyer_id);
create index if not exists market_orders_seller_idx on public.market_orders (seller_id);
create index if not exists market_orders_buyer_team_idx on public.market_orders (buyer_startup_id);
create index if not exists market_orders_seller_team_idx on public.market_orders (seller_startup_id);
create index if not exists market_orders_status_idx on public.market_orders (status);

create table if not exists public.market_order_events (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references public.market_orders (id) on delete cascade,
  actor_id   uuid references public.profiles (id) on delete set null,
  kind       text not null,
  body       text,
  links      text[] not null default '{}',
  -- [{ "path": "...", "name": "...", "size": 123 }]
  files      jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  constraint market_event_kind check (kind in (
    'paid', 'started', 'message', 'delivery', 'revision', 'accepted', 'auto_accepted',
    'dispute_opened', 'resolution_scope', 'resolution_release', 'resolution_refund',
    'cancel_requested', 'cancel_declined', 'cancelled', 'late_cancelled',
    'payout_sent', 'refund_sent'
  )),
  constraint market_event_body check (body is null or char_length(body) <= 4000),
  constraint market_event_links check (cardinality(links) <= 10)
);

create index if not exists market_order_events_order_idx
  on public.market_order_events (order_id, created_at);

create table if not exists public.market_disputes (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.market_orders (id) on delete cascade,
  opened_by    uuid references public.profiles (id) on delete set null,
  reason       text not null,
  status       text not null default 'open',
  resolution   text,
  resolution_note text,
  resolved_by  uuid references public.profiles (id) on delete set null,
  opened_at    timestamptz not null default now(),
  resolved_at  timestamptz,
  constraint market_dispute_status check (status in ('open', 'resolved')),
  constraint market_dispute_resolution check (
    resolution is null or resolution in ('scope', 'release', 'refund')
  ),
  constraint market_dispute_reason check (char_length(trim(reason)) between 20 and 2000)
);

create unique index if not exists market_disputes_one_open
  on public.market_disputes (order_id) where status = 'open';

-- Opinie wystawiają OBIE strony (ustalenie z 2026-12-08, wzór z pierwszej
-- wersji): `direction` mówi, kto pisze — 'buyer' o wykonawcy, 'seller'
-- o zamawiającym. Są „ślepe”: druga strona i obcy widzą je dopiero, gdy
-- obie strony wystawiły opinię albo minęło `review_days` od zakończenia.
-- Inaczej druga opinia byłaby odpowiedzią na pierwszą. Wyjście na zewnątrz:
-- wyłącznie widok `market_review_feed`.
create table if not exists public.market_reviews (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references public.market_orders (id) on delete cascade,
  direction  text not null,
  author_id  uuid references public.profiles (id) on delete set null,
  author_startup_id uuid references public.startups (id) on delete set null,
  subject_id uuid references public.profiles (id) on delete set null,
  subject_startup_id uuid references public.startups (id) on delete set null,
  rating     integer not null,
  body       text,
  created_at timestamptz not null default now(),
  constraint market_review_direction check (direction in ('buyer', 'seller')),
  constraint market_review_rating check (rating between 1 and 5),
  constraint market_review_body check (body is null or char_length(body) <= 1000)
);

create unique index if not exists market_reviews_once on public.market_reviews (order_id, direction);
create index if not exists market_reviews_subject_idx on public.market_reviews (subject_id);
create index if not exists market_reviews_subject_team_idx on public.market_reviews (subject_startup_id);

create table if not exists public.market_reports (
  id          uuid primary key default gen_random_uuid(),
  listing_id  uuid not null references public.market_listings (id) on delete cascade,
  -- Zgłoszona oferta (widzi ją tylko strona, do której trafiła). NULL = ogłoszenie.
  offer_id    uuid references public.market_offers (id) on delete cascade,
  reporter_id uuid references public.profiles (id) on delete set null,
  reason      text not null,
  status      text not null default 'open',
  resolution  text,
  resolved_by uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  resolved_at timestamptz,
  constraint market_report_status check (status in ('open', 'resolved')),
  constraint market_report_resolution check (resolution is null or resolution in ('hidden', 'dismissed')),
  constraint market_report_reason check (char_length(trim(reason)) between 10 and 1000)
);

create unique index if not exists market_reports_once
  on public.market_reports (listing_id, reporter_id) where status = 'open' and offer_id is null;
create unique index if not exists market_reports_offer_once
  on public.market_reports (offer_id, reporter_id) where status = 'open' and offer_id is not null;

-- Blokada konta w marketplace (moderacja). Ten sam kształt co w pierwszej
-- wersji (068), więc istniejące wpisy zostają. Bez polityk — czytają
-- i piszą wyłącznie funkcje security definer.
create table if not exists public.market_bans (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  reason     text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.market_bans enable row level security;
revoke all on public.market_bans from anon, authenticated;

create or replace function public.is_market_banned(p_profile_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.market_bans where profile_id = p_profile_id);
$$;

revoke all on function public.is_market_banned(uuid) from public;
grant execute on function public.is_market_banned(uuid) to authenticated;

-- Kolejka maili. Treść składa aplikacja (w języku odbiorcy); baza zapisuje
-- tylko, że zdarzenie zasługuje na maila. Wysyła cron z kluczem serwisowym.
create table if not exists public.market_email_outbox (
  id         uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  kind       text not null,
  order_id   uuid references public.market_orders (id) on delete cascade,
  created_at timestamptz not null default now(),
  sent_at    timestamptz,
  attempts   integer not null default 0,
  last_error text
);

create index if not exists market_email_outbox_due
  on public.market_email_outbox (created_at) where sent_at is null;

-- Rozmowa „w sprawie zlecenia X” (przycisk „Napisz” przy ofercie).
alter table public.conversations
  add column if not exists market_listing_id uuid
  references public.market_listings (id) on delete set null;

-- ---------------------------------------------------------------------------
-- 6. Uprawnienia: helpery i polityki SELECT
-- ---------------------------------------------------------------------------

-- Czy zalogowana osoba może DZIAŁAĆ w imieniu strony (osoba albo zespół).
create or replace function public.market_can_act(p_profile uuid, p_startup uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select case
    when p_startup is null then p_profile = auth.uid()
    else coalesce(public.startup_role(p_startup) in ('founder', 'admin'), false)
  end;
$$;

-- Czy zalogowana osoba WIDZI sprawy strony (zespół: każdy członek, także Member).
create or replace function public.market_is_side(p_profile uuid, p_startup uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select case
    when p_startup is null then p_profile = auth.uid()
    else public.is_startup_member(p_startup)
  end;
$$;

create or replace function public.market_is_order_party(p_order_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.market_orders o
    where o.id = p_order_id
      and (public.market_is_side(o.buyer_id, o.buyer_startup_id)
        or public.market_is_side(o.seller_id, o.seller_startup_id))
  );
$$;

-- Moderacja widzi zamówienie WYŁĄCZNIE, gdy ktoś otworzył w nim spór.
create or replace function public.market_moderator_can_see(p_order_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select public.is_platform_moderator()
     and exists (select 1 from public.market_disputes d where d.order_id = p_order_id);
$$;

revoke all on function public.market_can_act(uuid, uuid) from public;
revoke all on function public.market_is_side(uuid, uuid) from public;
revoke all on function public.market_is_order_party(uuid) from public;
revoke all on function public.market_moderator_can_see(uuid) from public;
grant execute on function public.market_can_act(uuid, uuid) to authenticated;
grant execute on function public.market_is_side(uuid, uuid) to authenticated;
grant execute on function public.market_is_order_party(uuid) to authenticated;
grant execute on function public.market_moderator_can_see(uuid) to authenticated;

alter table public.market_listings enable row level security;
alter table public.market_inquiries enable row level security;
alter table public.market_offers enable row level security;
alter table public.market_orders enable row level security;
alter table public.market_order_events enable row level security;
alter table public.market_disputes enable row level security;
alter table public.market_reviews enable row level security;
alter table public.market_reports enable row level security;
alter table public.market_email_outbox enable row level security;

revoke all on public.market_listings, public.market_inquiries, public.market_offers,
  public.market_orders, public.market_order_events, public.market_disputes,
  public.market_reviews, public.market_reports, public.market_email_outbox
  from anon, authenticated;

grant select on public.market_listings, public.market_inquiries, public.market_offers,
  public.market_orders, public.market_order_events, public.market_disputes,
  public.market_reviews, public.market_reports
  to authenticated;

-- Ogłoszenia: otwarte widzi każdy zalogowany; własne (i zespołu) zawsze.
drop policy if exists market_listings_read on public.market_listings;
create policy market_listings_read on public.market_listings
  for select to authenticated using (
    (status = 'open' and (expires_at is null or expires_at > now()))
    or author_id = auth.uid()
    or (startup_id is not null and public.is_startup_member(startup_id))
    or public.is_platform_moderator()
  );

drop policy if exists market_inquiries_read on public.market_inquiries;
create policy market_inquiries_read on public.market_inquiries
  for select to authenticated using (
    public.market_is_side(buyer_id, buyer_startup_id)
    or exists (
      select 1 from public.market_listings l
      where l.id = listing_id and public.market_is_side(l.author_id, l.startup_id)
    )
  );

-- Oferty: wyłącznie strony oferty. Oferenci nie widzą się nawzajem.
drop policy if exists market_offers_read on public.market_offers;
create policy market_offers_read on public.market_offers
  for select to authenticated using (
    public.market_is_side(seller_id, seller_startup_id)
    or public.market_is_side(buyer_id, buyer_startup_id)
  );

drop policy if exists market_orders_read on public.market_orders;
create policy market_orders_read on public.market_orders
  for select to authenticated using (
    public.market_is_side(buyer_id, buyer_startup_id)
    or public.market_is_side(seller_id, seller_startup_id)
    or public.market_moderator_can_see(id)
  );

drop policy if exists market_events_read on public.market_order_events;
create policy market_events_read on public.market_order_events
  for select to authenticated using (
    public.market_is_order_party(order_id) or public.market_moderator_can_see(order_id)
  );

drop policy if exists market_disputes_read on public.market_disputes;
create policy market_disputes_read on public.market_disputes
  for select to authenticated using (
    public.market_is_order_party(order_id) or public.is_platform_moderator()
  );

-- Opinia jest odsłonięta, gdy obie strony ją wystawiły albo minęło okno
-- na opinie od zakończenia zamówienia.
create or replace function public.market_review_revealed(p_order_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select (select count(*) from public.market_reviews r where r.order_id = p_order_id) >= 2
      or exists (
        select 1 from public.market_orders o, public.market_settings s
        where o.id = p_order_id and s.id
          and o.completed_at + make_interval(days => s.review_days) <= now()
      );
$$;

revoke all on function public.market_review_revealed(uuid) from public;
grant execute on function public.market_review_revealed(uuid) to authenticated;

-- Tabelę opinii czyta wprost wyłącznie strona, która ją napisała (zanim
-- zostanie odsłonięta). Wszyscy inni — przez widok `market_review_feed`.
drop policy if exists market_reviews_read on public.market_reviews;
create policy market_reviews_read on public.market_reviews
  for select to authenticated using (public.market_is_side(author_id, author_startup_id));

drop policy if exists market_reports_read on public.market_reports;
create policy market_reports_read on public.market_reports
  for select to authenticated using (
    reporter_id = auth.uid() or public.is_platform_moderator()
  );

-- ---------------------------------------------------------------------------
-- 6b. Widoki dla obcych
-- ---------------------------------------------------------------------------
-- Jak `public_*`: BEZ `security_invoker`, filtrem jest własne WHERE. Każda
-- kolumna to świadoma decyzja o ujawnieniu. Nie ma tu e-maila, opisu pomysłu
-- ani etapu bez zgody (`show_stage_publicly`).

create or replace view public.market_people as
select
  p.id,
  coalesce(nullif(trim(p.public_name), ''), p.full_name) as name,
  p.avatar_url,
  p.headline
from public.profiles p
where auth.uid() is not null
  and (
    exists (select 1 from public.market_listings l
            where l.author_id = p.id and l.status = 'open')
    or exists (select 1 from public.market_offers o
               where (o.seller_id = p.id and public.market_is_side(o.buyer_id, o.buyer_startup_id))
                  or (o.buyer_id = p.id and public.market_is_side(o.seller_id, o.seller_startup_id)))
    or exists (select 1 from public.market_inquiries i
               join public.market_listings l on l.id = i.listing_id
               where i.buyer_id = p.id and public.market_is_side(l.author_id, l.startup_id))
    or exists (select 1 from public.market_orders o
               where (o.buyer_id = p.id or o.seller_id = p.id)
                 and (public.market_is_order_party(o.id) or public.market_moderator_can_see(o.id)))
    or exists (select 1 from public.market_reviews r where r.author_id = p.id or r.subject_id = p.id)
  );

revoke all on public.market_people from public, anon;
grant select on public.market_people to authenticated;

create or replace view public.market_teams as
select
  s.id,
  s.name,
  s.logo_url,
  case when s.show_stage_publicly then (
    select t.key
      from public.startup_stages ss
      join public.stage_templates t on t.id = ss.template_id
     where ss.startup_id = s.id
     order by t.position desc
     limit 1)
  else null end as stage_key
from public.startups s
where auth.uid() is not null
  and (
    exists (select 1 from public.market_listings l where l.startup_id = s.id and l.status = 'open')
    or exists (select 1 from public.market_offers o
               where o.seller_startup_id = s.id or o.buyer_startup_id = s.id)
    or exists (select 1 from public.market_orders o
               where o.seller_startup_id = s.id or o.buyer_startup_id = s.id)
    or exists (select 1 from public.market_reviews r
               where r.subject_startup_id = s.id or r.author_startup_id = s.id)
  );

revoke all on public.market_teams from public, anon;
grant select on public.market_teams to authenticated;

-- Karta ogłoszenia: liczba ofert (bez treści), średnia i liczba opinii
-- wykonawcy, liczba zakończonych zamówień. Wszystko policzone z danych.
create or replace view public.market_listing_cards as
select
  l.id,
  l.kind,
  l.author_id,
  l.startup_id,
  l.title,
  l.description,
  l.category,
  l.skills,
  l.budget_kind,
  l.budget_min,
  l.budget_max,
  l.price_from,
  l.due_date,
  l.delivery_days,
  l.first_gig,
  l.revisions_included,
  l.is_unpaid,
  l.portfolio_links,
  l.portfolio_images,
  l.status,
  l.expires_at,
  l.created_at,
  (select count(*)::integer from public.market_offers o
    where o.listing_id = l.id and o.inquiry_id is null
      and o.status in ('pending', 'accepted')) as offer_count,
  -- Opinie o stronie, która wystawiła ogłoszenie (w każdej roli), tylko odsłonięte.
  (select round(avg(r.rating)::numeric, 1) from public.market_reviews r
    where ((l.startup_id is null and r.subject_id = l.author_id and r.subject_startup_id is null)
        or (l.startup_id is not null and r.subject_startup_id = l.startup_id))
      and public.market_review_revealed(r.order_id)) as rating_avg,
  (select count(*)::integer from public.market_reviews r
    where ((l.startup_id is null and r.subject_id = l.author_id and r.subject_startup_id is null)
        or (l.startup_id is not null and r.subject_startup_id = l.startup_id))
      and public.market_review_revealed(r.order_id)) as rating_count,
  (select count(*)::integer from public.market_orders o
    where o.status = 'completed'
      and ((l.startup_id is null and o.seller_id = l.author_id and o.seller_startup_id is null)
        or (l.startup_id is not null and o.seller_startup_id = l.startup_id))) as completed_count
from public.market_listings l
where auth.uid() is not null
  and (
    (l.status = 'open' and (l.expires_at is null or l.expires_at > now()))
    or l.author_id = auth.uid()
    or (l.startup_id is not null and public.is_startup_member(l.startup_id))
    or public.is_platform_moderator()
  );

revoke all on public.market_listing_cards from public, anon;
grant select on public.market_listing_cards to authenticated;

-- Opinie dla oglądających: odsłonięte wszystkim zalogowanym, a własne
-- (napisane przez moją stronę) zawsze. Bez treści zamówienia poza tytułem.
create or replace view public.market_review_feed as
select
  r.id,
  r.order_id,
  r.direction,
  r.author_id,
  r.author_startup_id,
  r.subject_id,
  r.subject_startup_id,
  r.rating,
  r.body,
  r.created_at,
  o.title as order_title,
  public.market_review_revealed(r.order_id) as revealed
from public.market_reviews r
join public.market_orders o on o.id = r.order_id
where auth.uid() is not null
  and (public.market_review_revealed(r.order_id)
       or public.market_is_side(r.author_id, r.author_startup_id));

revoke all on public.market_review_feed from public, anon;
grant select on public.market_review_feed to authenticated;

-- ---------------------------------------------------------------------------
-- 7. Funkcje
-- ---------------------------------------------------------------------------

-- Powiadomienie dla strony: osoba albo Founderzy i Admini zespołu.
create or replace function public.market_notify_side(
  p_profile uuid, p_startup uuid, p_kind text, p_href text, p_actor uuid, p_preview text
)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  manager record;
begin
  if p_startup is null then
    perform public.push_notification(p_profile, p_kind, p_href, p_actor, null, p_preview, false);
  else
    for manager in
      select profile_id from public.startup_members
      where startup_id = p_startup and role in ('founder', 'admin')
    loop
      perform public.push_notification(
        manager.profile_id, p_kind, p_href, p_actor, p_startup, p_preview, false);
    end loop;
  end if;
end;
$$;

-- Mail dla strony (te same osoby co powiadomienie).
create or replace function public.market_email_side(
  p_profile uuid, p_startup uuid, p_kind text, p_order uuid
)
returns void
language plpgsql security definer
set search_path = public
as $$
begin
  if p_startup is null then
    if p_profile is not null then
      insert into public.market_email_outbox (profile_id, kind, order_id)
      values (p_profile, p_kind, p_order);
    end if;
  else
    insert into public.market_email_outbox (profile_id, kind, order_id)
    select profile_id, p_kind, p_order from public.startup_members
    where startup_id = p_startup and role in ('founder', 'admin');
  end if;
end;
$$;

revoke all on function public.market_notify_side(uuid, uuid, text, text, uuid, text) from public;
revoke all on function public.market_email_side(uuid, uuid, text, uuid) from public;

create or replace function public.market_require_enabled()
returns void
language plpgsql stable security definer
set search_path = public
as $$
begin
  if public.market_mode() = 'off' then
    raise exception 'market_disabled';
  end if;
end;
$$;

revoke all on function public.market_require_enabled() from public;

-- Osoba, która chce działać w marketplace, musi mieć nazwę pokazywaną obcym.
create or replace function public.market_require_profile()
returns void
language plpgsql stable security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and char_length(trim(coalesce(nullif(trim(p.public_name), ''), p.full_name, ''))) > 0
  ) then
    raise exception 'market_profile_required';
  end if;
end;
$$;

revoke all on function public.market_require_profile() from public;

-- Zablokowany w marketplace nie wystawia ogłoszeń, zapytań ani ofert.
-- Zamówienia w toku kończy normalnie — blokada nie może skrzywdzić drugiej strony.
create or replace function public.market_require_not_banned()
returns void
language plpgsql stable security definer
set search_path = public
as $$
begin
  if public.is_market_banned(auth.uid()) then
    raise exception 'market_banned';
  end if;
end;
$$;

revoke all on function public.market_require_not_banned() from public;

-- Czy dwie strony to w praktyce ta sama strona (ta sama osoba albo zespół,
-- do którego należy druga osoba). Handel z samym sobą jest zablokowany.
create or replace function public.market_same_side(
  a_profile uuid, a_startup uuid, b_profile uuid, b_startup uuid
)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select
    (a_startup is null and b_startup is null and a_profile = b_profile)
    or (a_startup is not null and b_startup is not null and a_startup = b_startup)
    or (a_startup is not null and b_startup is null and exists (
          select 1 from public.startup_members m
          where m.startup_id = a_startup and m.profile_id = b_profile))
    or (b_startup is not null and a_startup is null and exists (
          select 1 from public.startup_members m
          where m.startup_id = b_startup and m.profile_id = a_profile));
$$;

revoke all on function public.market_same_side(uuid, uuid, uuid, uuid) from public;

create or replace function public.market_clean_links(p_links text[])
returns text[]
language sql immutable
as $$
  select coalesce(array_agg(trim(x)), '{}')
  from unnest(coalesce(p_links, '{}')) as x
  where trim(x) ~* '^https?://[^\s]+$' and char_length(trim(x)) <= 500;
$$;

create or replace function public.market_clean_images(p_paths text[])
returns text[]
language sql immutable
as $$
  select coalesce(array_agg(x), '{}')
  from unnest(coalesce(p_paths, '{}')) as x
  where x ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}$';
$$;

create or replace function public.market_clean_skills(p_skills text[])
returns text[]
language sql immutable
as $$
  select coalesce(array_agg(distinct left(trim(x), 48)), '{}')
  from unnest(coalesce(p_skills, '{}')) as x
  where char_length(trim(x)) > 0;
$$;

-- ---- Ogłoszenia ------------------------------------------------------------

-- Zapis ogłoszenia (nowe albo edycja). `p_id` NULL = nowe.
create or replace function public.market_save_listing(p_id uuid, p jsonb)
returns uuid
language plpgsql security definer
set search_path = public
as $$
declare
  v_kind text := p->>'kind';
  v_startup uuid := nullif(p->>'startup_id', '')::uuid;
  v_existing public.market_listings;
  v_settings public.market_settings;
  v_id uuid;
  v_budget_kind text;
  v_min integer;
  v_max integer;
  v_price integer;
  v_valid integer;
  v_revisions integer;
begin
  perform public.market_require_enabled();
  perform public.market_require_profile();
  perform public.market_require_not_banned();
  select * into v_settings from public.market_settings where id;

  if p_id is not null then
    select * into v_existing from public.market_listings where id = p_id for update;
    if not found or not public.market_can_act(v_existing.author_id, v_existing.startup_id) then
      raise exception 'market_not_allowed';
    end if;
    if v_existing.status = 'hidden' then
      raise exception 'market_listing_hidden';
    end if;
    v_kind := v_existing.kind;
    v_startup := v_existing.startup_id;
    -- Złożone oferty mają kwotę albo jej nie mają — nie zmieniamy im zasad.
    if (coalesce(p->>'budget_kind', '') = 'unpaid') <> v_existing.is_unpaid
       and exists (select 1 from public.market_offers o where o.listing_id = p_id) then
      raise exception 'market_unpaid_locked';
    end if;
  else
    if v_kind not in ('job', 'service') then
      raise exception 'market_invalid';
    end if;
    if not public.market_can_act(auth.uid(), v_startup) then
      raise exception 'market_not_allowed';
    end if;
  end if;

  -- Usługa wymaga konta wypłat — pieniądze muszą mieć dokąd pójść, zanim
  -- ktokolwiek zapłaci.
  if v_kind = 'service' and not public.market_payee_ready(auth.uid(), v_startup) then
    raise exception 'market_payout_required';
  end if;

  if v_kind = 'job' then
    v_budget_kind := coalesce(p->>'budget_kind', 'negotiable');
    v_min := nullif(p->>'budget_min', '')::integer;
    v_max := nullif(p->>'budget_max', '')::integer;
    if v_budget_kind in ('negotiable', 'unpaid') then
      v_min := null; v_max := null;
    elsif v_budget_kind = 'fixed' then
      v_max := null;
      if v_min is null or v_min < v_settings.min_amount or v_min > v_settings.max_amount then
        raise exception 'market_amount_out_of_range';
      end if;
    elsif v_budget_kind = 'range' then
      if v_min is null or v_max is null or v_min > v_max
         or v_min < v_settings.min_amount or v_max > v_settings.max_amount then
        raise exception 'market_amount_out_of_range';
      end if;
    else
      raise exception 'market_invalid';
    end if;
  else
    v_price := nullif(p->>'price_from', '')::integer;
    if v_price is null or v_price < v_settings.min_amount or v_price > v_settings.max_amount then
      raise exception 'market_amount_out_of_range';
    end if;
  end if;

  v_revisions := coalesce(nullif(p->>'revisions_included', '')::integer, 2);
  if v_revisions < 0 or v_revisions > 10 then
    raise exception 'market_invalid';
  end if;

  v_valid := coalesce(nullif(p->>'valid_days', '')::integer, 14);
  if v_valid not in (7, 14, 30) then
    v_valid := 14;
  end if;

  if p_id is null then
    insert into public.market_listings (
      kind, author_id, startup_id, title, description, category, skills,
      budget_kind, budget_min, budget_max, price_from, due_date, delivery_days,
      first_gig, revisions_included, portfolio_links, portfolio_images, expires_at
    ) values (
      v_kind, auth.uid(), v_startup,
      trim(p->>'title'), trim(p->>'description'), p->>'category',
      public.market_clean_skills(array(select jsonb_array_elements_text(coalesce(p->'skills', '[]')))),
      case when v_kind = 'job' then v_budget_kind end,
      v_min, v_max,
      case when v_kind = 'service' then v_price end,
      case when v_kind = 'job' then nullif(p->>'due_date', '')::date end,
      case when v_kind = 'service' then nullif(p->>'delivery_days', '')::integer end,
      case when v_kind = 'job' then coalesce((p->>'first_gig')::boolean, false) else false end,
      v_revisions,
      case when v_kind = 'service'
        then public.market_clean_links(array(select jsonb_array_elements_text(coalesce(p->'portfolio_links', '[]'))))
        else '{}' end,
      case when v_kind = 'service'
        then public.market_clean_images(array(select jsonb_array_elements_text(coalesce(p->'portfolio_images', '[]'))))
        else '{}' end,
      case when v_kind = 'job' then now() + make_interval(days => v_valid) end
    )
    returning id into v_id;
  else
    update public.market_listings set
      title = trim(p->>'title'),
      description = trim(p->>'description'),
      category = p->>'category',
      skills = public.market_clean_skills(array(select jsonb_array_elements_text(coalesce(p->'skills', '[]')))),
      budget_kind = case when v_kind = 'job' then v_budget_kind end,
      budget_min = v_min,
      budget_max = v_max,
      price_from = case when v_kind = 'service' then v_price end,
      due_date = case when v_kind = 'job' then nullif(p->>'due_date', '')::date end,
      delivery_days = case when v_kind = 'service' then nullif(p->>'delivery_days', '')::integer end,
      first_gig = case when v_kind = 'job' then coalesce((p->>'first_gig')::boolean, false) else false end,
      revisions_included = v_revisions,
      portfolio_links = case when v_kind = 'service'
        then public.market_clean_links(array(select jsonb_array_elements_text(coalesce(p->'portfolio_links', '[]'))))
        else '{}' end,
      portfolio_images = case when v_kind = 'service'
        then public.market_clean_images(array(select jsonb_array_elements_text(coalesce(p->'portfolio_images', '[]'))))
        else '{}' end,
      updated_at = now()
    where id = p_id
    returning id into v_id;
  end if;

  return v_id;
end;
$$;

-- Wstrzymaj / wznów / zamknij / odnów.
create or replace function public.market_listing_action(p_id uuid, p_action text)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  v public.market_listings;
begin
  perform public.market_require_enabled();
  select * into v from public.market_listings where id = p_id for update;
  if not found or not public.market_can_act(v.author_id, v.startup_id) then
    raise exception 'market_not_allowed';
  end if;
  if v.status = 'hidden' then
    raise exception 'market_listing_hidden';
  end if;

  if p_action = 'pause' and v.kind = 'service' and v.status = 'open' then
    update public.market_listings set status = 'paused', updated_at = now() where id = p_id;
  elsif p_action = 'resume' and v.kind = 'service' and v.status = 'paused' then
    if not public.market_payee_ready(v.author_id, v.startup_id) then
      raise exception 'market_payout_required';
    end if;
    update public.market_listings set status = 'open', updated_at = now() where id = p_id;
  elsif p_action = 'close' and v.status in ('open', 'paused') then
    update public.market_listings set status = 'closed', updated_at = now() where id = p_id;
    -- Czekające oferty i zapytania nie mają już na co czekać.
    update public.market_offers set status = 'rejected', responded_at = now()
     where listing_id = p_id and status = 'pending';
    update public.market_inquiries set status = 'withdrawn', responded_at = now()
     where listing_id = p_id and status = 'pending';
  elsif p_action = 'renew' and v.kind = 'job' and v.status in ('open', 'closed') then
    if exists (select 1 from public.market_orders o
               where o.listing_id = p_id and o.status <> 'cancelled') then
      raise exception 'market_listing_taken';
    end if;
    update public.market_listings
       set status = 'open', expires_at = now() + interval '14 days', updated_at = now()
     where id = p_id;
  else
    raise exception 'market_invalid_state';
  end if;
end;
$$;

-- Usunięcie ogłoszenia: tylko bez zamówień (inaczej znika kontekst sporu).
create or replace function public.market_delete_listing(p_id uuid)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  v public.market_listings;
begin
  select * into v from public.market_listings where id = p_id for update;
  if not found or not public.market_can_act(v.author_id, v.startup_id) then
    raise exception 'market_not_allowed';
  end if;
  if exists (select 1 from public.market_orders o
             where o.listing_id = p_id and o.status not in ('cancelled')) then
    raise exception 'market_listing_has_orders';
  end if;
  delete from public.market_listings where id = p_id;
end;
$$;

-- ---- Konto wypłat ------------------------------------------------------------

-- Tryb 'mock': konto wypłat jednym kliknięciem, bez Stripe.
create or replace function public.market_mock_connect()
returns void
language plpgsql security definer
set search_path = public
as $$
begin
  if public.market_mode() <> 'mock' then
    raise exception 'market_not_mock';
  end if;
  insert into public.market_payout_accounts (profile_id, provider, account_ref, ready)
  values (auth.uid(), 'mock', 'mock_' || replace(auth.uid()::text, '-', ''), true)
  on conflict (profile_id) do update
    set provider = 'mock', ready = true, updated_at = now(),
        account_ref = excluded.account_ref;
end;
$$;

-- Konto wypłat zespołu: wskazana osoba musi być Founderem/Adminem
-- i mieć gotowe własne konto.
create or replace function public.market_set_team_payout(p_startup uuid, p_profile uuid)
returns void
language plpgsql security definer
set search_path = public
as $$
begin
  perform public.market_require_enabled();
  if not public.market_can_act(auth.uid(), p_startup) then
    raise exception 'market_not_allowed';
  end if;
  if not exists (select 1 from public.startup_members m
                 where m.startup_id = p_startup and m.profile_id = p_profile
                   and m.role in ('founder', 'admin')) then
    raise exception 'market_payout_member';
  end if;
  if not public.market_payee_ready(p_profile, null) then
    raise exception 'market_payout_required';
  end if;
  insert into public.market_team_payouts (startup_id, profile_id)
  values (p_startup, p_profile)
  on conflict (startup_id) do update set profile_id = excluded.profile_id, updated_at = now();
end;
$$;

-- ---- Zapytania i oferty --------------------------------------------------------

create or replace function public.market_send_inquiry(p_listing uuid, p_startup uuid, p_message text)
returns uuid
language plpgsql security definer
set search_path = public
as $$
declare
  v public.market_listings;
  v_id uuid;
begin
  perform public.market_require_enabled();
  perform public.market_require_profile();
  perform public.market_require_not_banned();
  select * into v from public.market_listings where id = p_listing;
  if not found or v.kind <> 'service' or v.status <> 'open' then
    raise exception 'market_listing_closed';
  end if;
  if not public.market_can_act(auth.uid(), p_startup) then
    raise exception 'market_not_allowed';
  end if;
  if public.market_same_side(v.author_id, v.startup_id, auth.uid(), p_startup) then
    raise exception 'market_self_trade';
  end if;
  if exists (select 1 from public.market_inquiries i
             where i.listing_id = p_listing and i.status = 'pending'
               and i.buyer_id = auth.uid()
               and i.buyer_startup_id is not distinct from p_startup) then
    raise exception 'market_inquiry_pending';
  end if;

  insert into public.market_inquiries (listing_id, buyer_id, buyer_startup_id, message)
  values (p_listing, auth.uid(), p_startup, trim(p_message))
  returning id into v_id;

  perform public.market_notify_side(
    v.author_id, v.startup_id, 'market_inquiry_received',
    '/app/market/mine', auth.uid(), v.title);
  return v_id;
end;
$$;

create or replace function public.market_decline_inquiry(p_id uuid, p_reason text)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  i public.market_inquiries;
  v public.market_listings;
begin
  select * into i from public.market_inquiries where id = p_id for update;
  if not found then raise exception 'market_not_allowed'; end if;
  select * into v from public.market_listings where id = i.listing_id;
  if not public.market_can_act(v.author_id, v.startup_id) then
    raise exception 'market_not_allowed';
  end if;
  if i.status <> 'pending' then raise exception 'market_invalid_state'; end if;
  if char_length(trim(coalesce(p_reason, ''))) < 5 then
    raise exception 'market_reason_required';
  end if;
  update public.market_inquiries
     set status = 'declined', decline_reason = trim(p_reason), responded_at = now()
   where id = p_id;
  perform public.market_notify_side(
    i.buyer_id, i.buyer_startup_id, 'market_inquiry_declined',
    '/app/market/mine', auth.uid(), v.title);
end;
$$;

create or replace function public.market_withdraw_inquiry(p_id uuid)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  i public.market_inquiries;
begin
  select * into i from public.market_inquiries where id = p_id for update;
  if not found or not public.market_can_act(i.buyer_id, i.buyer_startup_id) then
    raise exception 'market_not_allowed';
  end if;
  if i.status <> 'pending' then raise exception 'market_invalid_state'; end if;
  update public.market_inquiries set status = 'withdrawn', responded_at = now() where id = p_id;
end;
$$;

-- Oferta: odpowiedź na zlecenie (p_inquiry NULL) albo na zapytanie o usługę.
create or replace function public.market_send_offer(
  p_listing uuid, p_inquiry uuid, p_startup uuid,
  p_amount integer, p_days integer, p_message text
)
returns uuid
language plpgsql security definer
set search_path = public
as $$
declare
  v public.market_listings;
  i public.market_inquiries;
  s public.market_settings;
  v_seller uuid;
  v_seller_startup uuid;
  v_buyer uuid;
  v_buyer_startup uuid;
  v_id uuid;
  v_amount integer := p_amount;
  v_limit integer;
begin
  perform public.market_require_enabled();
  perform public.market_require_profile();
  perform public.market_require_not_banned();
  select * into s from public.market_settings where id;
  select * into v from public.market_listings where id = p_listing;
  if not found then raise exception 'market_listing_closed'; end if;

  -- „Bez wynagrodzenia”: oferta bez kwoty — jest nią zawsze 0.
  if v.is_unpaid then
    v_amount := 0;
  elsif p_amount is null or p_amount < s.min_amount or p_amount > s.max_amount then
    raise exception 'market_amount_out_of_range';
  end if;
  -- Konkretna oferta, nie „zrobię, pisz” (ochrona przed spamem z 068).
  if char_length(trim(coalesce(p_message, ''))) < 40 then
    raise exception 'market_offer_too_short';
  end if;
  if p_days is null or p_days < 1 or p_days > 365 then
    raise exception 'market_invalid';
  end if;

  if p_inquiry is null then
    -- Oferta na zlecenie.
    if v.kind <> 'job' or v.status <> 'open' or (v.expires_at is not null and v.expires_at <= now()) then
      raise exception 'market_listing_closed';
    end if;
    if not public.market_can_act(auth.uid(), p_startup) then
      raise exception 'market_not_allowed';
    end if;
    v_seller := auth.uid();
    v_seller_startup := p_startup;
    v_buyer := v.author_id;
    v_buyer_startup := v.startup_id;
    if exists (select 1 from public.market_offers o
               where o.listing_id = p_listing and o.inquiry_id is null and o.status = 'pending'
                 and o.seller_id = auth.uid()
                 and o.seller_startup_id is not distinct from p_startup) then
      raise exception 'market_offer_pending';
    end if;
    -- Limit ofert na zlecenia na dobę: 10 dla kont młodszych niż 14 dni,
    -- 30 dla starszych. Odpowiedź na zapytanie się nie liczy — ktoś o nią prosił.
    select case when p.created_at > now() - interval '14 days' then 10 else 30 end
      into v_limit from public.profiles p where p.id = auth.uid();
    if (select count(*) from public.market_offers o
        where o.seller_id = auth.uid() and o.inquiry_id is null
          and o.created_at > now() - interval '24 hours') >= coalesce(v_limit, 10) then
      raise exception 'market_offer_limit';
    end if;
  else
    -- Oferta w odpowiedzi na zapytanie: wystawia autor usługi.
    select * into i from public.market_inquiries where id = p_inquiry for update;
    if not found or i.listing_id <> p_listing or i.status <> 'pending' then
      raise exception 'market_invalid_state';
    end if;
    if not public.market_can_act(v.author_id, v.startup_id) then
      raise exception 'market_not_allowed';
    end if;
    v_seller := auth.uid();
    v_seller_startup := v.startup_id;
    v_buyer := i.buyer_id;
    v_buyer_startup := i.buyer_startup_id;
  end if;

  if public.market_same_side(v_seller, v_seller_startup, v_buyer, v_buyer_startup) then
    raise exception 'market_self_trade';
  end if;
  -- Konto wypłat przed pierwszą ofertą (ustalenie z 2026-12-03) — chyba że
  -- zlecenie jest „Bez wynagrodzenia”: nie ma czego wypłacać.
  if not v.is_unpaid and not public.market_payee_ready(v_seller, v_seller_startup) then
    raise exception 'market_payout_required';
  end if;

  insert into public.market_offers (
    listing_id, inquiry_id, seller_id, seller_startup_id,
    buyer_id, buyer_startup_id, amount, days, message
  ) values (
    p_listing, p_inquiry, v_seller, v_seller_startup,
    v_buyer, v_buyer_startup, v_amount, p_days, trim(p_message)
  )
  returning id into v_id;

  if p_inquiry is not null then
    update public.market_inquiries set status = 'offered', responded_at = now() where id = p_inquiry;
  end if;

  perform public.market_notify_side(
    v_buyer, v_buyer_startup, 'market_offer_received',
    case when p_inquiry is null then '/app/market/jobs/' || p_listing else '/app/market/mine' end,
    auth.uid(), v.title);
  return v_id;
end;
$$;

create or replace function public.market_withdraw_offer(p_id uuid)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  o public.market_offers;
begin
  select * into o from public.market_offers where id = p_id for update;
  if not found or not public.market_can_act(o.seller_id, o.seller_startup_id) then
    raise exception 'market_not_allowed';
  end if;
  if o.status <> 'pending' then raise exception 'market_invalid_state'; end if;
  if exists (select 1 from public.market_orders r
             where r.offer_id = p_id and r.status = 'awaiting_payment') then
    raise exception 'market_offer_in_checkout';
  end if;
  update public.market_offers set status = 'withdrawn', responded_at = now() where id = p_id;
end;
$$;

create or replace function public.market_reject_offer(p_id uuid)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  o public.market_offers;
  v_title text;
begin
  select * into o from public.market_offers where id = p_id for update;
  if not found or not public.market_can_act(o.buyer_id, o.buyer_startup_id) then
    raise exception 'market_not_allowed';
  end if;
  if o.status <> 'pending' then raise exception 'market_invalid_state'; end if;
  update public.market_offers set status = 'rejected', responded_at = now() where id = p_id;
  update public.market_orders set status = 'cancelled', cancelled_at = now(), updated_at = now()
   where offer_id = p_id and status = 'awaiting_payment';
  select title into v_title from public.market_listings where id = o.listing_id;
  perform public.market_notify_side(
    o.seller_id, o.seller_startup_id, 'market_offer_rejected',
    '/app/market/mine', auth.uid(), v_title);
end;
$$;

-- „Napisz” przy ofercie: rozmowa w Wiadomościach bez zaczepki, z podpisem
-- „w sprawie zlecenia X”. Istniejącą rozmowę tej pary o tym ogłoszeniu
-- zwracamy zamiast zakładać drugą.
create or replace function public.market_open_conversation(p_offer uuid)
returns uuid
language plpgsql security definer
set search_path = public
as $$
declare
  o public.market_offers;
  v_other uuid;
  v_conv uuid;
begin
  select * into o from public.market_offers where id = p_offer;
  if not found then raise exception 'market_not_allowed'; end if;

  if public.market_is_side(o.buyer_id, o.buyer_startup_id) then
    v_other := o.seller_id;
  elsif public.market_is_side(o.seller_id, o.seller_startup_id) then
    v_other := o.buyer_id;
  else
    raise exception 'market_not_allowed';
  end if;
  if v_other = auth.uid() then raise exception 'market_self_trade'; end if;

  select c.id into v_conv
  from public.conversations c
  join public.conversation_participants a on a.conversation_id = c.id and a.profile_id = auth.uid()
  join public.conversation_participants b on b.conversation_id = c.id and b.profile_id = v_other
  where c.market_listing_id = o.listing_id
  limit 1;

  if v_conv is null then
    insert into public.conversations (context_startup_id, market_listing_id)
    values (coalesce(o.buyer_startup_id, o.seller_startup_id), o.listing_id)
    returning id into v_conv;
    insert into public.conversation_participants (conversation_id, profile_id)
    values (v_conv, auth.uid()), (v_conv, v_other);
  end if;

  return v_conv;
end;
$$;

-- ---- Zamówienie: od przyjęcia oferty do płatności -------------------------

-- Przyjęcie oferty zakłada zamówienie czekające na płatność. Oferta staje się
-- „przyjęta”, a pozostałe odpadają dopiero PO opłaceniu — porzucona płatność
-- nie może nikomu zabrać szansy.
create or replace function public.market_accept_offer(p_offer uuid)
returns uuid
language plpgsql security definer
set search_path = public
as $$
declare
  o public.market_offers;
  v public.market_listings;
  s public.market_settings;
  i public.market_inquiries;
  v_id uuid;
  v_payee uuid;
begin
  perform public.market_require_enabled();
  select * into o from public.market_offers where id = p_offer for update;
  if not found or not public.market_can_act(o.buyer_id, o.buyer_startup_id) then
    raise exception 'market_not_allowed';
  end if;
  if o.status <> 'pending' then raise exception 'market_invalid_state'; end if;

  select id into v_id from public.market_orders
   where offer_id = p_offer and status = 'awaiting_payment';
  if v_id is not null then
    return v_id;
  end if;

  select * into v from public.market_listings where id = o.listing_id;
  select * into s from public.market_settings where id;
  v_payee := public.market_payee(o.seller_id, o.seller_startup_id);
  if not v.is_unpaid
     and (v_payee is null or not public.market_payee_ready(o.seller_id, o.seller_startup_id)) then
    raise exception 'market_seller_payout_missing';
  end if;
  if o.inquiry_id is not null then
    select * into i from public.market_inquiries where id = o.inquiry_id;
  end if;
  -- Bez wynagrodzenia praca rusza od razu, więc zlecenie musi być wolne.
  if v.is_unpaid and exists (
    select 1 from public.market_orders x
    where x.listing_id = v.id and x.paid_at is not null
      and x.status not in ('refunded', 'cancelled')
  ) then
    raise exception 'market_listing_taken';
  end if;

  -- Zamówienie z oferty, która już raz była opłacona, nie powstaje drugi raz.
  if exists (select 1 from public.market_orders where offer_id = p_offer) then
    update public.market_orders
       set status = 'awaiting_payment', cancelled_at = null, updated_at = now(),
           payment_provider = case public.market_mode() when 'stripe' then 'stripe' else 'mock' end,
           checkout_ref = null
     where offer_id = p_offer and status = 'cancelled' and paid_at is null
    returning id into v_id;
    if v_id is null then raise exception 'market_invalid_state'; end if;
    return v_id;
  end if;

  insert into public.market_orders (
    offer_id, listing_id, listing_kind, title, brief, offer_message,
    buyer_id, buyer_startup_id, seller_id, seller_startup_id, payout_profile_id,
    amount, days, revisions_included, commission_bps, payment_provider
  ) values (
    o.id, v.id, v.kind, v.title,
    case when v.kind = 'job' then v.description else coalesce(i.message, v.description) end,
    o.message,
    o.buyer_id, o.buyer_startup_id, o.seller_id, o.seller_startup_id,
    case when v.is_unpaid then null else v_payee end,
    o.amount, o.days, v.revisions_included,
    case when v.is_unpaid then 0 else s.commission_bps end,
    case when v.is_unpaid then 'none'
         when public.market_mode() = 'stripe' then 'stripe' else 'mock' end
  )
  returning id into v_id;

  -- Bez wynagrodzenia nie ma kroku płatności: praca rusza od razu.
  if v.is_unpaid then
    perform public.market_apply_paid(v_id, null, 0, auth.uid());
  end if;

  return v_id;
end;
$$;

-- Porzucenie płatności: zamówienie znika, oferta wraca do czekających.
create or replace function public.market_cancel_unpaid(p_order uuid)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  r public.market_orders;
begin
  select * into r from public.market_orders where id = p_order for update;
  if not found or not public.market_can_act(r.buyer_id, r.buyer_startup_id) then
    raise exception 'market_not_allowed';
  end if;
  if r.status <> 'awaiting_payment' then raise exception 'market_invalid_state'; end if;
  update public.market_orders
     set status = 'cancelled', cancelled_at = now(), updated_at = now()
   where id = p_order;
end;
$$;

-- Wspólna część „opłacone”: wołana przez tryb 'mock' i przez webhook Stripe.
create or replace function public.market_apply_paid(
  p_order uuid, p_payment_ref text, p_fee integer, p_actor uuid
)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  r public.market_orders;
begin
  select * into r from public.market_orders where id = p_order for update;
  if not found then raise exception 'market_not_found'; end if;
  -- Webhook przychodzi czasem dwa razy. Drugi raz nic nie robi.
  if r.paid_at is not null then return; end if;
  if r.status not in ('awaiting_payment', 'cancelled') then
    raise exception 'market_invalid_state';
  end if;

  -- Płatność doszła, ale miejsce jest już zajęte (oferta odrzucona albo
  -- zlecenie opłacone przez inną ofertę) — pieniądze wracają w całości.
  if exists (select 1 from public.market_offers o
             where o.id = r.offer_id and o.status not in ('pending', 'accepted'))
     or (r.listing_kind = 'job' and exists (
           select 1 from public.market_orders x
           where x.listing_id = r.listing_id and x.id <> p_order and x.paid_at is not null
             and x.status not in ('refunded', 'cancelled'))) then
    update public.market_orders set
      status = 'refunded', paid_at = now(), refunded_at = now(),
      payment_ref = coalesce(p_payment_ref, payment_ref),
      refund_status = case r.payment_provider when 'mock' then 'done' when 'none' then 'none' else 'pending' end,
      updated_at = now()
    where id = p_order;
    insert into public.market_order_events (order_id, actor_id, kind) values (p_order, null, 'cancelled');
    return;
  end if;

  update public.market_orders set
    status = 'in_progress',
    paid_at = now(),
    due_at = now() + make_interval(days => r.days),
    payment_ref = coalesce(p_payment_ref, payment_ref),
    fee_amount = greatest(coalesce(p_fee, 0), 0),
    cancelled_at = null,
    updated_at = now()
  where id = p_order;

  update public.market_offers set status = 'accepted', responded_at = now()
   where id = r.offer_id;

  -- Zlecenie ma wykonawcę: reszta ofert odpada, ogłoszenie znika z listy.
  if r.listing_kind = 'job' then
    update public.market_offers set status = 'rejected', responded_at = now()
     where listing_id = r.listing_id and id <> r.offer_id and status = 'pending';
    update public.market_orders set status = 'cancelled', cancelled_at = now(), updated_at = now()
     where listing_id = r.listing_id and id <> p_order and status = 'awaiting_payment';
    update public.market_listings set status = 'closed', updated_at = now()
     where id = r.listing_id and status = 'open';

    perform public.market_notify_side(
      o.seller_id, o.seller_startup_id, 'market_offer_rejected',
      '/app/market/mine', p_actor, r.title)
    from public.market_offers o
    where o.listing_id = r.listing_id and o.id <> r.offer_id
      and o.responded_at = now() and o.status = 'rejected';
  end if;

  insert into public.market_order_events (order_id, actor_id, kind)
  values (p_order, p_actor, case when r.payment_provider = 'none' then 'started' else 'paid' end);

  if r.payment_provider = 'none' then
    perform public.market_notify_side(
      r.seller_id, r.seller_startup_id, 'market_order_started',
      '/app/market/orders/' || p_order, p_actor, r.title);
  else
    perform public.market_notify_side(
      r.seller_id, r.seller_startup_id, 'market_order_paid',
      '/app/market/orders/' || p_order, p_actor, r.title);
    perform public.market_email_side(r.seller_id, r.seller_startup_id, 'order_paid', p_order);
  end if;
end;
$$;

revoke all on function public.market_apply_paid(uuid, text, integer, uuid) from public;

-- Tryb 'mock': „zapłać” bez pieniędzy. Wyłącznie strona kupująca
-- i wyłącznie, gdy cała platforma jest w trybie testowym.
create or replace function public.market_mock_pay(p_order uuid)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  r public.market_orders;
begin
  if public.market_mode() <> 'mock' then raise exception 'market_not_mock'; end if;
  select * into r from public.market_orders where id = p_order;
  if not found or not public.market_can_act(r.buyer_id, r.buyer_startup_id) then
    raise exception 'market_not_allowed';
  end if;
  if r.payment_provider <> 'mock' then raise exception 'market_invalid_state'; end if;
  perform public.market_apply_paid(p_order, 'mock_' || replace(gen_random_uuid()::text, '-', ''), 0, auth.uid());
end;
$$;

-- ---- Rozliczenie: wypłata i zwrot -----------------------------------------

-- Akceptacja (ręczna, automatyczna albo moderacji) ustawia wypłatę.
-- W trybie 'mock' wypłata jest od razu „wysłana”; w 'stripe' czeka na
-- transfer wykonany przez aplikację (`market_record_payout`).
create or replace function public.market_complete(p_order uuid, p_kind text, p_actor uuid)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  r public.market_orders;
  v_commission integer;
  v_payout integer;
begin
  select * into r from public.market_orders where id = p_order for update;
  if r.status not in ('in_progress', 'delivered', 'disputed') then
    raise exception 'market_invalid_state';
  end if;

  v_commission := round(r.amount * r.commission_bps / 10000.0);
  v_payout := greatest(r.amount - v_commission - r.fee_amount, 0);

  update public.market_orders set
    status = 'completed',
    completed_at = now(),
    completion_kind = p_kind,
    payout_amount = case when r.payment_provider = 'none' then null else v_payout end,
    payout_status = case r.payment_provider when 'mock' then 'paid' when 'none' then 'none' else 'pending' end,
    payout_ref = case when r.payment_provider = 'mock'
      then 'mock_tr_' || replace(gen_random_uuid()::text, '-', '') else null end,
    payout_at = case when r.payment_provider = 'mock' then now() else null end,
    cancel_requested_by = null,
    updated_at = now()
  where id = p_order;

  insert into public.market_order_events (order_id, actor_id, kind)
  values (p_order, p_actor, case p_kind when 'auto' then 'auto_accepted'
                                        when 'moderator' then 'resolution_release'
                                        else 'accepted' end);

  perform public.market_notify_side(
    r.seller_id, r.seller_startup_id, 'market_accepted',
    '/app/market/orders/' || p_order, p_actor, r.title);

  if r.payment_provider = 'mock' then
    insert into public.market_order_events (order_id, actor_id, kind) values (p_order, null, 'payout_sent');
    perform public.push_notification(
      r.payout_profile_id, 'market_payout_sent', '/app/market/orders/' || p_order,
      null, r.seller_startup_id, r.title, false);
    perform public.market_email_side(r.payout_profile_id, null, 'payout_sent', p_order);
  end if;
end;
$$;

create or replace function public.market_refund(p_order uuid, p_event text, p_actor uuid)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  r public.market_orders;
begin
  select * into r from public.market_orders where id = p_order for update;
  if r.status not in ('in_progress', 'delivered', 'disputed') then
    raise exception 'market_invalid_state';
  end if;

  -- Bez wynagrodzenia nie ma czego zwracać: zamówienie się po prostu kończy.
  if r.payment_provider = 'none' then
    update public.market_orders set
      status = 'cancelled', cancelled_at = now(), cancel_requested_by = null, updated_at = now()
    where id = p_order;
    insert into public.market_order_events (order_id, actor_id, kind) values (p_order, p_actor, p_event);
    perform public.market_notify_side(
      r.buyer_id, r.buyer_startup_id, 'market_order_cancelled',
      '/app/market/orders/' || p_order, p_actor, r.title);
    perform public.market_notify_side(
      r.seller_id, r.seller_startup_id, 'market_order_cancelled',
      '/app/market/orders/' || p_order, p_actor, r.title);
    return;
  end if;

  update public.market_orders set
    status = 'refunded',
    refunded_at = now(),
    refund_status = case when r.payment_provider = 'mock' then 'done' else 'pending' end,
    refund_ref = case when r.payment_provider = 'mock'
      then 'mock_re_' || replace(gen_random_uuid()::text, '-', '') else null end,
    cancel_requested_by = null,
    updated_at = now()
  where id = p_order;

  insert into public.market_order_events (order_id, actor_id, kind) values (p_order, p_actor, p_event);
  if r.payment_provider = 'mock' then
    insert into public.market_order_events (order_id, actor_id, kind) values (p_order, null, 'refund_sent');
  end if;

  perform public.market_notify_side(
    r.buyer_id, r.buyer_startup_id, 'market_refunded',
    '/app/market/orders/' || p_order, p_actor, r.title);
  perform public.market_notify_side(
    r.seller_id, r.seller_startup_id, 'market_refunded',
    '/app/market/orders/' || p_order, p_actor, r.title);
end;
$$;

revoke all on function public.market_complete(uuid, text, uuid) from public;
revoke all on function public.market_refund(uuid, text, uuid) from public;

-- ---- Praca nad zamówieniem -------------------------------------------------

create or replace function public.market_post_message(p_order uuid, p_body text)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  r public.market_orders;
  v_buyer boolean;
begin
  select * into r from public.market_orders where id = p_order;
  if not found then raise exception 'market_not_allowed'; end if;
  v_buyer := public.market_can_act(r.buyer_id, r.buyer_startup_id);
  if not v_buyer and not public.market_can_act(r.seller_id, r.seller_startup_id) then
    raise exception 'market_not_allowed';
  end if;
  if r.status not in ('in_progress', 'delivered', 'disputed') then
    raise exception 'market_invalid_state';
  end if;
  if char_length(trim(coalesce(p_body, ''))) < 1 then raise exception 'market_invalid'; end if;

  insert into public.market_order_events (order_id, actor_id, kind, body)
  values (p_order, auth.uid(), 'message', left(trim(p_body), 4000));

  if v_buyer then
    perform public.market_notify_side(r.seller_id, r.seller_startup_id, 'market_order_message',
      '/app/market/orders/' || p_order, auth.uid(), r.title);
  else
    perform public.market_notify_side(r.buyer_id, r.buyer_startup_id, 'market_order_message',
      '/app/market/orders/' || p_order, auth.uid(), r.title);
  end if;
end;
$$;

-- Oddanie pracy. Pliki są już w buckecie `market-files` pod `<order_id>/…`.
create or replace function public.market_deliver(
  p_order uuid, p_body text, p_links text[], p_files jsonb
)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  r public.market_orders;
begin
  select * into r from public.market_orders where id = p_order for update;
  if not found or not public.market_can_act(r.seller_id, r.seller_startup_id) then
    raise exception 'market_not_allowed';
  end if;
  if r.status <> 'in_progress' then raise exception 'market_invalid_state'; end if;
  if char_length(trim(coalesce(p_body, ''))) < 10 then raise exception 'market_delivery_body'; end if;
  if jsonb_array_length(coalesce(p_files, '[]'::jsonb)) > 10 then raise exception 'market_invalid'; end if;

  insert into public.market_order_events (order_id, actor_id, kind, body, links, files)
  values (p_order, auth.uid(), 'delivery', trim(p_body),
          public.market_clean_links(p_links), coalesce(p_files, '[]'::jsonb));

  update public.market_orders
     set status = 'delivered', delivered_at = now(), reminder_level = 0, updated_at = now()
   where id = p_order;

  perform public.market_notify_side(r.buyer_id, r.buyer_startup_id, 'market_delivered',
    '/app/market/orders/' || p_order, auth.uid(), r.title);
  perform public.market_email_side(r.buyer_id, r.buyer_startup_id, 'delivered', p_order);
end;
$$;

create or replace function public.market_accept_delivery(p_order uuid)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  r public.market_orders;
begin
  select * into r from public.market_orders where id = p_order;
  if not found or not public.market_can_act(r.buyer_id, r.buyer_startup_id) then
    raise exception 'market_not_allowed';
  end if;
  if r.status <> 'delivered' then raise exception 'market_invalid_state'; end if;
  perform public.market_complete(p_order, 'buyer', auth.uid());
end;
$$;

create or replace function public.market_request_revision(p_order uuid, p_body text)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  r public.market_orders;
begin
  select * into r from public.market_orders where id = p_order for update;
  if not found or not public.market_can_act(r.buyer_id, r.buyer_startup_id) then
    raise exception 'market_not_allowed';
  end if;
  if r.status <> 'delivered' then raise exception 'market_invalid_state'; end if;
  -- Poprawki w cenie się skończyły: zostaje akceptacja albo spór.
  if r.revisions_used >= r.revisions_included then
    raise exception 'market_revisions_exhausted';
  end if;
  if char_length(trim(coalesce(p_body, ''))) < 10 then raise exception 'market_revision_body'; end if;

  insert into public.market_order_events (order_id, actor_id, kind, body)
  values (p_order, auth.uid(), 'revision', trim(p_body));
  update public.market_orders
     set status = 'in_progress', delivered_at = null, reminder_level = 0,
         revisions_used = revisions_used + 1, updated_at = now()
   where id = p_order;

  perform public.market_notify_side(r.seller_id, r.seller_startup_id, 'market_revision',
    '/app/market/orders/' || p_order, auth.uid(), r.title);
end;
$$;

-- Spór. Wykonawca: po prośbie o poprawki. Zamawiający: po oddaniu albo po
-- terminie. Moderacja widzi oś zamówienia od tej chwili.
create or replace function public.market_open_dispute(p_order uuid, p_reason text)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  r public.market_orders;
  v_buyer boolean;
  v_seller boolean;
begin
  select * into r from public.market_orders where id = p_order for update;
  if not found then raise exception 'market_not_allowed'; end if;
  v_buyer := public.market_can_act(r.buyer_id, r.buyer_startup_id);
  v_seller := public.market_can_act(r.seller_id, r.seller_startup_id);
  if not v_buyer and not v_seller then raise exception 'market_not_allowed'; end if;
  -- Spór rozstrzyga o pieniądzach. Bez wynagrodzenia nie ma o czym — zostaje
  -- anulowanie i zgłoszenie ogłoszenia.
  if r.payment_provider = 'none' then raise exception 'market_dispute_unpaid'; end if;

  if v_seller and not v_buyer then
    if r.status <> 'in_progress' or not exists (
      select 1 from public.market_order_events e where e.order_id = p_order and e.kind = 'revision'
    ) then
      raise exception 'market_dispute_not_yet';
    end if;
  else
    if not (r.status = 'delivered' or (r.status = 'in_progress' and r.due_at < now())) then
      raise exception 'market_dispute_not_yet';
    end if;
  end if;
  if char_length(trim(coalesce(p_reason, ''))) < 20 then raise exception 'market_reason_required'; end if;

  insert into public.market_disputes (order_id, opened_by, reason)
  values (p_order, auth.uid(), trim(p_reason));
  insert into public.market_order_events (order_id, actor_id, kind, body)
  values (p_order, auth.uid(), 'dispute_opened', trim(p_reason));
  update public.market_orders
     set status = 'disputed', cancel_requested_by = null, updated_at = now()
   where id = p_order;

  perform public.market_notify_side(
    case when v_buyer then r.seller_id else r.buyer_id end,
    case when v_buyer then r.seller_startup_id else r.buyer_startup_id end,
    'market_dispute_opened', '/app/market/orders/' || p_order, auth.uid(), r.title);
  perform public.market_email_side(
    case when v_buyer then r.seller_id else r.buyer_id end,
    case when v_buyer then r.seller_startup_id else r.buyer_startup_id end,
    'dispute_opened', p_order);
end;
$$;

-- Anulowanie za zgodą obu stron: jedna proponuje, druga potwierdza.
create or replace function public.market_request_cancel(p_order uuid)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  r public.market_orders;
  v_buyer boolean;
begin
  select * into r from public.market_orders where id = p_order for update;
  if not found then raise exception 'market_not_allowed'; end if;
  v_buyer := public.market_can_act(r.buyer_id, r.buyer_startup_id);
  if not v_buyer and not public.market_can_act(r.seller_id, r.seller_startup_id) then
    raise exception 'market_not_allowed';
  end if;
  if r.status not in ('in_progress', 'delivered') or r.cancel_requested_by is not null then
    raise exception 'market_invalid_state';
  end if;

  update public.market_orders set cancel_requested_by = auth.uid(), updated_at = now() where id = p_order;
  insert into public.market_order_events (order_id, actor_id, kind) values (p_order, auth.uid(), 'cancel_requested');
  perform public.market_notify_side(
    case when v_buyer then r.seller_id else r.buyer_id end,
    case when v_buyer then r.seller_startup_id else r.buyer_startup_id end,
    'market_cancel_requested', '/app/market/orders/' || p_order, auth.uid(), r.title);
end;
$$;

create or replace function public.market_respond_cancel(p_order uuid, p_accept boolean)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  r public.market_orders;
  v_requester_is_buyer boolean;
begin
  select * into r from public.market_orders where id = p_order for update;
  if not found or r.cancel_requested_by is null then raise exception 'market_invalid_state'; end if;

  -- Odpowiada druga strona niż ta, która zaproponowała.
  v_requester_is_buyer := exists (
    select 1 where (r.buyer_startup_id is null and r.buyer_id = r.cancel_requested_by)
       or (r.buyer_startup_id is not null and exists (
             select 1 from public.startup_members m
             where m.startup_id = r.buyer_startup_id and m.profile_id = r.cancel_requested_by)));
  if v_requester_is_buyer then
    if not public.market_can_act(r.seller_id, r.seller_startup_id) then raise exception 'market_not_allowed'; end if;
  else
    if not public.market_can_act(r.buyer_id, r.buyer_startup_id) then raise exception 'market_not_allowed'; end if;
  end if;

  if p_accept then
    perform public.market_refund(p_order, 'cancelled', auth.uid());
  else
    update public.market_orders set cancel_requested_by = null, updated_at = now() where id = p_order;
    insert into public.market_order_events (order_id, actor_id, kind) values (p_order, auth.uid(), 'cancel_declined');
  end if;
end;
$$;

-- Wykonawca nic nie oddał, a termin minął o `late_cancel_days`:
-- zamawiający anuluje sam, z pełnym zwrotem, bez moderacji.
create or replace function public.market_cancel_late(p_order uuid)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  r public.market_orders;
  s public.market_settings;
begin
  select * into r from public.market_orders where id = p_order for update;
  select * into s from public.market_settings where id;
  if not found or not public.market_can_act(r.buyer_id, r.buyer_startup_id) then
    raise exception 'market_not_allowed';
  end if;
  if r.status <> 'in_progress'
     or r.due_at + make_interval(days => s.late_cancel_days) > now()
     or exists (select 1 from public.market_order_events e
                where e.order_id = p_order and e.kind = 'delivery') then
    raise exception 'market_cancel_not_yet';
  end if;
  perform public.market_refund(p_order, 'late_cancelled', auth.uid());
end;
$$;

-- ---- Opinie i zgłoszenia ---------------------------------------------------

create or replace function public.market_leave_review(p_order uuid, p_rating integer, p_body text)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  r public.market_orders;
  s public.market_settings;
  v_dir text;
begin
  select * into r from public.market_orders where id = p_order;
  if not found then raise exception 'market_not_allowed'; end if;
  select * into s from public.market_settings where id;
  if public.market_can_act(r.buyer_id, r.buyer_startup_id) then
    v_dir := 'buyer';
  elsif public.market_can_act(r.seller_id, r.seller_startup_id) then
    v_dir := 'seller';
  else
    raise exception 'market_not_allowed';
  end if;
  if r.status <> 'completed' or r.completed_at + make_interval(days => s.review_days) < now() then
    raise exception 'market_review_closed';
  end if;
  if p_rating is null or p_rating < 1 or p_rating > 5 then raise exception 'market_invalid'; end if;
  if exists (select 1 from public.market_reviews where order_id = p_order and direction = v_dir) then
    raise exception 'market_review_exists';
  end if;

  insert into public.market_reviews (
    order_id, direction, author_id, author_startup_id, subject_id, subject_startup_id, rating, body
  ) values (
    p_order, v_dir, auth.uid(),
    case when v_dir = 'buyer' then r.buyer_startup_id else r.seller_startup_id end,
    case when v_dir = 'buyer' then r.seller_id else r.buyer_id end,
    case when v_dir = 'buyer' then r.seller_startup_id else r.buyer_startup_id end,
    p_rating, nullif(left(trim(coalesce(p_body, '')), 1000), '')
  );

  -- Druga strona dostaje znać — treść zobaczy po wystawieniu swojej opinii.
  perform public.market_notify_side(
    case when v_dir = 'buyer' then r.seller_id else r.buyer_id end,
    case when v_dir = 'buyer' then r.seller_startup_id else r.buyer_startup_id end,
    'market_review_received', '/app/market/orders/' || p_order, auth.uid(), r.title);
end;
$$;

create or replace function public.market_report_listing(p_listing uuid, p_reason text)
returns void
language plpgsql security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.market_listings where id = p_listing) then
    raise exception 'market_not_found';
  end if;
  if char_length(trim(coalesce(p_reason, ''))) < 10 then raise exception 'market_reason_required'; end if;
  insert into public.market_reports (listing_id, reporter_id, reason)
  values (p_listing, auth.uid(), trim(p_reason))
  on conflict do nothing;
end;
$$;

-- Zgłoszenie oferty: zgłasza strona, do której trafiła (tylko ona ją widzi).
create or replace function public.market_report_offer(p_offer uuid, p_reason text)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  o public.market_offers;
begin
  select * into o from public.market_offers where id = p_offer;
  if not found or not public.market_is_side(o.buyer_id, o.buyer_startup_id) then
    raise exception 'market_not_allowed';
  end if;
  if char_length(trim(coalesce(p_reason, ''))) < 10 then raise exception 'market_reason_required'; end if;
  insert into public.market_reports (listing_id, offer_id, reporter_id, reason)
  values (o.listing_id, p_offer, auth.uid(), trim(p_reason))
  on conflict do nothing;
end;
$$;

-- ---- Moderacja -----------------------------------------------------------

create or replace function public.market_resolve_dispute(
  p_order uuid, p_resolution text, p_note text, p_days integer
)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  r public.market_orders;
begin
  if not public.is_platform_moderator() then raise exception 'market_not_allowed'; end if;
  select * into r from public.market_orders where id = p_order for update;
  if not found or r.status <> 'disputed' then raise exception 'market_invalid_state'; end if;
  if char_length(trim(coalesce(p_note, ''))) < 20 then raise exception 'market_resolution_note'; end if;

  update public.market_disputes
     set status = 'resolved', resolution = p_resolution, resolution_note = trim(p_note),
         resolved_by = auth.uid(), resolved_at = now()
   where order_id = p_order and status = 'open';

  if p_resolution = 'scope' then
    -- Wiążący zakres: praca wraca do wykonawcy z nowym terminem.
    insert into public.market_order_events (order_id, actor_id, kind, body)
    values (p_order, auth.uid(), 'resolution_scope', trim(p_note));
    update public.market_orders
       set status = 'in_progress', delivered_at = null, reminder_level = 0,
           due_at = now() + make_interval(days => greatest(coalesce(p_days, 7), 1)),
           updated_at = now()
     where id = p_order;
  elsif p_resolution = 'release' then
    insert into public.market_order_events (order_id, actor_id, kind, body)
    values (p_order, auth.uid(), 'message', trim(p_note));
    perform public.market_complete(p_order, 'moderator', auth.uid());
  elsif p_resolution = 'refund' then
    perform public.market_refund(p_order, 'resolution_refund', auth.uid());
    update public.market_order_events set body = trim(p_note)
     where id = (select id from public.market_order_events
                 where order_id = p_order and kind = 'resolution_refund'
                 order by created_at desc limit 1);
  else
    raise exception 'market_invalid';
  end if;

  perform public.market_notify_side(r.buyer_id, r.buyer_startup_id, 'market_dispute_resolved',
    '/app/market/orders/' || p_order, auth.uid(), r.title);
  perform public.market_notify_side(r.seller_id, r.seller_startup_id, 'market_dispute_resolved',
    '/app/market/orders/' || p_order, auth.uid(), r.title);
  perform public.market_email_side(r.buyer_id, r.buyer_startup_id, 'dispute_resolved', p_order);
  perform public.market_email_side(r.seller_id, r.seller_startup_id, 'dispute_resolved', p_order);
end;
$$;

-- Zgłoszenie ogłoszenia: „ukryj” chowa ogłoszenie. Zgłoszenie oferty:
-- „ukryj” odrzuca ofertę. Zamyka wszystkie otwarte zgłoszenia tej samej rzeczy.
create or replace function public.market_resolve_report(p_report uuid, p_hide boolean, p_note text)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  rep public.market_reports;
begin
  if not public.is_platform_moderator() then raise exception 'market_not_allowed'; end if;
  select * into rep from public.market_reports where id = p_report for update;
  if not found or rep.status <> 'open' then raise exception 'market_invalid_state'; end if;

  if p_hide and rep.offer_id is null then
    update public.market_listings
       set status = 'hidden', hidden_reason = nullif(trim(coalesce(p_note, '')), ''),
           hidden_at = now(), updated_at = now()
     where id = rep.listing_id;
    update public.market_offers set status = 'rejected', responded_at = now()
     where listing_id = rep.listing_id and status = 'pending';
  elsif p_hide then
    update public.market_offers set status = 'rejected', responded_at = now()
     where id = rep.offer_id and status = 'pending';
  end if;

  update public.market_reports
     set status = 'resolved', resolution = case when p_hide then 'hidden' else 'dismissed' end,
         resolved_by = auth.uid(), resolved_at = now()
   where status = 'open' and listing_id = rep.listing_id
     and offer_id is not distinct from rep.offer_id;
end;
$$;

-- Blokada konta w marketplace. Zablokowany nie wystawi ogłoszenia, zapytania
-- ani oferty; jego czekające oferty i zapytania wygasają, a otwarte
-- ogłoszenia znikają z list. Zamówienia w toku zostają — druga strona
-- nie może na blokadzie stracić.
create or replace function public.market_apply_ban(
  p_profile uuid, p_banned boolean, p_reason text, p_actor uuid
)
returns void
language plpgsql security definer
set search_path = public
as $$
begin
  if p_banned then
    insert into public.market_bans (profile_id, reason, created_by)
    values (p_profile, nullif(left(trim(coalesce(p_reason, '')), 300), ''), p_actor)
    on conflict (profile_id) do update
      set reason = excluded.reason, created_by = excluded.created_by, created_at = now();
    update public.market_offers set status = 'withdrawn', responded_at = now()
     where seller_id = p_profile and status = 'pending'
       and not exists (select 1 from public.market_orders x
                       where x.offer_id = market_offers.id and x.status = 'awaiting_payment');
    update public.market_inquiries set status = 'withdrawn', responded_at = now()
     where buyer_id = p_profile and status = 'pending';
    update public.market_listings
       set status = 'hidden', hidden_reason = 'ban', hidden_at = now(), updated_at = now()
     where author_id = p_profile and status in ('open', 'paused');
  else
    delete from public.market_bans where profile_id = p_profile;
  end if;
end;
$$;

revoke all on function public.market_apply_ban(uuid, boolean, text, uuid) from public;

create or replace function public.market_set_ban(p_profile uuid, p_banned boolean, p_reason text)
returns void
language plpgsql security definer
set search_path = public
as $$
begin
  if not public.is_platform_moderator() then raise exception 'market_not_allowed'; end if;
  if p_profile = auth.uid() then raise exception 'market_not_allowed'; end if;
  perform public.market_apply_ban(p_profile, p_banned, p_reason, auth.uid());
end;
$$;

-- Lista blokad dla Moderacji.
create or replace function public.market_ban_list()
returns table (profile_id uuid, name text, reason text, created_at timestamptz)
language plpgsql stable security definer
set search_path = public
as $$
begin
  if not public.is_platform_moderator() then raise exception 'market_not_allowed'; end if;
  return query
  select b.profile_id, coalesce(nullif(trim(p.public_name), ''), p.full_name), b.reason, b.created_at
  from public.market_bans b
  left join public.profiles p on p.id = b.profile_id
  order by b.created_at desc
  limit 200;
end;
$$;

-- Kolejka moderacji: spory, zgłoszone ogłoszenia i zgłoszone oferty
-- (najstarsze na górze). Przy zgłoszeniu: kto jest autorem i czy ma blokadę.
create or replace function public.market_moderation_queue()
returns table (
  kind text, id uuid, order_id uuid, listing_id uuid, title text, reason text,
  opened_at timestamptz, paid_at timestamptz, amount integer, report_count integer,
  offer_id uuid, offer_message text, owner_id uuid, owner_name text, owner_banned boolean
)
language plpgsql stable security definer
set search_path = public
as $$
begin
  if not public.is_platform_moderator() then raise exception 'market_not_allowed'; end if;
  return query
  select 'dispute'::text, d.id, o.id, o.listing_id, o.title, d.reason,
         d.opened_at, o.paid_at, o.amount, 0,
         null::uuid, null::text, null::uuid, null::text, null::boolean
  from public.market_disputes d
  join public.market_orders o on o.id = d.order_id
  where d.status = 'open'
  union all
  select 'report'::text, min(rp.id::text)::uuid, null::uuid, l.id, l.title,
         string_agg(rp.reason, ' · ' order by rp.created_at),
         min(rp.created_at), null::timestamptz, null::integer, count(*)::integer,
         null::uuid, null::text, l.author_id,
         (select coalesce(nullif(trim(p.public_name), ''), p.full_name) from public.profiles p where p.id = l.author_id),
         public.is_market_banned(l.author_id)
  from public.market_reports rp
  join public.market_listings l on l.id = rp.listing_id
  where rp.status = 'open' and rp.offer_id is null
  group by l.id, l.title, l.author_id
  union all
  select 'offer_report'::text, min(rp.id::text)::uuid, null::uuid, l.id, l.title,
         string_agg(rp.reason, ' · ' order by rp.created_at),
         min(rp.created_at), null::timestamptz, null::integer, count(*)::integer,
         o.id, left(o.message, 400), o.seller_id,
         (select coalesce(nullif(trim(p.public_name), ''), p.full_name) from public.profiles p where p.id = o.seller_id),
         public.is_market_banned(o.seller_id)
  from public.market_reports rp
  join public.market_offers o on o.id = rp.offer_id
  join public.market_listings l on l.id = rp.listing_id
  where rp.status = 'open'
  group by l.id, l.title, o.id, o.message, o.seller_id
  order by 7 asc;
end;
$$;

-- ---------------------------------------------------------------------------
-- Uprawnienia do funkcji
-- ---------------------------------------------------------------------------

do $$
declare
  f text;
begin
  foreach f in array array[
    'market_save_listing(uuid, jsonb)',
    'market_listing_action(uuid, text)',
    'market_delete_listing(uuid)',
    'market_mock_connect()',
    'market_set_team_payout(uuid, uuid)',
    'market_send_inquiry(uuid, uuid, text)',
    'market_decline_inquiry(uuid, text)',
    'market_withdraw_inquiry(uuid)',
    'market_send_offer(uuid, uuid, uuid, integer, integer, text)',
    'market_withdraw_offer(uuid)',
    'market_reject_offer(uuid)',
    'market_open_conversation(uuid)',
    'market_accept_offer(uuid)',
    'market_cancel_unpaid(uuid)',
    'market_mock_pay(uuid)',
    'market_post_message(uuid, text)',
    'market_deliver(uuid, text, text[], jsonb)',
    'market_accept_delivery(uuid)',
    'market_request_revision(uuid, text)',
    'market_open_dispute(uuid, text)',
    'market_request_cancel(uuid)',
    'market_respond_cancel(uuid, boolean)',
    'market_cancel_late(uuid)',
    'market_leave_review(uuid, integer, text)',
    'market_report_listing(uuid, text)',
    'market_report_offer(uuid, text)',
    'market_resolve_dispute(uuid, text, text, integer)',
    'market_resolve_report(uuid, boolean, text)',
    'market_set_ban(uuid, boolean, text)',
    'market_ban_list()',
    'market_moderation_queue()'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 8. Zegar
-- ---------------------------------------------------------------------------
-- Wygasanie zleceń, przypomnienia o automatycznej akceptacji (3. i 6. dzień)
-- i sama automatyczna akceptacja. Wołany przez pg_cron co 15 minut (niżej)
-- oraz przez cron aplikacji (`/api/market/cron`).

create or replace function public.market_tick()
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  s public.market_settings;
  r record;
  v_auto integer := 0;
  v_reminders integer := 0;
begin
  select * into s from public.market_settings where id;

  -- Zlecenia po terminie ważności: oferty odpadają, ogłoszenie się zamyka.
  update public.market_offers o set status = 'rejected', responded_at = now()
    from public.market_listings l
   where o.listing_id = l.id and o.status = 'pending' and o.inquiry_id is null
     and l.kind = 'job' and l.status = 'open' and l.expires_at <= now()
     and not exists (select 1 from public.market_orders x
                     where x.offer_id = o.id and x.status = 'awaiting_payment');
  update public.market_listings set status = 'closed', updated_at = now()
   where kind = 'job' and status = 'open' and expires_at <= now();

  -- Przypomnienia: 3. dzień (poziom 1) i 6. dzień (poziom 2) od oddania.
  for r in
    select * from public.market_orders
    where status = 'delivered'
      and ((reminder_level = 0 and delivered_at <= now() - interval '3 days')
        or (reminder_level = 1 and delivered_at <= now() - make_interval(days => greatest(s.auto_accept_days - 1, 1))))
  loop
    update public.market_orders set reminder_level = reminder_level + 1 where id = r.id;
    perform public.market_notify_side(r.buyer_id, r.buyer_startup_id, 'market_auto_accept_soon',
      '/app/market/orders/' || r.id, null, r.title);
    perform public.market_email_side(r.buyer_id, r.buyer_startup_id, 'auto_accept_soon', r.id);
    v_reminders := v_reminders + 1;
  end loop;

  -- Automatyczna akceptacja po `auto_accept_days` milczenia.
  for r in
    select id from public.market_orders
    where status = 'delivered'
      and delivered_at <= now() - make_interval(days => s.auto_accept_days)
  loop
    perform public.market_complete(r.id, 'auto', null);
    v_auto := v_auto + 1;
  end loop;

  -- Stara kolejka maili: wysłane po 30 dniach, niewysłane po 7 (bez
  -- skonfigurowanej poczty rosłaby bez końca).
  delete from public.market_email_outbox
   where (sent_at is not null and sent_at < now() - interval '30 days')
      or (sent_at is null and created_at < now() - interval '7 days');

  return jsonb_build_object('auto_accepted', v_auto, 'reminders', v_reminders);
end;
$$;

revoke all on function public.market_tick() from public, anon, authenticated;

-- Zegar wołany przy wejściu na marketplace — automatyczna akceptacja działa
-- też bez `pg_cron` (pomysł z 068). Bezpieczny dla każdego zalogowanego:
-- rusza wyłącznie rzeczy po terminie i najwyżej raz na 5 minut.
create or replace function public.market_tick_light()
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  v_last timestamptz;
begin
  if public.market_mode() = 'off' then return; end if;
  select last_tick_at into v_last from public.market_settings where id for update skip locked;
  if not found then return; end if;
  if v_last is not null and v_last > now() - interval '5 minutes' then return; end if;
  update public.market_settings set last_tick_at = now() where id;
  perform public.market_tick();
end;
$$;

revoke all on function public.market_tick_light() from public, anon;
grant execute on function public.market_tick_light() to authenticated;

-- ---------------------------------------------------------------------------
-- 9. Funkcje systemowe (webhook Stripe, cron aplikacji) — tylko service_role
-- ---------------------------------------------------------------------------

create or replace function public.market_sys_mark_paid(
  p_order uuid, p_checkout_ref text, p_payment_ref text, p_fee integer
)
returns void
language plpgsql security definer
set search_path = public
as $$
begin
  if p_checkout_ref is not null and not exists (
    select 1 from public.market_orders where id = p_order and checkout_ref = p_checkout_ref
  ) then
    raise exception 'market_checkout_mismatch';
  end if;
  perform public.market_apply_paid(p_order, p_payment_ref, p_fee, null);
end;
$$;

create or replace function public.market_sys_set_checkout(p_order uuid, p_ref text)
returns void
language sql security definer
set search_path = public
as $$
  update public.market_orders set checkout_ref = p_ref, updated_at = now()
   where id = p_order and status = 'awaiting_payment';
$$;

create or replace function public.market_sys_set_payout_account(
  p_profile uuid, p_ref text, p_ready boolean
)
returns void
language sql security definer
set search_path = public
as $$
  insert into public.market_payout_accounts (profile_id, provider, account_ref, ready)
  values (p_profile, 'stripe', p_ref, p_ready)
  on conflict (profile_id) do update
    set provider = 'stripe', account_ref = excluded.account_ref,
        ready = excluded.ready, updated_at = now();
$$;

create or replace function public.market_sys_account_updated(p_ref text, p_ready boolean)
returns void
language sql security definer
set search_path = public
as $$
  update public.market_payout_accounts set ready = p_ready, updated_at = now()
   where provider = 'stripe' and account_ref = p_ref;
$$;

-- Wypłaty i zwroty do wykonania przez aplikację.
create or replace function public.market_sys_money_due()
returns table (
  kind text, order_id uuid, amount integer, payment_ref text,
  account_ref text, payout_profile_id uuid
)
language sql stable security definer
set search_path = public
as $$
  select 'payout', o.id, o.payout_amount, o.payment_ref, a.account_ref, o.payout_profile_id
  from public.market_orders o
  left join public.market_payout_accounts a on a.profile_id = o.payout_profile_id
  where o.payment_provider = 'stripe' and o.payout_status = 'pending'
  union all
  select 'refund', o.id, o.amount, o.payment_ref, null, null
  from public.market_orders o
  where o.payment_provider = 'stripe' and o.refund_status = 'pending'
  limit 50;
$$;

create or replace function public.market_sys_record_payout(
  p_order uuid, p_ref text, p_error text
)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  r public.market_orders;
begin
  select * into r from public.market_orders where id = p_order for update;
  if not found or r.payout_status not in ('pending', 'failed') then return; end if;
  if p_error is not null then
    update public.market_orders set payout_status = 'failed', payout_error = left(p_error, 500),
           updated_at = now() where id = p_order;
    return;
  end if;
  update public.market_orders set payout_status = 'paid', payout_ref = p_ref, payout_at = now(),
         payout_error = null, updated_at = now() where id = p_order;
  insert into public.market_order_events (order_id, actor_id, kind) values (p_order, null, 'payout_sent');
  perform public.push_notification(
    r.payout_profile_id, 'market_payout_sent', '/app/market/orders/' || p_order,
    null, r.seller_startup_id, r.title, false);
  perform public.market_email_side(r.payout_profile_id, null, 'payout_sent', p_order);
end;
$$;

create or replace function public.market_sys_record_refund(
  p_order uuid, p_ref text, p_error text
)
returns void
language plpgsql security definer
set search_path = public
as $$
begin
  if p_error is not null then
    update public.market_orders set refund_status = 'failed', refund_error = left(p_error, 500),
           updated_at = now() where id = p_order and refund_status in ('pending', 'failed');
    return;
  end if;
  update public.market_orders set refund_status = 'done', refund_ref = p_ref, refund_error = null,
         updated_at = now() where id = p_order and refund_status in ('pending', 'failed');
  if found then
    insert into public.market_order_events (order_id, actor_id, kind) values (p_order, null, 'refund_sent');
  end if;
end;
$$;

-- Maile do wysłania: adres z `auth.users` i język odbiorcy.
create or replace function public.market_sys_email_due()
returns table (
  id uuid, email text, locale text, kind text, order_id uuid, title text
)
language sql stable security definer
set search_path = public
as $$
  select q.id, u.email::text, p.locale, q.kind, q.order_id, o.title
  from public.market_email_outbox q
  join auth.users u on u.id = q.profile_id
  join public.profiles p on p.id = q.profile_id
  left join public.market_orders o on o.id = q.order_id
  where q.sent_at is null and q.attempts < 5
  order by q.created_at
  limit 50;
$$;

create or replace function public.market_sys_email_done(p_id uuid, p_error text)
returns void
language sql security definer
set search_path = public
as $$
  update public.market_email_outbox
     set sent_at = case when p_error is null then now() else null end,
         attempts = attempts + 1,
         last_error = p_error
   where id = p_id;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'market_sys_mark_paid(uuid, text, text, integer)',
    'market_sys_set_checkout(uuid, text)',
    'market_sys_set_payout_account(uuid, text, boolean)',
    'market_sys_account_updated(text, boolean)',
    'market_sys_money_due()',
    'market_sys_record_payout(uuid, text, text)',
    'market_sys_record_refund(uuid, text, text)',
    'market_sys_email_due()',
    'market_sys_email_done(uuid, text)',
    'market_tick()'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    if exists (select 1 from pg_roles where rolname = 'service_role') then
      execute format('grant execute on function public.%s to service_role', f);
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Powiadomienia: nowe rodzaje
-- ---------------------------------------------------------------------------

alter table public.notifications drop constraint if exists notification_kind_valid;
alter table public.notifications
  add constraint notification_kind_valid check (kind in (
    'contact_received', 'contact_accepted', 'message_received',
    'join_application', 'join_invite', 'join_accepted', 'join_declined',
    'invite_accepted', 'invite_declined',
    'goal_assigned', 'task_assigned', 'goal_blocked', 'goal_due',
    'invite_link_joined',
    'market_inquiry_received', 'market_inquiry_declined',
    'market_offer_received', 'market_offer_rejected',
    'market_order_paid', 'market_order_message', 'market_delivered', 'market_revision',
    'market_accepted', 'market_auto_accept_soon', 'market_payout_sent', 'market_refunded',
    'market_dispute_opened', 'market_dispute_resolved', 'market_cancel_requested',
    'market_order_started', 'market_order_cancelled', 'market_review_received'
  ));

-- ---------------------------------------------------------------------------
-- 9b. Zgodność z Panelem testowym i panelem wyników
-- ---------------------------------------------------------------------------
-- Gałąź `feature/founder-tools` (068) ma kolejkę zgłoszeń w Panelu testowym
-- (`content_reports`: zlecenie, oferta, rola, profil) i blokadę z tego panelu.
-- Te funkcje czytały kolumny pierwszej wersji (`created_by`, `profile_id`),
-- więc dostają wersję na nasze kolumny. Tylko tam, gdzie `content_reports`
-- istnieje — na bazie bez 068 nie ma czego poprawiać.

do $outer$
begin
  if to_regclass('public.content_reports') is not null then
    execute $f$
      create or replace function public.tester_reports()
      returns table (
        id uuid, target_type text, target_id uuid, reason text, details text, created_at timestamptz,
        reporter_name text, target_label text, target_owner uuid, target_owner_name text,
        owner_banned boolean, open_reports integer
      )
      language plpgsql stable security definer
      set search_path = public
      as $$
      begin
        if not public.is_platform_tester() then raise exception 'not_allowed'; end if;
        return query
        with base as (
          select r.*,
            case r.target_type
              when 'listing' then (select l.title from market_listings l where l.id = r.target_id)
              when 'offer'   then (select left(o.message, 160) from market_offers o where o.id = r.target_id)
              when 'role'    then (select ro.title from startup_open_roles ro where ro.id = r.target_id)
              when 'profile' then (select coalesce(nullif(trim(p.public_name), ''), p.full_name) from profiles p where p.id = r.target_id)
            end as label,
            case r.target_type
              when 'listing' then (select l.author_id from market_listings l where l.id = r.target_id)
              when 'offer'   then (select o.seller_id from market_offers o where o.id = r.target_id)
              when 'role'    then null
              when 'profile' then r.target_id
            end as owner
          from content_reports r
          where r.status = 'open'
        )
        select b.id, b.target_type, b.target_id, b.reason, b.details, b.created_at,
               (select coalesce(nullif(trim(p.public_name), ''), p.full_name) from profiles p where p.id = b.reporter_id),
               b.label, b.owner,
               (select coalesce(nullif(trim(p.public_name), ''), p.full_name) from profiles p where p.id = b.owner),
               public.is_market_banned(b.owner),
               (select count(*)::integer from content_reports r2
                 where r2.status = 'open' and r2.target_type = b.target_type and r2.target_id = b.target_id)
        from base b
        order by b.created_at asc
        limit 200;
      end;
      $$;
    $f$;

    execute $f$
      create or replace function public.tester_set_market_ban(p_profile_id uuid, p_banned boolean, p_reason text default null)
      returns void
      language plpgsql security definer
      set search_path = public
      as $$
      begin
        if not public.is_platform_tester() then raise exception 'not_allowed'; end if;
        perform public.market_apply_ban(p_profile_id, p_banned, p_reason, auth.uid());
      end;
      $$;
    $f$;
  end if;
end $outer$;

-- Panel wyników (069) liczył marketplace po kolumnach pierwszej wersji.
-- Te same klucze JSON, liczone z naszych tabel: „w realizacji” i
-- „zakończone” to teraz zamówienia, „opinie” — opinie zamawiających
-- o wykonawcach, „zgłoszenia” — kolejka Moderacji. Tylko gdy 069 jest w bazie.
do $outer$
begin
  if to_regprocedure('public.is_metrics_viewer()') is not null then
    execute $f$
create or replace function public.metrics_overview()
returns jsonb
language plpgsql stable security definer
set search_path = public
as $$
declare
  result jsonb;
begin
  if not public.is_metrics_viewer() then
    raise exception 'not_allowed';
  end if;

  with
  activity as (
    select answered_by as uid, updated_at as at from stage_answers where answered_by is not null
    union all select sender_id, created_at from messages
    union all select seller_id, created_at from market_offers
    union all select author_id, created_at from market_listings
    union all select created_by, created_at from startup_join_requests where created_by is not null
  ),
  weeks as (
    select generate_series(
      date_trunc('week', now()) - interval '7 weeks',
      date_trunc('week', now()),
      interval '1 week') as wk
  ),
  weekly as (
    select w.wk,
      (select count(*) from profiles p where p.created_at >= w.wk and p.created_at < w.wk + interval '1 week') as new_accounts,
      (select count(*) from profiles p where p.onboarding_completed_at >= w.wk and p.onboarding_completed_at < w.wk + interval '1 week') as onboarded,
      (select count(distinct a.uid) from activity a where a.at >= w.wk and a.at < w.wk + interval '1 week') as active
    from weeks w
  ),
  cohorts as (
    select date_trunc('week', p.created_at) as wk, p.id
    from profiles p
    where p.created_at >= date_trunc('week', now()) - interval '7 weeks'
  ),
  retention as (
    select c.wk,
      count(*) as size,
      count(*) filter (where exists (select 1 from activity a where a.uid = c.id
        and a.at >= c.wk + interval '1 week' and a.at < c.wk + interval '2 weeks')) as w1,
      count(*) filter (where exists (select 1 from activity a where a.uid = c.id
        and a.at >= c.wk + interval '2 weeks' and a.at < c.wk + interval '3 weeks')) as w2,
      count(*) filter (where exists (select 1 from activity a where a.uid = c.id
        and a.at >= c.wk + interval '4 weeks' and a.at < c.wk + interval '5 weeks')) as w4
    from cohorts c
    group by c.wk
  ),
  idea_done as (
    select distinct m.profile_id
    from startup_members m
    join startup_stages ss on ss.startup_id = m.startup_id and ss.status = 'completed'
    join stage_templates t on t.id = ss.template_id and t.key = 'idea'
  )
  select jsonb_build_object(
    'generated_at', now(),
    'totals', jsonb_build_object(
      'accounts',        (select count(*) from profiles),
      'onboarded',       (select count(*) from profiles where onboarding_completed_at is not null),
      'startups',        (select count(*) from startups),
      'active_7d',       (select count(distinct uid) from activity where at > now() - interval '7 days'),
      'active_30d',      (select count(distinct uid) from activity where at > now() - interval '30 days')
    ),
    'paths', coalesce((
      select jsonb_object_agg(coalesce(onboarding_path, 'none'), n)
      from (select onboarding_path, count(*) as n from profiles group by onboarding_path) x
    ), '{}'::jsonb),
    'funnel', jsonb_build_array(
      (select count(*) from profiles),
      (select count(*) from profiles where onboarding_completed_at is not null),
      (select count(distinct profile_id) from startup_members),
      (select count(distinct answered_by) from stage_answers where answered_by is not null),
      (select count(*) from idea_done)
    ),
    'weekly', coalesce((
      select jsonb_agg(jsonb_build_object('week', to_char(wk, 'YYYY-MM-DD'),
        'new_accounts', new_accounts, 'onboarded', onboarded, 'active', active) order by wk)
      from weekly
    ), '[]'::jsonb),
    'retention', coalesce((
      select jsonb_agg(jsonb_build_object('week', to_char(wk, 'YYYY-MM-DD'),
        'size', size, 'w1', w1, 'w2', w2, 'w4', w4) order by wk)
      from retention
    ), '[]'::jsonb),
    'stages', coalesce((
      select jsonb_agg(jsonb_build_object('key', t.key, 'started', coalesce(s.started, 0),
        'completed', coalesce(s.completed, 0)) order by t.position)
      from (select distinct on (key) key, position, id from stage_templates order by key, version desc) t
      left join (
        select t2.key, count(*) as started, count(*) filter (where ss.status = 'completed') as completed
        from startup_stages ss join stage_templates t2 on t2.id = ss.template_id
        group by t2.key
      ) s on s.key = t.key
    ), '[]'::jsonb),
    'social', jsonb_build_object(
      'public_profiles',   (select count(*) from profiles where is_discoverable),
      'public_startups',   (select count(*) from public_startups),
      'open_roles',        (select count(*) from startup_open_roles where is_open),
      'applications',      (select count(*) from startup_join_requests where direction = 'application'),
      'applications_accepted', (select count(*) from startup_join_requests where direction = 'application' and status = 'accepted'),
      'contacts',          (select count(*) from contact_signals),
      'contacts_accepted', (select count(*) from contact_signals where status = 'accepted'),
      'messages_7d',       (select count(*) from messages where created_at > now() - interval '7 days')
    ),
    'market', jsonb_build_object(
      'listings',    (select count(*) from market_listings),
      'open',        (select count(*) from market_listings where status = 'open'),
      'in_work',     (select count(*) from market_orders where status in ('in_progress', 'delivered', 'disputed')),
      'completed',   (select count(*) from market_orders where status = 'completed'),
      'unpaid',      (select count(*) from market_listings where is_unpaid),
      'offers',      (select count(*) from market_offers),
      'reviews',     (select count(*) from market_reviews where direction = 'buyer'),
      'avg_rating',  (select round(avg(rating)::numeric, 2) from market_reviews where direction = 'buyer'),
      'reports_open',(select count(*) from market_reports where status = 'open')
    ),
    'tools', jsonb_build_object(
      'personas',    (select count(*) from startup_personas),
      'simulations', (select count(*) from market_simulations)
    )
  ) into result;

  return result;
end;
$$;
    $f$;
  end if;
end $outer$;

-- ---------------------------------------------------------------------------
-- 10. Pliki
-- ---------------------------------------------------------------------------
-- `market-files` (prywatny): oddania pracy, `<order_id>/<plik>`. Widzą strony
-- zamówienia, a moderacja wyłącznie po otwarciu sporu.
-- `market-portfolio` (publiczny odczyt): obrazy usług, `<profile_id>/<plik>`.

insert into storage.buckets (id, name, public, file_size_limit)
values ('market-files', 'market-files', false, 26214400)
on conflict (id) do update set file_size_limit = excluded.file_size_limit;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('market-portfolio', 'market-portfolio', true, 10485760,
        array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do update
  set public = true, file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.market_file_order(p_name text)
returns uuid
language plpgsql stable
as $$
begin
  return ((storage.foldername(p_name))[1])::uuid;
exception when others then
  return null;
end;
$$;

drop policy if exists market_files_read on storage.objects;
create policy market_files_read on storage.objects
  for select to authenticated using (
    bucket_id = 'market-files'
    and (public.market_is_order_party(public.market_file_order(name))
      or public.market_moderator_can_see(public.market_file_order(name)))
  );

drop policy if exists market_files_write on storage.objects;
create policy market_files_write on storage.objects
  for insert to authenticated with check (
    bucket_id = 'market-files'
    and exists (
      select 1 from public.market_orders o
      where o.id = public.market_file_order(name)
        and o.status = 'in_progress'
        and public.market_can_act(o.seller_id, o.seller_startup_id)
    )
  );

drop policy if exists market_files_delete on storage.objects;
create policy market_files_delete on storage.objects
  for delete to authenticated using (
    bucket_id = 'market-files'
    and public.market_is_order_party(public.market_file_order(name))
  );

drop policy if exists market_portfolio_read on storage.objects;
create policy market_portfolio_read on storage.objects
  for select using (bucket_id = 'market-portfolio');

drop policy if exists market_portfolio_write on storage.objects;
create policy market_portfolio_write on storage.objects
  for insert to authenticated with check (
    bucket_id = 'market-portfolio'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists market_portfolio_delete on storage.objects;
create policy market_portfolio_delete on storage.objects
  for delete to authenticated using (
    bucket_id = 'market-portfolio'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------------------------------------------------------------------------
-- 11. Usuwanie
-- ---------------------------------------------------------------------------
-- Opłacone, niezakończone zamówienie to cudze pieniądze w zawieszeniu.
-- Konto i startup nie znikną, dopóki takie istnieje.

create or replace function public.market_active_order_for(p_profile uuid, p_startup uuid)
returns text
language sql stable security definer
set search_path = public
as $$
  select o.title from public.market_orders o
  where o.status in ('in_progress', 'delivered', 'disputed')
    and ((p_profile is not null and o.buyer_startup_id is null and o.buyer_id = p_profile)
      or (p_profile is not null and o.seller_startup_id is null and o.seller_id = p_profile)
      or (p_startup is not null and (o.buyer_startup_id = p_startup or o.seller_startup_id = p_startup)))
  limit 1;
$$;

revoke all on function public.market_active_order_for(uuid, uuid) from public;
grant execute on function public.market_active_order_for(uuid, uuid) to authenticated;

-- Strażnik startupu. Blokuje także kaskadę z usuwania konta — celowo:
-- zamówienia w toku nie wolno osierocić niczym.
create or replace function public.market_guard_startup_delete()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  v_title text;
begin
  v_title := public.market_active_order_for(null, old.id);
  if v_title is not null then
    raise exception 'market_active_order: %', v_title;
  end if;
  return old;
end;
$$;

drop trigger if exists startups_market_guard on public.startups;
create trigger startups_market_guard
  before delete on public.startups
  for each row execute function public.market_guard_startup_delete();

-- Usunięcie konta: najpierw sprawdzenie zamówień — własnych i zespołów,
-- które zniknęłyby razem z kontem (jedyny Founder). Osobna funkcja, bo
-- aplikacja pyta o to PRZED sprzątaniem plików: odmowa po skasowaniu
-- avatara zostawiłaby konto bez zdjęcia.
create or replace function public.market_account_delete_blocker()
returns text
language plpgsql stable security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  v_title text;
begin
  if uid is null then return null; end if;
  v_title := public.market_active_order_for(uid, null);
  if v_title is null then
    select public.market_active_order_for(null, m.startup_id) into v_title
    from public.startup_members m
    where m.profile_id = uid and m.role = 'founder'
      and public.market_active_order_for(null, m.startup_id) is not null
      and not exists (select 1 from public.startup_members x
                      where x.startup_id = m.startup_id and x.role = 'founder'
                        and x.profile_id <> uid)
    limit 1;
  end if;
  return v_title;
end;
$$;

revoke all on function public.market_account_delete_blocker() from public;
grant execute on function public.market_account_delete_blocker() to authenticated;

create or replace function public.delete_own_account()
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  v_title text;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;

  v_title := public.market_account_delete_blocker();
  if v_title is not null then
    raise exception 'market_active_order: %', v_title;
  end if;

  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_own_account() from public;
grant execute on function public.delete_own_account() to authenticated;

commit;

-- ---------------------------------------------------------------------------
-- pg_cron: zegar co 15 minut (poza transakcją — jak w 047). Bez włączonego
-- rozszerzenia zegar zostaje po stronie aplikacji (`/api/market/cron`).
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('vairo-market-tick', '*/15 * * * *', 'select public.market_tick();');
  else
    raise notice 'pg_cron nie jest włączony — zegar marketplace działa tylko przez /api/market/cron';
  end if;
end $$;
