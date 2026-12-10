-- ============================================================================
-- 055 · Marketplace: zlecenia od startupów i oferty specjalistów
-- ----------------------------------------------------------------------------
-- Founder albo Admin publikuje zlecenie („potrzebujemy landing page'a"),
-- specjaliści składają oferty, zespół jedną przyjmuje.
--
-- Pętla jak przy zaczepkach (012): rozmowa powstaje DOPIERO po przyjęciu
-- oferty, w jednej transakcji z przeniesieniem wiadomości z oferty.
--
-- Prywatność (test z docs/social.md):
--   • treść zlecenia pisze founder świadomie dla obcych → jest publiczna,
--   • nazwa i logo startupu przy zleceniu idą WYŁĄCZNIE przez public_startups,
--     więc startup z is_discoverable = false pokazuje się bez nazwy,
--   • idea_description nigdy nie wychodzi,
--   • oferty widzi tylko ich autor i Founder/Admin startupu,
--   • liczbę ofert widzą wszyscy (widok public_market_listings) — bez autorów.
--
-- Płatności NIE ma w tej migracji. Żadnego „depozytu" w UI, dopóki nie
-- działa (zasada zero fake UI).
--
-- Odpal PO 054. Idempotentne.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Zlecenia
-- ---------------------------------------------------------------------------

begin;

-- Strażnik (dopisany przy scaleniu z marketplace 070): ten plik należy do
-- pierwszej wersji marketplace'u. Na bazie, w której jest już 070, jego
-- powtórne odpalenie nadpisałoby nowe funkcje i triggery starymi — więc
-- przerywa, zanim cokolwiek zmieni. Na świeżej bazie (przed 070) nic nie robi.
do $guard$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'market_listings' and column_name = 'kind'
  ) then
    raise exception '055: w bazie jest już marketplace z 070 — tego pliku nie odpala się ponownie.';
  end if;
end $guard$;

create table if not exists public.market_listings (
  id                uuid primary key default gen_random_uuid(),
  startup_id        uuid not null references public.startups (id) on delete cascade,
  created_by        uuid references public.profiles (id) on delete set null,
  title             text not null,
  description       text not null,
  category          text not null,
  budget_min        integer,
  budget_max        integer,
  budget_negotiable boolean not null default false,
  -- „Ile dni na wykonanie" — opcjonalne, null = do ustalenia.
  due_in_days       integer,
  expires_at        timestamptz not null default (now() + interval '30 days'),
  status            text not null default 'open',
  accepted_offer_id uuid,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint market_listing_title_len check (char_length(trim(title)) between 5 and 120),
  constraint market_listing_desc_len check (char_length(trim(description)) between 20 and 4000),
  constraint market_listing_category_valid check (category in (
    'web_apps', 'dev_it', 'design', 'marketing', 'multimedia',
    'legal_finance', 'pitch_fundraising', 'research', 'students'
  )),
  constraint market_listing_status_valid check (status in ('open', 'in_progress', 'closed')),
  constraint market_listing_budget_given check (budget_negotiable or budget_min is not null),
  constraint market_listing_budget_positive check (
    (budget_min is null or budget_min > 0) and (budget_max is null or budget_max > 0)),
  constraint market_listing_budget_order check (
    budget_max is null or budget_min is null or budget_max >= budget_min),
  constraint market_listing_due_valid check (due_in_days is null or due_in_days between 1 and 365)
);

create index if not exists market_listings_open_idx
  on public.market_listings (category, created_at desc) where status = 'open';
create index if not exists market_listings_startup_idx
  on public.market_listings (startup_id);

create table if not exists public.market_listing_skills (
  listing_id uuid not null references public.market_listings (id) on delete cascade,
  skill_id   uuid not null references public.skills (id) on delete cascade,
  primary key (listing_id, skill_id)
);

-- ---------------------------------------------------------------------------
-- 2. Oferty
-- ---------------------------------------------------------------------------

create table if not exists public.market_offers (
  id           uuid primary key default gen_random_uuid(),
  listing_id   uuid not null references public.market_listings (id) on delete cascade,
  profile_id   uuid not null references public.profiles (id) on delete cascade,
  message      text not null,
  price        integer,
  eta_days     integer,
  status       text not null default 'pending',
  created_at   timestamptz not null default now(),
  responded_at timestamptz,
  constraint market_offer_message_len check (char_length(trim(message)) between 1 and 2000),
  constraint market_offer_status_valid check (status in ('pending', 'accepted', 'declined', 'withdrawn')),
  constraint market_offer_price_positive check (price is null or price > 0),
  constraint market_offer_eta_valid check (eta_days is null or eta_days between 1 and 365),
  -- Jedna oferta na osobę na zlecenie. Poprawka = wycofanie i nowa? Nie:
  -- wycofana też blokuje, żeby nie spamować zespołu. Zmienić cenę można
  -- w rozmowie po przyjęciu.
  constraint market_offer_unique unique (listing_id, profile_id)
);

