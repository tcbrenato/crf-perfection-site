// Fonction « admin » : actions du panneau d'administration (réservées aux comptes de la table admins).
//  - pdf   : régénère le PDF récapitulatif d'une demande
//  - email : envoie un e-mail mis en forme (avec PDF joint en option) et l'inscrit au journal
import { pdf } from './pdf.ts';
import { mailLibre } from './emails.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const RESEND = Deno.env.get('RESEND_API_KEY') ?? '';
const FROM = Deno.env.get('MAIL_FROM_EQUIPE') ?? 'CRF Perfection <contact@crfperfection.pro>';
const REPONDRE_A = Deno.env.get('MAIL_REPLY_TO') ?? 'contact@crfperfection.pro';
const ORIGINES = ['https://crfperfection.pro', 'https://www.crfperfection.pro', 'http://localhost:4173', 'http://localhost:5173'];

const cors = (o: string | null) => ({
  'Access-Control-Allow-Origin': o && ORIGINES.includes(o) ? o : ORIGINES[0],
  'Access-Control-Allow-Headers': 'content-type, apikey, authorization, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin',
});
const emailOk = (e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) && e.length <= 254;

Deno.serve(async (req) => {
  const h = cors(req.headers.get('origin'));
  if (req.method === 'OPTIONS') return new Response(null, { headers: h });
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...h, 'Content-Type': 'application/json' } });
  if (req.method !== 'POST') return json({ erreur: 'methode' }, 405);

  // Qui appelle ? (jeton de session du compte connecté)
  const auth = req.headers.get('authorization') ?? '';
  const hdr = { apikey: ANON, Authorization: auth };
  const u = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: hdr });
  if (!u.ok) return json({ erreur: 'non_connecte' }, 401);
  const user = await u.json();
  const adm = await fetch(`${SUPABASE_URL}/rest/v1/admins?select=user_id&user_id=eq.${user.id}`, { headers: hdr });
  if (!adm.ok || (await adm.json()).length === 0) return json({ erreur: 'non_autorise' }, 403);

  const body = await req.json().catch(() => ({}));
  const db = (path: string) => fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers: hdr }).then((r) => r.json());
  const journal = (action: string, cible: string, details: unknown) => fetch(`${SUPABASE_URL}/rest/v1/journal`, {
    method: 'POST', headers: { ...hdr, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ acteur: user.email, action, cible, details }),
  });

  async function pdfDe(id: number) {
    const [i] = await db(`inscriptions?id=eq.${Number(id)}&select=*,inscription_items(code,formations(intitule,intitule_en,lieu,lieu_en,periode,periode_en))`);
    if (!i) return null;
    const lang = i.langue === 'en' ? 'en' : 'fr';
    const items = (i.inscription_items ?? []).map((it: any) => ({
      code: it.code, intitule: lang === 'en' ? (it.formations?.intitule_en ?? it.formations?.intitule) : it.formations?.intitule,
      detail: [lang === 'en' ? it.formations?.periode_en : it.formations?.periode, lang === 'en' ? it.formations?.lieu_en : it.formations?.lieu].filter(Boolean).join(' · '),
    }));
    const d = { formule: i.formule ?? (i.type_demande === 'copaf' ? 'copaf' : i.type_demande === 'sur_mesure' ? 'sur_mesure' : 'inter'),
      nom: i.contact_nom, fonction: i.contact_fonction, organisation: i.organisation, pays: i.pays, email: i.contact_email, telephone: i.contact_telephone,
      nb_participants: i.nb_participants_estime, theme: i.theme ?? i.besoins, message: i.message };
    return { numero: i.numero as string, b64: await pdf(d, items, i.numero, lang) };
  }

  if (body.action === 'pdf') {
    const r = await pdfDe(body.id);
    return r ? json({ numero: r.numero, pdf: r.b64 }) : json({ erreur: 'introuvable' }, 404);
  }

  if (body.action === 'email') {
    if (!RESEND) return json({ erreur: 'emails_desactives' }, 503);
    const to = (Array.isArray(body.to) ? body.to : [body.to]).map((x: string) => String(x).trim().toLowerCase()).filter(emailOk);
    const sujet = String(body.sujet ?? '').slice(0, 200).trim();
    const message = String(body.message ?? '').slice(0, 20000).trim();
    if (!to.length || to.length > 50 || !sujet || !message) return json({ erreur: 'champs_invalides' }, 400);
    const pj = body.joindre_pdf_de ? await pdfDe(body.joindre_pdf_de) : null;
    const html = mailLibre(sujet, message, body.langue === 'en' ? 'en' : 'fr');
    // Un e-mail par destinataire : personne ne voit l'adresse des autres.
    const echecs: string[] = [];
    for (const dest of to) {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST', headers: { Authorization: `Bearer ${RESEND}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: FROM, to: [dest], subject: sujet, html, reply_to: REPONDRE_A,
          ...(pj ? { attachments: [{ filename: `CRF-Perfection-${pj.numero}.pdf`, content: pj.b64 }] } : {}) }),
      });
      if (!r.ok) echecs.push(dest);
      if (to.length > 1) await new Promise((ok) => setTimeout(ok, 250)); // limite de débit de Resend
    }
    const envoyes = to.length - echecs.length;
    if (!envoyes) return json({ erreur: 'envoi_echoue' }, 502);
    await journal('email_envoye', body.cible ?? (to.length === 1 ? to[0] : `${envoyes} destinataires`), { sujet, destinataires: envoyes, echecs: echecs.length, pdf: !!pj });
    return json({ ok: true, envoyes, echecs });
  }

  return json({ erreur: 'action_inconnue' }, 400);
});
