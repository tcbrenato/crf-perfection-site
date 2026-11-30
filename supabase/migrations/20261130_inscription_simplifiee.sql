-- Inscription simplifiée : formule + coordonnées, sans paiement ni facturation.
alter table public.inscriptions
  add column if not exists formule text,
  add column if not exists contact_fonction text,
  add column if not exists nb_participants_estime integer,
  add column if not exists theme text,
  add column if not exists message text;

alter table public.formations
  add column if not exists intitule_en text,
  add column if not exists lieu text, add column if not exists lieu_en text,
  add column if not exists periode text, add column if not exists periode_en text;

create or replace function public.submit_demande(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_email text := lower(trim(p->>'email'));
  v_formule text := p->>'formule';
  v_type text; v_id bigint; v_num text; v_codes text[]; v_nb int;
begin
  if coalesce(p->>'site_web','') <> '' then return jsonb_build_object('ok', true, 'numero', null); end if; -- honeypot
  if v_formule is null or v_formule not in ('inter','sur_mesure','webinaire','copaf','conseil') then raise exception 'formule_invalide'; end if;
  if coalesce(trim(p->>'nom'),'') = '' or coalesce(trim(p->>'organisation'),'') = '' or not public._email_ok(v_email) then raise exception 'champs_invalides'; end if;
  if (p->>'consentement')::boolean is not true then raise exception 'consentement_requis'; end if;
  if (select count(*) from inscriptions where contact_email = v_email and created_at > now() - interval '1 hour') >= 3 then raise exception 'trop_de_demandes'; end if;

  v_codes := coalesce(array(select distinct upper(x) from jsonb_array_elements_text(coalesce(p->'codes','[]'::jsonb)) x
                            where upper(x) in (select code from formations)), '{}');
  if v_formule in ('inter','webinaire') and cardinality(v_codes) = 0 then raise exception 'formation_requise'; end if;
  if cardinality(v_codes) > 22 then raise exception 'trop_d_elements'; end if;
  v_nb := nullif(least(500, greatest(0, coalesce((p->>'nb_participants')::int, 0))), 0);
  v_type := case v_formule when 'sur_mesure' then 'sur_mesure' when 'copaf' then 'copaf' when 'conseil' then 'autre' else 'catalogue' end;

  v_num := 'INS-27-' || lpad(nextval('dossier_seq')::text, 4, '0');
  insert into inscriptions(numero, type_demande, formule, organisation, pays, contact_nom, contact_fonction, contact_email, contact_telephone,
                           nb_participants_estime, theme, message, langue, consentement_at, conditions_at)
  values (v_num, v_type, v_formule, left(trim(p->>'organisation'),200), left(p->>'pays',100), left(trim(p->>'nom'),200), left(p->>'fonction',200),
          v_email, left(p->>'telephone',50), v_nb, left(p->>'theme',2000), left(p->>'message',5000),
          case when p->>'langue' = 'en' then 'en' else 'fr' end, now(), now())
  returning id into v_id;
  insert into inscription_items(inscription_id, code, session, tarif_eur, nb_participants)
  select v_id, c, null, null, coalesce(v_nb, 1) from unnest(v_codes) c;
  return jsonb_build_object('ok', true, 'numero', v_num, 'codes', to_jsonb(v_codes));
end $$;

revoke all on function public.submit_demande(jsonb) from public;
grant execute on function public.submit_demande(jsonb) to anon, authenticated;
update public.formations set intitule_en='Steering a smart port: strategy, governance and AI', lieu='Dubaï (Émirats arabes unis)', lieu_en='Dubai (United Arab Emirates)', periode='12–13 avril 2027', periode_en='12–13 April 2027' where code='T1';
update public.formations set intitule_en='Port cyber-resilience: prevent, manage the crisis, ensure continuity', lieu='Maroc, Casablanca', lieu_en='Casablanca (Morocco)', periode='22–23 juillet 2027', periode_en='22–23 July 2027' where code='T2';
update public.formations set intitule_en='Port marketing and commercial attractiveness in the age of AI', lieu='Dakar (Sénégal)', lieu_en='Dakar (Senegal)', periode='4–6 mai 2027', periode_en='4–6 May 2027' where code='T3';
update public.formations set intitule_en='Port talent and jobs in the face of AI and automation', lieu='Maroc, Casablanca', lieu_en='Casablanca (Morocco)', periode='20–21 septembre 2027', periode_en='20–21 September 2027' where code='T4';
update public.formations set intitule_en='Running a digitalised port: data, AI and performance', lieu='Maroc, Tanger', lieu_en='Tangier (Morocco)', periode='13–15 septembre 2027', periode_en='13–15 September 2027' where code='T5';
update public.formations set intitule_en='Shipping routes, geopolitical risks and hub strategy', lieu='En ligne (webinaire)', lieu_en='Online (webinar)', periode='25 mars 2027', periode_en='25 March 2027' where code='W1';
update public.formations set intitule_en='Decarbonisation and IMO compliance: getting ready', lieu='En ligne (webinaire)', lieu_en='Online (webinar)', periode='Juin 2027', periode_en='June 2027' where code='W2';
update public.formations set intitule_en='Digital maturity assessment of a port: method, scoring and roadmap', lieu='Dar es Salaam (Tanzanie)', lieu_en='Dar es Salaam (Tanzania)', periode='18–19 octobre 2027', periode_en='18–19 October 2027' where code='C1';
update public.formations set intitule_en='Business case and ROI of a port technology project', lieu='Dar es Salaam (Tanzanie)', lieu_en='Dar es Salaam (Tanzania)', periode='20–21 octobre 2027', periode_en='20–21 October 2027' where code='C2';
update public.formations set intitule_en='Port data governance: sovereignty, quality and sharing', lieu='Dar es Salaam (Tanzanie)', lieu_en='Dar es Salaam (Tanzania)', periode='18–19 octobre 2027', periode_en='18–19 October 2027' where code='C3';
update public.formations set intitule_en='AI applied to port calls: forecasting ETAs and planning marine services', lieu='Kenya, Mombasa', lieu_en='Mombasa (Kenya)', periode='27–29 septembre 2027', periode_en='27–29 September 2027' where code='C4';
update public.formations set intitule_en='AI-enhanced port security: anomaly detection and video analytics', lieu='Kenya, Mombasa', lieu_en='Mombasa (Kenya)', periode='30 septembre – 1er octobre 2027', periode_en='30 September – 1 October 2027' where code='C5';
update public.formations set intitule_en='Cybersecurity of port industrial systems: cranes, gantries, TOS', lieu='Kenya, Mombasa', lieu_en='Mombasa (Kenya)', periode='27–29 septembre 2027', periode_en='27–29 September 2027' where code='C6';
update public.formations set intitule_en='Community cyber-exercise: simulating a crisis with the whole port community', lieu='Zanzibar (Tanzanie)', lieu_en='Zanzibar (Tanzania)', periode='6–7 décembre 2027', periode_en='6–7 December 2027' where code='C7';
update public.formations set intitule_en='Port community system and single window: design, govern, interconnect', lieu='Dar es Salaam (Tanzanie)', lieu_en='Dar es Salaam (Tanzania)', periode='20–22 octobre 2027', periode_en='20–22 October 2027' where code='C8';
update public.formations set intitule_en='Inter-port cooperation and joint projects in Africa', lieu='Dubaï (Émirats arabes unis)', lieu_en='Dubai (United Arab Emirates)', periode='8–9 novembre 2027', periode_en='8–9 November 2027' where code='C9';
update public.formations set intitule_en='Preparing the commissioning of a deep-water port', lieu='Sur site, dans le port bénéficiaire', lieu_en='On site, at the beneficiary port', periode='À convenir après le diagnostic préalable', periode_en='To be agreed after the preliminary assessment' where code='B1';
update public.formations set intitule_en='Concessions, public-private partnerships and performance contracts', lieu='Sur site, dans le port bénéficiaire', lieu_en='On site, at the beneficiary port', periode='À convenir après le diagnostic préalable', periode_en='To be agreed after the preliminary assessment' where code='B2';
update public.formations set intitule_en='Modernising an operating terminal without service disruption', lieu='Sur site, dans le port bénéficiaire', lieu_en='On site, at the beneficiary port', periode='À convenir après le diagnostic préalable', periode_en='To be agreed after the preliminary assessment' where code='B3';
update public.formations set intitule_en='Dry ports, logistics zones and rail-road intermodality', lieu='Sur site, dans le port bénéficiaire', lieu_en='On site, at the beneficiary port', periode='À convenir après le diagnostic préalable', periode_en='To be agreed after the preliminary assessment' where code='B4';
update public.formations set intitule_en='Truck flows, invoicing and digital manifests', lieu='Sur site, dans le port bénéficiaire', lieu_en='On site, at the beneficiary port', periode='À convenir après le diagnostic préalable', periode_en='To be agreed after the preliminary assessment' where code='B5';
update public.formations set intitule_en='Green port: operational decarbonisation plan and shore power', lieu='Sur site, dans le port bénéficiaire', lieu_en='On site, at the beneficiary port', periode='À convenir après le diagnostic préalable', periode_en='To be agreed after the preliminary assessment' where code='B6';
