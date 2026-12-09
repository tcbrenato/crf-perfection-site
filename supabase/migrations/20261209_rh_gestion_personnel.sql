-- Gestion du personnel (RH) : dossiers, congés et absences, documents, suivi de carrière.
-- Accès complet : administrateurs, Direction Générale, direction RH, et personnes à qui l'espace « rh » est ouvert.
-- Chaque personne liée à une fiche voit SA fiche (champs non sensibles) et ses congés, et peut demander un congé.

alter table public.acces_espaces drop constraint if exists acces_espaces_espace_check;
alter table public.acces_espaces add constraint acces_espaces_espace_check check (espace in ('secretariat', 'commercial', 'rh'));

create or replace function public.is_rh() returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or coalesce(public.ma_direction() in ('rh', 'dg'), false)
      or exists (select 1 from public.acces_espaces where user_id = auth.uid() and espace = 'rh')
$$;
revoke execute on function public.is_rh() from anon;

create table if not exists public.rh_employes (
  id bigint generated always as identity primary key,
  user_id uuid unique references auth.users(id) on delete set null,
  matricule text,
  nom text not null,
  prenoms text,
  sexe text check (sexe in ('F', 'M')),
  date_naissance date,
  lieu_naissance text,
  nationalite text,
  situation_familiale text,
  enfants int check (enfants >= 0),
  telephone text,
  email text,
  adresse text,
  piece_identite text,
  num_securite_sociale text,
  ifu text,
  poste text,
  direction text,
  superieur text,
  type_contrat text check (type_contrat in ('CDI', 'CDD', 'Stage', 'Prestataire', 'Consultant', 'Bénévole', 'Autre')),
  date_entree date,
  fin_essai date,
  fin_contrat date,
  statut text not null default 'Actif' check (statut in ('Actif', 'Suspendu', 'Sorti')),
  date_sortie date,
  motif_sortie text,
  jours_conges_an numeric(5,1) not null default 24 check (jours_conges_an >= 0),
  report_conges numeric(5,1) not null default 0,
  urgence_nom text,
  urgence_telephone text,
  urgence_lien text,
  notes text,
  cree_par text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.rh_conges (
  id bigint generated always as identity primary key,
  employe_id bigint not null references public.rh_employes(id) on delete cascade,
  type text not null check (type in ('Congé annuel', 'Permission', 'Maladie', 'Maternité', 'Paternité', 'Formation', 'Sans solde', 'Autre')),
  debut date not null,
  fin date not null,
  jours numeric(5,1) not null check (jours > 0),
  motif text,
  statut text not null default 'En attente' check (statut in ('En attente', 'Approuvé', 'Refusé', 'Annulé')),
  demande_par text,
  decide_par text,
  decide_le timestamptz,
  commentaire text,
  created_at timestamptz not null default now(),
  check (fin >= debut)
);
create index if not exists rh_conges_employe on public.rh_conges(employe_id);

create table if not exists public.rh_documents (
  id bigint generated always as identity primary key,
  employe_id bigint not null references public.rh_employes(id) on delete cascade,
  categorie text not null check (categorie in ('Contrat', 'Avenant', 'Pièce d''identité', 'Diplôme', 'CV', 'Attestation', 'Bulletin de paie', 'Certificat médical', 'Autre')),
  titre text not null,
  chemin text not null,
  type text,
  taille int,
  ajoute_par text,
  created_at timestamptz not null default now()
);
create index if not exists rh_documents_employe on public.rh_documents(employe_id);

create table if not exists public.rh_evenements (
  id bigint generated always as identity primary key,
  employe_id bigint not null references public.rh_employes(id) on delete cascade,
  date date not null default current_date,
  type text not null check (type in ('Embauche', 'Promotion', 'Changement de poste', 'Renouvellement', 'Évaluation', 'Formation', 'Avertissement', 'Sanction', 'Départ', 'Note')),
  titre text not null,
  details text,
  auteur text,
  created_at timestamptz not null default now()
);
create index if not exists rh_evenements_employe on public.rh_evenements(employe_id);

create or replace function public.rh_maj() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
drop trigger if exists rh_employes_maj on public.rh_employes;
create trigger rh_employes_maj before update on public.rh_employes for each row execute function public.rh_maj();

alter table public.rh_employes enable row level security;
alter table public.rh_conges enable row level security;
alter table public.rh_documents enable row level security;
alter table public.rh_evenements enable row level security;
drop policy if exists rh_employes_tout on public.rh_employes;
drop policy if exists rh_conges_tout on public.rh_conges;
drop policy if exists rh_documents_tout on public.rh_documents;
drop policy if exists rh_evenements_tout on public.rh_evenements;
create policy rh_employes_tout on public.rh_employes for all to authenticated using (public.is_rh()) with check (public.is_rh());
create policy rh_conges_tout on public.rh_conges for all to authenticated using (public.is_rh()) with check (public.is_rh());
create policy rh_documents_tout on public.rh_documents for all to authenticated using (public.is_rh()) with check (public.is_rh());
create policy rh_evenements_tout on public.rh_evenements for all to authenticated using (public.is_rh()) with check (public.is_rh());
revoke all on public.rh_employes, public.rh_conges, public.rh_documents, public.rh_evenements from anon;

-- Documents : stockage privé « rh » (dossier = numéro de fiche)
insert into storage.buckets (id, name, public, file_size_limit)
values ('rh', 'rh', false, 10485760) on conflict (id) do nothing;
drop policy if exists rh_fichiers_lecture on storage.objects;
drop policy if exists rh_fichiers_ajout on storage.objects;
drop policy if exists rh_fichiers_suppr on storage.objects;
create policy rh_fichiers_lecture on storage.objects for select to authenticated using (bucket_id = 'rh' and public.is_rh());
create policy rh_fichiers_ajout on storage.objects for insert to authenticated with check (bucket_id = 'rh' and public.is_rh());
create policy rh_fichiers_suppr on storage.objects for delete to authenticated using (bucket_id = 'rh' and public.is_rh());

-- Fiche liée au compte connecté (par lien explicite, sinon par e-mail identique : le lien est alors posé)
create or replace function public.rh_ma_fiche_id() returns bigint language plpgsql security definer set search_path = public as $$
declare v bigint;
begin
  if auth.uid() is null then return null; end if;
  select id into v from rh_employes where user_id = auth.uid();
  if v is null then
    select id into v from rh_employes where user_id is null and lower(email) = lower(auth.jwt() ->> 'email') and statut <> 'Sorti' order by id limit 1;
    if v is not null then update rh_employes set user_id = auth.uid() where id = v; end if;
  end if;
  return v;
end $$;
revoke execute on function public.rh_ma_fiche_id() from anon;

-- Solde de congé annuel de l'année civile en cours
create or replace function public.rh_solde(e bigint) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'droit', coalesce(x.jours_conges_an, 0) + coalesce(x.report_conges, 0),
    'pris', coalesce((select sum(jours) from rh_conges where employe_id = e and type = 'Congé annuel' and statut = 'Approuvé' and extract(year from debut) = extract(year from current_date)), 0),
    'en_attente', coalesce((select sum(jours) from rh_conges where employe_id = e and type = 'Congé annuel' and statut = 'En attente'), 0))
  from rh_employes x where x.id = e and (public.is_rh() or x.user_id = auth.uid())
