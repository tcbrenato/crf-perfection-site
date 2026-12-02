/** Contenus éditoriaux dans la langue de la page (le français reste la source ; l'anglais vient de content/en/). */
import { EN_BREF, RUBRIQUES, EDITORIAL } from '@content/site';
import { COPAF_2026, COPAF_2027 } from '@content/copaf';
import { OFFRES, THEMES, METHODOLOGIE_ETUDES, sectionsPubliees } from '@content/offres';
import { FORMATIONS, FAMILLES, PROFILS, FORMATS, formatSession, type Famille, type Session } from '@content/catalogue';
import { ENJEUX_2027, PROJETS_PUBLICS, DEMARCHE, PARTIE3, CALENDRIER_RAISONS } from '@content/catalogue/contexte';
import { EN_BREF_EN, RUBRIQUES_EN, EDITORIAL_EN, COPAF_2026_EN, COPAF_2027_EN } from '@content/en/site';
import { OFFRES_EN_LISTE, THEMES_EN, METHODOLOGIE_ETUDES_EN } from '@content/en/offres';
import {
  FORMATIONS_EN_LISTE, FAMILLES_EN, PROFILS_EN, FORMATS_EN, MOIS_EN, ENJEUX_2027_EN, PROJETS_PUBLICS_EN, DEMARCHE_EN, PARTIE3_EN, CALENDRIER_RAISONS_EN,
} from '@content/en/catalogue';
import type { Lang } from './routes';

const MOIS_FR = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

function formatSessionEn(s: Session): string {
  const [ya, ma, da] = s.debut.split('-').map(Number);
  const [yb, mb, db] = s.fin.split('-').map(Number);
  const M = MOIS_EN;
  if (s.moisSeulement) return `${M[ma - 1]} ${ya}`;
  if (ya === yb && ma === mb) return da === db ? `${da} ${M[ma - 1]} ${ya}` : `${da}–${db} ${M[ma - 1]} ${ya}`;
  return `${da} ${M[ma - 1]} – ${db} ${M[mb - 1]} ${yb}`;
}

const FAMILLES_EN_COMPLET = Object.fromEntries(
  (Object.keys(FAMILLES) as Famille[]).map((k) => [k, { ...FAMILLES[k], ...FAMILLES_EN[k] }]),
) as typeof FAMILLES;

interface Rubrique { num: number; cle: string; titre: string; court: string; resume: string; intitule: string; description: string; objectif: string; lien: string }
type Editorial = Omit<typeof EDITORIAL, 'titre'> & { titre: readonly [string, string, string] };

const FR = {
  enBref: EN_BREF, rubriques: RUBRIQUES as readonly Rubrique[], editorial: EDITORIAL as Editorial,
  copaf2026: COPAF_2026, copaf2027: COPAF_2027,
  offres: OFFRES, themes: THEMES, methodologieEtudes: METHODOLOGIE_ETUDES,
  formations: FORMATIONS, familles: FAMILLES, profils: PROFILS, formats: FORMATS,
  enjeux: ENJEUX_2027, projetsPublics: PROJETS_PUBLICS, demarche: DEMARCHE, partie3: PARTIE3, calendrierRaisons: CALENDRIER_RAISONS,
  mois: MOIS_FR, formatSession: (s: Session) => formatSession(s),
};

const EN: typeof FR = {
  enBref: EN_BREF_EN, rubriques: RUBRIQUES_EN, editorial: EDITORIAL_EN,
  copaf2026: COPAF_2026_EN as unknown as typeof COPAF_2026, copaf2027: COPAF_2027_EN,
  offres: OFFRES_EN_LISTE, themes: THEMES_EN, methodologieEtudes: METHODOLOGIE_ETUDES_EN,
  formations: FORMATIONS_EN_LISTE, familles: FAMILLES_EN_COMPLET, profils: PROFILS_EN, formats: FORMATS_EN,
  enjeux: ENJEUX_2027_EN, projetsPublics: PROJETS_PUBLICS_EN, demarche: DEMARCHE_EN, partie3: PARTIE3_EN, calendrierRaisons: CALENDRIER_RAISONS_EN,
  mois: MOIS_EN, formatSession: formatSessionEn,
};

const cache: Partial<Record<Lang, ReturnType<typeof construire>>> = {};
export const contenu = (lang: Lang) => (cache[lang] ??= construire(lang));

function construire(lang: Lang) {
  const c = lang === 'en' ? EN : FR;
  return {
    ...c,
    offre: (cle: (typeof OFFRES)[number]['cle']) => c.offres.find((o) => o.cle === cle)!,
    parCode: (code: string) => c.formations.find((f) => f.code.toLowerCase() === code.toLowerCase()),
    parSlug: (slug: string) => c.formations.find((f) => f.slug === slug),
    sectionsPubliees,
    sessions: c.formations.flatMap((f) => f.sessions.map((s) => ({ formation: f, session: s })))
      .sort((a, b) => a.session.debut.localeCompare(b.session.debut) || a.formation.code.localeCompare(b.formation.code)),
  };
}
