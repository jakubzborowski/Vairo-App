-- WDROŻENIE 069 — Panel wyników. Wklej w Supabase → SQL Editor.
--   Get-Content supabase\WDROZENIE_069.sql -Raw -Encoding UTF8 | Set-Clipboard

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
    raise exception 'WDROZENIE_069: w bazie jest już marketplace z 070 — tego pliku nie odpala się ponownie. Panel wyników liczy już 070.';
  end if;
end $guard$;


-- 069 — Panel wyników (stats.vairo-network.com)
--
-- Liczby dla wspólników bez dostępu do PostHoga i bez dostępu do danych:
--   • metrics_viewers — lista e-maili, które widzą panel. Dopisywanie wyłącznie
--     w SQL Editorze (jak platform_testers), bez polityk RLS.
--   • is_metrics_viewer() — viewer albo tester platformy.
--   • metrics_overview() — JEDNA funkcja, która oddaje wyłącznie AGREGATY:
--     liczby, tygodnie, etapy. Żadnych nazw, e-maili, id ani treści — panel nie
--     może stać się tylnymi drzwiami do danych użytkowników.
--
-- „Aktywny w tygodniu” = zrobił coś, co zostawia ślad w bazie: zapis odpowiedzi
-- w etapie, wiadomość, oferta, zlecenie, zgłoszenie do zespołu. Samo wejście na
-- stronę liczy PostHog, nie baza.
--
-- Dopisanie osoby:
--   insert into public.metrics_viewers (email) values ('wspolnik@example.com');
-- Idempotentna.

create table if not exists public.metrics_viewers (
  email    text primary key,
  note     text,
  added_at timestamptz not null default now(),
  constraint metrics_viewers_email_lower check (email = lower(trim(email)))
);
alter table public.metrics_viewers enable row level security;

create or replace function public.is_metrics_viewer()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select public.is_platform_tester() or exists (
    select 1
    from public.metrics_viewers v
    join auth.users u on lower(u.email) = v.email
    where u.id = auth.uid()
  );
$$;

revoke all on function public.is_metrics_viewer() from public;
grant execute on function public.is_metrics_viewer() to authenticated;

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
    union all select profile_id, created_at from market_offers
    union all select created_by, created_at from market_listings where created_by is not null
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
      'in_work',     (select count(*) from market_listings where status in ('in_progress', 'delivered')),
      'completed',   (select count(*) from market_listings where status = 'completed'),
      'unpaid',      (select count(*) from market_listings where is_unpaid),
      'offers',      (select count(*) from market_offers),
      'reviews',     (select count(*) from market_reviews where direction = 'team'),
      'avg_rating',  (select round(avg(rating)::numeric, 2) from market_reviews where direction = 'team'),
      'reports_open',(select count(*) from content_reports where status = 'open')
    ),
    'tools', jsonb_build_object(
      'personas',    (select count(*) from startup_personas),
      'simulations', (select count(*) from market_simulations)
    )
  ) into result;

  return result;
end;
$$;

revoke all on function public.metrics_overview() from public;
grant execute on function public.metrics_overview() to authenticated;

-- Kto widzi wyniki (zmień e-maile; tester platformy widzi je zawsze):
-- insert into public.metrics_viewers (email) values ('wspolnik@example.com') on conflict do nothing;

commit;

select 'panel wyników (069)' as co, to_regprocedure('public.metrics_overview()') is not null as ok;
