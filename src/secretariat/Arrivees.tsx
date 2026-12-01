import { useEffect, useMemo, useState } from 'react';
import { Search, Plus, Save, ChevronLeft, Inbox, Reply, Trash2, AlertTriangle, FileDown, Paperclip } from 'lucide-react';
import { db, rpc, fichiers, telechargerCsv, sessionCourante } from '@/admin/session';
import { dateCourte } from '@/admin/donnees';
import { formatReference, type Courrier } from '@/admin/courrier/modele';
import { STATUTS_ARRIVEE, statutCourrier, enRetard, echeanceProche, aujourdhui, Dossiers, PieceJointe, Suivi, type Ligne } from './commun';

type Fiche = Partial<Ligne>;
const vierge = (): Fiche => ({ sens: 'arrivee' as const, date_reception: aujourdhui(), date_courrier: aujourdhui(), objet: '', priorite: 'normale', statut: 'a_traiter', cachet: false, corps: '' });

export function Arrivees({ liste, recharger, parametres, ouvrirId, repondre }: {
  liste: Ligne[]; recharger: () => Promise<void>; parametres: Record<string, string>; ouvrirId?: number | null; repondre: (c: Ligne) => void;
}) {
  const [fiche, setFiche] = useState<Fiche | null>(null);
  const [q, setQ] = useState('');
  const [statut, setStatut] = useState('');
  const [dossier, setDossier] = useState('');
  const [retardSeul, setRetardSeul] = useState(false);
  const [annee, setAnnee] = useState(String(new Date().getFullYear()));
  useEffect(() => { if (ouvrirId) { const c = liste.find((x) => x.id === ouvrirId); if (c) setFiche(c); } }, [ouvrirId]); // eslint-disable-line react-hooks/exhaustive-deps

  const arrivees = liste.filter((c) => c.sens === 'arrivee');
  const annees = [...new Set([String(new Date().getFullYear()), ...arrivees.map((c) => String(c.annee))])].sort().reverse();
  const dossiers = [...new Set(arrivees.map((c) => c.dossier).filter(Boolean) as string[])].sort();
  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const filtres = useMemo(() => arrivees.filter((c) => (!annee || String(c.annee) === annee) && (!statut || c.statut === statut) && (!dossier || c.dossier === dossier) && (!retardSeul || enRetard(c))
    && (!q || norm([c.reference, c.objet, c.expediteur, c.expediteur_nom, c.v_reference, c.mots_cles, c.affecte_a].join(' ')).includes(norm(q)))), [arrivees, q, statut, annee, dossier, retardSeul]); // eslint-disable-line react-hooks/exhaustive-deps

  const exporter = () => telechargerCsv([
    ['N° d’arrivée', 'Reçu le', 'Date du courrier', 'Expéditeur', 'Signataire', 'Réf. expéditeur', 'Objet', 'Dossier', 'Affecté à', 'Échéance', 'Priorité', 'Statut'],
    ...filtres.map((c) => [c.reference, c.date_reception ? dateCourte(c.date_reception) : '', dateCourte(c.date_courrier), c.expediteur, c.expediteur_nom, c.v_reference, c.objet, c.dossier, c.affecte_a, c.echeance ? dateCourte(c.echeance) : '', c.priorite === 'urgente' ? 'Urgent' : 'Normal', statutCourrier(c.statut).label]),
  ], `registre-arrivee-${annee || 'tous'}.csv`);

  if (fiche) return <FicheArrivee f0={fiche} liste={liste} parametres={parametres} repondre={repondre} fermer={() => { setFiche(null); recharger(); }} />;

  return (
    <div className="adm-pile">
      <div className="adm-actions-rapides">
        <button type="button" className="adm-btn adm-btn--primaire" onClick={() => setFiche(vierge())}><Plus aria-hidden="true" /> Enregistrer un courrier reçu</button>
        <button type="button" className="adm-btn adm-btn--clair" onClick={exporter} disabled={!filtres.length}><FileDown aria-hidden="true" /> Registre arrivée (CSV)</button>
      </div>
      <div className="adm-kpis adm-kpis--petits">
        {(Object.keys(STATUTS_ARRIVEE) as (keyof typeof STATUTS_ARRIVEE)[]).map((k) => (
          <button key={k} type="button" className={`adm-kpi adm-kpi--${k === 'a_traiter' ? 'bordeaux' : 'navy'}`} onClick={() => setStatut(statut === k ? '' : k)} aria-pressed={statut === k}>
            <strong>{arrivees.filter((c) => c.statut === k && (!annee || String(c.annee) === annee)).length}</strong><span className="adm-kpi__label">{STATUTS_ARRIVEE[k].label}</span>
          </button>
        ))}
        <button type="button" className={`adm-kpi adm-kpi--${arrivees.some(enRetard) ? 'alerte' : 'gris'}`} onClick={() => setRetardSeul(!retardSeul)} aria-pressed={retardSeul}>
          <strong>{arrivees.filter(enRetard).length}</strong><span className="adm-kpi__label">Échéance dépassée</span>
        </button>
      </div>
      <div className="adm-filtres">
        <label className="adm-recherche"><Search aria-hidden="true" /><input type="search" placeholder="N°, expéditeur, objet, mot-clé, service…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" /></label>
        <select aria-label="Année" value={annee} onChange={(e) => setAnnee(e.target.value)}><option value="">Toutes les années</option>{annees.map((a) => <option key={a}>{a}</option>)}</select>
        <select aria-label="Dossier" value={dossier} onChange={(e) => setDossier(e.target.value)}><option value="">Tous les dossiers</option>{dossiers.map((d) => <option key={d}>{d}</option>)}</select>
        <select aria-label="Statut" value={statut} onChange={(e) => setStatut(e.target.value)}><option value="">Tous les statuts</option>{Object.entries(STATUTS_ARRIVEE).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}</select>
      </div>
      <div className="adm-table">
        <table>
          <thead><tr><th>N° d’arrivée</th><th>Reçu le</th><th>Expéditeur</th><th>Objet</th><th>Affecté à · échéance</th><th>Statut</th></tr></thead>
          <tbody>{filtres.map((c) => { const s = statutCourrier(c.statut); return (
            <tr key={c.id} onClick={() => setFiche(c)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setFiche(c)}>
              <td><strong>{c.reference || '—'}</strong>{c.priorite === 'urgente' && <span className="adm-badge adm-badge--alerte">Urgent</span>}</td>
              <td>{c.date_reception ? dateCourte(c.date_reception) : '—'}</td>
              <td><strong>{c.expediteur || '—'}</strong><small>{c.expediteur_nom}</small></td>
              <td>{c.objet || <small>Sans objet</small>}{c.fichier_path && <small><Paperclip className="sec-ico" aria-hidden="true" /> {c.fichier_nom}</small>}</td>
              <td>{c.affecte_a ?? <small>—</small>}{c.echeance && <small className={enRetard(c) ? 'sec-retard' : echeanceProche(c) ? 'sec-proche' : ''}>{enRetard(c) && <AlertTriangle className="sec-ico" aria-hidden="true" />} au {dateCourte(c.echeance)}</small>}</td>
              <td><span className={`adm-badge adm-badge--${s.ton}`}>{s.label}</span></td>
            </tr>
          ); })}</tbody>
        </table>
        {!filtres.length && <div className="adm-vide adm-vide--grand"><Inbox aria-hidden="true" /><p>{arrivees.length ? 'Aucun courrier ne correspond.' : 'Aucun courrier reçu enregistré. Cliquez sur « Enregistrer un courrier reçu » : un numéro d’arrivée est attribué automatiquement.'}</p></div>}
      </div>
    </div>
  );
}

