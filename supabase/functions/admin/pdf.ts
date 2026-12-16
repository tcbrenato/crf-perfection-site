// Génération du PDF récapitulatif d'une demande (partagé par les fonctions « inscription » et « admin »).
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'npm:pdf-lib@1.17.1';

const SITE = 'https://crfperfection.pro';
const NAVY = rgb(27 / 255, 42 / 255, 65 / 255);
const BORDEAUX = rgb(150 / 255, 17 / 255, 28 / 255);
const MUTED = rgb(74 / 255, 88 / 255, 112 / 255);
const LIGHT = rgb(245 / 255, 246 / 255, 248 / 255);
const LINE = rgb(228 / 255, 231 / 255, 236 / 255);

export type Lang = 'fr' | 'en';
export const T = {
  fr: {
    titre: 'Récapitulatif de votre demande d’inscription', num: 'Demande n°', date: 'Date', formule: 'Formule choisie',
    formations: 'Formation(s) demandée(s)', code: 'Code', intitule: 'Intitulé', dates: 'Dates et lieu', part: 'Participants (estimation)',
    theme: 'Thème ou besoin', message: 'Message', coord: 'Vos coordonnées', nom: 'Nom', fonction: 'Fonction', org: 'Organisation',
    pays: 'Pays', email: 'E-mail', tel: 'Téléphone', suite: 'Et maintenant ?',
    participants: 'Participants', organisation: 'Organisation et suivi', pec: 'Prise en charge des frais', suivi: 'Suivi du dossier', aide: 'Aide demandée',
    pecs: { organisation: 'Par l’organisation (port, entreprise)', participant: 'Par le participant', mixte: 'Mixte', a_definir: 'À définir' } as Record<string, string>,
    heb: 'Hébergement', visa: 'Visa',
    suiteTxt: 'Notre équipe vous contacte sous 24 heures pour finaliser votre inscription : participants, tarifs et modalités. Aucun paiement n’est demandé à ce stade.',
    pied: 'CRF Perfection · Centre de Recherche et de Formation · contact@crfperfection.pro · +229 01 69 30 30 19 · crfperfection.pro',
    formules: { inter: 'Formation inter-entreprises', sur_mesure: 'Formation sur mesure', webinaire: 'Webinaire', copaf: 'COPAF 2027 (pré-inscription)', conseil: 'Demande de proposition' } as Record<string, string>,
    sujetClient: (n: string) => `Votre demande d’inscription ${n} · CRF Perfection`,
    sujetEquipe: (n: string, o: string) => `Nouvelle demande ${n} · ${o}`,
  },
  en: {
    titre: 'Summary of your registration request', num: 'Request no.', date: 'Date', formule: 'Selected option',
    formations: 'Requested course(s)', code: 'Code', intitule: 'Title', dates: 'Dates and venue', part: 'Participants (estimate)',
    theme: 'Topic or need', message: 'Message', coord: 'Your details', nom: 'Name', fonction: 'Position', org: 'Organisation',
    pays: 'Country', email: 'Email', tel: 'Phone', suite: 'What happens next?',
    participants: 'Participants', organisation: 'Funding and follow-up', pec: 'Fees paid by', suivi: 'Follow-up contact', aide: 'Assistance requested',
    pecs: { organisation: 'The organisation (port, company)', participant: 'The participant', mixte: 'Shared', a_definir: 'To be decided' } as Record<string, string>,
    heb: 'Accommodation', visa: 'Visa',
    suiteTxt: 'Our team will contact you within 24 hours to finalise your registration: participants, fees and arrangements. No payment is required at this stage.',
    pied: 'CRF Perfection · Centre de Recherche et de Formation · contact@crfperfection.pro · +229 01 69 30 30 19 · crfperfection.pro',
    formules: { inter: 'Open (multi-company) course', sur_mesure: 'Tailored in-house training', webinaire: 'Webinar', copaf: 'COPAF 2027 (pre-registration)', conseil: 'Request for a proposal' } as Record<string, string>,
    sujetClient: (n: string) => `Your registration request ${n} · CRF Perfection`,
    sujetEquipe: (n: string, o: string) => `New request ${n} · ${o}`,
  },
};

