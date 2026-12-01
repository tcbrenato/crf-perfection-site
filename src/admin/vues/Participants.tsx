import { useMemo, useState } from 'react';
import { Search, Download, Trash2, Mail, Users } from 'lucide-react';
import type { Donnees, Vue } from '../AdminApp';
import { db, telechargerCsv } from '../session';
import { STATUTS_PARTICIPANT, statutParticipant, dateCourte } from '../donnees';
import { Composer } from './Composer';

/* — Formulaire d'ajout d'un participant à une demande — */
export function FormParticipant({ inscriptionId, codes, fermer, apres }: { inscriptionId: number; codes: string[]; fermer: () => void; apres: () => Promise<void> }) {
  const [f, setF] = useState({ civilite: '', prenom: '', nom: '', fonction: '', email: '', telephone: '', nationalite: '', besoins_particuliers: '' });
  const [choix, setChoix] = useState<string[]>(codes);
  const [err, setErr] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const champ = (k: keyof typeof f, label: string, type = 'text', requis = false) => (
    <label className="adm-champ"><span>{label}{requis && ' *'}</span><input type={type} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} required={requis} /></label>
  );
  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (!f.prenom.trim() || !f.nom.trim()) return setErr('Le prénom et le nom sont obligatoires.');
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) return setErr('Adresse e-mail invalide.');
    setEnvoi(true);
    try {
      const v = Object.fromEntries(Object.entries(f).map(([k, x]) => [k, x.trim() || null]));
      await db.post('participants', { ...v, email: f.email.trim().toLowerCase(), inscription_id: inscriptionId, codes: choix });
      await apres();
    } catch (x) { setErr((x as Error).message); } finally { setEnvoi(false); }
  };
  return (
    <form className="adm-sousform" onSubmit={enregistrer} noValidate>
      <div className="adm-grille-champs">
        <label className="adm-champ"><span>Civilité</span><select value={f.civilite} onChange={(e) => setF({ ...f, civilite: e.target.value })}><option value="">—</option><option>Mme</option><option>M.</option><option>Dr</option><option>Pr</option></select></label>
        {champ('prenom', 'Prénom', 'text', true)}{champ('nom', 'Nom', 'text', true)}
        {champ('fonction', 'Fonction')}{champ('email', 'E-mail', 'email', true)}{champ('telephone', 'Téléphone', 'tel')}
        {champ('nationalite', 'Nationalité')}{champ('besoins_particuliers', 'Besoins particuliers (régime, accessibilité…)')}
      </div>
      {codes.length > 1 && (
        <fieldset className="adm-cases"><legend>Formations suivies</legend>
          {codes.map((c) => <label key={c} className="adm-case"><input type="checkbox" checked={choix.includes(c)} onChange={(e) => setChoix(e.target.checked ? [...choix, c] : choix.filter((x) => x !== c))} /> {c}</label>)}
        </fieldset>
      )}
      {err && <p className="adm-erreur" role="alert">{err}</p>}
      <div className="adm-boutons adm-boutons--fin">
        <button type="button" className="adm-btn adm-btn--clair" onClick={fermer}>Annuler</button>
        <button type="submit" className="adm-btn adm-btn--primaire" disabled={envoi}>{envoi ? 'Enregistrement…' : 'Ajouter le participant'}</button>
      </div>
    </form>
  );
}

