/** Cartes de visite digitales de l'équipe : données (table « members » Supabase), vCard et règles de slug. */
const URL_ = import.meta.env.VITE_SUPABASE_URL as string;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export interface Membre {
  id: string; slug: string; nom: string; fonction: string | null; presentation: string | null; activites: string[];
  telephone: string | null; whatsapp: string | null; email: string | null; linkedin: string | null; facebook: string | null;
  localisation: string | null; photo_url: string | null; publie: boolean; ordre: number;
  fonction_en: string | null; presentation_en: string | null; activites_en: string[]; localisation_en: string | null;
}

export type LangCarte = 'fr' | 'en';
/** Textes dans la langue demandée (repli sur le français si la version anglaise n'est pas saisie). */
export const textes = (m: Membre, lang: LangCarte) => lang === 'en'
  ? { fonction: m.fonction_en || m.fonction, presentation: m.presentation_en || m.presentation, activites: m.activites_en?.length ? m.activites_en : m.activites, localisation: m.localisation_en || m.localisation }
  : { fonction: m.fonction, presentation: m.presentation, activites: m.activites, localisation: m.localisation };

export const SITE_CARTES = 'https://crfperfection.pro';

/** Doit rester identique à la contrainte « members_slug_reserve » de la base. */
export const SLUGS_RESERVES = [
  'accueil', 'qui-sommes-nous', 'nos-offres', 'nos-activites', 'contact', 'inscription', 'formateurs', 'admin', 'equipe', 'secretariat',
  'formations', 'formations-sur-mesure', 'conseil-accompagnement', 'etudes-recherche', 'conferences-evenements', 'devenir-formateur',
  'catalogue', 'catalogue-2027', 'copaf', 'mentions-legales', 'confidentialite', 'conditions-inscription', 'newsletter', 'sondage',
  'en', 'fr', 'assets', 'img', 'images', 'logos', 'og', 'papier', 'formateurs-photos', 'carte', 'cartes', '404', 'api', 'sitemap', 'robots',
  'login', 'connexion', 'index', 'offres', 'conseil', 'etudes', 'evenements', 'webinaires', 'publications', 'cookies',
  'espace', 'portail', 'agenda', 'commercial', 'personnel', 'finances', 'rh',
];
export const FORMAT_SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
/** Adresse qui peut être une carte : un seul segment au bon format, non réservé. */
export const estSlugCarte = (s: string) => FORMAT_SLUG.test(s) && s.length >= 2 && s.length <= 40 && !SLUGS_RESERVES.includes(s);

/** Lecture publique : la sécurité de la base ne renvoie que les cartes publiées. */
export async function chargerCarte(slug: string): Promise<Membre | null> {
  const r = await fetch(`${URL_}/rest/v1/members?slug=eq.${encodeURIComponent(slug)}&publie=eq.true&select=*`, { headers: { apikey: KEY } });
  if (!r.ok) throw new Error('lecture');
  const d = (await r.json()) as Membre[];
  return d[0] ?? null;
}

export const initiales = (nom: string) => {
  const mots = nom.replace(/^(dr|pr|me|mr|mme|m)\.?\s+/i, '').split(/\s+/).filter(Boolean);
  return ((mots[0]?.[0] ?? '') + (mots.length > 1 ? mots[mots.length - 1][0] : '')).toUpperCase();
};
export const chiffres = (t: string) => t.replace(/[^\d+]/g, '').replace(/(?!^)\+/g, '');
/** Un champ peut contenir plusieurs numéros séparés par « | », « ; » ou un retour à la ligne. */
export const numeros = (t: string | null | undefined) => (t ?? '').split(/[|;\n]+/).map((x) => x.trim()).filter((x) => chiffres(x).replace('+', '').length >= 6);
export const lienWhatsApp = (t: string) => `https://wa.me/${chiffres(t).replace(/^\+/, '')}`;
export const urlCarte = (slug: string, lang: LangCarte = 'fr') => `${SITE_CARTES}/${slug}${lang === 'en' ? '?lang=en' : ''}`;

const echap = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');

/** Coupe les lignes à 75 octets UTF-8 (RFC 6350) sans casser un caractère accentué. */
function plier(ligne: string): string {
  const enc = new TextEncoder();
  const out: string[] = []; let cur = ''; let n = 0;
  for (const ch of ligne) {
    const b = enc.encode(ch).length;
    if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; n = 0; }
    cur += ch; n += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}

/** vCard 3.0 (lue par iPhone et Android), en UTF-8. */
export async function vcard(m: Membre, lang: LangCarte = 'fr'): Promise<string> {
  const t = textes(m, lang);
  const mots = m.nom.replace(/^(Dr|Pr)\.?\s+/i, '').trim().split(/\s+/);
  const prefixe = /^(Dr|Pr)\.?\s/i.test(m.nom) ? m.nom.split(/\s+/)[0] : '';
  const nomFamille = mots.filter((w) => w === w.toUpperCase() && /[A-Z]/.test(w)).join(' ') || mots[mots.length - 1];
  const prenoms = mots.filter((w) => !nomFamille.split(' ').includes(w)).join(' ');
  const l = [
    'BEGIN:VCARD', 'VERSION:3.0',
    `N;CHARSET=UTF-8:${echap(nomFamille)};${echap(prenoms)};;${echap(prefixe)};`,
    `FN;CHARSET=UTF-8:${echap(m.nom)}`,
    'ORG;CHARSET=UTF-8:CRF Perfection',
  ];
  if (t.fonction) l.push(`TITLE;CHARSET=UTF-8:${echap(t.fonction)}`);
  const tels = numeros(m.telephone).map(chiffres);
  tels.forEach((t, i) => l.push(`TEL;TYPE=${i === 0 ? 'WORK,VOICE,PREF' : 'WORK,VOICE'}:${t}`));
  numeros(m.whatsapp).map(chiffres).filter((t) => !tels.includes(t)).forEach((t) => l.push(`TEL;TYPE=CELL:${t}`));
  if (m.email) l.push(`EMAIL;TYPE=INTERNET,WORK:${m.email}`);
  if (t.localisation) l.push(`ADR;TYPE=WORK;CHARSET=UTF-8:;;${echap(t.localisation)};;;;`);
  l.push(`URL:${urlCarte(m.slug, lang)}`);
  if (m.linkedin) l.push(`X-SOCIALPROFILE;TYPE=linkedin:${m.linkedin}`);
  if (m.facebook) l.push(`X-SOCIALPROFILE;TYPE=facebook:${m.facebook}`);
  if (t.presentation) l.push(`NOTE;CHARSET=UTF-8:${echap(t.presentation)}`);
  if (m.photo_url) {
    try {
      const b = await (await fetch(m.photo_url)).blob();
      const b64 = await new Promise<string>((ok) => { const f = new FileReader(); f.onload = () => ok(String(f.result).split(',')[1] ?? ''); f.readAsDataURL(b); });
      const type = b.type.includes('png') ? 'PNG' : 'JPEG';
      if (b64) l.push(`PHOTO;ENCODING=b;TYPE=${type}:${b64}`);
    } catch { /* photo facultative */ }
  }
  l.push(`REV:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')}`, 'END:VCARD');
  return l.map(plier).join('\r\n') + '\r\n';
}

export function telecharger(blob: Blob, nom: string) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: nom });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
