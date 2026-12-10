-- 074 (skrót do SQL Editora) — tłumaczenie podpowiedzi przy „Dodaj zlecenie”
-- w Preparation (płatność chroniona przez Vairo zamiast „ustalacie bezpośrednio
-- z wykonawcą”). Pełny 074_content_translations.sql (~1,6 MB) jest za duży dla
-- SQL Editora; na bazie po 066 ten skrót daje ten sam efekt.
-- Odpal PO 073. Kopiując w PowerShellu: Get-Content … -Raw -Encoding UTF8.

begin;

update public.stage_fields f set translations = '{"en":{"question":"If there''s no one to ask, add a listing in the marketplace — specialists will send offers themselves.","help":"Optional step. The Founder or Admin posts the job for the team. Payment is protected by Vairo — the money waits until you accept the work.","config":{"confirm_label":"The listing is added","label":"Add a listing"}},"de":{"question":"Wenn ihr niemanden fragen könnt, stellt einen Auftrag in den Marktplatz — Fachleute schicken selbst Angebote.","help":"Optionaler Schritt. Den Auftrag für das Team stellen Founder oder Admin ein. Die Zahlung ist durch Vairo geschützt — das Geld wartet, bis ihr die Arbeit abnehmt.","config":{"confirm_label":"Der Auftrag ist eingestellt","label":"Auftrag hinzufügen"}},"uk":{"question":"Якщо немає кого попросити, додайте замовлення в маркетплейсі — фахівці самі надішлють пропозиції.","help":"Необов''язковий крок. Замовлення для команди додає Founder або Admin. Оплата захищена Vairo — гроші чекають, доки ви не приймете роботу.","config":{"confirm_label":"Замовлення додано","label":"Додати замовлення"}},"es":{"question":"Si no tenéis a quién pedírselo, publicad un encargo en el marketplace: los especialistas enviarán ofertas.","help":"Paso opcional. El encargo para el equipo lo publica el Founder o el Admin. El pago está protegido por Vairo: el dinero espera hasta que aceptéis el trabajo.","config":{"confirm_label":"El encargo está publicado","label":"Añadir encargo"}}}'::jsonb
  from public.stage_subpoints s, public.stage_points p, public.stage_categories c, public.stage_templates t
  where f.subpoint_id = s.id and s.point_id = p.id and p.category_id = c.id and c.template_id = t.id
    and t.key = 'preparation' and t.version = 1 and c.key = 'general' and p.key = 'scope'
    and s.key = 'helpers' and f.key = 'zlecenie';

commit;
