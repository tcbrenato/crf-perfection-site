// Fonction « portail » : comptes et accès par espace du portail CRF Perfection (crfperfection.pro/espace).
//  Publique :
//   - mdp_oublie : lien pour choisir son mot de passe, seulement si l'adresse a un accès (réponse identique sinon)
//  Pour tout compte connecté ayant accès à l'agenda (administrateur, ou marque « agenda » posée par l'invitation agenda) :
//   - ouvrir_agenda : jeton à usage unique pour ouvrir agenda.crfperfection.pro déjà connecté (connexion unique)
//  Réservées aux administrateurs (table admins, rôle « administrateur ») :
//   - personnes_liste / personne_inviter / personne_acces / personne_renvoyer / personne_retirer
// Les espaces gérés ici : « secretariat » (courrier) et « commercial ». L'administration reste gérée dans /admin → Équipe.
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const RESEND = Deno.env.get('RESEND_API_KEY') ?? '';
const FROM = Deno.env.get('MAIL_FROM_EQUIPE') ?? 'CRF Perfection <contact@crfperfection.pro>';
const REPONDRE_A = Deno.env.get('MAIL_REPLY_TO') ?? 'contact@crfperfection.pro';
const SITE = 'https://crfperfection.pro';
const ORIGINES = [SITE, 'https://www.crfperfection.pro', 'http://localhost:4173', 'http://localhost:5173'];
const ESPACES = ['secretariat', 'commercial'] as const;
const NOMS: Record<string, string> = { secretariat: 'Secrétariat (courrier)', commercial: 'Service commercial' };
const COMPTE_PARTAGE = 'secretariat@crfperfection.pro';

const cors = (o: string | null) => ({
  'Access-Control-Allow-Origin': o && ORIGINES.includes(o) ? o : ORIGINES[0],
  'Access-Control-Allow-Headers': 'content-type, apikey, authorization, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin',
});
const svc = { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, 'Content-Type': 'application/json' };
const emailOk = (e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) && e.length <= 254;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rest = (path: string, init: RequestInit = {}) => fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers: { ...svc, ...(init.headers ?? {}) } });
const lire = async (path: string) => { const r = await rest(path); return r.ok ? r.json() : []; };

async function envoyer(to: string, subject: string, html: string) {
  if (!RESEND) return false;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${RESEND}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM, to: [to], subject, html, reply_to: REPONDRE_A }),
  });
  return r.ok;
}

function mail(nom: string, lien: string, espaces: string[], invitePar: string | null) {
  const F = "font-family:Inter,'Segoe UI',Arial,sans-serif";
  const titre = invitePar ? 'Votre accès au portail CRF Perfection' : 'Choisir votre mot de passe';
  const intro = invitePar
    ? `${esc(invitePar)} vous a donné accès au portail interne de CRF Perfection${espaces.length ? ` : ${espaces.map((e) => esc(NOMS[e] ?? e)).join(', ')}` : ''}. Cliquez sur le bouton ci-dessous pour choisir votre mot de passe.`
    : 'Vous avez demandé à choisir un nouveau mot de passe pour le portail interne de CRF Perfection. Si vous n’êtes pas à l’origine de cette demande, ignorez simplement cet e-mail.';
  return `<!doctype html><html lang="fr"><body style="margin:0;background:#eef1f5;padding:24px 12px;${F}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden">
<tr><td style="background:#1B2A41;padding:22px 32px"><img src="${SITE}/logos/crf-perfection-blanc.png" alt="CRF Perfection" height="32" style="display:block;height:32px"></td></tr>
<tr><td style="padding:32px 32px 8px;${F}">
<h1 style="margin:0;color:#1B2A41;font-size:22px;line-height:1.3;font-weight:800">${titre}</h1>
<p style="margin:18px 0 0;color:#1B2A41;font-size:15px;line-height:1.7">Bonjour${nom ? ' ' + esc(nom) : ''},<br><br>${intro}</p>
<p style="margin:26px 0 0"><a href="${lien}" style="display:inline-block;background:#1B2A41;color:#fff;text-decoration:none;font-weight:700;font-size:15px;padding:14px 26px;border-radius:10px">Choisir mon mot de passe</a></p>
<p style="margin:22px 0 0;color:#5b6577;font-size:13px;line-height:1.6">Ce lien est personnel et expire rapidement. S’il a expiré, ouvrez ${SITE}/espace/ et cliquez sur « Mot de passe oublié ».</p>
</td></tr>
<tr><td style="padding:22px 32px 32px;${F}"><p style="margin:0;color:#1B2A41;font-size:14px;line-height:1.6">Cordialement,<br><strong>L’équipe CRF Perfection</strong></p></td></tr>
</table></body></html>`;
}

