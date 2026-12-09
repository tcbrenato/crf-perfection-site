import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Users, UserCheck, CalendarX2, Hourglass, FileWarning, Cake, Plus, Search, FileDown, X, Save, Trash2, Phone, Mail, MessageCircle,
  IdCard, Briefcase, CalendarDays, FolderOpen, History, Upload, Download, Check, Ban, ChevronLeft, ChevronRight, UserRound, ShieldAlert,
} from 'lucide-react';
import { db, rpc, telechargerCsv } from '@/admin/session';
import { dateCourte } from '@/admin/donnees';
import { chiffres } from '@/commercial/modele';
import {
  charger, documents, evenements, solde, fichiersRH, nomComplet, initiales, joursOuvres, couvre, chevauche, anciennete, age, alertes, aujourdhui, joursAvant,
  CONTRATS, STATUTS_EMPLOYE, TYPES_CONGE, STATUTS_CONGE, CATEGORIES_DOC, categorieBase, TYPES_EVENEMENT, DIRECTIONS_RH, BADGE_CONGE, BADGE_EMPLOYE,
  type Employe, type Conge, type DocumentRH, type Evenement, type Solde,
} from './modele';
import '@/commercial/commercial.css';
import './rh.css';

export type VueRH = 'tableau' | 'personnel' | 'conges' | 'planning';
export const TITRES_RH: Record<VueRH, [string, string]> = {
  tableau: ['Gestion du personnel', 'Effectif, absences, demandes et échéances'],
  personnel: ['Dossiers du personnel', 'Fiches, contrats, documents et suivi de carrière'],
  conges: ['Congés et absences', 'Demandes à valider et historique'],
  planning: ['Planning des absences', 'Qui est absent, jour par jour'],
};
export const MENU_RH: { k: VueRH; label: string; icon: typeof Users }[] = [
  { k: 'tableau', label: 'Tableau RH', icon: Users },
  { k: 'personnel', label: 'Dossiers du personnel', icon: IdCard },
  { k: 'conges', label: 'Congés et absences', icon: CalendarX2 },
  { k: 'planning', label: 'Planning des absences', icon: CalendarDays },
];

const vide = (s: string | null | undefined) => (s && String(s).trim() ? String(s).trim() : null);
type Ouvert = { id: number | 'nouveau'; onglet?: Onglet } | null;

/** Espace « Gestion du personnel » (RH, Direction Générale, administrateurs). */
export function EspaceRH({ vue, aller, onCompte }: { vue: VueRH; aller: (v: VueRH) => void; onCompte?: (n: number) => void }) {
  const [employes, setEmployes] = useState<Employe[]>([]);
  const [conges, setConges] = useState<Conge[]>([]);
  const [charge, setCharge] = useState(false);
  const [erreur, setErreur] = useState('');
  const [ouvert, setOuvert] = useState<Ouvert>(null);
  const [saisie, setSaisie] = useState<number | 'choix' | null>(null);

  const recharger = useCallback(async () => {
    try { const d = await charger(); setEmployes(d.employes); setConges(d.conges); setErreur(''); onCompte?.(d.conges.filter((c) => c.statut === 'En attente').length); }
    catch (e) { setErreur((e as Error).message); } finally { setCharge(true); }
  }, [onCompte]);
  useEffect(() => { recharger(); }, [recharger]);

  const parId = useMemo(() => new Map(employes.map((e) => [e.id, e])), [employes]);
  const fiche = ouvert && ouvert.id !== 'nouveau' ? parId.get(ouvert.id) ?? null : null;
  const decider = async (c: Conge, statut: 'Approuvé' | 'Refusé') => {
    const commentaire = statut === 'Refusé' ? window.prompt('Motif du refus (facultatif) :') : '';
    if (commentaire === null) return;
    try { await db.patch(`rh_conges?id=eq.${c.id}`, { statut, decide_le: new Date().toISOString(), commentaire: vide(commentaire) ?? c.commentaire }); await recharger(); }
    catch (e) { setErreur((e as Error).message); }
  };

  return (
    <>
      {erreur && <p className="adm-erreur" role="alert">{erreur}</p>}
      {vue === 'tableau' && <Tableau employes={employes} conges={conges} parId={parId} charge={charge} aller={aller} ouvrir={(id) => setOuvert({ id })} decider={decider} />}
      {vue === 'personnel' && <Liste employes={employes} conges={conges} charge={charge} ouvrir={(id) => setOuvert({ id })} />}
      {vue === 'conges' && <Conges conges={conges} parId={parId} charge={charge} decider={decider} saisir={() => setSaisie('choix')} ouvrir={(id) => setOuvert({ id, onglet: 'conges' })} recharger={recharger} />}
      {vue === 'planning' && <Planning conges={conges} parId={parId} ouvrir={(id) => setOuvert({ id, onglet: 'conges' })} />}
      {ouvert && (
        <Fiche key={String(ouvert.id)} employe={fiche} conges={fiche ? conges.filter((c) => c.employe_id === fiche.id) : []} ongletInitial={ouvert.onglet}
          fermer={() => setOuvert(null)} decider={decider} saisir={(id) => setSaisie(id)}
          apres={async (id) => { await recharger(); if (id !== undefined) setOuvert({ id, onglet: ouvert.onglet }); }} />
      )}
      {saisie !== null && <SaisieConge employes={employes.filter((e) => e.statut !== 'Sorti')} initial={saisie === 'choix' ? null : saisie} fermer={() => setSaisie(null)} apres={recharger} />}
    </>
  );
}

