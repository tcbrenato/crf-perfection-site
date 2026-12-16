/**
 * Source unique du catalogue 2027 : fiches, liste, filtres, calendrier, sitemap, formulaire d'inscription.
 * Textes : Word « CRF_Perfection_Catalogue_Formation_2027_Finalisé.docx » (extraction automatique).
 */
import raw from './formations.raw.json';
import surchargesJson from './surcharges.json';
import { META, MODULES_WORD } from './meta';
import type { Famille, FicheWord, Formation, Profil, Format, Surcharge } from './types';

/** Valeurs saisies dans le panneau d'administration (synchronisées au build) ; une valeur vide ne remplace rien. */
export const SURCHARGES = surchargesJson as Record<string, Surcharge>;

export * from './types';

/** Brief : partout où le Word dit « Thème n » ou « Module A/B », on affiche le code. */
const codifier = (t: string): string =>
  t.replace(/\bThème (\d)\b/g, 'T$1').replace(/\bthématique (\d)\b/g, 'T$1')
    .replace(/\bModule A\b/g, 'W1').replace(/\bModule B\b/g, 'W2');

const codifierFiche = (f: FicheWord): FicheWord => {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(f)) {
    if (k === 'titreWord' || k === 'code') out[k] = v;
    else if (typeof v === 'string') out[k] = codifier(v);
    else if (Array.isArray(v)) out[k] = v.map((x) => codifier(String(x)));
    else out[k] = v;
  }
  return out as unknown as FicheWord;
};

const ORDRE: Famille[] = ['T', 'B', 'C', 'W'];

/** Les trois axes de formation, dans l'ordre d'affichage (les webinaires W ne sont plus proposés). */
export const AXES: Famille[] = ['T', 'B', 'C'];

/** Date de la première session (les formations sans date passent après, dans l'ordre des codes). */
const premiereDate = (f: { sessions: { debut: string }[] }) => f.sessions.map((s) => s.debut).sort()[0] ?? '9999';

const vide = (v?: string | null) => (v?.trim() ? v.trim() : null);

/** Formations ajoutées depuis le panneau d'administration : toute la fiche vient de la base. */
const ajoutees: FicheWord[] = Object.entries(SURCHARGES).filter(([code, x]) => x.ajoutee && !META[code]).map(([code, x]) => ({
  code, titreWord: x.intitule ?? code, intitule: x.intitule ?? code,
  objectif: vide(x.objectif), duree: vide(x.duree), format: vide(x.format), public: vide(x.public_cible), prerequis: vide(x.prerequis),
  lieu: vide(x.lieu), periode: vide(x.periode), cout: vide(x.cout), hebergement: null,
  contenu: (x.contenu ?? []).filter((l) => l.trim()),
}));

const fiches: FicheWord[] = [
  ...(raw as FicheWord[]).filter((f) => f.code.startsWith('T')),
  ...MODULES_WORD,
  ...(raw as FicheWord[]).filter((f) => !f.code.startsWith('T')),
  ...ajoutees,
];

const joursDe = (s: { debut: string; fin: string; moisSeulement?: boolean }[]) => {
  const x = s[0];
  if (!x || x.moisSeulement) return null;
  return Math.round((Date.parse(x.fin) - Date.parse(x.debut)) / 86_400_000) + 1;
};

/** Métadonnées d'une formation ajoutée (le slug, la cible et la durée viennent de la base). */
function metaAjoutee(code: string) {
  const x = SURCHARGES[code];
  const sessions = Array.isArray(x.sessions) ? x.sessions : [];
  return {
    slug: x.slug || code.toLowerCase(), cible: vide(x.cible) ?? vide(x.public_cible) ?? '', profils: [] as Profil[],
    formatType: (code[0] === 'B' ? 'in-house' : 'presentiel') as Format, jours: joursDe(sessions) ?? 1, sessions, tarifs: Array.isArray(x.tarifs) ? x.tarifs : [],
  };
}

function surcharge(code: string): Partial<Formation> {
  const x = SURCHARGES[code];
  if (!x) return {};
  const o: Partial<Formation> = {};
  if (x.intitule && !x.ajoutee) o.intitule = x.intitule;
  if (x.lieu) o.lieu = x.lieu;
  if (x.periode) o.periode = x.periode;
  if (x.cout) o.cout = x.cout;
  if (x.duree) o.duree = x.duree;
  // Objectif et contenu saisis dans l'administration : ils remplacent le texte du Word.
  if (x.objectif?.trim()) o.objectif = x.objectif.trim();
  if (Array.isArray(x.contenu) && x.contenu.some((l) => l.trim())) o.contenu = x.contenu.filter((l) => l.trim());
  if (Array.isArray(x.sessions)) {
    o.sessions = x.sessions;
    const j = joursDe(x.sessions);
    if (j) o.jours = j;
  }
  if (Array.isArray(x.tarifs)) o.tarifs = x.tarifs;
  if (x.etat) o.etat = x.etat;
  o.annonce = x.annonce || null;
  o.cadre = x.cadre || null;
  return o;
}

