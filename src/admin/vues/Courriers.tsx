import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Search, Plus, Save, FileDown, FileText, Printer, Copy, Trash2, ChevronLeft, Settings, X, Hash, Mail, RefreshCw } from 'lucide-react';
import { db, telechargerCsv, sessionCourante } from '../session';
import { dateCourte, charger as chargerDonnees } from '../donnees';
import { nouveau, formatReference, nomFichier, dateLongue, type Courrier } from '../courrier/modele';

type Ligne = Courrier & { id: number; annee: number; statut: NonNullable<Courrier['statut']>; created_at: string };
const STATUTS = {
  brouillon: { label: 'Brouillon', ton: 'neutre' }, finalise: { label: 'Finalisé', ton: 'info' },
  envoye: { label: 'Envoyé', ton: 'succes' }, archive: { label: 'Archivé', ton: 'attente' },
} as const;

/** Cachet signé du DG : stocké en base, lisible uniquement par l'équipe connectée. */
let cachetMemo: Promise<ArrayBuffer | null> | null = null;
function cachetDg() {
  if (!cachetMemo) cachetMemo = db.get<{ data: string }[]>('ressources?select=data&cle=eq.cachet_dg')
    .then((r) => (r[0] ? Uint8Array.from(atob(r[0].data), (c) => c.charCodeAt(0)).buffer : null)).catch(() => null);
  return cachetMemo;
}
const telecharger = (blob: Blob, nom: string) => { const u = URL.createObjectURL(blob); Object.assign(document.createElement('a'), { href: u, download: nom }).click(); setTimeout(() => URL.revokeObjectURL(u), 3000); };
const genererPdf = async (c: Courrier) => { const [{ courrierPdf }, cachet] = await Promise.all([import('../courrier/pdf'), c.cachet ? cachetDg() : Promise.resolve(null)]); return courrierPdf(c, cachet); };
const genererDocx = async (c: Courrier) => { const [{ courrierDocx }, cachet] = await Promise.all([import('../courrier/docx'), c.cachet ? cachetDg() : Promise.resolve(null)]); return courrierDocx(c, cachet); };

