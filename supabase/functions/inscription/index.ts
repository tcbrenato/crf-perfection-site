// Fonction « inscription » : enregistre la demande, produit le PDF récapitulatif, envoie les e-mails.
// Les e-mails partent seulement si RESEND_API_KEY est défini (secret de la fonction, réglé dans Supabase).
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'npm:pdf-lib@1.17.1';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const RESEND = Deno.env.get('RESEND_API_KEY') ?? '';
const FROM = Deno.env.get('MAIL_FROM') ?? 'CRF Perfection <inscriptions@crfperfection.pro>';
const REPONDRE_A = Deno.env.get('MAIL_REPLY_TO') ?? 'contact@crfperfection.pro';
const NOTIFY = (Deno.env.get('MAIL_NOTIFY') ?? 'contact@crfperfection.pro').split(',').map((s) => s.trim()).filter(Boolean);
const SITE = 'https://crfperfection.pro';
const ORIGINES = ['https://crfperfection.pro', 'https://www.crfperfection.pro', 'http://localhost:4173', 'http://localhost:5173'];

const NAVY = rgb(27 / 255, 42 / 255, 65 / 255);
const BORDEAUX = rgb(150 / 255, 17 / 255, 28 / 255);
const MUTED = rgb(74 / 255, 88 / 255, 112 / 255);
const LIGHT = rgb(245 / 255, 246 / 255, 248 / 255);
const LINE = rgb(228 / 255, 231 / 255, 236 / 255);

type Lang = 'fr' | 'en';
const T = {
  fr: {
    titre: 'Récapitulatif de votre demande d’inscription', num: 'Demande n°', date: 'Date', formule: 'Formule choisie',
    formations: 'Formation(s) demandée(s)', code: 'Code', intitule: 'Intitulé', dates: 'Dates et lieu', part: 'Participants (estimation)',
    theme: 'Thème ou besoin', message: 'Message', coord: 'Vos coordonnées', nom: 'Nom', fonction: 'Fonction', org: 'Organisation',
    pays: 'Pays', email: 'E-mail', tel: 'Téléphone', suite: 'Et maintenant ?',
    suiteTxt: 'Notre équipe vous contacte sous 24 heures pour finaliser votre inscription : participants, tarifs et modalités. Aucun paiement n’est demandé à ce stade.',
    pied: 'CRF Perfection · Centre de Recherche et de Formation · contact@crfperfection.pro · +229 01 69 30 30 19 · crfperfection.pro',
    formules: { inter: 'Formation inter-entreprises', sur_mesure: 'Formation sur mesure', webinaire: 'Webinaire', copaf: 'COPAF 2027 (pré-inscription)', conseil: 'Être conseillé' } as Record<string, string>,
    sujetClient: (n: string) => `Votre demande d’inscription ${n} · CRF Perfection`,
    sujetEquipe: (n: string, o: string) => `Nouvelle demande ${n} · ${o}`,
    mailClient: (nom: string, n: string) => `<p>Bonjour ${nom},</p><p>Nous avons bien reçu votre demande d’inscription <strong>${n}</strong>. Vous trouverez le récapitulatif en pièce jointe.</p><p>Notre équipe vous contacte <strong>sous 24 heures</strong> pour finaliser votre inscription (participants, tarifs et modalités). Aucun paiement n’est demandé à ce stade.</p><p>Cordialement,<br>L’équipe CRF Perfection<br>contact@crfperfection.pro · +229 01 69 30 30 19</p>`,
  },
  en: {
    titre: 'Summary of your registration request', num: 'Request no.', date: 'Date', formule: 'Selected option',
    formations: 'Requested course(s)', code: 'Code', intitule: 'Title', dates: 'Dates and venue', part: 'Participants (estimate)',
    theme: 'Topic or need', message: 'Message', coord: 'Your details', nom: 'Name', fonction: 'Position', org: 'Organisation',
    pays: 'Country', email: 'Email', tel: 'Phone', suite: 'What happens next?',
    suiteTxt: 'Our team will contact you within 24 hours to finalise your registration: participants, fees and arrangements. No payment is required at this stage.',
    pied: 'CRF Perfection · Centre de Recherche et de Formation · contact@crfperfection.pro · +229 01 69 30 30 19 · crfperfection.pro',
    formules: { inter: 'Open (multi-company) course', sur_mesure: 'Tailored in-house training', webinaire: 'Webinar', copaf: 'COPAF 2027 (pre-registration)', conseil: 'Get advice' } as Record<string, string>,
    sujetClient: (n: string) => `Your registration request ${n} · CRF Perfection`,
    sujetEquipe: (n: string, o: string) => `New request ${n} · ${o}`,
    mailClient: (nom: string, n: string) => `<p>Dear ${nom},</p><p>We have received your registration request <strong>${n}</strong>. Please find the summary attached.</p><p>Our team will contact you <strong>within 24 hours</strong> to finalise your registration (participants, fees and arrangements). No payment is required at this stage.</p><p>Kind regards,<br>The CRF Perfection team<br>contact@crfperfection.pro · +229 01 69 30 30 19</p>`,
  },
};

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

