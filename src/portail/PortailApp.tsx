import { useCallback, useEffect, useState } from 'react';
import {
  Settings, Stamp, Handshake, IdCard, CalendarCheck, Users, Wallet, Globe, ShieldCheck, LogOut, KeyRound, ArrowRight, UserPlus, Send, Trash2, X, ArrowLeft,
  Landmark, Calculator, Briefcase, MonitorCog, UserRound, Building2, LayoutDashboard, House, Menu, ExternalLink,
} from 'lucide-react';
import { Seo } from '@/lib/head';
import { TableauDirection } from './TableauDirection';
import { utiliserEspace, sessionCourante, sessionDepuisJeton, connexion, deconnexion, motDePasse, rpc, NonConnecte, type Session } from '@/admin/session';
import '@/admin/admin.css';
import './portail.css';

const URL_ = import.meta.env.VITE_SUPABASE_URL as string;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

interface Droits { email: string; nom: string | null; admin: boolean; chef: boolean; secretariat: boolean; commercial: boolean; direction?: string | null; partage?: boolean; tableau?: boolean; agenda?: boolean }

/* Directions (services). Chacune a un compte commun, dont la DN choisit le mot de passe dans Gestion des accès.
   L'identifiant de connexion est technique (aucune boîte mail derrière), sauf le secrétariat qui garde son compte partagé. */
const DIRECTIONS = [
  { cle: 'commercial', nom: 'Service commercial', icon: Handshake },
  { cle: 'secretariat', nom: 'Secrétariat', icon: Stamp },
  { cle: 'dg', nom: 'Direction Générale', icon: Landmark },
  { cle: 'comptabilite', nom: 'Comptabilité', icon: Calculator },
  { cle: 'rh', nom: 'Ressources Humaines', icon: Users },
  { cle: 'dn', nom: 'Direction du Numérique', icon: MonitorCog },
  { cle: 'prestataire', nom: 'Prestataire externe', icon: Briefcase },
] as const;
const nomDirection = (cle?: string | null) => DIRECTIONS.find((d) => d.cle === cle)?.nom ?? '';
const identifiantDirection = (cle: string) => (cle === 'secretariat' ? 'secretariat@crfperfection.pro' : `${cle}@services.crfperfection.pro`);
const MEMO_DIRECTION = 'crf-portail-direction';
const lireMemo = () => { try { return localStorage.getItem(MEMO_DIRECTION) ?? ''; } catch { return ''; } };
const ecrireMemo = (v: string) => { try { if (v) localStorage.setItem(MEMO_DIRECTION, v); else localStorage.removeItem(MEMO_DIRECTION); } catch { /* navigation privée */ } };

/** Compte invité dans l'agenda : marque « agenda » posée côté serveur (app_metadata du jeton). */
function marqueAgenda(): boolean {
  try {
    const p = sessionCourante()?.access_token.split('.')[1] ?? '';
    return JSON.parse(atob(p.replace(/-/g, '+').replace(/_/g, '/')))?.app_metadata?.agenda === true;
  } catch { return false; }
}

interface Tuile { cle: string; titre: string; texte: string; href?: string; icon: typeof Settings; externe?: boolean; bientot?: boolean; note?: string; visible: (d: Droits) => boolean }
const TUILES: Tuile[] = [
  { cle: 'tableau', titre: 'Tableau de bord', texte: 'Vue d’ensemble : demandes, courrier, partenaires, tâches', href: '/espace/?vue=tableau', icon: LayoutDashboard, visible: (d) => !!d.tableau },
  { cle: 'admin', titre: 'Administration', texte: 'Demandes, inscriptions, formations, proformas, newsletter, équipe', href: '/admin/', icon: Settings, visible: (d) => d.admin },
  { cle: 'courrier', titre: 'Secrétariat', texte: 'Courrier arrivée et départ, classement, échéances', href: '/secretariat/?vue=tableau', icon: Stamp, visible: (d) => d.secretariat },
  { cle: 'commercial', titre: 'Service commercial', texte: 'Ports et partenaires : relances, offres, historique des échanges', href: '/secretariat/?vue=com-tableau', icon: Handshake, visible: (d) => d.commercial },
  { cle: 'agenda', titre: 'Agenda', texte: 'Tâches, échéances, réunions de l’équipe', href: 'https://agenda.crfperfection.pro', icon: CalendarCheck, externe: true, note: 'Ouverture directe, sans ressaisir le mot de passe', visible: (d) => d.admin || !!d.agenda },
  { cle: 'cartes', titre: 'Cartes de visite', texte: 'Cartes digitales de l’équipe : crfperfection.pro/nom', href: '/admin/?vue=cartes', icon: IdCard, visible: (d) => d.admin },
  { cle: 'personnel', titre: 'Personnel', texte: 'Dossiers, congés, contrats', icon: Users, bientot: true, visible: (d) => d.admin || ['rh', 'dg'].includes(d.direction ?? '') },
  { cle: 'finances', titre: 'Finances', texte: 'Factures, encaissements, dépenses, trésorerie', icon: Wallet, bientot: true, visible: (d) => d.admin || ['comptabilite', 'dg'].includes(d.direction ?? '') },
  { cle: 'site', titre: 'Site web', texte: 'crfperfection.pro', href: '/', icon: Globe, visible: () => true },
];