export function Courriers({ parametres, actualiser }: { parametres: Record<string, string>; actualiser: () => Promise<void> }) {
  const [liste, setListe] = useState<Ligne[]>([]);
  const [edition, setEdition] = useState<Courrier | null>(null);
  const [q, setQ] = useState('');
  const [statut, setStatut] = useState('');
  const [annee, setAnnee] = useState(String(new Date().getFullYear()));
  const [params, setParams] = useState(false);
  const [msg, setMsg] = useState('');

  const charger = useCallback(async () => {
    try { setListe(await db.get<Ligne[]>('courriers?select=*&order=created_at.desc')); } catch (e) { setMsg((e as Error).message); }
  }, []);
  useEffect(() => { charger(); }, [charger]);

  const annees = [...new Set([String(new Date().getFullYear()), ...liste.map((c) => String(c.annee))])].sort().reverse();
  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const filtres = useMemo(() => liste.filter((c) => (!annee || String(c.annee) === annee) && (!statut || c.statut === statut)
    && (!q || norm([c.reference, c.objet, c.dest_organisation, c.dest_titre, c.dest_nom].join(' ')).includes(norm(q)))), [liste, q, statut, annee]);

  const exporter = () => telechargerCsv([
    ['Référence', 'Date', 'Destinataire', 'Organisation', 'Objet', 'Signataire', 'Statut', 'Envoyé le'],
    ...filtres.map((c) => [c.reference, dateCourte(c.date_courrier), [c.dest_titre, c.dest_nom].filter(Boolean).join(' '), c.dest_organisation, c.objet, c.signataire_nom, STATUTS[c.statut].label, c.envoye_le ? dateCourte(c.envoye_le) : '']),
  ], `registre-courrier-${annee || 'tous'}.csv`);

  if (edition) return <Editeur c0={edition} parametres={parametres} fermer={() => { setEdition(null); charger(); }} />;

  return (
    <div className="adm-pile">
      <div className="adm-actions-rapides">
        <button type="button" className="adm-btn adm-btn--primaire" onClick={async () => setEdition(nouveau(parametres.courrier_signataire_titre !== undefined ? parametres : await chargerDonnees.parametres().catch(() => parametres)))}><Plus aria-hidden="true" /> Nouveau courrier</button>
        <button type="button" className="adm-btn adm-btn--clair" onClick={() => setParams(!params)} aria-expanded={params}><Settings aria-hidden="true" /> Valeurs par défaut</button>
        <button type="button" className="adm-btn adm-btn--clair" onClick={exporter} disabled={!filtres.length}><FileDown aria-hidden="true" /> Registre (CSV)</button>
      </div>
      {params && <Parametres valeurs={parametres} fermer={() => setParams(false)} actualiser={actualiser} />}

      <div className="adm-kpis adm-kpis--petits">
        {(Object.keys(STATUTS) as (keyof typeof STATUTS)[]).map((k) => (
          <button key={k} type="button" className={`adm-kpi adm-kpi--${k === 'brouillon' ? 'bordeaux' : 'navy'}`} onClick={() => setStatut(statut === k ? '' : k)} aria-pressed={statut === k}>
            <strong>{liste.filter((c) => c.statut === k && (!annee || String(c.annee) === annee)).length}</strong><span className="adm-kpi__label">{STATUTS[k].label}s</span>
          </button>
        ))}
      </div>
      <div className="adm-filtres">
        <label className="adm-recherche"><Search aria-hidden="true" /><input type="search" placeholder="Référence, objet, destinataire…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" /></label>
        <select aria-label="Année" value={annee} onChange={(e) => setAnnee(e.target.value)}><option value="">Toutes les années</option>{annees.map((a) => <option key={a}>{a}</option>)}</select>
        <select aria-label="Statut" value={statut} onChange={(e) => setStatut(e.target.value)}><option value="">Tous les statuts</option>{Object.entries(STATUTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}</select>
      </div>
      {msg && <p className="adm-erreur" role="alert">{msg}</p>}
      <div className="adm-table">
        <table>
          <thead><tr><th>Référence</th><th>Date</th><th>Destinataire</th><th>Objet</th><th>Statut</th></tr></thead>
          <tbody>{filtres.map((c) => (
            <tr key={c.id} onClick={() => setEdition(c)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setEdition(c)}>
              <td><strong>{c.reference || '—'}</strong></td>
              <td>{dateCourte(c.date_courrier)}</td>
              <td><strong>{c.dest_organisation || c.dest_nom || c.dest_titre || '—'}</strong><small>{[c.dest_titre, c.dest_nom].filter(Boolean).join(' · ')}</small></td>
              <td>{c.objet || <small>Sans objet</small>}</td>
              <td><span className={`adm-badge adm-badge--${STATUTS[c.statut].ton}`}>{STATUTS[c.statut].label}</span></td>
            </tr>
          ))}</tbody>
        </table>
        {!filtres.length && <div className="adm-vide adm-vide--grand"><Mail aria-hidden="true" /><p>{liste.length ? 'Aucun courrier ne correspond.' : 'Aucun courrier. Cliquez sur « Nouveau courrier » : le papier à en-tête, la mise en page et le cachet sont appliqués automatiquement.'}</p></div>}
      </div>
    </div>
  );
}

/* — Valeurs par défaut des nouveaux courriers — */
function Parametres({ valeurs, fermer, actualiser }: { valeurs: Record<string, string>; fermer: () => void; actualiser: () => Promise<void> }) {
  const cles = ['courrier_ville', 'courrier_format_ref', 'courrier_signataire_titre', 'courrier_signataire_nom', 'courrier_politesse'] as const;
  const [v, setV] = useState(Object.fromEntries(cles.map((k) => [k, valeurs[k] ?? ''])) as Record<(typeof cles)[number], string>);
  const [msg, setMsg] = useState('');
  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg('');
    try { for (const k of cles) await db.patch(`parametres?cle=eq.${k}`, { valeur: v[k], updated_at: new Date().toISOString() }); await actualiser(); setMsg('Enregistré : repris sur les prochains courriers.'); }
    catch (x) { setMsg((x as Error).message); }
  };
  return (
    <form className="adm-carte" onSubmit={enregistrer}>
      <div className="adm-carte__tete"><h2>Valeurs par défaut des courriers</h2><button type="button" className="adm-icone" onClick={fermer} aria-label="Fermer"><X /></button></div>
      <div className="adm-grille-champs">
        <label className="adm-champ"><span>Ville</span><input value={v.courrier_ville} onChange={(e) => setV({ ...v, courrier_ville: e.target.value })} placeholder="Ex. : Cotonou" /></label>
        <label className="adm-champ"><span>Format de référence</span><input value={v.courrier_format_ref} onChange={(e) => setV({ ...v, courrier_format_ref: e.target.value })} />
          <small className="adm-sous">{'{n}'} = numéro (001), {'{annee}'} = année. Aperçu : {formatReference(v.courrier_format_ref, 1, new Date().getFullYear())}</small></label>
        <label className="adm-champ"><span>Titre du signataire</span><input value={v.courrier_signataire_titre} onChange={(e) => setV({ ...v, courrier_signataire_titre: e.target.value })} /></label>
        <label className="adm-champ"><span>Nom du signataire</span><input value={v.courrier_signataire_nom} onChange={(e) => setV({ ...v, courrier_signataire_nom: e.target.value })} /></label>
      </div>
      <label className="adm-champ"><span>Formule de politesse</span><textarea rows={2} value={v.courrier_politesse} onChange={(e) => setV({ ...v, courrier_politesse: e.target.value })} />
        <small className="adm-sous">{'{salutation_courte}'} est remplacé par l’appel (ex. « Monsieur le Directeur Général »).</small></label>
      {msg && <p className="adm-info" role="status">{msg}</p>}
      <div className="adm-boutons adm-boutons--fin"><button type="submit" className="adm-btn adm-btn--primaire"><Save aria-hidden="true" /> Enregistrer</button></div>
    </form>
  );
}

