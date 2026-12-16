// Fonction « admin » : actions du panneau d'administration.
//  Réservées aux comptes de la table admins :
//   - pdf            : régénère le PDF récapitulatif d'une demande
//   - proforma_pdf   : PDF d'une facture proforma
//   - email          : e-mail mis en forme (PDF de la demande ou proforma joint en option), inscrit au journal
//   - equipe_liste / equipe_inviter / equipe_role / equipe_retirer : gestion de l'équipe (rôle « administrateur » requis)
//   - newsletter_envoyer : envoie une campagne aux abonnés actifs (ou un test à une adresse)
//   - publier_site   : relance la publication du site (GitHub Actions) si GITHUB_DEPLOY_TOKEN est défini
//  Publique :
//   - mdp_oublie     : envoie un lien pour choisir son mot de passe, seulement si l'adresse est celle d'un membre
// L'authentification est faite ici (jeton de session vérifié auprès de Supabase Auth).
import { pdf } from './pdf.ts';
import { mailLibre, mailInvitation, mailNewsletter } from './emails.ts';
import { proformaPdf, totaux, type Proforma } from './proforma.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const RESEND = Deno.env.get('RESEND_API_KEY') ?? '';
const FROM = Deno.env.get('MAIL_FROM_EQUIPE') ?? 'CRF Perfection <contact@crfperfection.pro>';
const REPONDRE_A = Deno.env.get('MAIL_REPLY_TO') ?? 'contact@crfperfection.pro';
const SITE = 'https://crfperfection.pro';
const GITHUB = Deno.env.get('GITHUB_DEPLOY_TOKEN') ?? '';
const DEPOT = Deno.env.get('GITHUB_DEPOT') ?? 'tcbrenato/crf-perfection-site';
const ORIGINES = [SITE, 'https://www.crfperfection.pro', 'http://localhost:4173', 'http://localhost:5173'];

const cors = (o: string | null) => ({
  'Access-Control-Allow-Origin': o && ORIGINES.includes(o) ? o : ORIGINES[0],
  'Access-Control-Allow-Headers': 'content-type, apikey, authorization, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin',
});
const emailOk = (e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) && e.length <= 254;
const svc = { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, 'Content-Type': 'application/json' };

async function envoyer(to: string, subject: string, html: string, pj?: { nom: string; b64: string }) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${RESEND}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM, to: [to], subject, html, reply_to: REPONDRE_A, ...(pj ? { attachments: [{ filename: pj.nom, content: pj.b64 }] } : {}) }),
  });
  return r.ok;
}

/** Lien de connexion qui ne dépend pas de la « Site URL » de Supabase : /admin/#token_hash=…&type=… */
async function lienAcces(email: string, type: 'invite' | 'recovery') {
  const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/generate_link`, { method: 'POST', headers: svc, body: JSON.stringify({ type, email }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) return { erreur: String(d?.error_code ?? d?.msg ?? r.status) };
  const hash = d.hashed_token ?? d.properties?.hashed_token;
  const id = d.id ?? d.user?.id;
  return { id: id as string, lien: `${SITE}/admin/#token_hash=${encodeURIComponent(hash)}&type=${type}` };
}

