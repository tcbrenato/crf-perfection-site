/**
 * Les 4 offres de CRF Perfection et leurs sous-rubriques (sections avec ancres).
 * Règle « rien d'inventé » : chaque texte indique sa source.
 *  - « ancien site » : content/ancien-site.md (captures de l'ancien crfperfection.pro)
 *  - « catalogue » : Word / PDF du catalogue 2027 (content/catalogue, content/site.ts)
 *  - « rédaction » : texte de liaison écrit pour la refonte à partir des sources ci-dessus
 * `aValider` : texte non sourcé à faire relire par le DG. Il n'est JAMAIS affiché sur le site public ;
 * il apparaît dans le rapport et dans l'administration (docs/A_VALIDER.md).
 */

export interface Bloc { titre?: string; texte?: string; points?: string[] }
export interface Section {
  id: string;            // ancre (#id) et valeur du paramètre ?offre=
  titre: string;
  intro: string;
  blocs?: Bloc[];
  source: string;
  aValider?: string;
  /** Formations du catalogue liées (codes) */
  codes?: string[];
  /** false = structure prévue mais non publiée */
  publie?: boolean;
}

export interface Offre { cle: 'formations' | 'conseil' | 'etudes' | 'evenements'; slug: string; chemin: string; titre: string; verbe: string; court: string; resume: string; sections: Section[] }

/* — 1. FORMATIONS : 7 thèmes qui regroupent les 22 formations du catalogue (W1-W2 → Conférences et événements) — */
export interface Theme extends Section { codes: string[]; secondaires: string[]; court: string }