/* — Rédaction d'un courrier avec aperçu en direct — */
function Editeur({ c0, parametres, fermer }: { c0: Courrier; parametres: Record<string, string>; fermer: () => void }) {
  const [c, setC] = useState<Courrier>(c0);
  const [modifie, setModifie] = useState(!c0.id);
  const [apercu, setApercu] = useState('');
  const [pages, setPages] = useState(0);
  const [msg, setMsg] = useState('');
  const [occupe, setOccupe] = useState(false);
  const minuteur = useRef<number>();
  const url = useRef('');

  const maj = (x: Partial<Courrier>) => { setC((v) => ({ ...v, ...x })); setModifie(true); };
  const t = (k: keyof Courrier) => (c[k] as string | null) ?? '';

  // Aperçu PDF (recalculé 0,5 s après la dernière frappe)
  useEffect(() => {
    window.clearTimeout(minuteur.current);
    minuteur.current = window.setTimeout(async () => {
      try {
        const { bytes, pages: n } = await genererPdf(c);
        const u = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
        if (url.current) URL.revokeObjectURL(url.current);
        url.current = u; setApercu(u); setPages(n);
      } catch (e) { setMsg(`Aperçu impossible : ${(e as Error).message}`); }
    }, 500);
    return () => window.clearTimeout(minuteur.current);
  }, [c]);
  useEffect(() => () => { if (url.current) URL.revokeObjectURL(url.current); }, []);

  const faire = async (fn: () => Promise<unknown>, ok: string) => { setOccupe(true); setMsg(''); try { await fn(); if (ok) setMsg(ok); } catch (e) { setMsg((e as Error).message); } finally { setOccupe(false); } };
  const corps = (x: Courrier) => {
    const { id: _i, annee: _a, chrono: _c, created_at: _cr, statut: _s, auteur: _au, ...reste } = x as Ligne;
    return { ...reste, updated_at: new Date().toISOString() };
  };
  const sauver = async (extra: Partial<Courrier> = {}) => {
    const x = { ...c, ...extra };
    if (x.id) await db.patch(`courriers?id=eq.${x.id}`, { ...corps(x), ...(extra.statut ? { statut: extra.statut } : {}) });
    else { const r = await db.insert<Ligne>('courriers', { ...corps(x), auteur: sessionCourante()?.email ?? null, ...(extra.statut ? { statut: extra.statut } : {}) }); x.id = r.id; x.annee = r.annee; x.statut = r.statut; }
    setC(x); setModifie(false); return x;
  };
  const numeroter = () => faire(async () => {
    const x = await sauver();
    const r = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/rest/v1/rpc/courrier_numeroter`, { method: 'POST', headers: { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY, Authorization: `Bearer ${sessionCourante()?.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_id: x.id }) });
    if (!r.ok) throw new Error('Numérotation impossible.');
    const n = await r.json();
    const reference = formatReference(parametres.courrier_format_ref, n, x.annee ?? new Date().getFullYear());
    await db.patch(`courriers?id=eq.${x.id}`, { reference, updated_at: new Date().toISOString() });
    setC({ ...x, chrono: n, reference });
  }, 'Numéro attribué (registre chronologique de l’année).');
  const pdf = () => faire(async () => { telecharger(new Blob([(await genererPdf(c)).bytes], { type: 'application/pdf' }), `${nomFichier(c)}.pdf`); }, '');
  const word = () => faire(async () => { telecharger(await genererDocx(c), `${nomFichier(c)}.docx`); }, '');
  const imprimer = () => { const w = window.open(apercu, '_blank'); if (!w) setMsg('Autorisez les fenêtres pour imprimer.'); };
  const statut = (s: NonNullable<Courrier['statut']>) => faire(() => sauver({ statut: s, ...(s === 'envoye' && !c.envoye_le ? { envoye_le: new Date().toISOString().slice(0, 10) } : {}) }), `Statut : ${STATUTS[s].label}.`);
  const dupliquer = () => { const { id: _i, chrono: _c, reference: _r, statut: _s, envoye_le: _e, created_at: _cr, ...reste } = c as Ligne; setC({ ...reste, reference: null, date_courrier: new Date().toISOString().slice(0, 10) }); setModifie(true); setMsg('Copie prête : enregistrez-la, puis attribuez-lui un numéro.'); };
  const supprimer = () => window.confirm('Supprimer définitivement ce courrier ?') && faire(async () => { await db.del(`courriers?id=eq.${c.id}`); fermer(); }, '');
  const st = STATUTS[c.statut ?? 'brouillon'];
  const champ = (k: keyof Courrier, label: string, o: { ph?: string; lignes?: number; aide?: string; type?: string } = {}) => (
    <label className="adm-champ"><span>{label}</span>
      {o.lignes ? <textarea rows={o.lignes} value={t(k)} placeholder={o.ph} onChange={(e) => maj({ [k]: e.target.value } as Partial<Courrier>)} />
        : <input type={o.type ?? 'text'} value={t(k)} placeholder={o.ph} onChange={(e) => maj({ [k]: e.target.value } as Partial<Courrier>)} />}
      {o.aide && <small className="adm-sous">{o.aide}</small>}
    </label>
  );

  return (
    <div className="adm-pile adm-editeur">
      <div className="adm-carte adm-editeur__tete">
        <button type="button" className="adm-btn adm-btn--clair" onClick={() => (!modifie || window.confirm('Quitter sans enregistrer ?')) && fermer()}><ChevronLeft aria-hidden="true" /> Registre du courrier</button>
        <div><h2>{c.objet || 'Nouveau courrier'}</h2><p className="adm-sous">{c.reference || 'Sans numéro'} · {c.date_courrier ? dateLongue(c.date_courrier) : ''}{modifie ? ' · modifications non enregistrées' : ''}</p></div>
        <span className={`adm-badge adm-badge--${st.ton}`}>{st.label}</span>
      </div>

      <div className="adm-courrier">
        <div className="adm-pile">
          <section className="adm-carte">
            <h2>Références</h2>
            <div className="adm-grille-champs">
              {champ('ville', 'Ville', { ph: 'Ex. : Cotonou' })}
              {champ('date_courrier', 'Date', { type: 'date' })}
            </div>
            <div className="adm-ref">
              {champ('reference', 'Notre référence', { ph: 'Ex. : N° 001/2026/CRFP/DG' })}
              {!c.chrono && <button type="button" className="adm-btn adm-btn--clair" onClick={numeroter} disabled={occupe}><Hash aria-hidden="true" /> Numéro suivant</button>}
            </div>
            {champ('v_reference', 'Votre référence (facultatif)', { ph: 'Ex. : Votre lettre n° 45 du 20 novembre 2026' })}
          </section>

          <section className="adm-carte">
            <h2>Destinataire</h2>
            <div className="adm-grille-champs">
              {champ('dest_titre', 'Titre / appellation', { ph: 'Monsieur le Directeur Général' })}
              {champ('dest_nom', 'Nom (facultatif)')}
              {champ('dest_fonction', 'Fonction (facultatif)')}
              {champ('dest_organisation', 'Organisation', { ph: 'Port Autonome de …' })}
            </div>
            {champ('dest_adresse', 'Adresse', { lignes: 2, ph: 'BP …\nVille (Pays)' })}
            {champ('attention', 'À l’attention de (facultatif)')}
          </section>

          <section className="adm-carte">
            <h2>Contenu</h2>
            {champ('objet', 'Objet')}
            {champ('pj', 'Pièces jointes (facultatif)', { ph: 'Ex. : Catalogue de formation 2027' })}
            {champ('salutation', 'Appel', { ph: 'Monsieur le Directeur Général,' })}
            {champ('corps', 'Texte du courrier', { lignes: 14, aide: 'Laissez une ligne vide entre deux paragraphes. Au-delà d’une page, la suite passe automatiquement en page 2 (sans en-tête, avec le pied de page).' })}
            {champ('politesse', 'Formule de politesse', { lignes: 2, aide: '{salutation_courte} reprend l’appel sans la virgule.' })}
          </section>

          <section className="adm-carte">
            <h2>Signature</h2>
            <div className="adm-grille-champs">
              {champ('signataire_titre', 'Titre du signataire')}
              {champ('signataire_nom', 'Nom du signataire')}
            </div>
            <label className="adm-case"><input type="checkbox" checked={c.cachet} onChange={(e) => maj({ cachet: e.target.checked })} /> Apposer la signature et le cachet de la Direction générale</label>
            {champ('copie', 'Copie à (facultatif, une ligne par destinataire)', { lignes: 2 })}
          </section>
        </div>

        <aside className="adm-courrier__apercu">
          <div className="adm-carte adm-courrier__actions">
            <div className="adm-boutons">
              <button type="button" className="adm-btn adm-btn--primaire" disabled={occupe || !modifie} onClick={() => faire(() => sauver(), 'Courrier enregistré.')}><Save aria-hidden="true" /> Enregistrer</button>
              <button type="button" className="adm-btn adm-btn--clair" disabled={occupe} onClick={pdf}><FileDown aria-hidden="true" /> PDF</button>
              <button type="button" className="adm-btn adm-btn--clair" disabled={occupe} onClick={word}><FileText aria-hidden="true" /> Word</button>
              <button type="button" className="adm-btn adm-btn--clair" disabled={!apercu} onClick={imprimer}><Printer aria-hidden="true" /> Imprimer</button>
            </div>
            <div className="adm-statuts" role="group" aria-label="Statut du courrier">
              {(Object.keys(STATUTS) as (keyof typeof STATUTS)[]).map((k) => (
                <button key={k} type="button" disabled={occupe} aria-pressed={(c.statut ?? 'brouillon') === k} className={`adm-statut adm-statut--${STATUTS[k].ton}`} onClick={() => (c.statut ?? 'brouillon') !== k && statut(k)}>{STATUTS[k].label}</button>
              ))}
            </div>
            <div className="adm-boutons">
              {c.id && <button type="button" className="adm-lien" onClick={dupliquer}><Copy aria-hidden="true" /> Dupliquer</button>}
              {c.id && <button type="button" className="adm-lien adm-lien--danger" onClick={supprimer}><Trash2 aria-hidden="true" /> Supprimer</button>}
              <span className="adm-sous">{pages ? `${pages} page${pages > 1 ? 's' : ''}` : <><RefreshCw aria-hidden="true" className="adm-tourne" /> Aperçu…</>}{c.envoye_le ? ` · envoyé le ${dateCourte(c.envoye_le)}` : ''}</span>
            </div>
            {msg && <p className="adm-info" role="status">{msg}</p>}
          </div>
          <div className="adm-courrier__cadre">
            {apercu ? <>
              <iframe title="Aperçu du courrier" src={`${apercu}#toolbar=0&navpanes=0&view=FitH`} />
              <a className="adm-btn adm-btn--clair adm-courrier__ouvrir" href={apercu} target="_blank" rel="noopener">Ouvrir l’aperçu</a>
            </> : <p className="adm-vide">Préparation de l’aperçu…</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}
