-- Service « Personnel » : personnes sans direction particulière (Agenda + outils communs).
-- La Direction Générale peut gérer les comptes personnels (pas les administrateurs ni les mots de passe des directions).
alter table public.rattachements drop constraint rattachements_direction_check;
alter table public.rattachements add constraint rattachements_direction_check
  check (direction in ('commercial','secretariat','dg','comptabilite','rh','dn','prestataire','personnel'));

create or replace function public.peut_gerer_acces() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid() and role = 'administrateur') or coalesce(public.ma_direction() = 'dg', false)
$$;
revoke execute on function public.peut_gerer_acces() from anon;
-- mes_espaces() renvoie en plus la clé 'gestion' = peut_gerer_acces() (appliqué en base le 2026-12-09).
