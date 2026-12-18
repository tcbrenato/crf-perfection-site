/**
 * Modèle de courrier sur papier à en-tête CRF Perfection.
 * Un seul découpage en paragraphes sert au PDF (aperçu + téléchargement) et au fichier Word : les deux sont identiques.
 * Géométrie reprise du fichier « PAPIER_ENTETE_CRFP.docx » (A4, marges 4,8 / 2,5 / 4,2 / 2,5 cm).
 */

export interface Courrier {
  id?: number; annee?: number; chrono?: number | null; reference: string | null; v_reference: string | null;
  ville: string | null; date_courrier: string;
  dest_titre: string | null; dest_nom: string | null; dest_fonction: string | null; dest_organisation: string | null; dest_adresse: string | null;
  attention: string | null; objet: string; pj: string | null;
  salutation: string | null; corps: string; politesse: string | null;
  signataire_titre: string | null; signataire_nom: string | null; cachet: boolean; copie: string | null;
  statut?: 'brouillon' | 'finalise' | 'envoye' | 'archive' | 'a_traiter' | 'en_cours' | 'traite' | 'classe'; envoye_le?: string | null; created_at?: string; updated_at?: string; auteur?: string | null;
  sens?: 'depart' | 'arrivee'; expediteur?: string | null; expediteur_nom?: string | null; date_reception?: string | null;
  dossier?: string | null; mots_cles?: string | null; priorite?: 'normale' | 'urgente'; affecte_a?: string | null; echeance?: string | null;
  reponse_a?: number | null; fichier_path?: string | null; fichier_nom?: string | null;
  /** Langue des mentions fixes (date, Objet, P.J., Copie…) ; le texte, lui, est saisi dans la langue voulue. */
  langue?: 'fr' | 'en';
}

/** Mentions fixes du courrier, par langue. */
export const LIBELLES = {
  fr: { ref: 'Réf. : ', vref: 'V/Réf. : ', attention: 'À l’attention de ', objet: 'Objet : ', pj: 'P.J. : ', copie: 'Copie : ', date: (d: string) => `le ${d}` },
  en: { ref: 'Our ref.: ', vref: 'Your ref.: ', attention: 'For the attention of ', objet: 'Subject: ', pj: 'Encl.: ', copie: 'Copy: ', date: (d: string) => d },
} as const;
export const langueDe = (c: Pick<Courrier, 'langue'>) => (c.langue === 'en' ? 'en' : 'fr');

/* — Géométrie (points PDF ; 1 pt = 20 twips = 12 700 EMU) — */
export const PAGE = { w: 595.28, h: 841.89 };
export const MARGES = { haut: 2721 / 20, bas: 2381 / 20, gauche: 1417 / 20, droite: 1417 / 20 };
export const LARGEUR = PAGE.w - MARGES.gauche - MARGES.droite;
/** Images du papier à en-tête (largeur pleine page), hauteur et position en points. */
export const IMAGES = {
  entete: { src: '/papier/entete.png', h: (1481274 / 7560000) * PAGE.w, y: 0 },
  filigrane: { src: '/papier/filigrane.png', h: (1810446 / 7560000) * PAGE.w, y: (7607533 / 12700) },
  pied: { src: '/papier/pied.png', h: (1274018 / 7560000) * PAGE.w, y: PAGE.h - (1274018 / 7560000) * PAGE.w },
};
export const TAILLE = 11;            // Arial 11 (Helvetica dans le PDF : mêmes métriques)
export const INTERLIGNE = 14.5;      // « 1,15 » de Word pour Arial 11
export const DEMI = LARGEUR / 2 + 10; // retrait du bloc destinataire et du bloc signature
export const CACHET_L = 190;         // largeur du cachet signé (≈ 6,7 cm)

export interface Run { t: string; b?: boolean; u?: boolean; i?: boolean }
export interface Para { runs: Run[]; align?: 'left' | 'right' | 'center' | 'justify'; retrait?: number; apres?: number; avant?: number; taille?: number; garder?: boolean }
export interface ImageBloc { image: 'cachet'; largeur: number; retrait: number; garder?: boolean }
/** Tableau du corps : première ligne = en-tête (gras, fond gris, répétée en haut de page). */
export interface TableauBloc { tableau: string[][]; apres?: number; garder?: boolean }
export type Bloc = Para | ImageBloc | TableauBloc;
export const estImage = (b: Bloc): b is ImageBloc => 'image' in b;
export const estTableau = (b: Bloc): b is TableauBloc => 'tableau' in b;
export const TAILLE_TABLEAU = 9.5;

