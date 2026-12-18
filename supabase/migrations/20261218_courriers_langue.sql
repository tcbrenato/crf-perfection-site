-- Langue des mentions fixes d'un courrier (date, Objet/Subject, P.J./Encl., Copie/Copy).
-- Les règles RLS de la table courriers s'appliquent sans changement.
alter table public.courriers add column if not exists langue text not null default 'fr';
alter table public.courriers drop constraint if exists courriers_langue_check;
alter table public.courriers add constraint courriers_langue_check check (langue in ('fr', 'en'));
