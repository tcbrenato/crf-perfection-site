import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Settings, Stamp, Handshake, IdCard, CalendarCheck, Users, Wallet, Globe, ShieldCheck, LogOut, KeyRound, ArrowRight, UserPlus, Send, Trash2, X, ArrowLeft,
  Landmark, Calculator, Briefcase, MonitorCog, UserRound, Building2, LayoutDashboard, House, Menu, ExternalLink, Inbox, FolderOpen, BarChart3, RefreshCw, ChevronDown, Sparkles, CalendarDays, PanelLeftClose, PanelLeftOpen, Pin, BookUser,
  GraduationCap, Globe2,
} from 'lucide-react';
import { Seo } from '@/lib/head';
import { TableauDirection } from './TableauDirection';
import { DoubleVerification } from './DoubleVerification';
import { Cloche, MaJournee, useJournee, notifications, BoutonInstaller, enregistrerApplication } from './MaJournee';
import { Formations } from '@/admin/vues/Formations';
import { Audience } from './Audience';
import { ContenuAdmin, MENU_ADMIN, TITRES_ADMIN, useDonneesAdmin, type Vue as VueAdmin } from '@/admin/AdminApp';
import { EspaceCourrier, type VueCourrier } from '@/secretariat/EspaceCourrier';
import { EspaceCommercial, type VueCommerciale } from '@/commercial/EspaceCommercial';
import { Carnet, MENU_CARNET, TITRES_CARNET, type VueCarnet } from '@/carnet/Carnet';
import { EspaceRH, MesConges, MENU_RH, TITRES_RH, type VueRH } from '@/rh/EspaceRH';
import { enRetard as demandeEnRetard } from '@/admin/donnees';
import { utiliserEspace, sessionCourante, sessionDepuisJeton, connexion, deconnexion, motDePasse, rpc, NonConnecte, etatMfa, type EtatMfa, type Session } from '@/admin/session';
import '@/admin/admin.css';
import './portail.css';

const URL_ = import.meta.env.VITE_SUPABASE_URL as string;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

interface Droits { email: string; nom: string | null; admin: boolean; chef: boolean; secretariat: boolean; commercial: boolean; direction?: string | null; partage?: boolean; tableau?: boolean; agenda?: boolean; gestion?: boolean; rh?: boolean; fiche_rh?: boolean }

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
/* « Personnel » : service par défaut des personnes sans direction particulière (comptes personnels seulement,
   pas de compte commun). Agenda et outils de travail ; la DG ou la DN ajoute ensuite d'autres espaces. */
const TOUTES_DIRECTIONS = [...DIRECTIONS, { cle: 'personnel', nom: 'Personnel', icon: UserRound }] as const;
const nomDirection = (cle?: string | null) => TOUTES_DIRECTIONS.find((d) => d.cle === cle)?.nom ?? '';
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

interface Tuile { cle: string; titre: string; texte: string; href?: string; vue?: string; icon: typeof Settings; externe?: boolean; bientot?: boolean; note?: string; visible: (d: Droits) => boolean }
const TUILES: Tuile[] = [
  { cle: 'tableau', titre: 'Tableau de bord', texte: 'Vue d’ensemble : demandes, courrier, partenaires, tâches', vue: 'tableau', icon: LayoutDashboard, visible: (d) => !!d.tableau },
  { cle: 'admin', titre: 'Administration', texte: 'Demandes, inscriptions, formations, proformas, newsletter, équipe', vue: 'adm-tableau', icon: Settings, visible: (d) => d.admin },
  { cle: 'courrier', titre: 'Secrétariat', texte: 'Courrier arrivée et départ, classement, échéances', vue: 'cou-tableau', icon: Stamp, visible: (d) => d.secretariat },
  { cle: 'commercial', titre: 'Service commercial', texte: 'Ports et partenaires : relances, offres, historique des échanges', vue: 'com-tableau', icon: Handshake, visible: (d) => d.commercial },
  { cle: 'agenda', titre: 'Agenda', texte: 'Tâches, échéances, réunions de l’équipe', vue: 'agenda', icon: CalendarCheck, visible: (d) => d.admin || !!d.agenda },
  { cle: 'formations', titre: 'Formations', texte: 'Les trois axes, les sessions réalisées et le chiffre d’affaires', vue: 'formations', icon: GraduationCap, visible: (d) => !d.admin && d.direction === 'dg' },
  { cle: 'audience', titre: 'Audience du site', texte: 'Visiteurs par pays, pages vues, provenance et appareils', vue: 'audience', icon: Globe2, visible: (d) => d.admin || d.direction === 'dg' },
  { cle: 'cartes', titre: 'Cartes de visite', texte: 'Cartes digitales de l’équipe : crfperfection.pro/nom', vue: 'adm-cartes', icon: IdCard, visible: (d) => d.admin },
  { cle: 'carnet', titre: 'Carnet d’adresses', texte: 'Contacts des ports, participants COPAF, partenaires et prospects', vue: 'crm-contacts', icon: BookUser, visible: (d) => d.commercial },
  { cle: 'rh', titre: 'Gestion du personnel', texte: 'Dossiers, contrats, congés, documents, planning des absences', vue: 'rh-tableau', icon: Users, visible: (d) => !!d.rh },
  { cle: 'conges', titre: 'Mes congés', texte: 'Mon solde, mes demandes de congé et d’absence', vue: 'mes-conges', icon: CalendarDays, visible: (d) => !d.partage },
  { cle: 'finances', titre: 'Finances', texte: 'Factures, encaissements, dépenses, trésorerie', icon: Wallet, bientot: true, visible: (d) => d.admin || ['comptabilite', 'dg'].includes(d.direction ?? '') },
  { cle: 'site', titre: 'Site web', texte: 'crfperfection.pro', href: '/', externe: true, icon: Globe, visible: () => true },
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
      double_verification: 'Double vérification requise : reconnectez-vous et saisissez le code de votre téléphone.', introuvable: 'Compte introuvable.',
    };
    throw new Error(m[d?.erreur] ?? 'L’action a échoué.');
  }
  return d as T;
}