/** Lien vers /espace/#token_hash=…&type=… (indépendant de la « Site URL » de Supabase). */
async function lienAcces(email: string, type: 'invite' | 'recovery') {
  const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/generate_link`, { method: 'POST', headers: svc, body: JSON.stringify({ type, email }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) return { erreur: String(d?.error_code ?? d?.msg ?? r.status) };
  const hash = d.hashed_token ?? d.properties?.hashed_token;
  return { id: (d.id ?? d.user?.id) as string, lien: `${SITE}/espace/#token_hash=${encodeURIComponent(hash)}&type=${type}` };
}

Deno.serve(async (req) => {
  const h = cors(req.headers.get('origin'));
  if (req.method === 'OPTIONS') return new Response(null, { headers: h });
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...h, 'Content-Type': 'application/json' } });
  if (req.method !== 'POST') return json({ erreur: 'methode' }, 405);
  const body = await req.json().catch(() => ({}));

  if (body.action === 'mdp_oublie') {
    const email = String(body.email ?? '').trim().toLowerCase();
    if (emailOk(email) && email !== COMPTE_PARTAGE) {
      const a = await lire(`admins?select=nom&email=eq.${encodeURIComponent(email)}`);
      const p = await lire(`acces_espaces?select=nom&email=eq.${encodeURIComponent(email)}`);
      if (a.length || p.length) {
        const l = await lienAcces(email, 'recovery');
        if ('lien' in l) await envoyer(email, 'Choisir votre mot de passe · CRF Perfection', mail(a[0]?.nom ?? p[0]?.nom ?? '', l.lien!, [], null));
      }
    }
    return json({ ok: true });
  }

  const u = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: ANON, Authorization: req.headers.get('authorization') ?? '' } });
  if (!u.ok) return json({ erreur: 'non_connecte' }, 401);
  const user = await u.json();
  const [moi] = await lire(`admins?select=role,nom&user_id=eq.${user.id}`);

  if (body.action === 'ouvrir_agenda') {
    if (!moi && user.app_metadata?.agenda !== true) return json({ erreur: 'pas_agenda' }, 403);
    const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/generate_link`, { method: 'POST', headers: svc, body: JSON.stringify({ type: 'magiclink', email: user.email }) });
    const d = await r.json().catch(() => ({}));
    const hash = d.hashed_token ?? d.properties?.hashed_token;
    if (!r.ok || !hash) return json({ erreur: 'lien_impossible' }, 500);
    return json({ token_hash: hash });
  }

  if (!moi || moi.role !== 'administrateur') return json({ erreur: 'reserve_administrateur' }, 403);
  const journal = (action: string, cible: string, details: unknown) => rest('journal', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ acteur: user.email, action, cible, details }) });
  const espacesValides = (x: unknown) => (Array.isArray(x) ? x : []).filter((e): e is string => (ESPACES as readonly string[]).includes(String(e)));

  switch (body.action) {
    case 'personnes_liste': {
      const admins = await lire('admins?select=user_id,email,nom,role');
      const acces = await lire('acces_espaces?select=user_id,email,nom,espace');
      const par = new Map<string, any>();
      for (const a of admins) par.set(a.user_id, { user_id: a.user_id, email: a.email, nom: a.nom, admin: a.role, espaces: [] });
      for (const a of acces) {
        const p = par.get(a.user_id) ?? { user_id: a.user_id, email: a.email, nom: a.nom, admin: null, espaces: [] };
        p.espaces.push(a.espace); p.nom ||= a.nom; p.email ||= a.email; par.set(a.user_id, p);
      }
      const personnes = await Promise.all([...par.values()].map(async (p) => {
        const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${p.user_id}`, { headers: svc });
        const d = r.ok ? await r.json() : {};
        return { ...p, email: p.email ?? d.email, derniere_connexion: d.last_sign_in_at ?? null };
      }));
      return json({ personnes, moi: user.id });
    }
    case 'personne_inviter': {
      const email = String(body.email ?? '').trim().toLowerCase();
      const nom = String(body.nom ?? '').trim().slice(0, 120);
      const espaces = espacesValides(body.espaces);
      if (!emailOk(email) || !espaces.length) return json({ erreur: 'champs_invalides' }, 400);
      if (email === COMPTE_PARTAGE) return json({ erreur: 'compte_partage' }, 400);
      if ((await lire(`admins?select=user_id&email=eq.${encodeURIComponent(email)}`)).length) return json({ erreur: 'deja_admin' }, 409);
      if ((await lire(`acces_espaces?select=user_id&email=eq.${encodeURIComponent(email)}`)).length) return json({ erreur: 'deja_membre' }, 409);
      let l = await lienAcces(email, 'invite');
      if ('erreur' in l) l = await lienAcces(email, 'recovery');
      if ('erreur' in l || !l.id) return json({ erreur: 'invitation_impossible' }, 502);
      const ins = await rest('acces_espaces', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(espaces.map((e) => ({ user_id: l.id, espace: e, email, nom: nom || null, accorde_par: user.email }))) });
      if (!ins.ok) return json({ erreur: 'invitation_impossible' }, 502);
      const ok = await envoyer(email, 'Votre accès au portail · CRF Perfection', mail(nom, l.lien!, espaces, moi.nom || user.email));
      await journal('portail_invite', email, { espaces, email_envoye: ok });
      return json({ ok: true, email_envoye: ok });
    }
    case 'personne_acces': {
      const id = String(body.user_id ?? '');
      const espaces = espacesValides(body.espaces);
      const avant = await lire(`acces_espaces?select=email,nom,espace&user_id=eq.${encodeURIComponent(id)}`);
      const [adm] = await lire(`admins?select=email,nom&user_id=eq.${encodeURIComponent(id)}`);
      const ref = avant[0] ?? adm;
      if (!ref) return json({ erreur: 'introuvable' }, 404);
      if (!espaces.length && !adm) return json({ erreur: 'au_moins_un' }, 400);
      await rest(`acces_espaces?user_id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (espaces.length) await rest('acces_espaces', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(espaces.map((e) => ({ user_id: id, espace: e, email: ref.email, nom: ref.nom, accorde_par: user.email }))) });
      await journal('portail_acces', ref.email, { espaces });
      return json({ ok: true });
    }
    case 'personne_renvoyer': {
      const [p] = await lire(`acces_espaces?select=email,nom,espace&user_id=eq.${encodeURIComponent(String(body.user_id ?? ''))}`);
      if (!p) return json({ erreur: 'introuvable' }, 404);
      const l = await lienAcces(p.email, 'recovery');
      if ('erreur' in l) return json({ erreur: 'invitation_impossible' }, 502);
      const ok = await envoyer(p.email, 'Votre accès au portail · CRF Perfection', mail(p.nom ?? '', l.lien!, [], moi.nom || user.email));
      return ok ? json({ ok: true }) : json({ erreur: 'envoi_echoue' }, 502);
    }
    case 'personne_retirer': {
      const id = String(body.user_id ?? '');
      if (id === user.id) return json({ erreur: 'pas_soi_meme' }, 400);
      const [p] = await lire(`acces_espaces?select=email&user_id=eq.${encodeURIComponent(id)}`);
      if (!p) return json({ erreur: 'introuvable' }, 404);
      await rest(`acces_espaces?user_id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
      const adm = await lire(`admins?select=user_id&user_id=eq.${encodeURIComponent(id)}`);
      const sec = await lire(`secretaires?select=user_id&user_id=eq.${encodeURIComponent(id)}`);
      if (!adm.length && !sec.length) await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE', headers: svc });
      await journal('portail_retire', p.email, {});
      return json({ ok: true });
    }
  }
  return json({ erreur: 'action_inconnue' }, 400);
});
