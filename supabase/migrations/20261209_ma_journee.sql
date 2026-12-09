-- « Ma journée » : tout ce qui attend la personne connectée aujourd'hui, selon ses droits.
-- Sert aussi aux notifications (cloche) du portail.
create or replace function public.ma_journee() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  j date := (now() at time zone 'Africa/Porto-Novo')::date;
  moi uuid := auth.uid();
  fiche bigint;
  r jsonb := jsonb_build_object('aujourdhui', j);
begin
  if moi is null then raise exception 'non_connecte' using errcode = '42501'; end if;
  select id into fiche from rh_employes where user_id = moi;

  -- Mes tâches (agenda) : en retard, du jour, des 7 prochains jours, ou bloquées
  r := r || jsonb_build_object('taches', (
    select coalesce(jsonb_agg(jsonb_build_object('numero', t.numero, 'intitule', t.intitule, 'echeance', t.echeance, 'statut', t.statut, 'priorite', t.priorite)
      order by (t.echeance is null), t.echeance, t.numero), '[]')
    from agenda.taches t join agenda.attributions a on a.tache_id = t.id
    where a.profil_id = moi and t.statut <> 'termine' and (t.echeance <= j + 7 or t.statut = 'bloque' or (t.echeance is null and t.priorite = 'haute'))));

  -- Mes congés : demandes en attente et décisions des 14 derniers jours
  if fiche is not null then
    r := r || jsonb_build_object('mes_conges', (
      select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'type', c.type, 'debut', c.debut, 'fin', c.fin, 'statut', c.statut, 'decide_le', c.decide_le) order by c.debut), '[]')
      from rh_conges c where c.employe_id = fiche and (c.statut = 'En attente' or (c.statut in ('Approuvé', 'Refusé') and c.decide_le >= now() - interval '14 days'))));
  end if;

  -- L'équipe aujourd'hui : absents (noms seulement) et anniversaires
  r := r || jsonb_build_object(
    'absents', (select coalesce(jsonb_agg(distinct concat_ws(' ', e.prenoms, e.nom)), '[]') from rh_conges c join rh_employes e on e.id = c.employe_id
                where c.statut = 'Approuvé' and j between c.debut and c.fin and e.statut <> 'Sorti'),
    'anniversaires', (select coalesce(jsonb_agg(concat_ws(' ', e.prenoms, e.nom)), '[]') from rh_employes e
                where e.statut <> 'Sorti' and e.date_naissance is not null and to_char(e.date_naissance, 'MM-DD') = to_char(j, 'MM-DD')));

  -- Secrétariat : courrier arrivé à traiter
  if public.is_secretariat() then
    r := r || jsonb_build_object('courrier', jsonb_build_object(
      'a_traiter', (select count(*) from courriers where sens = 'arrivee' and statut = 'a_traiter'),
      'en_retard', (select count(*) from courriers where sens = 'arrivee' and statut in ('a_traiter', 'en_cours') and echeance < j),
      'liste', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'reference', c.reference, 'objet', c.objet, 'expediteur', c.expediteur, 'echeance', c.echeance, 'urgent', c.priorite = 'urgente', 'created_at', c.created_at)
                  order by (c.echeance is null), c.echeance, c.created_at), '[]')
                from (select * from courriers where sens = 'arrivee' and statut in ('a_traiter', 'en_cours') and (echeance <= j + 3 or priorite = 'urgente' or statut = 'a_traiter')
                      order by (echeance is null), echeance, created_at limit 8) c)));
  end if;

  -- Commercial : relances en retard ou du jour
  if public.is_commercial() then
    r := r || jsonb_build_object('relances', (
      select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'organisation', x.org, 'contact', x.contact_nom, 'date_relance', x.date_relance, 'action', x.prochaine_action) order by x.date_relance), '[]')
      from (select s.id, o.nom as org, s.contact_nom, s.date_relance, s.prochaine_action from com_suivis s left join com_organisations o on o.id = s.organisation_id
            where s.statut not in ('Gagné', 'Perdu') and s.date_relance <= j order by s.date_relance limit 8) x));
  end if;

  -- Administration : demandes du site non traitées
  if public.is_admin() then
    r := r || jsonb_build_object('demandes', jsonb_build_object(
      'nouvelles', (select count(*) from inscriptions where not archivee and statut = 'nouvelle'),
      'en_retard', (select count(*) from inscriptions where not archivee and statut = 'nouvelle' and created_at < now() - interval '24 hours'),
      'liste', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'numero', d.numero, 'organisation', d.organisation, 'pays', d.pays, 'created_at', d.created_at) order by d.created_at desc), '[]')
                from (select id, numero, organisation, pays, created_at from inscriptions where not archivee and statut = 'nouvelle' order by created_at desc limit 6) d)));
  end if;

  -- RH : congés à valider
  if public.is_rh() then
    r := r || jsonb_build_object('conges_a_valider', (
      select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'nom', concat_ws(' ', e.prenoms, e.nom), 'type', c.type, 'debut', c.debut, 'fin', c.fin, 'jours', c.jours, 'created_at', c.created_at) order by c.debut), '[]')
      from rh_conges c join rh_employes e on e.id = c.employe_id where c.statut = 'En attente'));
  end if;

  return r;
end $$;
revoke execute on function public.ma_journee() from anon;
