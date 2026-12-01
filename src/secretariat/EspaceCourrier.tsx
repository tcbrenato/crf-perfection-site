import { useCallback, useEffect, useMemo, useState } from 'react';
import { Inbox, Send, AlertTriangle, Clock, FolderOpen, ArrowRight, Search, FileDown } from 'lucide-react';
import { charger as chargerDonnees, dateCourte } from '@/admin/donnees';
import { telechargerCsv } from '@/admin/session';
import { nouveau, type Courrier } from '@/admin/courrier/modele';
import { chargerCourriers, statutCourrier, enRetard, echeanceProche, type Ligne } from './commun';
import { Arrivees, brouillonReponse } from './Arrivees';
import { Departs, ParametresCourrier } from './Departs';

export type VueCourrier = 'tableau' | 'arrivee' | 'depart' | 'classement' | 'parametres';
export const VUES_COURRIER: { k: VueCourrier; label: string }[] = [
  { k: 'tableau', label: 'Tableau de bord' }, { k: 'arrivee', label: 'Courrier arrivée' }, { k: 'depart', label: 'Courrier départ' },
  { k: 'classement', label: 'Classement' }, { k: 'parametres', label: 'Paramètres' },
];

/** Gestion complète du courrier : utilisée par l'espace secrétariat et par l'onglet « Courriers » de l'administration. */
export function EspaceCourrier({ vue, aller, onCompte }: { vue: VueCourrier; aller: (v: VueCourrier) => void; onCompte?: (n: { aTraiter: number; retard: number }) => void }) {
  const [liste, setListe] = useState<Ligne[]>([]);
  const [parametres, setParametres] = useState<Record<string, string>>({});
  const [erreur, setErreur] = useState('');
  const [reponse, setReponse] = useState<Courrier | null>(null);
  const [arriveeOuverte, setArriveeOuverte] = useState<number | null>(null);
  const [cle, setCle] = useState(0);

  const recharger = useCallback(async () => {
    try { const [l, p] = await Promise.all([chargerCourriers(), chargerDonnees.parametres()]); setListe(l); setParametres(p); setErreur(''); }
    catch (e) { setErreur((e as Error).message); }
  }, []);
  useEffect(() => { recharger(); }, [recharger, vue]); // liste à jour à chaque changement d'écran
  useEffect(() => { onCompte?.({ aTraiter: liste.filter((c) => c.sens === 'arrivee' && c.statut === 'a_traiter').length, retard: liste.filter(enRetard).length }); }, [liste, onCompte]);

  const repondre = (c: Ligne) => { setReponse(brouillonReponse(c, nouveau(parametres))); aller('depart'); };
  const ouvrirArrivee = (id: number) => { setArriveeOuverte(id); setCle((k) => k + 1); aller('arrivee'); };
  const fermerReponse = useCallback(() => setReponse(null), []);

  return (
    <>
      {erreur && <p className="adm-erreur" role="alert">{erreur}</p>}
      {vue === 'tableau' && <Tableau liste={liste} aller={aller} ouvrirArrivee={ouvrirArrivee} />}
      {vue === 'arrivee' && <Arrivees key={cle} liste={liste} recharger={recharger} parametres={parametres} ouvrirId={arriveeOuverte} repondre={repondre} />}
      {vue === 'depart' && <Departs liste={liste} recharger={recharger} parametres={parametres} ouvrir={reponse} fermerOuvert={fermerReponse} />}
      {vue === 'classement' && <Classement liste={liste} ouvrirArrivee={ouvrirArrivee} aller={aller} />}
      {vue === 'parametres' && <ParametresCourrier valeurs={parametres} actualiser={recharger} />}
    </>
  );
}

