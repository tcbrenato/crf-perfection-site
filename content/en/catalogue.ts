/**
 * English version of the 2027 catalogue: families, filters, context (Word Parts 2 and 3) and the
 * `formationsEn` list (each course with its translated fields). Faithful translation, no data added.
 */
import { FORMATIONS, SURCHARGES, type Famille, type Formation, type Profil, type Format, type Session } from '../catalogue';
import { FORMATIONS_EN } from './formations';
import { FICHES_EN } from './fiches';

export const FAMILLES_EN: Record<Famille, { nom: string; court: string; intro: string; detail?: string }> = {
  T: {
    nom: 'Track 1 · Mini-COPAF courses', court: 'Track 1 · Mini-COPAF', intro: 'Courses in a mini-COPAF format, on fixed dates.',
    detail: 'The T courses of the 2027 catalogue, and the courses of the AGPAOC 2027 programme delivered by CRF Perfection.',
  },
  W: { nom: 'Webinar modules', court: 'Webinars W', intro: 'Two one-day webinar modules.' },
  C: {
    nom: 'Track 2 · Flagship courses', court: 'Track 2 · Flagship', intro: 'Our flagship courses, stemming from COPAF 2026.',
    detail: 'Each programme builds on a COPAF 2026 session: maturity assessment, ROI, data governance, port calls, security, industrial cybersecurity, community system, cooperation.',
  },
  B: {
    nom: 'Track 3 · Customised courses', court: 'Track 3 · Customised', intro: 'Courses requested by organisations, companies or institutions themselves.',
    detail: 'CRF Perfection travels to the organisation, including in another country. The programmes below address projects that African ports announce publicly: deep-water port, concessions, modernisation, dry ports, digital flows, decarbonisation.',
  },
};

export const PROFILS_EN: Record<Profil, string> = {
  dg: 'General management & Board',
  dsi: 'IT & digital',
  commercial: 'Sales & marketing',
  drh: 'Human resources',
  exploitation: 'Operations & other managers',
};

export const FORMATS_EN: Record<Format, string> = {
  presentiel: 'In person',
  'en-ligne': 'Online',
  'in-house': 'In-house (on site)',
};

const LIEUX_EN: Record<string, string> = {
  'Dubaï': 'Dubai', Tanger: 'Tangier', 'En ligne': 'Online', Webinaire: 'Webinar', 'Émirats arabes unis': 'United Arab Emirates',
  Maroc: 'Morocco', 'Sénégal': 'Senegal', Tanzanie: 'Tanzania', Kenya: 'Kenya', Togo: 'Togo',
};
export const lieuEn = (v: string) => LIEUX_EN[v] ?? v;
const sessionEn = (s: Session): Session => ({ ...s, ville: lieuEn(s.ville), pays: lieuEn(s.pays) });

/** Course added from the admin panel: English fields typed there (French ones when left empty). */
function ficheAjouteeEn(code: string) {
  const x = SURCHARGES[code];
  if (!x?.ajoutee) return undefined;
  return {
    objectif: x.objectif_en || x.objectif || null, format: x.format_en || x.format || null, public: x.public_cible_en || x.public_cible || null,
    prerequis: x.prerequis_en || x.prerequis || null, contenu: (x.contenu_en?.length ? x.contenu_en : x.contenu ?? []).filter((l) => l.trim()),
  };
}

/** Courses with English fields (titles, target groups, practical details, full sheets). */
export const FORMATIONS_EN_LISTE: Formation[] = FORMATIONS.map((f) => {
  const c = FORMATIONS_EN[f.code];
  const d = FICHES_EN[f.code] ?? ficheAjouteeEn(f.code);
  return {
    ...f,
    ...(d ?? {}),
    ...(c ? { intitule: c.intitule, cible: c.cible, duree: c.duree, lieu: c.lieu, periode: c.periode, cout: c.cout, annonce: c.annonce ?? null, cadre: c.cadre ?? null } : {}),
    contenu: d?.contenu ?? f.contenu,
    sessions: f.sessions.map(sessionEn),
  };
});

export const MOIS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const ENJEUX_2027_EN = [
  { titre: 'Unstable shipping routes', codes: ['T1', 'T3', 'W1'],
    texte: 'August 2026: about 1.68 million TEU through Suez, i.e. +184% year on year but −74% compared with August 2023. A reversible return since the conflict with Iran (28 February 2026). Impact: repositioning the port.' },
  { titre: 'Decarbonisation', codes: ['T1', 'W2'],
    texte: 'The IMO net-zero framework has not been adopted; an adoption meeting is scheduled for December 2026. Impact: anticipating investments.' },
  { titre: 'Cybercrime', codes: ['T2', 'T4'],
    texte: 'At COPAF 2026, the Managing Director of the NPA (Nigeria) presented cyber incidents as trade disruptions. Precedent: Transnet, force majeure in July 2021. Impact: a terminal shutdown is a matter for general management.' },
  { titre: 'Artificial intelligence', codes: ['T1', 'T3', 'T5'],
    texte: 'Traffic forecasting, port call planning, predictive maintenance: a topic for general management. Impact: measured use cases.' },
  { titre: 'Intra-African trade', codes: ['T3', 'T4'],
    texte: 'Afreximbank forecasts +10% in 2026, to USD 230 billion, in an optimistic scenario. Impact: a structured digital offer and customer relationship.' },
  { titre: 'New capacity', codes: ['T1', 'W1'],
    texte: 'Nador West Med announced for the end of 2026, Dakhla Atlantique for 2028. Impact: clarifying one’s positioning.' },
];