async function portail<T = any>(body: object, jeton?: string): Promise<T> {
  const r = await fetch(`${URL_}/functions/v1/portail`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json', ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}) }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    const m: Record<string, string> = {
      reserve_administrateur: 'Action réservée aux administrateurs.', champs_invalides: 'Nom, e-mail ou espaces manquants.', deja_admin: 'Cette personne est déjà administrateur : elle a accès à tout.',
      deja_membre: 'Cette personne a déjà un accès : modifiez ses espaces dans la liste.', compte_partage: 'Les comptes de direction se gèrent dans le bloc « Directions ».',
      mdp_court: 'Mot de passe : 10 caractères minimum.', mdp_refuse: 'Mot de passe refusé : choisissez-en un plus long ou plus varié.', creation_impossible: 'Le compte de la direction n’a pas pu être créé.', invitation_impossible: 'L’invitation n’a pas pu être créée.',
      envoi_echoue: 'L’e-mail n’a pas pu partir.', pas_soi_meme: 'Vous ne pouvez pas retirer votre propre accès.', au_moins_un: 'Cochez au moins un espace, ou retirez l’accès.', non_connecte: 'Session expirée : reconnectez-vous.',
    };
    throw new Error(m[d?.erreur] ?? 'L’action a échoué.');
  }
  return d as T;
}

/** Ouvre l'agenda déjà connecté : lien à usage unique créé par le serveur pour le compte en cours.
 *  En cas d'échec (fonction pas encore à jour, réseau…), l'agenda s'ouvre normalement sur son écran de connexion. */
async function ouvrirAgenda(url: string) {
  const fenetre = window.open('', '_blank');
  if (fenetre) fenetre.opener = null;
  let cible = url;
  try {
    const { token_hash } = await portail<{ token_hash: string }>({ action: 'ouvrir_agenda' }, sessionCourante()?.access_token);
    if (token_hash) cible = `${url}/#sso=${encodeURIComponent(token_hash)}`;
  } catch { /* repli : connexion habituelle */ }
  if (fenetre) fenetre.location.href = cible; else window.location.href = cible;
}

