import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell, BellRing, CalendarCheck, Inbox, Handshake, Globe, CalendarX2, Cake, UserRoundX, CheckCircle2, ArrowRight, Sun, Sunset, Moon, Smartphone, X, Share,
} from 'lucide-react';
import { rpc } from '@/admin/session';
import { dateCourte } from '@/admin/donnees';

/* — Données du jour (fonction « ma_journee »), rechargées toutes les 2 minutes et au retour sur l'onglet — */
export interface Journee {
  aujourdhui: string;
  taches: { numero: number; intitule: string; echeance: string | null; statut: string; priorite: string }[];
  mes_conges?: { id: number; type: string; debut: string; fin: string; statut: string; decide_le: string | null }[];
  absents: string[]; anniversaires: string[];
  courrier?: { a_traiter: number; en_retard: number; liste: { id: number; reference: string | null; objet: string | null; expediteur: string | null; echeance: string | null; urgent: boolean; created_at: string }[] };
  relances?: { id: number; organisation: string | null; contact: string | null; date_relance: string; action: string | null }[];
  demandes?: { nouvelles: number; en_retard: number; liste: { id: number; numero: string; organisation: string | null; pays: string | null; created_at: string }[] };
  conges_a_valider?: { id: number; nom: string; type: string; debut: string; fin: string; jours: number; created_at: string }[];
}

/** Réponse inattendue du serveur : on garde une journée vide plutôt que de bloquer tout le portail. */
function normaliser(x: unknown): Journee | null {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const j = x as Partial<Journee>;
  return { ...j, aujourdhui: j.aujourdhui ?? '', taches: Array.isArray(j.taches) ? j.taches : [], absents: Array.isArray(j.absents) ? j.absents : [], anniversaires: Array.isArray(j.anniversaires) ? j.anniversaires : [] } as Journee;
}

export function useJournee(actif: boolean) {
  const [j, setJ] = useState<Journee | null>(null);
  const charger = useCallback(() => { if (actif) rpc<Journee>('ma_journee', {}).then((x) => setJ(normaliser(x))).catch(() => {}); }, [actif]);
  useEffect(() => {
    if (!actif) { setJ(null); return; }
    charger();
    const t = window.setInterval(charger, 120_000);
    const vu = () => { if (document.visibilityState === 'visible') charger(); };
    document.addEventListener('visibilitychange', vu);
    return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', vu); };
  }, [actif, charger]);
  return { j, recharger: charger };
}

const ecart = (d: string, auj: string) => Math.round((Date.parse(d) - Date.parse(auj)) / 86400000);
const quand = (d: string, auj: string) => { const n = ecart(d, auj); return n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : n === -1 ? 'hier' : n > 0 ? `dans ${n} j` : `en retard de ${-n} j`; };

