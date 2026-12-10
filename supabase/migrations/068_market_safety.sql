-- 068 — Marketplace i Tablica ról: ochrona przed nadużyciami
--
-- Wszystko pilnuje baza, nie przycisk (CLAUDE.md: ukrycie to nie zabezpieczenie):
--
--   1. Automatyczna akceptacja oddanej pracy po 7 dniach ciszy zespołu —
--      specjalista nie utyka na zawsze (jak na Fiverr).
--      auto_accept_market_deliveries(): pg_cron co godzinę, jeśli jest
--      włączony, a niezależnie od tego aplikacja woła ją przy wejściu na
--      Marketplace — działa też bez crona.
--   2. Limit poprawek: market_listings.revisions_allowed (domyślnie 2),
--      revisions_used liczy respond_market_delivery(). Po limicie zostaje
--      akceptacja albo zgłoszenie sporu („Zgłoś”).
--   3. „Bez wynagrodzenia” wprost: market_listings.is_unpaid, widoczne na
--      liście (public_market_listings.is_unpaid). Zadanie próbne w roli
--      domyślnie płatne (trial_paid); bezpłatne najwyżej 4 godziny.
--   4. Spam ofertami: oferta min. 40 znaków; limit ofert na dobę —
--      10 dla kont młodszych niż 14 dni, 30 dla starszych.
--   5. „Zgłoś” (content_reports) przy zleceniu, ofercie, roli i profilu +
--      kolejka w Panelu testowym; blokada konta w Marketplace (market_bans)
--      — zablokowany nie wystawi zlecenia ani oferty.
--
-- Nowa wersja respond_market_delivery() i market_offer_guard() — ta plik
-- jest teraz ostatnim, który je definiuje. Idempotentna.

-- ---------------------------------------------------------------------------
-- 0. Blokady kont (najpierw — korzystają z nich strażnicy niżej)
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
    raise exception '068: w bazie jest już marketplace z 070 — tego pliku nie odpala się ponownie. Role, zgłoszenia i blokady z 068 już są w bazie.';
  end if;
end $guard$;

create table if not exists public.market_bans (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  reason     text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
-- Bez polityk: czytają i piszą wyłącznie funkcje security definer.
alter table public.market_bans enable row level security;

create or replace function public.is_market_banned(p_profile_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.market_bans where profile_id = p_profile_id);
$$;

revoke all on function public.is_market_banned(uuid) from public;
grant execute on function public.is_market_banned(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 1–3. Kolumny zleceń
-- ---------------------------------------------------------------------------

alter table public.market_listings
  add column if not exists is_unpaid          boolean not null default false,
  add column if not exists revisions_allowed  integer not null default 2,
  add column if not exists revisions_used     integer not null default 0;

alter table public.market_listings drop constraint if exists market_listing_revisions_valid;
alter table public.market_listings
  add constraint market_listing_revisions_valid
  check (revisions_allowed between 0 and 5 and revisions_used between 0 and 5);

-- Budżet: kwota, „do ustalenia” albo świadome „bez wynagrodzenia”.
alter table public.market_listings drop constraint if exists market_listing_budget_given;
alter table public.market_listings
  add constraint market_listing_budget_given
  check (is_unpaid or budget_negotiable or budget_min is not null);

alter table public.market_listings drop constraint if exists market_listing_unpaid_no_budget;
alter table public.market_listings
  add constraint market_listing_unpaid_no_budget
  check (not is_unpaid or (budget_min is null and budget_max is null and not budget_negotiable));

-- Strażnik z 064 rozszerzony o licznik poprawek: zmienia go tylko funkcja.
create or replace function public.market_work_guard()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if coalesce(current_setting('vairo.market_work', true), '') = 'on' then
    return new;
  end if;
  if new.status in ('delivered', 'completed') and new.status is distinct from old.status then
    raise exception 'invalid_state';
  end if;
  if old.status in ('delivered', 'completed') and new.status is distinct from old.status then
    raise exception 'invalid_state';
  end if;
  if new.delivered_at is distinct from old.delivered_at
     or new.delivery_note is distinct from old.delivery_note
     or new.revision_note is distinct from old.revision_note
     or new.completed_at is distinct from old.completed_at
     or new.revisions_used is distinct from old.revisions_used then
    raise exception 'invalid_state';
  end if;
  -- Po przyjęciu oferty warunki zlecenia są umową — nie zmienia się ich w trakcie.
  if old.status <> 'open' and (
       new.revisions_allowed is distinct from old.revisions_allowed
       or new.is_unpaid is distinct from old.is_unpaid
       or new.budget_min is distinct from old.budget_min
       or new.budget_max is distinct from old.budget_max) then
    raise exception 'invalid_state';
  end if;
  return new;
end;
$$;

create or replace function public.respond_market_delivery(
  p_listing_id uuid,
  p_action     text,
  p_note       text default null
)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  l   public.market_listings;
  v_note text := nullif(trim(coalesce(p_note, '')), '');
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if p_action not in ('accept', 'revise') then raise exception 'invalid_action'; end if;

  select * into l from public.market_listings where id = p_listing_id for update;
  if not found then raise exception 'listing_not_found'; end if;
  if public.startup_role(l.startup_id) not in ('founder', 'admin') then
    raise exception 'not_allowed';
  end if;
  if l.status <> 'delivered' then raise exception 'invalid_state'; end if;

  perform set_config('vairo.market_work', 'on', true);
  if p_action = 'accept' then
    update public.market_listings
       set status = 'completed', completed_at = now()
     where id = l.id;
  else
    if l.revisions_used >= l.revisions_allowed then raise exception 'revisions_exhausted'; end if;
    if v_note is null or char_length(v_note) > 2000 then raise exception 'note_length'; end if;
    update public.market_listings
       set status = 'in_progress', revision_note = v_note, revisions_used = l.revisions_used + 1
     where id = l.id;
  end if;
end;
$$;

revoke all on function public.respond_market_delivery(uuid, text, text) from public;
grant execute on function public.respond_market_delivery(uuid, text, text) to authenticated;

-- Automatyczna akceptacja po 7 dniach ciszy. Bezpieczna do wołania przez
-- każdego: rusza wyłącznie zlecenia oddane ponad 7 dni temu.
create or replace function public.auto_accept_market_deliveries()
returns integer
language plpgsql security definer
set search_path = public
as $$
declare
  n integer;
begin
  perform set_config('vairo.market_work', 'on', true);
  update public.market_listings
     set status = 'completed', completed_at = now()
   where status = 'delivered' and delivered_at < now() - interval '7 days';
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke all on function public.auto_accept_market_deliveries() from public;
grant execute on function public.auto_accept_market_deliveries() to authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('vairo-market-auto-accept', '17 * * * *',
                          'select public.auto_accept_market_deliveries();');
  else
    raise notice 'pg_cron wyłączony — automatyczna akceptacja zadziała przy wejściu na Marketplace.';
  end if;
end $$;

-- Lista publiczna z etykietą „Bez wynagrodzenia” (kolumna dopisana na końcu).
create or replace view public.public_market_listings as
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
  ), '[]'::jsonb) as skills,
  l.is_unpaid,
  l.revisions_allowed
