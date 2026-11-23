/**
 * Textes de la page d'accueil, FR (sources : Word, PDF V3, brief) et EN (traduction fidèle).
 * Les traductions anglaises sont à valider par CRF Perfection (voir docs/QUESTIONS.md).
 */
import type { Lang } from '@/i18n/routes';

const fr = {
  seo: {
    title: 'CRF Perfection : formation et conseil pour les autorités portuaires africaines',
    description: 'Cabinet international de formation, de conseil stratégique et de recherche appliquée pour les ports africains : IA, cybersécurité, gouvernance, Smart Ports, décarbonation. Catalogue 2027 et COPAF.',
  },
  metiers: 'Formation · Conseil stratégique · Recherche appliquée',
  titre: ['Formation et ', 'conseil', ' pour les autorités portuaires'],
  chapo: 'Management portuaire, intelligence artificielle, cybersécurité & digitalisation : le catalogue 2027 et la COPAF, au service des ports africains.',
  ctaCatalogue: 'Découvrir le catalogue 2027',
  ctaProjet: 'Parlons de votre projet',
  themes: ['IA', 'Cybersécurité', 'Gouvernance', 'Smart Ports', 'Décarbonation'],
  themesLabel: 'Thèmes',
  slogan: 'Former. Conseiller. Faire rayonner.',
  bref: {
    eyebrow: 'Présentation',
    titre: ['CRF Perfection en ', 'bref', ''],
    items: [
      { titre: 'Qui nous sommes', texte: "Cabinet international de formation, de conseil stratégique et de recherche appliquée, basé aux États-Unis, avec des agences en Afrique (Bénin, Côte d'Ivoire, Maroc, Togo)." },
      { titre: 'Notre expérience', texte: 'Plus de dix ans de formation à grande échelle et de perfectionnement des cadres, dont une première Conférence des Ports Africains (COPAF 2026) tenue à Casablanca sur le Smart Port Africain.' },
      { titre: 'Notre promesse', texte: "Un partenaire stratégique des autorités portuaires africaines : des programmes précis et exigeants sur l'IA, la cybersécurité, le management portuaire et la digitalisation des processus de gestion portuaire." },
    ],
    photoAlt: "Le port de Casablanca, visité lors de la journée d'immersion de la COPAF 2026",
  },
  rubriques: {
    eyebrow: 'Structuration de nos activités',
    titre: ['Quatre rubriques, un seul ', 'positionnement', ''],
    items: [
      { titre: 'Conférence internationale et immersion technique', texte: 'COPAF 2027 en partenariat avec la PMAESA : panels exécutifs et immersion technique.', cle: 'copaf' },
      { titre: 'Missions de diagnostic et conseil stratégique', texte: 'Audits de maturité digitale et diagnostics des écosystèmes portuaires.', cle: 'diagnostic' },
      { titre: 'Formation personnalisée et sur-mesure (in-house)', texte: 'Programmes fermés, bâtis sur le diagnostic et la gestion des projets de chaque Port.', cle: 'surmesure' },
      { titre: 'Catalogue « à la carte » et inter-entreprises', texte: 'Modules de pointe en IA, cybersécurité, management portuaire par profil décisionnel et digitalisation des processus opérationnels portuaires.', cle: 'catalogue' },
    ],
  },
  recap: {
    eyebrow: 'Catalogue à la carte · Vue d’ensemble',
    titre: ['Cinq formations pour cinq ', 'cibles', ''],
    lead: (n: number) => `${n} formations au total, dont la série COPAF (C1 à C9) et les programmes sur mesure (B1 à B6).`,
    colonnes: ['Code', 'Intitulé', 'Durée', 'Lieu et dates', 'Coût'],
    groupeT: 'Catalogue à la carte · une formation par profil décisionnel',
    groupeW: 'Webinaires · deux modules d’une journée',
    note: 'Coûts par participant, hébergement non inclus.',
    fiche: 'Fiche',
    voirTout: 'Voir tout le catalogue',
    pdf: 'Télécharger le PDF',
  },
  copaf: {
    eyebrow: 'COPAF 2026 · 19–21 octobre · Casablanca',
    titre: ['Smart Port africain : ', 'IA', ' et cybersécurité'],
    points: ['2 jours de conférence + 1 jour d’immersion au Port de Casablanca', 'Français / English · interprétation', 'Sous l’égide de l’AGPAOC'],
    photoAlt: 'Les participants de la COPAF 2026 sur la terrasse surplombant le port de Casablanca',
    paysLabel: 'Pays et autorités portuaires participants',
    pays: [
      { pays: 'Nigéria', detail: 'NPA' }, { pays: 'Sierra Leone', detail: 'Autorité portuaire' },
      { pays: 'Côte d’Ivoire', detail: 'Abidjan · San Pedro' }, { pays: 'Togo', detail: 'Lomé' }, { pays: 'Maroc', detail: 'Pays hôte' },
    ],
    bilan: '5 autorités portuaires, 4 pays',
    annonce: 'Rendez-vous à la COPAF 2027, 2ᵉ édition, en partenariat avec la PMAESA : panels exécutifs et immersion technique.',
    decouvrir: 'Découvrir la COPAF',
    nouvelOnglet: '(nouvel onglet)',
  },
  edito: {
    eyebrow: 'Éditorial · Mot du Directeur Général',
    titre: ['La compétence est l’infrastructure la plus ', 'précieuse', ' d’un port'],
    citation: 'Un terminal automatisé, un Port Community System ou un centre de supervision ne créent de la valeur durable que si les équipes savent les piloter, les sécuriser et les faire évoluer. La compétence est l’infrastructure la plus précieuse d’un port.',
    signature: 'Dr William Odah',
    fonction: 'Directeur Général, CRF Perfection',
    lire: 'Lire l’éditorial',
  },
  final: {
    titre: ['Former. Conseiller. Faire ', 'rayonner.', ''],
    lead: 'Un diagnostic préalable, puis un dispositif conçu avec vos équipes : parlons du projet de votre port.',
    projet: 'Parlons de votre projet',
    inscription: 'S’inscrire à une formation',
  },
};