/* — Notifications : ce qui demande une action, avec une clé stable pour savoir ce qui a été vu — */
export interface Notif { cle: string; titre: string; texte: string; vue: string; id?: number; ton: 'alerte' | 'attente' | 'info' | 'succes'; icon: typeof Bell }
export function notifications(j: Journee | null): Notif[] {
  if (!j) return [];
  const a = j.aujourdhui; const l: Notif[] = [];
  for (const c of j.conges_a_valider ?? []) l.push({ cle: `cv${c.id}`, titre: `Congé à valider · ${c.nom}`, texte: `${c.type}, ${dateCourte(c.debut)} → ${dateCourte(c.fin)} (${c.jours} j)`, vue: 'rh-conges', ton: 'attente', icon: CalendarX2 });
  for (const c of j.mes_conges ?? []) if (c.statut !== 'En attente') l.push({ cle: `mc${c.id}${c.statut}`, titre: `Votre demande est ${c.statut === 'Approuvé' ? 'approuvée' : 'refusée'}`, texte: `${c.type}, ${dateCourte(c.debut)} → ${dateCourte(c.fin)}`, vue: 'mes-conges', ton: c.statut === 'Approuvé' ? 'succes' : 'alerte', icon: CalendarX2 });
  for (const d of j.demandes?.liste ?? []) l.push({ cle: `dm${d.id}`, titre: `Nouvelle demande du site · ${d.numero}`, texte: [d.organisation, d.pays].filter(Boolean).join(' · ') || 'À traiter', vue: 'adm-demandes', id: d.id, ton: 'info', icon: Globe });
  for (const c of j.courrier?.liste ?? []) l.push({ cle: `co${c.id}${c.echeance && ecart(c.echeance, a) < 0 ? 'r' : ''}`, titre: `Courrier${c.urgent ? ' urgent' : ''} · ${c.expediteur ?? c.reference ?? ''}`, texte: `${c.objet ?? ''}${c.echeance ? ` · échéance ${quand(c.echeance, a)}` : ''}`, vue: 'cou-arrivee', ton: c.urgent || (c.echeance && ecart(c.echeance, a) < 0) ? 'alerte' : 'attente', icon: Inbox });
  for (const r of j.relances ?? []) l.push({ cle: `re${r.id}${r.date_relance}`, titre: `Relance · ${r.organisation ?? r.contact ?? ''}`, texte: `${r.action ?? 'À relancer'} · ${quand(r.date_relance, a)}`, vue: 'com-suivi', ton: ecart(r.date_relance, a) < 0 ? 'alerte' : 'attente', icon: Handshake });
  for (const t of j.taches) if (t.echeance && ecart(t.echeance, a) <= 1) l.push({ cle: `ta${t.numero}${t.echeance}`, titre: `Tâche n° ${t.numero} · ${quand(t.echeance, a)}`, texte: t.intitule, vue: 'agenda', ton: ecart(t.echeance, a) < 0 ? 'alerte' : 'attente', icon: CalendarCheck });
  for (const n of j.anniversaires) l.push({ cle: `an${a}${n}`, titre: `Anniversaire de ${n}`, texte: 'Pensez à lui souhaiter une belle journée', vue: 'accueil', ton: 'info', icon: Cake });
  return l;
}

const LUES = 'crf-notifs-lues';
const lireLues = (): string[] => { try { return JSON.parse(localStorage.getItem(LUES) ?? '[]'); } catch { return []; } };
const ecrireLues = (l: string[]) => { try { localStorage.setItem(LUES, JSON.stringify(l.slice(-300))); } catch { /* navigation privée */ } };