$$;
revoke execute on function public.rh_solde(bigint) from anon;

-- Espace personnel : ma fiche (champs non sensibles), mon solde, mes demandes
create or replace function public.mon_espace_rh() returns jsonb language plpgsql security definer set search_path = public as $$
declare v bigint := public.rh_ma_fiche_id();
begin
  if v is null then return jsonb_build_object('fiche', null); end if;
  return jsonb_build_object(
    'fiche', (select jsonb_build_object('nom', nom, 'prenoms', prenoms, 'matricule', matricule, 'poste', poste, 'direction', direction, 'superieur', superieur,
                'type_contrat', type_contrat, 'date_entree', date_entree, 'fin_contrat', fin_contrat, 'telephone', telephone, 'email', email)
              from rh_employes where id = v),
    'solde', public.rh_solde(v),
    'conges', coalesce((select jsonb_agg(to_jsonb(c) - 'employe_id' order by c.debut desc) from rh_conges c where c.employe_id = v), '[]'::jsonb));
end $$;
revoke execute on function public.mon_espace_rh() from anon;

create or replace function public.demander_conge(p_type text, p_debut date, p_fin date, p_jours numeric, p_motif text) returns bigint
language plpgsql security definer set search_path = public as $$
declare v bigint := public.rh_ma_fiche_id(); n bigint;
begin
  if v is null then raise exception 'pas_de_fiche' using errcode = '42501'; end if;
  insert into rh_conges (employe_id, type, debut, fin, jours, motif, demande_par)
  values (v, p_type, p_debut, p_fin, p_jours, nullif(trim(p_motif), ''), auth.jwt() ->> 'email') returning id into n;
  return n;
