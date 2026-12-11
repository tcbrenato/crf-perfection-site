/** Session du panneau d'administration (Supabase Auth) + accès aux données (PostgREST) et aux actions (fonction « admin »). */
const URL_ = import.meta.env.VITE_SUPABASE_URL as string;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
/** Clé de session : le panneau d'administration et l'espace secrétariat gardent chacun leur connexion. */
let STOCKAGE = 'crf-admin-session';

export interface Session { access_token: string; refresh_token: string; expires_at: number; email: string }

const lire = (): Session | null => { try { return JSON.parse(localStorage.getItem(STOCKAGE) ?? 'null'); } catch { return null; } };
const ecrire = (s: Session | null) => { try { if (s) localStorage.setItem(STOCKAGE, JSON.stringify(s)); else localStorage.removeItem(STOCKAGE); } catch { /* ignore */ } };
const versSession = (d: any): Session => ({ access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Math.floor(Date.now() / 1000) + Number(d.expires_in ?? 3600), email: d.user?.email ?? '' });

let courante: Session | null = typeof window === 'undefined' ? null : lire();
let enCours: Promise<Session | null> | null = null;

export const sessionCourante = () => courante;

/** Clés de session : les comptes personnels (portail, administration, services) partagent la même connexion ;
 *  le compte partagé du secrétariat garde la sienne. */
const CLE_PERSONNELLE = 'crf-admin-session';
const CLE_SECRETARIAT = 'crf-secretariat-session';
const existe = (cle: string) => { try { return !!localStorage.getItem(cle); } catch { return false; } };

/** Choisit l'espace avant toute lecture de session.
 *  - « portail » et « admin » : connexion personnelle ;
 *  - « secretariat » : compte partagé du secrétariat s'il est connecté, sinon la connexion personnelle (une seule connexion pour tout) ;
 *  - « secretariat-partage » : force le compte partagé (écran de mot de passe du secrétariat). */
export function utiliserEspace(nom: 'admin' | 'portail' | 'secretariat' | 'secretariat-partage') {
  const cle = nom === 'secretariat-partage' ? CLE_SECRETARIAT
    : nom === 'secretariat' ? (typeof window !== 'undefined' && !existe(CLE_SECRETARIAT) && existe(CLE_PERSONNELLE) ? CLE_PERSONNELLE : CLE_SECRETARIAT)
    : CLE_PERSONNELLE;
  if (cle === STOCKAGE) return;
  STOCKAGE = cle; courante = typeof window === 'undefined' ? null : lire();
}
/** Vrai si la session en cours est le compte partagé du secrétariat. */
export const comptePartage = () => STOCKAGE === CLE_SECRETARIAT;

export async function connexion(email: string, password: string) {
  const r = await fetch(`${URL_}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(String(d?.error_code ?? d?.msg ?? '').includes('not_confirmed') ? 'Adresse e-mail non confirmée.' : 'E-mail ou mot de passe incorrect.');
  courante = versSession(d); ecrire(courante); return courante;
}

/** Arrivée par un lien e-mail Supabase (#access_token=…&refresh_token=…). */
export function sessionDepuisLien(hash: string): Session | null {
  const h = new URLSearchParams(hash.replace(/^#/, ''));
  const at = h.get('access_token'); const rt = h.get('refresh_token');
  if (!at || !rt) return null;
  let email = '';
  try { email = JSON.parse(atob(at.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).email ?? ''; } catch { /* ignore */ }
  courante = { access_token: at, refresh_token: rt, expires_at: Number(h.get('expires_at') ?? Math.floor(Date.now() / 1000) + 3600), email };
  ecrire(courante); return courante;
}

/** Arrivée par un lien d'invitation ou de mot de passe envoyé par le panneau (#token_hash=…&type=…). */
export async function sessionDepuisJeton(hash: string): Promise<Session> {
  const h = new URLSearchParams(hash.replace(/^#/, ''));
  const r = await fetch(`${URL_}/auth/v1/verify`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ type: h.get('type') === 'invite' ? 'invite' : 'recovery', token_hash: h.get('token_hash') }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.access_token) throw new Error('Ce lien a expiré ou a déjà servi. Demandez-en un nouveau avec « Mot de passe oublié ou jamais défini ? ».');
  courante = versSession(d); ecrire(courante); return courante;
}

export function deconnexion() {
  const s = courante; courante = null; ecrire(null);
  if (s) fetch(`${URL_}/auth/v1/logout`, { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${s.access_token}` } }).catch(() => {});
}

/** Déconnexion automatique après une longue inactivité (poste partagé). */
const INACTIVITE_MAX = 12 * 3600 * 1000;
const CLE_ACTIVITE = 'crf-derniere-activite';
function inactifTropLongtemps() {
  try {
    const avant = Number(localStorage.getItem(CLE_ACTIVITE) || 0);
    const maintenant = Date.now();
    localStorage.setItem(CLE_ACTIVITE, String(maintenant));
    return avant > 0 && maintenant - avant > INACTIVITE_MAX;
  } catch { return false; }
}

