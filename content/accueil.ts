/**
 * Textes de la page d'accueil, FR et EN.
 * Sources FR : ancien site crfperfection.pro (captures, voir content/ancien-site.md), Word et PDF V3 du catalogue 2027.
 * Aucun chiffre, témoignage ou certification non prouvés. Traductions EN à valider (docs/QUESTIONS.md).
 */
import type { Lang } from '@/i18n/routes';

const fr = {
  seo: {
    title: 'CRF Perfection : formation, conseil stratégique et recherche appliquée',
    description: 'Cabinet international de formation, de conseil stratégique et de recherche appliquée pour les entreprises, les institutions et les autorités portuaires : RH, numérique, IA, management de projets, cybersécurité. Catalogue 2027 et COPAF.',
  },
  metiers: 'Formation · Conseil stratégique · Recherche appliquée',
  titre: ['Bâtissons ensemble les ', 'compétences', ' de demain'],
  chapo: 'Cabinet international basé aux États-Unis, avec des agences en Afrique, CRF Perfection accompagne les entreprises, les institutions et les autorités portuaires dans le développement de leurs compétences et leur transformation.',
  ctaServices: 'Découvrir nos services',
  ctaProjet: 'Parlons de votre projet',
  themes: ['Ressources humaines', 'Numérique', 'Intelligence artificielle', 'Management de projets', 'Cybersécurité'],
  themesLabel: 'Domaines',
  slogan: 'Former. Conseiller. Faire rayonner.',
  heroAlt: 'Séance de travail autour d’une table de réunion lors de la COPAF 2026 à Casablanca',

  bref: {
    eyebrow: 'Présentation',
    titre: ['CRF Perfection en ', 'bref', ''],
    items: [
      { titre: 'Qui nous sommes', texte: "Cabinet international de formation, de conseil stratégique et de recherche appliquée, basé aux États-Unis, avec des agences en Afrique (Bénin, Côte d'Ivoire, Maroc, Togo)." },
      { titre: 'Notre mission', texte: 'Accompagner les entreprises dans leur transformation numérique et organisationnelle, à travers le conseil stratégique, des solutions innovantes et une expertise technologique adaptées à leurs défis.' },
      { titre: 'Notre expérience', texte: 'Plus de dix ans de formation à grande échelle et de perfectionnement des cadres, dont une première Conférence des Ports Africains (COPAF 2026) tenue à Casablanca.' },
    ],
    photoAlt: "Le port de Casablanca, visité lors de la journée d'immersion de la COPAF 2026",
  },

  services: {
    eyebrow: 'Nos services',
    titre: ['Quatre métiers pour accompagner votre ', 'organisation', ''],
    items: [
      { titre: 'Formations professionnelles', texte: 'Des programmes structurés, orientés résultats, pour renforcer durablement les compétences de vos équipes, de vos managers et de vos dirigeants.', cle: 'catalogue', points: ['Catalogue à la carte', 'Formations sur mesure', 'Webinaires'] },
      { titre: 'Conseil stratégique', texte: 'Des analyses, diagnostics et feuilles de route pour prendre des décisions éclairées et transformer votre organisation.', cle: 'diagnostic', points: ['Stratégie d’entreprise', 'Transformation organisationnelle', 'Gouvernance & conformité'] },
      { titre: 'Organisation de conférences', texte: 'Des rencontres qui réunissent décideurs et experts, de la conception à la réalisation, comme la Conférence des Ports Africains (COPAF).', cle: 'copaf', points: ['Programme et thématiques', 'Logistique complète', 'Support multilingue'] },
      { titre: 'Études et recherches appliquées', texte: 'Des analyses rigoureuses et des données fiables pour éclairer vos décisions stratégiques et sécuriser vos investissements.', cle: 'recherche', points: ['Études de marché', 'Enquêtes sectorielles', 'Veille stratégique'] },
    ],
  },

  poles: {
    eyebrow: 'Domaines d’expertise',
    titre: ['Des compétences hybrides, du ', 'numérique', ' au leadership'],
    lead: 'Les compétences techniques doivent se conjuguer aux compétences comportementales. Nos pôles sont pensés pour piloter la transformation de manière éthique, stratégique et performante.',
    items: [
      { titre: 'Management des ressources humaines', texte: 'Transformer la fonction RH en un véritable partenaire stratégique de la croissance.', points: ['Digitalisation des processus RH (HR Tech)', 'Acquisition, développement et fidélisation des talents', 'Management social et droit du travail'] },
      { titre: 'Projets numériques & innovation', texte: 'Maîtriser le marketing digital et la gestion de projets numériques pour faire avancer votre organisation.', points: ['Marketing digital & vente (SEO/SEA, CRM, automatisation)', 'Gestion de projets numériques', 'Plan marketing digital en 9 étapes'] },
      { titre: 'Intelligence artificielle', texte: 'Intégrer l’IA de manière éthique, stratégique et performante dans votre organisation.', points: ['Introduction à l’IA pour décideurs', 'Outils d’IA générative pour la productivité', 'IA appliquée aux RH et au marketing'] },
      { titre: 'Gestion de projets & performance', texte: 'Piloter vos projets avec agilité et maximiser la création de valeur.', points: ['Méthodes agiles (Scrum, Kanban)', 'Pilotage de projets d’IA', 'Pilotage de projets par la valeur'] },
    ],
  },

  pourquoi: {
    eyebrow: 'Pourquoi CRF Perfection',
    titre: ['Plus qu’un cabinet, un partenaire de ', 'croissance', ''],
    items: [
      { titre: 'Expertise terrain', texte: 'Nos formateurs sont des consultants actifs, confrontés aux réalités du terrain.' },
      { titre: 'Personnalisation', texte: 'Chaque parcours est conçu sur mesure selon vos enjeux spécifiques.' },
      { titre: 'Vision marché', texte: 'Nos formations sont alignées sur les compétences réellement recherchées.' },
      { titre: 'Résultats suivis', texte: 'Un suivi personnalisé et un accompagnement pour mesurer l’impact de chaque intervention.' },
    ],
    publicTitre: 'Pour qui ?',
    public: [
      { titre: 'Dirigeants', texte: 'Vision stratégique et transformation' },
      { titre: 'Cadres', texte: 'Renforcement managérial et leadership' },
      { titre: 'Équipes projets', texte: 'Méthodologies agiles et collaboration' },
      { titre: 'Employés', texte: 'Développement des compétences opérationnelles' },
    ],
  },

  ports: {
    eyebrow: 'Pôle portuaire · Catalogue 2027',
    titre: ['Un pôle spécialisé pour les ', 'ports africains', ''],
    lead: (n: number) => `Management portuaire, IA, cybersécurité et digitalisation : ${n} formations en 2027, dont la série COPAF (C1 à C9) et les programmes sur mesure (B1 à B6).`,
    colonnes: ['Code', 'Intitulé', 'Durée', 'Lieu et dates', 'Coût'],
    groupeT: 'Catalogue à la carte · une formation par profil décisionnel',
    groupeW: 'Webinaires · deux modules d’une journée',
    note: 'Coûts par participant, hébergement non inclus.',
    fiche: 'Fiche',
    voirTout: 'Voir tout le catalogue 2027',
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
    citation: 'J’invite les directions générales à traiter le développement des compétences comme un investissement stratégique à part entière, au même titre que les infrastructures physiques.',
    signature: 'Dr William Odah',
    fonction: 'Directeur Général, CRF Perfection',
    lire: 'Lire l’éditorial',
  },

  final: {
    titre: ['Investissez dans l’humain, récoltez la ', 'performance', ''],
    lead: 'Formation, conseil ou étude : décrivez-nous votre besoin, nous concevons avec vous une proposition adaptée.',
    projet: 'Parlons de votre projet',
    devis: 'Demander un devis',
  },
};