end $$;
revoke execute on function public.demander_conge(text, date, date, numeric, text) from anon;

create or replace function public.annuler_conge(p_id bigint) returns void language plpgsql security definer set search_path = public as $$
begin
  update rh_conges set statut = 'Annulé', decide_le = now(), decide_par = auth.jwt() ->> 'email'
  where id = p_id and statut = 'En attente' and employe_id = public.rh_ma_fiche_id();
  if not found then raise exception 'impossible' using errcode = '42501'; end if;
end $$;
revoke execute on function public.annuler_conge(bigint) from anon;

-- Droits du portail : ajoute « rh » et « fiche_rh » (la personne a une fiche liée)
create or replace function public.mes_espaces() returns jsonb language sql volatile security definer set search_path = public as $$
  select jsonb_build_object(
    'email', auth.jwt() ->> 'email',
    'nom', coalesce((select nom from admins where user_id = auth.uid()), (select nom from acces_espaces where user_id = auth.uid() and nom is not null limit 1)),
    'admin', is_admin(),
    'chef', exists (select 1 from admins where user_id = auth.uid() and role = 'administrateur'),
    'gestion', peut_gerer_acces(),
    'secretariat', is_secretariat(),
    'commercial', is_commercial(),
    'rh', is_rh(),
    'fiche_rh', public.rh_ma_fiche_id() is not null,
    'direction', ma_direction(),
    'partage', coalesce((select partage from rattachements where user_id = auth.uid()), false),
    'tableau', est_direction()
  )
$$;

-- Auteurs et décisions posés côté serveur (migration « rh_auteurs »)
alter table public.rh_documents alter column ajoute_par set default (auth.jwt() ->> 'email');
alter table public.rh_evenements alter column auteur set default (auth.jwt() ->> 'email');
alter table public.rh_employes alter column cree_par set default (auth.jwt() ->> 'email');
alter table public.rh_conges alter column demande_par set default (auth.jwt() ->> 'email');
create or replace function public.rh_decision() returns trigger language plpgsql set search_path = public as $$
begin
  if new.statut is distinct from old.statut and new.statut in ('Approuvé', 'Refusé') then
    new.decide_par = coalesce(auth.jwt() ->> 'email', new.decide_par); new.decide_le = now();
  end if;
  return new;
end $$;
drop trigger if exists rh_conges_decision on public.rh_conges;
create trigger rh_conges_decision before update on public.rh_conges for each row execute function public.rh_decision();
create or replace function public.rh_decision_insert() returns trigger language plpgsql set search_path = public as $$
begin
  if new.statut = 'Approuvé' then new.decide_par = coalesce(auth.jwt() ->> 'email', new.decide_par); new.decide_le = coalesce(new.decide_le, now()); end if;
  return new;
end $$;
drop trigger if exists rh_conges_decision_ins on public.rh_conges;
create trigger rh_conges_decision_ins before insert on public.rh_conges for each row execute function public.rh_decision_insert();