/* — Vue « Participants » : toutes les personnes inscrites — */
export function Participants({ data, actualiser, aller }: { data: Donnees; actualiser: () => Promise<void>; aller: (v: Vue, id?: number | null) => void }) {
  const [q, setQ] = useState('');
  const [fStatut, setFStatut] = useState('');
  const [fCode, setFCode] = useState('');
  const [archives, setArchives] = useState(false);
  const [sel, setSel] = useState<number[]>([]);
  const [ecrire, setEcrire] = useState(false);
  const [msg, setMsg] = useState('');

  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const liste = useMemo(() => data.participants.filter((p) => {
    if (!!p.inscriptions?.archivee !== archives) return false;
    if (fStatut && p.statut !== fStatut) return false;
    if (fCode && !p.codes.includes(fCode)) return false;
    if (q && !norm([p.prenom, p.nom, p.email, p.fonction ?? '', p.inscriptions?.organisation ?? '', p.inscriptions?.numero ?? ''].join(' ')).includes(norm(q))) return false;
    return true;
  }), [data.participants, q, fStatut, fCode, archives]);
  const codes = [...new Set(data.participants.flatMap((p) => p.codes))].sort();
  const tous = liste.length > 0 && liste.every((p) => sel.includes(p.id));
  const choisis = liste.filter((p) => sel.includes(p.id));

  const changer = async (id: number, statut: string) => { setMsg(''); try { await db.patch(`participants?id=eq.${id}`, { statut }); await actualiser(); } catch (e) { setMsg((e as Error).message); } };
  const statutGroupe = async (statut: string) => {
    if (!choisis.length) return;
    setMsg('');
    try { await db.patch(`participants?id=in.(${choisis.map((p) => p.id).join(',')})`, { statut }); setSel([]); await actualiser(); setMsg(`${choisis.length} participant(s) : ${statutParticipant(statut).label}.`); } catch (e) { setMsg((e as Error).message); }
  };
  const retirer = async (id: number, nom: string) => {
    if (!window.confirm(`Retirer ${nom} ?`)) return;
    try { await db.del(`participants?id=eq.${id}`); await actualiser(); } catch (e) { setMsg((e as Error).message); }
  };
  const exporter = () => telechargerCsv([
    ['Demande', 'Organisation', 'Civilité', 'Prénom', 'Nom', 'Fonction', 'E-mail', 'Téléphone', 'Nationalité', 'Formations', 'Statut', 'Besoins particuliers', 'Ajouté le'],
    ...liste.map((p) => [p.inscriptions?.numero, p.inscriptions?.organisation, p.civilite, p.prenom, p.nom, p.fonction, p.email, p.telephone, p.nationalite, p.codes.join(' '), statutParticipant(p.statut).label, p.besoins_particuliers, dateCourte(p.created_at)]),
  ], `participants-${new Date().toISOString().slice(0, 10)}.csv`);

  const parStatut = STATUTS_PARTICIPANT.map((s) => [s.label, data.participants.filter((p) => !p.inscriptions?.archivee && p.statut === s.k).length] as const);

  return (
    <div className="adm-pile">
      <div className="adm-kpis adm-kpis--petits">
        {parStatut.map(([l, n]) => <div key={l} className="adm-kpi adm-kpi--navy"><strong>{n}</strong><span className="adm-kpi__label">{l}</span></div>)}
      </div>
      <div className="adm-filtres">
        <label className="adm-recherche"><Search aria-hidden="true" /><input type="search" placeholder="Nom, e-mail, organisation, n° de demande…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" /></label>
        <select aria-label="Statut" value={fStatut} onChange={(e) => setFStatut(e.target.value)}><option value="">Tous les statuts</option>{STATUTS_PARTICIPANT.map((s) => <option key={s.k} value={s.k}>{s.label}</option>)}</select>
        <select aria-label="Formation" value={fCode} onChange={(e) => setFCode(e.target.value)}><option value="">Toutes les formations</option>{codes.map((c) => <option key={c}>{c}</option>)}</select>
      </div>
      <div className="adm-filtres adm-filtres--bas">
        <div className="adm-onglets" role="group" aria-label="Affichage">
          <button type="button" aria-pressed={!archives} onClick={() => { setArchives(false); setSel([]); }}>Demandes en cours</button>
          <button type="button" aria-pressed={archives} onClick={() => { setArchives(true); setSel([]); }}>Demandes archivées</button>
        </div>
        <span className="adm-compte">{liste.length} participant{liste.length > 1 ? 's' : ''}</span>
        <button type="button" className="adm-btn adm-btn--clair" onClick={exporter} disabled={!liste.length}><Download aria-hidden="true" /> Exporter (CSV)</button>
      </div>

      {choisis.length > 0 && (
        <div className="adm-barre-sel" role="region" aria-label="Actions sur la sélection">
          <strong>{choisis.length} sélectionné(s)</strong>
          <select aria-label="Changer le statut de la sélection" value="" onChange={(e) => e.target.value && statutGroupe(e.target.value)}>
            <option value="">Changer le statut…</option>{STATUTS_PARTICIPANT.map((s) => <option key={s.k} value={s.k}>{s.label}</option>)}
          </select>
          <button type="button" className="adm-btn adm-btn--primaire" onClick={() => setEcrire(true)}><Mail aria-hidden="true" /> Écrire à la sélection</button>
          <button type="button" className="adm-lien" onClick={() => setSel([])}>Tout désélectionner</button>
        </div>
      )}
      {msg && <p className="adm-info" role="status">{msg}</p>}

      <div className="adm-table">
        <table>
          <thead><tr>
            <th><input type="checkbox" aria-label="Tout sélectionner" checked={tous} onChange={(e) => setSel(e.target.checked ? liste.map((p) => p.id) : [])} /></th>
            <th>Participant</th><th>Organisation / demande</th><th>Formations</th><th>Statut</th><th><span className="sr-only">Actions</span></th>
          </tr></thead>
          <tbody>{liste.map((p) => (
            <tr key={p.id} className="sans-lien">
              <td><input type="checkbox" aria-label={`Sélectionner ${p.prenom} ${p.nom}`} checked={sel.includes(p.id)} onChange={(e) => setSel(e.target.checked ? [...sel, p.id] : sel.filter((x) => x !== p.id))} /></td>
              <td><strong>{p.civilite ? `${p.civilite} ` : ''}{p.prenom} {p.nom}</strong><small>{[p.fonction, p.email].filter(Boolean).join(' · ')}</small></td>
              <td><strong>{p.inscriptions?.organisation}</strong><small><button type="button" className="adm-lien" onClick={() => aller('demandes', p.inscription_id)}>{p.inscriptions?.numero}</button></small></td>
              <td>{p.codes.length ? p.codes.map((c) => <span key={c} className="adm-code">{c}</span>) : <small>—</small>}</td>
              <td><select aria-label={`Statut de ${p.prenom} ${p.nom}`} value={p.statut} onChange={(e) => changer(p.id, e.target.value)}>{STATUTS_PARTICIPANT.map((s) => <option key={s.k} value={s.k}>{s.label}</option>)}</select></td>
              <td><button type="button" className="adm-icone" aria-label={`Retirer ${p.prenom} ${p.nom}`} onClick={() => retirer(p.id, `${p.prenom} ${p.nom}`)}><Trash2 /></button></td>
            </tr>
          ))}</tbody>
        </table>
        {liste.length === 0 && (
          <div className="adm-vide adm-vide--grand"><Users aria-hidden="true" /><p>{data.participants.length ? 'Aucun participant ne correspond.' : 'Aucun participant pour l’instant. Ouvrez une demande puis « Participants › Ajouter » pour enregistrer les personnes que le client inscrit.'}</p></div>
        )}
      </div>

      {ecrire && <Composer titre="Écrire aux participants sélectionnés" a={[...new Set(choisis.map((p) => p.email))]} cible={`${choisis.length} participant(s)`}
        sujet="Votre formation · CRF Perfection" message={'Bonjour,\n\n'} fermer={() => setEcrire(false)} apres={async () => { setSel([]); setMsg('E-mail envoyé.'); }} />}
    </div>
  );
}
