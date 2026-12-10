-- 064 — Marketplace: realizacja zlecenia i opinie (wzór: Useme / Fiverr, bez płatności)
--
-- Po przyjęciu oferty (055) zlecenie ma status in_progress. Dalej:
--
--   in_progress ──deliver_market_work()──▶ delivered
--   delivered   ──respond_market_delivery(accept)──▶ completed
--   delivered   ──respond_market_delivery(revise)──▶ in_progress (z prośbą o poprawki)
--
-- Oddaje WYŁĄCZNIE osoba z przyjętą ofertą, akceptuje Founder/Admin zespołu.
-- Po completed każda strona może raz wystawić opinię (1–5 + tekst):
-- zespół o specjaliście, specjalista o zespole.
--
-- Opinie są „ślepe” (jak na Airbnb): druga strona i obcy widzą opinię dopiero,
-- gdy obie strony ją wystawiły albo minęło 14 dni od akceptacji. Inaczej
-- druga opinia byłaby odpowiedzią na pierwszą, a nie oceną współpracy.
-- Jedyne wyjście opinii na zewnątrz to widok public_market_reviews
-- (bez security_invoker — filtrem jest jego WHERE, jak w public_*).
--
-- Idempotentna. Lista rodzajów powiadomień = ta z 055 + cztery nowe.

-- ---------------------------------------------------------------------------
-- Statusy i kolumny realizacji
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
    raise exception '064: w bazie jest już marketplace z 070 — tego pliku nie odpala się ponownie.';
  end if;
end $guard$;

alter table public.market_listings
  add column if not exists delivered_at   timestamptz,
  add column if not exists delivery_note  text,
  add column if not exists revision_note  text,
  add column if not exists completed_at   timestamptz;

alter table public.market_listings drop constraint if exists market_listing_status_valid;
alter table public.market_listings
  add constraint market_listing_status_valid
  check (status in ('open', 'in_progress', 'delivered', 'completed', 'closed'));

alter table public.market_listings drop constraint if exists market_listing_delivery_len;
alter table public.market_listings
  add constraint market_listing_delivery_len check (
    (delivery_note is null or char_length(delivery_note) <= 2000)
    and (revision_note is null or char_length(revision_note) <= 2000));

-- Wykonawca musi widzieć zlecenie, nad którym pracuje (055 wpuszczała tylko
-- otwarte i zespół). Helper security definer, bo polityka market_offers
-- czyta market_listings — bezpośredni exists() zapętliłby RLS.
create or replace function public.is_market_contractor(p_listing_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.market_listings l
    join public.market_offers o on o.id = l.accepted_offer_id
    where l.id = p_listing_id and o.profile_id = auth.uid());
$$;

revoke all on function public.is_market_contractor(uuid) from public;
grant execute on function public.is_market_contractor(uuid) to authenticated;

drop policy if exists "market_listings_select" on public.market_listings;
create policy "market_listings_select"
  on public.market_listings for select to authenticated
  using (
    (status = 'open' and expires_at > now())
    or public.startup_role(startup_id) is not null
    or public.is_market_contractor(id)
  );

-- ---------------------------------------------------------------------------
-- Strażnik: realizację zmieniają wyłącznie funkcje niżej
-- ---------------------------------------------------------------------------
-- Polityka UPDATE z 055 wpuszcza Foundera/Admina do całego wiersza. Bez tego
-- strażnika zespół mógłby sam ustawić completed (bez oddania pracy) i wystawić
-- specjaliście opinię. Funkcje realizacji ustawiają flagę transakcji.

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
     or new.completed_at is distinct from old.completed_at then
    raise exception 'invalid_state';
  end if;
  return new;
end;
$$;

drop trigger if exists market_work_guard on public.market_listings;
create trigger market_work_guard
  before update on public.market_listings
  for each row execute function public.market_work_guard();

-- ---------------------------------------------------------------------------
-- Oddanie pracy
-- ---------------------------------------------------------------------------

