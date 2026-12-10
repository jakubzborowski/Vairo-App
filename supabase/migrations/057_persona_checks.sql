-- ============================================================================
-- 057 · Persony: co potwierdziło się w rozmowach
-- ----------------------------------------------------------------------------
-- Persona to zbiór założeń. Po rozmowach w Preparation zespół zaznacza przy
-- każdym kafelku karty, czy założenie się potwierdziło:
--
--   checks = {"goal": "confirmed", "budget": "rejected", ...}
--
-- Brak klucza = „nie sprawdzone”. Klucze są te same co pola karty w kodzie
-- (src/types/persona.ts, PERSONA_CHECK_KEYS). Karta liczy z tego „X z Y
-- założeń sprawdzone” — liczba pochodzi z bazy, nie z wymyślonego wyniku.
--
-- Zapis przez istniejącą politykę UPDATE z 056 (Founder/Admin).
--
-- Odpal PO 056. Idempotentne.
-- ============================================================================

create or replace function public.persona_checks_valid(p jsonb)
returns boolean
language sql immutable
set search_path = public
as $$
  select jsonb_typeof(p) = 'object'
     and not exists (
       select 1 from jsonb_each(p) e
       where e.key not in ('goal', 'frustration', 'currentWay', 'objection', 'whereToFind', 'budget')
          or jsonb_typeof(e.value) <> 'string'
          or (e.value #>> '{}') not in ('confirmed', 'rejected')
     );
$$;

alter table public.startup_personas
  add column if not exists checks jsonb not null default '{}'::jsonb;

alter table public.startup_personas drop constraint if exists persona_checks_valid;
alter table public.startup_personas
  add constraint persona_checks_valid check (public.persona_checks_valid(checks));
