-- ============================================================================
-- 056 · Persony klientów („Klienci”)
-- ----------------------------------------------------------------------------
-- Karta persony: imię, wiek, czym się zajmuje, awatar, cytat i kilka krótkich
-- odpowiedzi (cel, frustracja, jak radzi sobie dziś, co powstrzyma, gdzie ją
-- znaleźć, ile może wydać).
--
-- Persony PISZE ZESPÓŁ — to jego założenia o klientach, do sprawdzenia
-- w rozmowach w Preparation. AI niczego tu nie wpisuje (zasada z CLAUDE.md).
--
-- Awatar to styl + seed biblioteki DiceBear (licencja stylu: CC0), liczony
-- w aplikacji. W bazie nie ma plików, więc nie ma nic do sprzątania w Storage
-- (docs/deletion.md) — kasowanie startupu zabiera persony kaskadą.
--
-- Prywatność: tylko zespół. Persony nie wychodzą do żadnego widoku public_*.
-- Zapis jak przy etapach: Founder i Admin; Member czyta.
--
-- Odpal PO 054 (niezależna od 055). Idempotentne.
-- ============================================================================

create table if not exists public.startup_personas (
  id            uuid primary key default gen_random_uuid(),
  startup_id    uuid not null references public.startups (id) on delete cascade,
  created_by    uuid references public.profiles (id) on delete set null,
  name          text not null,
  age           integer,
  role          text,
  quote         text,
  goal          text,
  frustration   text,
  current_way   text,
  objection     text,
  where_to_find text,
  budget        text,
  avatar_style  text not null default 'notionists',
  avatar_seed   text not null default '',
  color         text not null default 'orange',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint persona_name_len check (char_length(trim(name)) between 1 and 40),
  constraint persona_age_valid check (age is null or age between 1 and 120),
  constraint persona_role_len check (role is null or char_length(role) <= 120),
  constraint persona_quote_len check (quote is null or char_length(quote) <= 200),
  constraint persona_texts_len check (
    (goal is null or char_length(goal) <= 300) and
    (frustration is null or char_length(frustration) <= 300) and
    (current_way is null or char_length(current_way) <= 300) and
    (objection is null or char_length(objection) <= 300) and
    (where_to_find is null or char_length(where_to_find) <= 300) and
    (budget is null or char_length(budget) <= 120)
  ),
  constraint persona_avatar_style_valid check (avatar_style in ('notionists', 'initials')),
  constraint persona_avatar_seed_len check (char_length(avatar_seed) <= 64),
  constraint persona_color_valid check (color in ('orange', 'blue', 'green', 'cyan', 'red'))
);

create index if not exists startup_personas_startup_idx
  on public.startup_personas (startup_id, created_at);

create or replace function public.startup_persona_touch()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists startup_persona_touch on public.startup_personas;
create trigger startup_persona_touch
  before update on public.startup_personas
  for each row execute function public.startup_persona_touch();

alter table public.startup_personas enable row level security;

drop policy if exists "startup_personas_select" on public.startup_personas;
create policy "startup_personas_select"
  on public.startup_personas for select to authenticated
  using (public.is_startup_member(startup_id));

drop policy if exists "startup_personas_insert" on public.startup_personas;
create policy "startup_personas_insert"
  on public.startup_personas for insert to authenticated
  with check (
    created_by = auth.uid()
    and public.startup_role(startup_id) in ('founder', 'admin')
  );

drop policy if exists "startup_personas_update" on public.startup_personas;
create policy "startup_personas_update"
  on public.startup_personas for update to authenticated
  using (public.startup_role(startup_id) in ('founder', 'admin'))
  with check (public.startup_role(startup_id) in ('founder', 'admin'));

drop policy if exists "startup_personas_delete" on public.startup_personas;
create policy "startup_personas_delete"
  on public.startup_personas for delete to authenticated
  using (public.startup_role(startup_id) in ('founder', 'admin'));
