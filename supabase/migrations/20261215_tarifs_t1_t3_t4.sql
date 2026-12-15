-- Tarifs validés par la Direction (15 déc. 2026) : T1 3 500 €, T3 et T4 3 000 € par participant.
update public.formations set cout = '3 500 € par participant', cout_en = '€3,500 per participant',
  tarifs = '[{"libelle":"par participant","montant":3500}]'::jsonb where code = 'T1';
update public.formations set cout = '3 000 € par participant', cout_en = '€3,000 per participant',
  tarifs = '[{"libelle":"par participant","montant":3000}]'::jsonb where code in ('T3','T4');