export const THEMES: Theme[] = [
  {
    id: 'surete-securite-portuaires', titre: 'Sûreté et sécurité portuaires', court: 'Sûreté portuaire',
    intro: 'La sûreté portuaire protège les installations, les navires, les marchandises et les personnes contre les actes malveillants : contrôle des accès, surveillance des zones sensibles, détection des situations anormales et coordination avec les autres acteurs du port. Nos formations aident les responsables de la sûreté à intégrer de nouveaux outils, comme la détection par intelligence artificielle, sans en subir les limites.',
    source: 'rédaction, à partir de la fiche C5 (catalogue)',
    aValider: 'Texte de présentation du thème « Sûreté et sécurité portuaires » (aucun texte source en dehors de la fiche C5).',
    codes: ['C5'], secondaires: ['C7'],
  },
  {
    id: 'cybersecurite', titre: 'Cybersécurité et cyber-résilience', court: 'Cybersécurité',
    intro: 'Les cyber-incidents sont devenus des interruptions du commerce. Nos formations préparent les directions et les équipes techniques à prévenir les attaques, à gérer la crise et à assurer la continuité de l’activité, y compris sur les systèmes industriels du port (grues, portiques, TOS).',
    source: 'catalogue (contexte COPAF 2026, intitulés T2, C6, C7) ; ancien site (module « Cloud computing et cybersécurité »)',
    blocs: [{ titre: 'Aussi au programme', points: ['Cloud computing et cybersécurité'] }],
    codes: ['T2', 'C6', 'C7'], secondaires: [],
  },
  {
    id: 'ia-transformation-numerique', titre: 'Intelligence artificielle et transformation numérique', court: 'IA et numérique',
    intro: 'Intégrer l’IA de manière éthique, stratégique et performante dans votre organisation. Nos programmes en projets numériques, données et IA sont pensés pour piloter la transformation digitale, du diagnostic de maturité à la gouvernance de la donnée.',
    source: 'ancien site (pôle « Intelligence Artificielle », module « Transformation numérique ») ; catalogue (T1, C1, C3, C4, C8, B5)',
    blocs: [
      { titre: 'Intelligence artificielle', points: ['Introduction à l’IA pour décideurs', 'Outils d’IA générative pour la productivité', 'IA appliquée aux RH et au marketing', 'Chef de projet Intelligence Artificielle', 'Automatisation intelligente', 'Éthique et gouvernance de l’IA'] },
      { titre: 'Transformation numérique', points: ['Digitalisation des processus métiers', 'Outils collaboratifs et productivité', 'Gestion de projets numériques'] },
    ],
    codes: ['T1', 'C1', 'C3', 'C4', 'C8', 'B5'], secondaires: [],
  },
  {
    id: 'marketing-communication', titre: 'Marketing digital et communication', court: 'Marketing et communication',
    intro: 'Maîtriser le marketing digital pour faire connaître et vendre l’offre de votre organisation, et communiquer avec impact auprès de vos clients et partenaires.',
    source: 'ancien site (pôle « Projets numériques & innovation », module « Leadership & Management ») ; catalogue (T3)',
    blocs: [{ titre: 'Ce que couvrent nos programmes', points: ['Marketing digital & vente (SEO/SEA, CRM, automatisation)', 'Élaboration d’un plan marketing digital en 9 étapes', 'Communication et influence'] }],
    codes: ['T3'], secondaires: [],
  },
  {
    id: 'management-leadership-rh', titre: 'Management, leadership et ressources humaines', court: 'Management et RH',
    intro: 'Transformer la fonction RH en un véritable partenaire stratégique de la croissance. Le manager de demain est un leader-coach, capable de gérer la complexité, l’incertitude et des équipes hybrides : les compétences techniques doivent se conjuguer aux compétences comportementales.',
    source: 'ancien site (pôle « Management des Ressources Humaines », modules « Leadership & Management » et « Soft Skills & Performance », encadré « L’ère de l’hybridation des compétences ») ; catalogue (T4)',
    blocs: [
      { titre: 'Ressources humaines', points: ['Digitalisation et optimisation des processus RH (HR Tech)', 'Acquisition, développement et fidélisation des talents', 'Management social et droit du travail'] },
      { titre: 'Leadership et management', points: ['Leadership transformationnel', 'Management d’équipes hybrides', 'Gestion du changement'] },
      { titre: 'Compétences comportementales', points: ['Intelligence émotionnelle', 'Résolution de problèmes complexes', 'Créativité et innovation', 'Gestion du stress et résilience'] },
    ],
    codes: ['T4'], secondaires: ['T1'],
  },
  {
    id: 'gestion-projets-performance', titre: 'Gestion de projets et performance', court: 'Projets et performance',
    intro: 'Piloter vos projets avec agilité et maximiser la création de valeur : de la méthode agile au dossier d’investissement, jusqu’au montage de projets conjoints et au pilotage des contrats de performance.',
    source: 'ancien site (pôle « Gestion de Projets & Performance ») ; catalogue (C2, C9, B2, B3)',
    blocs: [{ titre: 'Ce que couvrent nos programmes', points: ['Méthodes agiles (Scrum, Kanban)', 'Pilotage de projets d’IA', 'Transformation IT et projets numériques', 'Pilotage de projets par la valeur (ROI)'] }],
    codes: ['C2', 'C9', 'B2', 'B3'], secondaires: [],
  },
  {
    id: 'operations-logistique-durable', titre: 'Opérations, logistique et développement durable portuaires', court: 'Opérations et logistique',
    intro: 'Exploiter un port digitalisé, préparer la mise en service de nouvelles infrastructures, relier le port à son arrière-pays et réduire son empreinte carbone : ces formations traitent du fonctionnement quotidien et du développement du port.',
    source: 'rédaction, à partir des intitulés et objectifs T5, B1, B4, B6 (catalogue)',
    codes: ['T5', 'B1', 'B4', 'B6'], secondaires: [],
  },
];