create or replace function public.deliver_market_work(p_listing_id uuid, p_note text)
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

  select * into l from public.market_listings where id = p_listing_id for update;
  if not found then raise exception 'listing_not_found'; end if;

  if not exists (
    select 1 from public.market_offers o
    where o.id = l.accepted_offer_id and o.profile_id = uid) then
    raise exception 'not_contractor';
  end if;
  if l.status <> 'in_progress' then raise exception 'invalid_state'; end if;
  if v_note is null or char_length(v_note) > 2000 then raise exception 'note_length'; end if;

  perform set_config('vairo.market_work', 'on', true);
  update public.market_listings
     set status = 'delivered', delivered_at = now(), delivery_note = v_note
   where id = l.id;
end;
$$;

revoke all on function public.deliver_market_work(uuid, text) from public;
grant execute on function public.deliver_market_work(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Akceptacja albo prośba o poprawki
-- ---------------------------------------------------------------------------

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
    if v_note is null or char_length(v_note) > 2000 then raise exception 'note_length'; end if;
    update public.market_listings
       set status = 'in_progress', revision_note = v_note
     where id = l.id;
  end if;
end;
$$;

revoke all on function public.respond_market_delivery(uuid, text, text) from public;
grant execute on function public.respond_market_delivery(uuid, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Opinie
-- ---------------------------------------------------------------------------

create table if not exists public.market_reviews (
  id          uuid primary key default gen_random_uuid(),
  listing_id  uuid not null references public.market_listings (id) on delete cascade,
  -- team = zespół ocenia specjalistę; contractor = specjalista ocenia zespół
  direction   text not null,
  author_id   uuid references public.profiles (id) on delete set null,
  rating      smallint not null,
  body        text not null default '',
  created_at  timestamptz not null default now(),
  constraint market_review_direction_valid check (direction in ('team', 'contractor')),
  constraint market_review_rating_valid check (rating between 1 and 5),
  constraint market_review_body_len check (char_length(body) <= 1000),
  constraint market_review_once unique (listing_id, direction)
);

alter table public.market_reviews enable row level security;
grant select on public.market_reviews to authenticated;

-- Autor widzi swoją opinię od razu. Wszystko inne — przez widok niżej.
-- Zapis tylko przez leave_market_review().
drop policy if exists "market_reviews_select_own" on public.market_reviews;
create policy "market_reviews_select_own"
  on public.market_reviews for select to authenticated
  using (author_id = auth.uid());

create or replace function public.leave_market_review(
  p_listing_id uuid,
  p_rating     integer,
  p_body       text default ''
)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  l   public.market_listings;
  v_direction text;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if p_rating is null or p_rating not between 1 and 5 then raise exception 'rating_invalid'; end if;
  if char_length(coalesce(p_body, '')) > 1000 then raise exception 'note_length'; end if;

  select * into l from public.market_listings where id = p_listing_id;
  if not found then raise exception 'listing_not_found'; end if;
  if l.status <> 'completed' then raise exception 'invalid_state'; end if;

  if public.startup_role(l.startup_id) in ('founder', 'admin') then
    v_direction := 'team';
  elsif exists (
    select 1 from public.market_offers o
    where o.id = l.accepted_offer_id and o.profile_id = uid) then
    v_direction := 'contractor';
  else
    raise exception 'not_allowed';
  end if;

  if exists (select 1 from public.market_reviews
             where listing_id = l.id and direction = v_direction) then
    raise exception 'already_reviewed';
  end if;

  insert into public.market_reviews (listing_id, direction, author_id, rating, body)
  values (l.id, v_direction, uid, p_rating, trim(coalesce(p_body, '')));
end;
$$;

revoke all on function public.leave_market_review(uuid, integer, text) from public;
grant execute on function public.leave_market_review(uuid, integer, text) to authenticated;

-- Opinie widoczne dla wszystkich zalogowanych — po odsłonięciu (obie strony
-- albo 14 dni). Autor: nazwa publiczna specjalisty albo nazwa zespołu.
-- Bez e-maili, bez treści zlecenia poza tytułem.
create or replace view public.public_market_reviews as
select
  r.id,
  r.listing_id,
  r.direction,
  r.rating,
  r.body,
  r.created_at,
  l.title as listing_title,
  -- kogo dotyczy opinia
  case when r.direction = 'team' then o.profile_id end as subject_profile_id,
  case when r.direction = 'contractor' then l.startup_id end as subject_startup_id,
  -- kto ją napisał (nazwa do pokazania)
  case when r.direction = 'team' then s.name else p.public_name_or_name end as author_name
from public.market_reviews r
join public.market_listings l on l.id = r.listing_id
join public.market_offers o on o.id = l.accepted_offer_id
join public.startups s on s.id = l.startup_id
left join lateral (
  select coalesce(nullif(trim(pr.public_name), ''), pr.full_name) as public_name_or_name
  from public.profiles pr where pr.id = o.profile_id
) p on true
where l.status = 'completed'
  and (
    (select count(*) from public.market_reviews r2 where r2.listing_id = r.listing_id) = 2
    or l.completed_at < now() - interval '14 days'
  );

revoke all on public.public_market_reviews from anon;
grant select on public.public_market_reviews to authenticated;

-- ---------------------------------------------------------------------------
-- Powiadomienia
-- ---------------------------------------------------------------------------

alter table public.notifications drop constraint if exists notification_kind_valid;
alter table public.notifications
  add constraint notification_kind_valid check (kind in (
    'contact_received', 'contact_accepted', 'message_received',
    'join_application', 'join_invite', 'join_accepted', 'join_declined',
    'invite_accepted', 'invite_declined',
    'goal_assigned', 'task_assigned', 'goal_blocked', 'goal_due',
    'invite_link_joined',
    'market_offer_received', 'market_offer_accepted', 'market_offer_declined',
    'market_work_delivered', 'market_work_accepted', 'market_work_revision',
    'market_review_received'
  ));

create or replace function public.notify_market_work()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  v_contractor uuid;
  m record;
begin
  -- Rodzic już nie żyje (kaskada usuwania) — nic nie wysyłamy.
  if not exists (select 1 from public.startups where id = new.startup_id) then
    return new;
  end if;
  select profile_id into v_contractor from public.market_offers where id = new.accepted_offer_id;

  if new.status = 'delivered' and old.status = 'in_progress' then
    for m in
      select profile_id from public.startup_members
      where startup_id = new.startup_id and role in ('founder', 'admin')
    loop
      perform public.push_notification(
        m.profile_id, 'market_work_delivered', '/app/market/' || new.id,
        v_contractor, new.startup_id, new.title, false);
    end loop;
  elsif new.status = 'completed' and old.status = 'delivered' and v_contractor is not null then
    perform public.push_notification(
      v_contractor, 'market_work_accepted', '/app/market/' || new.id,
      auth.uid(), new.startup_id, new.title, false);
  elsif new.status = 'in_progress' and old.status = 'delivered' and v_contractor is not null then
    perform public.push_notification(
      v_contractor, 'market_work_revision', '/app/market/' || new.id,
      auth.uid(), new.startup_id, left(coalesce(new.revision_note, new.title), 140), false);
  end if;
  return new;
end;
$$;

drop trigger if exists notify_market_work on public.market_listings;
create trigger notify_market_work
  after update of status on public.market_listings
  for each row
  when (new.status is distinct from old.status)
  execute function public.notify_market_work();

create or replace function public.notify_market_review()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  l public.market_listings;
  v_contractor uuid;
  m record;
begin
  select * into l from public.market_listings where id = new.listing_id;
  if not found then return new; end if;
  select profile_id into v_contractor from public.market_offers where id = l.accepted_offer_id;

  -- Treści nie zdradzamy (opinia jest ślepa) — tylko że czeka.
  if new.direction = 'team' and v_contractor is not null then
    perform public.push_notification(
      v_contractor, 'market_review_received', '/app/market/' || l.id,
      null, l.startup_id, l.title, false);
  elsif new.direction = 'contractor' then
    for m in
      select profile_id from public.startup_members
      where startup_id = l.startup_id and role in ('founder', 'admin')
    loop
      perform public.push_notification(
        m.profile_id, 'market_review_received', '/app/market/' || l.id,
        null, l.startup_id, l.title, false);
    end loop;
  end if;
  return new;
end;
$$;

drop trigger if exists notify_market_review on public.market_reviews;
create trigger notify_market_review
  after insert on public.market_reviews
  for each row execute function public.notify_market_review();

commit;
