-- 067 — Tablica ról: wszystkie otwarte role startupów w jednym miejscu
--
-- Trzy widoki w aplikacji (Lista, Półki, Talia) czytają te same dane:
--
--   • startup_open_roles dostaje obszar (do filtrów i półek) oraz zadanie
--     próbne — małą część pracy na start, żeby obie strony sprawdziły
--     współpracę przed dołączeniem. Wszystko nieobowiązkowe.
--   • public_open_roles — jedyne wyjście ról do obcych. Bez security_invoker,
--     jak każdy public_*: filtrem jest WHERE (rola otwarta, startup widoczny
--     i aktywny — przez join z public_startups). Etap tylko za zgodą
--     (stage_label z public_startups, 016).
--   • open_role_marks — „zapisane na później” i „pominięte” w Talii.
--     Prywatne, odwracalne, widzi tylko właściciel (jak discovery_passes).
--
-- Zgłoszenie to istniejące startup_join_requests (application + open_role_id
-- + message z „Dlaczego Ty?”) — bez nowej tabeli. Idempotentna.

alter table public.startup_open_roles
  add column if not exists area        text,
  add column if not exists trial_task  text,
  add column if not exists trial_hours integer;

alter table public.startup_open_roles drop constraint if exists open_role_area_valid;
alter table public.startup_open_roles
  add constraint open_role_area_valid
  check (area is null or area in ('tech', 'design', 'marketing', 'sales', 'product', 'other'));

alter table public.startup_open_roles drop constraint if exists open_role_trial_len;
alter table public.startup_open_roles
  add constraint open_role_trial_len
  check (trial_task is null or char_length(trim(trial_task)) between 1 and 600);

alter table public.startup_open_roles drop constraint if exists open_role_trial_hours;
alter table public.startup_open_roles
  add constraint open_role_trial_hours
  check (trial_hours is null or trial_hours between 1 and 40);

create index if not exists startup_open_roles_board_idx
  on public.startup_open_roles (created_at desc) where is_open;

-- ---------------------------------------------------------------------------
-- Widok tablicy
-- ---------------------------------------------------------------------------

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
  ), '[]'::jsonb) as skills
from public.startup_open_roles r
join public.public_startups ps on ps.id = r.startup_id
where r.is_open;

revoke all on public.public_open_roles from anon;
grant select on public.public_open_roles to authenticated;

-- ---------------------------------------------------------------------------
-- Zapisane i pominięte (Talia)
-- ---------------------------------------------------------------------------

create table if not exists public.open_role_marks (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  role_id    uuid not null references public.startup_open_roles (id) on delete cascade,
  kind       text not null,
  created_at timestamptz not null default now(),
  primary key (profile_id, role_id),
  constraint open_role_mark_kind check (kind in ('saved', 'skipped'))
);

alter table public.open_role_marks enable row level security;
grant select, insert, update, delete on public.open_role_marks to authenticated;

drop policy if exists "open_role_marks_own" on public.open_role_marks;
create policy "open_role_marks_own"
  on public.open_role_marks for all to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());
