-- Carnet : rattacher chaque port (ou organisation) à son ou ses associations (AGPAOC, PMAESA, UAPNA, ANP…).
-- Une ligne par couple organisation / association ; un port peut appartenir à plusieurs associations.
create table if not exists public.crm_adhesions (
  organisation_id text not null references public.crm_organisations(id) on delete cascade,
  association_id text not null references public.crm_organisations(id) on delete cascade,
  qualite text check (qualite in ('Membre titulaire', 'Membre associé', 'Membre observateur', 'Port géré')),
  source text,
  created_at timestamptz not null default now(),
  primary key (organisation_id, association_id),
  check (organisation_id <> association_id)
);
create index if not exists crm_adhesions_association on public.crm_adhesions (association_id);

alter table public.crm_adhesions enable row level security;
drop policy if exists crm_adhesions_tout on public.crm_adhesions;
create policy crm_adhesions_tout on public.crm_adhesions for all to authenticated using (public.is_carnet()) with check (public.is_carnet());
revoke all on public.crm_adhesions from anon;