/** Formule « conseil » (bouton « Demander une proposition ») : vocabulaire neutre, sans « inscription ». */
const PROPOSITION = {
  fr: {
    titre: 'Récapitulatif de votre demande de proposition',
    suiteTxt: 'Notre équipe vous contacte sous 24 heures pour préciser votre besoin et vous adresser une proposition adaptée. Aucun engagement n’est pris à ce stade.',
    sujetClient: (n: string) => `Votre demande de proposition ${n} · CRF Perfection`,
  },
  en: {
    titre: 'Summary of your request for a proposal',
    suiteTxt: 'Our team will contact you within 24 hours to clarify your needs and send you a tailored proposal. No commitment is made at this stage.',
    sujetClient: (n: string) => `Your request for a proposal ${n} · CRF Perfection`,
  },
};
export const textes = (lang: Lang, formule?: string) => (formule === 'conseil' ? { ...T[lang], ...PROPOSITION[lang] } : T[lang]);

/** Garde uniquement les caractères que la police standard du PDF sait écrire. */
function propre(font: PDFFont, s: string) {
  const r = (s ?? '').replace(/[\u202f\u00a0]/g, ' ').replace(/\u1d49/g, 'e').replace(/[\u201c\u201d]/g, '"');
  let out = '';
  for (const ch of r) { try { font.encodeText(ch); out += ch; } catch { out += '?'; } }
  return out;
}

function lignes(font: PDFFont, size: number, texte: string, largeur: number) {
  const mots = propre(font, texte).split(/\s+/); const res: string[] = []; let cur = '';
  for (const m of mots) {
    const essai = cur ? `${cur} ${m}` : m;
    if (font.widthOfTextAtSize(essai, size) > largeur && cur) { res.push(cur); cur = m; } else cur = essai;
  }
  if (cur) res.push(cur);
  return res;
}

