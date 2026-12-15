-- Calendrier 2027 validé par le Directeur Général (15 déc. 2026) :
-- aucune formation aux mêmes dates, aucune session sur une fête ; AGPAOC (T2, T6) et pause CAN inchangées.
update public.formations as f set periode = v.p, periode_en = v.pe,
  sessions = jsonb_build_array(jsonb_build_object('debut', v.d, 'fin', v.fi, 'ville', v.ville, 'pays', v.pays))
from (values
  ('T3', '24–27 mai 2027', '24–27 May 2027', '2027-05-24', '2027-05-27', 'Dakar', 'Sénégal'),
  ('C1', '30–31 août 2027', '30–31 August 2027', '2027-08-30', '2027-08-31', 'Dar es Salaam', 'Tanzanie'),
  ('C3', '2–3 septembre 2027', '2–3 September 2027', '2027-09-02', '2027-09-03', 'Dar es Salaam', 'Tanzanie'),
  ('C8', '7–9 septembre 2027', '7–9 September 2027', '2027-09-07', '2027-09-09', 'Dar es Salaam', 'Tanzanie'),
  ('C4', '5–7 octobre 2027', '5–7 October 2027', '2027-10-05', '2027-10-07', 'Mombasa', 'Kenya'),
  ('C6', '12–14 octobre 2027', '12–14 October 2027', '2027-10-12', '2027-10-14', 'Mombasa', 'Kenya'),
  ('C5', '30 novembre – 1er décembre 2027', '30 November – 1 December 2027', '2027-11-30', '2027-12-01', 'Mombasa', 'Kenya')
) as v(code, p, pe, d, fi, ville, pays)
where f.code = v.code;
