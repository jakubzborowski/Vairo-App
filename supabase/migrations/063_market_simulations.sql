-- ============================================================================
-- 063 · Symulacja rynku na personach
-- ----------------------------------------------------------------------------
-- Zespół opisuje pomysł w kilku zdaniach, a AI odgrywa kilku wirtualnych
-- kupujących dla każdej persony (056). Wynik: kto by kupił, kto nie i
-- dlaczego, najczęstsze zastrzeżenia i pytania na PRAWDZIWE rozmowy.
--
-- Decyzja zespołu (CLAUDE.md, „Czego świadomie nie robimy”): to druga, poza
-- mentorem, funkcja z AI. Granice, których pilnuje kod:
--   • persony pisze zespół — AI ich nie wymyśla,
--   • wynik to SYMULACJA, oznaczona tak na ekranie; liczby to „X z N
--     wirtualnych klientów”, nigdy „% rynku”,
--   • nic nie trafia do pól etapów.
--
-- Wynik zapisujemy w całości (jsonb), żeby ponowne otwarcie nie kosztowało
-- tokenów, a zespół mógł porównać symulację przed i po zmianie pomysłu.
--
-- Prywatność: tylko zespół. Uruchamia Founder/Admin (jak edycja etapów).
-- Odpal PO 056. Idempotentne.
-- ============================================================================

create table if not exists public.market_simulations (
  id          uuid primary key default gen_random_uuid(),
  startup_id  uuid not null references public.startups (id) on delete cascade,
  created_by  uuid references public.profiles (id) on delete set null,
  pitch       text not null,
  result      jsonb not null default '{}'::jsonb,
  model       text,
  created_at  timestamptz not null default now(),
  constraint market_simulation_pitch_len check (char_length(trim(pitch)) between 20 and 1500)
);

create index if not exists market_simulations_startup_idx
  on public.market_simulations (startup_id, created_at desc);

alter table public.market_simulations enable row level security;

drop policy if exists "market_simulations_select" on public.market_simulations;
create policy "market_simulations_select"
  on public.market_simulations for select to authenticated
  using (public.is_startup_member(startup_id));

drop policy if exists "market_simulations_insert" on public.market_simulations;
create policy "market_simulations_insert"
  on public.market_simulations for insert to authenticated
  with check (
    created_by = auth.uid()
    and public.startup_role(startup_id) in ('founder', 'admin')
  );

drop policy if exists "market_simulations_delete" on public.market_simulations;
create policy "market_simulations_delete"
  on public.market_simulations for delete to authenticated
  using (public.startup_role(startup_id) in ('founder', 'admin'));