export async function pdf(d: Record<string, any>, items: any[], numero: string, lang: Lang) {
  const t = textes(lang, d.formule);
  const doc = await PDFDocument.create();
  doc.setTitle(`${t.titre} ${numero}`); doc.setAuthor('CRF Perfection');
  let page: PDFPage = doc.addPage([595.28, 841.89]);
  const reg = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const W = 595.28, M = 48; let y = 841.89;
  const pied = () => page.drawText(propre(reg, t.pied), { x: M, y: 30, size: 8, font: reg, color: MUTED });
  /** Nouvelle page si la place restante est insuffisante. */
  const place = (besoin: number) => { if (y - besoin < 70) { pied(); page = doc.addPage([595.28, 841.89]); y = 841.89 - 60; } };

  // Bandeau bleu nuit + logo blanc
  page.drawRectangle({ x: 0, y: y - 110, width: W, height: 110, color: NAVY });
  try {
    const png = await (await fetch(`${SITE}/logos/crf-perfection-blanc.png`)).arrayBuffer();
    const img = await doc.embedPng(png); const h = 34; const w = (img.width / img.height) * h;
    page.drawImage(img, { x: M, y: y - 72, width: w, height: h });
  } catch { page.drawText('CRF PERFECTION', { x: M, y: y - 62, size: 20, font: bold, color: rgb(1, 1, 1) }); }
  page.drawRectangle({ x: 0, y: y - 114, width: W, height: 4, color: BORDEAUX });
  y -= 150;

  page.drawText(propre(bold, t.titre), { x: M, y, size: 17, font: bold, color: NAVY }); y -= 24;
  const date = new Date().toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  page.drawText(propre(reg, `${t.num} ${numero}  ·  ${t.date} : ${date}`), { x: M, y, size: 10.5, font: reg, color: MUTED }); y -= 30;

  const titreSection = (s: string) => {
    place(60);
    page.drawText(propre(bold, s.toUpperCase()), { x: M, y, size: 9, font: bold, color: BORDEAUX }); y -= 8;
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.8, color: LINE }); y -= 16;
  };
  const champ = (k: string, v?: string | number | null) => {
    if (v === undefined || v === null || v === '') return;
    place(40);
    page.drawText(propre(reg, k), { x: M, y, size: 9.5, font: reg, color: MUTED });
    const ls = lignes(bold, 10.5, String(v), W - 2 * M - 140);
    ls.forEach((l, i) => page.drawText(l, { x: M + 140, y: y - i * 14, size: 10.5, font: bold, color: NAVY }));
    y -= 14 * Math.max(1, ls.length) + 6;
  };

  titreSection(t.formule);
  page.drawRectangle({ x: M, y: y - 10, width: W - 2 * M, height: 28, color: LIGHT });
  page.drawText(propre(bold, t.formules[d.formule] ?? d.formule), { x: M + 12, y: y, size: 12, font: bold, color: NAVY }); y -= 40;

  if (items.length) {
    titreSection(t.formations);
    for (const it of items) {
      place(50);
      page.drawRectangle({ x: M, y: y - 4, width: 34, height: 18, color: NAVY });
      page.drawText(propre(bold, it.code), { x: M + 7, y: y + 1, size: 9.5, font: bold, color: rgb(1, 1, 1) });
      const ls = lignes(bold, 10.5, it.intitule, W - 2 * M - 50);
      ls.forEach((l, i) => page.drawText(l, { x: M + 46, y: y + 1 - i * 14, size: 10.5, font: bold, color: NAVY }));
      y -= 14 * ls.length;
      if (it.detail) { page.drawText(propre(reg, it.detail), { x: M + 46, y: y + 1, size: 9.5, font: reg, color: MUTED }); y -= 14; }
      y -= 10;
    }
    y -= 4;
  }
  if (d.nb_participants || d.theme || d.message) {
    champ(t.part, d.nb_participants); champ(t.theme, d.theme); champ(t.message, d.message); y -= 8;
  }
  const parts = (Array.isArray(d.participants) ? d.participants : []).filter((x: any) => String(x?.nom ?? '').trim());
  if (parts.length) {
    titreSection(`${t.participants} (${parts.length})`);
    parts.forEach((x: any, i: number) => {
      const qui = [x.prenom, x.nom].filter(Boolean).join(' ');
      champ(`${i + 1}.`, [qui, x.fonction, x.email].filter(Boolean).join(' · '));
    });
    y -= 6;
  }
  const aides = [d.aide_hebergement ? t.heb : '', d.aide_visa ? t.visa : ''].filter(Boolean).join(', ');
  const suivi = [d.suivi_nom, d.suivi_fonction, d.suivi_email, d.suivi_telephone].filter(Boolean).join(' · ');
  if (d.prise_en_charge || suivi || aides) {
    titreSection(t.organisation);
    champ(t.pec, d.prise_en_charge ? t.pecs[d.prise_en_charge] ?? d.prise_en_charge : null); champ(t.suivi, suivi); champ(t.aide, aides); y -= 6;
  }
  titreSection(t.coord);
  champ(t.nom, d.nom); champ(t.fonction, d.fonction); champ(t.org, d.organisation); champ(t.pays, d.pays); champ(t.email, d.email); champ(t.tel, d.telephone);
  y -= 10;

  // Encadré « et maintenant »
  const ls = lignes(reg, 10.5, t.suiteTxt, W - 2 * M - 32);
  const h = 34 + ls.length * 15;
  place(h + 20);
  page.drawRectangle({ x: M, y: y - h + 14, width: W - 2 * M, height: h, color: NAVY });
  page.drawText(propre(bold, t.suite), { x: M + 16, y: y - 6, size: 11.5, font: bold, color: rgb(1, 1, 1) });
  ls.forEach((l, i) => page.drawText(l, { x: M + 16, y: y - 26 - i * 15, size: 10.5, font: reg, color: rgb(1, 1, 1) }));

  pied();
  return await doc.saveAsBase64();
}

