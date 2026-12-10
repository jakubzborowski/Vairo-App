-- 062 (skrót do SQL Editora) — tylko nowe tłumaczenie pola „Dodaj zlecenie”
-- w Preparation. Pełny 062_content_translations.sql jest za duży dla SQL
-- Editora; na bazie po 052/060 ten skrót daje ten sam efekt.
-- Kopiując w PowerShellu: Get-Content … -Raw -Encoding UTF8.

begin;

update public.stage_fields f set translations = '{"en":{"question":"If there''s no one to ask, add a listing in the marketplace — specialists will send offers themselves.","help":"Optional step. Listings are added by the Founder or Admin; you agree on payment directly with the specialist.","config":{"confirm_label":"The listing is added","label":"Add a listing"}},"de":{"question":"Wenn ihr niemanden fragen könnt, stellt einen Auftrag in den Marktplatz — Fachleute schicken selbst Angebote.","help":"Optionaler Schritt. Aufträge stellen Founder oder Admin ein; die Zahlung vereinbart ihr direkt mit der Fachperson.","config":{"confirm_label":"Der Auftrag ist eingestellt","label":"Auftrag hinzufügen"}},"uk":{"question":"Якщо немає кого попросити, додайте замовлення в маркетплейсі — фахівці самі надішлють пропозиції.","help":"Необов''язковий крок. Замовлення додає Founder або Admin; оплату ви узгоджуєте напряму з виконавцем.","config":{"confirm_label":"Замовлення додано","label":"Додати замовлення"}},"es":{"question":"Si no tenéis a quién pedírselo, publicad un encargo en el marketplace: los especialistas enviarán ofertas.","help":"Paso opcional. Los encargos los publica el Founder o el Admin; el pago lo acordáis directamente con el especialista.","config":{"confirm_label":"El encargo está publicado","label":"Añadir encargo"}}}'::jsonb
  from public.stage_subpoints s, public.stage_points p, public.stage_categories c, public.stage_templates t
  where f.subpoint_id = s.id and s.point_id = p.id and p.category_id = c.id and c.template_id = t.id
    and t.key = 'preparation' and t.version = 1 and c.key = 'general' and p.key = 'scope'
    and s.key = 'helpers' and f.key = 'zlecenie';

commit;
