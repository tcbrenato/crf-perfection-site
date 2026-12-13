-- T5 fusionnée dans T1 (port technologique) : T5 retirée du site, T1 renommée.
update public.formations set
  intitule = 'Piloter un port technologique : stratégie, gouvernance, données, IA et performance',
  intitule_en = 'Steering a technology-driven port: strategy, governance, data, AI and performance',
  cible = 'Directeurs généraux, Board & autres cadres',
  cible_en = 'Directors General, Board & other managers',
  slug = 't1-port-technologique-strategie-gouvernance-donnees-ia'
where code = 'T1';
update public.formations set visible = false where code = 'T5';