/** Toutes les formations connues (y compris celles retirées du site), pour l'administration et les proformas. */
export const TOUTES_FORMATIONS: Formation[] = fiches.map((f) => {
  const meta = META[f.code] ?? (SURCHARGES[f.code]?.ajoutee ? metaAjoutee(f.code) : undefined);
  if (!meta) throw new Error(`Métadonnées manquantes pour ${f.code}`);
  const famille = f.code[0] as Famille;
  return {
    ...codifierFiche(f),
    ...meta,
    famille,
    reference: `CRF-27-${f.code}`,
    surDevis: famille === 'B',
    etat: 'ouverte' as const,
    ...surcharge(f.code),
  };
}).sort((a, b) => ORDRE.indexOf(a.famille) - ORDRE.indexOf(b.famille) || premiereDate(a).localeCompare(premiereDate(b))
  || Number(a.code.slice(1)) - Number(b.code.slice(1)));

/** Formations publiées sur le site. */
export const FORMATIONS: Formation[] = TOUTES_FORMATIONS.filter((f) => SURCHARGES[f.code]?.visible !== false);

export const parCode = (code: string): Formation | undefined =>
  TOUTES_FORMATIONS.find((f) => f.code.toLowerCase() === code.toLowerCase());

export const parSlug = (slug: string): Formation | undefined => FORMATIONS.find((f) => f.slug === slug);

export const FAMILLES: Record<Famille, { nom: string; court: string; ancre: string; intro: string; detail?: string; axe?: number }> = {
  T: {
    axe: 1,
    nom: 'Axe 1 · Formations phares (mini-conférences)',
    court: 'Axe 1 · Formations phares',
    ancre: 'axe-1-formations-phares',
    intro: 'Nos formations phares, sous forme de mini-conférences à dates fixes.',
    detail: 'Les formations T du catalogue 2027, et les formations du programme de l’AGPAOC 2027 animées par CRF Perfection.',
  },
  W: {
    nom: 'Modules webinaires',
    court: 'Webinaires W',
    ancre: 'webinaires',
    intro: "Deux modules d'une journée webinaire.",
  },
  B: {
    axe: 2,
    nom: 'Axe 2 · Formations ciblées',
    court: 'Axe 2 · Ciblées',
    ancre: 'axe-2-formations-ciblees',
    intro: 'Des formations ciblées : les ports et les entreprises nous contactent pour choisir leur programme.',
    detail: 'CRF Perfection se déplace chez l’organisation, y compris dans un autre pays. Les programmes ci-dessous répondent aux projets que les ports africains annoncent publiquement : port en eaux profondes, concessions, modernisation, ports secs, flux numériques, décarbonation.',
  },
  C: {
    axe: 3,
    nom: 'Axe 3 · Autres formations',
    court: 'Axe 3 · Autres formations',
    ancre: 'axe-3-autres-formations',
    intro: 'Les autres formations du catalogue 2027, issues de la COPAF 2026.',
    detail: 'Chaque programme prolonge une session de la COPAF 2026 : diagnostic de maturité, gouvernance des données, escales, sûreté, cybersécurité industrielle, système communautaire, coopération.',
  },
};

export const PROFILS: Record<Profil, string> = {
  dg: 'Directions générales & Board',
  dsi: 'DSI & numérique',
  commercial: 'Commercial & marketing',
  drh: 'Ressources humaines',
  exploitation: 'Exploitation & autres cadres',
};

export const FORMATS: Record<Format, string> = {
  presentiel: 'Présentiel',
  'en-ligne': 'En ligne',
  'in-house': 'In-house (sur site)',
};

/** Toutes les sessions datées, triées. */
export const SESSIONS = FORMATIONS.flatMap((f) => f.sessions.map((s) => ({ formation: f, session: s })))
  .sort((a, b) => a.session.debut.localeCompare(b.session.debut) || a.formation.code.localeCompare(b.formation.code));

export const LIEUX = [...new Set(SESSIONS.map((x) => x.session.ville))];

/** Chiffres clés calculés depuis les données (jamais écrits en dur). */
export const CHIFFRES = {
  formations: FORMATIONS.length,
  lieux: LIEUX.filter((v) => v !== 'En ligne').length,
  familles: AXES.length,
};

/** Format d'affichage d'une session à partir des dates ISO (affichage seulement). */
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export function formatSession(s: { debut: string; fin: string; moisSeulement?: boolean }): string {
  const [ya, ma, da] = s.debut.split('-').map(Number);
  const [yb, mb, db] = s.fin.split('-').map(Number);
  if (s.moisSeulement) return `${MOIS[ma - 1][0].toUpperCase()}${MOIS[ma - 1].slice(1)} ${ya}`;
  const j = (d: number) => (d === 1 ? '1er' : String(d));
  if (ya === yb && ma === mb) return da === db ? `${j(da)} ${MOIS[ma - 1]} ${ya}` : `${j(da)}–${j(db)} ${MOIS[ma - 1]} ${ya}`;
  return `${j(da)} ${MOIS[ma - 1]} – ${j(db)} ${MOIS[mb - 1]} ${yb}`;
}

export const formatEuros = (n: number) => `${n.toLocaleString('fr-FR').replace(/ | /g, ' ')} €`;