/* — Tableau de bord RH — */
function Tableau({ employes, conges, parId, charge, aller, ouvrir, decider }: {
  employes: Employe[]; conges: Conge[]; parId: Map<number, Employe>; charge: boolean; aller: (v: VueRH) => void; ouvrir: (id: number) => void; decider: (c: Conge, s: 'Approuvé' | 'Refusé') => void;
}) {
  const t = aujourdhui();
  const actifs = employes.filter((e) => e.statut !== 'Sorti');
  const absents = conges.filter((c) => c.statut === 'Approuvé' && couvre(c, t));
  const attente = conges.filter((c) => c.statut === 'En attente').sort((a, b) => a.debut.localeCompare(b.debut));
  const echeances = alertes(employes);
  const contrats = echeances.filter((a) => a.cle.startsWith('c')).length;
  const prochains = conges.filter((c) => c.statut === 'Approuvé' && c.debut > t && joursAvant(c.debut) <= 14).sort((a, b) => a.debut.localeCompare(b.debut));
  const parContrat = CONTRATS.map((k) => [k, actifs.filter((e) => e.type_contrat === k).length] as const).filter(([, n]) => n);
  const parDirection = [...new Set(actifs.map((e) => e.direction ?? 'Non renseignée'))].map((d) => [d, actifs.filter((e) => (e.direction ?? 'Non renseignée') === d).length] as const).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...parDirection.map(([, n]) => n));
  const kpis = [
    { label: 'Effectif', v: actifs.length, sous: `${actifs.filter((e) => e.statut === 'Suspendu').length} suspendu(s)`, ton: 'navy', icon: Users, go: 'personnel' as VueRH },
    { label: 'Présents aujourd’hui', v: actifs.filter((e) => e.statut === 'Actif').length - new Set(absents.map((c) => c.employe_id)).size, sous: 'hors congés et absences', ton: 'succes', icon: UserCheck, go: 'planning' as VueRH },
    { label: 'Absents aujourd’hui', v: new Set(absents.map((c) => c.employe_id)).size, sous: 'congés, maladie, permissions', ton: 'bordeaux', icon: CalendarX2, go: 'planning' as VueRH },
    { label: 'Demandes à valider', v: attente.length, sous: 'congés et permissions', ton: attente.length ? 'alerte' : 'gris', icon: Hourglass, go: 'conges' as VueRH },
    { label: 'Contrats à échéance', v: contrats, sous: 'dans les 60 jours', ton: contrats ? 'alerte' : 'gris', icon: FileWarning, go: 'personnel' as VueRH },
  ];
  return (
    <div className="adm-pile">
      <div className="adm-kpis com-kpis">
        {kpis.map(({ label, v, sous, ton, icon: Icon, go }) => (
          <button key={label} type="button" className={`adm-kpi adm-kpi--${ton}`} onClick={() => aller(go)}>
            <span className="adm-kpi__icon"><Icon aria-hidden="true" /></span><strong>{charge ? v : '…'}</strong><span className="adm-kpi__label">{label}</span><small>{sous}</small>
          </button>
        ))}
      </div>
      {charge && !employes.length && (
        <section className="adm-carte rh-depart">
          <h2><IdCard aria-hidden="true" /> Commencez par créer les dossiers du personnel</h2>
          <p className="adm-sous">Une fiche par personne : identité, poste, contrat, congés, documents. Si l’e-mail de la fiche est celui de son compte du portail, la personne pourra demander ses congés elle-même depuis « Mes congés ».</p>
          <div className="adm-boutons"><button type="button" className="adm-btn adm-btn--primaire" onClick={() => aller('personnel')}><Plus aria-hidden="true" /> Créer les dossiers</button></div>
        </section>
      )}
      <div className="adm-grille-2">
        <section className={`adm-carte${attente.length ? ' adm-carte--alerte' : ''}`}>
          <h2><Hourglass aria-hidden="true" /> Demandes à valider</h2>
          {attente.length ? (
            <ul className="rh-demandes">{attente.map((c) => { const e = parId.get(c.employe_id); return (
              <li key={c.id}>
                <button type="button" className="rh-demandes__qui" onClick={() => ouvrir(c.employe_id)}><strong>{e ? nomComplet(e) : '—'}</strong>
                  <small>{c.type} · {dateCourte(c.debut)} → {dateCourte(c.fin)} · {c.jours} j</small>{c.motif && <small className="com-gris">« {c.motif} »</small>}</button>
                <span className="rh-demandes__actions">
                  <button type="button" className="adm-btn adm-btn--primaire" onClick={() => decider(c, 'Approuvé')}><Check aria-hidden="true" /> Approuver</button>
                  <button type="button" className="adm-btn adm-btn--clair" onClick={() => decider(c, 'Refusé')}><Ban aria-hidden="true" /> Refuser</button>
                </span>
              </li>); })}</ul>
          ) : <p className="adm-vide">{charge ? 'Aucune demande en attente.' : 'Chargement…'}</p>}
        </section>
        <section className="adm-carte">
          <h2><CalendarX2 aria-hidden="true" /> Absents aujourd’hui et à venir</h2>
          {absents.length || prochains.length ? (
            <ul className="adm-liste">{[...absents, ...prochains].map((c) => { const e = parId.get(c.employe_id); return (
              <li key={c.id}><button type="button" onClick={() => ouvrir(c.employe_id)}><strong>{e ? nomComplet(e) : '—'}</strong>
                <small className="com-gris"> · {c.type}</small>
                <span className={`adm-badge ${couvre(c, t) ? 'adm-badge--alerte' : 'adm-badge--info'}`}>{couvre(c, t) ? `jusqu’au ${dateCourte(c.fin)}` : `dès le ${dateCourte(c.debut)}`}</span></button></li>); })}</ul>
          ) : <p className="adm-vide">{charge ? 'Personne n’est absent aujourd’hui ni dans les 14 jours.' : 'Chargement…'}</p>}
        </section>
      </div>
      <div className="adm-grille-2">
        <section className="adm-carte">
          <h2><ShieldAlert aria-hidden="true" /> Échéances à surveiller</h2>
          <p className="adm-sous">Fins de contrat (60 j), fins de période d’essai (30 j), anniversaires (7 j)</p>
          {echeances.length ? (
            <ul className="adm-liste">{echeances.map((a) => (
              <li key={a.cle}><button type="button" onClick={() => ouvrir(a.employe.id)}>{a.cle.startsWith('n') ? <Cake aria-hidden="true" className="rh-ico" /> : null}<strong>{nomComplet(a.employe)}</strong>
                <span className={`adm-badge adm-badge--${a.ton}`}>{a.texte}</span></button></li>
            ))}</ul>
          ) : <p className="adm-vide">{charge ? 'Aucune échéance proche.' : 'Chargement…'}</p>}
        </section>
        <section className="adm-carte">
          <h2><Users aria-hidden="true" /> Répartition</h2>
          {parDirection.length ? <>
            <ul className="com-barres">{parDirection.map(([d, n]) => (
              <li key={d}><button type="button" onClick={() => aller('personnel')}><span>{d}</span><span className="com-barre"><span className="com-barre--n" style={{ width: `${(n / max) * 100}%` }} /></span><strong>{n}</strong></button></li>
            ))}</ul>
            {parContrat.length > 0 && <p className="rh-pastilles">{parContrat.map(([k, n]) => <span key={k} className="adm-badge adm-badge--neutre">{k} · {n}</span>)}</p>}
          </> : <p className="adm-vide">{charge ? 'Aucun dossier pour l’instant.' : 'Chargement…'}</p>}
        </section>
      </div>
    </div>
  );
}

