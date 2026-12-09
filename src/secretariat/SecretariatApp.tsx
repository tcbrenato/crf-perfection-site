import { useCallback, useEffect, useState } from 'react';
import { LayoutDashboard, Inbox, Send, FolderOpen, Settings, Menu, X, LogOut, KeyRound, Lock, Eye, EyeOff, BarChart3, Handshake, LayoutGrid } from 'lucide-react';
import { Seo } from '@/lib/head';
import { utiliserEspace, sessionCourante, connexion, deconnexion, motDePasse, rpc, comptePartage, type Session } from '@/admin/session';
import { EspaceCourrier, type VueCourrier } from './EspaceCourrier';
import { EspaceCommercial, type VueCommerciale } from '@/commercial/EspaceCommercial';
import '@/admin/admin.css';
import './secretariat.css';

/** Compte partagé du secrétariat : seul le mot de passe est demandé (il est vérifié et stocké chiffré par Supabase). */
const COMPTE = 'secretariat@crfperfection.pro';

type Vue = VueCourrier | `com-${VueCommerciale}`;
const MENU_COMMERCIAL: { k: Vue; label: string; icon: typeof Inbox }[] = [
  { k: 'com-tableau', label: 'Tableau de bord', icon: BarChart3 },
  { k: 'com-suivi', label: 'Suivi des contacts', icon: Handshake },
];
const MENU: { k: Vue; label: string; icon: typeof Inbox }[] = [
  { k: 'tableau', label: 'Tableau de bord', icon: LayoutDashboard },
  { k: 'arrivee', label: 'Courrier arrivée', icon: Inbox },
  { k: 'depart', label: 'Courrier départ', icon: Send },
  { k: 'classement', label: 'Classement', icon: FolderOpen },
  { k: 'parametres', label: 'Paramètres', icon: Settings },
];
const TITRES: Record<Vue, [string, string]> = {
  'com-tableau': ['Service commercial', 'Ports et partenaires : relances, offres et statuts'],
  'com-suivi': ['Suivi des contacts', 'Ports et partenaires : fiche, relances et historique des échanges'],
  tableau: ['Tableau de bord', 'Courrier à traiter, échéances et derniers mouvements'],
  arrivee: ['Courrier arrivée', 'Enregistrement, affectation, échéances et scans'],
  depart: ['Courrier départ', 'Lettres sur papier à en-tête, PDF et Word'],
  classement: ['Classement', 'Tous les courriers rangés par dossier'],
  parametres: ['Paramètres', 'Valeurs par défaut des courriers'],
};

/** Un seul logiciel : le secrétariat s'ouvre dans le portail (/espace). La session du compte commun est reprise. */
export function SecretariatApp() {
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get('vue') ?? 'tableau';
    try {
      const commun = localStorage.getItem('crf-secretariat-session');
      if (commun && !localStorage.getItem('crf-admin-session')) localStorage.setItem('crf-admin-session', commun);
    } catch { /* navigation privée */ }
    window.location.replace(`/espace/?vue=${v.startsWith('com-') ? v : `cou-${v}`}`);
  }, []);
  return <Seo path="/secretariat" title="Secrétariat" description="Espace réservé." noindex />;
}