export function PortailApp() {
  useState(() => utiliserEspace('portail'));
  const [pret, setPret] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [choisirMdp, setChoisirMdp] = useState(false);
  const [erreurLien, setErreurLien] = useState('');
  const [droits, setDroits] = useState<Droits | null>(null);
  const [vue, setVue] = useState<'accueil' | 'acces' | 'tableau'>('accueil');
  const [mdp, setMdp] = useState(false);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    const h = window.location.hash;
    if (h.includes('token_hash=')) {
      history.replaceState(null, '', '/espace/');
      sessionDepuisJeton(h).then((s) => { setSession(s); setChoisirMdp(true); }).catch((e) => setErreurLien((e as Error).message)).finally(() => setPret(true));
      return;
    }
    setSession(sessionCourante());
    const v = new URLSearchParams(window.location.search).get('vue');
    if (v === 'acces' || v === 'tableau') setVue(v);
    setPret(true);
  }, []);

  useEffect(() => {
    if (!session || choisirMdp) return;
    rpc<Droits>('mes_espaces', {}).then((d) => setDroits({ ...d, agenda: marqueAgenda() })).catch((e) => { if (e instanceof NonConnecte) { deconnexion(); setSession(null); } else setDroits(null); });
  }, [session, choisirMdp]);

  const quitter = () => { deconnexion(); setSession(null); setDroits(null); };
  const aller = (v: 'accueil' | 'acces' | 'tableau') => { setVue(v); setMenu(false); history.replaceState(null, '', v === 'accueil' ? '/espace/' : `/espace/?vue=${v}`); window.scrollTo({ top: 0 }); };
  // La Direction Générale arrive directement sur son tableau de bord (une fois par session de navigation)
  useEffect(() => {
    if (droits?.direction !== 'dg' || !droits.tableau || vue !== 'accueil' || window.location.search) return;
    try { if (sessionStorage.getItem('crf-tdb-vu')) return; sessionStorage.setItem('crf-tdb-vu', '1'); } catch { /* navigation privée */ }
    aller('tableau');
  }, [droits]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!pret) return <Seo path="/espace" title="Portail" description="Espace réservé." noindex />;
  if (!session) return <Connexion onOk={setSession} erreurLien={erreurLien} />;
  if (choisirMdp) return <ChoisirMdp ok={() => setChoisirMdp(false)} />;

  const tuiles = droits ? TUILES.filter((t) => t.visible(droits)) : [];
  const prenom = droits?.partage ? '' : (droits?.nom || '').replace(/^(dr|pr|m|mme)\.?\s+/i, '').split(/\s+/)[0];
  const direction = nomDirection(droits?.direction);
  const vueActive = vue === 'acces' && droits?.chef ? 'acces' : vue === 'tableau' && droits?.tableau ? 'tableau' : 'accueil';
  const TITRES = {
    accueil: [droits?.partage ? direction || 'Portail' : `Bonjour${prenom ? ` ${prenom}` : ''}`, droits ? 'Choisissez l’espace dans lequel vous voulez travailler.' : 'Chargement de vos accès…'],
    tableau: ['Tableau de bord', 'Vue d’ensemble : demandes, courrier, partenaires, tâches'],
    acces: ['Gestion des accès', 'Directions, comptes personnels et espaces autorisés'],
  } as const;
  const [titre, sous] = TITRES[vueActive];
  const espaces = tuiles.filter((t) => !['tableau', 'site'].includes(t.cle));
  const item = (actif: boolean) => `adm-nav__item${actif ? ' is-active' : ''}`;
  return (
    <div className="adm ptl-app">
      <Seo path="/espace" title="Portail" description="Espace réservé." noindex />
      <aside className={`adm-side${menu ? ' is-open' : ''}`} aria-label="Menu du portail">
        <div className="adm-brand"><img src="/logos/crf-perfection-blanc.png" alt="CRF Perfection" width="574" height="87" /><span>{direction || 'Portail'}</span></div>
        <nav className="adm-nav">
          <p className="adm-nav__titre">Portail</p>
          <button type="button" className={item(vueActive === 'accueil')} onClick={() => aller('accueil')} aria-current={vueActive === 'accueil' ? 'page' : undefined}><House aria-hidden="true" /><span>Accueil</span></button>
          {droits?.tableau && <button type="button" className={item(vueActive === 'tableau')} onClick={() => aller('tableau')} aria-current={vueActive === 'tableau' ? 'page' : undefined}><LayoutDashboard aria-hidden="true" /><span>Tableau de bord</span></button>}
          {espaces.length > 0 && <p className="adm-nav__titre">Espaces de travail</p>}
          {espaces.map((t) => {
            const Icon = t.icon;
            if (t.bientot) return <span key={t.cle} className="adm-nav__item ptl-nav__bientot" aria-disabled="true"><Icon aria-hidden="true" /><span>{t.titre}</span><em className="adm-pastille">Bientôt</em></span>;
            if (t.cle === 'agenda') return <button key={t.cle} type="button" className="adm-nav__item" onClick={() => ouvrirAgenda(t.href!)}><Icon aria-hidden="true" /><span>{t.titre}</span><ExternalLink aria-hidden="true" className="ptl-nav__ext" /></button>;
            return <a key={t.cle} className="adm-nav__item" href={t.href}><Icon aria-hidden="true" /><span>{t.titre}</span></a>;
          })}
          {droits?.chef && <>
            <p className="adm-nav__titre">Direction du Numérique</p>
            <button type="button" className={item(vueActive === 'acces')} onClick={() => aller('acces')} aria-current={vueActive === 'acces' ? 'page' : undefined}><ShieldCheck aria-hidden="true" /><span>Gestion des accès</span></button>
          </>}
          <p className="adm-nav__titre">Liens</p>
          <a className="adm-nav__item" href="/"><Globe aria-hidden="true" /><span>Site web</span></a>
        </nav>
        <div className="adm-side__pied">
          {droits && !droits.partage && <button type="button" className="adm-btn adm-btn--sombre" onClick={() => setMdp(true)}><KeyRound aria-hidden="true" /> Mot de passe</button>}
          <button type="button" className="adm-btn adm-btn--sombre" onClick={quitter}><LogOut aria-hidden="true" /> Se déconnecter</button>
        </div>
      </aside>
      {menu && <button type="button" className="adm-voile" aria-label="Fermer le menu" onClick={() => setMenu(false)} />}
      <div className="adm-main">
        <header className="adm-top">
          <button type="button" className="adm-burger" onClick={() => setMenu(!menu)} aria-label="Menu">{menu ? <X /> : <Menu />}</button>
          <div className="adm-top__titre"><h1>{titre}</h1><p>{sous}</p></div>
        </header>
        <main className="adm-contenu" id="contenu">
          {vueActive === 'acces' ? <GestionAcces /> : vueActive === 'tableau' ? <TableauDirection ouvrirAgenda={ouvrirAgenda} admin={!!droits?.admin} /> : (
            <div className="adm-pile">
              <div className="ptl-tuiles">
                {tuiles.map((t) => {
                  const Icon = t.icon;
                  const contenu = <>
                    <span className="ptl-tuile__icone"><Icon aria-hidden="true" /></span>
                    <strong>{t.titre}</strong><span>{t.texte}</span>
                    {t.bientot ? <em className="ptl-tuile__bientot">Bientôt</em> : t.note ? <small>{t.note}</small> : null}
                    {!t.bientot && <ArrowRight className="ptl-tuile__fleche" aria-hidden="true" />}
                  </>;
                  return t.bientot
                    ? <div key={t.cle} className="ptl-tuile is-bientot" aria-disabled="true">{contenu}</div>
                    : <a key={t.cle} className="ptl-tuile" href={t.href} {...(t.externe ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                        {...(t.cle === 'agenda' ? { onClick: (e: React.MouseEvent) => { e.preventDefault(); ouvrirAgenda(t.href!); } } : {})}
                        {...(t.cle === 'tableau' ? { onClick: (e: React.MouseEvent) => { e.preventDefault(); aller('tableau'); } } : {})}>{contenu}</a>;
                })}
              </div>
              {droits && <p className="ptl-moi">{droits.partage ? `Compte commun de la direction · ${direction}` : `Connecté(e) : ${droits.email}${direction ? ` · ${direction}` : ''}`}</p>}
            </div>
          )}
        </main>
      </div>
      {mdp && <ChangerMdp fermer={() => setMdp(false)} />}
    </div>
  );
}

/* — Gestion des accès (administrateurs) — */
const ESPACES = [{ k: 'secretariat', label: 'Secrétariat (courrier)' }, { k: 'commercial', label: 'Service commercial' }] as const;
interface Personne { user_id: string; email: string; nom: string | null; admin: 'administrateur' | 'equipe' | null; espaces: string[]; direction: string | null; derniere_connexion: string | null }
interface Direction { cle: string; nom: string; actif: boolean; modifie_le: string | null; modifie_par: string | null; derniere_connexion: string | null }

function Directions({ jeton }: { jeton: () => string | undefined }) {
  const [liste, setListe] = useState<Direction[] | null>(null);
  const [ouverte, setOuverte] = useState('');
  const [a, setA] = useState(''); const [b, setB] = useState('');
  const [msg, setMsg] = useState(''); const [occupe, setOccupe] = useState(false);
  const charger = useCallback(async () => {
    try { setListe((await portail<{ directions: Direction[] }>({ action: 'directions_liste' }, jeton())).directions); }
    catch (e) { setMsg((e as Error).message); setListe([]); }
  }, [jeton]);
  useEffect(() => { charger(); }, [charger]);
  const enregistrer = async (e: React.FormEvent, d: Direction) => {
    e.preventDefault(); setMsg('');
    if (a.length < 10) return setMsg('Mot de passe : 10 caractères minimum.');
    if (a !== b) return setMsg('Les deux mots de passe ne sont pas identiques.');
    setOccupe(true);
    try {
      await portail({ action: 'direction_mdp', direction: d.cle, mdp: a }, jeton());
      setA(''); setB(''); setOuverte(''); await charger();
      setMsg(`Mot de passe de « ${d.nom} » enregistré. Communiquez-le de vive voix aux membres de la direction.`);
    } catch (x) { setMsg((x as Error).message); } finally { setOccupe(false); }
  };
  return (
    <section className="adm-carte">
      <h2><Building2 aria-hidden="true" /> Directions</h2>
      <p className="adm-sous">Chaque direction a un compte commun : on choisit sa direction sur l’écran de connexion, puis on tape son mot de passe. Changer le mot de passe ici remplace l’ancien.</p>
      {msg && <p className="adm-info" role="status">{msg}</p>}
      <ul className="ptl-directions">
        {(liste ?? []).map((d) => (
          <li key={d.cle}>
            <div className="ptl-directions__ligne">
              <span><strong>{d.nom}</strong>
                <small>{d.actif ? `Mot de passe défini${d.modifie_le ? ` le ${new Date(d.modifie_le).toLocaleDateString('fr-FR')}` : ''} · ${d.derniere_connexion ? `dernière connexion le ${new Date(d.derniere_connexion).toLocaleDateString('fr-FR')}` : 'jamais connecté'}` : 'Pas encore de mot de passe : la direction ne peut pas se connecter'}</small>
              </span>
              <button type="button" className="adm-btn adm-btn--clair" disabled={occupe} onClick={() => { setOuverte(ouverte === d.cle ? '' : d.cle); setA(''); setB(''); setMsg(''); }}>
                <KeyRound aria-hidden="true" /> {d.actif ? 'Changer le mot de passe' : 'Définir le mot de passe'}
              </button>
            </div>
            {ouverte === d.cle && (
              <form className="ptl-directions__form" onSubmit={(e) => enregistrer(e, d)} noValidate>
                <label className="adm-champ"><span>Nouveau mot de passe (10 caractères minimum)</span><input type="password" autoComplete="new-password" value={a} onChange={(e) => setA(e.target.value)} autoFocus /></label>
                <label className="adm-champ"><span>Confirmer</span><input type="password" autoComplete="new-password" value={b} onChange={(e) => setB(e.target.value)} /></label>
                <button type="submit" className="adm-btn adm-btn--primaire" disabled={occupe}>{occupe ? 'Enregistrement…' : 'Enregistrer'}</button>
              </form>
            )}
          </li>
        ))}
      </ul>
      {liste === null && <p className="adm-vide">Chargement…</p>}
    </section>
  );
}

function GestionAcces() {
  const [liste, setListe] = useState<Personne[] | null>(null);
  const [moi, setMoi] = useState('');
  const [msg, setMsg] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [f, setF] = useState({ nom: '', email: '', direction: '', espaces: ['commercial'] as string[] });
  const jeton = useCallback(() => sessionCourante()?.access_token, []);

  const charger = useCallback(async () => {
    try { const r = await portail<{ personnes: Personne[]; moi: string }>({ action: 'personnes_liste' }, jeton()); setListe(r.personnes.sort((a, b) => (a.nom ?? a.email).localeCompare(b.nom ?? b.email))); setMoi(r.moi); }
    catch (e) { setMsg((e as Error).message); setListe([]); }
  }, []);
  useEffect(() => { charger(); }, [charger]);

  const faire = async (fn: () => Promise<unknown>, ok: string) => {
    setOccupe(true); setMsg('');
    try { await fn(); await charger(); setMsg(ok); } catch (e) { setMsg((e as Error).message); } finally { setOccupe(false); }
  };
  const basculer = (liste: string[], k: string) => (liste.includes(k) ? liste.filter((x) => x !== k) : [...liste, k]);
  const inviter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) return setMsg('Adresse e-mail invalide.');
    if (!f.espaces.length && !f.direction) return setMsg('Choisissez une direction ou cochez au moins un espace.');
    faire(async () => {
      const r = await portail<{ email_envoye: boolean }>({ action: 'personne_inviter', ...f, email: f.email.trim() }, jeton());
      setF({ nom: '', email: '', direction: '', espaces: ['commercial'] });
      if (!r.email_envoye) throw new Error('Accès créé, mais l’e-mail d’invitation n’est pas parti. Utilisez « Renvoyer le lien ».');
    }, `Invitation envoyée à ${f.email.trim()}. La personne choisit son mot de passe depuis le lien reçu.`);
  };

  return (
    <div className="adm-pile ptl-acces">
      <div><p className="adm-sous">Deux façons d’entrer : le compte commun de sa direction, ou un compte personnel (e-mail et mot de passe de la personne). Un compte personnel voit les logiciels de sa direction, plus les espaces cochés. Les administrateurs ont accès à tout (ils se gèrent dans Administration → Équipe).</p></div>

      <Directions jeton={jeton} />

      <form className="adm-carte" onSubmit={inviter} noValidate>
        <h2><UserPlus aria-hidden="true" /> Inviter une personne</h2>
        <div className="adm-grille-champs">
          <label className="adm-champ"><span>Nom</span><input value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} placeholder="Prénom Nom" /></label>
          <label className="adm-champ"><span>E-mail *</span><input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
          <label className="adm-champ"><span>Direction</span><select value={f.direction} onChange={(e) => setF({ ...f, direction: e.target.value })}>
            <option value="">Aucune</option>{DIRECTIONS.map((d) => <option key={d.cle} value={d.cle}>{d.nom}</option>)}
          </select></label>
        </div>
        <fieldset className="ptl-cases"><legend>Espaces en plus de la direction</legend>
          {ESPACES.map((x) => <label key={x.k} className="adm-case"><input type="checkbox" checked={f.espaces.includes(x.k)} onChange={() => setF({ ...f, espaces: basculer(f.espaces, x.k) })} /> {x.label}</label>)}
        </fieldset>
        <div className="adm-boutons adm-boutons--fin"><button type="submit" className="adm-btn adm-btn--primaire" disabled={occupe}><Send aria-hidden="true" /> Envoyer l’invitation</button></div>
      </form>

      {msg && <p className="adm-info" role="status">{msg}</p>}

      <div className="adm-table">
        <table>
          <thead><tr><th>Personne</th><th>Direction</th><th>Accès</th><th>Dernière connexion</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{(liste ?? []).map((p) => (
            <tr key={p.user_id} className="sans-lien">
              <td><strong>{p.nom || p.email}{p.user_id === moi && ' (vous)'}</strong>{p.nom && <small>{p.email}</small>}</td>
              <td><select className="ptl-select" aria-label={`Direction de ${p.nom || p.email}`} value={p.direction ?? ''} disabled={occupe}
                onChange={(e) => faire(() => portail({ action: 'personne_direction', user_id: p.user_id, direction: e.target.value || null }, jeton()), `Direction de ${p.nom || p.email} mise à jour.`)}>
                <option value="">Aucune</option>{DIRECTIONS.map((d) => <option key={d.cle} value={d.cle}>{d.nom}</option>)}
              </select></td>
              <td>{p.admin ? <span className="adm-badge adm-badge--info">Administration · tous les espaces</span> : (
                <div className="ptl-cases ptl-cases--ligne">
                  {ESPACES.map((x) => (
                    <label key={x.k} className="adm-case"><input type="checkbox" checked={p.espaces.includes(x.k)} disabled={occupe}
                      onChange={() => { const e = basculer(p.espaces, x.k); if (!e.length && !p.direction) return setMsg('Cochez au moins un espace, ou utilisez « Retirer ».'); faire(() => portail({ action: 'personne_acces', user_id: p.user_id, espaces: e }, jeton()), `Accès de ${p.nom || p.email} mis à jour.`); }} /> {x.label}</label>
                  ))}
                </div>
              )}</td>
              <td>{p.derniere_connexion ? new Date(p.derniere_connexion).toLocaleDateString('fr-FR') : <span className="adm-badge adm-badge--attente">Jamais connecté</span>}</td>
              <td>{!p.admin && <div className="adm-cellule-actions">
                <button type="button" className="adm-btn adm-btn--clair" disabled={occupe} onClick={() => faire(() => portail({ action: 'personne_renvoyer', user_id: p.user_id }, jeton()), `Nouveau lien envoyé à ${p.email}.`)}><Send aria-hidden="true" /> Renvoyer le lien</button>
                <button type="button" className="adm-icone" aria-label={`Retirer l’accès de ${p.email}`} disabled={occupe} onClick={() => window.confirm(`Retirer tous les accès de ${p.nom || p.email} ? Son compte de connexion sera supprimé.`) && faire(() => portail({ action: 'personne_retirer', user_id: p.user_id }, jeton()), `${p.email} n’a plus accès au portail.`)}><Trash2 /></button>
              </div>}</td>
            </tr>
          ))}</tbody>
        </table>
        {liste === null && <p className="adm-vide">Chargement…</p>}
      </div>
      <p className="adm-sous">Le compte commun du Secrétariat fonctionne aussi directement sur crfperfection.pro/secretariat.</p>
    </div>
  );
}

