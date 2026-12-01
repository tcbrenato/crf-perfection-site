-- Panneau d'administration, étape 2 : participants, proformas, équipe, paramètres.

-- 1. Participants : statut de suivi + date d'ajout
alter table participants
  add column if not exists statut text not null default 'inscrit' check (statut in ('inscrit','confirme','present','absent','annule')),
  add column if not exists created_at timestamptz not null default now();

-- 2. Équipe : nom, e-mail, rôle
alter table admins
  add column if not exists email text,
  add column if not exists nom text,
  add column if not exists role text not null default 'administrateur' check (role in ('administrateur','equipe'));
update admins a set email = u.email from auth.users u where u.id = a.user_id and a.email is null;
drop policy if exists admins_lecture on admins;
create policy admins_lecture on admins for select using (is_admin());

-- 3. Paramètres (textes repris sur les proformas, saisis par l'équipe : rien n'est inventé ici)
create table if not exists parametres (cle text primary key, valeur text not null default '', updated_at timestamptz not null default now());
alter table parametres enable row level security;
drop policy if exists parametres_admin on parametres;
create policy parametres_admin on parametres for all using (is_admin()) with check (is_admin());
insert into parametres(cle, valeur) values
  ('proforma_reglement', ''), ('proforma_mentions', ''), ('proforma_validite', '30'), ('proforma_devise', 'EUR')
on conflict (cle) do nothing;

-- 4. Proformas
create sequence if not exists proforma_seq;
create table if not exists proformas (
  id bigint generated always as identity primary key,
  numero text not null unique default ('PF-27-' || lpad(nextval('proforma_seq')::text, 4, '0')),
  inscription_id bigint references inscriptions(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  auteur text,
  client_organisation text not null,
  client_nom text, client_email text, client_adresse text, client_pays text,
  devise text not null default 'EUR' check (devise in ('EUR','XOF','USD')),
  lignes jsonb not null default '[]'::jsonb,
  remise_pct numeric not null default 0 check (remise_pct >= 0 and remise_pct <= 100),
  total numeric not null default 0,
  validite_jours int not null default 30,
  conditions text, notes text,
  statut text not null default 'brouillon' check (statut in ('brouillon','envoyee','acceptee','refusee','annulee'))
);
alter table proformas enable row level security;
drop policy if exists proformas_admin on proformas;
create policy proformas_admin on proformas for all using (is_admin()) with check (is_admin());

-- 5. Journal
create or replace function _journal_proformas() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into journal(acteur, action, cible, details) values (_acteur(), 'proforma_creee', new.numero, jsonb_build_object('organisation', new.client_organisation, 'total', new.total, 'devise', new.devise));
  elsif tg_op = 'UPDATE' and new.statut is distinct from old.statut then
    insert into journal(acteur, action, cible, details) values (_acteur(), 'proforma_statut', new.numero, jsonb_build_object('avant', old.statut, 'apres', new.statut));
  elsif tg_op = 'DELETE' then
    insert into journal(acteur, action, cible, details) values (_acteur(), 'proforma_supprimee', old.numero, jsonb_build_object('organisation', old.client_organisation));
    return old;
  end if;
  return new;
end $$;
drop trigger if exists journal_proformas on proformas;
create trigger journal_proformas after insert or update or delete on proformas for each row execute function _journal_proformas();

create or replace function _journal_participants() returns trigger language plpgsql security definer set search_path = public as $$
declare num text;
begin
  select numero into num from inscriptions where id = coalesce(new.inscription_id, old.inscription_id);
  if num is null then return coalesce(new, old); end if; -- demande en cours de suppression
  if tg_op = 'INSERT' then
    insert into journal(acteur, action, cible, details) values (_acteur(), 'participant_ajoute', num, jsonb_build_object('nom', new.prenom || ' ' || new.nom));
  elsif tg_op = 'UPDATE' and new.statut is distinct from old.statut then
    insert into journal(acteur, action, cible, details) values (_acteur(), 'participant_statut', num, jsonb_build_object('nom', new.prenom || ' ' || new.nom, 'avant', old.statut, 'apres', new.statut));
  elsif tg_op = 'DELETE' then
    insert into journal(acteur, action, cible, details) values (_acteur(), 'participant_retire', num, jsonb_build_object('nom', old.prenom || ' ' || old.nom));
    return old;
  end if;
  return new;
end $$;
drop trigger if exists journal_participants on participants;
create trigger journal_participants after insert or update or delete on participants for each row execute function _journal_participants();
