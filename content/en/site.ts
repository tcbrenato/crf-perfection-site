/** English versions of the institutional texts (content/site.ts, content/copaf.ts). Faithful translation. */
import { RUBRIQUES, EDITORIAL } from '../site';

export const EN_BREF_EN = [
  { titre: 'Who we are', texte: "An international training, strategic advisory and applied research firm, headquartered in the United States, with offices in Africa (Benin, Côte d'Ivoire, Morocco, Togo)." },
  { titre: 'Our experience', texte: 'More than ten years of large-scale training and executive development, including the first Conference of African Ports (COPAF 2026), held in Casablanca on the African Smart Port.' },
  { titre: 'Our promise', texte: 'A strategic partner for African port authorities: precise, demanding programmes on AI, cybersecurity, port management and the digitalisation of port management processes.' },
];

const R_EN = {
  1: {
    titre: 'International conference and technical immersion', court: 'International conference',
    resume: 'COPAF 2027 in partnership with PMAESA: executive panels and technical immersion.',
    intitule: 'Organisation of the 2nd Conference of African Ports (COPAF 2027), in partnership with PMAESA (Port Management Association of Eastern and Southern Africa).',
    description: 'Building on the success of COPAF 2026 in Casablanca, CRF Perfection strengthens its role as a catalyst for inter-regional port dialogue. By joining forces with PMAESA, the 2027 edition builds a bridge between the port authorities of West, Central, East and Southern Africa. It combines high-level executive panels and technical immersion workshops: Smart Port governance, cybersecurity of critical infrastructure, AI and cross-border trade facilitation.',
    objectif: 'Position CRF Perfection as Africa’s leader in strategic thinking and executive networking for ports, extending its footprint to East and Southern Africa.',
  },
  2: {
    titre: 'Assessment missions and strategic advisory', court: 'Assessment and strategic advisory',
    resume: 'Digital maturity audits and assessments of port ecosystems.',
    intitule: 'Tailor-made support, digital maturity audits and organisational assessments of port ecosystems.',
    description: 'In 2027, CRF Perfection is setting up an engineering and advisory unit dedicated to on-site assessment missions: digital maturity assessment, cyber-resilience audit, optimisation of logistics processes and data governance. Each mission leads to an operational roadmap and a transformation plan adapted to the partner port.',
    objectif: 'Be a leading strategic advisory firm, able to identify operational vulnerabilities and recommend solutions with a high return on investment.',
  },
  3: {
    titre: 'Customised, tailor-made training (in-house)', court: 'Tailor-made training (in-house)',
    resume: 'Closed programmes built on each port’s assessment and project management.',
    intitule: 'Tailor-made capacity-building programme and support for ports’ internal transformations.',
    description: 'CRF Perfection designs and delivers closed programmes, directly within port authorities or at dedicated immersion sites. The courses are shaped by a preliminary needs assessment and are aimed at established teams: management committees, IT and cybersecurity teams, operational departments.',
    objectif: 'Offer maximum flexibility to port executives, guarantee a direct impact on team performance and secure multi-year support contracts.',
  },
  4: {
    titre: '“À la carte” and inter-company catalogue', court: 'À la carte catalogue (inter-company)',
    resume: 'Cutting-edge modules in AI, cybersecurity, port management by decision-making profile and digitalisation of port operational processes.',
    intitule: 'Roll-out of the 2027 Executive Catalogue: cutting-edge modules in AI, cybersecurity and port management.',
    description: 'Drawing on more than ten years of experience in large-scale training and executive development, CRF Perfection publishes its specialised 2027 catalogue, structured by decision-making profile: directors general, sales and marketing directors, human resources directors, other managers. AI applied to terminals, cyber-risk management and transformation leadership run across all of them.',
    objectif: 'Ensure a steady flow of academic and technical activities, maintain an ongoing upskilling offer for the African port ecosystem and meet managers’ individual development needs.',
  },
} as const;

export const RUBRIQUES_EN = RUBRIQUES.map((r) => ({ ...r, ...R_EN[r.num] }));

export const EDITORIAL_EN = {
  ...EDITORIAL,
  surtitre: 'Editorial · A word from the Director General',
  titre: ['Skills are a port’s most ', 'valuable', ' infrastructure'] as const,
  salutation: 'Dear partners, dear port leaders,',
  paragraphes: [
    'African ports operate in a demanding environment. The instability of shipping routes, the decarbonisation imperative driven by the IMO framework, rising cyber threats to logistics chains and the growth of artificial intelligence in port call planning, maintenance and customer relations are reshaping our professions. At the same time, the roll-out of the AfCFTA and the opening of new infrastructure are intensifying competition between platforms.',
    'Faced with these changes, investment in equipment and technology is not enough. An automated terminal, a Port Community System or a monitoring centre only creates lasting value if teams know how to run it, secure it and develop it. Skills are a port’s most valuable infrastructure.',
    'This conviction guides CRF Perfection. For more than ten years, we have supported the growth of managers and organisations. The first Conference of African Ports (COPAF 2026), held in Casablanca on the theme of the Smart African Port, confirmed the urgent need for operational solutions designed for the realities of our ports. This 2027 catalogue provides a structured response.',
    'It is built around five learning paths adapted to five levels of responsibility — from general management to operational teams — complemented by two cross-cutting modules and fifteen specialised programmes. Nine of them follow directly from the work of COPAF, while six target major projects: commissioning, concessions, modernisation, dry ports, digital fluidity and green ports. Each course draws on your data, your contracts and your operational priorities, with a clear objective: to produce a deliverable that can be put into action as soon as participants return to their port.',
    'I invite general management teams to treat skills development as a strategic investment in its own right, on a par with physical infrastructure. Training upstream always costs less than correcting afterwards; above all, well-prepared teams strengthen the port’s security, performance, attractiveness and credibility with its customers.',
    'Our teams remain at your disposal to carry out a preliminary assessment and design with you the most relevant programmes. We will also be pleased to continue these discussions at the managers’ session in Dubai in 2027.',
  ],
  fonction: 'Director General, CRF Perfection',
  photos: [
    { nom: 'dg-photo-1', alt: 'The Director General of CRF Perfection, Dr William Odah, with participants' },
    { nom: 'dg-photo-2', alt: 'The Director General of CRF Perfection, Dr William Odah, with dignitaries' },
    { nom: 'dg-photo-3', alt: 'Speaker at COPAF 2026, during the day devoted to artificial intelligence in ports' },
  ],
};

export const COPAF_2026_EN = {
  surtitre: 'COPAF 2026 · 19–21 October · Casablanca',
  titre: ['African Smart Port: ', 'AI', ' and cybersecurity'] as const,
  dates: '19–21 October 2026',
  ville: 'Casablanca (Morocco)',
  points: [
    '2 days of conference + 1 day of immersion at the Port of Casablanca',
    'Français / English · interpreting',
    'Under the aegis of PMAWCA (AGPAOC)',
  ],
  participants: [
    { pays: 'Nigeria', detail: 'NPA' },
    { pays: 'Sierra Leone', detail: 'Port authority' },
    { pays: 'Côte d’Ivoire', detail: 'Abidjan · San Pedro' },
    { pays: 'Togo', detail: 'Lomé' },
    { pays: 'Morocco', detail: 'Host country' },
  ],
  bilan: '5 port authorities, 4 countries',
};

export const COPAF_2027_EN = {
  annonce: 'See you at COPAF 2027, the 2nd edition, in partnership with PMAESA: executive panels and technical immersion.',
  partenaire: 'PMAESA (Port Management Association of Eastern and Southern Africa)',
};
