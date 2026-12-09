/* Tableau de bord de la Direction Générale : vue d'ensemble de tous les espaces, en lecture seule.
   Une seule requête (fonction tableau_direction), chiffres calculés côté base. Aucun montant. */
import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, CalendarCheck, Globe, Handshake, RefreshCw, Stamp, Inbox, FileText } from 'lucide-react';
import { rpc } from '@/admin/session';
import { statutInfo, type Statut } from '@/admin/donnees';
import { statutCourrier } from '@/secretariat/commun';
import { STATUTS as STATUTS_COM } from '@/commercial/modele';

interface Tableau {
  genere_le: string; aujourdhui: string;
  site: { actives: number; nouvelles: number; en_retard: number; en_cours: number; confirmees: number; mois: number; participants: number; messages: number;
    semaines: { debut: string; n: number }[]; pays: { pays: string; n: number }[];
    dernieres: { numero: string; organisation: string; pays: string | null; statut: string; created_at: string }[] };
  proformas: { brouillon: number; envoyee: number; acceptee: number; refusee: number };
  courrier: { a_traiter: number; en_cours: number; en_retard: number; echeance_3j: number; urgents: number; arrivees_mois: number; departs_mois: number; departs_a_envoyer: number;
    prioritaires: { id: number; reference: string | null; objet: string | null; expediteur: string | null; echeance: string | null; statut: string; urgent: boolean; affecte_a: string | null }[] };
  commercial: { actifs: number; organisations: number; gagnes: number; perdus: number; retard: number; semaine: number; haute: number; statuts: Record<string, number>;
    relances: { id: number; organisation: string | null; pays: string | null; contact: string | null; date_relance: string; statut: string; priorite: string; action: string | null }[] };
  agenda: { a_faire: number; en_cours: number; bloque: number; en_retard: number; semaine: number; terminees_30j: number;
    prioritaires: { numero: number; intitule: string; echeance: string | null; statut: string; priorite: string; pour: string | null }[] };
}

