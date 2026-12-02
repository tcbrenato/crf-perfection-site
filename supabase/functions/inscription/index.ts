// Fonction « inscription » : enregistre la demande, produit le PDF récapitulatif, envoie les e-mails.
// Les e-mails partent seulement si RESEND_API_KEY est défini (secret de la fonction, réglé dans Supabase).
import { pdf, T, textes } from './pdf.ts';
import { mailClient, mailEquipe } from './emails.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const RESEND = Deno.env.get('RESEND_API_KEY') ?? '';
const FROM = Deno.env.get('MAIL_FROM') ?? 'CRF Perfection <inscriptions@crfperfection.pro>';
const REPONDRE_A = Deno.env.get('MAIL_REPLY_TO') ?? 'contact@crfperfection.pro';
const NOTIFY = (Deno.env.get('MAIL_NOTIFY') ?? 'contact@crfperfection.pro').split(',').map((s) => s.trim()).filter(Boolean);
const SITE = 'https://crfperfection.pro';
const ORIGINES = ['https://crfperfection.pro', 'https://www.crfperfection.pro', 'http://localhost:4173', 'http://localhost:5173'];

type Lang = 'fr' | 'en';

function cors(origin: string | null) {
  const o = origin && ORIGINES.includes(origin) ? origin : ORIGINES[0];
  return { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Headers': 'content-type, apikey, authorization, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin' };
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
      const t = textes(lang, d.formule);
      const demande = { ...d, numero: res.numero, lang, items, nb_participants: d.nb_participants } as any;
      await mail([String(d.email).trim()], t.sujetClient(res.numero), mailClient(demande), pdf64, res.numero, REPONDRE_A);
      await mail(NOTIFY, d.formule === 'conseil' ? `Demande de proposition ${res.numero} · ${String(d.organisation ?? '')}` : T.fr.sujetEquipe(res.numero, String(d.organisation ?? '')), mailEquipe(demande), pdf64, res.numero, String(d.email).trim());
      emails = 'envoyes';
    } catch (e) { console.error(e); emails = 'echec'; }
  }
  return json({ ok: true, numero: res.numero, pdf: pdf64, emails });
});