/* — Connexion : d'abord la direction, puis son mot de passe (ou un compte personnel) — */
function Connexion({ onOk, erreurLien }: { onOk: (s: Session) => void; erreurLien: string }) {
  const [dir, setDir] = useState<string>(() => lireMemo());   // '' = choix ; 'perso' = compte personnel ; sinon clé de direction
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState(erreurLien);
  const [info, setInfo] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const perso = dir === 'perso';
  const d = DIRECTIONS.find((x) => x.cle === dir);
  const choisir = (v: string) => { setDir(v); ecrireMemo(v); setErr(''); setInfo(''); setPw(''); };
  const entrer = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setInfo('');
    if (perso ? !email.trim() || !pw : !pw) return setErr(perso ? 'Saisissez votre e-mail et votre mot de passe.' : 'Saisissez le mot de passe de la direction.');
    setEnvoi(true);
    try { onOk(await connexion(perso ? email.trim() : identifiantDirection(dir), pw)); }
    catch (x) { setErr(perso ? (x as Error).message : 'Mot de passe incorrect pour cette direction. Demandez-le à la Direction du Numérique.'); }
    finally { setEnvoi(false); }
  };
  const oublie = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErr('Saisissez d’abord votre e-mail.');
    setErr(''); await portail({ action: 'mdp_oublie', email: email.trim() }).catch(() => {});
    setInfo('Si cette adresse a un accès au portail, un e-mail vient de partir (pensez aux indésirables). Cliquez sur le lien qu’il contient pour choisir votre mot de passe.');
  };
  return (
    <div className="adm-login">
      <Seo path="/espace" title="Portail" description="Espace réservé." noindex />
      {!dir || (!perso && !d) ? (
        <div className="adm-login__carte ptl-choix">
          <div className="adm-login__haut"><img src="/logos/crf-perfection-blanc.png" alt="CRF Perfection" width="574" height="87" /><span>Portail</span></div>
          <div className="adm-login__corps">
            <h1>Portail CRF Perfection</h1>
            <p className="adm-sous">Choisissez votre direction.</p>
            {err && <p className="adm-erreur" role="alert">{err}</p>}
            <div className="ptl-choix__grille">
              {DIRECTIONS.map(({ cle, nom, icon: Icon }) => (
                <button key={cle} type="button" className="ptl-choix__btn" onClick={() => choisir(cle)}><Icon aria-hidden="true" /><span>{nom}</span></button>
              ))}
            </div>
            <button type="button" className="adm-lien" onClick={() => choisir('perso')}><UserRound aria-hidden="true" /> Se connecter avec mon compte personnel</button>
          </div>
        </div>
      ) : (
        <form className="adm-login__carte" onSubmit={entrer} noValidate>
          <div className="adm-login__haut"><img src="/logos/crf-perfection-blanc.png" alt="CRF Perfection" width="574" height="87" /><span>Portail</span></div>
          <div className="adm-login__corps">
            <button type="button" className="adm-lien ptl-choix__retour" onClick={() => choisir('')}><ArrowLeft aria-hidden="true" /> Changer de direction</button>
            {d ? <h1 className="ptl-choix__titre"><d.icon aria-hidden="true" /> {d.nom}</h1> : <h1>Compte personnel</h1>}
            <p className="adm-sous">{d ? 'Mot de passe commun de la direction.' : 'Votre e-mail et votre mot de passe personnels.'}</p>
            {d && <input type="hidden" autoComplete="username" value={identifiantDirection(d.cle)} readOnly />}
            {perso && <label className="adm-champ"><span>E-mail</span><input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus /></label>}
            <label className="adm-champ"><span>Mot de passe</span><input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus={!perso} /></label>
            {err && <p className="adm-erreur" role="alert">{err}</p>}
            {info && <p className="adm-info" role="status">{info}</p>}
            <button type="submit" className="adm-btn adm-btn--primaire adm-btn--large" disabled={envoi}>{envoi ? 'Connexion…' : 'Se connecter'}</button>
            {perso
              ? <button type="button" className="adm-lien" onClick={oublie}>Mot de passe oublié ou jamais défini ?</button>
              : <button type="button" className="adm-lien" onClick={() => choisir('perso')}><UserRound aria-hidden="true" /> J’ai un compte personnel</button>}
          </div>
        </form>
      )}
    </div>
  );
}

