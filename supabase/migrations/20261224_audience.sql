-- Mesure d'audience du site public, hébergée chez nous (aucun outil tiers, aucun cookie).
-- - Le pays est déduit de l'adresse IP au moment de la visite (base « IP to Country Lite » de DB-IP, CC BY 4.0),
--   puis l'adresse IP est oubliée : elle n'est jamais enregistrée.
-- - Visiteurs uniques : empreinte du jour = sha256(sel du jour + IP + navigateur). Le sel est effacé après 2 jours,
--   l'empreinte ne peut alors plus être recalculée ni reliée à une personne.
-- - Conservation : 13 mois, puis effacement automatique.
-- - Lecture réservée aux administrateurs et à la Direction Générale (est_direction()).

create extension if not exists pgcrypto with schema extensions;

-- Plages d'adresses → pays (données publiques, mais lues seulement par le serveur)
create table if not exists public.ip_pays (
  debut inet primary key,
  fin   inet not null,
  pays  text not null check (pays ~ '^[A-Z]{2}$')
);
alter table public.ip_pays enable row level security;
revoke all on public.ip_pays from anon, authenticated;

create table if not exists public.audience_sel (
  jour date primary key,
  sel  text not null
);
alter table public.audience_sel enable row level security;
revoke all on public.audience_sel from anon, authenticated;

create table if not exists public.audience_visites (
  id         bigint generated always as identity primary key,
  cree_le    timestamptz not null default now(),
  chemin     text not null,
  langue     text check (langue in ('fr', 'en')),
  pays       text,
  source     text,
  appareil   text check (appareil in ('mobile', 'tablette', 'ordinateur')),
  navigateur text,
  systeme    text,
  visiteur   text not null
);
create index if not exists audience_visites_date on public.audience_visites (cree_le);
create index if not exists audience_visites_visiteur on public.audience_visites (visiteur, cree_le);
alter table public.audience_visites enable row level security;
revoke all on public.audience_visites from anon, authenticated;
drop policy if exists audience_lecture on public.audience_visites;
create policy audience_lecture on public.audience_visites for select to authenticated using (public.est_direction());
grant select on public.audience_visites to authenticated;

-- Pays d'une adresse (serveur seulement)
create or replace function public.pays_de_ip(p_ip inet) returns text
language sql stable security definer set search_path = public as $$
  select pays from (select pays, fin from public.ip_pays where debut <= p_ip order by debut desc limit 1) t where t.fin >= p_ip
$$;
revoke execute on function public.pays_de_ip(inet) from public, anon, authenticated;

-- Enregistre une page vue. Appelée uniquement par la fonction serveur « audience » (clé service).
create or replace function public.audience_enregistrer(
  p_ip inet, p_ua text, p_chemin text, p_langue text, p_source text, p_appareil text, p_navigateur text, p_systeme text
) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  j date := (now() at time zone 'Africa/Porto-Novo')::date;
  s text;
  v text;
begin
  if p_chemin is null or p_chemin !~ '^/' or length(p_chemin) > 200 then return; end if;

  select sel into s from public.audience_sel where jour = j;
  if s is null then
    insert into public.audience_sel (jour, sel) values (j, encode(gen_random_bytes(32), 'hex')) on conflict (jour) do nothing;
    select sel into s from public.audience_sel where jour = j;
    -- ménage quotidien : anciens sels (empreintes devenues impossibles à recalculer) et visites de plus de 13 mois
    delete from public.audience_sel where jour < j - 1;
    delete from public.audience_visites where cree_le < now() - interval '13 months';
  end if;

  v := encode(digest(s || '|' || coalesce(host(p_ip), '') || '|' || left(coalesce(p_ua, ''), 300), 'sha256'), 'hex');

  -- limite anti-abus : 120 pages par visiteur et par heure
  if (select count(*) from public.audience_visites where visiteur = v and cree_le > now() - interval '1 hour') >= 120 then return; end if;

  insert into public.audience_visites (chemin, langue, pays, source, appareil, navigateur, systeme, visiteur)
  values (p_chemin,
          case when p_langue in ('fr', 'en') then p_langue end,
          case when p_ip is not null then public.pays_de_ip(p_ip) end,
          left(nullif(p_source, ''), 80),
          case when p_appareil in ('mobile', 'tablette', 'ordinateur') then p_appareil end,
          left(nullif(p_navigateur, ''), 40),
          left(nullif(p_systeme, ''), 40),
          v);
