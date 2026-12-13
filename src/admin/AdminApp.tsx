import { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard, Inbox, Users, CalendarDays, Receipt, Mail, MessageSquare, History, Download, UserCog, Newspaper, ClipboardCheck,
  Menu, RefreshCw, LogOut, Bell, X, Stamp, GraduationCap, IdCard, Handshake, LayoutGrid,
} from 'lucide-react';
import { Seo } from '@/lib/head';
import { sessionCourante, sessionDepuisLien, sessionDepuisJeton, utiliserEspace, connexion, deconnexion, motDePasse, lienMotDePasse, NonConnecte, type Session } from './session';
import { charger, enRetard, type Demande, type Message, type Evenement, type Participant, type Proforma } from './donnees';
import { TableauDeBord } from './vues/TableauDeBord';
import { Demandes } from './vues/Demandes';
import { Messages, Journal, EnvoyerEmail, Exports } from './vues/Autres';
import { Participants } from './vues/Participants';
import { Proformas } from './vues/Proformas';
import { Equipe } from './vues/Equipe';
import { Formations } from './vues/Formations';
import { Newsletter } from './vues/Newsletter';
import { Sondages } from './vues/Sondages';
import { Formateurs } from './vues/Formateurs';
import { Cartes } from './vues/Cartes';
import { EspaceCommercial, VUES_COMMERCIAL, type VueCommerciale } from '@/commercial/EspaceCommercial';
import { EspaceCourrier, VUES_COURRIER, type VueCourrier } from '@/secretariat/EspaceCourrier';
import './admin.css';

export type Vue = 'formateurs' | 'courriers' | 'tableau' | 'demandes' | 'messages' | 'email' | 'journal' | 'exports' | 'participants' | 'formations' | 'proforma' | 'equipe' | 'newsletter' | 'sondages' | 'cartes' | 'commercial';

export const MENU_ADMIN: { titre: string; items: { k: Vue; label: string; icon: typeof Inbox; bientot?: boolean }[] }[] = [
  { titre: 'Menu principal', items: [
    { k: 'tableau', label: 'Tableau de bord', icon: LayoutDashboard },
    { k: 'demandes', label: 'Demandes', icon: Inbox },
    { k: 'messages', label: 'Messages', icon: MessageSquare },
  ] },
  { titre: 'Communication', items: [
    { k: 'email', label: 'Envoyer un e-mail', icon: Mail },
    { k: 'newsletter', label: 'Newsletter', icon: Newspaper },
    { k: 'sondages', label: 'Sondages', icon: ClipboardCheck },
  ] },
  { titre: 'Secrétariat', items: [
    { k: 'courriers', label: 'Courrier', icon: Stamp },
    { k: 'commercial', label: 'Suivi commercial', icon: Handshake },
  ] },
  { titre: 'Gestion', items: [
    { k: 'participants', label: 'Participants', icon: Users },
    { k: 'formateurs', label: 'Formateurs', icon: GraduationCap },
    { k: 'cartes', label: 'Cartes de visite', icon: IdCard },
    { k: 'formations', label: 'Formations & sessions', icon: CalendarDays },
    { k: 'proforma', label: 'Proformas', icon: Receipt },
  ] },
  { titre: 'Suivi', items: [
    { k: 'journal', label: 'Journal d’activité', icon: History },
    { k: 'exports', label: 'Exports', icon: Download },
    { k: 'equipe', label: 'Équipe', icon: UserCog },
  ] },
];
export const TITRES_ADMIN: Record<Vue, [string, string]> = {
  commercial: ['Suivi commercial', 'Ports et partenaires (même espace que le service commercial dans /secretariat)'],
  cartes: ['Cartes de visite', 'Cartes digitales de l’équipe : crfperfection.pro/nom'],
  formateurs: ['Formateurs', 'Réseau d’experts : candidatures, validation et publication'],
  courriers: ['Courrier', 'Arrivée, départ, classement et suivi (même espace que /secretariat)'],
  tableau: ['Tableau de bord', 'Vue d’ensemble des demandes'], demandes: ['Demandes', 'Inscriptions, devis et pré-inscriptions'],
  messages: ['Messages', 'Formulaire de contact du site'], email: ['Envoyer un e-mail', 'Un ou plusieurs destinataires'],
  journal: ['Journal d’activité', 'Qui a fait quoi, et quand'], exports: ['Exports', 'Fichiers CSV pour Excel'],
  participants: ['Participants', 'Toutes les personnes inscrites, par demande'], formations: ['Formations & sessions', 'Les trois axes, le site, les sessions réalisées et le chiffre d’affaires'], proforma: ['Proformas', 'Factures proforma envoyées aux clients'], equipe: ['Équipe', 'Qui a accès au panneau, et avec quel rôle'], newsletter: ['Newsletter', 'Abonnés et lettres d’information'], sondages: ['Sondages', 'Évaluations et questionnaires en ligne'],
};

