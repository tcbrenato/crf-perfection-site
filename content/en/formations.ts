/**
 * Champs courts des formations en anglais (traduction fidèle du Word / PDF V3 ; aucune donnée ajoutée).
 * Les fiches complètes (enjeux, compétences, contenu…) seront traduites avec la page Catalogue.
 */
import surcharges from '../catalogue/surcharges.json';

export interface FormationEN { intitule: string; cible: string; duree: string; lieu: string; periode: string; cout: string; annonce?: string | null; cadre?: string | null }

const jours = (n: number) => `${n} day${n > 1 ? 's' : ''}`;
const parPart = (m: string) => `${m} per participant`;
const surDemande = 'On request';
const sur_site = 'On site, at the beneficiary port';
const aConvenir = 'To be agreed after the preliminary assessment';
const surDevis = 'Quotation after preliminary assessment';

export const FORMATIONS_EN: Record<string, FormationEN> = {
  T1: { intitule: 'Steering a technology-driven port: strategy, governance, data, AI and performance', cible: 'Directors General, Board & other managers', duree: jours(2), lieu: 'Dubai (United Arab Emirates)', periode: '12–13 April 2027', cout: 'DG: €5,000 · Others: €4,000' },
  T2: { intitule: 'Port cyber-resilience: prevent, manage the crisis, ensure continuity', cible: 'IT & Digital Directors', duree: jours(2), lieu: 'Casablanca (Morocco)', periode: '22–23 July 2027', cout: parPart('€4,000') },
  T3: { intitule: 'Port marketing and commercial attractiveness in the age of AI', cible: 'Sales and marketing directors', duree: jours(3), lieu: 'Dakar (Senegal)', periode: '4–6 May 2027', cout: parPart('€4,000') },
  T4: { intitule: 'Port talent and jobs in the face of AI and automation', cible: 'Human resources directors', duree: jours(2), lieu: 'Casablanca (Morocco)', periode: '20–21 September 2027', cout: parPart('€4,000') },
  T5: { intitule: 'Running a digitalised port: data, AI and performance', cible: 'Other managers', duree: jours(3), lieu: 'Tangier (Morocco)', periode: '13–15 September 2027', cout: parPart('€4,000') },
  W1: { intitule: 'Shipping routes, geopolitical risks and hub strategy', cible: 'Directors general and sales directors', duree: jours(1), lieu: 'Online (webinar)', periode: '25 March 2027', cout: parPart('€2,000') },
  W2: { intitule: 'Decarbonisation and IMO compliance: getting ready', cible: 'Directors general and operations managers', duree: jours(1), lieu: 'Online (webinar)', periode: 'June 2027', cout: parPart('€2,000') },
  C1: { intitule: 'Digital maturity assessment of a port: method, scoring and roadmap', cible: 'Steering teams', duree: jours(2), lieu: 'Dar es Salaam (Tanzania)', periode: '18–19 October 2027', cout: surDemande },
  C2: { intitule: 'Business case and ROI of a port technology project', cible: 'Steering teams', duree: jours(2), lieu: 'Dar es Salaam (Tanzania)', periode: '20–21 October 2027', cout: surDemande },
  C3: { intitule: 'Port data governance: sovereignty, quality and sharing', cible: 'Steering teams', duree: jours(2), lieu: 'Dar es Salaam (Tanzania)', periode: '18–19 October 2027', cout: surDemande },
  C4: { intitule: 'AI applied to port calls: forecasting ETAs and planning marine services', cible: 'Technical managers', duree: jours(3), lieu: 'Mombasa (Kenya)', periode: '27–29 September 2027', cout: surDemande },
  C5: { intitule: 'AI-enhanced port security: anomaly detection and video analytics', cible: 'Technical managers', duree: jours(2), lieu: 'Mombasa (Kenya)', periode: '30 September – 1 October 2027', cout: surDemande },
  C6: { intitule: 'Cybersecurity of port industrial systems: cranes, gantries, TOS', cible: 'Technical managers', duree: jours(3), lieu: 'Mombasa (Kenya)', periode: '27–29 September 2027', cout: surDemande },
  C7: { intitule: 'Community cyber-exercise: simulating a crisis with the whole port community', cible: 'Port community', duree: jours(2), lieu: 'Zanzibar (Tanzania)', periode: '6–7 December 2027', cout: surDemande },
  C8: { intitule: 'Port community system and single window: design, govern, interconnect', cible: 'Steering teams', duree: jours(3), lieu: 'Dar es Salaam (Tanzania)', periode: '20–22 October 2027', cout: surDemande },
  C9: { intitule: 'Inter-port cooperation and joint projects in Africa', cible: 'Directors general', duree: jours(2), lieu: 'Dubai (United Arab Emirates)', periode: '8–9 November 2027', cout: surDemande },
  B1: { intitule: 'Preparing the commissioning of a deep-water port', cible: 'Teams of the beneficiary port', duree: `${jours(3)}, on site`, lieu: sur_site, periode: aConvenir, cout: surDevis },
  B2: { intitule: 'Concessions, public-private partnerships and performance contracts', cible: 'Teams of the beneficiary port', duree: `${jours(2)}, on site`, lieu: sur_site, periode: aConvenir, cout: surDevis },
  B3: { intitule: 'Modernising an operating terminal without service disruption', cible: 'Teams of the beneficiary port', duree: `${jours(3)}, on site`, lieu: sur_site, periode: aConvenir, cout: surDevis },
  B4: { intitule: 'Dry ports, logistics zones and rail-road intermodality', cible: 'Teams of the beneficiary port', duree: `${jours(2)}, on site`, lieu: sur_site, periode: aConvenir, cout: surDevis },
  B5: { intitule: 'Truck flows, invoicing and digital manifests', cible: 'Teams of the beneficiary port', duree: `${jours(2)}, on site`, lieu: sur_site, periode: aConvenir, cout: surDevis },
  B6: { intitule: 'Green port: operational decarbonisation plan and shore power', cible: 'Teams of the beneficiary port', duree: `${jours(2)}, on site`, lieu: sur_site, periode: aConvenir, cout: surDevis },
};