/** Largeur des colonnes (en points), selon la longueur du texte de chaque colonne ; au moins 12 % chacune. */
export function largeursColonnes(tab: string[][], total: number): number[] {
  const n = tab[0].length;
  const poids = Array.from({ length: n }, (_, k) => Math.max(4, ...tab.map((r) => Math.min(60, (r[k] ?? '').length))));
  const somme = poids.reduce((x, y) => x + y, 0);
  let l = poids.map((w) => Math.max(total * 0.12, (total * w) / somme));
  const f = total / l.reduce((x, y) => x + y, 0);
  l = l.map((w) => w * f);
  return l;
}

/**
 * Un paragraphe du corps devient un tableau quand toutes ses lignes contiennent une tabulation
 * (tableau copié depuis Word ou Excel) ou commencent par « | » (saisie à la main : | Formation | Dates | Lieu |).
 * Les lignes de séparation « |---|---| » sont ignorées.
 */
export function lireTableau(p: string): string[][] | null {
  const lignes = p.split('\n').map((l) => l.replace(/\s+$/, '')).filter((l) => l.trim());
  if (!lignes.length) return null;
  let rangs: string[][];
  if (lignes.every((l) => l.trim().startsWith('|'))) {
    rangs = lignes.filter((l) => !/^\s*\|?[\s:|-]+\|?\s*$/.test(l) || !/-/.test(l))
      .map((l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((x) => x.trim()));
  } else if (lignes.every((l) => l.includes('\t'))) {
    rangs = lignes.map((l) => l.split('\t').map((x) => x.trim()));
  } else return null;
  const n = Math.max(...rangs.map((r) => r.length));
  if (n < 2) return null;
  return rangs.map((r) => [...r, ...Array(n - r.length).fill('')]);
}

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function dateLongue(iso: string, langue: 'fr' | 'en' = 'fr') {
  const [a, m, j] = iso.split('-').map(Number);
  if (!a || !m || !j) return '';
  if (langue === 'en') return `${j} ${MONTHS[m - 1]} ${a}`;
  return `${j === 1 ? '1er' : j} ${MOIS[m - 1]} ${a}`;
}

/** « Monsieur le Directeur Général, » → « Monsieur le Directeur Général » (pour la formule de politesse). */
export const salutationCourte = (s: string | null) => (s ?? '').trim().replace(/[,;:.]+$/, '').replace(/^Dear\s+/i, '') || 'Madame, Monsieur';

export function politesseFinale(c: Courrier) {
  return (c.politesse ?? '').replace(/\{salutation_courte\}/g, salutationCourte(c.salutation));
}

/** Découpe le courrier en paragraphes, dans l'ordre de la page. */
export function blocs(c: Courrier): Bloc[] {
  const out: Bloc[] = [];
  const ligne = (t: string, o: Partial<Para> = {}, style: Partial<Run> = {}) => out.push({ runs: [{ t, ...style }], apres: 0, ...o });
  const vide = (h = 1) => { for (let i = 0; i < h; i++) out.push({ runs: [{ t: '' }], apres: 0 }); };

  // Lieu et date, à droite
  const L = LIBELLES[langueDe(c)];
  const lieu = [c.ville?.trim(), c.date_courrier ? L.date(dateLongue(c.date_courrier, langueDe(c))) : ''].filter(Boolean).join(', ');
  if (lieu) ligne(lieu, { align: 'right' });
  vide();

  // Références
  if (c.reference?.trim()) out.push({ runs: [{ t: L.ref, b: true }, { t: c.reference.trim() }], apres: 0 });
  if (c.v_reference?.trim()) out.push({ runs: [{ t: L.vref, b: true }, { t: c.v_reference.trim() }], apres: 0 });
  if (c.reference?.trim() || c.v_reference?.trim()) vide();

  // Destinataire (moitié droite)
  const dest = [
    c.dest_titre?.trim() ? { t: c.dest_titre.trim(), b: true } : null,
    c.dest_nom?.trim() ? { t: c.dest_nom.trim() } : null,
    c.dest_fonction?.trim() ? { t: c.dest_fonction.trim() } : null,
    c.dest_organisation?.trim() ? { t: c.dest_organisation.trim(), b: !c.dest_titre?.trim() } : null,
    ...(c.dest_adresse ?? '').split('\n').map((x) => x.trim()).filter(Boolean).map((t) => ({ t })),
  ].filter(Boolean) as Run[];
  dest.forEach((r) => out.push({ runs: [r], retrait: DEMI, apres: 0 }));
  if (c.attention?.trim()) out.push({ runs: [{ t: L.attention, i: true }, { t: c.attention.trim(), i: true }], retrait: DEMI, apres: 0, avant: 4 });
  if (dest.length || c.attention?.trim()) vide(2);

  // Objet et pièces jointes
  if (c.objet.trim()) out.push({ runs: [{ t: L.objet, b: true, u: true }, { t: c.objet.trim(), b: true }], apres: c.pj?.trim() ? 2 : 0 });
  if (c.pj?.trim()) out.push({ runs: [{ t: L.pj, b: true }, { t: c.pj.trim() }], apres: 0 });
  vide(2);

  // Corps
  if (c.salutation?.trim()) out.push({ runs: [{ t: c.salutation.trim() }], apres: 10 });
  for (const p of c.corps.replace(/\r/g, '').split(/\n\s*\n/)) {
    const tab = lireTableau(p);
    if (tab) { out.push({ tableau: tab, apres: 10 }); continue; }
    const t = p.trim();
    if (t) out.push({ runs: [{ t }], align: 'justify', apres: 8 });
  }
  const pol = politesseFinale(c).trim();
  if (pol) out.push({ runs: [{ t: pol }], align: 'justify', apres: 8 });
  vide();

  // Signature (moitié droite, gardée d'un seul tenant)
  if (c.signataire_titre?.trim()) out.push({ runs: [{ t: c.signataire_titre.trim(), b: true }], align: 'center', retrait: DEMI - 30, apres: 2, garder: true });
  if (c.cachet) out.push({ image: 'cachet', largeur: CACHET_L, retrait: DEMI - 30 + (LARGEUR - DEMI + 30 - CACHET_L) / 2, garder: true });
  else vide(3);
  if (c.signataire_nom?.trim()) out.push({ runs: [{ t: c.signataire_nom.trim(), b: true, u: true }], align: 'center', retrait: DEMI - 30, apres: 0 });

  // Copie
  if (c.copie?.trim()) {
    vide();
    out.push({ runs: [{ t: L.copie, b: true, u: true }], apres: 0, taille: 9.5 });
    c.copie.split('\n').map((x) => x.trim()).filter(Boolean).forEach((t) => out.push({ runs: [{ t: `– ${t}` }], apres: 0, taille: 9.5 }));
  }
  return out;
}

/** Courrier vierge, avec les valeurs par défaut des paramètres. */
/** Valeurs par défaut propres à chaque langue (remplacées au changement de langue si elles n'ont pas été modifiées). */
export const DEFAUTS = {
  fr: { salutation: 'Monsieur le Directeur Général,', politesse: 'Veuillez agréer, {salutation_courte}, l’expression de notre haute considération.', signataire_titre: 'Le Directeur Général' },
  en: { salutation: 'Dear Director General,', politesse: 'Please accept, {salutation_courte}, the assurance of my high consideration.', signataire_titre: 'The Director General' },
} as const;

export function nouveau(p: Record<string, string>): Courrier {
  return {
    reference: null, v_reference: null, ville: p.courrier_ville || null, date_courrier: new Date().toISOString().slice(0, 10),
    dest_titre: null, dest_nom: null, dest_fonction: null, dest_organisation: null, dest_adresse: null, attention: null,
    objet: '', pj: null, salutation: 'Monsieur le Directeur Général,', corps: '',
    politesse: p.courrier_politesse || 'Veuillez agréer, {salutation_courte}, l’expression de notre haute considération.',
    signataire_titre: p.courrier_signataire_titre || 'Le Directeur Général', signataire_nom: p.courrier_signataire_nom || null,
    cachet: true, copie: null,
  };
}

export function formatReference(format: string, n: number, annee: number) {
  return (format || 'N° {n}/{annee}/CRFP/DG').replace(/\{n\}/g, String(n).padStart(3, '0')).replace(/\{annee\}/g, String(annee));
}

export const nomFichier = (c: Courrier) => {
  const base = [c.reference?.replace(/^N°\s*/i, ''), c.objet].filter(Boolean).join(' - ') || 'courrier';
  return `CRF-Perfection - ${base}`.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w\- .]+/g, '_').slice(0, 90);
};
