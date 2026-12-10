-- Durcissement : les fonctions internes ne sont plus appelables sans connexion (rôle anon).
-- Restent publiques : formulaires du site (submit_*, newsletter_*, sondages, formateurs_publies)
-- et les tests de droits utilisés dans les règles RLS (is_admin, is_secretariat, ...).
do $$
declare f text;
begin
  foreach f in array array[
    'public._tarif(text, boolean)', 'public.a_acces(text)', 'public.annuler_conge(bigint)', 'public.courrier_numeroter(bigint)',
    'public.crm_vers_suivi(text, text)', 'public.demander_conge(text, date, date, numeric, text)', 'public.est_direction()',
    'public.ma_direction()', 'public.ma_journee()', 'public.mes_espaces()', 'public.mon_espace_rh()', 'public.peut_gerer_acces()',
    'public.rh_ma_fiche_id()', 'public.rh_solde(bigint)', 'public.tableau_direction()',
    'agenda.destinataires_evenement(uuid)', 'agenda.ids_dg_actifs()', 'agenda.prochaine_occurrence(uuid)', 'agenda.est_dg()'
  ] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
end $$;

alter function public._email_ok(text) set search_path = public;
alter function public._acteur() set search_path = public;