export const PROJETS_PUBLICS_EN = [
  { projet: 'Lekki deep-water port ($1.5bn)', pays: 'Nigeria', codes: ['B1', 'B2'] },
  { projet: 'Apapa and Tin Can Island; APM Terminals Apapa ($600m)', pays: 'Nigeria', codes: ['B2', 'B3', 'B5'] },
  { projet: 'Tema port project ($1.5bn)', pays: 'Ghana', codes: ['B1', 'B3'] },
  { projet: 'Ndayane ($1.2bn) and Dakar repositioning plan 2025-2029', pays: 'Senegal', codes: ['B1', 'B2', 'B4', 'B5'] },
  { projet: 'San Pedro port extension ($2bn)', pays: "Côte d'Ivoire", codes: ['B1', 'B4'] },
  { projet: 'Simandou-Morebaya ($20bn)', pays: 'Guinea', codes: ['B1', 'B2'] },
  { projet: 'Nador West Med (opening announced for the end of 2026)', pays: 'Morocco', codes: ['B1', 'B6'] },
];

export const DEMARCHE_EN = [
  { titre: 'Scoping', texte: 'Interview with management: project, timetable, teams involved.' },
  { titre: 'Assessment', texte: 'Activity 2 mission: maturity, risks, skills needs.' },
  { titre: 'Co-design', texte: 'Choice of C and B programmes, adapted to the port’s data and contracts.' },
  { titre: 'Delivery', texte: 'Sessions on site or in immersion, with exercises on real cases.' },
  { titre: 'Measurement', texte: 'Certificate, deliverables handed over and follow-up of the agreed indicators.' },
];

export const PARTIE3_EN = {
  difference: 'The catalogue addresses decision-making profiles. These programmes address a specific topic, often with mixed teams and the port’s own data.',
  livraison: 'Inter-company for the COPAF series, in-house for the port project series. Each port starts with a preliminary assessment (Activity 2). Venues, periods and costs: see each course sheet and the provisional calendar.',
};

export const CALENDRIER_RAISONS_EN = [
  { periode: '25 March', lieu: 'Online', sessions: 'W1 (webinar)', raison: 'After Eid al-Fitr (9–10 March): opens registrations for Dubai.' },
  { periode: '12–13 April', lieu: 'Dubai (United Arab Emirates)', sessions: 'T1 · Directors general & Board', raison: 'After Ramadan and Easter; before the Dakar congress (27–29 April) and Eid al-Adha (15–18 May).' },
  { periode: '4–6 May', lieu: 'Dakar (Senegal)', sessions: 'T3 · Sales and marketing directors', raison: 'Just after the ports and logistics congress (27–29 April); before Tabaski; dry season.' },
  { periode: 'June & July', lieu: 'Online & Morocco (Casablanca) for T2', sessions: 'W2 (webinar); T2 (22–23 July) · IT directors', raison: 'Budget closing in East Africa and AFCON 2027 (19 June–17 July): online format for the webinar and T2 held just after AFCON.' },
  { periode: '13–21 Sept.', lieu: 'Morocco (Tangier, then Casablanca)', sessions: 'T5, Tangier (13–15); T4 (20–21) · HR directors', raison: 'Back to work, outside the August holidays; Tanger Med as a site visit.' },
  { periode: '27 Sept.–1 Oct.', lieu: 'Kenya (Mombasa)', sessions: 'C4, C6 (27–29), C5 (30 Sept.–1 Oct.) · Technical managers', raison: 'Dry season, after AFCON 2027; home of the PMAESA secretariat.' },
  { periode: '18–22 Oct.', lieu: 'Dar es Salaam (Tanzania)', sessions: 'C1, C3 (18–19), C2, C8 (20–22) · Steering teams', raison: 'Before the short rains; to be aligned with the PMAESA 2027 forum (dates not published).' },
  { periode: '8–9 Nov.', lieu: 'Dubai (United Arab Emirates)', sessions: 'C9 · Directors general', raison: 'Favourable climate; second meeting of the year for directors general.' },
  { periode: '6–7 Dec.', lieu: 'Zanzibar (Tanzania)', sessions: 'C7 · Port community (residential)', raison: 'Dry season; before the peak tourist season and the budget closing.' },
];
