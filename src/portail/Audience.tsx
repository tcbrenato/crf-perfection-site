import { useCallback, useEffect, useState } from 'react';
import { Eye, Users, Globe2, MonitorSmartphone, RefreshCw } from 'lucide-react';
import { rpc } from '@/admin/session';

/** Audience du site public : visiteurs par pays, pages, sources, appareils.
 *  Données de la mesure maison (sans cookie, adresse IP jamais enregistrée).
 *  Réservé aux administrateurs et à la Direction Générale (règle est_direction() dans la base). */

interface Ligne { cle: string; visiteurs?: number; pages?: number }
interface Stats {
  jours: number; pages_vues: number; visiteurs: number; pays_nb: number;
  par_jour: { jour: string; pages: number; visiteurs: number }[];
  pays: Ligne[]; pages: Ligne[]; sources: Ligne[]; appareils: Ligne[]; navigateurs: Ligne[]; systemes: Ligne[]; langues: Ligne[];
  dernieres: { date: string; chemin: string; pays: string | null; source: string | null; appareil: string | null }[];
}

const PERIODES = [{ n: 1, label: 'Aujourd’hui' }, { n: 7, label: '7 jours' }, { n: 30, label: '30 jours' }, { n: 90, label: '3 mois' }, { n: 365, label: '12 mois' }];
const noms = typeof Intl !== 'undefined' && 'DisplayNames' in Intl ? new Intl.DisplayNames(['fr'], { type: 'region' }) : null;
const nomPays = (c: string | null) => {
  if (!c || c === '??') return 'Inconnu';
  try { return noms?.of(c) ?? c; } catch { return c; }
};
const drapeau = (c: string | null) => (c && /^[A-Z]{2}$/.test(c) ? String.fromCodePoint(...[...c].map((x) => 0x1f1a5 + x.charCodeAt(0))) : '🌐');
const APPAREILS: Record<string, string> = { ordinateur: 'Ordinateur', mobile: 'Téléphone', tablette: 'Tablette', inconnu: 'Inconnu' };
const nombre = (n: number) => n.toLocaleString('fr-FR').replace(/[  ]/g, ' ');
const dateHeure = (d: string) => new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Porto-Novo' });
const jourCourt = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });

/** Liste avec barre de proportion. */
function Barres({ titre, lignes, valeur, libelle, vide = 'Pas encore de données.' }: { titre: string; lignes: Ligne[]; valeur: 'visiteurs' | 'pages'; libelle: (l: Ligne) => string; vide?: string }) {
  const max = Math.max(1, ...lignes.map((l) => l[valeur] ?? 0));
  return (
    <section className="adm-carte aud-bloc">
      <h2>{titre}</h2>
      {lignes.length === 0 ? <p className="adm-vide">{vide}</p> : (
        <ol className="aud-barres">
          {lignes.map((l) => (
            <li key={l.cle}>
              <span className="aud-barres__nom" title={libelle(l)}>{libelle(l)}</span>
              <span className="aud-barres__val">{nombre(l[valeur] ?? 0)}</span>
              <span className="aud-barres__jauge" aria-hidden="true"><i style={{ width: `${((l[valeur] ?? 0) / max) * 100}%` }} /></span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/** Courbe des visiteurs par jour (barres verticales, sans bibliothèque). */
function Courbe({ jours }: { jours: Stats['par_jour'] }) {
  const max = Math.max(1, ...jours.map((j) => j.visiteurs));
  const pas = Math.max(1, Math.ceil(jours.length / 10));
  return (
    <section className="adm-carte aud-bloc aud-courbe">
      <h2>Visiteurs par jour</h2>
      <div className="aud-courbe__zone" role="img" aria-label="Nombre de visiteurs par jour">
        {jours.map((j, i) => (
          <div key={j.jour} className="aud-courbe__col" title={`${jourCourt(j.jour)} : ${j.visiteurs} visiteur${j.visiteurs > 1 ? 's' : ''}, ${j.pages} page${j.pages > 1 ? 's' : ''}`}>
            <i style={{ height: `${(j.visiteurs / max) * 100}%` }} />
            <small>{i % pas === 0 ? jourCourt(j.jour) : ''}</small>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Audience() {
  const [jours, setJours] = useState(30);
  const [s, setS] = useState<Stats | null>(null);
  const [erreur, setErreur] = useState('');
  const [charge, setCharge] = useState(false);

  const charger = useCallback(async () => {
    setCharge(true); setErreur('');
    try { setS(await rpc<Stats>('audience_stats', { p_jours: jours })); }
    catch { setErreur('Statistiques indisponibles : reconnectez-vous ou réessayez.'); }
    finally { setCharge(false); }
  }, [jours]);
  useEffect(() => { charger(); }, [charger]);

  const kpis = [
    { label: 'Visiteurs', valeur: s?.visiteurs, icon: Users, ton: 'info' },
    { label: 'Pages vues', valeur: s?.pages_vues, icon: Eye, ton: 'succes' },
    { label: 'Pays', valeur: s?.pays_nb, icon: Globe2, ton: 'attente' },
    { label: 'Pages par visiteur', valeur: s && s.visiteurs ? Math.round((s.pages_vues / s.visiteurs) * 10) / 10 : 0, icon: MonitorSmartphone, ton: 'neutre' },
  ];

  return (
    <div className="aud">
      <div className="aud-barre">
        <div className="aud-periodes" role="group" aria-label="Période">
          {PERIODES.map((p) => (
            <button key={p.n} type="button" className={`adm-btn ${jours === p.n ? 'adm-btn--primaire' : 'adm-btn--clair'}`} aria-pressed={jours === p.n} onClick={() => setJours(p.n)}>{p.label}</button>
          ))}
        </div>
        <button type="button" className="adm-btn adm-btn--clair" onClick={charger} disabled={charge}><RefreshCw aria-hidden="true" className={charge ? 'adm-tourne' : ''} /> Actualiser</button>
      </div>
      {erreur && <p className="adm-erreur" role="alert">{erreur}</p>}

      <div className="adm-kpis aud-kpis">
        {kpis.map(({ label, valeur, icon: Icon, ton }) => (
          <div key={label} className={`adm-kpi adm-kpi--${ton}`}>
            <span className="adm-kpi__icon"><Icon aria-hidden="true" /></span>
            <strong>{s ? nombre(Number(valeur ?? 0)) : '…'}</strong><span className="adm-kpi__label">{label}</span>
          </div>
        ))}
      </div>

      {s && <>
        {s.par_jour.length > 1 && <Courbe jours={s.par_jour} />}
        <div className="adm-grille-2 aud-grille">
          <Barres titre="Pays des visiteurs" lignes={s.pays} valeur="visiteurs" libelle={(l) => `${drapeau(l.cle)} ${nomPays(l.cle)}`} />
          <Barres titre="Pages les plus vues" lignes={s.pages} valeur="pages" libelle={(l) => l.cle} />
          <Barres titre="D’où viennent les visiteurs" lignes={s.sources} valeur="visiteurs" libelle={(l) => l.cle} />
          <Barres titre="Appareils" lignes={s.appareils} valeur="visiteurs" libelle={(l) => APPAREILS[l.cle] ?? l.cle} />
          <Barres titre="Navigateurs" lignes={s.navigateurs} valeur="visiteurs" libelle={(l) => l.cle} />
          <Barres titre="Systèmes" lignes={s.systemes} valeur="visiteurs" libelle={(l) => l.cle} />
        </div>

        <section className="adm-carte aud-bloc">
          <h2>Dernières pages vues</h2>
          {s.dernieres.length === 0 ? <p className="adm-vide">Aucune visite enregistrée pour l’instant.</p> : (
            <div className="adm-table">
              <table>
                <thead><tr><th>Date</th><th>Page</th><th>Pays</th><th>Source</th><th>Appareil</th></tr></thead>
                <tbody>{s.dernieres.map((d, i) => (
                  <tr key={i} className="sans-lien">
                    <td>{dateHeure(d.date)}</td><td>{d.chemin}</td><td>{drapeau(d.pays)} {nomPays(d.pays)}</td>
                    <td>{d.source ?? 'Accès direct'}</td><td>{APPAREILS[d.appareil ?? 'inconnu'] ?? d.appareil}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </section>
        <p className="aud-note">
          Mesure faite par le site lui-même, sans cookie ni outil tiers. L’adresse IP sert seulement à déterminer le pays, puis elle est oubliée.
          Les robots, l’équipe connectée et les visiteurs qui refusent le suivi (« Ne pas me pister ») ne sont pas comptés.
          Un visiteur est compté une fois par jour. Pays : base IP to Country Lite de DB-IP.
        </p>
      </>}
    </div>
  );
}