/* — Liste des dossiers — */
function Liste({ employes, conges, charge, ouvrir }: { employes: Employe[]; conges: Conge[]; charge: boolean; ouvrir: (id: number | 'nouveau') => void }) {
  const [f, setF] = useState({ q: '', statut: 'presents', direction: '', contrat: '' });
  const t = aujourdhui();
  const directions = useMemo(() => [...new Set(employes.map((e) => e.direction).filter(Boolean) as string[])].sort(), [employes]);
  const liste = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    return employes.filter((e) => {
      if (f.statut === 'presents' ? e.statut === 'Sorti' : f.statut && e.statut !== f.statut) return false;
      if (f.direction && e.direction !== f.direction) return false;
      if (f.contrat && e.type_contrat !== f.contrat) return false;
      if (q && ![e.nom, e.prenoms, e.matricule, e.poste, e.direction, e.email, e.telephone].some((x) => x?.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [employes, f]);
  const exporter = () => telechargerCsv([
    ['Matricule', 'Nom', 'Prénoms', 'Sexe', 'Date de naissance', 'Nationalité', 'Téléphone', 'E-mail', 'Adresse', 'Poste', 'Direction', 'Supérieur', 'Contrat', 'Date d’entrée', 'Fin de période d’essai', 'Fin de contrat', 'Statut', 'Date de sortie', 'Motif de sortie', 'N° sécurité sociale', 'IFU'],
    ...liste.map((e) => [e.matricule, e.nom, e.prenoms, e.sexe, e.date_naissance && dateCourte(e.date_naissance), e.nationalite, e.telephone, e.email, e.adresse, e.poste, e.direction, e.superieur, e.type_contrat,
      e.date_entree && dateCourte(e.date_entree), e.fin_essai && dateCourte(e.fin_essai), e.fin_contrat && dateCourte(e.fin_contrat), e.statut, e.date_sortie && dateCourte(e.date_sortie), e.motif_sortie, e.num_securite_sociale, e.ifu]),
  ], `registre-du-personnel-${t}.csv`);
  const actif = f.q || f.statut !== 'presents' || f.direction || f.contrat;
  return (
    <div className="adm-pile">
      <div className="adm-filtres">
        <button type="button" className="adm-btn adm-btn--primaire" onClick={() => ouvrir('nouveau')}><Plus aria-hidden="true" /> Nouveau dossier</button>
        <label className="adm-recherche"><Search aria-hidden="true" /><input type="search" placeholder="Rechercher un nom, un poste, un matricule…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} aria-label="Rechercher" /></label>
        <select value={f.statut} onChange={(e) => setF({ ...f, statut: e.target.value })} aria-label="Statut"><option value="presents">Personnel en poste</option><option value="">Tous (y compris sortis)</option>{STATUTS_EMPLOYE.map((s) => <option key={s}>{s}</option>)}</select>
        <select value={f.direction} onChange={(e) => setF({ ...f, direction: e.target.value })} aria-label="Direction"><option value="">Toutes les directions</option>{directions.map((s) => <option key={s}>{s}</option>)}</select>
        <select value={f.contrat} onChange={(e) => setF({ ...f, contrat: e.target.value })} aria-label="Contrat"><option value="">Tous les contrats</option>{CONTRATS.map((s) => <option key={s}>{s}</option>)}</select>
        {actif && <button type="button" className="adm-btn adm-btn--clair" onClick={() => setF({ q: '', statut: 'presents', direction: '', contrat: '' })}><X aria-hidden="true" /> Effacer</button>}
        <button type="button" className="adm-btn adm-btn--clair" onClick={exporter}><FileDown aria-hidden="true" /> Registre (Excel)</button>
      </div>
      <p className="adm-sous">{liste.length} dossier{liste.length > 1 ? 's' : ''}{actif ? ` sur ${employes.length}` : ''}</p>
      {liste.length > 0 && (
        <div className="rh-cartes">{liste.map((e) => {
          const absent = conges.find((c) => c.employe_id === e.id && c.statut === 'Approuvé' && couvre(c, t));
          return (
            <button key={e.id} type="button" className={`rh-carte${e.statut === 'Sorti' ? ' is-sorti' : ''}`} onClick={() => ouvrir(e.id)}>
              <span className="rh-avatar" aria-hidden="true">{initiales(e) || <UserRound />}</span>
              <span className="rh-carte__corps">
                <strong>{nomComplet(e)}</strong>
                <span>{[e.poste, e.direction].filter(Boolean).join(' · ') || 'Poste non renseigné'}</span>
                <span className="rh-carte__badges">
                  <span className={`adm-badge ${BADGE_EMPLOYE[e.statut]}`}>{e.statut}</span>
                  {e.type_contrat && <span className="adm-badge adm-badge--neutre">{e.type_contrat}</span>}
                  {absent && <span className="adm-badge adm-badge--alerte">{absent.type}</span>}
                  {e.user_id && <span className="adm-badge adm-badge--info">Compte lié</span>}
                </span>
                {e.date_entree && <small>Depuis le {dateCourte(e.date_entree)} · {anciennete(e.date_entree, e.date_sortie)}</small>}
              </span>
            </button>
          );
        })}</div>
      )}
      {!charge && <p className="adm-vide">Chargement…</p>}
      {charge && !liste.length && <p className="adm-vide">{employes.length ? 'Aucun dossier ne correspond.' : 'Aucun dossier pour l’instant : cliquez sur « Nouveau dossier ».'}</p>}
    </div>
  );
}

/* — Congés et absences — */
function Conges({ conges, parId, charge, decider, saisir, ouvrir, recharger }: {
  conges: Conge[]; parId: Map<number, Employe>; charge: boolean; decider: (c: Conge, s: 'Approuvé' | 'Refusé') => void; saisir: () => void; ouvrir: (id: number) => void; recharger: () => Promise<void>;
}) {
  const [f, setF] = useState({ q: '', statut: '', type: '', annee: String(new Date().getFullYear()) });
  const annees = useMemo(() => [...new Set([String(new Date().getFullYear()), ...conges.map((c) => c.debut.slice(0, 4))])].sort().reverse(), [conges]);
  const liste = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    return conges.filter((c) => {
      if (f.statut && c.statut !== f.statut) return false;
      if (f.type && c.type !== f.type) return false;
      if (f.annee && c.debut.slice(0, 4) !== f.annee && c.fin.slice(0, 4) !== f.annee) return false;
      const e = parId.get(c.employe_id);
      if (q && ![e?.nom, e?.prenoms, c.motif, c.type].some((x) => x?.toLowerCase().includes(q))) return false;
      return true;
    }).sort((a, b) => (a.statut === 'En attente' ? 0 : 1) - (b.statut === 'En attente' ? 0 : 1) || b.debut.localeCompare(a.debut));
  }, [conges, parId, f]);
  const supprimer = async (c: Conge) => { if (window.confirm('Supprimer définitivement cette ligne ?')) { await db.del(`rh_conges?id=eq.${c.id}`); await recharger(); } };
  const exporter = () => telechargerCsv([
    ['Nom', 'Type', 'Début', 'Fin', 'Jours', 'Statut', 'Motif', 'Demandé par', 'Décidé par', 'Décidé le', 'Commentaire'],
    ...liste.map((c) => { const e = parId.get(c.employe_id); return [e ? nomComplet(e) : '', c.type, dateCourte(c.debut), dateCourte(c.fin), c.jours, c.statut, c.motif, c.demande_par, c.decide_par, c.decide_le && dateCourte(c.decide_le), c.commentaire]; }),
  ], `conges-absences-${f.annee || 'tout'}.csv`);
  return (
    <div className="adm-pile">
      <div className="adm-filtres">
        <button type="button" className="adm-btn adm-btn--primaire" onClick={saisir}><Plus aria-hidden="true" /> Saisir une absence</button>
        <label className="adm-recherche"><Search aria-hidden="true" /><input type="search" placeholder="Rechercher un nom, un motif…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} aria-label="Rechercher" /></label>
        <select value={f.statut} onChange={(e) => setF({ ...f, statut: e.target.value })} aria-label="Statut"><option value="">Tous les statuts</option>{STATUTS_CONGE.map((s) => <option key={s}>{s}</option>)}</select>
        <select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })} aria-label="Type"><option value="">Tous les types</option>{TYPES_CONGE.map((s) => <option key={s}>{s}</option>)}</select>
        <select value={f.annee} onChange={(e) => setF({ ...f, annee: e.target.value })} aria-label="Année"><option value="">Toutes les années</option>{annees.map((s) => <option key={s}>{s}</option>)}</select>
        <button type="button" className="adm-btn adm-btn--clair" onClick={exporter}><FileDown aria-hidden="true" /> Export Excel</button>
      </div>
      <div className="adm-table">
        <table>
          <thead><tr><th>Personne</th><th>Type</th><th>Période</th><th>Jours</th><th>Statut</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{liste.map((c) => { const e = parId.get(c.employe_id); return (
            <tr key={c.id} className="sans-lien">
              <td><button type="button" className="rh-lien" onClick={() => ouvrir(c.employe_id)}><strong>{e ? nomComplet(e) : '—'}</strong></button>{c.motif && <small>{c.motif}</small>}</td>
              <td>{c.type}</td>
              <td>{dateCourte(c.debut)} → {dateCourte(c.fin)}</td>
              <td>{c.jours}</td>
              <td><span className={`adm-badge ${BADGE_CONGE[c.statut]}`}>{c.statut}</span>{c.decide_par && <small>{c.decide_par}</small>}{c.commentaire && <small className="com-gris">{c.commentaire}</small>}</td>
              <td><div className="adm-cellule-actions">
                {c.statut === 'En attente' && <>
                  <button type="button" className="adm-btn adm-btn--primaire" onClick={() => decider(c, 'Approuvé')}><Check aria-hidden="true" /> Approuver</button>
                  <button type="button" className="adm-btn adm-btn--clair" onClick={() => decider(c, 'Refusé')}><Ban aria-hidden="true" /> Refuser</button>
                </>}
                <button type="button" className="adm-icone" aria-label="Supprimer" onClick={() => supprimer(c)}><Trash2 /></button>
              </div></td>
            </tr>); })}</tbody>
        </table>
        {!charge && <p className="adm-vide">Chargement…</p>}
        {charge && !liste.length && <p className="adm-vide">Aucune ligne.</p>}
      </div>
    </div>
  );
}

