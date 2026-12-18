/** Courrier → PDF (pdf-lib). Page 1 : en-tête + filigrane + pied ; pages suivantes : pied seulement. */
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib';
import { PAGE, MARGES, LARGEUR, IMAGES, TAILLE, INTERLIGNE, TAILLE_TABLEAU, blocs, estImage, estTableau, largeursColonnes, type Courrier, type Run } from './modele';

const NOIR = rgb(0.07, 0.09, 0.13);
const TRAIT = rgb(0.55, 0.58, 0.63);
const FOND_ENTETE = rgb(0.91, 0.92, 0.94);
const PAD = 4; // marge intérieure des cellules (pt)
const cache = new Map<string, Promise<ArrayBuffer>>();
const charger = (src: string) => { if (!cache.has(src)) cache.set(src, fetch(src).then((r) => { if (!r.ok) throw new Error(src); return r.arrayBuffer(); })); return cache.get(src)!; };

interface Polices { reg: PDFFont; bold: PDFFont; ital: PDFFont; boldItal: PDFFont }
const police = (p: Polices, r: Run) => (r.b && r.i ? p.boldItal : r.b ? p.bold : r.i ? p.ital : p.reg);

/** Remplace les caractères que la police standard ne sait pas écrire. */
function propre(font: PDFFont, s: string) {
  const t = s.replace(/[   ]/g, ' ').replace(/[‘’ʼ]/g, '’').replace(/…/g, '...');
  let out = '';
  for (const ch of t) { try { font.encodeText(ch); out += ch; } catch { out += ch === '’' ? "'" : '?'; } }
  return out;
}

interface Mot { t: string; run: Run; w: number; espace: number }
type Ligne = { mots: Mot[]; largeur: number; derniere: boolean };

function couper(p: Polices, runs: Run[], taille: number, largeur: number): Ligne[] {
  const lignes: Ligne[] = [];
  // Les sauts de ligne forcés (\n) découpent d'abord le paragraphe
  const segments: Run[][] = [[]];
  for (const r of runs) {
    r.t.split('\n').forEach((part, i) => { if (i > 0) segments.push([]); segments[segments.length - 1].push({ ...r, t: part }); });
  }
  for (const seg of segments) {
    const mots: Mot[] = [];
    for (const r of seg) {
      const f = police(p, r);
      const morceaux = propre(f, r.t).split(/(\s+)/);
      for (const m of morceaux) {
        if (!m) continue;
        if (/^\s+$/.test(m)) { if (mots.length) mots[mots.length - 1].espace = f.widthOfTextAtSize(' ', taille); continue; }
        mots.push({ t: m, run: r, w: f.widthOfTextAtSize(m, taille), espace: 0 });
      }
    }
    let cur: Mot[] = []; let w = 0;
    for (const m of mots) {
      const ajout = (cur.length ? cur[cur.length - 1].espace : 0) + m.w;
      if (cur.length && w + ajout > largeur) { lignes.push({ mots: cur, largeur: w, derniere: false }); cur = [m]; w = m.w; }
      else { cur.push(m); w += ajout; }
    }
    lignes.push({ mots: cur, largeur: w, derniere: true });
  }
  return lignes;
}

