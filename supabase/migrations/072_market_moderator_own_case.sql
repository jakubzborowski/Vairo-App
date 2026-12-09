-- =============================================================================
-- 072 — Marketplace: moderator nie rozstrzyga we własnej sprawie
--
-- Odpal PO 071. Idempotentna.
--
-- Test na żywo (2026-12-09): moderator, który był zamawiającym w zamówieniu,
-- widział panel „Rozstrzygnij spór” we własnym sporze — mógł zrobić sobie
-- zwrot albo wypłatę. Teraz baza odmawia (`market_own_case`), jeśli
-- moderator jest stroną zamówienia (osobiście albo jako członek zespołu
-- strony) albo autorem zgłoszonego ogłoszenia/oferty. Spór takiej osoby
-- rozstrzyga ktoś inny z `platform_moderators`.
-- =============================================================================

begin;

create or replace function public.market_resolve_dispute(
  p_order uuid, p_resolution text, p_note text, p_days integer
)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  r public.market_orders;
begin
  if not public.is_platform_moderator() then raise exception 'market_not_allowed'; end if;
  -- Moderator nie sędziuje we własnej sprawie (strona albo członek zespołu strony).
  if public.market_is_order_party(p_order) then raise exception 'market_own_case'; end if;
  select * into r from public.market_orders where id = p_order for update;
  if not found or r.status <> 'disputed' then raise exception 'market_invalid_state'; end if;
  if char_length(trim(coalesce(p_note, ''))) < 20 then raise exception 'market_resolution_note'; end if;

  update public.market_disputes
     set status = 'resolved', resolution = p_resolution, resolution_note = trim(p_note),
         resolved_by = auth.uid(), resolved_at = now()
   where order_id = p_order and status = 'open';

  if p_resolution = 'scope' then
    -- Wiążący zakres: praca wraca do wykonawcy z nowym terminem.
    insert into public.market_order_events (order_id, actor_id, kind, body)
    values (p_order, auth.uid(), 'resolution_scope', trim(p_note));
    update public.market_orders
       set status = 'in_progress', delivered_at = null, reminder_level = 0,
           due_at = now() + make_interval(days => greatest(coalesce(p_days, 7), 1)),
           updated_at = now()
     where id = p_order;
  elsif p_resolution = 'release' then
    insert into public.market_order_events (order_id, actor_id, kind, body)
    values (p_order, auth.uid(), 'message', trim(p_note));
    perform public.market_complete(p_order, 'moderator', auth.uid());
  elsif p_resolution = 'refund' then
    perform public.market_refund(p_order, 'resolution_refund', auth.uid());
    update public.market_order_events set body = trim(p_note)
     where id = (select id from public.market_order_events
                 where order_id = p_order and kind = 'resolution_refund'
                 order by created_at desc limit 1);
  else
    raise exception 'market_invalid';
  end if;

  perform public.market_notify_side(r.buyer_id, r.buyer_startup_id, 'market_dispute_resolved',
    '/app/market/orders/' || p_order, auth.uid(), r.title);
  perform public.market_notify_side(r.seller_id, r.seller_startup_id, 'market_dispute_resolved',
    '/app/market/orders/' || p_order, auth.uid(), r.title);
  perform public.market_email_side(r.buyer_id, r.buyer_startup_id, 'dispute_resolved', p_order);
  perform public.market_email_side(r.seller_id, r.seller_startup_id, 'dispute_resolved', p_order);
end;
$$;


create or replace function public.market_resolve_report(p_report uuid, p_hide boolean, p_note text)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  rep public.market_reports;
begin
  if not public.is_platform_moderator() then raise exception 'market_not_allowed'; end if;
  select * into rep from public.market_reports where id = p_report for update;
  if not found or rep.status <> 'open' then raise exception 'market_invalid_state'; end if;
  -- Ani o własnym ogłoszeniu, ani o własnej ofercie moderator nie decyduje.
  if exists (select 1 from public.market_listings l
             where l.id = rep.listing_id and public.market_is_side(l.author_id, l.startup_id))
     or exists (select 1 from public.market_offers o
                where o.id = rep.offer_id and public.market_is_side(o.seller_id, o.seller_startup_id)) then
    raise exception 'market_own_case';
  end if;

  if p_hide and rep.offer_id is null then
    update public.market_listings
       set status = 'hidden', hidden_reason = nullif(trim(coalesce(p_note, '')), ''),
           hidden_at = now(), updated_at = now()
     where id = rep.listing_id;
    update public.market_offers set status = 'rejected', responded_at = now()
     where listing_id = rep.listing_id and status = 'pending';
  elsif p_hide then
    update public.market_offers set status = 'rejected', responded_at = now()
     where id = rep.offer_id and status = 'pending';
  end if;

  update public.market_reports
     set status = 'resolved', resolution = case when p_hide then 'hidden' else 'dismissed' end,
         resolved_by = auth.uid(), resolved_at = now()
   where status = 'open' and listing_id = rep.listing_id
     and offer_id is not distinct from rep.offer_id;
end;
$$;


commit;