/** Cloche : nouveautés non lues, ouverture en panneau animé, notification du système si l'appareil l'autorise. */
export function Cloche({ notifs, aller }: { notifs: Notif[]; aller: (v: string, id?: number | null) => void }) {
  const [lues, setLues] = useState<string[]>(lireLues);
  const [ouvert, setOuvert] = useState(false);
  const deja = useRef<Set<string> | null>(null);
  const nonLues = notifs.filter((n) => !lues.includes(n.cle));
  const ref = useRef<HTMLDivElement>(null);

  // Notification du système pour chaque nouveauté apparue pendant que le portail est ouvert
  useEffect(() => {
    const cles = new Set(notifs.map((n) => n.cle));
    if (deja.current === null) { deja.current = cles; return; }
    const nouvelles = notifs.filter((n) => !deja.current!.has(n.cle) && !lues.includes(n.cle));
    deja.current = cles;
    if (!nouvelles.length || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    navigator.serviceWorker?.getRegistration('/espace/').then((reg) => {
      for (const n of nouvelles.slice(0, 3)) {
        const o = { body: n.texte, icon: '/logos/app-192.png', badge: '/logos/app-192.png', tag: n.cle, data: { url: `/espace/?vue=${n.vue}` } };
        if (reg) reg.showNotification(n.titre, o); else new Notification(n.titre, o);
      }
    }).catch(() => {});
  }, [notifs]); // eslint-disable-line react-hooks/exhaustive-deps

  // Pastille sur l'onglet et sur l'icône de l'application installée
  useEffect(() => {
    const n = nonLues.length;
    document.title = document.title.replace(/^\(\d+\)\s*/, '');
    if (n) document.title = `(${n}) ${document.title}`;
    const nav = navigator as Navigator & { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
    (n ? nav.setAppBadge?.(n) : nav.clearAppBadge?.())?.catch(() => {});
  }, [nonLues.length]);

  useEffect(() => {
    if (!ouvert) return;
    const f = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOuvert(false); };
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOuvert(false);
    document.addEventListener('mousedown', f); document.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', f); document.removeEventListener('keydown', k); };
  }, [ouvert]);

  const marquer = (cles: string[]) => { const l = [...new Set([...lues, ...cles])]; setLues(l); ecrireLues(l); };
  const Icone = nonLues.length ? BellRing : Bell;
  return (
    <div className="ptl-cloche" ref={ref}>
      <button type="button" className={`adm-icone ptl-cloche__btn${nonLues.length ? ' is-active' : ''}`} aria-label={`Notifications${nonLues.length ? ` : ${nonLues.length} nouvelle(s)` : ''}`} aria-expanded={ouvert} onClick={() => setOuvert(!ouvert)}>
        <Icone aria-hidden="true" />{nonLues.length > 0 && <em>{nonLues.length > 9 ? '9+' : nonLues.length}</em>}
      </button>
      {ouvert && (
        <div className="ptl-cloche__panneau" role="dialog" aria-label="Notifications">
          <div className="ptl-cloche__tete"><strong>Notifications</strong>{nonLues.length > 0 && <button type="button" className="adm-lien" onClick={() => marquer(notifs.map((n) => n.cle))}>Tout marquer comme lu</button>}</div>
          {notifs.length ? (
            <ul>{notifs.map((n) => { const I = n.icon; const lu = lues.includes(n.cle); return (
              <li key={n.cle}><button type="button" className={lu ? 'is-lu' : ''} onClick={() => { marquer([n.cle]); setOuvert(false); aller(n.vue, n.id ?? null); }}>
                <span className={`ptl-cloche__ico is-${n.ton}`}><I aria-hidden="true" /></span>
                <span><strong>{n.titre}</strong><small>{n.texte}</small></span>
              </button></li>); })}</ul>
          ) : <p className="adm-vide"><CheckCircle2 aria-hidden="true" /> Rien en attente. Belle journée !</p>}
          <ActiverNotifs />
        </div>
      )}
    </div>
  );
}

function ActiverNotifs() {
  const [p, setP] = useState(() => (typeof Notification === 'undefined' ? 'indisponible' : Notification.permission));
  if (p !== 'default') return null;
  return <button type="button" className="adm-btn adm-btn--clair ptl-cloche__activer" onClick={() => Notification.requestPermission().then(setP)}><BellRing aria-hidden="true" /> Recevoir les alertes sur cet appareil</button>;
}

/* — Page « Ma journée » — */
function salut() { const h = new Date().getHours(); return h < 12 ? { t: 'Bonjour', I: Sun } : h < 18 ? { t: 'Bon après-midi', I: Sunset } : { t: 'Bonsoir', I: Moon }; }

export function MaJournee({ j, prenom, aller }: { j: Journee | null; prenom: string; aller: (v: string, id?: number | null) => void }) {
  const { t, I } = salut();
  if (!j) return <div className="mj-hero"><div><p className="mj-date">Chargement de votre journée…</p></div></div>;
  const a = j.aujourdhui;
  const jourLong = new Date(a + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const taches = j.taches;
  const retardT = taches.filter((x) => x.echeance && ecart(x.echeance, a) < 0).length;
  const blocs: { cle: string; titre: string; icon: typeof Bell; n: number; ton: string; vue: string; lignes: { k: string; texte: string; sous?: string; badge?: string; ton?: string; vue?: string; id?: number }[]; vide: string }[] = [];
  blocs.push({ cle: 'taches', titre: 'Mes tâches', icon: CalendarCheck, n: taches.length, ton: retardT ? 'alerte' : 'navy', vue: 'agenda', vide: 'Aucune tâche urgente dans l’agenda.',
    lignes: taches.slice(0, 6).map((x) => ({ k: `t${x.numero}`, texte: x.intitule, sous: `n° ${x.numero}${x.statut === 'bloque' ? ' · bloquée' : ''}`, badge: x.echeance ? quand(x.echeance, a) : 'sans échéance', ton: x.echeance && ecart(x.echeance, a) < 0 ? 'alerte' : x.echeance && ecart(x.echeance, a) <= 1 ? 'attente' : 'neutre' })) });
  if (j.conges_a_valider) blocs.push({ cle: 'cv', titre: 'Congés à valider', icon: CalendarX2, n: j.conges_a_valider.length, ton: j.conges_a_valider.length ? 'alerte' : 'navy', vue: 'rh-conges', vide: 'Aucune demande en attente.',
    lignes: j.conges_a_valider.map((c) => ({ k: `cv${c.id}`, texte: c.nom, sous: `${c.type} · ${c.jours} j`, badge: `${dateCourte(c.debut)} → ${dateCourte(c.fin)}`, ton: 'attente' })) });
  if (j.demandes) blocs.push({ cle: 'dm', titre: 'Demandes du site', icon: Globe, n: j.demandes.nouvelles, ton: j.demandes.en_retard ? 'alerte' : 'navy', vue: 'adm-demandes', vide: 'Toutes les demandes sont prises en charge.',
    lignes: j.demandes.liste.map((d) => ({ k: `d${d.id}`, texte: d.organisation ?? d.numero, sous: [d.numero, d.pays].filter(Boolean).join(' · '), badge: dateCourte(d.created_at), ton: Date.now() - Date.parse(d.created_at) > 864e5 ? 'alerte' : 'info', vue: 'adm-demandes', id: d.id })) });
  if (j.courrier) blocs.push({ cle: 'co', titre: 'Courrier à traiter', icon: Inbox, n: j.courrier.a_traiter, ton: j.courrier.en_retard ? 'alerte' : 'navy', vue: 'cou-arrivee', vide: 'Aucun courrier en attente.',
    lignes: j.courrier.liste.map((c) => ({ k: `c${c.id}`, texte: c.objet ?? c.reference ?? 'Courrier', sous: c.expediteur ?? '', badge: c.echeance ? quand(c.echeance, a) : c.urgent ? 'urgent' : 'à traiter', ton: c.urgent || (c.echeance && ecart(c.echeance, a) < 0) ? 'alerte' : 'attente' })) });
  if (j.relances) blocs.push({ cle: 're', titre: 'Relances commerciales', icon: Handshake, n: j.relances.length, ton: j.relances.some((r) => ecart(r.date_relance, a) < 0) ? 'alerte' : 'navy', vue: 'com-suivi', vide: 'Aucune relance prévue aujourd’hui.',
    lignes: j.relances.map((r) => ({ k: `r${r.id}`, texte: r.organisation ?? r.contact ?? 'Contact', sous: r.action ?? '', badge: quand(r.date_relance, a), ton: ecart(r.date_relance, a) < 0 ? 'alerte' : 'attente' })) });
  if (j.mes_conges?.length) blocs.push({ cle: 'mc', titre: 'Mes demandes de congé', icon: CalendarX2, n: j.mes_conges.length, ton: 'navy', vue: 'mes-conges', vide: '',
    lignes: j.mes_conges.map((c) => ({ k: `m${c.id}`, texte: c.type, sous: `${dateCourte(c.debut)} → ${dateCourte(c.fin)}`, badge: c.statut, ton: c.statut === 'Approuvé' ? 'succes' : c.statut === 'Refusé' ? 'alerte' : 'attente' })) });

  const urgent = blocs.reduce((s, b) => s + (b.ton === 'alerte' ? 1 : 0), 0);
  return (
    <div className="adm-pile mj">
      <section className="mj-hero">
        <span className="mj-hero__ico"><I aria-hidden="true" /></span>
        <div>
          <h2>{t}{prenom ? ` ${prenom}` : ''}</h2>
          <p className="mj-date">{jourLong.charAt(0).toUpperCase() + jourLong.slice(1)}</p>
          <p>{urgent ? `${urgent} point${urgent > 1 ? 's' : ''} demande${urgent > 1 ? 'nt' : ''} votre attention aujourd’hui.` : 'Tout est à jour. Bonne journée !'}</p>
        </div>
        <div className="mj-equipe">
          {j.anniversaires.map((n) => <span key={n} className="mj-puce mj-puce--fete"><Cake aria-hidden="true" /> Anniversaire de {n}</span>)}
          {j.absents.length > 0 ? <span className="mj-puce"><UserRoundX aria-hidden="true" /> Absent{j.absents.length > 1 ? 's' : ''} : {j.absents.join(', ')}</span>
            : <span className="mj-puce"><CheckCircle2 aria-hidden="true" /> Toute l’équipe est présente</span>}
        </div>
      </section>
      <div className="mj-grille">
        {blocs.map((b, i) => { const Ic = b.icon; return (
          <section key={b.cle} className={`adm-carte mj-bloc mj-bloc--${b.ton}`} style={{ animationDelay: `${i * 60}ms` }}>
            <button type="button" className="mj-bloc__tete" onClick={() => aller(b.vue)}>
              <span className="mj-bloc__ico"><Ic aria-hidden="true" /></span><h3>{b.titre}</h3><strong>{b.n}</strong><ArrowRight aria-hidden="true" />
            </button>
            {b.lignes.length ? (
              <ul>{b.lignes.map((l) => (
                <li key={l.k}><button type="button" onClick={() => aller(l.vue ?? b.vue, l.id ?? null)}>
                  <span><b>{l.texte}</b>{l.sous && <small>{l.sous}</small>}</span>{l.badge && <span className={`adm-badge adm-badge--${l.ton ?? 'neutre'}`}>{l.badge}</span>}
                </button></li>
              ))}</ul>
            ) : <p className="adm-vide">{b.vide}</p>}
          </section>); })}
      </div>
    </div>
  );
}

/* — Application installable (téléphone ou ordinateur) — */
type InviteInstall = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
export function useInstallation() {
  const [invite, setInvite] = useState<InviteInstall | null>(null);
  const [installee, setInstallee] = useState(() => typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true));
  useEffect(() => {
    const p = (e: Event) => { e.preventDefault(); setInvite(e as InviteInstall); };
    const ok = () => { setInstallee(true); setInvite(null); };
    window.addEventListener('beforeinstallprompt', p); window.addEventListener('appinstalled', ok);
    return () => { window.removeEventListener('beforeinstallprompt', p); window.removeEventListener('appinstalled', ok); };
  }, []);
  const ios = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);
  return { possible: !installee && (!!invite || ios), installer: async () => { if (invite) { await invite.prompt(); await invite.userChoice; setInvite(null); return true; } return false; }, ios };
}

