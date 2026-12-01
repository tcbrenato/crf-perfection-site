-- Panneau d'administration, étape 3 : formations modifiables, newsletter, sondages.

-- 1. Formations : champs modifiables depuis le panneau (repris par le site à chaque publication)
alter table formations
  add column if not exists cout text, add column if not exists cout_en text,
  add column if not exists sessions jsonb, add column if not exists tarifs jsonb,
  add column if not exists etat text not null default 'ouverte' check (etat in ('ouverte','complet','reportee','annulee')),
  add column if not exists annonce text, add column if not exists annonce_en text,
  add column if not exists updated_at timestamptz not null default now();
drop policy if exists formations_admin on formations;
create policy formations_admin on formations for update using (is_admin()) with check (is_admin());

create or replace function _journal_formations() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into journal(acteur, action, cible, details) values (_acteur(), 'formation_modifiee', new.code,
    jsonb_build_object('etat', new.etat, 'periode', new.periode, 'lieu', new.lieu));
  return new;
end $$;
drop trigger if exists journal_formations on formations;
create trigger journal_formations after update on formations for each row
  when (old.updated_at is distinct from new.updated_at) execute function _journal_formations();

-- 2. Newsletter
create table if not exists abonnes (
  id bigint generated always as identity primary key,
  email text not null unique check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254),
  nom text, organisation text, langue text not null default 'fr' check (langue in ('fr','en')),
  source text not null default 'site',
  statut text not null default 'actif' check (statut in ('actif','desinscrit')),
  jeton uuid not null default gen_random_uuid() unique,
  consentement_at timestamptz, created_at timestamptz not null default now(), desinscrit_le timestamptz
);
alter table abonnes enable row level security;
drop policy if exists abonnes_admin on abonnes;
create policy abonnes_admin on abonnes for all using (is_admin()) with check (is_admin());

create table if not exists campagnes (
  id bigint generated always as identity primary key,
  sujet text not null default '', contenu text not null default '',
  langue text not null default 'fr' check (langue in ('fr','en')),
  cible text not null default 'tous' check (cible in ('tous','fr','en')),
  statut text not null default 'brouillon' check (statut in ('brouillon','envoyee')),
  nb_destinataires int, nb_echecs int, envoyee_le timestamptz,
  auteur text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table campagnes enable row level security;
drop policy if exists campagnes_admin on campagnes;
create policy campagnes_admin on campagnes for all using (is_admin()) with check (is_admin());

-- Inscription publique (pied de page du site) : pot de miel, limite de débit, réactivation si désinscrit
create or replace function newsletter_inscrire(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_email text := lower(trim(coalesce(p->>'email', '')));
begin
  if coalesce(p->>'site_web', '') <> '' then return jsonb_build_object('ok', true); end if;
  if v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 254 then raise exception 'email_invalide' using errcode = '22023'; end if;
  if coalesce((p->>'consentement')::boolean, false) is not true then raise exception 'consentement_requis' using errcode = '22023'; end if;
  if (select count(*) from abonnes where created_at > now() - interval '1 hour') >= 60 then raise exception 'trop_de_demandes' using errcode = '22023'; end if;
  insert into abonnes(email, nom, organisation, langue, consentement_at)
    values (v_email, nullif(left(trim(coalesce(p->>'nom','')), 120), ''), nullif(left(trim(coalesce(p->>'organisation','')), 160), ''),
            case when p->>'langue' = 'en' then 'en' else 'fr' end, now())
  on conflict (email) do update set statut = 'actif', desinscrit_le = null, consentement_at = now();
  return jsonb_build_object('ok', true);
end $$;

create or replace function newsletter_desinscrire(p_jeton uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update abonnes set statut = 'desinscrit', desinscrit_le = now() where jeton = p_jeton and statut = 'actif';
  get diagnostics n = row_count;
  return jsonb_build_object('ok', true, 'modifie', n > 0);
end $$;
revoke all on function newsletter_inscrire(jsonb) from public; grant execute on function newsletter_inscrire(jsonb) to anon, authenticated;
revoke all on function newsletter_desinscrire(uuid) from public; grant execute on function newsletter_desinscrire(uuid) to anon, authenticated;

-- 3. Sondages
create table if not exists sondages (
  id bigint generated always as identity primary key,
  slug text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
  titre text not null default '', description text,
  questions jsonb not null default '[]'::jsonb,
  statut text not null default 'brouillon' check (statut in ('brouillon','ouvert','ferme')),
  demander_identite boolean not null default true,
  auteur text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table sondages enable row level security;
drop policy if exists sondages_admin on sondages;
create policy sondages_admin on sondages for all using (is_admin()) with check (is_admin());

create table if not exists reponses_sondage (
  id bigint generated always as identity primary key,
  sondage_id bigint not null references sondages(id) on delete cascade,
  created_at timestamptz not null default now(),
  nom text, email text, organisation text,
  reponses jsonb not null
);
alter table reponses_sondage enable row level security;
drop policy if exists reponses_admin on reponses_sondage;
create policy reponses_admin on reponses_sondage for all using (is_admin()) with check (is_admin());

create or replace function get_sondage(p_slug text) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('titre', titre, 'description', description, 'questions', questions, 'demander_identite', demander_identite)
  from sondages where slug = p_slug and statut = 'ouvert';
$$;

create or replace function repondre_sondage(p_slug text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare s sondages; v_email text := nullif(lower(trim(coalesce(p->>'email',''))), '');
begin
  if coalesce(p->>'site_web', '') <> '' then return jsonb_build_object('ok', true); end if;
  select * into s from sondages where slug = p_slug and statut = 'ouvert';
  if not found then raise exception 'sondage_ferme' using errcode = '22023'; end if;
  if jsonb_typeof(p->'reponses') <> 'object' or length((p->'reponses')::text) > 20000 then raise exception 'reponses_invalides' using errcode = '22023'; end if;
  if v_email is not null and exists (select 1 from reponses_sondage where sondage_id = s.id and email = v_email) then raise exception 'deja_repondu' using errcode = '22023'; end if;
  if (select count(*) from reponses_sondage where sondage_id = s.id and created_at > now() - interval '1 hour') >= 300 then raise exception 'trop_de_demandes' using errcode = '22023'; end if;
  insert into reponses_sondage(sondage_id, nom, email, organisation, reponses)
    values (s.id, nullif(left(trim(coalesce(p->>'nom','')), 120), ''), v_email, nullif(left(trim(coalesce(p->>'organisation','')), 160), ''), p->'reponses');
  return jsonb_build_object('ok', true);
end $$;
revoke all on function get_sondage(text) from public; grant execute on function get_sondage(text) to anon, authenticated;
revoke all on function repondre_sondage(text, jsonb) from public; grant execute on function repondre_sondage(text, jsonb) to anon, authenticated;

create or replace function _journal_sondages() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then insert into journal(acteur, action, cible) values (_acteur(), 'sondage_cree', new.titre);
  elsif tg_op = 'UPDATE' and new.statut is distinct from old.statut then
    insert into journal(acteur, action, cible, details) values (_acteur(), 'sondage_statut', new.titre, jsonb_build_object('avant', old.statut, 'apres', new.statut));
  elsif tg_op = 'DELETE' then insert into journal(acteur, action, cible) values (_acteur(), 'sondage_supprime', old.titre); return old;
  end if;
  return new;
end $$;
drop trigger if exists journal_sondages on sondages;
create trigger journal_sondages after insert or update or delete on sondages for each row execute function _journal_sondages();
