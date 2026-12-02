/**
 * Correspondance des pages FR / EN. Le français reste à la racine, l'anglais sous /en/.
 * `pret: true` = la page anglaise est traduite ; sinon /en/... affiche un message d'attente (noindex).
 */
import { FORMATIONS } from '@content/catalogue';
import { EXPERTS_VISIBLES } from '@content/formateurs';

export type Lang = 'fr' | 'en';

export interface PageDef { cle: string; fr: string; en: string; pret: boolean }

export const PAGES: PageDef[] = [
  { cle: 'accueil', fr: '/', en: '/en/', pret: true },
  { cle: 'apropos', fr: '/qui-sommes-nous', en: '/en/about', pret: true },
  { cle: 'activites', fr: '/nos-activites', en: '/en/what-we-do', pret: true },
  { cle: 'formations', fr: '/formations', en: '/en/training', pret: true },
  { cle: 'conseil', fr: '/conseil-accompagnement', en: '/en/advisory', pret: true },
  { cle: 'etudes', fr: '/etudes-recherche', en: '/en/research', pret: true },
  { cle: 'evenements', fr: '/conferences-evenements', en: '/en/events', pret: true },
  { cle: 'surmesure', fr: '/formations-sur-mesure', en: '/en/in-house-training', pret: true },
  { cle: 'catalogue', fr: '/catalogue-2027', en: '/en/catalogue-2027', pret: true },
  { cle: 'copaf', fr: '/copaf', en: '/en/copaf', pret: true },
  { cle: 'inscription', fr: '/inscription', en: '/en/registration', pret: true },
  { cle: 'devenirFormateur', fr: '/devenir-formateur', en: '/en/become-a-trainer', pret: true },
  ...(EXPERTS_VISIBLES ? [{ cle: 'formateurs', fr: '/formateurs', en: '/en/experts', pret: true }] : []),
  { cle: 'contact', fr: '/contact', en: '/en/contact', pret: true },
  { cle: 'mentions', fr: '/mentions-legales', en: '/en/legal-notice', pret: true },
  { cle: 'confidentialite', fr: '/confidentialite', en: '/en/privacy', pret: true },
  { cle: 'conditions', fr: '/conditions-inscription', en: '/en/registration-terms', pret: true },
  ...FORMATIONS.map((f) => ({ cle: `formation:${f.code}`, fr: `/formations/${f.slug}`, en: `/en/courses/${f.slug}`, pret: true })),
];

const sans = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p);

export const langDe = (pathname: string): Lang => (pathname === '/en' || pathname.startsWith('/en/') ? 'en' : 'fr');

/** Chemin d'une page (par clé) dans une langue. */
export function lien(cle: string, lang: Lang): string {
  const p = PAGES.find((x) => x.cle === cle);
  if (!p) throw new Error(`Page inconnue : ${cle}`);
  return p[lang];
}

/** Page correspondante dans l'autre langue (ou l'accueil si inconnue). */
export function equivalent(pathname: string, cible: Lang): string {
  const p = PAGES.find((x) => sans(x.fr) === sans(pathname) || sans(x.en) === sans(pathname));
  return p ? p[cible] : cible === 'en' ? '/en/' : '/';
}

export const pageDe = (pathname: string) => PAGES.find((x) => sans(x.fr) === sans(pathname) || sans(x.en) === sans(pathname));

/** Chemin français (avec ?requête et #ancre éventuelles) converti dans la langue demandée. */
export function localiser(chemin: string, lang: Lang): string {
  if (lang === 'fr') return chemin;
  const i = chemin.search(/[?#]/);
  const base = i < 0 ? chemin : chemin.slice(0, i);
  const reste = i < 0 ? '' : chemin.slice(i);
  const p = PAGES.find((x) => sans(x.fr) === sans(base));
  return p ? p.en + reste : chemin;
}