// Valeurs saisies dans le panneau d'administration (synchronisées au build) : une valeur vide ne remplace rien.
// Une formation ajoutée depuis le panneau reprend ses champs anglais (ou, à défaut, les champs français).
type SurchargeEN = {
  ajoutee?: boolean; intitule?: string; intitule_en?: string | null; cible?: string | null; cible_en?: string | null; public_cible?: string | null; public_cible_en?: string | null;
  duree?: string | null; duree_en?: string | null; lieu?: string | null; lieu_en?: string | null; periode?: string | null; periode_en?: string | null;
  cout?: string | null; cout_en?: string | null; annonce_en?: string | null; cadre?: string | null; cadre_en?: string | null;
};
for (const [code, x] of Object.entries(surcharges as Record<string, SurchargeEN>)) {
  if (!FORMATIONS_EN[code] && x.ajoutee) {
    FORMATIONS_EN[code] = {
      intitule: x.intitule_en || x.intitule || code, cible: x.cible_en || x.public_cible_en || x.cible || x.public_cible || '',
      duree: x.duree_en || x.duree || '', lieu: x.lieu_en || x.lieu || '', periode: x.periode_en || x.periode || '', cout: x.cout_en || x.cout || '',
    };
  }
  const e = FORMATIONS_EN[code];
  if (!e) continue;
  if (x.intitule_en) e.intitule = x.intitule_en;
  if (x.lieu_en) e.lieu = x.lieu_en;
  if (x.periode_en) e.periode = x.periode_en;
  if (x.cout_en) e.cout = x.cout_en;
  if (x.duree_en) e.duree = x.duree_en;
  e.annonce = x.annonce_en || null;
  e.cadre = x.cadre_en || x.cadre || null;
}
