-- Carnet d'adresses (base de contacts CRF Perfection, import du 03/12/2026) : organisations, contacts,
-- adresses à ne plus contacter, fiches à vérifier. Accès : service commercial (et secrétariat), Direction Générale, administrateurs.

create or replace function public.is_carnet() returns boolean language sql stable security definer set search_path = public as $$
  select public.is_commercial() or public.est_direction()
$$;
revoke execute on function public.is_carnet() from anon;

create table if not exists public.crm_organisations (
  id text primary key,
  nom text not null,
  type text,
  pays text,
  bloc_linguistique text,
  email text,
  autres_emails text,
  telephone text,
  site_web text,
  statut_email text,
  verification text,
  copaf text,
  prospect text,
  source text,
  notes text,
  com_organisation_id bigint references public.com_organisations(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.crm_contacts (
  id text primary key,
  civilite text,
  prenom text,
  nom text,
  fonction text,
  organisation text,
  organisation_id text references public.crm_organisations(id) on delete set null,
  pays text,
  email text,
  email2 text,
  telephone text,
  whatsapp text,
  langue text,
  categorie text,
  copaf text,
  role_copaf text,
  attestation text,
  delegation text,
  statut_email text,
  consentement text,
  prospect text,
  source text,
  date_maj date,
  notes text,
  suivi_id bigint references public.com_suivis(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists crm_contacts_org on public.crm_contacts(organisation_id);
create index if not exists crm_contacts_email on public.crm_contacts(lower(email));

create table if not exists public.crm_exclusions (
  email text primary key,
  contact_id text,
  nom text,
  organisation text,
  motif text not null,
  detail text,
  nb_avis int,
  dernier_avis date,
  present_dans text,
  source text,
  ajoute_par text default (auth.jwt() ->> 'email'),
  created_at timestamptz not null default now()
);

create table if not exists public.crm_a_verifier (
  id int primary key,
  type text not null,
  contact_id text,
  nom text,
  organisation text,
  valeur text,
  proposition text,
  detail text,
  sources text,
  decision text check (decision in ('À corriger', 'Conserver tel quel', 'Fusionner', 'Écarter')),
  traite_par text,
  traite_le timestamptz
);

create or replace function public.crm_maj() returns trigger language plpgsql set search_path = public as $$ begin new.updated_at = now(); return new; end $$;
drop trigger if exists crm_contacts_maj on public.crm_contacts;
create trigger crm_contacts_maj before update on public.crm_contacts for each row execute function public.crm_maj();
drop trigger if exists crm_organisations_maj on public.crm_organisations;
create trigger crm_organisations_maj before update on public.crm_organisations for each row execute function public.crm_maj();

create or replace function public.crm_decision() returns trigger language plpgsql set search_path = public as $$
begin
  if new.decision is distinct from old.decision then new.traite_par = auth.jwt() ->> 'email'; new.traite_le = case when new.decision is null then null else now() end; end if;
  return new;
end $$;
drop trigger if exists crm_a_verifier_decision on public.crm_a_verifier;
create trigger crm_a_verifier_decision before update on public.crm_a_verifier for each row execute function public.crm_decision();

alter table public.crm_organisations enable row level security;
alter table public.crm_contacts enable row level security;
alter table public.crm_exclusions enable row level security;
alter table public.crm_a_verifier enable row level security;
drop policy if exists crm_org_tout on public.crm_organisations;
drop policy if exists crm_contacts_tout on public.crm_contacts;
drop policy if exists crm_exclusions_tout on public.crm_exclusions;
drop policy if exists crm_verifier_tout on public.crm_a_verifier;
create policy crm_org_tout on public.crm_organisations for all to authenticated using (public.is_carnet()) with check (public.is_carnet());
create policy crm_contacts_tout on public.crm_contacts for all to authenticated using (public.is_carnet()) with check (public.is_carnet());
create policy crm_exclusions_tout on public.crm_exclusions for all to authenticated using (public.is_carnet()) with check (public.is_carnet());
create policy crm_verifier_tout on public.crm_a_verifier for all to authenticated using (public.is_carnet()) with check (public.is_carnet());
revoke all on public.crm_organisations, public.crm_contacts, public.crm_exclusions, public.crm_a_verifier from anon;

-- Newsletter : une adresse « à ne plus contacter » n'est jamais active
alter table public.abonnes drop constraint if exists abonnes_statut_check;
alter table public.abonnes add constraint abonnes_statut_check check (statut in ('actif', 'desinscrit', 'bloque'));
create or replace function public.abonnes_exclusion() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.statut = 'actif' and exists (select 1 from crm_exclusions where lower(email) = lower(new.email)) then new.statut = 'bloque'; end if;
  return new;
end $$;
drop trigger if exists abonnes_exclusion on public.abonnes;
create trigger abonnes_exclusion before insert or update on public.abonnes for each row execute function public.abonnes_exclusion();
create or replace function public.crm_exclusion_appliquer() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update abonnes set statut = 'bloque' where lower(email) = lower(new.email) and statut = 'actif';
  update crm_contacts set statut_email = 'Rebond dur' where lower(email) = lower(new.email) and coalesce(statut_email, '') <> 'Rebond dur';
  return new;
end $$;
drop trigger if exists crm_exclusion_appliquer on public.crm_exclusions;
create trigger crm_exclusion_appliquer after insert on public.crm_exclusions for each row execute function public.crm_exclusion_appliquer();

-- Envoyer un contact (ou une organisation) dans le suivi commercial, sans doublon d'organisation
create or replace function public.crm_vers_suivi(p_contact text default null, p_organisation text default null) returns bigint
language plpgsql security definer set search_path = public as $$
declare c crm_contacts; o crm_organisations; oid_ bigint; sid bigint;
begin
  if not public.is_carnet() then raise exception 'non_autorise' using errcode = '42501'; end if;
  if p_contact is not null then
    select * into c from crm_contacts where id = p_contact;
    if c.id is null then raise exception 'introuvable'; end if;
    if c.suivi_id is not null and exists (select 1 from com_suivis where id = c.suivi_id) then return c.suivi_id; end if;
    p_organisation := coalesce(c.organisation_id, p_organisation);
  end if;
  if p_organisation is not null then
    select * into o from crm_organisations where id = p_organisation;
    oid_ := o.com_organisation_id;
    if oid_ is null and o.id is not null then
      select id into oid_ from com_organisations where lower(nom) = lower(o.nom) limit 1;
      if oid_ is null then insert into com_organisations (nom, pays, notes) values (o.nom, o.pays, null) returning id into oid_; end if;
      update crm_organisations set com_organisation_id = oid_ where id = o.id;
    end if;
  elsif c.organisation is not null then
    select id into oid_ from com_organisations where lower(nom) = lower(c.organisation) limit 1;
  end if;
  if c.id is null then
    select id into sid from com_suivis where organisation_id = oid_ order by id limit 1;
    if sid is not null then return sid; end if;
  end if;
  insert into com_suivis (organisation_id, contact_nom, contact_fonction, telephone, whatsapp, email, statut, priorite, observations, created_by)
  values (oid_, nullif(concat_ws(' ', c.civilite, c.prenom, c.nom), ''), c.fonction, coalesce(c.telephone, o.telephone), c.whatsapp,
          case when coalesce(c.statut_email, o.statut_email, '') like 'Rebond dur%' then null else coalesce(c.email, o.email) end,
          'Prospect', 'Moyenne', 'Ajouté depuis le carnet d’adresses', auth.jwt() ->> 'email')
  returning id into sid;
  if c.id is not null then update crm_contacts set suivi_id = sid where id = c.id; end if;
  return sid;
end $$;
revoke execute on function public.crm_vers_suivi(text, text) from anon;