const en: typeof fr = {
  seo: {
    title: 'CRF Perfection: training and advisory for African port authorities',
    description: 'International firm providing training, strategic advisory and applied research for African ports: AI, cybersecurity, governance, smart ports, decarbonisation. 2027 catalogue and COPAF.',
  },
  metiers: 'Training · Strategic advisory · Applied research',
  titre: ['Training and ', 'advisory', ' for port authorities'],
  chapo: 'Port management, artificial intelligence, cybersecurity & digitalisation: the 2027 catalogue and COPAF, serving African ports.',
  ctaCatalogue: 'Explore the 2027 catalogue',
  ctaProjet: 'Let’s talk about your project',
  themes: ['AI', 'Cybersecurity', 'Governance', 'Smart Ports', 'Decarbonisation'],
  themesLabel: 'Topics',
  slogan: 'Train. Advise. Inspire.',
  bref: {
    eyebrow: 'Overview',
    titre: ['CRF Perfection ', 'at a glance', ''],
    items: [
      { titre: 'Who we are', texte: "An international training, strategic advisory and applied research firm, based in the United States, with offices in Africa (Benin, Côte d'Ivoire, Morocco, Togo)." },
      { titre: 'Our experience', texte: 'More than ten years of large-scale training and executive development, including the first Conference of African Ports (COPAF 2026), held in Casablanca on the African Smart Port.' },
      { titre: 'Our commitment', texte: 'A strategic partner to African port authorities: precise and demanding programmes on AI, cybersecurity, port management and the digitalisation of port management processes.' },
    ],
    photoAlt: 'The port of Casablanca, visited during the COPAF 2026 immersion day',
  },
  rubriques: {
    eyebrow: 'How our work is organised',
    titre: ['Four activities, one ', 'focus', ''],
    items: [
      { titre: 'International conference and technical immersion', texte: 'COPAF 2027 in partnership with PMAESA: executive panels and technical immersion.', cle: 'copaf' },
      { titre: 'Assessment and strategic advisory missions', texte: 'Digital maturity audits and assessments of port ecosystems.', cle: 'diagnostic' },
      { titre: 'Customised in-house training', texte: 'Closed programmes built on the assessment and project management of each port.', cle: 'surmesure' },
      { titre: 'Open “à la carte” catalogue', texte: 'Advanced modules in AI, cybersecurity and port management by decision-making profile, and digitalisation of port operational processes.', cle: 'catalogue' },
    ],
  },
  recap: {
    eyebrow: 'Open catalogue · Overview',
    titre: ['Five courses for five ', 'audiences', ''],
    lead: (n: number) => `${n} courses in total, including the COPAF series (C1 to C9) and the tailored programmes (B1 to B6).`,
    colonnes: ['Code', 'Title', 'Duration', 'Venue and dates', 'Fee'],
    groupeT: 'Open catalogue · one course per decision-making profile',
    groupeW: 'Webinars · two one-day modules',
    note: 'Fees per participant, accommodation not included.',
    fiche: 'Course sheet',
    voirTout: 'See the full catalogue',
    pdf: 'Download the PDF (French)',
  },
  copaf: {
    eyebrow: 'COPAF 2026 · 19–21 October · Casablanca',
    titre: ['African Smart Port: ', 'AI', ' and cybersecurity'],
    points: ['2 conference days + 1 immersion day at the Port of Casablanca', 'Français / English · interpretation', 'Under the aegis of PMAWCA (AGPAOC)'],
    photoAlt: 'COPAF 2026 participants on the terrace overlooking the port of Casablanca',
    paysLabel: 'Participating countries and port authorities',
    pays: [
      { pays: 'Nigeria', detail: 'NPA' }, { pays: 'Sierra Leone', detail: 'Port authority' },
      { pays: 'Côte d’Ivoire', detail: 'Abidjan · San Pedro' }, { pays: 'Togo', detail: 'Lomé' }, { pays: 'Morocco', detail: 'Host country' },
    ],
    bilan: '5 port authorities, 4 countries',
    annonce: 'See you at COPAF 2027, the 2nd edition, in partnership with PMAESA: executive panels and technical immersion.',
    decouvrir: 'Discover COPAF',
    nouvelOnglet: '(new tab)',
  },
  edito: {
    eyebrow: 'Editorial · Message from the Director General',
    titre: ['Skills are a port’s most ', 'valuable', ' infrastructure'],
    citation: 'An automated terminal, a Port Community System or a control centre only create lasting value if teams know how to run them, secure them and make them evolve. Skills are a port’s most valuable infrastructure.',
    signature: 'Dr William Odah',
    fonction: 'Director General, CRF Perfection',
    lire: 'Read the editorial',
  },
  final: {
    titre: ['Train. Advise. ', 'Inspire.', ''],
    lead: 'A preliminary assessment, then a programme designed with your teams: let’s talk about your port’s project.',
    projet: 'Let’s talk about your project',
    inscription: 'Register for a course',
  },
};

export const ACCUEIL: Record<Lang, typeof fr> = { fr, en };
