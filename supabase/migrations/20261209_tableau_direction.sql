-- Tableau de bord de la Direction Générale (portail : /espace/?vue=tableau).
-- Une seule fonction, lecture seule, qui rassemble les chiffres de tous les espaces :
-- site (demandes, messages, proformas sans montants), secrétariat (courrier), service commercial, agenda.
-- Réservée à la Direction Générale (compte de direction ou compte personnel rattaché « dg ») et aux administrateurs.
create or replace function public.est_direction() returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or coalesce(public.ma_direction() = 'dg', false)
$$;
revoke execute on function public.est_direction() from anon;

create or replace function public.tableau_direction() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  j date := (now() at time zone 'Africa/Porto-Novo')::date;
  r jsonb;
begin
  if not public.est_direction() then
    raise exception 'reserve_direction' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'genere_le', now(),
    'aujourdhui', j,

    'site', jsonb_build_object(
      'actives',     (select count(*) from inscriptions where not archivee),
      'nouvelles',   (select count(*) from inscriptions where not archivee and statut = 'nouvelle'),
      'en_retard',   (select count(*) from inscriptions where not archivee and statut = 'nouvelle' and created_at < now() - interval '24 hours'),
      'en_cours',    (select count(*) from inscriptions where not archivee and statut in ('contactee', 'proposition_envoyee', 'proforma_envoyee')),
      'confirmees',  (select count(*) from inscriptions where not archivee and statut in ('confirmee', 'payee')),
      'mois',        (select count(*) from inscriptions where created_at >= date_trunc('month', now())),
      'participants',(select coalesce(sum(nb_participants_estime), 0) from inscriptions where not archivee and statut <> 'annulee'),
      'messages',    (select count(*) from contacts where not archive),
      'semaines', (
        select coalesce(jsonb_agg(jsonb_build_object('debut', s.debut, 'n', (select count(*) from inscriptions i where i.created_at >= s.debut and i.created_at < s.debut + interval '7 days')) order by s.debut), '[]')
        from (select generate_series(date_trunc('week', now()) - interval '11 weeks', date_trunc('week', now()), interval '1 week') as debut) s
      ),
      'pays', (
        select coalesce(jsonb_agg(jsonb_build_object('pays', p.pays, 'n', p.n) order by p.n desc), '[]')
        from (select coalesce(nullif(btrim(pays), ''), 'Non précisé') as pays, count(*) as n from inscriptions where not archivee group by 1 order by 2 desc limit 6) p
      ),
      'dernieres', (
        select coalesce(jsonb_agg(jsonb_build_object('numero', d.numero, 'organisation', d.organisation, 'pays', d.pays, 'statut', d.statut, 'created_at', d.created_at) order by d.created_at desc), '[]')
        from (select numero, organisation, pays, statut, created_at from inscriptions where not archivee order by created_at desc limit 6) d
      )
    ),

    'proformas', (
      select jsonb_build_object(
        'brouillon', count(*) filter (where statut = 'brouillon'),
        'envoyee',   count(*) filter (where statut = 'envoyee'),
        'acceptee',  count(*) filter (where statut = 'acceptee'),
        'refusee',   count(*) filter (where statut = 'refusee'))
      from proformas
    ),

    'courrier', jsonb_build_object(
      'a_traiter',  (select count(*) from courriers where sens = 'arrivee' and statut = 'a_traiter'),
      'en_cours',   (select count(*) from courriers where sens = 'arrivee' and statut = 'en_cours'),
      'en_retard',  (select count(*) from courriers where sens = 'arrivee' and statut in ('a_traiter', 'en_cours') and echeance < j),
      'echeance_3j',(select count(*) from courriers where sens = 'arrivee' and statut in ('a_traiter', 'en_cours') and echeance between j and j + 3),
      'urgents',    (select count(*) from courriers where sens = 'arrivee' and statut in ('a_traiter', 'en_cours') and priorite = 'urgente'),
      'arrivees_mois', (select count(*) from courriers where sens = 'arrivee' and created_at >= date_trunc('month', now())),
      'departs_mois',  (select count(*) from courriers where sens = 'depart' and created_at >= date_trunc('month', now())),
      'departs_a_envoyer', (select count(*) from courriers where sens = 'depart' and statut in ('brouillon', 'finalise')),
      'prioritaires', (
        select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'reference', c.reference, 'objet', c.objet, 'expediteur', c.expediteur, 'echeance', c.echeance, 'statut', c.statut, 'urgent', c.priorite = 'urgente', 'affecte_a', c.affecte_a)), '[]')
        from (
          select * from courriers
          where sens = 'arrivee' and statut in ('a_traiter', 'en_cours') and (echeance <= j + 3 or priorite = 'urgente')
          order by (echeance is null), echeance, created_at limit 6
        ) c
      )
    ),

    'commercial', jsonb_build_object(
      'actifs',     (select count(*) from com_suivis where statut not in ('Gagné', 'Perdu')),
      'organisations', (select count(*) from com_organisations),
      'gagnes',     (select count(*) from com_suivis where statut = 'Gagné'),
      'perdus',     (select count(*) from com_suivis where statut = 'Perdu'),
      'retard',     (select count(*) from com_suivis where statut not in ('Gagné', 'Perdu') and date_relance < j),
      'semaine',    (select count(*) from com_suivis where statut not in ('Gagné', 'Perdu') and date_relance between j and j + 7),
      'haute',      (select count(*) from com_suivis where statut not in ('Gagné', 'Perdu') and priorite = 'Haute'),
      'statuts', (
        select coalesce(jsonb_object_agg(statut, n), '{}') from (select statut, count(*) as n from com_suivis group by statut) s
      ),
      'relances', (
        select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'organisation', x.org, 'pays', x.pays, 'contact', x.contact_nom, 'date_relance', x.date_relance, 'statut', x.statut, 'priorite', x.priorite, 'action', x.prochaine_action) order by x.date_relance), '[]')
        from (
          select s.id, o.nom as org, o.pays, s.contact_nom, s.date_relance, s.statut, s.priorite, s.prochaine_action
          from com_suivis s left join com_organisations o on o.id = s.organisation_id
          where s.statut not in ('Gagné', 'Perdu') and s.date_relance <= j + 7
          order by s.date_relance limit 6
        ) x
      )
    ),

    'agenda', (
      select jsonb_build_object(
        'a_faire',   count(*) filter (where statut = 'a_faire'),
        'en_cours',  count(*) filter (where statut = 'en_cours'),
        'bloque',    count(*) filter (where statut = 'bloque'),
        'en_retard', count(*) filter (where statut <> 'termine' and echeance < j),
        'semaine',   count(*) filter (where statut <> 'termine' and echeance between j and j + 7),
        'terminees_30j', count(*) filter (where statut = 'termine' and date_terminee >= j - 30),
        'prioritaires', (
          select coalesce(jsonb_agg(jsonb_build_object('numero', t.numero, 'intitule', t.intitule, 'echeance', t.echeance, 'statut', t.statut, 'priorite', t.priorite, 'pour', t.pour) order by (t.echeance is null), t.echeance), '[]')
          from (
            select t.numero, t.intitule, t.echeance, t.statut, t.priorite,
                   (select string_agg(p.nom_complet, ', ') from agenda.attributions a join agenda.profils p on p.id = a.profil_id where a.tache_id = t.id) as pour
            from agenda.taches t
            where t.statut <> 'termine' and (t.echeance <= j + 7 or t.priorite = 'haute' or t.statut = 'bloque')
            order by (t.echeance is null), t.echeance limit 8
          ) t
        )
      )
      from agenda.taches
    )
  ) into r;
  return r;
end;
$$;
revoke execute on function public.tableau_direction() from anon;
grant execute on function public.tableau_direction() to authenticated;

-- mes_espaces : indique aussi si le tableau de bord de direction est ouvert à la personne
create or replace function public.mes_espaces() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'email', auth.jwt() ->> 'email',
    'nom', coalesce((select nom from admins where user_id = auth.uid()), (select nom from acces_espaces where user_id = auth.uid() and nom is not null limit 1)),
    'admin', is_admin(),
    'chef', exists (select 1 from admins where user_id = auth.uid() and role = 'administrateur'),
    'secretariat', is_secretariat(),
    'commercial', is_commercial(),
    'direction', ma_direction(),
    'partage', coalesce((select partage from rattachements where user_id = auth.uid()), false),
    'tableau', est_direction()
  )
$$;
