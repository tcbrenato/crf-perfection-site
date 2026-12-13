/**
 * Textes de la page d'accueil, FR et EN.
 * Sources FR : ancien site crfperfection.pro (captures, voir content/ancien-site.md), Word et PDF V3 du catalogue 2027.
 * Aucun chiffre, témoignage ou certification non prouvés. Traductions EN à valider (docs/QUESTIONS.md).
 */
import type { Lang } from '@/i18n/routes';

const fr = {
  seo: {
    title: 'CRF Perfection : former, conseiller et réunir les acteurs des ports africains',
    description: 'CRF Perfection accompagne les ports et les institutions dans leur montée en compétences et leur transformation : formation, conseil, études et conférences.',
  },
  metiers: 'Formation · Conseil · Études · Conférences',
  titre: ['Former, conseiller et réunir les acteurs des ', 'ports africains', '.'],
  chapo: 'CRF Perfection accompagne les ports et les institutions dans leur montée en compétences et leur transformation : formation, conseil, études et conférences.',
  ctaServices: 'Voir nos offres',
  ctaProjet: 'Demander une proposition',
  motDg: { etiquette: 'Le mot du DG', ouvrir: 'Lire le mot du Directeur Général', bouton: 'Lire le mot du DG', fermer: 'Fermer', note: '' },
  faisons: {
    eyebrow: 'Nos offres',
    titre: ['Ce que nous faisons ', 'réellement', ''],
    items: [
      { verbe: 'Nous formons', titre: 'Formations', cle: 'formations', texte: '22 formations au catalogue 2027, en inter-entreprises, en ligne ou sur mesure : sûreté, cybersécurité, IA, management, projets et opérations portuaires.' },
      { verbe: 'Nous conseillons', titre: 'Conseil et accompagnement', cle: 'conseil', texte: 'Stratégie, transformation organisationnelle et numérique, gouvernance et risques, diagnostic de maturité et diagnostic d’entreprise.' },
      { verbe: 'Nous réunissons', titre: 'Conférences et événements', cle: 'evenements', texte: 'La Conférence des Ports Africains (COPAF) : 1ʳᵉ édition en 2026 à Casablanca, 5 autorités portuaires de 4 pays ; 2ᵉ édition en 2027 en partenariat avec la PMAESA.' },
      { verbe: 'Nous étudions', titre: 'Études et recherche', cle: 'etudes', texte: 'Études de marché, enquêtes sectorielles, analyses socio-économiques et veille stratégique pour éclairer vos décisions.' },
    ],
    lien: 'Voir l’offre',
  },
  slogan: 'Former. Conseiller. Faire rayonner.',
  heroAlt: 'Séance de travail autour d’une table de réunion lors de la COPAF 2026 à Casablanca',
  heroPhotos: [
    { nom: 'copaf26-jour3-immersion-049', alt: 'Séance de travail autour d’une table de réunion lors de la COPAF 2026 à Casablanca' },
    { nom: 'copaf26-jour1-078', alt: 'Salle de conférence de la COPAF 2026 pendant une présentation' },
    { nom: 'copaf26-jour3-immersion-097', alt: 'Le port de Casablanca, visité lors de la journée d’immersion de la COPAF 2026' },
  ],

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
    lead: (n: number) => `Management portuaire, IA, cybersécurité et digitalisation : ${n} formations en 2027, en trois axes : formations phares sous forme de mini-conférences, formations ciblées (B1 à B6) et autres formations (série C).`,
    colonnes: ['Code', 'Intitulé', 'Durée', 'Lieu et dates', 'Coût'],
    groupeT: 'Axe 1 · Formations phares (mini-conférences)',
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
      { code: 'ng', pays: 'Nigéria', detail: 'NPA', ports: ['npa'] }, { code: 'sl', pays: 'Sierra Leone', detail: 'Autorité portuaire', ports: ['slpa'] },
      { code: 'ci', pays: 'Côte d’Ivoire', detail: 'Abidjan · San Pedro', ports: ['abidjan', 'san-pedro'] }, { code: 'tg', pays: 'Togo', detail: 'Lomé', ports: ['lome'] },
      { code: 'ma', pays: 'Maroc', detail: 'Pays hôte', ports: ['casablanca'] },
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
    devis: 'Demander une proposition',
  },
};