/* — Planning mensuel — */
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
function Planning({ conges, parId, ouvrir }: { conges: Conge[]; parId: Map<number, Employe>; ouvrir: (id: number) => void }) {
  const [m, setM] = useState(() => { const d = new Date(); return { a: d.getFullYear(), m: d.getMonth() }; });
  const nb = new Date(m.a, m.m + 1, 0).getDate();
  const jour = (j: number) => `${m.a}-${String(m.m + 1).padStart(2, '0')}-${String(j).padStart(2, '0')}`;
  const de = jour(1); const a = jour(nb); const t = aujourdhui();
  const visibles = conges.filter((c) => (c.statut === 'Approuvé' || c.statut === 'En attente') && chevauche(c, de, a));
  const personnes = [...new Set(visibles.map((c) => c.employe_id))].map((id) => parId.get(id)).filter(Boolean) as Employe[];
  personnes.sort((x, y) => nomComplet(x).localeCompare(nomComplet(y)));
  const decaler = (n: number) => setM(({ a, m }) => { const d = new Date(a, m + n, 1); return { a: d.getFullYear(), m: d.getMonth() }; });
  return (
    <div className="adm-pile">
      <div className="adm-filtres rh-mois">
        <button type="button" className="adm-icone" onClick={() => decaler(-1)} aria-label="Mois précédent"><ChevronLeft /></button>
        <strong>{MOIS[m.m]} {m.a}</strong>
        <button type="button" className="adm-icone" onClick={() => decaler(1)} aria-label="Mois suivant"><ChevronRight /></button>
        <span className="rh-legende"><i className="is-ok" /> Approuvé <i className="is-attente" /> En attente</span>
      </div>
      {personnes.length ? (
        <div className="rh-planning" style={{ ['--nb' as string]: nb }}>
          <div className="rh-planning__ligne rh-planning__tete">
            <span />
            {Array.from({ length: nb }, (_, i) => { const d = new Date(m.a, m.m, i + 1); return <span key={i} className={`${d.getDay() % 6 === 0 ? 'is-we' : ''}${jour(i + 1) === t ? ' is-auj' : ''}`}>{'DLMMJVS'[d.getDay()]}<b>{i + 1}</b></span>; })}
          </div>
          {personnes.map((e) => (
            <div key={e.id} className="rh-planning__ligne">
              <button type="button" onClick={() => ouvrir(e.id)}>{nomComplet(e)}</button>
              {Array.from({ length: nb }, (_, i) => {
                const c = visibles.find((x) => x.employe_id === e.id && couvre(x, jour(i + 1)));
                const d = new Date(m.a, m.m, i + 1);
                return <span key={i} className={`${d.getDay() % 6 === 0 ? 'is-we' : ''}${c ? (c.statut === 'Approuvé' ? ' is-ok' : ' is-attente') : ''}`} title={c ? `${c.type} · ${c.statut}` : undefined} />;
              })}
            </div>
          ))}
        </div>
      ) : <p className="adm-vide">Aucune absence approuvée ou demandée en {MOIS[m.m]} {m.a}.</p>}
    </div>
  );
}

/* — Saisie d'une absence par les RH (approuvée directement) — */
function SaisieConge({ employes, initial, fermer, apres }: { employes: Employe[]; initial: number | null; fermer: () => void; apres: () => Promise<void> }) {
  const [b, setB] = useState({ employe_id: initial ? String(initial) : '', type: 'Congé annuel', debut: aujourdhui(), fin: aujourdhui(), jours: '1', motif: '', statut: 'Approuvé' });
  const [msg, setMsg] = useState(''); const [occupe, setOccupe] = useState(false);
  const dates = (debut: string, fin: string) => setB((x) => ({ ...x, debut, fin, jours: String(joursOuvres(debut, fin) || 1) }));
  const ok = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg('');
    if (!b.employe_id) return setMsg('Choisissez la personne.');
    if (b.fin < b.debut) return setMsg('La date de fin est avant la date de début.');
    if (!(Number(b.jours) > 0)) return setMsg('Nombre de jours invalide.');
    setOccupe(true);
    try {
      await db.post('rh_conges', { employe_id: Number(b.employe_id), type: b.type, debut: b.debut, fin: b.fin, jours: Number(b.jours), motif: vide(b.motif), statut: b.statut, ...(b.statut === 'Approuvé' ? { decide_le: new Date().toISOString() } : {}) });
      await apres(); fermer();
    } catch (x) { setMsg((x as Error).message); setOccupe(false); }
  };
  return (
    <div className="adm-modal" role="dialog" aria-modal="true" aria-labelledby="rh-s" onKeyDown={(e) => e.key === 'Escape' && fermer()}>
      <form className="adm-modal__carte rh-saisie" onSubmit={ok} noValidate>
        <div className="adm-modal__tete"><h2 id="rh-s">Saisir une absence</h2><button type="button" className="adm-icone" onClick={fermer} aria-label="Fermer"><X /></button></div>
        <div className="adm-grille-champs">
          <label className="adm-champ"><span>Personne *</span><select value={b.employe_id} onChange={(e) => setB({ ...b, employe_id: e.target.value })}><option value="">Choisir…</option>{employes.map((e) => <option key={e.id} value={e.id}>{nomComplet(e)}</option>)}</select></label>
          <label className="adm-champ"><span>Type</span><select value={b.type} onChange={(e) => setB({ ...b, type: e.target.value })}>{TYPES_CONGE.map((s) => <option key={s}>{s}</option>)}</select></label>
          <label className="adm-champ"><span>Du</span><input type="date" value={b.debut} onChange={(e) => dates(e.target.value, b.fin < e.target.value ? e.target.value : b.fin)} /></label>
          <label className="adm-champ"><span>Au (inclus)</span><input type="date" value={b.fin} min={b.debut} onChange={(e) => dates(b.debut, e.target.value)} /></label>
          <label className="adm-champ"><span>Jours décomptés</span><input type="number" min="0.5" step="0.5" value={b.jours} onChange={(e) => setB({ ...b, jours: e.target.value })} /><small>Proposé : lundi à vendredi, sans les jours fériés</small></label>
          <label className="adm-champ"><span>Statut</span><select value={b.statut} onChange={(e) => setB({ ...b, statut: e.target.value })}>{STATUTS_CONGE.slice(0, 2).map((s) => <option key={s}>{s}</option>)}</select></label>
        </div>
        <label className="adm-champ"><span>Motif / observation</span><input value={b.motif} onChange={(e) => setB({ ...b, motif: e.target.value })} /></label>
        {msg && <p className="adm-erreur" role="alert">{msg}</p>}
        <div className="adm-boutons adm-boutons--fin"><button type="button" className="adm-btn adm-btn--clair" onClick={fermer}>Annuler</button><button type="submit" className="adm-btn adm-btn--primaire" disabled={occupe}><Save aria-hidden="true" /> Enregistrer</button></div>
      </form>
    </div>
  );
}