from public.market_listings l
left join public.public_startups ps on ps.id = l.startup_id
where l.status = 'open' and l.expires_at > now();

revoke all on public.public_market_listings from anon;
grant select on public.public_market_listings to authenticated;

-- Zablokowany nie wystawia zleceń.
create or replace function public.market_listing_ban_guard()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  if public.is_market_banned(auth.uid()) then raise exception 'market_banned'; end if;
  return new;
end;
$$;

drop trigger if exists market_listing_ban_guard on public.market_listings;
create trigger market_listing_ban_guard
  before insert on public.market_listings
  for each row execute function public.market_listing_ban_guard();

-- ---------------------------------------------------------------------------
-- 4. Oferty: blokada, minimalna długość, limit na dobę
-- ---------------------------------------------------------------------------

create or replace function public.market_offer_guard()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  l public.market_listings;
  v_young boolean;
  v_today integer;
begin
  if public.is_market_banned(new.profile_id) then
    raise exception 'market_banned';
  end if;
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
  if char_length(trim(new.message)) < 40 then
    raise exception 'offer_too_short';
  end if;

  select p.created_at > now() - interval '14 days' into v_young
    from public.profiles p where p.id = new.profile_id;
  select count(*) into v_today from public.market_offers
   where profile_id = new.profile_id and created_at > now() - interval '24 hours';
  if v_today >= (case when coalesce(v_young, true) then 10 else 30 end) then
    raise exception 'offer_limit';
  end if;

  new.status := 'pending';
  new.responded_at := null;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3b. Zadanie próbne w roli: domyślnie płatne, bezpłatne ≤ 4 h
-- ---------------------------------------------------------------------------

alter table public.startup_open_roles
  add column if not exists trial_paid boolean not null default true;

alter table public.startup_open_roles drop constraint if exists open_role_unpaid_trial_short;
alter table public.startup_open_roles
  add constraint open_role_unpaid_trial_short
  check (trial_task is null or trial_paid or (trial_hours is not null and trial_hours <= 4));

create or replace view public.public_open_roles as
select
  r.id,
  r.startup_id,
  r.title,
  r.description,
  r.weekly_hours,
  r.area,
  r.trial_task,
  r.trial_hours,
  r.created_at,
  ps.name        as startup_name,
  ps.logo_url    as startup_logo_url,
  ps.stage_label as stage_label,
  coalesce((
    select jsonb_agg(jsonb_build_object('id', sk.id, 'label', sk.label) order by sk.label)
    from public.startup_open_role_skills rs
    join public.skills sk on sk.id = rs.skill_id
    where rs.role_id = r.id
  ), '[]'::jsonb) as skills,
  r.trial_paid
