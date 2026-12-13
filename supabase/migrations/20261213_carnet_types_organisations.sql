-- Classement des organisations (réunion DG) : associations, associations portuaires, ports, paraportuaires, entreprises.
-- Seules les organisations dont le type est évident d'après leur nom sont reclassées ; les autres restent « À qualifier ».
update public.crm_organisations set type = 'Association portuaire', updated_at = now()
  where id in ('O043', 'O034');           -- Secrétariat Général AGPAOC / PMAWCA ; PMAESA
update public.crm_organisations set type = 'Association', updated_at = now()
  where id = 'O047';                      -- UCCA (Union des Conseils des Chargeurs Africains)
update public.crm_organisations set type = 'Paraportuaire', updated_at = now()
  where id in ('O048', 'O052', 'O041');   -- Africa Global Logistics ; Maersk ; Portnet (guichet unique portuaire)
update public.crm_organisations set type = 'Port / Autorité portuaire', updated_at = now()
  where id in ('O066', 'O063', 'O064', 'O060'); -- Tanger Med ; Port Autonome d'Abidjan ; Port Autonome de Lomé ; Maritime and Port Authority (Singapour)