/* — Dossier d'une personne — */
type Onglet = 'identite' | 'poste' | 'conges' | 'documents' | 'carriere';
const ONGLETS: { k: Onglet; label: string; icon: typeof Users }[] = [
  { k: 'identite', label: 'Identité', icon: IdCard }, { k: 'poste', label: 'Poste et contrat', icon: Briefcase },
  { k: 'conges', label: 'Congés', icon: CalendarX2 }, { k: 'documents', label: 'Documents', icon: FolderOpen }, { k: 'carriere', label: 'Carrière', icon: History },
];
type Brouillon = Record<string, string>;
const CHAMPS = ['matricule', 'nom', 'prenoms', 'sexe', 'date_naissance', 'lieu_naissance', 'nationalite', 'situation_familiale', 'enfants', 'telephone', 'email', 'adresse', 'piece_identite',
  'num_securite_sociale', 'ifu', 'poste', 'direction', 'superieur', 'type_contrat', 'date_entree', 'fin_essai', 'fin_contrat', 'statut', 'date_sortie', 'motif_sortie',
  'jours_conges_an', 'report_conges', 'urgence_nom', 'urgence_telephone', 'urgence_lien', 'notes'] as const;

function Fiche({ employe, conges, ongletInitial, fermer, apres, decider, saisir }: {
  employe: Employe | null; conges: Conge[]; ongletInitial?: Onglet; fermer: () => void; apres: (id?: number) => Promise<void>; decider: (c: Conge, s: 'Approuvé' | 'Refusé') => void; saisir: (id: number) => void;
}) {
  const [onglet, setOnglet] = useState<Onglet>(employe ? ongletInitial ?? 'identite' : 'identite');
  const [b, setB] = useState<Brouillon>(() => Object.fromEntries(CHAMPS.map((k) => [k, employe?.[k] == null ? (k === 'statut' ? 'Actif' : k === 'jours_conges_an' ? '24' : k === 'report_conges' ? '0' : '') : String(employe[k])])));
  const [msg, setMsg] = useState(''); const [occupe, setOccupe] = useState(false);
  const champ = (k: (typeof CHAMPS)[number]) => ({ value: b[k] ?? '', onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setB({ ...b, [k]: e.target.value }) });

  const enregistrer = async (e?: React.FormEvent) => {
    e?.preventDefault(); setMsg('');
    if (!vide(b.nom)) { setOnglet('identite'); return setMsg('Le nom est obligatoire.'); }
    if (b.email && !/^\S+@\S+\.\S+$/.test(b.email.trim())) { setOnglet('identite'); return setMsg('Adresse e-mail invalide.'); }
    if (b.statut === 'Sorti' && !b.date_sortie) { setOnglet('poste'); return setMsg('Indiquez la date de sortie.'); }
    const corps: Record<string, unknown> = Object.fromEntries(CHAMPS.map((k) => [k, vide(b[k])]));
    corps.email = vide(b.email)?.toLowerCase() ?? null;
    corps.enfants = b.enfants === '' ? null : Number(b.enfants);
    corps.jours_conges_an = Number(b.jours_conges_an || 0); corps.report_conges = Number(b.report_conges || 0); corps.statut = b.statut || 'Actif';
    setOccupe(true);
    try {
      if (employe) { await db.patch(`rh_employes?id=eq.${employe.id}`, corps); await apres(employe.id); setMsg('Enregistré.'); }
      else {
        const n = await db.insert<Employe>('rh_employes', corps);
        if (n.date_entree) await db.post('rh_evenements', { employe_id: n.id, date: n.date_entree, type: 'Embauche', titre: [n.poste, n.type_contrat].filter(Boolean).join(' · ') || 'Entrée dans l’entreprise' }).catch(() => {});
        await apres(n.id);
      }
    } catch (x) { setMsg((x as Error).message); } finally { setOccupe(false); }
  };
  const supprimer = async () => {
    if (!employe || !window.confirm(`Supprimer définitivement le dossier de ${nomComplet(employe)}, ses congés, documents et historique ?\n\nPour un départ, préférez le statut « Sorti » (le dossier est conservé).`)) return;
    setOccupe(true);
    try {
      const docs = await documents(employe.id).catch(() => [] as DocumentRH[]);
      await Promise.all(docs.map((d) => fichiersRH.supprimer(d.chemin)));
      await db.del(`rh_employes?id=eq.${employe.id}`); fermer(); await apres();
    } catch (x) { setMsg((x as Error).message); setOccupe(false); }
  };
  const tel = vide(b.telephone); const mail = vide(b.email);
  const titre = employe ? nomComplet(employe) : 'Nouveau dossier';

  return (
    <div className="adm-modal com-modal" role="dialog" aria-modal="true" aria-labelledby="rh-t" onKeyDown={(e) => e.key === 'Escape' && fermer()}>
      <div className="adm-modal__carte com-fiche rh-fiche">
        <div className="adm-modal__tete rh-fiche__tete">
          <span className="rh-avatar rh-avatar--grand" aria-hidden="true">{employe ? initiales(employe) : <UserRound />}</span>
          <div><h2 id="rh-t">{titre}</h2>{employe && <p className="adm-sous">{[employe.poste, employe.direction].filter(Boolean).join(' · ')} <span className={`adm-badge ${BADGE_EMPLOYE[employe.statut]}`}>{employe.statut}</span></p>}</div>
          <button type="button" className="adm-icone" onClick={fermer} aria-label="Fermer"><X /></button>
        </div>
        {employe && (tel || mail) && (
          <div className="adm-boutons">
            {tel && <a className="adm-btn adm-btn--clair" href={`tel:${chiffres(tel)}`}><Phone aria-hidden="true" /> Appeler</a>}
            {tel && <a className="adm-btn adm-btn--clair" href={`https://wa.me/${chiffres(tel).replace('+', '')}`} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" /> WhatsApp</a>}
            {mail && <a className="adm-btn adm-btn--clair" href={`mailto:${mail}`}><Mail aria-hidden="true" /> E-mail</a>}
          </div>
        )}
        <div className="rh-onglets" role="tablist">
          {ONGLETS.map(({ k, label, icon: Icon }) => {
            const off = !employe && !['identite', 'poste'].includes(k);
            return <button key={k} type="button" role="tab" aria-selected={onglet === k} disabled={off} title={off ? 'Créez d’abord le dossier' : undefined} onClick={() => setOnglet(k)}><Icon aria-hidden="true" />{label}</button>;
          })}
        </div>

        <div className="rh-panneau" key={onglet}>
          {(onglet === 'identite' || onglet === 'poste') && (
            <form onSubmit={enregistrer} noValidate className="adm-pile">
              {onglet === 'identite' ? <>
                <fieldset className="com-bloc"><legend>État civil</legend>
                  <div className="adm-grille-champs">
                    <label className="adm-champ"><span>Nom *</span><input {...champ('nom')} autoFocus={!employe} /></label>
                    <label className="adm-champ"><span>Prénoms</span><input {...champ('prenoms')} /></label>
                    <label className="adm-champ"><span>Sexe</span><select {...champ('sexe')}><option value="">—</option><option value="F">Féminin</option><option value="M">Masculin</option></select></label>
                    <label className="adm-champ"><span>Date de naissance</span><input type="date" {...champ('date_naissance')} />{b.date_naissance && <small>{age(b.date_naissance)} ans</small>}</label>
                    <label className="adm-champ"><span>Lieu de naissance</span><input {...champ('lieu_naissance')} /></label>
                    <label className="adm-champ"><span>Nationalité</span><input {...champ('nationalite')} /></label>
                    <label className="adm-champ"><span>Situation familiale</span><select {...champ('situation_familiale')}><option value="">—</option>{['Célibataire', 'Marié(e)', 'Pacsé(e)', 'Divorcé(e)', 'Veuf / veuve'].map((s) => <option key={s}>{s}</option>)}</select></label>
                    <label className="adm-champ"><span>Enfants à charge</span><input type="number" min="0" {...champ('enfants')} /></label>
                  </div>
                </fieldset>
                <fieldset className="com-bloc"><legend>Coordonnées</legend>
                  <div className="adm-grille-champs">
                    <label className="adm-champ"><span>Téléphone</span><input type="tel" placeholder="+229 …" {...champ('telephone')} /></label>
                    <label className="adm-champ"><span>E-mail</span><input type="email" {...champ('email')} /><small>Celui de son compte du portail : la personne pourra demander ses congés elle-même.</small></label>
                  </div>
                  <label className="adm-champ"><span>Adresse</span><input {...champ('adresse')} /></label>
                </fieldset>
                <fieldset className="com-bloc"><legend>Pièces et numéros</legend>
                  <div className="adm-grille-champs">
                    <label className="adm-champ"><span>Pièce d’identité (type et n°)</span><input {...champ('piece_identite')} /></label>
                    <label className="adm-champ"><span>N° de sécurité sociale</span><input {...champ('num_securite_sociale')} /></label>
                    <label className="adm-champ"><span>IFU</span><input {...champ('ifu')} /></label>
                  </div>
                </fieldset>
                <fieldset className="com-bloc"><legend>Personne à prévenir en cas d’urgence</legend>
                  <div className="adm-grille-champs">
                    <label className="adm-champ"><span>Nom</span><input {...champ('urgence_nom')} /></label>
                    <label className="adm-champ"><span>Téléphone</span><input type="tel" {...champ('urgence_telephone')} /></label>
                    <label className="adm-champ"><span>Lien</span><input placeholder="Conjoint(e), parent…" {...champ('urgence_lien')} /></label>
                  </div>
                </fieldset>
              </> : <>
                <fieldset className="com-bloc"><legend>Poste</legend>
                  <div className="adm-grille-champs">
                    <label className="adm-champ"><span>Matricule</span><input {...champ('matricule')} /></label>
                    <label className="adm-champ"><span>Poste / fonction</span><input {...champ('poste')} /></label>
                    <label className="adm-champ"><span>Direction</span><select {...champ('direction')}><option value="">—</option>{DIRECTIONS_RH.map((s) => <option key={s}>{s}</option>)}</select></label>
                    <label className="adm-champ"><span>Supérieur hiérarchique</span><input {...champ('superieur')} /></label>
                  </div>
                </fieldset>
                <fieldset className="com-bloc"><legend>Contrat</legend>
                  <div className="adm-grille-champs">
                    <label className="adm-champ"><span>Type de contrat</span><select {...champ('type_contrat')}><option value="">—</option>{CONTRATS.map((s) => <option key={s}>{s}</option>)}</select></label>
                    <label className="adm-champ"><span>Date d’entrée</span><input type="date" {...champ('date_entree')} />{b.date_entree && <small>Ancienneté : {anciennete(b.date_entree, b.date_sortie || null)}</small>}</label>
                    <label className="adm-champ"><span>Fin de période d’essai</span><input type="date" {...champ('fin_essai')} /></label>
                    <label className="adm-champ"><span>Fin de contrat</span><input type="date" {...champ('fin_contrat')} /><small>{b.fin_contrat ? (joursAvant(b.fin_contrat) >= 0 ? `dans ${joursAvant(b.fin_contrat)} j` : 'échue') : 'Vide pour un CDI'}</small></label>
                    <label className="adm-champ"><span>Statut</span><select {...champ('statut')}>{STATUTS_EMPLOYE.map((s) => <option key={s}>{s}</option>)}</select></label>
                    {b.statut === 'Sorti' && <>
                      <label className="adm-champ"><span>Date de sortie *</span><input type="date" {...champ('date_sortie')} /></label>
                      <label className="adm-champ"><span>Motif de sortie</span><select {...champ('motif_sortie')}><option value="">—</option>{['Fin de contrat', 'Démission', 'Licenciement', 'Rupture d’un commun accord', 'Retraite', 'Fin de stage', 'Autre'].map((s) => <option key={s}>{s}</option>)}</select></label>
                    </>}
                  </div>
                </fieldset>
                <fieldset className="com-bloc"><legend>Congés</legend>
                  <div className="adm-grille-champs">
                    <label className="adm-champ"><span>Droit annuel (jours)</span><input type="number" min="0" step="0.5" {...champ('jours_conges_an')} /></label>
                    <label className="adm-champ"><span>Report de l’an passé (jours)</span><input type="number" step="0.5" {...champ('report_conges')} /></label>
                  </div>
                </fieldset>
                <label className="adm-champ"><span>Notes internes (RH)</span><textarea rows={3} {...champ('notes')} /></label>
              </>}
              {msg && <p className={msg === 'Enregistré.' ? 'adm-info' : 'adm-erreur'} role="status">{msg}</p>}
              <div className="adm-boutons com-pied">
                {employe && <button type="button" className="adm-btn adm-btn--danger" onClick={supprimer} disabled={occupe}><Trash2 aria-hidden="true" /> Supprimer</button>}
                <span className="com-espace" />
                <button type="button" className="adm-btn adm-btn--clair" onClick={fermer}>Fermer</button>
                <button type="submit" className="adm-btn adm-btn--primaire" disabled={occupe}><Save aria-hidden="true" /> {employe ? 'Enregistrer' : 'Créer le dossier'}</button>
              </div>
            </form>
          )}
          {employe && onglet === 'conges' && <OngletConges employe={employe} conges={conges} decider={decider} saisir={() => saisir(employe.id)} />}
          {employe && onglet === 'documents' && <OngletDocuments employe={employe} />}
          {employe && onglet === 'carriere' && <OngletCarriere employe={employe} />}
        </div>
      </div>
    </div>
  );
}

function BlocSolde({ s }: { s: Solde | null }) {
  if (!s) return <p className="adm-vide">Calcul du solde…</p>;
  const reste = Number(s.droit) - Number(s.pris);
  return (
    <div className="rh-solde">
      <div><span>Droit {new Date().getFullYear()}</span><strong>{Number(s.droit)} j</strong></div>
      <div><span>Pris</span><strong>{Number(s.pris)} j</strong></div>
      <div><span>En attente</span><strong>{Number(s.en_attente)} j</strong></div>
      <div className={reste < 0 ? 'is-neg' : 'is-ok'}><span>Reste</span><strong>{reste} j</strong></div>
    </div>
  );
}

function OngletConges({ employe, conges, decider, saisir }: { employe: Employe; conges: Conge[]; decider: (c: Conge, s: 'Approuvé' | 'Refusé') => void; saisir: () => void }) {
  const [s, setS] = useState<Solde | null>(null);
  useEffect(() => { solde(employe.id).then(setS).catch(() => setS({ droit: 0, pris: 0, en_attente: 0 })); }, [employe.id, conges]);
  return (
    <div className="adm-pile">
      <BlocSolde s={s} />
      <p className="adm-sous">Le solde porte sur les « Congés annuels » approuvés de l’année civile. Les autres absences (maladie, permission…) sont listées sans être déduites.</p>
      <div className="adm-boutons"><button type="button" className="adm-btn adm-btn--primaire" onClick={saisir}><Plus aria-hidden="true" /> Saisir une absence</button></div>
      {conges.length ? (
        <ul className="rh-historique">{conges.map((c) => (
          <li key={c.id}>
            <span className={`adm-badge ${BADGE_CONGE[c.statut]}`}>{c.statut}</span>
            <strong>{c.type}</strong><span>{dateCourte(c.debut)} → {dateCourte(c.fin)} · {c.jours} j</span>
            {c.motif && <small>{c.motif}</small>}
            {c.statut === 'En attente' && <span className="rh-demandes__actions">
              <button type="button" className="adm-btn adm-btn--primaire" onClick={() => decider(c, 'Approuvé')}><Check aria-hidden="true" /> Approuver</button>
              <button type="button" className="adm-btn adm-btn--clair" onClick={() => decider(c, 'Refusé')}><Ban aria-hidden="true" /> Refuser</button>
            </span>}
          </li>
        ))}</ul>
      ) : <p className="adm-vide">Aucun congé ni absence enregistré.</p>}
    </div>
  );
}

function OngletDocuments({ employe }: { employe: Employe }) {
  const [liste, setListe] = useState<DocumentRH[] | null>(null);
  const [cat, setCat] = useState<string>('Contrat'); const [titre, setTitre] = useState('');
  const [msg, setMsg] = useState(''); const [occupe, setOccupe] = useState(false);
  const charger = useCallback(() => documents(employe.id).then(setListe).catch(() => setListe([])), [employe.id]);
  useEffect(() => { charger(); }, [charger]);
  const envoyer = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) return setMsg('Fichier trop lourd (10 Mo maximum).');
    setOccupe(true); setMsg('');
    try {
      const propre = f.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.-]+/g, '-').slice(-80);
      const chemin = `${employe.id}/${Date.now()}-${propre}`;
      await fichiersRH.envoyer(chemin, f);
      await db.post('rh_documents', { employe_id: employe.id, categorie: categorieBase(cat), titre: vide(titre) ?? f.name, chemin, type: f.type || null, taille: f.size });
      setTitre(''); await charger(); setMsg('Document ajouté.');
    } catch (x) { setMsg((x as Error).message); } finally { setOccupe(false); }
  };
  const ouvrir = async (d: DocumentRH) => {
    try { const blob = await fichiersRH.lire(d.chemin); const u = URL.createObjectURL(blob); window.open(u, '_blank', 'noopener'); setTimeout(() => URL.revokeObjectURL(u), 60000); }
    catch (x) { setMsg((x as Error).message); }
  };
  const retirer = async (d: DocumentRH) => {
    if (!window.confirm(`Supprimer « ${d.titre} » ?`)) return;
    await fichiersRH.supprimer(d.chemin); await db.del(`rh_documents?id=eq.${d.id}`); await charger();
  };
  return (
    <div className="adm-pile">
      <div className="com-bloc">
        <h3><Upload aria-hidden="true" /> Ajouter un document</h3>
        <div className="adm-grille-champs">
          <label className="adm-champ"><span>Catégorie</span><select value={cat} onChange={(e) => setCat(e.target.value)}>{CATEGORIES_DOC.map((s) => <option key={s}>{s}</option>)}</select></label>
          <label className="adm-champ"><span>Titre (facultatif)</span><input value={titre} onChange={(e) => setTitre(e.target.value)} placeholder="Ex. Contrat CDD 2026" /></label>
          <label className="adm-champ"><span>Fichier (PDF, image, Word · 10 Mo max)</span><input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx" disabled={occupe} onChange={(e) => { envoyer(e.target.files?.[0]); e.target.value = ''; }} /></label>
        </div>
        <p className="adm-sous">Stockage privé : seuls les RH, la Direction Générale et les administrateurs peuvent ouvrir ces fichiers.</p>
      </div>
      {msg && <p className="adm-info" role="status">{msg}</p>}
      {liste === null ? <p className="adm-vide">Chargement…</p> : liste.length ? (
        <ul className="rh-docs">{liste.map((d) => (
          <li key={d.id}>
            <span className="adm-badge adm-badge--neutre">{d.categorie.replace("'", '’')}</span>
            <button type="button" className="rh-lien" onClick={() => ouvrir(d)}><strong>{d.titre}</strong></button>
            <small>{dateCourte(d.created_at)}{d.ajoute_par ? ` · ${d.ajoute_par}` : ''}{d.taille ? ` · ${Math.max(1, Math.round(d.taille / 1024))} Ko` : ''}</small>
            <button type="button" className="adm-icone" aria-label={`Ouvrir ${d.titre}`} onClick={() => ouvrir(d)}><Download /></button>
            <button type="button" className="adm-icone" aria-label={`Supprimer ${d.titre}`} onClick={() => retirer(d)}><Trash2 /></button>
          </li>
        ))}</ul>
      ) : <p className="adm-vide">Aucun document pour l’instant.</p>}
    </div>
  );
}

