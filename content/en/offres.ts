/** English versions of the four offers and their sections (content/offres.ts). Same ids (anchors). */
import { OFFRES, THEMES, METHODOLOGIE_ETUDES, type Offre, type Section, type Theme, type Bloc } from '../offres';

type T = { titre: string; intro: string; blocs?: Bloc[]; court?: string };

const SECTIONS_EN: Record<string, T> = {
  // Training themes
  'surete-securite-portuaires': { titre: 'Port safety and security', court: 'Port security',
    intro: 'Port security protects facilities, vessels, goods and people against malicious acts: access control, surveillance of sensitive areas, detection of abnormal situations and coordination with the port’s other stakeholders. Our courses help security managers adopt new tools, such as AI-based detection, without suffering their limitations.' },
  cybersecurite: { titre: 'Cybersecurity and cyber-resilience', court: 'Cybersecurity',
    intro: 'Cyber incidents have become trade disruptions. Our courses prepare management and technical teams to prevent attacks, manage the crisis and ensure business continuity, including on the port’s industrial systems (cranes, gantries, TOS).',
    blocs: [{ titre: 'Also on the programme', points: ['Cloud computing and cybersecurity'] }] },
  'ia-transformation-numerique': { titre: 'Artificial intelligence and digital transformation', court: 'AI and digital',
    intro: 'Integrate AI ethically, strategically and effectively into your organisation. Our programmes on digital projects, data and AI are designed to steer digital transformation, from maturity assessment to data governance.',
    blocs: [
      { titre: 'Artificial intelligence', points: ['Introduction to AI for decision-makers', 'Generative AI tools for productivity', 'AI applied to HR and marketing', 'Artificial intelligence project manager', 'Intelligent automation', 'AI ethics and governance'] },
      { titre: 'Digital transformation', points: ['Digitalisation of business processes', 'Collaborative and productivity tools', 'Digital project management'] },
    ] },
  'marketing-communication': { titre: 'Digital marketing and communication', court: 'Marketing and communication',
    intro: 'Master digital marketing to promote and sell your organisation’s offer, and communicate with impact to your customers and partners.',
    blocs: [{ titre: 'What our programmes cover', points: ['Digital marketing & sales (SEO/SEA, CRM, automation)', 'Building a digital marketing plan in 9 steps', 'Communication and influence'] }] },
  'management-leadership-rh': { titre: 'Management, leadership and human resources', court: 'Management and HR',
    intro: 'Turn the HR function into a true strategic partner for growth. Tomorrow’s manager is a leader-coach, able to handle complexity, uncertainty and hybrid teams: technical skills must go hand in hand with soft skills.',
    blocs: [
      { titre: 'Human resources', points: ['Digitalisation and optimisation of HR processes (HR Tech)', 'Talent acquisition, development and retention', 'Employee relations and labour law'] },
      { titre: 'Leadership and management', points: ['Transformational leadership', 'Managing hybrid teams', 'Change management'] },
      { titre: 'Soft skills', points: ['Emotional intelligence', 'Complex problem solving', 'Creativity and innovation', 'Stress management and resilience'] },
    ] },
  'gestion-projets-performance': { titre: 'Project management and performance', court: 'Projects and performance',
    intro: 'Run your projects with agility and maximise value creation: from agile methods to the investment case, through to setting up joint projects and managing performance contracts.',
    blocs: [{ titre: 'What our programmes cover', points: ['Agile methods (Scrum, Kanban)', 'Managing AI projects', 'IT transformation and digital projects', 'Value-driven project management (ROI)'] }] },
  'operations-logistique-durable': { titre: 'Port operations, logistics and sustainable development', court: 'Operations and logistics',
    intro: 'Running a digitalised port, preparing the commissioning of new infrastructure, connecting the port to its hinterland and reducing its carbon footprint: these courses deal with the day-to-day running and development of the port.' },

  // Advisory
  'strategie-developpement': { titre: 'Strategy and development',
    intro: 'Develop a clear strategic vision and concrete action plans to accelerate your growth and competitiveness, then define and roll out effective commercial strategies to win new markets.',
    blocs: [
      { titre: 'Corporate strategy', points: ['Strategic assessment', 'Business plan', 'Roadmap', 'Development of tailor-made growth strategies'] },
      { titre: 'Business development', points: ['Commercial strategy', 'Market expansion', 'Sales performance'] },
    ] },
  'transformation-organisationnelle-numerique': { titre: 'Organisational and digital transformation',
    intro: 'Optimise your processes and restructure your organisation for maximum operational efficiency, and support your digital and organisational transformation.',
    blocs: [{ points: ['Company structuring and process optimisation', 'Restructuring', 'Change management and people support'] }] },
  'gouvernance-conformite-risques': { titre: 'Governance, compliance and risk management',
    intro: 'Strengthen your governance and ensure regulatory compliance for optimal management.',
    blocs: [{ points: ['Governance framework', 'Regulatory compliance', 'Risk management'] }] },
  'accompagnement-institutionnel': { titre: 'Institutional support',
    intro: 'Strategic support for public organisations in their digital transformation and administrative modernisation processes.' },
  'diagnostic-maturite': { titre: 'Maturity assessment (AI, digital, data security)',
    intro: 'Tailor-made support, digital maturity audits and organisational assessments of port ecosystems.',
    blocs: [
      { texte: 'In 2027, CRF Perfection is setting up an engineering and advisory unit dedicated to on-site assessment missions: digital maturity assessment, cyber-resilience audit, optimisation of logistics processes and data governance.' },
      { titre: 'Objective', texte: 'Be a leading strategic advisory firm, able to identify operational vulnerabilities and recommend solutions with a high return on investment.' },
    ] },
  'business-therapie': { titre: 'Business Therapy: the company assessment',
    intro: 'Business Therapy is a company assessment. It examines the organisation as a whole (strategy, operations, management, performance) to understand what is holding back its growth and to identify ways to improve. It is aimed at leaders of companies and organisations who want to step back and take stock of their situation. It differs from the maturity assessment, which focuses on AI, digital and data.',
    blocs: [{ titre: 'The programme', texte: 'Strategic workshops dedicated to performance, leadership and organisational transformation.', points: ['Organisational performance', 'Transformational leadership', 'Corporate strategy', 'Tailor-made support'] }] },

  // Studies
  'etudes-de-marche': { titre: 'Market studies', intro: 'In-depth analyses of the trends, opportunities and dynamics of your sector for informed decisions.',
    blocs: [{ points: ['Competitive analysis', 'Market segmentation', 'Sector forecasts'] }] },
  'enquetes-sectorielles': { titre: 'Sector surveys', intro: 'Collection of primary data from your target groups for a detailed understanding of their needs and behaviour.',
    blocs: [{ points: ['Customised questionnaires', 'Rigorous sampling', 'Statistical analysis'] }] },
  'analyses-socio-economiques': { titre: 'Socio-economic analyses', intro: 'Assessment of social and economic impacts to guide your development projects and investments.',
    blocs: [{ points: ['Impact analysis', 'Feasibility studies', 'Project evaluation'] }] },
  'veille-strategique': { titre: 'Strategic intelligence', intro: 'Continuous monitoring of your environment to anticipate change and seize opportunities.',
    blocs: [{ points: ['Market intelligence', 'Competitor monitoring', 'Risk analysis'] }] },
  publications: { titre: 'Publications', intro: '' },

  // Events
  copaf: { titre: 'COPAF, the Conference of African Ports', intro: '' },
  webinaires: { titre: 'Webinars', intro: 'Two one-day online modules for general, commercial and operations management.' },
};