function Tableau({ liste, aller, ouvrirArrivee }: { liste: Ligne[]; aller: (v: VueCourrier) => void; ouvrirArrivee: (id: number) => void }) {
  const arr = liste.filter((c) => c.sens === 'arrivee');
  const dep = liste.filter((c) => c.sens === 'depart');
  const mois = new Date().toISOString().slice(0, 7);
  const aTraiter = arr.filter((c) => c.statut === 'a_traiter' || c.statut === 'en_cours');
  const urgents = aTraiter.filter((c) => enRetard(c) || echeanceProche(c) || c.priorite === 'urgente')
    .sort((a, b) => (a.echeance ?? '9999').localeCompare(b.echeance ?? '9999'));
  const cartes = [
    { label: 'À traiter', v: arr.filter((c) => c.statut === 'a_traiter').length, sous: 'courriers reçus', ton: 'bordeaux', icon: Inbox, go: 'arrivee' as const },
    { label: 'En cours', v: arr.filter((c) => c.statut === 'en_cours').length, sous: 'en traitement', ton: 'navy', icon: Clock, go: 'arrivee' as const },
    { label: 'Échéance dépassée', v: arr.filter(enRetard).length, sous: 'réponse attendue', ton: arr.some(enRetard) ? 'alerte' : 'gris', icon: AlertTriangle, go: 'arrivee' as const },
    { label: 'Reçus ce mois', v: arr.filter((c) => (c.date_reception ?? c.created_at).startsWith(mois)).length, sous: 'courrier arrivée', ton: 'navy', icon: Inbox, go: 'arrivee' as const },
    { label: 'Envoyés ce mois', v: dep.filter((c) => c.statut === 'envoye' && (c.envoye_le ?? '').startsWith(mois)).length, sous: 'courrier départ', ton: 'succes', icon: Send, go: 'depart' as const },
    { label: 'Brouillons', v: dep.filter((c) => c.statut === 'brouillon').length, sous: 'à finaliser', ton: 'gris', icon: Send, go: 'depart' as const },
  ];
  const recents = [...liste].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 8);
  return (
    <div className="adm-pile">
      <div className="adm-actions-rapides">
        <button type="button" className="adm-btn adm-btn--primaire" onClick={() => aller('arrivee')}><Inbox aria-hidden="true" /> Courrier arrivée</button>
        <button type="button" className="adm-btn adm-btn--primaire" onClick={() => aller('depart')}><Send aria-hidden="true" /> Courrier départ</button>
        <button type="button" className="adm-btn adm-btn--clair" onClick={() => aller('classement')}><FolderOpen aria-hidden="true" /> Classement</button>
      </div>
      <div className="adm-kpis">
        {cartes.map(({ label, v, sous, ton, icon: Icon, go }) => (
          <button key={label} type="button" className={`adm-kpi adm-kpi--${ton}`} onClick={() => aller(go)}>
            <span className="adm-kpi__icon"><Icon aria-hidden="true" /></span><strong>{v}</strong><span className="adm-kpi__label">{label}</span><small>{sous}</small>
          </button>
        ))}
      </div>
      <div className="adm-grille-2">
        <section className={`adm-carte${urgents.length ? ' adm-carte--alerte' : ''}`}>
          <h2><AlertTriangle aria-hidden="true" /> Priorités</h2><p className="adm-sous">Urgents, échéances dépassées ou dans les 3 jours</p>
          {urgents.length === 0 ? <p className="adm-vide">Rien d’urgent.</p> : (
            <ul className="adm-liste">{urgents.slice(0, 8).map((c) => (
              <li key={c.id}><button type="button" onClick={() => ouvrirArrivee(c.id)}><strong>{c.reference}</strong> · {c.expediteur} — {c.objet}
                <span className={enRetard(c) ? 'sec-retard' : ''}>{c.echeance ? `avant le ${dateCourte(c.echeance)}` : 'urgent'}</span><ArrowRight aria-hidden="true" /></button></li>
            ))}</ul>
          )}
        </section>
        <section className="adm-carte">
          <h2>Derniers mouvements</h2><p className="adm-sous">Arrivée et départ</p>
          {recents.length === 0 ? <p className="adm-vide">Aucun courrier pour l’instant.</p> : (
            <ul className="adm-liste">{recents.map((c) => { const s = statutCourrier(c.statut); return (
              <li key={c.id}><button type="button" onClick={() => (c.sens === 'arrivee' ? ouvrirArrivee(c.id) : aller('depart'))}>
                <span className={`sec-sens sec-sens--${c.sens}`}>{c.sens === 'arrivee' ? 'Arrivée' : 'Départ'}</span>
                <strong>{c.reference || '—'}</strong> · {c.objet || 'Sans objet'}<span className={`adm-badge adm-badge--${s.ton}`}>{s.label}</span></button></li>
            ); })}</ul>
          )}
        </section>
      </div>
    </div>
  );
}

