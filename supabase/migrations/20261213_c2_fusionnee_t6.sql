-- C2 « Business case et ROI d'un projet technologique portuaire » et la ligne 4 du programme AGPAOC 2027 (T6) sont la même
-- formation. Décision : on garde la version AGPAOC (T6 : intitulé, Lomé, 20–22 octobre 2027, public, prix du tableau).
-- C2 est retirée du site ; T6 reprend le contenu pédagogique de la fiche C2 (objectif, format, prérequis, contenu).
update public.formations set visible = false, updated_at = now() where code = 'C2';

update public.formations set
  objectif = 'Construire un dossier d''investissement défendable devant un conseil d''administration ou un bailleur.',
  objectif_en = 'Build an investment case that can be defended before a board of directors or a funder.',
  format = 'Atelier de montage d''un dossier à partir d''un projet réel du participant',
  format_en = 'Workshop building a case from a real project brought by the participant',
  prerequis = 'Avoir un projet technologique en préparation ou à justifier',
  prerequis_en = 'Have a technology project in preparation or to be justified',
  contenu = array[
    'Chiffrer coûts et bénéfices (TOS, système communautaire, équipements, IA)',
    'Indicateurs de retour : temps d''escale, séjour des conteneurs, recettes',
    'Risques, phasage et conditions de réussite',
    'Présenter le dossier aux bailleurs et partenaires PPP'],
  contenu_en = array[
    'Costing benefits and expenses (TOS, community system, equipment, AI)',
    'Return indicators: port call time, container dwell time, revenue',
    'Risks, phasing and conditions for success',
    'Presenting the case to funders and PPP partners'],
  updated_at = now()
where code = 'T6';