Deno.serve(async (req) => {
  const h = cors(req.headers.get('origin'));
  if (req.method === 'OPTIONS') return new Response(null, { headers: h });
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...h, 'Content-Type': 'application/json' } });
  if (req.method !== 'POST') return json({ erreur: 'methode' }, 405);
  const body = await req.json().catch(() => ({}));

  // — Action publique : mot de passe oublié (réponse identique que l'adresse soit connue ou non)
  if (body.action === 'mdp_oublie') {
    const email = String(body.email ?? '').trim().toLowerCase();
    if (emailOk(email) && RESEND) {
      const m = await fetch(`${SUPABASE_URL}/rest/v1/admins?select=nom&email=eq.${encodeURIComponent(email)}`, { headers: svc }).then((r) => r.json()).catch(() => []);
      if (Array.isArray(m) && m.length) {
        const l = await lienAcces(email, 'recovery');
        if ('lien' in l) await envoyer(email, 'Choisir votre mot de passe · CRF Perfection', mailInvitation(m[0].nom ?? '', l.lien!, '', true));
      }
    }
    return json({ ok: true });
  }

  // — Qui appelle ? (jeton de session du compte connecté)
  const auth = req.headers.get('authorization') ?? '';
  const hdr = { apikey: ANON, Authorization: auth };
  const u = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: hdr });
  if (!u.ok) return json({ erreur: 'non_connecte' }, 401);
  const user = await u.json();
  // Double vérification : un compte protégé par un téléphone doit avoir passé le code (règle de la base, fonction mfa_ok)
  const mfaOk = await fetch(`${SUPABASE_URL}/rest/v1/rpc/mfa_ok`, { method: 'POST', headers: { ...hdr, 'Content-Type': 'application/json' }, body: '{}' }).then((r) => r.json()).catch(() => false);
  if (mfaOk !== true) return json({ erreur: 'double_verification' }, 403);
  const journalPublication = (par: string) => fetch(`${SUPABASE_URL}/rest/v1/journal`, {
    method: 'POST', headers: { ...svc, Prefer: 'return=minimal' }, body: JSON.stringify({ acteur: par, action: 'site_publie', cible: 'crfperfection.pro', details: { par } }),
  });
  async function publier(par: string) {
    if (!GITHUB) return json({ ok: true, mode: 'automatique' });
    const r = await fetch(`https://api.github.com/repos/${DEPOT}/actions/workflows/deploy.yml/dispatches`, {
      method: 'POST', headers: { Authorization: `Bearer ${GITHUB}`, Accept: 'application/vnd.github+json', 'User-Agent': 'crf-admin', 'X-GitHub-Api-Version': '2022-11-28' },
      body: JSON.stringify({ ref: 'main' }),
    });
    if (!r.ok) return json({ erreur: 'publication_impossible' }, 502);
    await journalPublication(par);
    return json({ ok: true, mode: 'immediat' });
  }
  const moi = await fetch(`${SUPABASE_URL}/rest/v1/admins?select=user_id,role,nom&user_id=eq.${user.id}`, { headers: svc }).then((r) => r.json()).catch(() => []);
  if (!Array.isArray(moi) || moi.length === 0) {
    // La Direction Générale gère les formations : elle peut aussi publier le site.
    if (body.action === 'publier_site') {
      const dir = await fetch(`${SUPABASE_URL}/rest/v1/rpc/ma_direction`, { method: 'POST', headers: { ...hdr, 'Content-Type': 'application/json' }, body: '{}' }).then((r) => r.json()).catch(() => null);
      if (dir === 'dg') return publier(user.email);
    }
    return json({ erreur: 'non_autorise' }, 403);
  }
  const chef = moi[0].role === 'administrateur';

  const db = (path: string) => fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers: hdr }).then((r) => r.json());
  const journal = (action: string, cible: string, details: unknown) => fetch(`${SUPABASE_URL}/rest/v1/journal`, {
    method: 'POST', headers: { ...hdr, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ acteur: user.email, action, cible, details }),
  });

  async function pdfDe(id: number) {
    const [i] = await db(`inscriptions?id=eq.${Number(id)}&select=*,inscription_items(code,formations(intitule,intitule_en,lieu,lieu_en,periode,periode_en)),participants(prenom,nom,fonction,email)`);
    if (!i) return null;
    const lang = i.langue === 'en' ? 'en' : 'fr';
    const items = (i.inscription_items ?? []).map((it: any) => ({
      code: it.code, intitule: lang === 'en' ? (it.formations?.intitule_en ?? it.formations?.intitule) : it.formations?.intitule,
      detail: [lang === 'en' ? it.formations?.periode_en : it.formations?.periode, lang === 'en' ? it.formations?.lieu_en : it.formations?.lieu].filter(Boolean).join(' · '),
    }));
    const d = { formule: i.formule ?? (i.type_demande === 'copaf' ? 'copaf' : i.type_demande === 'sur_mesure' ? 'sur_mesure' : 'inter'),
      nom: i.contact_nom, fonction: i.contact_fonction, organisation: i.organisation, pays: i.pays, email: i.contact_email, telephone: i.contact_telephone,
      nb_participants: i.nb_participants_estime, theme: i.theme ?? i.besoins, message: i.message, participants: i.participants ?? [],
      prise_en_charge: i.prise_en_charge, suivi_nom: i.suivi_nom, suivi_fonction: i.suivi_fonction, suivi_email: i.suivi_email, suivi_telephone: i.suivi_telephone,
      aide_hebergement: i.aide_hebergement, aide_visa: i.aide_visa };
    return { nom: `CRF-Perfection-${i.numero}.pdf`, numero: i.numero as string, b64: await pdf(d, items, i.numero, lang) };
  }

  async function proformaDe(id: number) {
    const [p] = await db(`proformas?id=eq.${Number(id)}&select=*,inscriptions(numero)`);
    if (!p) return null;
    const b64 = await proformaPdf({ ...p, lignes: p.lignes ?? [], demande: p.inscriptions?.numero ?? null } as Proforma);
    return { nom: `CRF-Perfection-Proforma-${p.numero}.pdf`, numero: p.numero as string, b64 };
  }

  switch (body.action) {
    case 'pdf': {
      const r = await pdfDe(body.id);
      return r ? json({ numero: r.numero, pdf: r.b64 }) : json({ erreur: 'introuvable' }, 404);
    }
    case 'proforma_pdf': {
      const r = await proformaDe(body.id);
      return r ? json({ numero: r.numero, pdf: r.b64 }) : json({ erreur: 'introuvable' }, 404);
    }
    case 'proforma_total': // calcul côté serveur, pour vérification
      return json(totaux({ lignes: body.lignes ?? [], remise_pct: body.remise_pct ?? 0 }));

    case 'email': {
      if (!RESEND) return json({ erreur: 'emails_desactives' }, 503);
      const to = (Array.isArray(body.to) ? body.to : [body.to]).map((x: string) => String(x).trim().toLowerCase()).filter(emailOk);
      const sujet = String(body.sujet ?? '').slice(0, 200).trim();
      const message = String(body.message ?? '').slice(0, 20000).trim();
      if (!to.length || to.length > 50 || !sujet || !message) return json({ erreur: 'champs_invalides' }, 400);
      const pj = body.joindre_proforma ? await proformaDe(body.joindre_proforma) : body.joindre_pdf_de ? await pdfDe(body.joindre_pdf_de) : null;
      const html = mailLibre(sujet, message, body.langue === 'en' ? 'en' : 'fr');
      // Un e-mail par destinataire : personne ne voit l'adresse des autres.
      const echecs: string[] = [];
      for (const dest of to) {
        if (!(await envoyer(dest, sujet, html, pj ?? undefined))) echecs.push(dest);
        if (to.length > 1) await new Promise((ok) => setTimeout(ok, 250)); // limite de débit de Resend
      }
      const envoyes = to.length - echecs.length;
      if (!envoyes) return json({ erreur: 'envoi_echoue' }, 502);
      await journal('email_envoye', body.cible ?? (to.length === 1 ? to[0] : `${envoyes} destinataires`), { sujet, destinataires: envoyes, echecs: echecs.length, piece_jointe: pj?.nom ?? null });
      return json({ ok: true, envoyes, echecs });
    }

    case 'newsletter_envoyer': {
      if (!RESEND) return json({ erreur: 'emails_desactives' }, 503);
      const [c] = await db(`campagnes?id=eq.${Number(body.id)}&select=*`);
      if (!c) return json({ erreur: 'introuvable' }, 404);
      if (!c.sujet?.trim() || !c.contenu?.trim()) return json({ erreur: 'champs_invalides' }, 400);
      const lang = c.langue === 'en' ? 'en' : 'fr';
      // Envoi test : une seule adresse, sans changer le statut de la campagne
      if (body.test) {
        const dest = String(body.test).trim().toLowerCase();
        if (!emailOk(dest)) return json({ erreur: 'champs_invalides' }, 400);
        const ok = await envoyer(dest, `[TEST] ${c.sujet}`, mailNewsletter(c.sujet, c.contenu, `${SITE}/newsletter/desinscription/`, lang));
        return ok ? json({ ok: true, test: true }) : json({ erreur: 'envoi_echoue' }, 502);
      }
      if (c.statut === 'envoyee') return json({ erreur: 'deja_envoyee' }, 409);
      const filtre = c.cible === 'fr' ? '&langue=eq.fr' : c.cible === 'en' ? '&langue=eq.en' : '';
      const abonnes = await fetch(`${SUPABASE_URL}/rest/v1/abonnes?select=email,jeton&statut=eq.actif${filtre}`, { headers: svc }).then((r) => r.json());
      if (!Array.isArray(abonnes) || !abonnes.length) return json({ erreur: 'aucun_abonne' }, 400);
      let echecs = 0;
      for (let i = 0; i < abonnes.length; i += 100) {
        const lot = abonnes.slice(i, i + 100).map((a: any) => {
          const lien = `${SITE}/newsletter/desinscription/?t=${a.jeton}`;
          return { from: FROM, to: [a.email], subject: c.sujet, html: mailNewsletter(c.sujet, c.contenu, lien, lang), reply_to: REPONDRE_A,
            headers: { 'List-Unsubscribe': `<${lien}>` } };
        });
        const r = await fetch('https://api.resend.com/emails/batch', { method: 'POST', headers: { Authorization: `Bearer ${RESEND}`, 'Content-Type': 'application/json' }, body: JSON.stringify(lot) });
        if (!r.ok) echecs += lot.length;
        if (i + 100 < abonnes.length) await new Promise((ok) => setTimeout(ok, 600));
      }
      const envoyes = abonnes.length - echecs;
      if (!envoyes) return json({ erreur: 'envoi_echoue' }, 502);
      await fetch(`${SUPABASE_URL}/rest/v1/campagnes?id=eq.${c.id}`, { method: 'PATCH', headers: { ...svc, Prefer: 'return=minimal' },
        body: JSON.stringify({ statut: 'envoyee', envoyee_le: new Date().toISOString(), nb_destinataires: envoyes, nb_echecs: echecs, updated_at: new Date().toISOString() }) });
      await journal('newsletter_envoyee', c.sujet, { destinataires: envoyes, echecs });
      return json({ ok: true, envoyes, echecs });
    }

    case 'publier_site': return publier(user.email);

    case 'equipe_liste': {
      const membres = await fetch(`${SUPABASE_URL}/rest/v1/admins?select=user_id,email,nom,role,created_at&order=created_at`, { headers: svc }).then((r) => r.json());
      const avec = await Promise.all(membres.map(async (m: any) => {
        const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${m.user_id}`, { headers: svc });
        const a = r.ok ? await r.json() : {};
        return { ...m, email: m.email ?? a.email, derniere_connexion: a.last_sign_in_at ?? null, invite_le: a.invited_at ?? null };
      }));
      return json({ membres: avec, moi: user.id, chef });
    }
    case 'equipe_inviter': {
      if (!chef) return json({ erreur: 'reserve_administrateur' }, 403);
      if (!RESEND) return json({ erreur: 'emails_desactives' }, 503);
      const email = String(body.email ?? '').trim().toLowerCase();
      const nom = String(body.nom ?? '').trim().slice(0, 120);
      const role = body.role === 'equipe' ? 'equipe' : 'administrateur';
      if (!emailOk(email)) return json({ erreur: 'champs_invalides' }, 400);
      const deja = await fetch(`${SUPABASE_URL}/rest/v1/admins?select=user_id&email=eq.${encodeURIComponent(email)}`, { headers: svc }).then((r) => r.json());
      if (deja.length) return json({ erreur: 'deja_membre' }, 409);
      let l = await lienAcces(email, 'invite');
      if ('erreur' in l) l = await lienAcces(email, 'recovery'); // le compte existe déjà dans Supabase Auth
      if ('erreur' in l || !l.id) return json({ erreur: 'invitation_impossible' }, 502);
      const ins = await fetch(`${SUPABASE_URL}/rest/v1/admins`, { method: 'POST', headers: { ...svc, Prefer: 'return=minimal' }, body: JSON.stringify({ user_id: l.id, email, nom: nom || null, role }) });
      if (!ins.ok) return json({ erreur: 'invitation_impossible' }, 502);
      const ok = await envoyer(email, 'Votre accès au panneau d’administration · CRF Perfection', mailInvitation(nom, l.lien!, moi[0].nom || user.email));
      await journal('membre_invite', email, { role, invite_par: user.email, email_envoye: ok });
      return json({ ok: true, email_envoye: ok });
    }
    case 'equipe_renvoyer': {
      if (!chef) return json({ erreur: 'reserve_administrateur' }, 403);
      const [m] = await fetch(`${SUPABASE_URL}/rest/v1/admins?select=email,nom&user_id=eq.${encodeURIComponent(body.user_id)}`, { headers: svc }).then((r) => r.json());
      if (!m) return json({ erreur: 'introuvable' }, 404);
      const l = await lienAcces(m.email, 'recovery');
      if ('erreur' in l) return json({ erreur: 'invitation_impossible' }, 502);
      const ok = await envoyer(m.email, 'Votre accès au panneau d’administration · CRF Perfection', mailInvitation(m.nom ?? '', l.lien!, moi[0].nom || user.email));
      return ok ? json({ ok: true }) : json({ erreur: 'envoi_echoue' }, 502);
    }
    case 'equipe_role': {
      if (!chef) return json({ erreur: 'reserve_administrateur' }, 403);
      if (body.user_id === user.id) return json({ erreur: 'pas_soi_meme' }, 400);
      const role = body.role === 'equipe' ? 'equipe' : 'administrateur';
      await fetch(`${SUPABASE_URL}/rest/v1/admins?user_id=eq.${encodeURIComponent(body.user_id)}`, { method: 'PATCH', headers: { ...svc, Prefer: 'return=minimal' }, body: JSON.stringify({ role, ...(body.nom !== undefined ? { nom: String(body.nom).slice(0, 120) || null } : {}) }) });
      await journal('membre_role', String(body.email ?? body.user_id), { role });
      return json({ ok: true });
    }
    case 'equipe_retirer': {
      if (!chef) return json({ erreur: 'reserve_administrateur' }, 403);
      if (body.user_id === user.id) return json({ erreur: 'pas_soi_meme' }, 400);
      const [m] = await fetch(`${SUPABASE_URL}/rest/v1/admins?select=email&user_id=eq.${encodeURIComponent(body.user_id)}`, { headers: svc }).then((r) => r.json());
      if (!m) return json({ erreur: 'introuvable' }, 404);
      // Retire l'accès et supprime le compte de connexion.
      await fetch(`${SUPABASE_URL}/rest/v1/admins?user_id=eq.${encodeURIComponent(body.user_id)}`, { method: 'DELETE', headers: svc });
      await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(body.user_id)}`, { method: 'DELETE', headers: svc });
      await journal('membre_retire', m.email, { par: user.email });
      return json({ ok: true });
    }
  }
  return json({ erreur: 'action_inconnue' }, 400);
});
