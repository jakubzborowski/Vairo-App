-- =============================================================================
-- 071 — Marketplace: „Potrzebuję więcej czasu” na ocenę oddanej pracy
--
-- Odpal PO 070. Idempotentna.
--
-- Oddana praca akceptuje się sama po `auto_accept_days` (7) dniach ciszy
-- zamawiającego — inaczej mógłby zablokować pieniądze wykonawcy na zawsze.
-- Słaby punkt: ktoś na urlopie dostaje automatycznie zaakceptowaną słabą
-- pracę. Dlatego zamawiający może RAZ na oddanie przedłużyć termin oceny
-- o `review_extension_days` (7) dni (ustalenie z 2026-12-08). Wykonawca
-- dostaje powiadomienie z nową datą; ponowne oddanie pracy (po poprawkach)
-- daje nowy termin i znowu jedno przedłużenie.
-- =============================================================================

begin;

alter table public.market_settings
  add column if not exists review_extension_days integer not null default 7;

-- Ile dni dodano do terminu oceny bieżącego oddania (0 = jeszcze nie przedłużano).
alter table public.market_orders
  add column if not exists review_extension_days integer not null default 0;

alter table public.market_order_events drop constraint if exists market_event_kind;
alter table public.market_order_events
  add constraint market_event_kind check (kind in (
    'paid', 'started', 'message', 'delivery', 'revision', 'accepted', 'auto_accepted',
    'dispute_opened', 'resolution_scope', 'resolution_release', 'resolution_refund',
    'cancel_requested', 'cancel_declined', 'cancelled', 'late_cancelled',
    'payout_sent', 'refund_sent',
    'review_extended'
  ));

-- Oddanie zeruje przedłużenie: nowe oddanie = nowy termin i nowa szansa.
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
     set status = 'delivered', delivered_at = now(), reminder_level = 0,
         review_extension_days = 0, updated_at = now()
   where id = p_order;

  perform public.market_notify_side(r.buyer_id, r.buyer_startup_id, 'market_delivered',
    '/app/market/orders/' || p_order, auth.uid(), r.title);
  perform public.market_email_side(r.buyer_id, r.buyer_startup_id, 'delivered', p_order);
end;
$$;


create or replace function public.market_extend_review(p_order uuid)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  r public.market_orders;
  s public.market_settings;
begin
  select * into r from public.market_orders where id = p_order for update;
  if not found or not public.market_can_act(r.buyer_id, r.buyer_startup_id) then
    raise exception 'market_not_allowed';
  end if;
  if r.status <> 'delivered' then raise exception 'market_invalid_state'; end if;
  if r.review_extension_days > 0 then raise exception 'market_extension_used'; end if;
  select * into s from public.market_settings where id;

  -- Przypomnienie „jutro akceptacja” ma przyjść jeszcze raz, przed nowym terminem.
  update public.market_orders
     set review_extension_days = greatest(s.review_extension_days, 1),
         reminder_level = least(reminder_level, 1),
         updated_at = now()
   where id = p_order;

  insert into public.market_order_events (order_id, actor_id, kind)
  values (p_order, auth.uid(), 'review_extended');

  perform public.market_notify_side(r.seller_id, r.seller_startup_id, 'market_review_extended',
    '/app/market/orders/' || p_order, auth.uid(), r.title);
end;
$$;

revoke all on function public.market_extend_review(uuid) from public, anon;
grant execute on function public.market_extend_review(uuid) to authenticated;

-- Zegar liczy termin z przedłużeniem.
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
        or (reminder_level = 1 and delivered_at <= now()
              - make_interval(days => greatest(s.auto_accept_days + review_extension_days - 1, 1))))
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
      and delivered_at <= now() - make_interval(days => s.auto_accept_days + review_extension_days)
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
    'market_order_started', 'market_order_cancelled', 'market_review_received',
    'market_review_extended'
  ));

commit;