const AGENDA = 'https://agenda.crfperfection.pro';
/** Adresse de l'agenda déjà connecté : lien à usage unique créé par le serveur pour le compte en cours.
 *  En cas d'échec, l'agenda s'affiche simplement sur son écran de connexion. */
async function lienAgenda() {
  try {
    const { token_hash } = await portail<{ token_hash: string }>({ action: 'ouvrir_agenda' }, sessionCourante()?.access_token);
    if (token_hash) return `${AGENDA}/#sso=${encodeURIComponent(token_hash)}`;
  } catch { /* repli : connexion habituelle */ }
  return AGENDA;
}

const MENU_COURRIER: { k: VueCourrier; label: string; icon: typeof Inbox }[] = [
  { k: 'tableau', label: 'Tableau de bord', icon: LayoutDashboard }, { k: 'arrivee', label: 'Courrier arrivée', icon: Inbox },
  { k: 'depart', label: 'Courrier départ', icon: Send }, { k: 'classement', label: 'Classement', icon: FolderOpen }, { k: 'parametres', label: 'Paramètres', icon: Settings },
];
const MENU_COMMERCIAL: { k: VueCommerciale; label: string; icon: typeof Inbox }[] = [
  { k: 'tableau', label: 'Tableau de bord', icon: BarChart3 }, { k: 'suivi', label: 'Suivi des contacts', icon: Handshake },
];
const TITRES_COURRIER: Record<VueCourrier, [string, string]> = {
  tableau: ['Secrétariat', 'Courrier à traiter, échéances et derniers mouvements'], arrivee: ['Courrier arrivée', 'Enregistrement, affectation, échéances et scans'],
  depart: ['Courrier départ', 'Lettres sur papier à en-tête, PDF et Word'], classement: ['Classement', 'Tous les courriers rangés par dossier'], parametres: ['Paramètres du courrier', 'Valeurs par défaut des courriers'],
};
const TITRES_COMMERCIAL: Record<VueCommerciale, [string, string]> = {
  tableau: ['Service commercial', 'Ports et partenaires : relances, offres et statuts'], suivi: ['Suivi des contacts', 'Ports et partenaires : fiche, relances et historique des échanges'],
};
// Groupes de l'administration repris dans le menu du portail (le courrier et le commercial ont leurs propres sections)
const GROUPES_ADMIN = MENU_ADMIN.filter((g) => g.titre !== 'Secrétariat').map((g) => ({ ...g, titre: g.titre === 'Menu principal' ? 'Site web · inscriptions' : g.titre }));
/** Carte du menu qui contient une vue (pour l'ouvrir d'office). */
const groupeDe = (v: string) => v.startsWith('cou-') ? 'cou' : v.startsWith('com-') || v.startsWith('crm-') ? 'com' : v.startsWith('rh-') ? 'rh' : v === 'acces' ? 'gestion'
  : v.startsWith('adm-') ? `adm:${GROUPES_ADMIN.find((g) => g.items.some((m) => `adm-${m.k}` === v))?.titre ?? ''}` : '';

