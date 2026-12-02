import { useLocation } from 'react-router-dom';
import { UI } from './ui';
import { contenu } from './contenu';
import { langDe, lien, localiser, type Lang } from './routes';

export * from './routes';

/** Langue courante (déduite de l'URL), textes d'interface et constructeur de liens. */
export function useI18n() {
  const { pathname } = useLocation();
  const lang: Lang = langDe(pathname);
  return { lang, t: UI[lang], l: (cle: string) => lien(cle, lang), L: (chemin: string) => localiser(chemin, lang), en: lang === 'en', c: contenu(lang), tr: <T,>(fr: T, en: T): T => (lang === 'en' ? en : fr) };
}
