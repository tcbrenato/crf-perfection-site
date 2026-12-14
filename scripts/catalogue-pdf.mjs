/**
 * Régénère le catalogue PDF 2027 (public/catalogue/CRF_Perfection_Catalogue_Formation_2027.pdf).
 * - Pages fixes reprises de la maquette V3 (source/CRF_Perfection_Catalogue_2027_V3.pdf) :
 *   couverture, éditorial, COPAF 2026, présentation, partie 1 et dos.
 * - Pages formations rendues depuis les données du site (content/catalogue), donc toujours à jour.
 * Usage : npm run catalogue && node scripts/catalogue-pdf.mjs
 */
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import { PDFDocument } from 'pdf-lib';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/** Playwright est installé globalement (pas de dépendance du projet). */
const { chromium } = createRequire(import.meta.url)('playwright');

const racine = resolve(import.meta.dirname, '..');
const V3 = join(racine, 'source/CRF_Perfection_Catalogue_2027_V3.pdf');
const SORTIE = join(racine, 'public/catalogue/CRF_Perfection_Catalogue_Formation_2027.pdf');
const url = (p) => pathToFileURL(join(racine, p)).href;

/** Pages V3 conservées (numérotation 1 = couverture). La page 4 (sommaire) est régénérée. */
const AVANT = [1, 2, 3];      // couverture, éditorial, COPAF 2026
const PARTIE1 = [5, 6, 7, 8]; // en bref, séparateur partie 1, rubriques
const DOS = 40;

const vite = await createServer({ root: racine, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { construire } = await vite.ssrLoadModule('/scripts/catalogue-pdf/Catalogue.tsx');
const fontes = Object.fromEntries([400, 500, 600, 700, 800].map((w) => [w, url(`node_modules/@fontsource/inter/files/inter-latin-${w}-normal.woff2`)]));
const { html, nbGenerees } = construire(9, 4, {
  logo: url('public/logos/crf-perfection-couleur.png'),
  logoBlanc: url('public/logos/crf-perfection-blanc.png'),
  fonds: { partie2: url('images/catalogue-pdf/img-047.jpg'), partie3: url('images/catalogue-pdf/img-304.jpg') },
  photos: [url('images/catalogue-pdf/img-244.jpg'), url('images/catalogue-pdf/img-233.jpg'), url('images/catalogue-pdf/img-039.jpg')],
  fontes,
});
await vite.close();

const dossier = await mkdtemp(join(tmpdir(), 'catalogue-'));
const fichierHtml = join(dossier, 'catalogue.html');
await writeFile(fichierHtml, html);
const navigateur = await chromium.launch();
const page = await navigateur.newPage();
await page.goto(pathToFileURL(fichierHtml).href, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
// Une fiche doit tenir sur une page : on resserre la mise en page si le contenu déborde.
const debords = await page.evaluate(() => {
  const trop = (p) => { const c = p.querySelector('.corps'); return c && c.scrollHeight > c.clientHeight + 1; };
  const res = [];
  for (const p of document.querySelectorAll('.page')) {
    if (trop(p)) p.classList.add('dense');
    if (trop(p)) p.classList.add('dense2');
    if (trop(p)) res.push(p.querySelector('h1')?.textContent ?? '?');
  }
  return res;
});
if (debords.length) { console.error('Pages qui débordent encore :', debords); process.exitCode = 1; }
const genere = await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true });
await navigateur.close();
await rm(dossier, { recursive: true });

const v3 = await PDFDocument.load(await readFile(V3));
const gen = await PDFDocument.load(genere);
if (gen.getPageCount() !== nbGenerees + 1) throw new Error(`Pages générées : ${gen.getPageCount()} au lieu de ${nbGenerees + 1}`);
const doc = await PDFDocument.create();
const copier = async (src, idx) => (await doc.copyPages(src, idx)).forEach((p) => doc.addPage(p));
await copier(v3, AVANT.map((n) => n - 1));
await copier(gen, [0]);
await copier(v3, PARTIE1.map((n) => n - 1));
await copier(gen, Array.from({ length: nbGenerees }, (_, i) => i + 1));
await copier(v3, [DOS - 1]);
doc.setTitle('CRF Perfection · Catalogue de formation 2027');
doc.setAuthor('CRF Perfection');
doc.setCreationDate(new Date());
await writeFile(SORTIE, await doc.save());
console.log(`catalogue PDF : ${doc.getPageCount()} pages → ${SORTIE}`);