function FicheArrivee({ f0, liste, parametres, repondre, fermer }: { f0: Fiche; liste: Ligne[]; parametres: Record<string, string>; repondre: (c: Ligne) => void; fermer: () => void }) {
  const [f, setF] = useState<Fiche>(f0);
  const [modifie, setModifie] = useState(!f0.id);
  const [msg, setMsg] = useState('');
  const [occupe, setOccupe] = useState(false);
  const maj = (x: Partial<Fiche>) => { setF((v) => ({ ...v, ...x })); setModifie(true); };
  const t = (k: keyof Fiche) => ((f[k] as string | null | undefined) ?? '');
  const reponses = f.id ? liste.filter((x) => x.reponse_a === f.id) : [];

  const enregistrer = async (extra: Partial<Fiche> = {}) => {
    setOccupe(true); setMsg('');
    try {
      const x = { ...f, ...extra };
      if (!x.expediteur?.trim() || !x.objet?.trim()) throw new Error('L’expéditeur et l’objet sont obligatoires.');
      const champs = {
        sens: 'arrivee', date_reception: x.date_reception || null, date_courrier: x.date_courrier || aujourdhui(), expediteur: x.expediteur?.trim() || null, expediteur_nom: x.expediteur_nom?.trim() || null,
        v_reference: x.v_reference?.trim() || null, objet: x.objet?.trim() ?? '', dossier: x.dossier?.trim() || null, mots_cles: x.mots_cles?.trim() || null,
        priorite: x.priorite ?? 'normale', affecte_a: x.affecte_a?.trim() || null, echeance: x.echeance || null, statut: x.statut ?? 'a_traiter', cachet: false,
        updated_at: new Date().toISOString(),
      };
      if (x.id) await db.patch(`courriers?id=eq.${x.id}`, champs);
      else {
        const r = await db.insert<Ligne>('courriers', { ...champs, auteur: sessionCourante()?.email ?? null });
        const n = await rpc<number>('courrier_numeroter', { p_id: r.id });
        const reference = formatReference(parametres.courrier_format_arrivee || 'A-{n}/{annee}', n, r.annee);
        await db.patch(`courriers?id=eq.${r.id}`, { reference });
        Object.assign(x, { id: r.id, annee: r.annee, chrono: n, reference, created_at: r.created_at });
      }
      setF(x as Fiche); setModifie(false);
      setMsg(f.id ? 'Enregistré.' : `Courrier enregistré sous le n° ${(x as Ligne).reference}. Vous pouvez maintenant joindre le scan.`);
    } catch (e) { setMsg((e as Error).message); } finally { setOccupe(false); }
  };
  const supprimer = async () => {
    if (!f.id || !window.confirm('Supprimer définitivement ce courrier reçu ?')) return;
    if (f.fichier_path) await fichiers.supprimer(f.fichier_path);
    await db.del(`courriers?id=eq.${f.id}`); fermer();
  };
  const champ = (k: keyof Fiche, label: string, o: { type?: string; ph?: string; liste?: string } = {}) => (
    <label className="adm-champ"><span>{label}</span><input type={o.type ?? 'text'} list={o.liste} value={t(k)} placeholder={o.ph} onChange={(e) => maj({ [k]: e.target.value } as Partial<Fiche>)} /></label>
  );
  const st = statutCourrier(f.statut ?? 'a_traiter');

  return (
    <div className="adm-pile adm-editeur">
      <div className="adm-carte adm-editeur__tete">
        <button type="button" className="adm-btn adm-btn--clair" onClick={() => (!modifie || window.confirm('Quitter sans enregistrer ?')) && fermer()}><ChevronLeft aria-hidden="true" /> Courrier arrivée</button>
        <div><h2>{f.objet || 'Nouveau courrier reçu'}</h2><p className="adm-sous">{f.reference ? `N° d’arrivée ${f.reference}` : 'Le numéro d’arrivée est attribué à l’enregistrement'}{modifie ? ' · modifications non enregistrées' : ''}</p></div>
        {f.priorite === 'urgente' && <span className="adm-badge adm-badge--alerte">Urgent</span>}
        <span className={`adm-badge adm-badge--${st.ton}`}>{st.label}</span>
      </div>

      <div className="adm-grille-edit">
        <div className="adm-pile">
          <section className="adm-carte">
            <h2>Réception</h2>
            <div className="adm-grille-champs">
              {champ('date_reception', 'Reçu le', { type: 'date' })}
              {champ('date_courrier', 'Date du courrier', { type: 'date' })}
              {champ('v_reference', 'Référence de l’expéditeur', { ph: 'Ex. : N° 245/PAL/DG' })}
            </div>
          </section>
          <section className="adm-carte">
            <h2>Expéditeur et objet</h2>
            <div className="adm-grille-champs">
              {champ('expediteur', 'Expéditeur (organisation) *', { ph: 'Ex. : Port Autonome de Lomé' })}
              {champ('expediteur_nom', 'Signataire (facultatif)', { ph: 'Ex. : Le Directeur Général' })}
            </div>
            {champ('objet', 'Objet *')}
          </section>
          <section className="adm-carte">
            <h2>Classement et traitement</h2>
            <div className="adm-grille-champs">
              {champ('dossier', 'Dossier', { liste: 'dossiers-arrivee', ph: 'Ex. : Partenariats' })}
              {champ('mots_cles', 'Mots-clés')}
              {champ('affecte_a', 'Affecté à (service ou personne)', { ph: 'Ex. : Direction générale' })}
              {champ('echeance', 'Répondre avant le', { type: 'date' })}
            </div>
            <Dossiers id="dossiers-arrivee" liste={liste} />
            <label className="adm-case"><input type="checkbox" checked={f.priorite === 'urgente'} onChange={(e) => maj({ priorite: e.target.checked ? 'urgente' : 'normale' })} /> Courrier urgent</label>
          </section>
          <div className="adm-boutons">
            <button type="button" className="adm-btn adm-btn--primaire" disabled={occupe || !modifie} onClick={() => enregistrer()}><Save aria-hidden="true" /> {f.id ? 'Enregistrer' : 'Enregistrer et numéroter'}</button>
            {msg && <p className="adm-info" role="status">{msg}</p>}
          </div>
        </div>

        <aside className="adm-pile adm-editeur__cote">
          <section className="adm-carte">
            <h2>Statut</h2>
            <div className="adm-statuts" role="group" aria-label="Statut du courrier">
              {(Object.keys(STATUTS_ARRIVEE) as (keyof typeof STATUTS_ARRIVEE)[]).map((k) => (
                <button key={k} type="button" disabled={occupe || !f.id} aria-pressed={f.statut === k} className={`adm-statut adm-statut--${STATUTS_ARRIVEE[k].ton}`} onClick={() => f.statut !== k && enregistrer({ statut: k })}>{STATUTS_ARRIVEE[k].label}</button>
              ))}
            </div>
            {f.id && <div className="adm-boutons adm-boutons--col">
              <button type="button" className="adm-btn adm-btn--clair" onClick={() => repondre(f as Ligne)}><Reply aria-hidden="true" /> Rédiger la réponse</button>
              <button type="button" className="adm-btn adm-btn--danger" onClick={supprimer}><Trash2 aria-hidden="true" /> Supprimer</button>
            </div>}
            {reponses.length > 0 && <p className="adm-sous">Réponse(s) : {reponses.map((r) => r.reference || r.objet).join(', ')}</p>}
          </section>
          {f.id ? <>
            <section className="adm-carte"><PieceJointe c={f as Ligne} libelle="Courrier scanné" apres={(x) => setF((v) => ({ ...v, ...(x as Partial<Fiche>) }))} /></section>
            <Suivi id={f.id} version={`${f.statut}${f.affecte_a}${f.dossier}${f.reference}`} />
          </> : <p className="adm-carte adm-sous">Enregistrez d’abord le courrier : vous pourrez ensuite joindre le scan et suivre son traitement.</p>}
        </aside>
      </div>
    </div>
  );
}

/** Prépare un courrier départ en réponse à un courrier reçu. */
export function brouillonReponse(c: Ligne, base: Courrier): Courrier {
  const vref = [c.v_reference ? `Votre lettre ${c.v_reference}` : 'Votre lettre', `du ${dateCourte(c.date_courrier)}`].join(' ');
  return { ...base, dest_organisation: c.expediteur ?? null, dest_titre: c.expediteur_nom ?? null, v_reference: vref, objet: `Réponse : ${c.objet}`, dossier: c.dossier ?? null, reponse_a: c.id };
}