/** Ancien espace autonome du secrétariat (remplacé par le portail). */
export function SecretariatAutonome() {
  useState(() => utiliserEspace('secretariat'));
  const [session, setSession] = useState<Session | null>(null);
  const [pret, setPret] = useState(false);
  const [vue, setVue] = useState<Vue>('tableau');
  const [menu, setMenu] = useState(false);
  const [compte, setCompte] = useState({ aTraiter: 0, retard: 0 });
  const [mdp, setMdp] = useState(false);
  const [droits, setDroits] = useState<{ secretariat: boolean; commercial: boolean; nom?: string | null; email?: string } | null>(null);

  useEffect(() => {
    setSession(sessionCourante());
    const v = new URLSearchParams(window.location.search).get('vue') as Vue | null;
    if (v && v in TITRES) setVue(v);
    setPret(true);
  }, []);
  // Ce que ce compte peut ouvrir (compte partagé : courrier et commercial ; compte personnel : selon le portail).
  useEffect(() => {
    if (!session) { setDroits(null); return; }
    rpc<{ secretariat: boolean; commercial: boolean; nom: string | null; email: string }>('mes_espaces', {})
      .then((d) => {
        setDroits(d);
        if (!d.secretariat && d.commercial) setVue((v) => (v.startsWith('com-') ? v : 'com-tableau'));
      })
      .catch(() => setDroits({ secretariat: true, commercial: true }));
  }, [session]);
  const aller = useCallback((v: Vue) => { setVue(v); setMenu(false); history.replaceState(null, '', `/secretariat/?vue=${v}`); window.scrollTo({ top: 0 }); }, []);

  if (!pret) return <Seo path="/secretariat" title="Secrétariat" description="Espace réservé." noindex />;
  if (!session) return <Connexion onOk={setSession} />;
  if (droits && !droits.secretariat && !droits.commercial) return <SansAcces quitter={() => { deconnexion(); utiliserEspace('secretariat'); setSession(null); }} />;
  const [titre, sous] = TITRES[vue];
  const voirCourrier = !droits || droits.secretariat;
  const voirCommercial = !droits || droits.commercial;

  return (
    <div className="adm sec">
      <Seo path="/secretariat" title="Secrétariat" description="Espace réservé." noindex />
      <aside className={`adm-side${menu ? ' is-open' : ''}`} aria-label="Menu du secrétariat">
        <div className="adm-brand"><img src="/logos/crf-perfection-blanc.png" alt="CRF Perfection" width="574" height="87" /><span>Secrétariat</span></div>
        <nav className="adm-nav">
          {voirCourrier && <p className="adm-nav__titre">Courrier</p>}
          {voirCourrier && MENU.map(({ k, label, icon: Icon }) => (
            <button key={k} type="button" className={`adm-nav__item${vue === k ? ' is-active' : ''}`} onClick={() => aller(k)} aria-current={vue === k ? 'page' : undefined}>
              <Icon aria-hidden="true" /><span>{label}</span>
              {k === 'arrivee' && compte.aTraiter > 0 && <em className="adm-pastille">{compte.aTraiter}</em>}
            </button>
          ))}
          {voirCommercial && <p className="adm-nav__titre">Service commercial</p>}
          {voirCommercial && MENU_COMMERCIAL.map(({ k, label, icon: Icon }) => (
            <button key={k} type="button" className={`adm-nav__item${vue === k ? ' is-active' : ''}`} onClick={() => aller(k)} aria-current={vue === k ? 'page' : undefined}>
              <Icon aria-hidden="true" /><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="adm-side__pied">
          {!comptePartage() && <a className="adm-btn adm-btn--sombre" href="/espace/"><LayoutGrid aria-hidden="true" /> Portail</a>}
          {comptePartage() && <button type="button" className="adm-btn adm-btn--sombre" onClick={() => setMdp(true)}><KeyRound aria-hidden="true" /> Changer le mot de passe</button>}
          <button type="button" className="adm-btn adm-btn--sombre" onClick={() => { deconnexion(); utiliserEspace('secretariat'); setSession(null); }}><LogOut aria-hidden="true" /> Se déconnecter</button>
        </div>
      </aside>
      {menu && <button type="button" className="adm-voile" aria-label="Fermer le menu" onClick={() => setMenu(false)} />}
      <div className="adm-main">
        <header className="adm-top">
          <button type="button" className="adm-burger" onClick={() => setMenu(!menu)} aria-label="Menu">{menu ? <X /> : <Menu />}</button>
          <div className="adm-top__titre"><h1>{titre}</h1><p>{sous}</p></div>
          {compte.retard > 0 && <button type="button" className="adm-badge adm-badge--alerte sec-alerte" onClick={() => aller('tableau')}>{compte.retard} échéance{compte.retard > 1 ? 's' : ''} dépassée{compte.retard > 1 ? 's' : ''}</button>}
        </header>
        <main className="adm-contenu" id="contenu">
          {(vue.startsWith('com-') ? !voirCommercial : !voirCourrier) ? <p className="adm-info">Cet espace ne fait pas partie de vos accès.</p> : vue.startsWith('com-')
            ? <EspaceCommercial vue={vue.slice(4) as VueCommerciale} aller={(v) => aller(`com-${v}`)} />
            : <EspaceCourrier vue={vue as VueCourrier} aller={aller} onCompte={setCompte} />}
        </main>
      </div>
      {mdp && <ChangerMdp fermer={() => setMdp(false)} />}
    </div>
  );
}

function SansAcces({ quitter }: { quitter: () => void }) {
  return (
    <div className="adm-login"><div className="adm-login__carte"><div className="adm-login__corps">
      <h1>Accès non autorisé</h1>
      <p className="adm-sous">Votre compte n’a pas accès au secrétariat ni au service commercial. Demandez l’accès à un administrateur.</p>
      <a className="adm-btn adm-btn--primaire adm-btn--large" href="/espace/">Retour au portail</a>
      <button type="button" className="adm-btn adm-btn--clair adm-btn--large" onClick={quitter}>Se déconnecter</button>
    </div></div></div>
  );
}

function Connexion({ onOk }: { onOk: (s: Session) => void }) {
  const [pw, setPw] = useState('');
  const [voir, setVoir] = useState(false);
  const [err, setErr] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const entrer = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (!pw) return setErr('Saisissez le mot de passe du secrétariat.');
    setEnvoi(true);
    try { utiliserEspace('secretariat-partage'); onOk(await connexion(COMPTE, pw)); } catch { setErr('Mot de passe incorrect.'); } finally { setEnvoi(false); }
  };
  return (
    <div className="adm-login">
      <Seo path="/secretariat" title="Secrétariat" description="Espace réservé." noindex />
      <form className="adm-login__carte" onSubmit={entrer} noValidate>
        <div className="adm-login__haut"><img src="/logos/crf-perfection-blanc.png" alt="CRF Perfection" width="574" height="87" /><span>Secrétariat</span></div>
        <div className="adm-login__corps">
          <h1><Lock aria-hidden="true" className="sec-cadenas" /> Espace secrétariat</h1>
          <p className="adm-sous">Courrier arrivée et départ, classement, et suivi commercial des ports et partenaires.</p>
          <label className="adm-champ"><span>Mot de passe</span>
            <span className="sec-mdp">
              <input type={voir ? 'text' : 'password'} autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
              <button type="button" className="adm-icone" onClick={() => setVoir(!voir)} aria-label={voir ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>{voir ? <EyeOff /> : <Eye />}</button>
            </span>
          </label>
          {err && <p className="adm-erreur" role="alert">{err}</p>}
          <button type="submit" className="adm-btn adm-btn--primaire adm-btn--large" disabled={envoi}>{envoi ? 'Connexion…' : 'Entrer'}</button>
          <p className="adm-sous">Mot de passe oublié : contactez la Direction générale.</p>
          <p className="adm-sous">Vous avez un compte personnel ? <a href="/espace/">Connectez-vous au portail CRF Perfection</a>.</p>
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
    try { await motDePasse(a); setOk(true); setMsg('Mot de passe modifié. Communiquez-le aux personnes du secrétariat.'); } catch (x) { setMsg((x as Error).message); }
  };
  return (
    <div className="adm-modal" role="dialog" aria-modal="true" aria-labelledby="mdp-t" onKeyDown={(e) => e.key === 'Escape' && fermer()}>
      <form className="adm-modal__carte" onSubmit={valider}>
        <div className="adm-modal__tete"><h2 id="mdp-t">Changer le mot de passe du secrétariat</h2><button type="button" className="adm-icone" onClick={fermer} aria-label="Fermer"><X /></button></div>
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
