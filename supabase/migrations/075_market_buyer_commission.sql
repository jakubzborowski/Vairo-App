-- =============================================================================
-- 075 — Marketplace: prowizja Vairo doliczana zamawiającemu (5%)
--
-- Odpal PO 074. Idempotentna. Decyzja: docs/adr/0002-prowizja-placi-zamawiajacy.md
-- (zastępuje zasadę z ADR 0001 „prowizję potrącamy z wypłaty”).
--
-- Wszystkie kwoty w ogłoszeniach i ofertach są kwotami dla wykonawcy.
-- Zamawiający płaci kwotę z oferty + prowizję Vairo; wykonawca dostaje całą
-- kwotę z oferty. Przy zwrocie zamawiający odzyskuje wszystko, co zapłacił.
--
--   market_orders.buyer_fee — prowizja doliczona zamawiającemu (grosze),
--     wyliczana przy powstaniu zamówienia ze stawki commission_bps;
--     null = zamówienie sprzed 075, rozliczane po staremu.
--   Do zapłaty = amount + buyer_fee. Wypłata = amount.
--
-- Stawka: market_settings.commission_bps = 500 (5%). Zmiana stawki działa
-- na nowe zamówienia; istniejące mają stawkę zapisaną w sobie.
-- Opłatę operatora płatności (Stripe) pokrywa Vairo ze swojej prowizji.
-- =============================================================================

begin;

alter table public.market_orders add column if not exists buyer_fee integer;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'market_order_buyer_fee') then
    alter table public.market_orders
      add constraint market_order_buyer_fee check (buyer_fee is null or buyer_fee >= 0);
  end if;
end $$;

-- Prowizja zamawiającego wyliczana w bazie przy powstaniu zamówienia —
-- jedno miejsce prawdy, niezależnie od tego, która funkcja tworzy wiersz.
create or replace function public.market_order_buyer_fee()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.buyer_fee is null then
    new.buyer_fee := case
      when new.payment_provider = 'none' then 0
      else round(new.amount * new.commission_bps / 10000.0)::integer
    end;
  end if;
  return new;
end;
$$;

drop trigger if exists market_orders_buyer_fee on public.market_orders;
create trigger market_orders_buyer_fee
  before insert on public.market_orders
  for each row execute function public.market_order_buyer_fee();

-- Stawka: 5%.
update public.market_settings set commission_bps = 500 where commission_bps <> 500;
alter table public.market_settings alter column commission_bps set default 500;

-- Wypłata: cała kwota z oferty (nowa wersja funkcji z 070).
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

  -- Od 075 prowizję płaci zamawiający (buyer_fee), więc wykonawca dostaje
  -- całą kwotę z oferty. Zamówienia sprzed 075 (buyer_fee is null) liczą się
  -- po staremu: prowizja i opłata potrącane z wypłaty.
  if r.buyer_fee is not null then
    v_payout := r.amount;
  else
    v_commission := round(r.amount * r.commission_bps / 10000.0);
    v_payout := greatest(r.amount - v_commission - r.fee_amount, 0);
  end if;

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

revoke all on function public.market_complete(uuid, text, uuid) from public;

-- Zwrot przez Stripe: wszystko, co zamawiający zapłacił (kwota + prowizja).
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
  select 'refund', o.id, o.amount + coalesce(o.buyer_fee, 0), o.payment_ref, null, null
  from public.market_orders o
  where o.payment_provider = 'stripe' and o.refund_status = 'pending'
  limit 50;
$$;

revoke all on function public.market_sys_money_due() from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.market_sys_money_due() to service_role;
  end if;
end $$;

commit;
