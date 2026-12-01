// PDF d'une facture proforma. Les textes de règlement et mentions viennent de l'équipe (table parametres / proforma) :
// aucune coordonnée bancaire ni mention légale n'est inventée ici.
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'npm:pdf-lib@1.17.1';

const SITE = 'https://crfperfection.pro';
const NAVY = rgb(27 / 255, 42 / 255, 65 / 255);
const BORDEAUX = rgb(150 / 255, 17 / 255, 28 / 255);
const MUTED = rgb(74 / 255, 88 / 255, 112 / 255);
const LIGHT = rgb(245 / 255, 246 / 255, 248 / 255);
const LINE = rgb(228 / 255, 231 / 255, 236 / 255);
const BLANC = rgb(1, 1, 1);

export interface Ligne { designation: string; detail?: string; quantite: number; prix: number }
export interface Proforma {
  numero: string; created_at: string; validite_jours: number; devise: 'EUR' | 'XOF' | 'USD';
  client_organisation: string; client_nom?: string | null; client_email?: string | null; client_adresse?: string | null; client_pays?: string | null;
  lignes: Ligne[]; remise_pct: number; conditions?: string | null; notes?: string | null; demande?: string | null;
}

const SYMB = { EUR: 'EUR', XOF: 'FCFA', USD: 'USD' };
export function montant(n: number, devise: Proforma['devise']) {
  const dec = devise === 'XOF' ? 0 : 2;
  const [e, d] = Math.abs(n).toFixed(dec).split('.');
  const ent = e.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${n < 0 ? '-' : ''}${ent}${d ? ',' + d : ''} ${SYMB[devise]}`;
}
export function totaux(p: Pick<Proforma, 'lignes' | 'remise_pct'>) {
  const sous = p.lignes.reduce((s, l) => s + (Number(l.quantite) || 0) * (Number(l.prix) || 0), 0);
  const remise = Math.round(sous * (Number(p.remise_pct) || 0)) / 100;
  return { sous, remise, total: sous - remise };
}

function propre(font: PDFFont, s: string) {
  const r = (s ?? '').replace(/[  ]/g, ' ').replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
  let out = '';
  for (const ch of r) { try { font.encodeText(ch); out += ch; } catch { out += '?'; } }
  return out;
}
function couper(font: PDFFont, size: number, texte: string, largeur: number) {
  const res: string[] = [];
  for (const para of String(texte ?? '').split(/\n/)) {
    const mots = propre(font, para).split(/\s+/).filter(Boolean); let cur = '';
    for (const m of mots) {
      const essai = cur ? `${cur} ${m}` : m;
      if (font.widthOfTextAtSize(essai, size) > largeur && cur) { res.push(cur); cur = m; } else cur = essai;
    }
    res.push(cur);
  }
  return res;
}

export async function proformaPdf(p: Proforma) {
  const doc = await PDFDocument.create();
  doc.setTitle(`Facture proforma ${p.numero}`); doc.setAuthor('CRF Perfection');
  const reg = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const W = 595.28, H = 841.89, M = 48;
  let page: PDFPage = doc.addPage([W, H]); let y = H;
  const pied = () => page.drawText(propre(reg, 'CRF Perfection · Centre de Recherche et de Formation · contact@crfperfection.pro · +229 01 69 30 30 19 · crfperfection.pro'), { x: M, y: 30, size: 8, font: reg, color: MUTED });
  const place = (b: number) => { if (y - b < 80) { pied(); page = doc.addPage([W, H]); y = H - 60; } };
  const txt = (s: string, x: number, yy: number, size: number, f = reg, color = NAVY) => page.drawText(propre(f, s), { x, y: yy, size, font: f, color });
  const droite = (s: string, xd: number, yy: number, size: number, f = reg, color = NAVY) => txt(s, xd - f.widthOfTextAtSize(propre(f, s), size), yy, size, f, color);

  // Bandeau
  page.drawRectangle({ x: 0, y: H - 110, width: W, height: 110, color: NAVY });
  try {
    const png = await (await fetch(`${SITE}/logos/crf-perfection-blanc.png`)).arrayBuffer();
    const img = await doc.embedPng(png); const h = 34; const w = (img.width / img.height) * h;
    page.drawImage(img, { x: M, y: H - 72, width: w, height: h });
  } catch { txt('CRF PERFECTION', M, H - 62, 20, bold, BLANC); }
  droite('FACTURE PROFORMA', W - M, H - 52, 15, bold, BLANC);
  droite(p.numero, W - M, H - 72, 11, reg, BLANC);
  page.drawRectangle({ x: 0, y: H - 114, width: W, height: 4, color: BORDEAUX });
  y = H - 150;

  // Émetteur / client
  const date = new Date(p.created_at);
  const fin = new Date(date.getTime() + p.validite_jours * 86_400_000);
  const fr = (d: Date) => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const col = (W - 2 * M - 20) / 2;
  txt('ÉMETTEUR', M, y, 9, bold, BORDEAUX); txt('CLIENT', M + col + 20, y, 9, bold, BORDEAUX); y -= 18;
  const emetteur = ['CRF Perfection', 'Centre de Recherche et de Formation', 'contact@crfperfection.pro', '+229 01 69 30 30 19', 'crfperfection.pro'];
  const client = [p.client_organisation, p.client_nom ? `À l'attention de ${p.client_nom}` : '', ...(p.client_adresse ?? '').split('\n'), p.client_pays ?? '', p.client_email ?? ''].filter(Boolean);
  const hBloc = Math.max(emetteur.length, client.length) * 14;
  emetteur.forEach((l, i) => txt(l, M, y - i * 14, 10, i === 0 ? bold : reg, i === 0 ? NAVY : MUTED));
  client.forEach((l, i) => { const f = i === 0 ? bold : reg; txt(couper(f, 10, l, col)[0] ?? '', M + col + 20, y - i * 14, 10, f, i === 0 ? NAVY : MUTED); });
  y -= hBloc + 14;

  // Références
  page.drawRectangle({ x: M, y: y - 30, width: W - 2 * M, height: 40, color: LIGHT });
  const refs: [string, string][] = [['Date', fr(date)], ['Valable jusqu’au', fr(fin)], ['Devise', SYMB[p.devise]], ...(p.demande ? [['Demande', p.demande] as [string, string]] : [])];
  const cw = (W - 2 * M) / refs.length;
  refs.forEach(([k, v], i) => { txt(k, M + 12 + i * cw, y - 4, 8.5, reg, MUTED); txt(v, M + 12 + i * cw, y - 19, 10.5, bold); });
  y -= 56;

  // Tableau
  const xQ = W - M - 190, xPU = W - M - 95, xT = W - M;
  const entete = () => {
    page.drawRectangle({ x: M, y: y - 8, width: W - 2 * M, height: 24, color: NAVY });
    txt('Désignation', M + 10, y, 9.5, bold, BLANC); droite('Qté', xQ, y, 9.5, bold, BLANC);
    droite('Prix unitaire', xPU, y, 9.5, bold, BLANC); droite('Montant', xT - 10, y, 9.5, bold, BLANC);
    y -= 30;
  };
  entete();
  for (const l of p.lignes) {
    const ls = couper(bold, 10, l.designation, xQ - M - 60);
    const ds = l.detail ? couper(reg, 9, l.detail, xQ - M - 60) : [];
    const h = ls.length * 13 + ds.length * 12 + 12;
    if (y - h < 80) { pied(); page = doc.addPage([W, H]); y = H - 60; entete(); }
    ls.forEach((s, i) => txt(s, M + 10, y - i * 13, 10, bold));
    ds.forEach((s, i) => txt(s, M + 10, y - ls.length * 13 - i * 12, 9, reg, MUTED));
    droite(String(l.quantite), xQ, y, 10); droite(montant(Number(l.prix) || 0, p.devise), xPU, y, 10);
    droite(montant((Number(l.quantite) || 0) * (Number(l.prix) || 0), p.devise), xT - 10, y, 10, bold);
    y -= h;
    page.drawLine({ start: { x: M, y: y + 6 }, end: { x: W - M, y: y + 6 }, thickness: 0.6, color: LINE });
    y -= 10;
  }

  // Totaux
  const t = totaux(p);
  place(90); y -= 6;
  const ligneTot = (k: string, v: string, fort = false) => { txt(k, xQ - 60, y, fort ? 11 : 10, fort ? bold : reg, fort ? NAVY : MUTED); droite(v, xT - 10, y, fort ? 11 : 10, bold); y -= 18; };
  if (t.remise) { ligneTot('Sous-total', montant(t.sous, p.devise)); ligneTot(`Remise (${p.remise_pct} %)`, `- ${montant(t.remise, p.devise)}`); }
  page.drawRectangle({ x: xQ - 72, y: y - 10, width: xT - xQ + 72, height: 28, color: NAVY });
  txt('TOTAL', xQ - 60, y, 11, bold, BLANC); droite(montant(t.total, p.devise), xT - 10, y, 12, bold, BLANC); y -= 40;

  // Règlement, notes
  const bloc = (titre: string, corps?: string | null) => {
    if (!corps?.trim()) return;
    const ls = couper(reg, 9.5, corps, W - 2 * M);
    place(30 + Math.min(ls.length, 12) * 13);
    txt(titre.toUpperCase(), M, y, 9, bold, BORDEAUX); y -= 8;
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.8, color: LINE }); y -= 15;
    for (const s of ls) { place(14); txt(s, M, y, 9.5, reg); y -= 13; }
    y -= 10;
  };
  bloc('Modalités de règlement', p.conditions);
  bloc('Remarques', p.notes);
  place(30);
  txt('Document non contractuel tant que l’inscription n’est pas confirmée par CRF Perfection.', M, y, 8.5, reg, MUTED);

  pied();
  return await doc.saveAsBase64();
}