const AGENDA = 'https://agenda.crfperfection.pro';
const STATUT_TACHE: Record<string, { label: string; ton: string }> = {
  a_faire: { label: 'À faire', ton: 'info' }, en_cours: { label: 'En cours', ton: 'attente' }, bloque: { label: 'Bloquée', ton: 'alerte' }, termine: { label: 'Terminée', ton: 'succes' },
};
const date = (s: string | null) => (s ? new Date(`${s.slice(0, 10)}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '—');
const joursDepuis = (aujourdhui: string, s: string) => Math.round((Date.parse(`${s.slice(0, 10)}T12:00:00`) - Date.parse(`${aujourdhui}T12:00:00`)) / 86_400_000);
const echeanceTexte = (aujourdhui: string, s: string | null) => {
  if (!s) return { t: 'Sans échéance', ton: 'neutre' };
  const j = joursDepuis(aujourdhui, s);
  if (j < 0) return { t: `En retard de ${-j} j`, ton: 'alerte' };
  if (j === 0) return { t: 'Aujourd’hui', ton: 'attente' };
  if (j === 1) return { t: 'Demain', ton: 'attente' };
  return { t: date(s), ton: j <= 3 ? 'attente' : 'info' };
};

export function TableauDirection({ ouvrirAgenda, admin }: { ouvrirAgenda: (url: string) => void; admin: boolean }) {
  const [t, setT] = useState<Tableau | null>(null);
  const [err, setErr] = useState('');
  const [charge, setCharge] = useState(false);
  const charger = useCallback(async () => {
    setCharge(true); setErr('');
    try { setT(await rpc<Tableau>('tableau_direction', {})); }
    catch { setErr('Le tableau de bord n’a pas pu être chargé. Réessayez dans un instant.'); }
    finally { setCharge(false); }
  }, []);
  useEffect(() => { charger(); }, [charger]);

  if (!t) return (
    <div className="tdb">
      <Entete charge={charge} actualiser={charger} />
      {err ? <p className="adm-erreur" role="alert">{err}</p> : <p className="adm-vide">Chargement du tableau de bord…</p>}
    </div>
  );

  const { site, courrier, commercial, agenda, proformas } = t;
  const vigilance = [
    { n: site.en_retard, label: 'demande(s) du site sans réponse depuis plus de 24 h', href: admin ? '/admin/?vue=demandes' : undefined, icon: Inbox },
    { n: courrier.en_retard, label: 'courrier(s) arrivé(s) dont l’échéance est dépassée', href: '/secretariat/?vue=arrivee', icon: Stamp },
    { n: commercial.retard, label: 'relance(s) commerciale(s) en retard', href: '/secretariat/?vue=com-suivi', icon: Handshake },
    { n: agenda.en_retard, label: 'tâche(s) de l’agenda en retard', agenda: true, icon: CalendarCheck },
    { n: agenda.bloque, label: 'tâche(s) bloquée(s) dans l’agenda', agenda: true, icon: CalendarCheck },
  ].filter((v) => v.n > 0);
  const maxSem = Math.max(1, ...site.semaines.map((s) => s.n));
  const totalCom = Object.values(commercial.statuts).reduce((a, b) => a + b, 0);

  return (
    <div className="tdb">
      <Entete charge={charge} actualiser={charger} genere={t.genere_le} />

      {/* Points de vigilance */}
      {vigilance.length ? (
        <section className="adm-carte adm-carte--alerte tdb-vigilance">
          <h2><AlertTriangle aria-hidden="true" /> À surveiller aujourd’hui</h2>
          <ul>
            {vigilance.map((v) => {
              const Icon = v.icon;
              const contenu = <><Icon aria-hidden="true" /><strong>{v.n}</strong><span>{v.label}</span><ArrowRight aria-hidden="true" className="tdb-fleche" /></>;
              return <li key={v.label}>{v.agenda
                ? <button type="button" onClick={() => ouvrirAgenda(AGENDA)}>{contenu}</button>
                : v.href ? <a href={v.href}>{contenu}</a> : <div>{contenu}</div>}</li>;
            })}
          </ul>
        </section>
      ) : (
        <p className="tdb-ok">Rien en retard aujourd’hui : demandes, courriers, relances et tâches sont à jour.</p>
      )}

      {/* Chiffres clés */}
      <div className="tdb-kpis">
        <Kpi label="Demandes en cours" valeur={site.actives} sous={`${site.nouvelles} nouvelle(s) · ${site.mois} ce mois-ci`} ton={site.en_retard ? 'bordeaux' : 'navy'} />
        <Kpi label="Inscriptions confirmées" valeur={site.confirmees} sous={`${site.participants} participant(s) estimé(s)`} ton="succes" />
        <Kpi label="Courrier à traiter" valeur={courrier.a_traiter + courrier.en_cours} sous={`${courrier.urgents} urgent(s) · ${courrier.echeance_3j} échéance(s) sous 3 j`} ton={courrier.en_retard ? 'bordeaux' : 'navy'} />
        <Kpi label="Partenaires suivis" valeur={commercial.actifs} sous={`${commercial.semaine} relance(s) cette semaine · ${commercial.gagnes} gagné(s)`} ton={commercial.retard ? 'bordeaux' : 'navy'} />
        <Kpi label="Tâches ouvertes" valeur={agenda.a_faire + agenda.en_cours + agenda.bloque} sous={`${agenda.semaine} échéance(s) sous 7 j · ${agenda.terminees_30j} terminée(s) en 30 j`} ton={agenda.en_retard ? 'bordeaux' : 'navy'} />
      </div>

      <div className="adm-grille-2">
        {/* Secrétariat */}
        <section className="adm-carte">
          <Tete icon={Stamp} titre="Secrétariat · courrier" href="/secretariat/?vue=tableau" />
          <div className="tdb-mini">
            <span className={courrier.en_retard ? 'is-alerte' : ''}><strong>{courrier.en_retard}</strong> en retard</span>
            <span><strong>{courrier.a_traiter}</strong> à traiter</span>
            <span><strong>{courrier.en_cours}</strong> en cours</span>
            <span><strong>{courrier.departs_a_envoyer}</strong> départ(s) à envoyer</span>
          </div>
          <p className="adm-sous">Ce mois-ci : {courrier.arrivees_mois} courrier(s) arrivé(s), {courrier.departs_mois} départ(s).</p>
          <h3 className="tdb-h3">Courriers prioritaires</h3>
          {courrier.prioritaires.length ? (
            <ul className="tdb-liste">
              {courrier.prioritaires.map((c) => { const e = echeanceTexte(t.aujourdhui, c.echeance); return (
                <li key={c.id}>
                  <span><strong>{c.objet || 'Sans objet'}</strong><small>{[c.reference, c.expediteur, c.affecte_a && `pour ${c.affecte_a}`].filter(Boolean).join(' · ')}</small></span>
                  <span className="tdb-badges">{c.urgent && <span className="adm-badge adm-badge--alerte">Urgent</span>}<span className={`adm-badge adm-badge--${e.ton}`}>{e.t}</span><span className={`adm-badge adm-badge--${statutCourrier(c.statut).ton}`}>{statutCourrier(c.statut).label}</span></span>
                </li>
              ); })}
            </ul>
          ) : <p className="adm-vide">Aucun courrier urgent ou à échéance proche.</p>}
        </section>

        {/* Agenda */}
        <section className="adm-carte">
          <Tete icon={CalendarCheck} titre="Agenda de l’équipe" onClick={() => ouvrirAgenda(AGENDA)} />
          <div className="tdb-mini">
            <span className={agenda.en_retard ? 'is-alerte' : ''}><strong>{agenda.en_retard}</strong> en retard</span>
            <span><strong>{agenda.a_faire}</strong> à faire</span>
            <span><strong>{agenda.en_cours}</strong> en cours</span>
            <span className={agenda.bloque ? 'is-alerte' : ''}><strong>{agenda.bloque}</strong> bloquée(s)</span>
          </div>
          <h3 className="tdb-h3">Tâches à suivre</h3>
          {agenda.prioritaires.length ? (
            <ul className="tdb-liste">
              {agenda.prioritaires.map((x) => { const e = echeanceTexte(t.aujourdhui, x.echeance); const s = STATUT_TACHE[x.statut] ?? { label: x.statut, ton: 'neutre' }; return (
                <li key={x.numero}>
                  <span><strong>N° {x.numero} · {x.intitule}</strong><small>{x.pour ? `Pour ${x.pour}` : 'Non attribuée'}</small></span>
                  <span className="tdb-badges">{x.priorite === 'haute' && <span className="adm-badge adm-badge--alerte">Haute</span>}<span className={`adm-badge adm-badge--${e.ton}`}>{e.t}</span><span className={`adm-badge adm-badge--${s.ton}`}>{s.label}</span></span>
                </li>
              ); })}
            </ul>
          ) : <p className="adm-vide">Aucune tâche urgente, bloquée ou à échéance proche.</p>}
        </section>
        {/* Service commercial */}
        <section className="adm-carte">
          <Tete icon={Handshake} titre="Service commercial" href="/secretariat/?vue=com-tableau" />
          <div className="tdb-mini">
            <span className={commercial.retard ? 'is-alerte' : ''}><strong>{commercial.retard}</strong> relance(s) en retard</span>
            <span><strong>{commercial.semaine}</strong> cette semaine</span>
            <span><strong>{commercial.haute}</strong> priorité haute</span>
            <span><strong>{commercial.organisations}</strong> organisation(s)</span>
          </div>
          <h3 className="tdb-h3">Où en sont les partenaires</h3>
          <Barres lignes={STATUTS_COM.map((s) => [s, commercial.statuts[s] ?? 0] as [string, number]).filter(([, n]) => n > 0)} total={totalCom} />
          <h3 className="tdb-h3">Relances des 7 prochains jours</h3>
          {commercial.relances.length ? (
            <ul className="tdb-liste">
              {commercial.relances.map((r) => { const e = echeanceTexte(t.aujourdhui, r.date_relance); return (
                <li key={r.id}>
                  <span><strong>{r.organisation || r.contact || 'Sans nom'}</strong><small>{[r.contact && r.organisation ? r.contact : null, r.pays, r.action].filter(Boolean).join(' · ') || r.statut}</small></span>
                  <span className="tdb-badges">{r.priorite === 'Haute' && <span className="adm-badge adm-badge--alerte">Haute</span>}<span className={`adm-badge adm-badge--${e.ton}`}>{e.t}</span></span>
                </li>
              ); })}
            </ul>
          ) : <p className="adm-vide">Aucune relance prévue dans les 7 jours.</p>}
        </section>

        {/* Site et inscriptions */}
        <section className="adm-carte">
          <Tete icon={Globe} titre="Site et inscriptions" href={admin ? '/admin/' : undefined} />
          <p className="adm-sous">Demandes reçues par semaine (12 dernières semaines)</p>
          <div className="adm-barres tdb-semaines" role="img" aria-label={`Demandes par semaine : ${site.semaines.map((s) => s.n).join(', ')}`}>
            {site.semaines.map(({ debut, n }) => (
              <div key={debut} className="adm-barre" title={`Semaine du ${new Date(debut).toLocaleDateString('fr-FR')} : ${n}`}>
                <span className="adm-barre__val">{n || ''}</span>
                <span className="adm-barre__b" style={{ height: `${(n / maxSem) * 100}%` }} />
                <span className="adm-barre__j">{new Date(debut).getDate()}/{new Date(debut).getMonth() + 1}</span>
              </div>
            ))}
          </div>
          <div className="tdb-mini">
            <span><strong>{site.en_cours}</strong> en discussion</span>
            <span><strong>{site.messages}</strong> message(s) de contact</span>
            <span><strong>{proformas.envoyee}</strong> proforma(s) envoyée(s)</span>
            <span><strong>{proformas.acceptee}</strong> acceptée(s)</span>
          </div>
          <h3 className="tdb-h3">Dernières demandes</h3>
          {site.dernieres.length ? (
            <ul className="tdb-liste">
              {site.dernieres.map((d) => { const s = statutInfo(d.statut as Statut); return (
                <li key={d.numero}><span><strong>{d.organisation}</strong><small>{d.numero}{d.pays ? ` · ${d.pays}` : ''} · {date(d.created_at)}</small></span><span className={`adm-badge adm-badge--${s.ton}`}>{s.label}</span></li>
              ); })}
            </ul>
          ) : <p className="adm-vide">Aucune demande pour l’instant.</p>}
          {site.pays.length > 0 && <>
            <h3 className="tdb-h3">Pays des demandes</h3>
            <Barres lignes={site.pays.map((p) => [p.pays, p.n])} total={site.actives} />
          </>}
        </section>

      </div>

      <p className="tdb-pied"><FileText aria-hidden="true" /> Vue d’ensemble en lecture seule. Pour agir, ouvrez l’espace concerné.</p>
    </div>
  );
}

function Entete({ charge, actualiser, genere }: { charge: boolean; actualiser: () => void; genere?: string }) {
  const jour = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <div className="tdb-entete">
      <div><h1 className="ptl-h1">Tableau de bord</h1><p className="adm-sous">{jour.charAt(0).toUpperCase() + jour.slice(1)}{genere ? ` · mis à jour à ${new Date(genere).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : ''}</p></div>
      <button type="button" className="adm-btn adm-btn--clair" onClick={actualiser} disabled={charge}><RefreshCw aria-hidden="true" className={charge ? 'tdb-tourne' : ''} /> Actualiser</button>
    </div>
  );
}