function cors(origin: string | null) {
  const o = origin && ORIGINES.includes(origin) ? origin : ORIGINES[0];
  return { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Headers': 'content-type, apikey, authorization, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin' };
}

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

async function pdf(d: Record<string, any>, items: any[], numero: string, lang: Lang) {
  const t = T[lang];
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

async function mail(to: string[], subject: string, html: string, pdf64: string, numero: string, replyTo?: string) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${RESEND}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM, to, subject, html, ...(replyTo ? { reply_to: replyTo } : {}), attachments: [{ filename: `CRF-Perfection-${numero}.pdf`, content: pdf64 }] }),
  });
  if (!r.ok) throw new Error(`resend ${r.status}: ${(await r.text()).slice(0, 200)}`);
}

Deno.serve(async (req) => {
  const h = cors(req.headers.get('origin'));
  if (req.method === 'OPTIONS') return new Response(null, { headers: h });
  if (req.method !== 'POST') return new Response('Méthode non autorisée', { status: 405, headers: h });
  const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...h, 'Content-Type': 'application/json' } });

  let d: Record<string, any>;
  try { d = await req.json(); } catch { return json({ erreur: 'requete_invalide' }, 400); }
  const lang: Lang = d.langue === 'en' ? 'en' : 'fr';

  // 1. Enregistrement (validation, honeypot et limitation de débit dans la fonction SQL)
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/submit_demande`, {
    method: 'POST', headers: { apikey: ANON, Authorization: `Bearer ${ANON}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ p: d }),
  });
  const res = await r.json().catch(() => ({}));
  if (!r.ok) return json({ erreur: String(res?.message ?? 'echec') }, r.status === 400 ? 400 : 422);
  if (!res?.numero) return json({ ok: true, numero: null }); // honeypot : on ne dit rien

  // 2. Intitulés depuis la base (jamais depuis le formulaire)
  const codes: string[] = (res.codes ?? []);
  let items: any[] = [];
  if (codes.length) {
    const q = await fetch(`${SUPABASE_URL}/rest/v1/formations?select=code,intitule,intitule_en,lieu,lieu_en,periode,periode_en&code=in.(${codes.join(',')})`, { headers: { apikey: ANON, Authorization: `Bearer ${ANON}` } });
    const rows = await q.json();
    items = codes.map((c) => rows.find((x: any) => x.code === c)).filter(Boolean).map((x: any) => ({
      code: x.code, intitule: lang === 'en' ? (x.intitule_en ?? x.intitule) : x.intitule,
      detail: [lang === 'en' ? x.periode_en : x.periode, lang === 'en' ? x.lieu_en : x.lieu].filter(Boolean).join(' · '),
    }));
  }

  // 3. PDF
  const pdf64 = await pdf(d, items, res.numero, lang);

  // 4. E-mails (si un service d'envoi est configuré)
  let emails = 'desactives';
  if (RESEND) {
    try {
      const t = T[lang];
      await mail([String(d.email).trim()], t.sujetClient(res.numero), t.mailClient(esc(String(d.nom ?? '')), res.numero), pdf64, res.numero, REPONDRE_A);
      const lignesEquipe = [
        ['Formule', T.fr.formules[d.formule] ?? d.formule], ['Formations', items.map((i) => `${i.code} · ${esc(i.intitule)}`).join('<br>')],
        ['Participants (estimation)', d.nb_participants], ['Thème / besoin', d.theme], ['Message', d.message],
        ['Nom', d.nom], ['Fonction', d.fonction], ['Organisation', d.organisation], ['Pays', d.pays], ['E-mail', d.email], ['Téléphone', d.telephone], ['Langue', lang],
      ].filter(([, v]) => v).map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#4a5870">${k}</td><td style="padding:4px 0"><strong>${k === 'Formations' ? v : esc(String(v))}</strong></td></tr>`).join('');
      await mail(NOTIFY, T.fr.sujetEquipe(res.numero, String(d.organisation ?? '')), `<p>Nouvelle demande d’inscription <strong>${res.numero}</strong> à traiter sous 24 h.</p><table>${lignesEquipe}</table><p>Voir aussi : ${SITE}/admin/</p>`, pdf64, res.numero, String(d.email).trim());
      emails = 'envoyes';
    } catch (e) { console.error(e); emails = 'echec'; }
  }
  return json({ ok: true, numero: res.numero, pdf: pdf64, emails });
});
