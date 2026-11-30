import { Inbox, AlertTriangle, CheckCircle2, Users, MessageSquare, Clock, Mail, Download, ArrowRight } from 'lucide-react';
import type { Donnees, Vue } from '../AdminApp';
import { STATUTS, ACTIONS, formuleDe, enRetard, ilYa, statutInfo } from '../donnees';

export function TableauDeBord({ data, aller, charge }: { data: Donnees; aller: (v: Vue, id?: number | null) => void; charge: boolean }) {
  const actives = data.demandes.filter((d) => !d.archivee);
  const nouvelles = actives.filter((d) => d.statut === 'nouvelle');
  const retard = actives.filter(enRetard);
  const confirmees = actives.filter((d) => d.statut === 'confirmee' || d.statut === 'payee');
  const participants = actives.reduce((s, d) => s + (d.nb_participants_estime ?? d.participants.length ?? 0), 0);
  const messages = data.messages.filter((m) => !m.archive);

  // 14 derniers jours
  const jours = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 13 + i); return d; });
  const parJour = jours.map((j) => ({ j, n: data.demandes.filter((d) => { const c = new Date(d.created_at); c.setHours(0, 0, 0, 0); return c.getTime() === j.getTime(); }).length }));
  const max = Math.max(1, ...parJour.map((x) => x.n));

  const compter = (cles: string[]) => {
    const m = new Map<string, number>();
    cles.forEach((c) => m.set(c, (m.get(c) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };
  const pays = compter(actives.map((d) => d.pays?.trim() || 'Non précisé')).slice(0, 6);
  const formules = compter(actives.map(formuleDe));
  const codes = compter(actives.flatMap((d) => d.inscription_items.map((i) => i.code))).slice(0, 8);

  const cartes = [
    { label: 'Demandes', valeur: actives.length, sous: `${data.demandes.length - actives.length} archivée(s)`, icon: Inbox, ton: 'navy', go: () => aller('demandes') },
    { label: 'À traiter', valeur: nouvelles.length, sous: 'statut « Nouvelle »', icon: Clock, ton: 'bordeaux', go: () => aller('demandes') },
    { label: 'En retard (> 24 h)', valeur: retard.length, sous: 'délai annoncé dépassé', icon: AlertTriangle, ton: retard.length ? 'alerte' : 'gris', go: () => aller('demandes') },
    { label: 'Confirmées', valeur: confirmees.length, sous: 'inscriptions validées', icon: CheckCircle2, ton: 'succes', go: () => aller('demandes') },
    { label: 'Participants', valeur: participants, sous: 'estimés, toutes demandes', icon: Users, ton: 'navy' },
    { label: 'Messages', valeur: messages.length, sous: 'formulaire de contact', icon: MessageSquare, ton: 'navy', go: () => aller('messages') },
  ];

  return (
    <div className="adm-pile">
      <div className="adm-actions-rapides">
        <button type="button" className="adm-btn adm-btn--primaire" onClick={() => aller('demandes')}><Inbox aria-hidden="true" /> Traiter les demandes</button>
        <button type="button" className="adm-btn adm-btn--clair" onClick={() => aller('email')}><Mail aria-hidden="true" /> Envoyer un e-mail</button>
        <button type="button" className="adm-btn adm-btn--clair" onClick={() => aller('exports')}><Download aria-hidden="true" /> Exporter</button>
      </div>

      <div className="adm-kpis">
        {cartes.map(({ label, valeur, sous, icon: Icon, ton, go }) => {
          const Tag = go ? 'button' : 'div';
          return (
            <Tag key={label} type={go ? 'button' : undefined} className={`adm-kpi adm-kpi--${ton}`} onClick={go}>
              <span className="adm-kpi__icon"><Icon aria-hidden="true" /></span>
              <strong>{charge ? valeur : '…'}</strong><span className="adm-kpi__label">{label}</span><small>{sous}</small>
            </Tag>
          );
        })}
      </div>

      {retard.length > 0 && (
        <div className="adm-carte adm-carte--alerte">
          <h2><AlertTriangle aria-hidden="true" /> {retard.length} demande{retard.length > 1 ? 's' : ''} sans réponse depuis plus de 24 h</h2>
          <ul className="adm-liste">
            {retard.slice(0, 5).map((d) => (
              <li key={d.id}><button type="button" onClick={() => aller('demandes', d.id)}><strong>{d.numero}</strong> · {d.organisation} <span>{ilYa(d.created_at)}</span><ArrowRight aria-hidden="true" /></button></li>
            ))}
          </ul>
        </div>
      )}

      <div className="adm-grille-2">
        <section className="adm-carte">
          <h2>Demandes par jour</h2><p className="adm-sous">14 derniers jours</p>
          <div className="adm-barres" role="img" aria-label={`Demandes par jour : ${parJour.map((x) => x.n).join(', ')}`}>
            {parJour.map(({ j, n }) => (
              <div key={j.toISOString()} className="adm-barre" title={`${j.toLocaleDateString('fr-FR')} : ${n}`}>
                <span className="adm-barre__val">{n || ''}</span>
                <span className="adm-barre__b" style={{ height: `${(n / max) * 100}%` }} />
                <span className="adm-barre__j">{j.getDate()}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="adm-carte">
          <h2>Par statut</h2><p className="adm-sous">Demandes non archivées</p>
          <Barres lignes={STATUTS.map((s) => [s.label, actives.filter((d) => d.statut === s.k).length] as [string, number])} total={actives.length} />
        </section>
      </div>

      <div className="adm-grille-3">
        <section className="adm-carte"><h2>Par formule</h2><Barres lignes={formules} total={actives.length} /></section>
        <section className="adm-carte"><h2>Top pays</h2><Barres lignes={pays} total={actives.length} /></section>
        <section className="adm-carte"><h2>Formations demandées</h2>{codes.length ? <Barres lignes={codes} total={Math.max(...codes.map((c) => c[1]))} /> : <p className="adm-vide">Aucune formation demandée pour l’instant.</p>}</section>
      </div>

      <div className="adm-grille-2">
        <section className="adm-carte">
          <div className="adm-carte__tete"><h2>Dernières demandes</h2><button type="button" className="adm-lien" onClick={() => aller('demandes')}>Tout voir</button></div>
          {actives.length === 0 ? <p className="adm-vide">Aucune demande.</p> : (
            <ul className="adm-liste">
              {actives.slice(0, 6).map((d) => {
                const s = statutInfo(d.statut);
                return <li key={d.id}><button type="button" onClick={() => aller('demandes', d.id)}><strong>{d.numero}</strong> · {d.organisation}<span className={`adm-badge adm-badge--${s.ton}`}>{s.label}</span></button></li>;
              })}
            </ul>
          )}
        </section>
        <section className="adm-carte">
          <div className="adm-carte__tete"><h2>Activité récente</h2><button type="button" className="adm-lien" onClick={() => aller('journal')}>Journal complet</button></div>
          {data.journal.length === 0 ? <p className="adm-vide">Aucune activité enregistrée.</p> : (
            <ul className="adm-fil">
              {data.journal.slice(0, 7).map((e) => <li key={e.id}><strong>{ACTIONS[e.action] ?? e.action}</strong> {e.cible && <>· {e.cible}</>}<span>{e.acteur === 'site' ? 'site' : e.acteur} · {ilYa(e.created_at)}</span></li>)}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Barres({ lignes, total }: { lignes: [string, number][]; total: number }) {
  if (!lignes.length || !total) return <p className="adm-vide">Pas encore de données.</p>;
  return (
    <ul className="adm-hbarres">
      {lignes.map(([k, n]) => (
        <li key={k}><span className="adm-hbarres__l">{k}</span><strong>{n}</strong><span className="adm-hbarres__t"><span style={{ width: `${(n / total) * 100}%` }} /></span></li>
      ))}
    </ul>
  );
}