/* — 2. CONSEIL ET ACCOMPAGNEMENT — */
const CONSEIL: Section[] = [
  {
    id: 'strategie-developpement', titre: 'Stratégie et développement',
    intro: 'Élaborer une vision stratégique claire et des plans d’action concrets pour accélérer votre croissance et votre compétitivité, puis définir et déployer des stratégies commerciales performantes pour conquérir de nouveaux marchés.',
    source: 'ancien site (« Stratégie d’Entreprise », « Développement Commercial », « Ce que nous offrons »)',
    blocs: [
      { titre: 'Stratégie d’entreprise', points: ['Diagnostic stratégique', 'Business plan', 'Feuille de route', 'Élaboration de stratégies de développement sur mesure'] },
      { titre: 'Développement commercial', points: ['Stratégie commerciale', 'Expansion marché', 'Performance vente'] },
    ],
  },
  {
    id: 'transformation-organisationnelle-numerique', titre: 'Transformation organisationnelle et numérique',
    intro: 'Optimiser vos processus et restructurer votre organisation pour une efficacité opérationnelle maximale, et accompagner votre transformation numérique et organisationnelle.',
    source: 'ancien site (« Transformation Organisationnelle », « Ce que nous offrons », mission)',
    blocs: [{ points: ['Structuration d’entreprise et optimisation des processus', 'Restructuration', 'Gestion du changement et accompagnement humain'] }],
  },
  {
    id: 'gouvernance-conformite-risques', titre: 'Gouvernance, conformité et gestion des risques',
    intro: 'Renforcer votre gouvernance et assurer la conformité réglementaire pour une gestion optimale.',
    source: 'ancien site (« Gouvernance & Conformité », « Ce que nous offrons »)',
    blocs: [{ points: ['Cadre de gouvernance', 'Conformité réglementaire', 'Gestion des risques'] }],
  },
  {
    id: 'accompagnement-institutionnel', titre: 'Accompagnement institutionnel',
    intro: 'Appui stratégique aux organisations publiques dans leurs processus de transformation digitale et de modernisation administrative.',
    source: 'ancien site (accueil, « Accompagnement Institutionnel ») et prompt du DG',
  },
  {
    id: 'diagnostic-maturite', titre: 'Diagnostic de maturité (IA, numérique, sécurité des données)',
    intro: 'Accompagnement sur mesure, audits de maturité digitale et diagnostics organisationnels des écosystèmes portuaires.',
    source: 'catalogue (rubrique 2 « Missions de diagnostic et conseil stratégique »), ancienne page /nos-activites/diagnostic-conseil',
    blocs: [
      { texte: 'CRF Perfection déploie en 2027 un pôle d’ingénierie et de conseil dédié aux missions de diagnostic sur site : évaluation de la maturité digitale, audit de cyber-résilience, optimisation des processus logistiques et gouvernance des données.' },
      { titre: 'Objectif', texte: 'Être un cabinet de conseil stratégique de référence, capable d’identifier les vulnérabilités opérationnelles et de recommander des solutions à fort retour sur investissement.' },
    ],
    codes: ['C1', 'C2', 'C3'],
  },
  {
    id: 'business-therapie', titre: 'Business Thérapie : le diagnostic d’entreprise',
    intro: 'La Business Thérapie est un diagnostic d’entreprise. Elle examine l’organisation dans son ensemble (stratégie, fonctionnement, management, performance) pour comprendre ce qui freine sa croissance et définir des pistes d’amélioration. Elle s’adresse aux dirigeants d’entreprises et d’organisations qui veulent prendre du recul sur leur situation. Elle se distingue du diagnostic de maturité, centré sur l’IA, le numérique et les données.',
    source: 'rédaction (définition demandée par le DG) ; ancien site (« Programme Business Thérapie » : ateliers stratégiques)',
    aValider: 'Définition de la Business Thérapie (diagnostic d’entreprise) : texte rédigé pour la refonte, à confirmer par le DG.',
    blocs: [{ titre: 'Le programme', texte: 'Ateliers stratégiques dédiés à la performance, au leadership et à la transformation organisationnelle.', points: ['Performance organisationnelle', 'Leadership transformationnel', 'Stratégie d’entreprise', 'Accompagnement sur mesure'] }],
  },
];

/* — 3. ÉTUDES ET RECHERCHE — */
const ETUDES: Section[] = [
  { id: 'etudes-de-marche', titre: 'Études de marché', intro: 'Analyses approfondies des tendances, opportunités et dynamiques de votre secteur pour des décisions éclairées.', source: 'ancien site', blocs: [{ points: ['Analyse concurrentielle', 'Segmentation marché', 'Prévisions sectorielles'] }] },
  { id: 'enquetes-sectorielles', titre: 'Enquêtes sectorielles', intro: 'Collecte de données primaires auprès de vos cibles pour une compréhension fine de leurs besoins et comportements.', source: 'ancien site', blocs: [{ points: ['Questionnaires personnalisés', 'Échantillonnage rigoureux', 'Analyse statistique'] }] },
  { id: 'analyses-socio-economiques', titre: 'Analyses socio-économiques', intro: 'Évaluation des impacts sociaux et économiques pour guider vos projets de développement et vos investissements.', source: 'ancien site', blocs: [{ points: ['Analyse d’impact', 'Études de faisabilité', 'Évaluation de projets'] }] },
  { id: 'veille-strategique', titre: 'Veille stratégique', intro: 'Surveillance continue de votre environnement pour anticiper les changements et saisir les opportunités.', source: 'ancien site', blocs: [{ points: ['Intelligence de marché', 'Monitoring concurrentiel', 'Analyse de risques'] }] },
  // Prévu, non publié tant que le magazine n'est pas paru.
  { id: 'publications', titre: 'Publications', intro: '', source: 'magazine AMP/MPA (à paraître)', publie: false },
];
export const METHODOLOGIE_ETUDES = [
  { titre: 'Cadrage et collecte', texte: 'Définition des objectifs et recueil de données rigoureuses.' },
  { titre: 'Analyse et recommandations', texte: 'Traitement statistique et recommandations directement applicables.' },
];