create index if not exists market_offers_listing_idx on public.market_offers (listing_id);
create index if not exists market_offers_profile_idx on public.market_offers (profile_id);

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'market_listings_accepted_offer_fkey'
  ) then
    alter table public.market_listings
      add constraint market_listings_accepted_offer_fkey
      foreign key (accepted_offer_id) references public.market_offers (id) on delete set null;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 3. Pilnowanie reguł w bazie (nie w aplikacji)
-- ---------------------------------------------------------------------------

create or replace function public.market_listing_touch()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists market_listing_touch on public.market_listings;
create trigger market_listing_touch
  before update on public.market_listings
  for each row execute function public.market_listing_touch();

-- Ofertę można złożyć tylko na otwarte, niewygasłe zlecenie i nie na
-- zlecenie własnego zespołu.
create or replace function public.market_offer_guard()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  l public.market_listings;
begin
  select * into l from public.market_listings where id = new.listing_id;
  if not found then
    raise exception 'listing_not_found';
  end if;
  if l.status <> 'open' or l.expires_at <= now() then
    raise exception 'listing_not_open';
  end if;
  if exists (
    select 1 from public.startup_members m
    where m.startup_id = l.startup_id and m.profile_id = new.profile_id
  ) then
    raise exception 'own_listing';
  end if;
  new.status := 'pending';
  new.responded_at := null;
  return new;
end;
$$;

drop trigger if exists market_offer_guard on public.market_offers;
create trigger market_offer_guard
  before insert on public.market_offers
  for each row execute function public.market_offer_guard();

-- ---------------------------------------------------------------------------
-- 4. RLS
-- ---------------------------------------------------------------------------

alter table public.market_listings enable row level security;
alter table public.market_listing_skills enable row level security;
alter table public.market_offers enable row level security;

-- Otwarte zlecenia widzi każdy zalogowany; własne (każdy status) — zespół.
drop policy if exists "market_listings_select" on public.market_listings;
create policy "market_listings_select"
  on public.market_listings for select to authenticated
  using (
    (status = 'open' and expires_at > now())
    or public.startup_role(startup_id) is not null
  );

drop policy if exists "market_listings_insert" on public.market_listings;
create policy "market_listings_insert"
  on public.market_listings for insert to authenticated
  with check (
    created_by = auth.uid()
    and status = 'open'
    and accepted_offer_id is null
    and public.startup_role(startup_id) in ('founder', 'admin')
  );

-- Edycja i zamknięcie przez Foundera/Admina. Przyjęcie oferty idzie przez
-- respond_market_offer(), nie przez UPDATE.
drop policy if exists "market_listings_update" on public.market_listings;
create policy "market_listings_update"
  on public.market_listings for update to authenticated
  using (public.startup_role(startup_id) in ('founder', 'admin'))
  with check (public.startup_role(startup_id) in ('founder', 'admin'));

drop policy if exists "market_listings_delete" on public.market_listings;
create policy "market_listings_delete"
  on public.market_listings for delete to authenticated
  using (public.startup_role(startup_id) in ('founder', 'admin'));

drop policy if exists "market_listing_skills_select" on public.market_listing_skills;
create policy "market_listing_skills_select"
  on public.market_listing_skills for select to authenticated
  using (exists (select 1 from public.market_listings l where l.id = listing_id));

drop policy if exists "market_listing_skills_write" on public.market_listing_skills;
create policy "market_listing_skills_write"
  on public.market_listing_skills for all to authenticated
  using (exists (
    select 1 from public.market_listings l
    where l.id = listing_id and public.startup_role(l.startup_id) in ('founder', 'admin')))
  with check (exists (
    select 1 from public.market_listings l
    where l.id = listing_id and public.startup_role(l.startup_id) in ('founder', 'admin')));

-- Ofertę widzi jej autor i zarząd startupu, do którego trafiła.
drop policy if exists "market_offers_select" on public.market_offers;
create policy "market_offers_select"
  on public.market_offers for select to authenticated
  using (
    profile_id = auth.uid()
    or exists (
      select 1 from public.market_listings l
      where l.id = listing_id and public.startup_role(l.startup_id) in ('founder', 'admin'))
  );

drop policy if exists "market_offers_insert" on public.market_offers;
create policy "market_offers_insert"
  on public.market_offers for insert to authenticated
  with check (profile_id = auth.uid());

-- Świadomie brak UPDATE i DELETE: zmiany statusu tylko przez funkcję niżej.

-- ---------------------------------------------------------------------------
-- 5. Widok publiczny — lista na /app/market
-- ---------------------------------------------------------------------------
-- Widok bez security_invoker (jak public_startups): liczy oferty, których
-- oglądający nie ma prawa czytać, ale oddaje tylko ich liczbę.

drop view if exists public.public_market_listings;
create view public.public_market_listings as
select
  l.id,
  l.startup_id,
  ps.name     as startup_name,
  ps.logo_url as startup_logo_url,
  ps.stage_label,
  l.title,
  l.description,
  l.category,
  l.budget_min,
  l.budget_max,
  l.budget_negotiable,
  l.due_in_days,
  l.expires_at,
  l.created_at,
  (select count(*) from public.market_offers o
    where o.listing_id = l.id and o.status in ('pending', 'accepted')) as offers_count,
  coalesce((
    select jsonb_agg(jsonb_build_object('id', s.id, 'label', s.label) order by s.label)
    from public.market_listing_skills ls
    join public.skills s on s.id = ls.skill_id
    where ls.listing_id = l.id
  ), '[]'::jsonb) as skills