from public.startup_open_roles r
join public.public_startups ps on ps.id = r.startup_id
where r.is_open;

revoke all on public.public_open_roles from anon;
grant select on public.public_open_roles to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Zgłoszenia
-- ---------------------------------------------------------------------------

create table if not exists public.content_reports (
  id           uuid primary key default gen_random_uuid(),
  reporter_id  uuid references public.profiles (id) on delete set null,
  target_type  text not null,
  target_id    uuid not null,
  reason       text not null,
  details      text,
  status       text not null default 'open',
  resolved_by  uuid references public.profiles (id) on delete set null,
  resolved_at  timestamptz,
  created_at   timestamptz not null default now(),
  constraint report_target_valid check (target_type in ('listing', 'offer', 'role', 'profile')),
  constraint report_reason_valid check (reason in ('spam', 'scam', 'unpaid_work', 'abuse', 'fake', 'other')),
  constraint report_details_len check (details is null or char_length(details) <= 1000),
  constraint report_status_valid check (status in ('open', 'resolved', 'dismissed'))
);

-- Jedno otwarte zgłoszenie tej samej rzeczy od tej samej osoby.
create unique index if not exists content_reports_once
  on public.content_reports (reporter_id, target_type, target_id) where status = 'open';
create index if not exists content_reports_open_idx
  on public.content_reports (created_at) where status = 'open';

alter table public.content_reports enable row level security;
grant select, insert on public.content_reports to authenticated;

drop policy if exists "content_reports_insert_own" on public.content_reports;
create policy "content_reports_insert_own"
  on public.content_reports for insert to authenticated
  with check (reporter_id = auth.uid() and status = 'open' and resolved_by is null);

drop policy if exists "content_reports_select_own" on public.content_reports;
create policy "content_reports_select_own"
  on public.content_reports for select to authenticated
  using (reporter_id = auth.uid());

-- Limit: 20 zgłoszeń na dobę na osobę (przeciw zalewaniu kolejki).
create or replace function public.content_report_guard()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  if (select count(*) from public.content_reports
       where reporter_id = new.reporter_id and created_at > now() - interval '24 hours') >= 20 then
    raise exception 'report_limit';
  end if;
  return new;
end;
$$;

drop trigger if exists content_report_guard on public.content_reports;
create trigger content_report_guard
  before insert on public.content_reports
  for each row execute function public.content_report_guard();

-- Kolejka w Panelu testowym: każda funkcja sama sprawdza is_platform_tester().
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
        when 'listing' then (select l.created_by from market_listings l where l.id = r.target_id)
        when 'offer'   then (select o.profile_id from market_offers o where o.id = r.target_id)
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

revoke all on function public.tester_reports() from public;
grant execute on function public.tester_reports() to authenticated;

-- Zamknięcie zgłoszenia zamyka wszystkie otwarte zgłoszenia tej samej rzeczy.
create or replace function public.tester_resolve_report(p_report_id uuid, p_status text)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  r public.content_reports;
begin
  if not public.is_platform_tester() then raise exception 'not_allowed'; end if;
  if p_status not in ('resolved', 'dismissed') then raise exception 'invalid_action'; end if;
  select * into r from public.content_reports where id = p_report_id;
  if not found then raise exception 'not_found'; end if;
  update public.content_reports
     set status = p_status, resolved_by = auth.uid(), resolved_at = now()
   where status = 'open' and target_type = r.target_type and target_id = r.target_id;
end;
$$;

revoke all on function public.tester_resolve_report(uuid, text) from public;
grant execute on function public.tester_resolve_report(uuid, text) to authenticated;

-- Blokada w Marketplace: nie wystawi zlecenia ani oferty. Jego otwarte
-- oferty wygasają (withdrawn), żeby nie wisiały u zespołów.
create or replace function public.tester_set_market_ban(p_profile_id uuid, p_banned boolean, p_reason text default null)
returns void
language plpgsql security definer
set search_path = public
as $$
begin
  if not public.is_platform_tester() then raise exception 'not_allowed'; end if;
  if p_banned then
    insert into public.market_bans (profile_id, reason, created_by)
    values (p_profile_id, left(p_reason, 300), auth.uid())
    on conflict (profile_id) do update set reason = excluded.reason, created_by = excluded.created_by;
    update public.market_offers set status = 'withdrawn', responded_at = now()
     where profile_id = p_profile_id and status = 'pending';
  else
    delete from public.market_bans where profile_id = p_profile_id;
  end if;
end;
$$;

revoke all on function public.tester_set_market_ban(uuid, boolean, text) from public;
grant execute on function public.tester_set_market_ban(uuid, boolean, text) to authenticated;

commit;