const OFFRES_EN: Record<Offre['cle'], { titre: string; verbe: string; court: string; resume: string }> = {
  formations: { titre: 'Training', verbe: 'We train', court: 'Training',
    resume: 'Structured, results-oriented programmes to build the skills of your teams, managers and executives for the long term: 22 courses in the 2027 catalogue, inter-company or tailor-made.' },
  conseil: { titre: 'Advisory and support', verbe: 'We advise', court: 'Advisory',
    resume: 'Analyses, assessments and roadmaps to make informed decisions and transform your organisation.' },
  etudes: { titre: 'Studies and research', verbe: 'We study', court: 'Studies',
    resume: 'Rigorous analyses and reliable data to inform your strategic decisions and secure your investments.' },
  evenements: { titre: 'Conferences and events', verbe: 'We convene', court: 'Events',
    resume: 'Events that bring together decision-makers and experts, such as the Conference of African Ports (COPAF), and one-day webinars.' },
};

const section = <S extends Section>(s: S): S => ({ ...s, ...(SECTIONS_EN[s.id] ?? {}) });

export const THEMES_EN: Theme[] = THEMES.map((t) => section(t));
export const OFFRES_EN_LISTE: Offre[] = OFFRES.map((o) => ({
  ...o, ...OFFRES_EN[o.cle],
  sections: o.cle === 'formations' ? THEMES_EN : o.sections.map(section),
}));

export const METHODOLOGIE_ETUDES_EN: typeof METHODOLOGIE_ETUDES = [
  { titre: 'Scoping and data collection', texte: 'Definition of objectives and rigorous data gathering.' },
  { titre: 'Analysis and recommendations', texte: 'Statistical processing and directly applicable recommendations.' },
];