/* — 4. CONFÉRENCES ET ÉVÉNEMENTS — */
const EVENEMENTS: Section[] = [
  { id: 'copaf', titre: 'COPAF, la Conférence des Ports Africains', intro: '', source: 'content/copaf.ts (page /copaf)' },
  { id: 'webinaires', titre: 'Webinaires', intro: 'Deux modules d’une journée en ligne, pour les directions générales, commerciales et d’exploitation.', source: 'catalogue (W1, W2)', codes: ['W1', 'W2'] },
  // « Ateliers et séminaires thématiques » : aucun texte réel disponible, section omise (voir rapport).
];

export const OFFRES: Offre[] = [
  { cle: 'formations', slug: 'formations', chemin: '/formations', titre: 'Formations', verbe: 'Nous formons', court: 'Formations',
    resume: 'Des programmes structurés, orientés résultats, pour renforcer durablement les compétences de vos équipes, de vos managers et de vos dirigeants : 22 formations au catalogue 2027, en inter-entreprises ou sur mesure.',
    sections: THEMES },
  { cle: 'conseil', slug: 'conseil-accompagnement', chemin: '/conseil-accompagnement', titre: 'Conseil et accompagnement', verbe: 'Nous conseillons', court: 'Conseil',
    resume: 'Des analyses, diagnostics et feuilles de route pour prendre des décisions éclairées et transformer votre organisation.',
    sections: CONSEIL },
  { cle: 'etudes', slug: 'etudes-recherche', chemin: '/etudes-recherche', titre: 'Études et recherche', verbe: 'Nous étudions', court: 'Études',
    resume: 'Des analyses rigoureuses et des données fiables pour éclairer vos décisions stratégiques et sécuriser vos investissements.',
    sections: ETUDES },
  { cle: 'evenements', slug: 'conferences-evenements', chemin: '/conferences-evenements', titre: 'Conférences et événements', verbe: 'Nous réunissons', court: 'Événements',
    resume: 'Des rencontres qui réunissent décideurs et experts, comme la Conférence des Ports Africains (COPAF), et des webinaires d’une journée.',
    sections: EVENEMENTS },
];

/** Sections publiées uniquement (aucune page ni section vide). */
export const sectionsPubliees = (o: Offre) => o.sections.filter((s) => s.publie !== false);

/** Nom lisible d'une offre pour le paramètre ?offre= (préremplissage du formulaire). */
export function nomOffre(slug: string, experts: { slug: string; nom: string }[] = []): string | null {
  if (slug.startsWith('expert-')) { const e = experts.find((x) => `expert-${x.slug}` === slug); return e ? `Expert : ${e.nom}` : null; }
  for (const o of OFFRES) {
    if (slug === o.slug) return o.titre;
    const s = o.sections.find((x) => x.id === slug && x.publie !== false);
    if (s) return `${o.titre} › ${s.titre}`;
  }
  return null;
}

/** Thème principal d'une formation du catalogue. */
export const themeDe = (code: string) => THEMES.find((t) => t.codes.includes(code));

/** Positionnement validé par le DG (accueil, meta description, pied de page). */
export const POSITIONNEMENT = {
  accroche: 'Former, conseiller et réunir les acteurs des ports africains.',
  sousTitre: 'CRF Perfection accompagne les ports et les institutions dans leur montée en compétences et leur transformation : formation, conseil, études et conférences.',
  accrocheEn: 'Training, advising and bringing together Africa’s port stakeholders.',
  sousTitreEn: 'CRF Perfection supports ports and institutions in building skills and driving transformation: training, advisory, studies and conferences.',
};