export async function courrierPdf(c: Courrier, cachetPng: ArrayBuffer | null): Promise<{ bytes: Uint8Array; pages: number }> {
  const doc = await PDFDocument.create();
  doc.setTitle(c.objet || 'Courrier CRF Perfection'); doc.setAuthor('CRF Perfection'); doc.setCreator('CRF Perfection · secrétariat');
  const p: Polices = {
    reg: await doc.embedFont(StandardFonts.Helvetica), bold: await doc.embedFont(StandardFonts.HelveticaBold),
    ital: await doc.embedFont(StandardFonts.HelveticaOblique), boldItal: await doc.embedFont(StandardFonts.HelveticaBoldOblique),
  };
  const [entete, filigrane, pied] = await Promise.all([IMAGES.entete, IMAGES.filigrane, IMAGES.pied].map(async (i) => doc.embedPng(await charger(i.src))));
  const cachet: PDFImage | null = c.cachet && cachetPng ? await doc.embedPng(cachetPng) : null;

  const pages: PDFPage[] = [];
  let page!: PDFPage; let y = 0;
  const nouvellePage = () => {
    page = doc.addPage([PAGE.w, PAGE.h]); pages.push(page);
    const premiere = pages.length === 1;
    if (premiere) {
      page.drawImage(filigrane, { x: 0, y: PAGE.h - IMAGES.filigrane.y - IMAGES.filigrane.h, width: PAGE.w, height: IMAGES.filigrane.h });
      page.drawImage(entete, { x: 0, y: PAGE.h - IMAGES.entete.h, width: PAGE.w, height: IMAGES.entete.h });
    }
    page.drawImage(pied, { x: 0, y: 0, width: PAGE.w, height: IMAGES.pied.h });
    y = PAGE.h - MARGES.haut;
  };
  nouvellePage();
  const bas = MARGES.bas;

  const liste = blocs(c);
  // Hauteur d'un bloc « gardé » avec les suivants (signature d'un seul tenant)
  const hauteur = (i: number): number => {
    const b = liste[i];
    if (estImage(b)) return cachet ? (b.largeur * cachet.height) / cachet.width + 4 : 0;
    if (estTableau(b)) return 0;
    const t = b.taille ?? TAILLE; const ih = INTERLIGNE * (t / TAILLE);
    return (b.avant ?? 0) + couper(p, b.runs, t, LARGEUR - (b.retrait ?? 0)).length * ih + (b.apres ?? 0);
  };

  for (let i = 0; i < liste.length; i++) {
    const b = liste[i];
    if (b.garder || (estImage(b))) {
      // Le titre du signataire, le cachet et le nom restent sur la même page
      let h = 0; let j = i;
      while (j < liste.length) { h += hauteur(j); const bj = liste[j]; if (!(bj.garder || estImage(bj))) break; j++; }
      if (y - h < bas && y < PAGE.h - MARGES.haut) nouvellePage();
    }
    if (estTableau(b)) {
      const ih = INTERLIGNE * (TAILLE_TABLEAU / TAILLE);
      const larg = largeursColonnes(b.tableau, LARGEUR);
      const prep = b.tableau.map((r, ri) => {
        const cellules = r.map((t, k) => couper(p, [{ t, b: ri === 0 }], TAILLE_TABLEAU, larg[k] - 2 * PAD));
        return { cellules, h: Math.max(...cellules.map((c) => c.length)) * ih + 2 * PAD, entete: ri === 0 };
      });
      const dessiner = (rg: (typeof prep)[number]) => {
        let x = MARGES.gauche;
        if (rg.entete) page.drawRectangle({ x, y: y - rg.h, width: LARGEUR, height: rg.h, color: FOND_ENTETE });
        rg.cellules.forEach((lignes, k) => {
          page.drawRectangle({ x, y: y - rg.h, width: larg[k], height: rg.h, borderColor: TRAIT, borderWidth: 0.6 });
          let yy = y - PAD;
          for (const l of lignes) {
            let xx = x + PAD;
            l.mots.forEach((m, j) => { page.drawText(m.t, { x: xx, y: yy - TAILLE_TABLEAU, size: TAILLE_TABLEAU, font: police(p, m.run), color: NOIR }); xx += m.w + (j < l.mots.length - 1 ? m.espace : 0); });
            yy -= ih;
          }
          x += larg[k];
        });
        y -= rg.h;
      };
      // L'en-tête et la première ligne restent ensemble ; l'en-tête est répété en haut de chaque nouvelle page.
      // Tableau court (moins de la moitié d'une page) : jamais coupé, il passe en entier sur la page suivante.
      const total = prep.reduce((h, rg) => h + rg.h, 0);
      if (y - total < bas && total < (PAGE.h - MARGES.haut - bas) / 2) nouvellePage();
      else if (y - (prep[0].h + (prep[1]?.h ?? 0)) < bas) nouvellePage();
      dessiner(prep[0]);
      for (const rg of prep.slice(1)) {
        if (y - rg.h < bas) { nouvellePage(); dessiner(prep[0]); }
        dessiner(rg);
      }
      y -= b.apres ?? 0;
      continue;
    }
    if (estImage(b)) {
      if (!cachet) continue;
      const h = (b.largeur * cachet.height) / cachet.width;
      if (y - h < bas) nouvellePage();
      page.drawImage(cachet, { x: MARGES.gauche + b.retrait, y: y - h, width: b.largeur, height: h });
      y -= h + 4;
      continue;
    }
    const taille = b.taille ?? TAILLE; const ih = INTERLIGNE * (taille / TAILLE);
    const x0 = MARGES.gauche + (b.retrait ?? 0); const larg = LARGEUR - (b.retrait ?? 0);
    y -= b.avant ?? 0;
    const lignes = couper(p, b.runs, taille, larg);
    for (const l of lignes) {
      if (y - ih < bas) nouvellePage();
      const base = y - taille;
      const vides = l.mots.length - 1;
      const justif = b.align === 'justify' && !l.derniere && vides > 0 ? (larg - l.largeur) / vides : 0;
      let x = b.align === 'right' ? x0 + larg - l.largeur : b.align === 'center' ? x0 + (larg - l.largeur) / 2 : x0;
      l.mots.forEach((m, k) => {
        const f = police(p, m.run);
        page.drawText(m.t, { x, y: base, size: taille, font: f, color: NOIR });
        const finSoulignee = k < l.mots.length - 1 && l.mots[k + 1].run === m.run ? m.espace + justif : 0;
        if (m.run.u) page.drawLine({ start: { x, y: base - 1.6 }, end: { x: x + m.w + finSoulignee, y: base - 1.6 }, thickness: 0.6, color: NOIR });
        x += m.w + (k < l.mots.length - 1 ? m.espace + justif : 0);
      });
      y -= ih;
    }
    y -= b.apres ?? 0;
  }

  // Numéro de page sur les pages suivantes (comme dans le fichier Word)
  if (pages.length > 1) pages.forEach((pg, k) => {
    if (k === 0) return;
    const t = `${k + 1}/${pages.length}`;
    pg.drawText(t, { x: PAGE.w - MARGES.droite - p.reg.widthOfTextAtSize(t, 8.5), y: IMAGES.pied.h + 10, size: 8.5, font: p.reg, color: rgb(0.35, 0.4, 0.48) });
  });
  return { bytes: await doc.save(), pages: pages.length };
}