async function rafraichir(): Promise<Session | null> {
  if (!courante) return null;
  if (inactifTropLongtemps()) { deconnexion(); return null; }
  if (courante.expires_at - 60 > Date.now() / 1000) return courante;
  if (!enCours) {
    enCours = (async () => {
      const r = await fetch(`${URL_}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: courante!.refresh_token }) });
      if (!r.ok) { deconnexion(); return null; }
      courante = { ...versSession(await r.json()), email: courante!.email }; ecrire(courante); return courante;
    })().finally(() => { enCours = null; });
  }
  return enCours;
}

export class NonConnecte extends Error {}

async function entetes(extra: Record<string, string> = {}) {
  const s = await rafraichir();
  if (!s) throw new NonConnecte('Session expirée : reconnectez-vous.');
  return { apikey: KEY, Authorization: `Bearer ${s.access_token}`, ...extra };
}

export const db = {
  async get<T>(path: string): Promise<T> {
    const r = await fetch(`${URL_}/rest/v1/${path}`, { headers: await entetes() });
    if (r.status === 401) throw new NonConnecte('Session expirée : reconnectez-vous.');
    if (!r.ok) throw new Error('Lecture refusée (ce compte n’est pas administrateur ?).');
    return r.json();
  },
  async patch(path: string, body: object) {
    const r = await fetch(`${URL_}/rest/v1/${path}`, { method: 'PATCH', headers: await entetes({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }), body: JSON.stringify(body) });
    if (!r.ok) throw new Error('Modification refusée.');
  },
  async post(path: string, body: object) {
    const r = await fetch(`${URL_}/rest/v1/${path}`, { method: 'POST', headers: await entetes({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }), body: JSON.stringify(body) });
    if (!r.ok) throw new Error('Enregistrement refusé.');
  },
  async insert<T>(path: string, body: object): Promise<T> {
    const r = await fetch(`${URL_}/rest/v1/${path}`, { method: 'POST', headers: await entetes({ 'Content-Type': 'application/json', Prefer: 'return=representation' }), body: JSON.stringify(body) });
    if (!r.ok) throw new Error('Enregistrement refusé.');
    return (await r.json())[0] as T;
  },
  async del(path: string) {
    const r = await fetch(`${URL_}/rest/v1/${path}`, { method: 'DELETE', headers: await entetes() });
    if (!r.ok) throw new Error('Suppression refusée.');
  },
};

/** Actions serveur du panneau (PDF, e-mails). */
export async function action<T = any>(body: object): Promise<T> {
  const r = await fetch(`${URL_}/functions/v1/admin`, { method: 'POST', headers: await entetes({ 'Content-Type': 'application/json' }), body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    const m: Record<string, string> = {
      emails_desactives: 'Les e-mails ne sont pas configurés.', champs_invalides: 'Champs manquants ou adresse e-mail invalide.', envoi_echoue: 'L’envoi a échoué.',
      non_autorise: 'Ce compte n’est pas administrateur.', reserve_administrateur: 'Action réservée au rôle « Administrateur ».', deja_membre: 'Cette personne fait déjà partie de l’équipe.',
      invitation_impossible: 'L’invitation n’a pas pu être créée.', pas_soi_meme: 'Vous ne pouvez pas modifier ou retirer votre propre compte.', introuvable: 'Élément introuvable.', aucun_abonne: 'Aucun abonné actif pour ces destinataires.', deja_envoyee: 'Cette lettre a déjà été envoyée.', publication_impossible: 'La publication n’a pas pu être lancée.',
    };
    throw new Error(m[d?.erreur] ?? 'L’action a échoué.');
  }
  return d as T;
}

export async function motDePasse(password: string) {
  const r = await fetch(`${URL_}/auth/v1/user`, { method: 'PUT', headers: await entetes({ 'Content-Type': 'application/json' }), body: JSON.stringify({ password }) });
  if (!r.ok) throw new Error('Mot de passe refusé (10 caractères minimum) ou lien expiré.');
}

/** Lien pour choisir son mot de passe (envoyé par le panneau, uniquement aux membres de l'équipe). */
export async function lienMotDePasse(email: string) {
  await fetch(`${URL_}/functions/v1/admin`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'mdp_oublie', email }) });
}

export function telechargerBase64(b64: string, nom: string, type = 'application/pdf') {
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  Object.assign(document.createElement('a'), { href: url, download: nom }).click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function telechargerCsv(lignes: (string | number | null | undefined)[][], nom: string) {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const url = URL.createObjectURL(new Blob(['﻿' + lignes.map((l) => l.map(esc).join(';')).join('\n')], { type: 'text/csv;charset=utf-8' }));
  Object.assign(document.createElement('a'), { href: url, download: nom }).click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Appel d'une fonction SQL exposée (avec la session courante). */
export async function rpc<T = unknown>(nom: string, args: object): Promise<T> {
  const r = await fetch(`${URL_}/rest/v1/rpc/${nom}`, { method: 'POST', headers: await entetes({ 'Content-Type': 'application/json' }), body: JSON.stringify(args) });
  if (!r.ok) throw new Error('Action refusée.');
  return r.json();
}

/** Accès au stockage Supabase avec la session courante (espaces privés ou publics). */
export function stockage(bucket: string) {
  return {
    async envoyer(chemin: string, f: Blob, type?: string) {
      const r = await fetch(`${URL_}/storage/v1/object/${bucket}/${chemin}`, { method: 'POST', headers: await entetes({ 'Content-Type': type || f.type || 'application/octet-stream', 'x-upsert': 'true' }), body: f });
      if (!r.ok) throw new Error(r.status === 413 ? 'Fichier trop lourd.' : 'Envoi du fichier refusé (type ou taille).');
    },
    async lire(chemin: string): Promise<Blob> {
      const r = await fetch(`${URL_}/storage/v1/object/authenticated/${bucket}/${chemin}`, { headers: await entetes() });
      if (!r.ok) throw new Error('Fichier introuvable.');
      return r.blob();
    },
    async supprimer(chemin: string) {
      await fetch(`${URL_}/storage/v1/object/${bucket}/${chemin}`, { method: 'DELETE', headers: await entetes() });
    },
    urlPublique: (chemin: string) => `${URL_}/storage/v1/object/public/${bucket}/${chemin}`,
  };
}

/** Pièces scannées du courrier (stockage privé « courriers »). */
export const fichiers = stockage('courriers');

/* — Double vérification (code à 6 chiffres d'une application d'authentification, TOTP) — */
const charge = (jeton: string): Record<string, unknown> => {
  try { return JSON.parse(atob(jeton.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch { return {}; }
};
export interface EtatMfa { niveau: 'aal1' | 'aal2'; facteur: string | null }
async function authApi(chemin: string, method = 'GET', body?: object) {
  const s = await rafraichir();
  if (!s) throw new NonConnecte('Session expirée : reconnectez-vous.');
  const r = await fetch(`${URL_}/auth/v1/${chemin}`, {
    method, headers: { apikey: KEY, Authorization: `Bearer ${s.access_token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined,
  });
  if (r.status === 401) throw new NonConnecte('Session expirée : reconnectez-vous.');
  const d = await r.json().catch(() => ({}));
  return { ok: r.ok, d };
}
/** Le compte a-t-il une double vérification, et la session actuelle l'a-t-elle passée ? */
export async function etatMfa(): Promise<EtatMfa> {
  const { ok, d } = await authApi('user');
  if (!ok) throw new Error('Impossible de vérifier le compte.');
  const f = (d.factors ?? []).find((x: { factor_type: string; status: string }) => x.factor_type === 'totp' && x.status === 'verified');
  return { niveau: charge(courante?.access_token ?? '').aal === 'aal2' ? 'aal2' : 'aal1', facteur: f?.id ?? null };
}
/** Prépare l'ajout d'un téléphone : QR code et clé à saisir à la main. */
export async function mfaInscrire(): Promise<{ id: string; qr: string; cle: string }> {
  const { d: u } = await authApi('user');
  for (const f of u.factors ?? []) if (f.status !== 'verified') await authApi(`factors/${f.id}`, 'DELETE');
  const { ok, d } = await authApi('factors', 'POST', { factor_type: 'totp', friendly_name: `Téléphone ${new Date().toISOString().slice(0, 16)}`, issuer: 'CRF Perfection' });
  if (!ok || !d.totp) throw new Error('La double vérification n’a pas pu être préparée. Réessayez.');
  return { id: d.id, qr: imageQr(String(d.totp.qr_code ?? '')), cle: d.totp.secret };
}

/** Supabase renvoie « data:image/svg+xml;utf-8,<svg …> » non encodé : les « # » des couleurs cassent l'image. On ré-encode. */
function imageQr(brut: string) {
  const i = brut.indexOf('<svg');
  if (i < 0) return brut;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(brut.slice(i));
}
/** Vérifie un code à 6 chiffres ; la session passe au niveau renforcé. */
export async function mfaValider(facteur: string, code: string) {
  const c = await authApi(`factors/${facteur}/challenge`, 'POST', {});
  if (!c.ok || !c.d.id) throw new Error('Vérification impossible. Réessayez.');
  const v = await authApi(`factors/${facteur}/verify`, 'POST', { challenge_id: c.d.id, code });
  if (!v.ok || !v.d.access_token) throw new Error('Code incorrect ou expiré. Saisissez le code affiché maintenant dans l’application.');
  courante = { ...versSession(v.d), email: courante?.email || v.d.user?.email || '' }; ecrire(courante);
}