/** Classement : tous les courriers (arrivée et départ) rangés par dossier. */
function Classement({ liste, ouvrirArrivee, aller }: { liste: Ligne[]; ouvrirArrivee: (id: number) => void; aller: (v: VueCourrier) => void }) {
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const groupes = useMemo(() => {
    const m = new Map<string, Ligne[]>();
    liste.forEach((c) => { const d = c.dossier?.trim() || 'Non classé'; m.set(d, [...(m.get(d) ?? []), c]); });
    return [...m.entries()].sort((a, b) => (a[0] === 'Non classé' ? 1 : b[0] === 'Non classé' ? -1 : a[0].localeCompare(b[0], 'fr')));
  }, [liste]);
  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const visibles = groupes.filter(([d, l]) => !q || norm(d).includes(norm(q)) || l.some((c) => norm([c.objet, c.reference, c.expediteur, c.dest_organisation, c.mots_cles].join(' ')).includes(norm(q))));
  const exporter = () => telechargerCsv([
    ['Dossier', 'Sens', 'N°', 'Date', 'Correspondant', 'Objet', 'Statut'],
    ...liste.map((c) => [c.dossier || 'Non classé', c.sens === 'arrivee' ? 'Arrivée' : 'Départ', c.reference, dateCourte(c.sens === 'arrivee' ? (c.date_reception ?? c.date_courrier) : c.date_courrier), c.sens === 'arrivee' ? c.expediteur : c.dest_organisation, c.objet, statutCourrier(c.statut).label]),
  ], 'classement-courrier.csv');
  return (
    <div className="adm-pile">
      <div className="adm-filtres">
        <label className="adm-recherche"><Search aria-hidden="true" /><input type="search" placeholder="Dossier, objet, correspondant…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" /></label>
        <button type="button" className="adm-btn adm-btn--clair" onClick={exporter} disabled={!liste.length}><FileDown aria-hidden="true" /> Exporter le classement</button>
      </div>
      <p className="adm-sous">Les dossiers se créent en saisissant un nom dans le champ « Dossier » d’un courrier (arrivée ou départ).</p>
      {visibles.length === 0 && <div className="adm-carte"><p className="adm-vide">Aucun courrier classé pour l’instant.</p></div>}
      <div className="sec-dossiers">
        {visibles.map(([d, l]) => (
          <section key={d} className={`adm-carte sec-dossier${ouvert === d ? ' is-open' : ''}`}>
            <button type="button" className="sec-dossier__tete" aria-expanded={ouvert === d} onClick={() => setOuvert(ouvert === d ? null : d)}>
              <FolderOpen aria-hidden="true" /><strong>{d}</strong>
              <span className="adm-sous">{l.filter((c) => c.sens === 'arrivee').length} arrivée · {l.filter((c) => c.sens === 'depart').length} départ</span>
            </button>
            {ouvert === d && (
              <ul className="adm-liste">{[...l].sort((a, b) => b.date_courrier.localeCompare(a.date_courrier)).map((c) => { const s = statutCourrier(c.statut); return (
                <li key={c.id}><button type="button" onClick={() => (c.sens === 'arrivee' ? ouvrirArrivee(c.id) : aller('depart'))}>
                  <span className={`sec-sens sec-sens--${c.sens}`}>{c.sens === 'arrivee' ? 'Arrivée' : 'Départ'}</span>
                  <strong>{c.reference || '—'}</strong> · {dateCourte(c.date_courrier)} · {c.sens === 'arrivee' ? c.expediteur : c.dest_organisation} — {c.objet}
                  <span className={`adm-badge adm-badge--${s.ton}`}>{s.label}</span></button></li>
              ); })}</ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