const en: typeof fr = {
  seo: {
    title: 'CRF Perfection: training, advising and bringing together Africa’s port stakeholders',
    description: 'CRF Perfection supports ports and institutions in building skills and driving transformation: training, advisory, studies and conferences.',
  },
  metiers: 'Training · Advisory · Studies · Conferences',
  titre: ['Training, advising and bringing together ', 'Africa’s port', ' stakeholders.'],
  chapo: 'CRF Perfection supports ports and institutions in building skills and driving transformation: training, advisory, studies and conferences.',
  ctaServices: 'See what we offer',
  ctaProjet: 'Request a proposal',
  motDg: { etiquette: 'A word from the Director General', ouvrir: 'Read the Director General’s message', bouton: 'A word from the DG', fermer: 'Close', note: 'The full editorial is currently available in French.' },
  faisons: {
    eyebrow: 'What we offer',
    titre: ['What we ', 'actually', ' do'],
    items: [
      { verbe: 'We train', titre: 'Training', cle: 'formations', texte: '22 courses in the 2027 catalogue, open, online or tailored: security, cybersecurity, AI, management, projects and port operations.' },
      { verbe: 'We advise', titre: 'Advisory and support', cle: 'conseil', texte: 'Strategy, organisational and digital transformation, governance and risk, maturity assessment and business diagnosis.' },
      { verbe: 'We convene', titre: 'Conferences and events', cle: 'evenements', texte: 'The Conference of African Ports (COPAF): 1st edition in 2026 in Casablanca, 5 port authorities from 4 countries; 2nd edition in 2027 in partnership with PMAESA.' },
      { verbe: 'We study', titre: 'Studies and research', cle: 'etudes', texte: 'Market studies, sector surveys, socio-economic analyses and strategic intelligence to inform your decisions.' },
    ],
    lien: 'See the offer',
  },
  slogan: 'Train. Advise. Inspire.',
  heroAlt: 'Working session around a meeting table during COPAF 2026 in Casablanca',
  heroPhotos: [
    { nom: 'copaf26-jour3-immersion-049', alt: 'Working session around a meeting table at COPAF 2026 in Casablanca' },
    { nom: 'copaf26-jour1-078', alt: 'COPAF 2026 conference room during a presentation' },
    { nom: 'copaf26-jour3-immersion-097', alt: 'The port of Casablanca, visited during the COPAF 2026 immersion day' },
  ],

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
    lead: (n: number) => `Port management, AI, cybersecurity and digitalisation: ${n} courses in 2027, in three tracks: flagship courses as mini-conferences, targeted courses (B1 to B6) and other courses (C series).`,
    colonnes: ['Code', 'Title', 'Duration', 'Venue and dates', 'Fee'],
    groupeT: 'Track 1 · Flagship courses (mini-conferences)',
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
      { code: 'ng', pays: 'Nigeria', detail: 'NPA', ports: ['npa'] }, { code: 'sl', pays: 'Sierra Leone', detail: 'Port authority', ports: ['slpa'] },
      { code: 'ci', pays: 'Côte d’Ivoire', detail: 'Abidjan · San Pedro', ports: ['abidjan', 'san-pedro'] }, { code: 'tg', pays: 'Togo', detail: 'Lomé', ports: ['lome'] },
      { code: 'ma', pays: 'Morocco', detail: 'Host country', ports: ['casablanca'] },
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
    devis: 'Request a proposal',
  },
};

export const ACCUEIL: Record<Lang, typeof fr> = { fr, en };