from public.market_listings l
left join public.public_startups ps on ps.id = l.startup_id
where l.status = 'open' and l.expires_at > now();

revoke all on public.public_market_listings from anon;
grant select on public.public_market_listings to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Odpowiedź na ofertę
-- ---------------------------------------------------------------------------
-- accept  — Founder/Admin: oferta przyjęta, reszta odrzucona, zlecenie
--           „w realizacji", rozmowa z wiadomością z oferty. Zwraca id rozmowy.
-- decline — Founder/Admin: odrzucenie jednej oferty.
-- withdraw — autor oferty, dopóki czeka.

create or replace function public.respond_market_offer(
  p_offer_id uuid,
  p_action   text
)
returns uuid
language plpgsql security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  o   public.market_offers;
  l   public.market_listings;
  v_conversation_id uuid;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if p_action not in ('accept', 'decline', 'withdraw') then
    raise exception 'invalid_action';
  end if;

  select * into o from public.market_offers where id = p_offer_id for update;
  if not found then
    raise exception 'offer_not_found';
  end if;
  if o.status <> 'pending' then
    raise exception 'offer_not_pending';
  end if;

  select * into l from public.market_listings where id = o.listing_id for update;

  if p_action = 'withdraw' then
    if o.profile_id <> uid then
      raise exception 'not_allowed';
    end if;
    update public.market_offers
       set status = 'withdrawn', responded_at = now()
     where id = o.id;
    return null;
  end if;

  if coalesce(public.startup_role(l.startup_id), '') not in ('founder', 'admin') then
    raise exception 'not_allowed';
  end if;

  if p_action = 'decline' then
    update public.market_offers
       set status = 'declined', responded_at = now()
     where id = o.id;
    return null;
  end if;

  -- accept
  if l.status <> 'open' then
    raise exception 'listing_not_open';
  end if;

  update public.market_offers
     set status = 'accepted', responded_at = now()
   where id = o.id;

  update public.market_offers
     set status = 'declined', responded_at = now()
   where listing_id = l.id and id <> o.id and status = 'pending';

  update public.market_listings
     set status = 'in_progress', accepted_offer_id = o.id
   where id = l.id;

  -- Istniejąca rozmowa tej pary — używamy jej, jak w respond_contact_signal().
  select mine.conversation_id into v_conversation_id
    from public.conversation_participants mine
    join public.conversation_participants theirs
      on theirs.conversation_id = mine.conversation_id
   where mine.profile_id = uid and theirs.profile_id = o.profile_id
   limit 1;

  if v_conversation_id is null then
    insert into public.conversations (context_startup_id)
    values (l.startup_id)
    returning id into v_conversation_id;

    insert into public.conversation_participants (conversation_id, profile_id)
    values (v_conversation_id, o.profile_id), (v_conversation_id, uid);
  end if;

  insert into public.messages (conversation_id, sender_id, body, created_at)
  values (v_conversation_id, o.profile_id, o.message, o.created_at);

  return v_conversation_id;
end;
$$;

revoke all on function public.respond_market_offer(uuid, text) from public;
grant execute on function public.respond_market_offer(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 7. Powiadomienia
-- ---------------------------------------------------------------------------
-- Lista rodzajów = ta z 054 + trzy nowe. Przy kolejnej migracji ruszającej
-- notification_kind_valid weź listę STĄD.

alter table public.notifications drop constraint if exists notification_kind_valid;
alter table public.notifications
  add constraint notification_kind_valid check (kind in (
    'contact_received', 'contact_accepted', 'message_received',
    'join_application', 'join_invite', 'join_accepted', 'join_declined',
    'invite_accepted', 'invite_declined',
    'goal_assigned', 'task_assigned', 'goal_blocked', 'goal_due',
    'invite_link_joined',
    'market_offer_received', 'market_offer_accepted', 'market_offer_declined'
  ));

create or replace function public.notify_market_offer()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  l public.market_listings;
  m record;
begin
  select * into l from public.market_listings where id = new.listing_id;

  if tg_op = 'INSERT' then
    for m in
      select profile_id from public.startup_members
      where startup_id = l.startup_id and role in ('founder', 'admin')
    loop
      perform public.push_notification(
        m.profile_id, 'market_offer_received', '/app/market/' || l.id,
        new.profile_id, l.startup_id, left(new.message, 140), false);
    end loop;
    return new;
  end if;

  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    if new.status = 'accepted' then
      perform public.push_notification(
        new.profile_id, 'market_offer_accepted', '/app/social/messages',
        auth.uid(), l.startup_id, l.title, false);
    elsif new.status = 'declined' then
      perform public.push_notification(
        new.profile_id, 'market_offer_declined', '/app/market/' || l.id,
        null, l.startup_id, l.title, false);
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists notify_market_offer on public.market_offers;
create trigger notify_market_offer
  after insert or update of status on public.market_offers
  for each row execute function public.notify_market_offer();

commit;