function ChoisirMdp({ ok }: { ok: () => void }) {
  const [a, setA] = useState(''); const [b, setB] = useState('');
  const [err, setErr] = useState(''); const [envoi, setEnvoi] = useState(false);
  const valider = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (a.length < 10) return setErr('Choisissez un mot de passe d’au moins 10 caractères.');
    if (a !== b) return setErr('Les deux mots de passe ne sont pas identiques.');
    setEnvoi(true);
    try { await motDePasse(a); ok(); } catch (x) { setErr((x as Error).message); } finally { setEnvoi(false); }
  };
  return (
    <div className="adm-login">
      <Seo path="/espace" title="Portail" description="Espace réservé." noindex />
      <form className="adm-login__carte" onSubmit={valider} noValidate>
        <div className="adm-login__haut"><img src="/logos/crf-perfection-blanc.png" alt="CRF Perfection" width="574" height="87" /><span>Portail</span></div>
        <div className="adm-login__corps">
          <h1>Choisissez votre mot de passe</h1>
          <label className="adm-champ"><span>Nouveau mot de passe (10 caractères minimum)</span><input type="password" autoComplete="new-password" value={a} onChange={(e) => setA(e.target.value)} autoFocus /></label>
          <label className="adm-champ"><span>Confirmez le mot de passe</span><input type="password" autoComplete="new-password" value={b} onChange={(e) => setB(e.target.value)} /></label>
          {err && <p className="adm-erreur" role="alert">{err}</p>}
          <button type="submit" className="adm-btn adm-btn--primaire adm-btn--large" disabled={envoi}>{envoi ? 'Enregistrement…' : 'Enregistrer et entrer'}</button>
        </div>
      </form>
    </div>
  );
}