export interface Donnees { demandes: Demande[]; messages: Message[]; journal: Evenement[]; participants: Participant[]; proformas: Proforma[]; parametres: Record<string, string> }

export function AdminApp() {
  useState(() => utiliserEspace('admin'));
  const [session, setSession] = useState<Session | null>(null);
  const [pret, setPret] = useState(false);
  const [lienMdp, setLienMdp] = useState(false);
  const [vue, setVue] = useState<Vue>('tableau');
  const [ouverte, setOuverte] = useState<number | null>(null);
  const [depuis, setDepuis] = useState<number | null>(null); // demande servant de base à une nouvelle proforma
  const [role, setRole] = useState<{ role: string; nom: string | null } | null>(null);
  const [menu, setMenu] = useState(false);
  const [erreurLien, setErreurLien] = useState('');

  // Session : lien e-mail (#access_token…) ou session mémorisée
  useEffect(() => {
    const h = window.location.hash;
    if (h.includes('token_hash=')) {
      history.replaceState(null, '', window.location.pathname);
      sessionDepuisJeton(h).then((s) => { setSession(s); setLienMdp(true); }).catch((e) => { setErreurLien((e as Error).message); setSession(null); }).finally(() => setPret(true));
      return;
    }
    if (h.includes('access_token=')) {
      const s = sessionDepuisLien(h);
      history.replaceState(null, '', window.location.pathname);
      setSession(s); setLienMdp(/type=(recovery|invite|signup|magiclink)/.test(h));
    } else setSession(sessionCourante());
    const v = new URLSearchParams(window.location.search).get('vue') as Vue | null;
    if (v && v in TITRES_ADMIN) setVue(v);
    // Un seul logiciel : l'administration s'ouvre dans le portail (/espace), sauf pour choisir un mot de passe depuis un lien
    if (!/type=(recovery|invite|signup|magiclink)/.test(h)) { window.location.replace(`/espace/?vue=adm-${v && v in TITRES_ADMIN ? v : 'tableau'}`); return; }
    setPret(true);
  }, []);

  const aller = (v: Vue, id: number | null = null, depuisDemande: number | null = null) => {
    setVue(v); setOuverte(id); setDepuis(depuisDemande); setMenu(false);
    history.replaceState(null, '', `/admin/?vue=${v}`);
    window.scrollTo({ top: 0 });
  };

  const { data, maj, chargement, erreur, actualiser } = useDonneesAdmin(!!session && !lienMdp, () => setSession(null));
  useEffect(() => { if (session?.email && !lienMdp) charger.moi(session.email).then((r) => setRole(r[0] ?? null)).catch(() => setRole(null)); }, [session, lienMdp]);

  if (!pret) return <Seo path="/admin" title="Administration" description="Espace réservé." noindex />;
  if (!session || lienMdp) return <Connexion lien={lienMdp} erreurLien={erreurLien} onOk={(s) => { setSession(s); setLienMdp(false); setErreurLien(''); window.location.replace('/espace/'); }} />;

  const aTraiter = data.demandes.filter((d) => d.statut === 'nouvelle' && !d.archivee).length;
  const retard = data.demandes.filter(enRetard).length;
  const [titre, sousTitre] = TITRES_ADMIN[vue];

  return (
    <div className="adm">
      <Seo path="/admin" title="Administration" description="Espace réservé." noindex />
      <aside className={`adm-side${menu ? ' is-open' : ''}`} aria-label="Menu de l’administration">
        <div className="adm-brand">
          <img src="/logos/crf-perfection-blanc.png" alt="CRF Perfection" width="574" height="87" />
          <span>Administration</span>
        </div>
        <div className="adm-user">
          <span className="adm-avatar" aria-hidden="true">{(session.email[0] ?? 'A').toUpperCase()}</span>
          <span className="adm-user__txt"><strong title={session.email}>{role?.nom || session.email}</strong><small>{role?.role === 'equipe' ? 'Équipe' : 'Administrateur'}</small></span>
        </div>
        <nav className="adm-nav">
          {MENU_ADMIN.map((g) => (
            <div key={g.titre}>
              <p className="adm-nav__titre">{g.titre}</p>
              {g.items.map(({ k, label, icon: Icon, bientot }) => (
                <button key={k} type="button" className={`adm-nav__item${vue === k ? ' is-active' : ''}`} onClick={() => aller(k)} aria-current={vue === k ? 'page' : undefined}>
                  <Icon aria-hidden="true" /><span>{label}</span>
                  {k === 'demandes' && aTraiter > 0 && <em className="adm-pastille">{aTraiter}</em>}
                  {bientot && <em className="adm-bientot">Bientôt</em>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="adm-side__pied">
          <p>Dernière actualisation<br /><strong>{maj ? maj.toLocaleTimeString('fr-FR') : '—'}</strong></p>
          <a className="adm-btn adm-btn--sombre" href="/espace/"><LayoutGrid aria-hidden="true" /> Portail</a>
          <button type="button" className="adm-btn adm-btn--sombre" onClick={() => { deconnexion(); setSession(null); }}><LogOut aria-hidden="true" /> Se déconnecter</button>
        </div>
      </aside>
      {menu && <button type="button" className="adm-voile" aria-label="Fermer le menu" onClick={() => setMenu(false)} />}

      <div className="adm-main">
        <header className="adm-top">
          <button type="button" className="adm-burger" onClick={() => setMenu(!menu)} aria-label="Menu">{menu ? <X /> : <Menu />}</button>
          <div className="adm-top__titre"><h1>{titre}</h1>{sousTitre && <p>{sousTitre}</p>}</div>
          <button type="button" className="adm-cloche" onClick={() => aller('demandes')} title={`${aTraiter} demande(s) à traiter`}>
            <Bell aria-hidden="true" />{retard > 0 && <span className="adm-cloche__pt" />}<span className="sr-only">{aTraiter} demandes à traiter</span>
          </button>
          <a href="/" className="adm-btn adm-btn--clair adm-cache-mobile" target="_blank" rel="noopener">Voir le site</a>
          <button type="button" className="adm-btn adm-btn--primaire" onClick={actualiser} disabled={chargement}>
            <RefreshCw aria-hidden="true" className={chargement ? 'adm-tourne' : ''} /> <span className="adm-cache-mobile">Actualiser</span>
          </button>
        </header>

        <main className="adm-contenu" id="contenu">
          {erreur && <p className="adm-erreur" role="alert">{erreur}</p>}
          <ContenuAdmin vue={vue} data={data} maj={maj} actualiser={actualiser} aller={aller} ouverte={ouverte} setOuverte={setOuverte} depuis={depuis} chef={role?.role !== 'equipe'} />
        </main>
      </div>
    </div>
  );
}

/* — Écran de connexion / choix du mot de passe — */
function Connexion({ lien, onOk, erreurLien = '' }: { lien: boolean; onOk: (s: Session) => void; erreurLien?: string }) {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [err, setErr] = useState(erreurLien);
  const [info, setInfo] = useState('');
  const [envoi, setEnvoi] = useState(false);

  const seConnecter = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setEnvoi(true);
    try { onOk(await connexion(email.trim(), pw)); } catch (x) { setErr((x as Error).message); } finally { setEnvoi(false); }
  };
  const definir = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (pw.length < 10) return setErr('Choisissez un mot de passe d’au moins 10 caractères.');
    if (pw !== pw2) return setErr('Les deux mots de passe ne sont pas identiques.');
    setEnvoi(true);
    try { await motDePasse(pw); onOk(sessionCourante()!); } catch (x) { setErr((x as Error).message); } finally { setEnvoi(false); }
  };
  const oublie = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Saisissez d’abord votre e-mail.');
    setErr(''); await lienMotDePasse(email.trim());
    setInfo('Si cette adresse fait partie de l’équipe, un e-mail vient de partir (pensez aux indésirables). Cliquez sur le lien qu’il contient pour choisir votre mot de passe.');
  };

  return (
    <div className="adm-login">
      <Seo path="/admin" title="Administration" description="Espace réservé." noindex />
      <form className="adm-login__carte" onSubmit={lien ? definir : seConnecter} noValidate>
        <div className="adm-login__haut">
          <img src="/logos/crf-perfection-blanc.png" alt="CRF Perfection" width="574" height="87" />
          <span>Administration</span>
        </div>
        <div className="adm-login__corps">
          <h1>{lien ? 'Choisissez votre mot de passe' : 'Connexion'}</h1>
          {lien ? (
            <>
              <label className="adm-champ"><span>Nouveau mot de passe (10 caractères minimum)</span><input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
              <label className="adm-champ"><span>Confirmez le mot de passe</span><input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></label>
            </>
          ) : (
            <>
              <label className="adm-champ"><span>E-mail</span><input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
              <label className="adm-champ"><span>Mot de passe</span><input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
            </>
          )}
          {err && <p className="adm-erreur" role="alert">{err}</p>}
          {info && <p className="adm-info" role="status">{info}</p>}
          <button type="submit" className="adm-btn adm-btn--primaire adm-btn--large" disabled={envoi}>{lien ? 'Enregistrer et entrer' : envoi ? 'Connexion…' : 'Se connecter'}</button>
          {!lien && <button type="button" className="adm-lien" onClick={oublie}>Mot de passe oublié ou jamais défini ?</button>}
        </div>
      </form>
    </div>
  );
}

/** Données du panneau (demandes, messages, journal…), rechargées toutes les 2 minutes. Partagé avec le portail. */
export function useDonneesAdmin(actif: boolean, onDeconnecte: () => void) {
  const [data, setData] = useState<Donnees>({ demandes: [], messages: [], journal: [], participants: [], proformas: [], parametres: {} });
  const [maj, setMaj] = useState<Date | null>(null);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState('');
  const actualiser = useCallback(async () => {
    setChargement(true); setErreur('');
    try {
      const [demandes, messages, journal, participants, proformas, parametres] = await Promise.all([
        charger.demandes(), charger.messages(), charger.journal(300), charger.participants(), charger.proformas(), charger.parametres(),
      ]);
      setData({ demandes, messages, journal, participants, proformas, parametres }); setMaj(new Date());
    } catch (e) {
      if (e instanceof NonConnecte) { deconnexion(); onDeconnecte(); }
      setErreur((e as Error).message);
    } finally { setChargement(false); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (actif) actualiser(); }, [actif, actualiser]);
  useEffect(() => { if (!actif) return; const t = window.setInterval(actualiser, 120_000); return () => window.clearInterval(t); }, [actif, actualiser]);
  return { data, maj, chargement, erreur, actualiser };
}

export type AllerAdmin = (v: Vue, id?: number | null, depuisDemande?: number | null) => void;
/** Contenu d'une vue de l'administration (utilisé par /admin et par le portail). */
export function ContenuAdmin({ vue, data, maj, actualiser, aller, ouverte, setOuverte, depuis, chef }: {
  vue: Vue; data: Donnees; maj: Date | null; actualiser: () => Promise<void>; aller: AllerAdmin;
  ouverte: number | null; setOuverte: (id: number | null) => void; depuis: number | null; chef: boolean;
}) {
  return <>
    {vue === 'tableau' && <TableauDeBord data={data} aller={aller} charge={!!maj} />}
    {vue === 'demandes' && <Demandes data={data} ouverte={ouverte} setOuverte={setOuverte} actualiser={actualiser} aller={aller} />}
    {vue === 'participants' && <Participants data={data} actualiser={actualiser} aller={aller} />}
    {vue === 'proforma' && <Proformas data={data} ouverte={ouverte} depuis={depuis} actualiser={actualiser} aller={aller} />}
    {vue === 'equipe' && <Equipe chef={chef} />}
    {vue === 'messages' && <Messages data={data} actualiser={actualiser} />}
    {vue === 'email' && <EnvoyerEmail data={data} actualiser={actualiser} />}
    {vue === 'journal' && <Journal data={data} aller={aller} />}
    {vue === 'exports' && <Exports data={data} />}
    {vue === 'formations' && <Formations />}
    {vue === 'newsletter' && <Newsletter campagneInitiale={ouverte} />}
    {vue === 'sondages' && <Sondages data={data} aller={aller} />}
    {vue === 'courriers' && <CourrierOnglets />}
    {vue === 'formateurs' && <Formateurs />}
    {vue === 'cartes' && <Cartes />}
    {vue === 'commercial' && <CommercialOnglets />}
  </>;
}

/* — Onglet « Courrier » : même espace que /secretariat — */
function CommercialOnglets() {
  const [v, setV] = useState<VueCommerciale>('tableau');
  return (
    <div className="adm-pile">
      <div className="adm-onglets" role="tablist" aria-label="Suivi commercial">
        {VUES_COMMERCIAL.map((x) => <button key={x.k} type="button" role="tab" aria-selected={v === x.k} aria-pressed={v === x.k} onClick={() => setV(x.k)}>{x.label}</button>)}
      </div>
      <EspaceCommercial vue={v} aller={setV} />
    </div>
  );
}

function CourrierOnglets() {
  const [v, setV] = useState<VueCourrier>('tableau');
  return (
    <div className="adm-pile">
      <div className="adm-onglets adm-onglets--courrier" role="tablist" aria-label="Courrier">
        {VUES_COURRIER.map((x) => <button key={x.k} type="button" role="tab" aria-selected={v === x.k} aria-pressed={v === x.k} onClick={() => setV(x.k)}>{x.label}</button>)}
      </div>
      <EspaceCourrier vue={v} aller={setV} />
    </div>
  );
}