const en: typeof fr = {
  seo: {
    title: 'CRF Perfection: training, strategic advisory and applied research',
    description: 'International training, strategic advisory and applied research firm for companies, institutions and port authorities: HR, digital, AI, project management, cybersecurity. 2027 catalogue and COPAF.',
  },
  metiers: 'Training · Strategic advisory · Applied research',
  titre: ['Building tomorrow’s ', 'skills', ' together'],
  chapo: 'An international firm based in the United States with offices in Africa, CRF Perfection supports companies, institutions and port authorities in developing their skills and transforming their organisations.',
  ctaServices: 'Discover our services',
  ctaProjet: 'Let’s talk about your project',
  themes: ['Human resources', 'Digital', 'Artificial intelligence', 'Project management', 'Cybersecurity'],
  themesLabel: 'Areas',
  slogan: 'Train. Advise. Inspire.',
  heroAlt: 'Working session around a meeting table during COPAF 2026 in Casablanca',

  bref: {
    eyebrow: 'Overview',
    titre: ['CRF Perfection ', 'at a glance', ''],
    items: [
      { titre: 'Who we are', texte: "An international training, strategic advisory and applied research firm, based in the United States, with offices in Africa (Benin, Côte d'Ivoire, Morocco, Togo)." },
      { titre: 'Our mission', texte: 'Supporting companies through their digital and organisational transformation with strategic advice, innovative solutions and technological expertise suited to their challenges.' },
      { titre: 'Our experience', texte: 'More than ten years of large-scale training and executive development, including the first Conference of African Ports (COPAF 2026), held in Casablanca.' },
    ],
    photoAlt: 'The port of Casablanca, visited during the COPAF 2026 immersion day',
  },

  services: {
    eyebrow: 'Our services',
    titre: ['Four areas of work to support your ', 'organisation', ''],
    items: [
      { titre: 'Professional training', texte: 'Structured, results-oriented programmes that build lasting skills for your teams, managers and executives.', cle: 'catalogue', points: ['Open catalogue', 'Tailored training', 'Webinars'] },
      { titre: 'Strategic advisory', texte: 'Analyses, assessments and roadmaps to make informed decisions and transform your organisation.', cle: 'diagnostic', points: ['Corporate strategy', 'Organisational transformation', 'Governance & compliance'] },
      { titre: 'Conference organisation', texte: 'Events that bring decision-makers and experts together, from design to delivery, such as the Conference of African Ports (COPAF).', cle: 'copaf', points: ['Programme and topics', 'Full logistics', 'Multilingual support'] },
      { titre: 'Studies and applied research', texte: 'Rigorous analysis and reliable data to inform your strategic decisions and secure your investments.', cle: 'recherche', points: ['Market studies', 'Sector surveys', 'Strategic intelligence'] },
    ],
  },

  poles: {
    eyebrow: 'Areas of expertise',
    titre: ['Hybrid skills, from ', 'digital', ' to leadership'],
    lead: 'Technical skills must go hand in hand with soft skills. Our areas of expertise are designed to lead transformation in an ethical, strategic and effective way.',
    items: [
      { titre: 'Human resources management', texte: 'Turning HR into a true strategic partner for growth.', points: ['Digitalisation of HR processes (HR Tech)', 'Talent acquisition, development and retention', 'Employee relations and labour law'] },
      { titre: 'Digital projects & innovation', texte: 'Mastering digital marketing and digital project management to move your organisation forward.', points: ['Digital marketing & sales (SEO/SEA, CRM, automation)', 'Digital project management', 'A 9-step digital marketing plan'] },
      { titre: 'Artificial intelligence', texte: 'Integrating AI into your organisation in an ethical, strategic and effective way.', points: ['Introduction to AI for decision-makers', 'Generative AI tools for productivity', 'AI applied to HR and marketing'] },
      { titre: 'Project management & performance', texte: 'Running your projects with agility and maximising value creation.', points: ['Agile methods (Scrum, Kanban)', 'Managing AI projects', 'Value-based project management'] },
    ],
  },

  pourquoi: {
    eyebrow: 'Why CRF Perfection',
    titre: ['More than a firm, a ', 'growth', ' partner'],
    items: [
      { titre: 'Field expertise', texte: 'Our trainers are practising consultants who face real-world challenges.' },
      { titre: 'Tailored approach', texte: 'Every programme is designed around your specific challenges.' },
      { titre: 'Market insight', texte: 'Our courses are aligned with the skills that are actually in demand.' },
      { titre: 'Monitored results', texte: 'Personalised follow-up and support to measure the impact of each engagement.' },
    ],
    publicTitre: 'Who is it for?',
    public: [
      { titre: 'Executives', texte: 'Strategic vision and transformation' },
      { titre: 'Managers', texte: 'Management and leadership skills' },
      { titre: 'Project teams', texte: 'Agile methods and collaboration' },
      { titre: 'Employees', texte: 'Operational skills development' },
    ],
  },

  ports: {
    eyebrow: 'Port division · 2027 catalogue',
    titre: ['A dedicated division for ', 'African ports', ''],
    lead: (n: number) => `Port management, AI, cybersecurity and digitalisation: ${n} courses in 2027, including the COPAF series (C1 to C9) and the tailored programmes (B1 to B6).`,
    colonnes: ['Code', 'Title', 'Duration', 'Venue and dates', 'Fee'],
    groupeT: 'Open catalogue · one course per decision-making profile',
    groupeW: 'Webinars · two one-day modules',
    note: 'Fees per participant, accommodation not included.',
    fiche: 'Course sheet',
    voirTout: 'See the full 2027 catalogue',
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
    citation: 'I invite executive management to treat skills development as a strategic investment in its own right, on a par with physical infrastructure.',
    signature: 'Dr William Odah',
    fonction: 'Director General, CRF Perfection',
    lire: 'Read the editorial',
  },

  final: {
    titre: ['Invest in people, reap ', 'performance', ''],
    lead: 'Training, advisory or research: tell us what you need and we will design a tailored proposal with you.',
    projet: 'Let’s talk about your project',
    devis: 'Request a quote',
  },
};

export const ACCUEIL: Record<Lang, typeof fr> = { fr, en };