end
$$;
revoke execute on function public.audience_enregistrer(inet, text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.audience_enregistrer(inet, text, text, text, text, text, text, text) to service_role;

-- Statistiques pour le portail (administrateurs et Direction Générale)
create or replace function public.audience_stats(p_jours int default 30) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  n int := least(greatest(coalesce(p_jours, 30), 1), 400);
  debut timestamptz := date_trunc('day', now() at time zone 'Africa/Porto-Novo') at time zone 'Africa/Porto-Novo' - make_interval(days => n - 1);
  r jsonb;
begin
  if not public.est_direction() then raise exception 'reserve_direction' using errcode = '42501'; end if;
  with v as (
    select *, (cree_le at time zone 'Africa/Porto-Novo')::date as jour from public.audience_visites where cree_le >= debut
  ), uv as (select distinct jour, visiteur, pays from v)
  select jsonb_build_object(
    'jours', n,
    'pages_vues', (select count(*) from v),
    'visiteurs', (select count(*) from (select distinct jour, visiteur from v) x),
    'pays_nb', (select count(distinct pays) from v where pays is not null),
    'par_jour', coalesce((select jsonb_agg(jsonb_build_object('jour', d::date, 'pages', coalesce(p.pages, 0), 'visiteurs', coalesce(p.visiteurs, 0)) order by d)
                 from generate_series((debut at time zone 'Africa/Porto-Novo')::date, (now() at time zone 'Africa/Porto-Novo')::date, interval '1 day') d
                 left join (select jour, count(*) pages, count(distinct visiteur) visiteurs from v group by jour) p on p.jour = d::date), '[]'),
    'pays', coalesce((select jsonb_agg(jsonb_build_object('cle', pays, 'visiteurs', nb, 'pages', pages) order by nb desc, pages desc)
                 from (select coalesce(u.pays, '??') pays, count(*) nb,
                              (select count(*) from v where coalesce(v.pays, '??') = coalesce(u.pays, '??')) pages
                       from uv u group by coalesce(u.pays, '??')) t), '[]'),
    'pages', coalesce((select jsonb_agg(jsonb_build_object('cle', chemin, 'pages', nb, 'visiteurs', vis) order by nb desc)
                 from (select chemin, count(*) nb, count(distinct (jour, visiteur)) vis from v group by chemin order by nb desc limit 30) t), '[]'),
    'sources', coalesce((select jsonb_agg(jsonb_build_object('cle', src, 'visiteurs', nb) order by nb desc)
                 from (select coalesce(source, 'Accès direct') src, count(distinct (jour, visiteur)) nb from v group by 1 order by 2 desc limit 20) t), '[]'),
    'appareils', coalesce((select jsonb_agg(jsonb_build_object('cle', a, 'visiteurs', nb) order by nb desc)
                 from (select coalesce(appareil, 'inconnu') a, count(distinct (jour, visiteur)) nb from v group by 1) t), '[]'),
    'navigateurs', coalesce((select jsonb_agg(jsonb_build_object('cle', a, 'visiteurs', nb) order by nb desc)
                 from (select coalesce(navigateur, 'Autre') a, count(distinct (jour, visiteur)) nb from v group by 1 order by 2 desc limit 8) t), '[]'),
    'systemes', coalesce((select jsonb_agg(jsonb_build_object('cle', a, 'visiteurs', nb) order by nb desc)
                 from (select coalesce(systeme, 'Autre') a, count(distinct (jour, visiteur)) nb from v group by 1 order by 2 desc limit 8) t), '[]'),
    'langues', coalesce((select jsonb_agg(jsonb_build_object('cle', a, 'pages', nb) order by nb desc)
                 from (select coalesce(langue, '?') a, count(*) nb from v group by 1) t), '[]'),
    'dernieres', coalesce((select jsonb_agg(x order by x->>'date' desc) from (
                 select jsonb_build_object('date', cree_le, 'chemin', chemin, 'pays', pays, 'source', source, 'appareil', appareil) x
                 from public.audience_visites order by cree_le desc limit 25) t), '[]')
  ) into r;
  return r;
end
$$;
revoke execute on function public.audience_stats(int) from public, anon;
grant execute on function public.audience_stats(int) to authenticated;