function OngletCarriere({ employe }: { employe: Employe }) {
  const [liste, setListe] = useState<Evenement[] | null>(null);
  const [b, setB] = useState({ date: aujourdhui(), type: 'Note', titre: '', details: '' });
  const [msg, setMsg] = useState(''); const [occupe, setOccupe] = useState(false);
  const charger = useCallback(() => evenements(employe.id).then(setListe).catch(() => setListe([])), [employe.id]);
  useEffect(() => { charger(); }, [charger]);
  const ajouter = async () => {
    if (!b.titre.trim()) return setMsg('Donnez un titre (ex. « Évaluation annuelle », « Formation sûreté portuaire »).');
    setOccupe(true); setMsg('');
    try { await db.post('rh_evenements', { employe_id: employe.id, date: b.date, type: b.type, titre: b.titre.trim(), details: vide(b.details) }); setB({ date: aujourdhui(), type: 'Note', titre: '', details: '' }); await charger(); }
    catch (x) { setMsg((x as Error).message); } finally { setOccupe(false); }
  };
  const retirer = async (x: Evenement) => { if (window.confirm('Supprimer cette ligne de l’historique ?')) { await db.del(`rh_evenements?id=eq.${x.id}`); await charger(); } };
  return (
    <div className="adm-pile">
      <div className="com-bloc">
        <h3><Plus aria-hidden="true" /> Ajouter au suivi</h3>
        <div className="adm-grille-champs">
          <label className="adm-champ"><span>Date</span><input type="date" value={b.date} onChange={(e) => setB({ ...b, date: e.target.value })} /></label>
          <label className="adm-champ"><span>Type</span><select value={b.type} onChange={(e) => setB({ ...b, type: e.target.value })}>{TYPES_EVENEMENT.map((s) => <option key={s}>{s}</option>)}</select></label>
          <label className="adm-champ"><span>Titre *</span><input value={b.titre} onChange={(e) => setB({ ...b, titre: e.target.value })} /></label>
        </div>
        <label className="adm-champ"><span>Détails</span><textarea rows={2} value={b.details} onChange={(e) => setB({ ...b, details: e.target.value })} /></label>
        <div className="adm-boutons adm-boutons--fin"><button type="button" className="adm-btn adm-btn--primaire" onClick={ajouter} disabled={occupe}><Plus aria-hidden="true" /> Ajouter</button></div>
      </div>
      {msg && <p className="adm-erreur" role="alert">{msg}</p>}
      {liste === null ? <p className="adm-vide">Chargement…</p> : liste.length ? (
        <ol className="com-timeline">{liste.map((x) => (
          <li key={x.id}><strong>{dateCourte(x.date)}</strong><span className={`adm-badge ${['Avertissement', 'Sanction'].includes(x.type) ? 'adm-badge--alerte' : ['Promotion', 'Embauche'].includes(x.type) ? 'adm-badge--succes' : 'adm-badge--neutre'}`}>{x.type}</span>
            <b>{x.titre}</b><button type="button" className="adm-icone rh-suppr" aria-label="Supprimer" onClick={() => retirer(x)}><Trash2 /></button>
            {x.details && <p>{x.details}</p>}{x.auteur && <small>{x.auteur}</small>}</li>
        ))}</ol>
      ) : <p className="adm-vide">Rien dans l’historique : embauche, formations, évaluations, promotions, avertissements…</p>}
    </div>
  );
}