export function BoutonInstaller() {
  const { possible, installer, ios } = useInstallation();
  const [aide, setAide] = useState(false);
  if (!possible) return null;
  return <>
    <button type="button" className="adm-btn adm-btn--sombre" onClick={async () => { if (!(await installer()) && ios) setAide(true); }}><Smartphone aria-hidden="true" /> Installer l’application</button>
    {aide && (
      <div className="adm-modal" role="dialog" aria-modal="true" aria-labelledby="inst-t" onClick={() => setAide(false)}>
        <div className="adm-modal__carte mj-aide" onClick={(e) => e.stopPropagation()}>
          <div className="adm-modal__tete"><h2 id="inst-t">Installer sur iPhone / iPad</h2><button type="button" className="adm-icone" onClick={() => setAide(false)} aria-label="Fermer"><X /></button></div>
          <ol><li>Dans Safari, touchez <Share aria-label="Partager" className="mj-inline" /> (Partager).</li><li>Choisissez « Sur l’écran d’accueil ».</li><li>Touchez « Ajouter » : l’icône CRF apparaît avec vos autres applications.</li></ol>
        </div>
      </div>
    )}
  </>;
}

/** Enregistre le service de l'application (portail installable, alertes du système). */
export function enregistrerApplication() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (!document.querySelector('link[rel="manifest"]')) {
    document.head.append(Object.assign(document.createElement('link'), { rel: 'manifest', href: '/manifest.webmanifest' }));
    document.head.append(Object.assign(document.createElement('meta'), { name: 'theme-color', content: '#1B2A41' }));
  }
  navigator.serviceWorker.register('/sw.js', { scope: '/espace/' }).catch(() => {});
}
