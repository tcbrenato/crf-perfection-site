-- Double vérification (TOTP) : les droits ne s'appliquent que si la session a passé le code
-- lorsque le compte a un téléphone enregistré. Paramètre « mfa_obligatoire » = 'oui' :
-- administrateurs et Direction Générale doivent alors TOUJOURS avoir passé le code.
create or replace function public.mfa_ok() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    or (
      not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
      and not (
        coalesce((select valeur from public.parametres where cle = 'mfa_obligatoire'), '') = 'oui'
        and (exists (select 1 from public.admins where user_id = auth.uid())
             or exists (select 1 from public.rattachements where user_id = auth.uid() and direction = 'dg'))
      )
    )
$$;
revoke execute on function public.mfa_ok() from public, anon;
grant execute on function public.mfa_ok() to authenticated, service_role;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select public.mfa_ok() and exists (select 1 from public.admins where user_id = auth.uid())
$$;

create or replace function public.ma_direction() returns text
language sql stable security definer set search_path = public as $$
  select case when public.mfa_ok() then (select direction from public.rattachements where user_id = auth.uid()) end
$$;

create or replace function public.a_acces(e text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.mfa_ok() and (
    exists (select 1 from public.acces_espaces where user_id = auth.uid() and espace = e)
    or (e = 'secretariat' and public.ma_direction() in ('secretariat', 'dg'))
    or (e = 'commercial' and public.ma_direction() in ('commercial', 'dg')))
$$;

create or replace function public.is_secretariat() returns boolean
language sql stable security definer set search_path = public as $$
  select public.mfa_ok() and (public.is_admin() or exists (select 1 from public.secretaires where user_id = auth.uid()) or public.a_acces('secretariat'))
$$;

create or replace function public.is_rh() returns boolean
language sql stable security definer set search_path = public as $$
  select public.mfa_ok() and (public.is_admin() or coalesce(public.ma_direction() in ('rh', 'dg'), false)
      or exists (select 1 from public.acces_espaces where user_id = auth.uid() and espace = 'rh'))
$$;

create or replace function public.peut_gerer_acces() returns boolean
language sql stable security definer set search_path = public as $$
  select public.mfa_ok() and (exists (select 1 from public.admins where user_id = auth.uid() and role = 'administrateur') or coalesce(public.ma_direction() = 'dg', false))
$$;