function ChangerMdp({ fermer }: { fermer: () => void }) {
  const [a, setA] = useState(''); const [b, setB] = useState('');
  const [msg, setMsg] = useState(''); const [ok, setOk] = useState(false);
  const valider = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg('');
    if (a.length < 10) return setMsg('10 caractères minimum.');
    if (a !== b) return setMsg('Les deux mots de passe ne sont pas identiques.');
    try { await motDePasse(a); setOk(true); setMsg('Mot de passe modifié.'); } catch (x) { setMsg((x as Error).message); }
  };
  return (
    <div className="adm-modal" role="dialog" aria-modal="true" aria-labelledby="ptl-mdp" onKeyDown={(e) => e.key === 'Escape' && fermer()}>
      <form className="adm-modal__carte" onSubmit={valider}>
        <div className="adm-modal__tete"><h2 id="ptl-mdp">Changer mon mot de passe</h2><button type="button" className="adm-icone" onClick={fermer} aria-label="Fermer"><X /></button></div>
        {!ok && <>
          <label className="adm-champ"><span>Nouveau mot de passe</span><input type="password" autoComplete="new-password" value={a} onChange={(e) => setA(e.target.value)} /></label>
          <label className="adm-champ"><span>Confirmer</span><input type="password" autoComplete="new-password" value={b} onChange={(e) => setB(e.target.value)} /></label>
        </>}
        {msg && <p className={ok ? 'adm-info' : 'adm-erreur'} role="status">{msg}</p>}
        <div className="adm-boutons adm-boutons--fin">
          <button type="button" className="adm-btn adm-btn--clair" onClick={fermer}>{ok ? 'Fermer' : 'Annuler'}</button>
          {!ok && <button type="submit" className="adm-btn adm-btn--primaire">Enregistrer</button>}
        </div>
      </form>
    </div>
  );
}
