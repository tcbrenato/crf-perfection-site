// Fonction « portail » : comptes et accès par espace du portail CRF Perfection (crfperfection.pro/espace).
//  Publique :
//   - mdp_oublie : lien pour choisir son mot de passe, seulement si l'adresse a un accès (réponse identique sinon)
//  Pour tout compte connecté ayant accès à l'agenda (administrateur, ou marque « agenda » posée par l'invitation agenda) :
//   - ouvrir_agenda : jeton à usage unique pour ouvrir agenda.crfperfection.pro déjà connecté (connexion unique)
//  Administrateurs (rôle « administrateur ») et Direction Générale :
//   - personnes_liste / personne_inviter / personne_acces / personne_direction / personne_renvoyer / personne_retirer
//     (la Direction Générale ne modifie pas les comptes administrateurs)
//  Administrateurs seulement :
//   - directions_liste / direction_mdp : comptes de DIRECTION (un par service, mot de passe commun choisi ici, jamais dans le code)
// Les espaces gérés ici : « secretariat » (courrier), « commercial » et « rh » (gestion du personnel). L'administration reste gérée dans /admin → Équipe.
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const RESEND = Deno.env.get('RESEND_API_KEY') ?? '';
const FROM = Deno.env.get('MAIL_FROM_EQUIPE') ?? 'CRF Perfection <contact@crfperfection.pro>';
const REPONDRE_A = Deno.env.get('MAIL_REPLY_TO') ?? 'contact@crfperfection.pro';
const SITE = 'https://crfperfection.pro';
const ORIGINES = [SITE, 'https://www.crfperfection.pro', 'http://localhost:4173', 'http://localhost:5173'];
const ESPACES = ['secretariat', 'commercial', 'rh'] as const;
const NOMS: Record<string, string> = { secretariat: 'Secrétariat (courrier)', commercial: 'Service commercial', rh: 'Gestion du personnel (RH)' };
const COMPTE_PARTAGE = 'secretariat@crfperfection.pro';
// Directions (services). Le compte de direction se connecte avec un identifiant technique (aucune boîte mail derrière),
// sauf le secrétariat qui garde son compte partagé existant.
const DIRECTIONS: Record<string, string> = {
  commercial: 'Service commercial', secretariat: 'Secrétariat', dg: 'Direction Générale', comptabilite: 'Comptabilité',
  rh: 'Ressources Humaines', dn: 'Direction du Numérique', prestataire: 'Prestataire externe', personnel: 'Personnel',
};
// Directions qui ont un compte commun (le « Personnel » n'a que des comptes personnels)
const AVEC_COMPTE_COMMUN = ['commercial', 'secretariat', 'dg', 'comptabilite', 'rh', 'dn', 'prestataire'];
const DOMAINE_DIRECTIONS = '@services.crfperfection.pro';
const identifiant = (d: string) => (d === 'secretariat' ? COMPTE_PARTAGE : `${d}${DOMAINE_DIRECTIONS}`);
const estCompteDirection = (email: string) => email === COMPTE_PARTAGE || email.endsWith(DOMAINE_DIRECTIONS);
const ROLE_AGENDA: Record<string, string> = { dg: 'dg', dn: 'admin' };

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
    if (emailOk(email) && !estCompteDirection(email)) {
      const a = await lire(`admins?select=nom&email=eq.${encodeURIComponent(email)}`);
      const p = await lire(`acces_espaces?select=nom&email=eq.${encodeURIComponent(email)}`);
      if (a.length || p.length) {
        const l = await lienAcces(email, 'recovery');
        if ('lien' in l) await envoyer(email, 'Choisir votre mot de passe · CRF Perfection', mail(a[0]?.nom ?? p[0]?.nom ?? '', l.lien!, [], null));
      } else {
        // Compte personnel rattaché seulement à une direction (ex. le DG)
        const l = await lienAcces(email, 'recovery');
        if ('lien' in l && l.id && (await lire(`rattachements?select=user_id&partage=eq.false&user_id=eq.${encodeURIComponent(l.id)}`)).length) {
          await envoyer(email, 'Choisir votre mot de passe · CRF Perfection', mail('', l.lien!, [], null));
        }
      }
    }
    return json({ ok: true });
  }

  const u = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: ANON, Authorization: req.headers.get('authorization') ?? '' } });
  if (!u.ok) return json({ erreur: 'non_connecte' }, 401);
  const user = await u.json();
  // Double vérification : un compte protégé par un téléphone doit avoir passé le code (même règle que la base, fonction mfa_ok)
  const mfaOk = await fetch(`${SUPABASE_URL}/rest/v1/rpc/mfa_ok`, { method: 'POST', headers: { apikey: ANON, Authorization: req.headers.get('authorization') ?? '', 'Content-Type': 'application/json' }, body: '{}' })
    .then((r) => r.json()).catch(() => false);
  if (mfaOk !== true) return json({ erreur: 'double_verification' }, 403);
  const [moi] = await lire(`admins?select=role,nom&user_id=eq.${user.id}`);

  if (body.action === 'ouvrir_agenda') {
    if (!moi && user.app_metadata?.agenda !== true) return json({ erreur: 'pas_agenda' }, 403);
    const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/generate_link`, { method: 'POST', headers: svc, body: JSON.stringify({ type: 'magiclink', email: user.email }) });
    const d = await r.json().catch(() => ({}));
    const hash = d.hashed_token ?? d.properties?.hashed_token;
    if (!r.ok || !hash) return json({ erreur: 'lien_impossible' }, 500);
    return json({ token_hash: hash });
  }

  const estChef = moi?.role === 'administrateur';
  const [maDirection] = await lire(`rattachements?select=direction&user_id=eq.${user.id}`);
  const estDG = maDirection?.direction === 'dg';
  if (!estChef && !estDG) return json({ erreur: 'reserve_administrateur' }, 403);
  if (!estChef && ['directions_liste', 'direction_mdp'].includes(body.action)) return json({ erreur: 'reserve_administrateur' }, 403);
  // La Direction Générale ne modifie pas les comptes administrateurs
  if (!estChef && body.user_id && (await lire(`admins?select=user_id&user_id=eq.${encodeURIComponent(String(body.user_id))}`)).length) return json({ erreur: 'reserve_administrateur' }, 403);
  // Accès à l'agenda : marque côté serveur + profil (créé une seule fois)
  const ouvrirAgendaA = async (id: string, email: string, nom: string | null) => {
    await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${id}`, { method: 'PUT', headers: svc, body: JSON.stringify({ app_metadata: { agenda: true } }) });
    await rest('profils', { method: 'POST', headers: { 'Content-Profile': 'agenda', Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ id, email, nom_complet: nom || email, role: 'membre', actif: true }) });
  };
  const journal = (action: string, cible: string, details: unknown) => rest('journal', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ acteur: user.email, action, cible, details }) });
  const espacesValides = (x: unknown) => (Array.isArray(x) ? x : []).filter((e): e is string => (ESPACES as readonly string[]).includes(String(e)));

  switch (body.action) {
    case 'personnes_liste': {
      const admins = await lire('admins?select=user_id,email,nom,role');
      const acces = await lire('acces_espaces?select=user_id,email,nom,espace');
      const ratt = await lire('rattachements?select=user_id,direction,partage');
      const partages = new Set(ratt.filter((r: any) => r.partage).map((r: any) => r.user_id));
      const dir = new Map(ratt.map((r: any) => [r.user_id, r.direction]));
      const par = new Map<string, any>();
      for (const a of admins) par.set(a.user_id, { user_id: a.user_id, email: a.email, nom: a.nom, admin: a.role, espaces: [] });
      for (const a of acces) {
        const p = par.get(a.user_id) ?? { user_id: a.user_id, email: a.email, nom: a.nom, admin: null, espaces: [] };
        p.espaces.push(a.espace); p.nom ||= a.nom; p.email ||= a.email; par.set(a.user_id, p);
      }
      for (const id of partages) par.delete(id);
      for (const [id] of dir) if (!par.has(id) && !partages.has(id)) par.set(id, { user_id: id, email: null, nom: null, admin: null, espaces: [] });
      const personnes = await Promise.all([...par.values()].map(async (p) => {
        const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${p.user_id}`, { headers: svc });
        const d = r.ok ? await r.json() : {};
        return { ...p, email: p.email ?? d.email, nom: p.nom ?? d.user_metadata?.nom_complet ?? null, direction: dir.get(p.user_id) ?? null, derniere_connexion: d.last_sign_in_at ?? null,
          mfa: (d.factors ?? []).some((f: any) => f.status === 'verified') };
      }));
      return json({ personnes, moi: user.id });
    }
    case 'personne_inviter': {
      const email = String(body.email ?? '').trim().toLowerCase();
      const nom = String(body.nom ?? '').trim().slice(0, 120);
      const espaces = espacesValides(body.espaces);
      const direction = DIRECTIONS[String(body.direction ?? '')] ? String(body.direction) : null;
      if (!emailOk(email) || (!espaces.length && !direction)) return json({ erreur: 'champs_invalides' }, 400);
      if (estCompteDirection(email)) return json({ erreur: 'compte_partage' }, 400);
      if ((await lire(`admins?select=user_id&email=eq.${encodeURIComponent(email)}`)).length) return json({ erreur: 'deja_admin' }, 409);
      if ((await lire(`acces_espaces?select=user_id&email=eq.${encodeURIComponent(email)}`)).length) return json({ erreur: 'deja_membre' }, 409);
      let l = await lienAcces(email, 'invite');
      if ('erreur' in l) l = await lienAcces(email, 'recovery');
      if ('erreur' in l || !l.id) return json({ erreur: 'invitation_impossible' }, 502);
      if (espaces.length) {
        const ins = await rest('acces_espaces', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(espaces.map((e) => ({ user_id: l.id, espace: e, email, nom: nom || null, accorde_par: user.email }))) });
        if (!ins.ok) return json({ erreur: 'invitation_impossible' }, 502);
      }
      if (nom) await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${l.id}`, { method: 'PUT', headers: svc, body: JSON.stringify({ user_metadata: { nom_complet: nom } }) });
      if (direction) {
        await rest('rattachements', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ user_id: l.id, direction, partage: false, modifie_par: user.email }) });
        await ouvrirAgendaA(l.id, email, nom || null);
      }
      const ok = await envoyer(email, 'Votre accès au portail · CRF Perfection', mail(nom, l.lien!, direction ? [DIRECTIONS[direction], ...espaces] : espaces, moi?.nom || user.user_metadata?.nom_complet || user.email));
      await journal('portail_invite', email, { espaces, direction, email_envoye: ok });
      return json({ ok: true, email_envoye: ok });
    }
    case 'personne_acces': {
      const id = String(body.user_id ?? '');
      const espaces = espacesValides(body.espaces);
      const avant = await lire(`acces_espaces?select=email,nom,espace&user_id=eq.${encodeURIComponent(id)}`);
      const [adm] = await lire(`admins?select=email,nom&user_id=eq.${encodeURIComponent(id)}`);
      const [rt] = await lire(`rattachements?select=direction,partage&user_id=eq.${encodeURIComponent(id)}`);
      if (rt?.partage) return json({ erreur: 'compte_partage' }, 400);
      let ref = avant[0] ?? adm;
      if (!ref && rt) { const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(id)}`, { headers: svc }); const d = r.ok ? await r.json() : null; if (d) ref = { email: d.email, nom: d.user_metadata?.nom_complet ?? null }; }
      if (!ref) return json({ erreur: 'introuvable' }, 404);
      if (!espaces.length && !adm && !rt) return json({ erreur: 'au_moins_un' }, 400);
      await rest(`acces_espaces?user_id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (espaces.length) await rest('acces_espaces', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(espaces.map((e) => ({ user_id: id, espace: e, email: ref.email, nom: ref.nom, accorde_par: user.email }))) });
      await journal('portail_acces', ref.email, { espaces });
      return json({ ok: true });
    }
    case 'personne_direction': {
      const id = String(body.user_id ?? '');
      const direction = DIRECTIONS[String(body.direction ?? '')] ? String(body.direction) : null;
      const [rt] = await lire(`rattachements?select=partage&user_id=eq.${encodeURIComponent(id)}`);
      if (rt?.partage) return json({ erreur: 'compte_partage' }, 400);
      if (direction) {
        await rest('rattachements', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ user_id: id, direction, partage: false, modifie_par: user.email, modifie_le: new Date().toISOString() }) });
        const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(id)}`, { headers: svc });
        const d = r.ok ? await r.json() : null;
        if (d?.email) await ouvrirAgendaA(id, d.email, d.user_metadata?.nom_complet ?? null);
      }
      else await rest(`rattachements?user_id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
      await journal('portail_direction', id, { direction });
      return json({ ok: true });
    }
    case 'directions_liste': {
      const ratt = await lire('rattachements?select=user_id,direction,modifie_le,modifie_par&partage=eq.true');
      const directions = await Promise.all(Object.entries(DIRECTIONS).filter(([cle]) => AVEC_COMPTE_COMMUN.includes(cle)).map(async ([cle, nom]) => {
        const r = ratt.find((x: any) => x.direction === cle);
        let derniere_connexion = null; let mfa = false;
        if (r) { const u = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${r.user_id}`, { headers: svc }); if (u.ok) { const d = await u.json(); derniere_connexion = d.last_sign_in_at ?? null; mfa = (d.factors ?? []).some((f: any) => f.status === 'verified'); } }
        return { cle, nom, actif: !!r, modifie_le: r?.modifie_le ?? null, modifie_par: r?.modifie_par ?? null, derniere_connexion, mfa };
      }));
      return json({ directions });
    }
    case 'direction_mdp': {
      const cle = String(body.direction ?? '');
      const mdp = String(body.mdp ?? '');
      if (!AVEC_COMPTE_COMMUN.includes(cle)) return json({ erreur: 'champs_invalides' }, 400);
      if (mdp.length < 10 || mdp.length > 72) return json({ erreur: 'mdp_court' }, 400);
      const nom = DIRECTIONS[cle];
      const email = identifiant(cle);
      // Compte déjà connu ?
      const [r] = await lire(`rattachements?select=user_id&partage=eq.true&direction=eq.${cle}`);
      let id: string | null = r?.user_id ?? null;
      if (!id) {
        for (let page = 1; page <= 20 && !id; page++) {
          const l = await fetch(`${SUPABASE_URL}/auth/v1/admin/users?page=${page}&per_page=200`, { headers: svc });
          const d = l.ok ? await l.json() : { users: [] };
          id = (d.users ?? []).find((u: any) => (u.email ?? '').toLowerCase() === email)?.id ?? null;
          if ((d.users ?? []).length < 200) break;
        }
      }
      if (id) {
        const u = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${id}`, { method: 'PUT', headers: svc, body: JSON.stringify({ password: mdp, app_metadata: { agenda: true, direction: cle } }) });
        if (!u.ok) return json({ erreur: 'mdp_refuse' }, 400);
      } else {
        const c = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, { method: 'POST', headers: svc, body: JSON.stringify({ email, password: mdp, email_confirm: true, app_metadata: { agenda: true, direction: cle }, user_metadata: { nom_complet: nom } }) });
        const d = await c.json().catch(() => ({}));
        if (!c.ok || !d.id) return json({ erreur: c.status === 422 ? 'mdp_refuse' : 'creation_impossible' }, c.status === 422 ? 400 : 502);
        id = d.id;
      }
      await rest('rattachements', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ user_id: id, direction: cle, partage: true, modifie_par: user.email, modifie_le: new Date().toISOString() }) });
      if (cle === 'dn') await rest('admins', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ user_id: id, email, nom, role: 'administrateur' }) });
      // Profil dans l'agenda (créé une seule fois ; le rôle se change ensuite dans l'agenda)
      await rest('profils', { method: 'POST', headers: { 'Content-Profile': 'agenda', Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ id, email, nom_complet: nom, role: ROLE_AGENDA[cle] ?? 'membre', actif: true }) });
      await journal('portail_direction_mdp', email, { direction: cle });
      return json({ ok: true });
    }
    case 'personne_renvoyer': {
      const rid = encodeURIComponent(String(body.user_id ?? ''));
      let [p] = await lire(`acces_espaces?select=email,nom,espace&user_id=eq.${rid}`);
      if (!p && (await lire(`rattachements?select=user_id&partage=eq.false&user_id=eq.${rid}`)).length) { const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${rid}`, { headers: svc }); const d = r.ok ? await r.json() : null; if (d) p = { email: d.email, nom: d.user_metadata?.nom_complet ?? '' }; }
      if (!p || estCompteDirection(p.email)) return json({ erreur: 'introuvable' }, 404);
      const l = await lienAcces(p.email, 'recovery');
      if ('erreur' in l) return json({ erreur: 'invitation_impossible' }, 502);
      const ok = await envoyer(p.email, 'Votre accès au portail · CRF Perfection', mail(p.nom ?? '', l.lien!, [], moi?.nom || user.user_metadata?.nom_complet || user.email));
      return ok ? json({ ok: true }) : json({ erreur: 'envoi_echoue' }, 502);
    }
    case 'mfa_reinitialiser': {
      // Téléphone perdu ou changé : supprime la double vérification d'un compte (administrateurs seulement).
      // La personne devra en ajouter une nouvelle à sa prochaine connexion.
      if (!estChef) return json({ erreur: 'reserve_administrateur' }, 403);
      let id = String(body.user_id ?? '');
      if (!id && body.direction) { const [r] = await lire(`rattachements?select=user_id&partage=eq.true&direction=eq.${encodeURIComponent(String(body.direction))}`); id = r?.user_id ?? ''; }
      if (!id || id === user.id) return json({ erreur: id ? 'pas_soi_meme' : 'introuvable' }, 400);
      const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(id)}`, { headers: svc });
      if (!r.ok) return json({ erreur: 'introuvable' }, 404);
      const d = await r.json();
      for (const f of d.factors ?? []) await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(id)}/factors/${f.id}`, { method: 'DELETE', headers: svc });
      await journal('mfa_reinitialisee', d.email ?? id, {});
      return json({ ok: true });
    }
    case 'personne_retirer': {
      const id = String(body.user_id ?? '');
      if (id === user.id) return json({ erreur: 'pas_soi_meme' }, 400);
      const [rt] = await lire(`rattachements?select=partage&user_id=eq.${encodeURIComponent(id)}`);
      if (rt?.partage) return json({ erreur: 'compte_partage' }, 400);
      let [p] = await lire(`acces_espaces?select=email&user_id=eq.${encodeURIComponent(id)}`);
      if (!p && rt) { const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(id)}`, { headers: svc }); const d = r.ok ? await r.json() : null; if (d) p = { email: d.email }; }
      if (!p) return json({ erreur: 'introuvable' }, 404);
      await rest(`acces_espaces?user_id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
      await rest(`rattachements?user_id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
      const adm = await lire(`admins?select=user_id&user_id=eq.${encodeURIComponent(id)}`);
      const sec = await lire(`secretaires?select=user_id&user_id=eq.${encodeURIComponent(id)}`);
      if (!adm.length && !sec.length) await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE', headers: svc });
      await journal('portail_retire', p.email, {});
      return json({ ok: true });
    }
  }
  return json({ erreur: 'action_inconnue' }, 400);
});