function Tete({ icon: Icon, titre, href, onClick }: { icon: typeof Globe; titre: string; href?: string; onClick?: () => void }) {
  return (
    <div className="adm-carte__tete tdb-tete">
      <h2><span className="tdb-tete__icone"><Icon aria-hidden="true" /></span> {titre}</h2>
      {href && <a className="adm-lien" href={href}>Ouvrir <ArrowRight aria-hidden="true" /></a>}
      {onClick && <button type="button" className="adm-lien" onClick={onClick}>Ouvrir <ArrowRight aria-hidden="true" /></button>}
    </div>
  );
}

function Kpi({ label, valeur, sous, ton }: { label: string; valeur: number; sous: string; ton: string }) {
  return <div className={`adm-kpi adm-kpi--${ton}`}><strong>{valeur}</strong><span className="adm-kpi__label">{label}</span><small>{sous}</small></div>;
}

function Barres({ lignes, total }: { lignes: [string, number][]; total: number }) {
  if (!lignes.length || !total) return <p className="adm-vide">Pas encore de données.</p>;
  return (
    <ul className="adm-hbarres">
      {lignes.map(([k, n]) => <li key={k}><span className="adm-hbarres__l">{k}</span><strong>{n}</strong><span className="adm-hbarres__t"><span style={{ width: `${(n / total) * 100}%` }} /></span></li>)}
    </ul>
  );
}