/** Service du menu présenté en carte : un clic l'ouvre ou la ferme (animation), on voit ses outils dedans. */
function Groupe({ id, titre, icon: Icon, ouvert, basculer, pastille, children }: { id: string; titre: string; icon: typeof Inbox; ouvert: boolean; basculer: (id: string) => void; pastille?: number; children: ReactNode }) {
  return (
    <div className={`ptl-groupe${ouvert ? ' is-ouvert' : ''}`}>
      <button type="button" className="ptl-groupe__tete" aria-expanded={ouvert} onClick={() => basculer(id)}>
        <span className="ptl-groupe__icone"><Icon aria-hidden="true" /></span>
        <span className="ptl-groupe__titre">{titre}</span>
        {!ouvert && !!pastille && <em className="adm-pastille">{pastille}</em>}
        <ChevronDown className="ptl-groupe__chevron" aria-hidden="true" />
      </button>
      <div className="ptl-groupe__corps" {...({ inert: ouvert ? undefined : '' } as object)}><div>{children}</div></div>
    </div>
  );
}

export function PortailApp() {
  useState(() => utiliserEspace('portail'));
  const [pret, setPret] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [choisirMdp, setChoisirMdp] = useState(false);
  const [erreurLien, setErreurLien] = useState('');
  const [droits, setDroits] = useState<Droits | null>(null);
  const [vue, setVue] = useState('accueil');
  const [ouverte, setOuverte] = useState<number | null>(null);
  const [depuis, setDepuis] = useState<number | null>(null);
  const [mdp, setMdp] = useState(false);
  const [mfa, setMfa] = useState<EtatMfa | null>(null);
  const [ajoutMfa, setAjoutMfa] = useState(false);
  const [menu, setMenu] = useState(false);
  // Menu latéral (ordinateur) : fermé en bande d'icônes, il s'ouvre au survol ; préférence gardée sur l'appareil
  const [replie, setReplie] = useState(() => { try { return localStorage.getItem('crf-menu-replie') === '1'; } catch { return false; } });
  const [survol, setSurvol] = useState(false);
  const minuteur = useRef<number>();
  const plier = (v: boolean) => { setReplie(v); setSurvol(false); try { localStorage.setItem('crf-menu-replie', v ? '1' : '0'); } catch { /* navigation privée */ } };
  // Écran moyen (petit portable, zoom Windows) : toujours en bande d'icônes, ouverte au survol
  const [moyen, setMoyen] = useState(false);
  useEffect(() => {
    const m = window.matchMedia('(min-width: 761px) and (max-width: 960px)');
    const f = () => setMoyen(m.matches); f(); m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  const rail = replie || moyen;
  const entrer = () => { window.clearTimeout(minuteur.current); if (rail) minuteur.current = window.setTimeout(() => setSurvol(true), 120); };
  const sortir = () => { window.clearTimeout(minuteur.current); if (rail) minuteur.current = window.setTimeout(() => setSurvol(false), 280); };
  const [courrier, setCourrier] = useState({ aTraiter: 0, retard: 0 });
  const [agendaUrl, setAgendaUrl] = useState('');
  const [ouverts, setOuverts] = useState<Record<string, boolean>>({});
  const [rhAttente, setRhAttente] = useState(0);
  const contenu = useRef<HTMLElement>(null);
  // Changement de vue : la carte du service s'ouvre et le contenu apparaît en glissant
  useEffect(() => {
    const g = groupeDe(vue);
    if (g) setOuverts((o) => (o[g] ? o : { ...o, [g]: true }));
    contenu.current?.animate?.([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.7,.2,1)' });
  }, [vue]);

  useEffect(() => {
    const h = window.location.hash;
    if (h.includes('token_hash=')) {
      history.replaceState(null, '', '/espace/');
      sessionDepuisJeton(h).then((s) => { setSession(s); setChoisirMdp(true); }).catch((e) => setErreurLien((e as Error).message)).finally(() => setPret(true));
      return;
    }
    setSession(sessionCourante());
    const v = new URLSearchParams(window.location.search).get('vue');
    if (v) setVue(v);
    setPret(true);
  }, []);

  // Double vérification : on sait d'abord si le compte a un téléphone et si la session a passé le code
  const verifierMfa = useCallback(() => etatMfa().then(setMfa).catch((e) => { if (e instanceof NonConnecte) { deconnexion(); setSession(null); } else setMfa({ niveau: 'aal1', facteur: null }); }), []);
  useEffect(() => { setMfa(null); if (session && !choisirMdp) verifierMfa(); }, [session, choisirMdp, verifierMfa]);
  const codeAttendu = !!mfa?.facteur && mfa.niveau !== 'aal2';

  useEffect(() => {
    if (!session || choisirMdp || !mfa || codeAttendu) return;
    rpc<Droits>('mes_espaces', {}).then((d) => setDroits({ ...d, agenda: marqueAgenda() })).catch((e) => { if (e instanceof NonConnecte) { deconnexion(); setSession(null); } else setDroits(null); });
  }, [session, choisirMdp, mfa, codeAttendu]);

  const admin = useDonneesAdmin(!!droits?.admin, () => setSession(null));
  const journee = useJournee(!!session && !!droits && !choisirMdp);
  useEffect(() => { enregistrerApplication(); }, []);
  useEffect(() => { journee.recharger(); }, [vue]); // eslint-disable-line react-hooks/exhaustive-deps

  const quitter = () => { deconnexion(); setSession(null); setDroits(null); setAgendaUrl(''); };
  const aller = useCallback((v: string, id: number | null = null, depuisDemande: number | null = null) => {
    setVue(v); setOuverte(id); setDepuis(depuisDemande); setMenu(false);
    history.replaceState(null, '', v === 'accueil' ? '/espace/' : `/espace/?vue=${v}`);
    window.scrollTo({ top: 0 });
  }, []);
  // L'agenda est chargé une fois (connexion unique), puis gardé ouvert en arrière-plan
  useEffect(() => { if (vue === 'agenda' && !agendaUrl) lienAgenda().then(setAgendaUrl); }, [vue, agendaUrl]);

  if (!pret) return <Seo path="/espace" title="Portail" description="Espace réservé." noindex />;
  if (!session) return <Connexion onOk={setSession} erreurLien={erreurLien} />;
  if (choisirMdp) return <ChoisirMdp ok={() => setChoisirMdp(false)} />;
  if (codeAttendu) return <DoubleVerification mode="code" facteur={mfa!.facteur} onOk={verifierMfa} quitter={quitter} />;
  // Comptes à droits étendus (administrateurs, Direction Générale) : double vérification obligatoire
  if (droits && mfa && !mfa.facteur && (droits.admin || droits.direction === 'dg')) return <DoubleVerification mode="inscrire" obligatoire onOk={verifierMfa} quitter={quitter} />;

  const d = droits;
  const permis = (v: string) => {
    if (!d) return v === 'accueil';
    if (v === 'accueil') return true;
    if (v === 'tableau') return !!d.tableau;
    if (v === 'acces') return !!(d.gestion ?? d.chef);
    if (v === 'agenda') return d.admin || !!d.agenda;
    if (v.startsWith('cou-')) return d.secretariat && v.slice(4) in TITRES_COURRIER;
    if (v.startsWith('com-')) return d.commercial && v.slice(4) in TITRES_COMMERCIAL;
    if (v.startsWith('crm-')) return d.commercial && v.slice(4) in TITRES_CARNET;
    if (v.startsWith('rh-')) return !!d.rh && v.slice(3) in TITRES_RH;
    if (v === 'mes-conges') return !d.partage;
    if (v === 'formations') return d.admin || d.direction === 'dg';
    if (v === 'audience') return d.admin || d.direction === 'dg';
    if (v.startsWith('adm-')) return d.admin && v.slice(4) in TITRES_ADMIN;
    return false;
  };
  const vueActive = permis(vue) ? vue : 'accueil';
  const tuiles = d ? TUILES.filter((t) => t.visible(d)) : [];
  const prenom = d?.partage ? '' : (d?.nom || '').replace(/^(dr|pr|m|mme)\.?\s+/i, '').split(/\s+/)[0];
  const direction = nomDirection(d?.direction);
  const demandesATraiter = admin.data.demandes.filter((x) => x.statut === 'nouvelle' && !x.archivee).length;
  const demandesRetard = admin.data.demandes.filter(demandeEnRetard).length;

  const [titre, sous] = vueActive === 'accueil' ? [d?.partage ? direction || 'Portail' : 'Ma journée', d ? 'Ce qui vous attend aujourd’hui, et vos espaces de travail' : 'Chargement de vos accès…']
    : vueActive === 'tableau' ? ['Tableau de bord', 'Vue d’ensemble : demandes, courrier, partenaires, tâches']
    : vueActive === 'acces' ? ['Gestion des accès', d?.chef ? 'Directions, comptes personnels et espaces autorisés' : 'Comptes personnels et espaces autorisés']
    : vueActive === 'agenda' ? ['Agenda', 'Tâches, échéances et réunions de l’équipe']
    : vueActive.startsWith('cou-') ? TITRES_COURRIER[vueActive.slice(4) as VueCourrier]
    : vueActive.startsWith('com-') ? TITRES_COMMERCIAL[vueActive.slice(4) as VueCommerciale]
    : vueActive.startsWith('crm-') ? TITRES_CARNET[vueActive.slice(4) as VueCarnet]
    : vueActive.startsWith('rh-') ? TITRES_RH[vueActive.slice(3) as VueRH]
    : vueActive === 'mes-conges' ? ['Mes congés', 'Mon solde, mes demandes de congé et d’absence']
    : vueActive === 'formations' ? ['Formations', 'Les trois axes, les sessions réalisées et le chiffre d’affaires']
    : vueActive === 'audience' ? ['Audience du site', 'Qui visite crfperfection.pro : pays, pages, provenance, appareils']
    : vueActive === 'adm-tableau' ? ['Site web · tableau de bord', 'Demandes et inscriptions reçues par le site'] : TITRES_ADMIN[vueActive.slice(4) as VueAdmin];

  const estOuvert = (id: string) => ouverts[id] ?? groupeDe(vueActive) === id;
  const basculer = (id: string) => setOuverts((o) => ({ ...o, [id]: !(o[id] ?? groupeDe(vueActive) === id) }));
  const Item = ({ v, label, icon: Icon, pastille }: { v: string; label: string; icon: typeof Inbox; pastille?: number }) => (
    <button type="button" className={`adm-nav__item${vueActive === v ? ' is-active' : ''}`} onClick={() => aller(v)} aria-current={vueActive === v ? 'page' : undefined}>
      <Icon aria-hidden="true" /><span>{label}</span>{!!pastille && <em className="adm-pastille">{pastille}</em>}
    </button>
  );
  const bientot = tuiles.filter((t) => t.bientot);

  return (
    <div className={`adm ptl-app${rail ? ' is-replie' : ''}${rail && survol ? ' is-survol' : ''}`}>
      <Seo path="/espace" title="Portail" description="Espace réservé." noindex />
      <aside className={`adm-side${menu ? ' is-open' : ''}`} aria-label="Menu du logiciel" onMouseEnter={entrer} onMouseLeave={sortir} onFocus={() => rail && setSurvol(true)}>
        <div className="adm-brand ptl-brand">
          <img src="/logos/crf-perfection-blanc.png" alt="CRF Perfection" width="574" height="87" /><span>{direction || 'Portail'}</span>
          <img className="ptl-brand__mini" src="/logos/apple-touch-icon.png" alt="" width="180" height="180" />
          {moyen ? null : replie
            ? <button type="button" className="ptl-epingle" onClick={() => plier(false)} aria-label="Garder le menu ouvert" title="Garder le menu ouvert">{survol ? <Pin aria-hidden="true" /> : <PanelLeftOpen aria-hidden="true" />}</button>
            : <button type="button" className="ptl-epingle" onClick={() => plier(true)} aria-label="Fermer le menu" title="Fermer le menu (il s’ouvre au survol)"><PanelLeftClose aria-hidden="true" /></button>}
        </div>
        <nav className="adm-nav">
          <p className="adm-nav__titre">Accueil</p>
          <Item v="accueil" label={d?.partage ? 'Accueil' : 'Ma journée'} icon={House} />
          {d?.tableau && <Item v="tableau" label="Tableau de bord" icon={LayoutDashboard} />}
          {(d?.admin || d?.agenda) && <Item v="agenda" label="Agenda" icon={CalendarCheck} />}
          {d && !d.partage && <Item v="mes-conges" label="Mes congés" icon={CalendarDays} />}
          {d && !d.admin && d.direction === 'dg' && <Item v="formations" label="Formations" icon={GraduationCap} />}
          {d && (d.admin || d.direction === 'dg') && <Item v="audience" label="Audience du site" icon={Globe2} />}

          {d?.secretariat && (
            <Groupe id="cou" titre="Secrétariat · courrier" icon={Stamp} ouvert={estOuvert('cou')} basculer={basculer} pastille={courrier.aTraiter}>
              {MENU_COURRIER.map((m) => <Item key={m.k} v={`cou-${m.k}`} label={m.label} icon={m.icon} pastille={m.k === 'arrivee' ? courrier.aTraiter : 0} />)}
            </Groupe>
          )}
          {d?.commercial && (
            <Groupe id="com" titre="Service commercial" icon={Handshake} ouvert={estOuvert('com')} basculer={basculer}>
              {MENU_COMMERCIAL.map((m) => <Item key={m.k} v={`com-${m.k}`} label={m.label} icon={m.icon} />)}
              {MENU_CARNET.map((m) => <Item key={m.k} v={`crm-${m.k}`} label={m.label} icon={m.icon} />)}
            </Groupe>
          )}
          {d?.rh && (
            <Groupe id="rh" titre="Gestion du personnel" icon={Users} ouvert={estOuvert('rh')} basculer={basculer} pastille={rhAttente}>
              {MENU_RH.map((m) => <Item key={m.k} v={`rh-${m.k}`} label={m.label} icon={m.icon} pastille={m.k === 'conges' ? rhAttente : 0} />)}
            </Groupe>
          )}
          {d?.admin && GROUPES_ADMIN.map((g) => (
            <Groupe key={g.titre} id={`adm:${g.titre}`} titre={g.titre} icon={g.items[0]?.icon ?? Settings} ouvert={estOuvert(`adm:${g.titre}`)} basculer={basculer}
              pastille={g.items.some((m) => m.k === 'demandes') ? demandesATraiter : 0}>
              {g.items.map((m) => <Item key={m.k} v={`adm-${m.k}`} label={m.k === 'tableau' ? 'Tableau du site' : m.label} icon={m.icon} pastille={m.k === 'demandes' ? demandesATraiter : 0} />)}
            </Groupe>
          ))}
          {bientot.length > 0 && (
            <Groupe id="bientot" titre="Bientôt" icon={Sparkles} ouvert={estOuvert('bientot')} basculer={basculer}>
              {bientot.map((t) => { const Icon = t.icon; return <span key={t.cle} className="adm-nav__item ptl-nav__bientot" aria-disabled="true"><Icon aria-hidden="true" /><span>{t.titre}</span></span>; })}
            </Groupe>
          )}
          {(d?.gestion ?? d?.chef) && (
            <Groupe id="gestion" titre={d?.chef ? 'Direction du Numérique' : 'Direction'} icon={ShieldCheck} ouvert={estOuvert('gestion')} basculer={basculer}>
              <Item v="acces" label="Gestion des accès" icon={ShieldCheck} />
            </Groupe>
          )}
        </nav>
        <div className="adm-side__pied">
          {!rail && <button type="button" className="adm-btn adm-btn--sombre ptl-reduire" onClick={() => plier(true)}><PanelLeftClose aria-hidden="true" /> Réduire le menu</button>}
          <BoutonInstaller />
          <a className="adm-btn adm-btn--sombre" href="/" target="_blank" rel="noopener"><Globe aria-hidden="true" /> Voir le site</a>
          {d && !d.partage && <button type="button" className="adm-btn adm-btn--sombre" onClick={() => setMdp(true)}><KeyRound aria-hidden="true" /> Mot de passe</button>}
          {d && mfa && !mfa.facteur && <button type="button" className="adm-btn adm-btn--sombre" onClick={() => setAjoutMfa(true)}><ShieldCheck aria-hidden="true" /> Double vérification</button>}
          <button type="button" className="adm-btn adm-btn--sombre" onClick={quitter}><LogOut aria-hidden="true" /> Se déconnecter</button>
        </div>
      </aside>
      {menu && <button type="button" className="adm-voile" aria-label="Fermer le menu" onClick={() => setMenu(false)} />}
      <div className="adm-main">
        <header className="adm-top">
          <button type="button" className="adm-burger" onClick={() => setMenu(!menu)} aria-label="Menu">{menu ? <X /> : <Menu />}</button>
          <div className="adm-top__titre"><h1>{titre}</h1>{sous && <p>{sous}</p>}</div>
          {d && <Cloche notifs={notifications(journee.j)} aller={(v, id) => aller(v, id ?? null)} />}
          {vueActive.startsWith('cou-') && courrier.retard > 0 && <button type="button" className="adm-badge adm-badge--alerte sec-alerte" onClick={() => aller('cou-tableau')}>{courrier.retard} échéance{courrier.retard > 1 ? 's' : ''} dépassée{courrier.retard > 1 ? 's' : ''}</button>}
          {vueActive.startsWith('adm-') && <>
            {demandesRetard > 0 && <button type="button" className="adm-badge adm-badge--alerte sec-alerte" onClick={() => aller('adm-demandes')}>{demandesRetard} demande{demandesRetard > 1 ? 's' : ''} en retard</button>}
            <button type="button" className="adm-btn adm-btn--primaire" onClick={admin.actualiser} disabled={admin.chargement}><RefreshCw aria-hidden="true" className={admin.chargement ? 'adm-tourne' : ''} /> <span className="adm-cache-mobile">Actualiser</span></button>
          </>}
          {vueActive === 'agenda' && <a className="adm-btn adm-btn--clair adm-cache-mobile" href={AGENDA} target="_blank" rel="noopener"><ExternalLink aria-hidden="true" /> Nouvel onglet</a>}
        </header>
        <main ref={contenu} className={`adm-contenu${vueActive === 'agenda' ? ' ptl-contenu--agenda' : ''}`} id="contenu">
          {vueActive === 'acces' && <GestionAcces chef={!!d?.chef} />}
          {vueActive === 'tableau' && <TableauDirection aller={aller} admin={!!d?.admin} />}
          {vueActive.startsWith('cou-') && <EspaceCourrier key="courrier" vue={vueActive.slice(4) as VueCourrier} aller={(v) => aller(`cou-${v}`)} onCompte={setCourrier} />}
          {vueActive.startsWith('rh-') && <EspaceRH key="rh" vue={vueActive.slice(3) as VueRH} aller={(v) => aller(`rh-${v}`)} onCompte={setRhAttente} />}
          {vueActive === 'mes-conges' && <MesConges />}
          {vueActive === 'formations' && <Formations />}
          {vueActive === 'audience' && <Audience />}
          {vueActive.startsWith('com-') && <EspaceCommercial key="commercial" vue={vueActive.slice(4) as VueCommerciale} aller={(v) => aller(`com-${v}`)} />}
          {vueActive.startsWith('crm-') && <Carnet key="carnet" vue={vueActive.slice(4) as VueCarnet} allerSuivi={() => aller('com-suivi')} />}
          {vueActive.startsWith('adm-') && <>
            {admin.erreur && <p className="adm-erreur" role="alert">{admin.erreur}</p>}
            <ContenuAdmin vue={vueActive.slice(4) as VueAdmin} data={admin.data} maj={admin.maj} actualiser={admin.actualiser}
              aller={(v, id = null, dep = null) => aller(`adm-${v}`, id, dep)} ouverte={ouverte} setOuverte={setOuverte} depuis={depuis} chef={!!d?.chef} />
          </>}
          {agendaUrl && (
            <iframe className="ptl-agenda" title="Agenda CRF Perfection" src={agendaUrl} hidden={vueActive !== 'agenda'} allow="clipboard-write; notifications" />
          )}
          {vueActive === 'agenda' && !agendaUrl && <p className="adm-vide">Ouverture de l’agenda…</p>}
          {vueActive === 'accueil' && (
            <div className="adm-pile">
              {d && <MaJournee j={journee.j} prenom={prenom} aller={(v, id) => aller(v, id ?? null)} />}
              {d && <h2 className="ptl-section">Vos espaces de travail</h2>}
              <div className="ptl-tuiles">
                {tuiles.map((t) => {
                  const Icon = t.icon;
                  const contenu = <>
                    <span className="ptl-tuile__icone"><Icon aria-hidden="true" /></span>
                    <strong>{t.titre}</strong><span>{t.texte}</span>
                    {t.bientot ? <em className="ptl-tuile__bientot">Bientôt</em> : t.note ? <small>{t.note}</small> : null}
                    {!t.bientot && <ArrowRight className="ptl-tuile__fleche" aria-hidden="true" />}
                  </>;
                  if (t.bientot) return <div key={t.cle} className="ptl-tuile is-bientot" aria-disabled="true">{contenu}</div>;
                  if (t.vue) return <button key={t.cle} type="button" className="ptl-tuile" onClick={() => aller(t.vue!)}>{contenu}</button>;
                  return <a key={t.cle} className="ptl-tuile" href={t.href} target="_blank" rel="noopener">{contenu}</a>;
                })}
              </div>
              {d && <p className="ptl-moi">{d.partage ? `Compte commun de la direction · ${direction}` : `Connecté(e) : ${d.email}${direction ? ` · ${direction}` : ''}`}</p>}
            </div>
          )}
        </main>
      </div>
      {mdp && <ChangerMdp fermer={() => setMdp(false)} />}
      {ajoutMfa && <DoubleVerification mode="inscrire" enCarte onOk={() => { setAjoutMfa(false); verifierMfa(); }} quitter={() => setAjoutMfa(false)} />}
    </div>
  );
}

/* — Gestion des accès (administrateurs) — */
const ESPACES = [{ k: 'secretariat', label: 'Secrétariat (courrier)' }, { k: 'commercial', label: 'Service commercial' }, { k: 'rh', label: 'Gestion du personnel (RH)' }] as const;
interface Personne { user_id: string; email: string; nom: string | null; admin: 'administrateur' | 'equipe' | null; espaces: string[]; direction: string | null; derniere_connexion: string | null; mfa?: boolean }
interface Direction { cle: string; nom: string; actif: boolean; modifie_le: string | null; modifie_par: string | null; derniere_connexion: string | null; mfa?: boolean }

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
              {d.mfa && <button type="button" className="adm-btn adm-btn--clair" disabled={occupe}
                onClick={async () => { if (!window.confirm(`Réinitialiser la double vérification du compte « ${d.nom} » ?\n\nÀ faire si le téléphone utilisé pour ce compte est perdu ou changé.`)) return; setOccupe(true); try { await portail({ action: 'mfa_reinitialiser', direction: d.cle }, jeton()); setMsg(`Double vérification de « ${d.nom} » réinitialisée.`); await charger(); } catch (x) { setMsg((x as Error).message); } finally { setOccupe(false); } }}>
                <ShieldCheck aria-hidden="true" /> Réinitialiser la double vérification</button>}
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

function GestionAcces({ chef }: { chef: boolean }) {
  const [liste, setListe] = useState<Personne[] | null>(null);
  const [moi, setMoi] = useState('');
  const [msg, setMsg] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [f, setF] = useState({ nom: '', email: '', direction: 'personnel', espaces: [] as string[] });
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
      setF({ nom: '', email: '', direction: 'personnel', espaces: [] });
      if (!r.email_envoye) throw new Error('Accès créé, mais l’e-mail d’invitation n’est pas parti. Utilisez « Renvoyer le lien ».');
    }, `Invitation envoyée à ${f.email.trim()}. La personne choisit son mot de passe depuis le lien reçu.`);
  };

  return (
    <div className="adm-pile ptl-acces">
      <div><p className="adm-sous">Deux façons d’entrer : le compte commun de sa direction, ou un compte personnel (e-mail et mot de passe de la personne). Un compte personnel voit les logiciels de sa direction, plus les espaces cochés. Les administrateurs ont accès à tout (ils se gèrent dans Administration → Équipe).</p>
        <p className="adm-sous"><strong>Service « Personnel »</strong> : pour une personne qui n’a pas encore de service particulier. Elle a l’Agenda et les outils de travail communs. Pour lui ouvrir plus de fonctionnalités, cochez des espaces ou changez sa direction dans le tableau ci-dessous.</p></div>

      {chef && <Directions jeton={jeton} />}

      <form className="adm-carte" onSubmit={inviter} noValidate>
        <h2><UserPlus aria-hidden="true" /> Inviter une personne</h2>
        <div className="adm-grille-champs">
          <label className="adm-champ"><span>Nom</span><input value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} placeholder="Prénom Nom" /></label>
          <label className="adm-champ"><span>E-mail *</span><input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
          <label className="adm-champ"><span>Direction</span><select value={f.direction} onChange={(e) => setF({ ...f, direction: e.target.value })}>
            <option value="">Aucune</option>{TOUTES_DIRECTIONS.map((d) => <option key={d.cle} value={d.cle}>{d.nom}</option>)}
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
                <option value="">Aucune</option>{TOUTES_DIRECTIONS.map((d) => <option key={d.cle} value={d.cle}>{d.nom}</option>)}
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
              <td>{chef && p.mfa && p.user_id !== moi && <button type="button" className="adm-btn adm-btn--clair ptl-mfa-reset" disabled={occupe}
                onClick={() => window.confirm(`Réinitialiser la double vérification de ${p.nom || p.email} ?\n\nÀ faire seulement si la personne a perdu ou changé de téléphone. Elle en ajoutera une nouvelle à sa prochaine connexion.`) && faire(() => portail({ action: 'mfa_reinitialiser', user_id: p.user_id }, jeton()), `Double vérification de ${p.nom || p.email} réinitialisée.`)}><ShieldCheck aria-hidden="true" /> Réinitialiser la double vérification</button>}
                {!p.admin && <div className="adm-cellule-actions">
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
