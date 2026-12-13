-- Formations organisées en trois axes (réunion avec le DG) :
--   Axe 1 « mini-COPAF »  = famille T (T1–T5 + formations du programme AGPAOC 2027 portées par CRF Perfection)
--   Axe 2 « formations phares » = famille C
--   Axe 3 « formations personnalisées » = famille B
--   Les webinaires W1, W2 sont retirés du site (visible = false).
-- Suivi (réalisée ou non, participants, montant encaissé) dans une table séparée et privée :
-- la table formations est lisible par le site public, elle ne contient aucun chiffre d'affaires.

-- 1. Champs du site (publics)
alter table public.formations
  add column if not exists visible boolean not null default true,
  add column if not exists ajoutee boolean not null default false,
  add column if not exists slug text,
  add column if not exists duree text, add column if not exists duree_en text,
  add column if not exists cadre text, add column if not exists cadre_en text,
  add column if not exists cible text, add column if not exists cible_en text,
  add column if not exists objectif text, add column if not exists objectif_en text,
  add column if not exists public_cible text, add column if not exists public_cible_en text,
  add column if not exists format text, add column if not exists format_en text,
  add column if not exists prerequis text, add column if not exists prerequis_en text,
  add column if not exists contenu text[], add column if not exists contenu_en text[];
create unique index if not exists formations_slug_unique on public.formations (slug) where slug is not null;

-- 2. Droits : administrateurs et Direction Générale
create or replace function public.peut_gerer_formations() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or coalesce(public.ma_direction() = 'dg', false)
$$;
revoke execute on function public.peut_gerer_formations() from public, anon;
grant execute on function public.peut_gerer_formations() to authenticated, service_role;

drop policy if exists formations_admin on public.formations;
create policy formations_modifier on public.formations for update to authenticated
  using (public.peut_gerer_formations()) with check (public.peut_gerer_formations());
create policy formations_ajouter on public.formations for insert to authenticated
  with check (public.peut_gerer_formations() and ajoutee and famille in ('T', 'C', 'B'));

-- 3. Suivi privé des sessions
create table if not exists public.formations_suivi (
  code text primary key references public.formations(code) on update cascade on delete cascade,
  statut text not null default 'prevue' check (statut in ('prevue', 'realisee', 'non_realisee')),
  participants integer check (participants is null or participants >= 0),
  montant_encaisse numeric(14, 2) check (montant_encaisse is null or montant_encaisse >= 0),
  devise text not null default 'EUR' check (devise in ('EUR', 'XOF', 'USD')),
  notes text,
  modifie_par text,
  updated_at timestamptz not null default now()
);
alter table public.formations_suivi enable row level security;
create policy formations_suivi_tout on public.formations_suivi for all to authenticated
  using (public.peut_gerer_formations()) with check (public.peut_gerer_formations());

-- 4. Chiffre d'affaires estimé : proformas acceptées, lignes « CODE · intitulé », remise comprise
create or replace function public.formations_chiffres()
returns table (code text, devise text, montant numeric, proformas bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.peut_gerer_formations() then raise exception 'non_autorise' using errcode = '42501'; end if;
  return query
    select split_part(l->>'designation', ' · ', 1) as code, p.devise,
           round(sum(coalesce((l->>'quantite')::numeric, 0) * coalesce((l->>'prix')::numeric, 0) * (1 - coalesce(p.remise_pct, 0) / 100)), 2),
           count(distinct p.id)
    from public.proformas p, jsonb_array_elements(p.lignes) l
    where p.statut = 'acceptee'
      and split_part(l->>'designation', ' · ', 1) in (select f.code from public.formations f)
    group by 1, 2;
end $$;
revoke execute on function public.formations_chiffres() from public, anon;
grant execute on function public.formations_chiffres() to authenticated, service_role;

-- 5. Données décidées en réunion
update public.formations set visible = false where famille = 'W';

-- Axe 1 : nouvelles dates (lieux inchangés)
update public.formations set periode = '12–14 avril 2027', periode_en = '12–14 April 2027', duree = '3 jours', duree_en = '3 days',
  sessions = '[{"debut":"2027-04-12","fin":"2027-04-14","ville":"Dubaï","pays":"Émirats arabes unis"}]' where code = 'T1';
update public.formations set periode = '17–20 mai 2027', periode_en = '17–20 May 2027', duree = '4 jours', duree_en = '4 days',
  sessions = '[{"debut":"2027-05-17","fin":"2027-05-20","ville":"Dakar","pays":"Sénégal"}]' where code = 'T3';
update public.formations set periode = '20–23 septembre 2027', periode_en = '20–23 September 2027', duree = '4 jours', duree_en = '4 days',
  sessions = '[{"debut":"2027-09-20","fin":"2027-09-23","ville":"Casablanca","pays":"Maroc"}]' where code = 'T4';
update public.formations set periode = '20–23 septembre 2027', periode_en = '20–23 September 2027', duree = '4 jours', duree_en = '4 days',
  sessions = '[{"debut":"2027-09-20","fin":"2027-09-23","ville":"Tanger","pays":"Maroc"}]' where code = 'T5';

-- T2 = ligne 3 du programme AGPAOC 2027
update public.formations set periode = '27–29 juillet 2027', periode_en = '27–29 July 2027', duree = '3 jours', duree_en = '3 days',
  sessions = '[{"debut":"2027-07-27","fin":"2027-07-29","ville":"Casablanca","pays":"Maroc"}]',
  cout = '3 500 € par participant (transport local inclus)', cout_en = '€3,500 per participant (local transport included)',
  tarifs = '[{"libelle":"par participant","montant":3500}]',
  cadre = 'Programme de formation AGPAOC 2027 · Pilier 3 : cybersécurité', cadre_en = 'AGPAOC 2027 training programme · Pillar 3: cybersecurity'
  where code = 'T2';

-- T6 = ligne 4 du programme AGPAOC 2027 (textes du tableau uniquement)
insert into public.formations (code, famille, intitule, intitule_en, ajoutee, slug, lieu, lieu_en, periode, periode_en, duree, duree_en,
  cout, cout_en, tarifs, tarif_eur, sur_devis, sessions, etat, cadre, cadre_en, cible, cible_en, public_cible, public_cible_en)
values ('T6', 'T', 'Dossier d''investissement et retour sur investissement d''un projet technologique',
  'Investment case and return on investment of a technology project', true, 't6-dossier-investissement-roi-projet-technologique',
  'Lomé (Togo)', 'Lomé (Togo)', '20–22 octobre 2027', '20–22 October 2027', '3 jours', '3 days',
  '2 400 € par participant (transport local inclus)', '€2,400 per participant (local transport included)',
  '[{"libelle":"par participant","montant":2400}]', 2400, false,
  '[{"debut":"2027-10-20","fin":"2027-10-22","ville":"Lomé","pays":"Togo"}]', 'ouverte',
  'Programme de formation AGPAOC 2027 · Pilier 4 : projets finançables', 'AGPAOC 2027 training programme · Pillar 4: bankable projects',
  'Directeurs financiers, de la planification et des projets', 'Finance, planning and project directors',
  'Directeurs financiers, de la planification et des projets', 'Finance, planning and project directors')
on conflict (code) do nothing;

insert into public.formations_suivi (code) select code from public.formations on conflict do nothing;
