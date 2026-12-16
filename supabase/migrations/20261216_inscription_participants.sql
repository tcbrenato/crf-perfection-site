-- Inscription : participants nominatifs, prise en charge, personne qui suit le dossier, aide hébergement / visa.
alter table public.inscriptions
  add column if not exists prise_en_charge text check (prise_en_charge in ('organisation', 'participant', 'mixte', 'a_definir')),
  add column if not exists suivi_nom text,
  add column if not exists suivi_fonction text,
  add column if not exists suivi_email text,
  add column if not exists suivi_telephone text,
  add column if not exists aide_hebergement boolean not null default false,
  add column if not exists aide_visa boolean not null default false;

-- Même fonction qu'avant (honeypot, validation, limite par adresse et par heure), plus les nouveaux champs.
create or replace function public.submit_demande(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_email text := lower(trim(p->>'email'));
  v_formule text := p->>'formule';
  v_type text; v_id bigint; v_num text; v_codes text[]; v_nb int;
  v_pec text := nullif(p->>'prise_en_charge', '');
  v_suivi_email text := nullif(lower(trim(coalesce(p->>'suivi_email', ''))), '');
  v_parts jsonb := coalesce(p->'participants', '[]'::jsonb);
  v_part jsonb; v_pmail text; v_nparts int := 0;
begin
  if coalesce(p->>'site_web','') <> '' then return jsonb_build_object('ok', true, 'numero', null); end if; -- honeypot
  if v_formule is null or v_formule not in ('inter','sur_mesure','webinaire','copaf','conseil') then raise exception 'formule_invalide'; end if;
  if coalesce(trim(p->>'nom'),'') = '' or coalesce(trim(p->>'organisation'),'') = '' or not public._email_ok(v_email) then raise exception 'champs_invalides'; end if;
  if (p->>'consentement')::boolean is not true then raise exception 'consentement_requis'; end if;
  if (select count(*) from inscriptions where contact_email = v_email and created_at > now() - interval '1 hour') >= 3 then raise exception 'trop_de_demandes'; end if;
  if v_pec is not null and v_pec not in ('organisation','participant','mixte','a_definir') then raise exception 'champs_invalides'; end if;
  if v_suivi_email is not null and not public._email_ok(v_suivi_email) then raise exception 'champs_invalides'; end if;
  if jsonb_typeof(v_parts) <> 'array' or jsonb_array_length(v_parts) > 30 then raise exception 'trop_d_elements'; end if;

  v_codes := coalesce(array(select distinct upper(x) from jsonb_array_elements_text(coalesce(p->'codes','[]'::jsonb)) x
                            where upper(x) in (select code from formations)), '{}');
  if v_formule in ('inter','webinaire') and cardinality(v_codes) = 0 then raise exception 'formation_requise'; end if;
  if cardinality(v_codes) > 22 then raise exception 'trop_d_elements'; end if;

  -- Participants nommés : nom obligatoire, e-mail facultatif mais valide s'il est donné
  for v_part in select * from jsonb_array_elements(v_parts) loop
    if coalesce(trim(v_part->>'nom'),'') = '' then continue; end if;
    v_pmail := nullif(lower(trim(coalesce(v_part->>'email',''))), '');
    if v_pmail is not null and not public._email_ok(v_pmail) then raise exception 'participant_invalide'; end if;
    v_nparts := v_nparts + 1;
  end loop;

  v_nb := nullif(least(500, greatest(0, coalesce((p->>'nb_participants')::int, 0))), 0);
  v_nb := greatest(coalesce(v_nb, 0), v_nparts); v_nb := nullif(v_nb, 0);
  v_type := case v_formule when 'sur_mesure' then 'sur_mesure' when 'copaf' then 'copaf' when 'conseil' then 'autre' else 'catalogue' end;

  v_num := 'INS-27-' || lpad(nextval('dossier_seq')::text, 4, '0');
  insert into inscriptions(numero, type_demande, formule, organisation, pays, contact_nom, contact_fonction, contact_email, contact_telephone,
                           nb_participants_estime, theme, message, langue, consentement_at, conditions_at,
                           prise_en_charge, suivi_nom, suivi_fonction, suivi_email, suivi_telephone, aide_hebergement, aide_visa)
  values (v_num, v_type, v_formule, left(trim(p->>'organisation'),200), left(p->>'pays',100), left(trim(p->>'nom'),200), left(p->>'fonction',200),
          v_email, left(p->>'telephone',50), v_nb, left(p->>'theme',2000), left(p->>'message',5000),
          case when p->>'langue' = 'en' then 'en' else 'fr' end, now(), now(),
          v_pec, nullif(left(trim(coalesce(p->>'suivi_nom','')),200), ''), nullif(left(trim(coalesce(p->>'suivi_fonction','')),200), ''),
          v_suivi_email, nullif(left(trim(coalesce(p->>'suivi_telephone','')),50), ''),
          coalesce((p->>'aide_hebergement')::boolean, false), coalesce((p->>'aide_visa')::boolean, false))
  returning id into v_id;
  insert into inscription_items(inscription_id, code, session, tarif_eur, nb_participants)
  select v_id, c, null, null, coalesce(v_nb, 1) from unnest(v_codes) c;

  insert into participants(inscription_id, nom, prenom, fonction, email, telephone, codes, statut)
  select v_id, left(trim(x->>'nom'),200), coalesce(left(trim(x->>'prenom'),200), ''), nullif(left(trim(coalesce(x->>'fonction','')),200), ''),
         coalesce(nullif(lower(trim(coalesce(x->>'email',''))), ''), ''), nullif(left(trim(coalesce(x->>'telephone','')),50), ''), v_codes, 'inscrit'
  from jsonb_array_elements(v_parts) x where coalesce(trim(x->>'nom'),'') <> '';

  return jsonb_build_object('ok', true, 'numero', v_num, 'codes', to_jsonb(v_codes), 'participants', v_nparts);
end $$;

revoke all on function public.submit_demande(jsonb) from public;
grant execute on function public.submit_demande(jsonb) to anon, authenticated;
