-- Portail CRF Perfection : rattachement de chaque compte à une direction (service).
-- Deux sortes de comptes :
--   - compte de DIRECTION (partage = true) : un par direction, mot de passe commun défini par la DN
--     depuis Gestion des accès (jamais dans le code) ;
--   - compte PERSONNEL (partage = false) : e-mail et mot de passe de la personne, rangé dans une direction.
-- Logiciels par direction :
--   commercial   → Service commercial (+ Agenda)
--   secretariat  → Secrétariat / courrier (+ Agenda)
--   dg           → Secrétariat + Service commercial (+ Agenda, Personnel et Finances à venir)
--   comptabilite → Finances (à venir) (+ Agenda)
--   rh           → Personnel (à venir) (+ Agenda)
--   dn           → tout : le compte de la DN est administrateur (table admins)
--   prestataire  → Agenda seulement
create table public.rattachements (
  user_id uuid primary key references auth.users(id) on delete cascade,
  direction text not null check (direction in ('commercial', 'secretariat', 'dg', 'comptabilite', 'rh', 'dn', 'prestataire')),
  partage boolean not null default false,
  modifie_par text default (auth.jwt() ->> 'email'),
  modifie_le timestamptz not null default now()
);
create unique index rattachements_un_compte_par_direction on public.rattachements (direction) where partage;
alter table public.rattachements enable row level security;
create policy rattachements_lecture on public.rattachements for select using (user_id = auth.uid() or public.is_admin());
grant select on public.rattachements to authenticated;

create or replace function public.ma_direction() returns text language sql stable security definer set search_path = public as $$
  select direction from public.rattachements where user_id = auth.uid()
$$;

-- Accès à un espace : accordé personnellement, ou apporté par la direction.
create or replace function public.a_acces(e text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.acces_espaces where user_id = auth.uid() and espace = e)
      or (e = 'secretariat' and public.ma_direction() in ('secretariat', 'dg'))
      or (e = 'commercial' and public.ma_direction() in ('commercial', 'dg'))
$$;

create or replace function public.mes_espaces() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'email', auth.jwt() ->> 'email',
    'nom', coalesce((select nom from admins where user_id = auth.uid()), (select nom from acces_espaces where user_id = auth.uid() and nom is not null limit 1)),
    'admin', is_admin(),
    'chef', exists (select 1 from admins where user_id = auth.uid() and role = 'administrateur'),
    'secretariat', is_secretariat(),
    'commercial', is_commercial(),
    'direction', ma_direction(),
    'partage', coalesce((select partage from rattachements where user_id = auth.uid()), false)
  )
$$;
revoke execute on function public.mes_espaces() from anon;
grant execute on function public.mes_espaces() to authenticated;
revoke execute on function public.ma_direction() from anon;

-- Le compte partagé existant du secrétariat devient le compte de la direction « Secrétariat » (mot de passe inchangé).
insert into public.rattachements (user_id, direction, partage, modifie_par)
select id, 'secretariat', true, 'migration' from auth.users where email = 'secretariat@crfperfection.pro'
on conflict (user_id) do nothing;