/* — Espace personnel : « Mes congés » (toute personne dont la fiche RH est liée à son compte) — */
interface MonEspace { fiche: null | Record<string, string | null>; solde?: Solde; conges?: Omit<Conge, 'employe_id'>[] }
export function MesConges() {
  const [d, setD] = useState<MonEspace | null>(null);
  const [b, setB] = useState({ type: 'Congé annuel', debut: '', fin: '', jours: '', motif: '' });
  const [msg, setMsg] = useState(''); const [occupe, setOccupe] = useState(false);
  const charger = useCallback(() => rpc<MonEspace>('mon_espace_rh', {}).then(setD).catch(() => setD({ fiche: null })), []);
  useEffect(() => { charger(); }, [charger]);
  const dates = (debut: string, fin: string) => setB((x) => ({ ...x, debut, fin, jours: debut && fin ? String(joursOuvres(debut, fin) || '') : x.jours }));
  const demander = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg('');
    if (!b.debut || !b.fin) return setMsg('Choisissez les dates.');
    if (b.fin < b.debut) return setMsg('La date de fin est avant la date de début.');
    if (!(Number(b.jours) > 0)) return setMsg('Nombre de jours invalide.');
    setOccupe(true);
    try { await rpc('demander_conge', { p_type: b.type, p_debut: b.debut, p_fin: b.fin, p_jours: Number(b.jours), p_motif: b.motif }); setB({ type: 'Congé annuel', debut: '', fin: '', jours: '', motif: '' }); await charger(); setMsg('Demande envoyée. Les Ressources Humaines vont la traiter.'); }
    catch (x) { setMsg((x as Error).message); } finally { setOccupe(false); }
  };
  const annuler = async (id: number) => { if (window.confirm('Annuler cette demande ?')) { await rpc('annuler_conge', { p_id: id }).catch(() => {}); await charger(); } };
  if (!d) return <p className="adm-vide">Chargement…</p>;
  if (!d.fiche) return (
    <section className="adm-carte rh-depart">
      <h2><IdCard aria-hidden="true" /> Votre dossier n’est pas encore créé</h2>
      <p className="adm-sous">Les Ressources Humaines doivent créer votre fiche avec l’adresse e-mail de votre compte. Vous pourrez ensuite demander vos congés et suivre votre solde ici.</p>
    </section>
  );
  const f = d.fiche;
  return (
    <div className="adm-pile">
      <div className="adm-grille-2">
        <section className="adm-carte">
          <h2><IdCard aria-hidden="true" /> Mon dossier</h2>
          <dl className="rh-dl">
            <dt>Nom</dt><dd>{[f.prenoms, f.nom].filter(Boolean).join(' ')}</dd>
            {f.matricule && <><dt>Matricule</dt><dd>{f.matricule}</dd></>}
            {f.poste && <><dt>Poste</dt><dd>{f.poste}</dd></>}
            {f.direction && <><dt>Direction</dt><dd>{f.direction}</dd></>}
            {f.superieur && <><dt>Supérieur</dt><dd>{f.superieur}</dd></>}
            {f.type_contrat && <><dt>Contrat</dt><dd>{f.type_contrat}{f.fin_contrat ? ` jusqu’au ${dateCourte(f.fin_contrat)}` : ''}</dd></>}
            {f.date_entree && <><dt>Entrée</dt><dd>{dateCourte(f.date_entree)} · {anciennete(f.date_entree)}</dd></>}
          </dl>
          <p className="adm-sous">Une information à corriger ? Signalez-le aux Ressources Humaines.</p>
        </section>
        <section className="adm-carte">
          <h2><CalendarX2 aria-hidden="true" /> Mon solde de congés</h2>
          <BlocSolde s={d.solde ?? null} />
        </section>
      </div>
      <form className="adm-carte" onSubmit={demander} noValidate>
        <h2><Plus aria-hidden="true" /> Demander un congé ou une absence</h2>
        <div className="adm-grille-champs">
          <label className="adm-champ"><span>Type</span><select value={b.type} onChange={(e) => setB({ ...b, type: e.target.value })}>{TYPES_CONGE.map((s) => <option key={s}>{s}</option>)}</select></label>
          <label className="adm-champ"><span>Du</span><input type="date" value={b.debut} min={aujourdhui()} onChange={(e) => dates(e.target.value, b.fin && b.fin >= e.target.value ? b.fin : e.target.value)} /></label>
          <label className="adm-champ"><span>Au (inclus)</span><input type="date" value={b.fin} min={b.debut || aujourdhui()} onChange={(e) => dates(b.debut, e.target.value)} /></label>
          <label className="adm-champ"><span>Jours</span><input type="number" min="0.5" step="0.5" value={b.jours} onChange={(e) => setB({ ...b, jours: e.target.value })} /><small>Proposé : lundi à vendredi</small></label>
        </div>
        <label className="adm-champ"><span>Motif (facultatif)</span><input value={b.motif} onChange={(e) => setB({ ...b, motif: e.target.value })} /></label>
        {msg && <p className="adm-info" role="status">{msg}</p>}
        <div className="adm-boutons adm-boutons--fin"><button type="submit" className="adm-btn adm-btn--primaire" disabled={occupe}><Save aria-hidden="true" /> Envoyer la demande</button></div>
      </form>
      <section className="adm-carte">
        <h2><History aria-hidden="true" /> Mes demandes</h2>
        {d.conges?.length ? (
          <ul className="rh-historique">{d.conges.map((c) => (
            <li key={c.id}>
              <span className={`adm-badge ${BADGE_CONGE[c.statut]}`}>{c.statut}</span>
              <strong>{c.type}</strong><span>{dateCourte(c.debut)} → {dateCourte(c.fin)} · {c.jours} j</span>
              {c.commentaire && <small>{c.commentaire}</small>}
              {c.statut === 'En attente' && <button type="button" className="adm-btn adm-btn--clair" onClick={() => annuler(c.id)}><X aria-hidden="true" /> Annuler</button>}
            </li>
          ))}</ul>
        ) : <p className="adm-vide">Aucune demande pour l’instant.</p>}
      </section>
    </div>
  );
}
