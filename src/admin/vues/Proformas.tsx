import { useEffect, useMemo, useState } from 'react';
import { Search, Plus, FileDown, Send, Trash2, Copy, Save, X, Settings, Receipt, ChevronLeft } from 'lucide-react';
import type { Donnees, Vue } from '../AdminApp';
import { db, action, telechargerBase64, telechargerCsv, sessionCourante } from '../session';
import { STATUTS_PROFORMA, DEVISES, statutProforma, montant, totaux, dateCourte, type Proforma, type LigneProforma, type Devise, type StatutProforma } from '../donnees';
import { FORMATIONS, parCode } from '@content/catalogue';
import { Composer } from './Composer';

type Aller = (v: Vue, id?: number | null, depuis?: number | null) => void;
type Brouillon = Omit<Proforma, 'id' | 'numero' | 'created_at' | 'updated_at' | 'auteur' | 'total' | 'statut' | 'inscriptions'> & { id?: number; numero?: string; statut?: StatutProforma; created_at?: string };

/** Prix catalogue par participant (hors tarif DG), en euros, s'il existe. */
const prixCatalogue = (code: string) => {
  const f = parCode(code);
  const t = f?.tarifs.find((x) => x.libelle !== 'DG') ?? f?.tarifs[0];
  return t?.montant ?? 0;
};
const ligneFormation = (code: string, quantite = 1, devise: Devise = 'EUR'): LigneProforma => {
  const f = parCode(code);
  return {
    designation: f ? `${code} · ${f.intitule}` : code,
    detail: f ? [f.periode, f.lieu].filter(Boolean).join(' · ') : '',
    quantite, prix: devise === 'EUR' ? prixCatalogue(code) : 0,
  };
};

export function Proformas({ data, ouverte, depuis, actualiser, aller }: { data: Donnees; ouverte: number | null; depuis: number | null; actualiser: () => Promise<void>; aller: Aller }) {
  const [q, setQ] = useState('');
  const [fStatut, setFStatut] = useState('');
  const [edition, setEdition] = useState<Brouillon | null>(null);
  const [params, setParams] = useState(false);

  const p = data.parametres;
  const vierge = (): Brouillon => ({
    inscription_id: null, client_organisation: '', client_nom: '', client_email: '', client_adresse: '', client_pays: '',
    devise: (p.proforma_devise as Devise) || 'EUR', lignes: [{ designation: '', detail: '', quantite: 1, prix: 0 }], remise_pct: 0,
    validite_jours: Number(p.proforma_validite) || 30, conditions: p.proforma_reglement ?? '', notes: p.proforma_mentions ?? '',
  });

  // Ouverture : proforma existante, ou nouvelle à partir d'une demande
  useEffect(() => {
    if (ouverte) { const x = data.proformas.find((y) => y.id === ouverte); if (x) setEdition({ ...x }); return; }
    if (depuis) {
      const d = data.demandes.find((y) => y.id === depuis);
      if (!d) return;
      const b = vierge();
      const n = d.nb_participants_estime ?? Math.max(1, data.participants.filter((x) => x.inscription_id === d.id).length);
      setEdition({
        ...b, inscription_id: d.id, client_organisation: d.organisation, client_nom: d.contact_nom, client_email: d.contact_email, client_pays: d.pays ?? '',
        lignes: d.inscription_items.length ? d.inscription_items.map((i) => ligneFormation(i.code, n || 1, b.devise)) : b.lignes,
      });
    }
  }, [ouverte, depuis]); // eslint-disable-line react-hooks/exhaustive-deps

  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const liste = useMemo(() => data.proformas.filter((x) => (!fStatut || x.statut === fStatut)
    && (!q || norm([x.numero, x.client_organisation, x.client_nom ?? '', x.inscriptions?.numero ?? ''].join(' ')).includes(norm(q)))), [data.proformas, q, fStatut]);

  const parDevise = (st: StatutProforma[]) => {
    const m = new Map<Devise, number>();
    data.proformas.filter((x) => st.includes(x.statut)).forEach((x) => m.set(x.devise, (m.get(x.devise) ?? 0) + Number(x.total)));
    return [...m.entries()].map(([d, n]) => montant(n, d)).join(' + ') || '0';
  };
  const exporter = () => telechargerCsv([
    ['N°', 'Date', 'Client', 'Contact', 'Demande', 'Devise', 'Total', 'Statut'],
    ...liste.map((x) => [x.numero, dateCourte(x.created_at), x.client_organisation, x.client_nom, x.inscriptions?.numero, DEVISES[x.devise], Number(x.total), statutProforma(x.statut).label]),
  ], `proformas-${new Date().toISOString().slice(0, 10)}.csv`);

  if (edition) return <Editeur b={edition} data={data} fermer={() => { setEdition(null); aller('proforma'); }} actualiser={actualiser} aller={aller} rouvrir={(id) => aller('proforma', id)} />;

  return (
    <div className="adm-pile">
      <div className="adm-actions-rapides">
        <button type="button" className="adm-btn adm-btn--primaire" onClick={() => setEdition(vierge())}><Plus aria-hidden="true" /> Nouvelle proforma</button>
        <button type="button" className="adm-btn adm-btn--clair" onClick={() => setParams(!params)} aria-expanded={params}><Settings aria-hidden="true" /> Textes par défaut</button>
        <button type="button" className="adm-btn adm-btn--clair" onClick={exporter} disabled={!liste.length}>Exporter (CSV)</button>
      </div>
      {params && <Parametres valeurs={p} fermer={() => setParams(false)} actualiser={actualiser} />}

      <div className="adm-kpis adm-kpis--petits">
        <div className="adm-kpi adm-kpi--navy"><strong>{data.proformas.length}</strong><span className="adm-kpi__label">Proformas</span></div>
        <div className="adm-kpi adm-kpi--bordeaux"><strong>{data.proformas.filter((x) => x.statut === 'envoyee').length}</strong><span className="adm-kpi__label">En attente de réponse</span><small>{parDevise(['envoyee'])}</small></div>
        <div className="adm-kpi adm-kpi--succes"><strong>{data.proformas.filter((x) => x.statut === 'acceptee').length}</strong><span className="adm-kpi__label">Acceptées</span><small>{parDevise(['acceptee'])}</small></div>
        <div className="adm-kpi adm-kpi--gris"><strong>{data.proformas.filter((x) => x.statut === 'brouillon').length}</strong><span className="adm-kpi__label">Brouillons</span></div>
      </div>

      <div className="adm-filtres">
        <label className="adm-recherche"><Search aria-hidden="true" /><input type="search" placeholder="N°, client, n° de demande…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" /></label>
        <select aria-label="Statut" value={fStatut} onChange={(e) => setFStatut(e.target.value)}><option value="">Tous les statuts</option>{STATUTS_PROFORMA.map((s) => <option key={s.k} value={s.k}>{s.label}</option>)}</select>
      </div>

      <div className="adm-table">
        <table>
          <thead><tr><th>N°</th><th>Date</th><th>Client</th><th>Demande</th><th className="adm-num">Total</th><th>Statut</th></tr></thead>
          <tbody>{liste.map((x) => { const s = statutProforma(x.statut); return (
            <tr key={x.id} onClick={() => aller('proforma', x.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && aller('proforma', x.id)}>
              <td><strong>{x.numero}</strong></td><td>{dateCourte(x.created_at)}</td>
              <td><strong>{x.client_organisation}</strong><small>{x.client_nom}</small></td>
              <td>{x.inscriptions?.numero ?? <small>—</small>}</td>
              <td className="adm-num"><strong>{montant(Number(x.total), x.devise)}</strong></td>
              <td><span className={`adm-badge adm-badge--${s.ton}`}>{s.label}</span></td>
            </tr>
          ); })}</tbody>
        </table>
        {liste.length === 0 && <div className="adm-vide adm-vide--grand"><Receipt aria-hidden="true" /><p>{data.proformas.length ? 'Aucune proforma ne correspond.' : 'Aucune proforma. Créez-en une ici, ou depuis une demande avec « Créer une proforma » : client et formations sont alors pré-remplis.'}</p></div>}
      </div>
    </div>
  );
}

/* — Textes par défaut repris sur chaque nouvelle proforma — */
function Parametres({ valeurs, fermer, actualiser }: { valeurs: Record<string, string>; fermer: () => void; actualiser: () => Promise<void> }) {
  const [v, setV] = useState({ proforma_reglement: valeurs.proforma_reglement ?? '', proforma_mentions: valeurs.proforma_mentions ?? '', proforma_validite: valeurs.proforma_validite ?? '30', proforma_devise: valeurs.proforma_devise ?? 'EUR' });
  const [msg, setMsg] = useState('');
  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg('');
    try {
      for (const [cle, valeur] of Object.entries(v)) await db.patch(`parametres?cle=eq.${cle}`, { valeur, updated_at: new Date().toISOString() });
      await actualiser(); setMsg('Textes enregistrés. Ils seront repris sur les prochaines proformas.');
    } catch (x) { setMsg((x as Error).message); }
  };
  return (
    <form className="adm-carte" onSubmit={enregistrer}>
      <div className="adm-carte__tete"><h2>Textes par défaut des proformas</h2><button type="button" className="adm-icone" onClick={fermer} aria-label="Fermer"><X /></button></div>
      <p className="adm-sous">Saisissez ici vos vraies informations (coordonnées bancaires, mentions légales, numéro IFU/RCCM…). Rien n’est pré-rempli : le site n’invente aucune coordonnée.</p>
      <label className="adm-champ"><span>Modalités de règlement (ex. : virement, banque, IBAN, délai)</span><textarea rows={5} value={v.proforma_reglement} onChange={(e) => setV({ ...v, proforma_reglement: e.target.value })} /></label>
      <label className="adm-champ"><span>Remarques / mentions</span><textarea rows={3} value={v.proforma_mentions} onChange={(e) => setV({ ...v, proforma_mentions: e.target.value })} /></label>
      <div className="adm-grille-champs">
        <label className="adm-champ"><span>Validité (jours)</span><input type="number" min={1} max={365} value={v.proforma_validite} onChange={(e) => setV({ ...v, proforma_validite: e.target.value })} /></label>
        <label className="adm-champ"><span>Devise par défaut</span><select value={v.proforma_devise} onChange={(e) => setV({ ...v, proforma_devise: e.target.value })}>{Object.entries(DEVISES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      </div>
      {msg && <p className="adm-info" role="status">{msg}</p>}
      <div className="adm-boutons adm-boutons--fin"><button type="submit" className="adm-btn adm-btn--primaire"><Save aria-hidden="true" /> Enregistrer</button></div>
    </form>
  );
}

/* — Création / modification d'une proforma — */
function Editeur({ b, data, fermer, actualiser, aller, rouvrir }: { b: Brouillon; data: Donnees; fermer: () => void; actualiser: () => Promise<void>; aller: Aller; rouvrir: (id: number) => void }) {
  const [f, setF] = useState<Brouillon>(b);
  const [msg, setMsg] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [modifie, setModifie] = useState(!b.id);
  useEffect(() => { setF(b); setModifie(!b.id); setMsg(''); }, [b.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const maj = (x: Partial<Brouillon>) => { setF({ ...f, ...x }); setModifie(true); };
  const majLigne = (i: number, x: Partial<LigneProforma>) => maj({ lignes: f.lignes.map((l, j) => (j === i ? { ...l, ...x } : l)) });
  const t = totaux(f.lignes, f.remise_pct);
  const statut = statutProforma(f.statut ?? 'brouillon');
  const demande = data.demandes.find((d) => d.id === f.inscription_id);

  const faire = async (fn: () => Promise<unknown>, ok: string) => {
    setOccupe(true); setMsg('');
    try { await fn(); setMsg(ok); } catch (e) { setMsg((e as Error).message); } finally { setOccupe(false); }
  };
  const valider = () => {
    if (!f.client_organisation.trim()) throw new Error('Indiquez le client (organisation).');
    const lignes = f.lignes.filter((l) => l.designation.trim());
    if (!lignes.length) throw new Error('Ajoutez au moins une ligne avec une désignation.');
    return lignes.map((l) => ({ designation: l.designation.trim(), detail: l.detail?.trim() || undefined, quantite: Number(l.quantite) || 0, prix: Number(l.prix) || 0 }));
  };
  const corps = (lignes: LigneProforma[]) => ({
    inscription_id: f.inscription_id, client_organisation: f.client_organisation.trim(), client_nom: f.client_nom?.trim() || null, client_email: f.client_email?.trim() || null,
    client_adresse: f.client_adresse?.trim() || null, client_pays: f.client_pays?.trim() || null, devise: f.devise, lignes, remise_pct: Number(f.remise_pct) || 0,
    total: totaux(lignes, f.remise_pct).total, validite_jours: Number(f.validite_jours) || 30, conditions: f.conditions?.trim() || null, notes: f.notes?.trim() || null,
    updated_at: new Date().toISOString(),
  });
  /** Enregistre et renvoie l'id. */
  const sauver = async () => {
    const c = corps(valider());
    if (f.id) { await db.patch(`proformas?id=eq.${f.id}`, c); await actualiser(); setModifie(false); return f.id; }
    const r = await db.insert<Proforma>('proformas', { ...c, auteur: sessionCourante()?.email ?? null });
    await actualiser(); setModifie(false); rouvrir(r.id); return r.id;
  };
  const pdf = () => faire(async () => { const id = await sauver(); const r = await action<{ pdf: string; numero: string }>({ action: 'proforma_pdf', id }); telechargerBase64(r.pdf, `CRF-Perfection-Proforma-${r.numero}.pdf`); }, 'PDF téléchargé.');
  const changerStatut = (s: StatutProforma) => faire(async () => { await db.patch(`proformas?id=eq.${f.id}`, { statut: s, updated_at: new Date().toISOString() }); setF({ ...f, statut: s }); await actualiser(); }, `Statut : ${statutProforma(s).label}.`);
  const dupliquer = () => { const { id: _i, numero: _n, statut: _s, created_at: _c, ...reste } = f; setF({ ...reste }); setModifie(true); setMsg('Copie prête : enregistrez-la pour lui attribuer un nouveau numéro.'); };
  const supprimer = () => window.confirm(`Supprimer définitivement la proforma ${f.numero} ?`) && faire(async () => { await db.del(`proformas?id=eq.${f.id}`); await actualiser(); fermer(); }, 'Proforma supprimée.');
  const ajouterFormation = (code: string) => code && maj({ lignes: [...f.lignes.filter((l) => l.designation.trim()), ligneFormation(code, 1, f.devise)] });

  return (
    <div className="adm-pile adm-editeur">
      <div className="adm-carte adm-editeur__tete">
        <button type="button" className="adm-btn adm-btn--clair" onClick={() => (!modifie || window.confirm('Quitter sans enregistrer les modifications ?')) && fermer()}><ChevronLeft aria-hidden="true" /> Toutes les proformas</button>
        <div><h2>{f.numero ?? 'Nouvelle proforma'}</h2><p className="adm-sous">{f.created_at ? `Créée le ${dateCourte(f.created_at)}` : 'Le numéro est attribué à l’enregistrement'}{demande && <> · demande <button type="button" className="adm-lien" onClick={() => aller('demandes', demande.id)}>{demande.numero}</button></>}</p></div>
        {f.id && <span className={`adm-badge adm-badge--${statut.ton}`}>{statut.label}</span>}
      </div>

      <div className="adm-grille-edit">
        <div className="adm-pile">
          <section className="adm-carte">
            <h2>Client</h2>
            <div className="adm-grille-champs">
              <label className="adm-champ"><span>Organisation *</span><input value={f.client_organisation} onChange={(e) => maj({ client_organisation: e.target.value })} /></label>
              <label className="adm-champ"><span>À l’attention de</span><input value={f.client_nom ?? ''} onChange={(e) => maj({ client_nom: e.target.value })} /></label>
              <label className="adm-champ"><span>E-mail</span><input type="email" value={f.client_email ?? ''} onChange={(e) => maj({ client_email: e.target.value })} /></label>
              <label className="adm-champ"><span>Pays</span><input value={f.client_pays ?? ''} onChange={(e) => maj({ client_pays: e.target.value })} /></label>
            </div>
            <label className="adm-champ"><span>Adresse de facturation</span><textarea rows={2} value={f.client_adresse ?? ''} onChange={(e) => maj({ client_adresse: e.target.value })} /></label>
            {!f.inscription_id && (
              <label className="adm-champ"><span>Rattacher à une demande (facultatif)</span>
                <select value="" onChange={(e) => { const d = data.demandes.find((x) => x.id === Number(e.target.value)); if (d) maj({ inscription_id: d.id, client_organisation: f.client_organisation || d.organisation, client_nom: f.client_nom || d.contact_nom, client_email: f.client_email || d.contact_email, client_pays: f.client_pays || d.pays || '' }); }}>
                  <option value="">—</option>{data.demandes.filter((d) => !d.archivee).map((d) => <option key={d.id} value={d.id}>{d.numero} · {d.organisation}</option>)}
                </select></label>
            )}
          </section>

          <section className="adm-carte">
            <div className="adm-carte__tete"><h2>Lignes</h2>
              <label className="adm-champ adm-champ--ligne"><span>Devise</span><select value={f.devise} onChange={(e) => maj({ devise: e.target.value as Devise })}>{Object.entries(DEVISES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            </div>
            <div className="adm-lignes">
              <div className="adm-lignes__tete" aria-hidden="true"><span>Désignation</span><span>Qté</span><span>Prix unitaire</span><span>Montant</span><span /></div>
              {f.lignes.map((l, i) => (
                <div key={i} className="adm-lignes__l">
                  <span className="adm-lignes__des">
                    <input aria-label={`Désignation ligne ${i + 1}`} placeholder="Désignation" value={l.designation} onChange={(e) => majLigne(i, { designation: e.target.value })} />
                    <input aria-label={`Détail ligne ${i + 1}`} placeholder="Détail (dates, lieu…) — facultatif" value={l.detail ?? ''} onChange={(e) => majLigne(i, { detail: e.target.value })} className="adm-petit" />
                  </span>
                  <input aria-label={`Quantité ligne ${i + 1}`} type="number" min={0} value={l.quantite} onChange={(e) => majLigne(i, { quantite: Number(e.target.value) })} />
                  <input aria-label={`Prix unitaire ligne ${i + 1}`} type="number" min={0} step="any" value={l.prix} onChange={(e) => majLigne(i, { prix: Number(e.target.value) })} />
                  <strong className="adm-num">{montant((Number(l.quantite) || 0) * (Number(l.prix) || 0), f.devise)}</strong>
                  <button type="button" className="adm-icone" aria-label={`Supprimer la ligne ${i + 1}`} onClick={() => maj({ lignes: f.lignes.filter((_, j) => j !== i) })} disabled={f.lignes.length === 1}><Trash2 /></button>
                </div>
              ))}
            </div>
            <div className="adm-boutons">
              <button type="button" className="adm-btn adm-btn--clair" onClick={() => maj({ lignes: [...f.lignes, { designation: '', detail: '', quantite: 1, prix: 0 }] })}><Plus aria-hidden="true" /> Ligne libre</button>
              <select aria-label="Ajouter une formation du catalogue" value="" onChange={(e) => ajouterFormation(e.target.value)}>
                <option value="">+ Formation du catalogue…</option>{FORMATIONS.map((x) => <option key={x.code} value={x.code}>{x.code} · {x.intitule.slice(0, 60)}</option>)}
              </select>
            </div>
            {f.devise !== 'EUR' && <p className="adm-sous">Les prix du catalogue sont en euros : en {DEVISES[f.devise]}, saisissez vous-même les prix unitaires.</p>}
            <div className="adm-totaux">
              <label className="adm-champ adm-champ--ligne"><span>Remise (%)</span><input type="number" min={0} max={100} step="any" value={f.remise_pct} onChange={(e) => maj({ remise_pct: Number(e.target.value) })} /></label>
              <dl>
                {t.remise > 0 && <><div><dt>Sous-total</dt><dd>{montant(t.sous, f.devise)}</dd></div><div><dt>Remise</dt><dd>- {montant(t.remise, f.devise)}</dd></div></>}
                <div className="adm-totaux__total"><dt>Total</dt><dd>{montant(t.total, f.devise)}</dd></div>
              </dl>
            </div>
          </section>

          <section className="adm-carte">
            <h2>Conditions</h2>
            <label className="adm-champ"><span>Validité (jours)</span><input type="number" min={1} max={365} value={f.validite_jours} onChange={(e) => maj({ validite_jours: Number(e.target.value) })} /></label>
            <label className="adm-champ"><span>Modalités de règlement</span><textarea rows={4} value={f.conditions ?? ''} onChange={(e) => maj({ conditions: e.target.value })} placeholder="Renseignez vos coordonnées bancaires dans « Textes par défaut » pour qu’elles soient reprises automatiquement." /></label>
            <label className="adm-champ"><span>Remarques</span><textarea rows={3} value={f.notes ?? ''} onChange={(e) => maj({ notes: e.target.value })} /></label>
          </section>
        </div>

        <aside className="adm-pile adm-editeur__cote">
          <section className="adm-carte">
            <h2>Actions</h2>
            <div className="adm-boutons adm-boutons--col">
              <button type="button" className="adm-btn adm-btn--primaire" disabled={occupe || !modifie} onClick={() => faire(sauver, 'Proforma enregistrée.')}><Save aria-hidden="true" /> {f.id ? 'Enregistrer' : 'Créer la proforma'}</button>
              <button type="button" className="adm-btn adm-btn--clair" disabled={occupe} onClick={pdf}><FileDown aria-hidden="true" /> Télécharger le PDF</button>
              <button type="button" className="adm-btn adm-btn--clair" disabled={occupe || !f.client_email} title={f.client_email ? '' : 'Indiquez l’e-mail du client'}
                onClick={() => faire(async () => { await sauver(); setEnvoi(true); }, '')}><Send aria-hidden="true" /> Envoyer au client</button>
              {f.id && <button type="button" className="adm-btn adm-btn--clair" onClick={dupliquer}><Copy aria-hidden="true" /> Dupliquer</button>}
              {f.id && <button type="button" className="adm-btn adm-btn--danger" onClick={supprimer} disabled={occupe}><Trash2 aria-hidden="true" /> Supprimer</button>}
            </div>
            {msg && <p className="adm-info" role="status">{msg}</p>}
          </section>
          {f.id && (
            <section className="adm-carte">
              <h2>Statut</h2>
              <div className="adm-statuts" role="group" aria-label="Statut de la proforma">
                {STATUTS_PROFORMA.map((s) => <button key={s.k} type="button" disabled={occupe} aria-pressed={f.statut === s.k} className={`adm-statut adm-statut--${s.ton}`} onClick={() => f.statut !== s.k && changerStatut(s.k)}>{s.label}</button>)}
              </div>
              <p className="adm-sous">« Envoyée » est appliqué automatiquement après l’envoi par e-mail.</p>
            </section>
          )}
        </aside>
      </div>

      {envoi && f.id && f.client_email && (
        <Composer titre={`Envoyer la proforma ${f.numero ?? ''}`} a={[f.client_email]} cible={f.numero} proformaDe={f.id} proformaNumero={f.numero}
          sujet={`Facture proforma ${f.numero ?? ''} · CRF Perfection`}
          message={`Bonjour${f.client_nom ? ' ' + f.client_nom : ''},\n\nVeuillez trouver ci-joint notre facture proforma ${f.numero ?? ''}${demande ? `, suite à votre demande ${demande.numero}` : ''}.\n\nNous restons à votre disposition pour toute question.\n`}
          fermer={() => setEnvoi(false)}
          apres={async () => {
            await db.patch(`proformas?id=eq.${f.id}`, { statut: 'envoyee', updated_at: new Date().toISOString() });
            if (demande && ['nouvelle', 'contactee'].includes(demande.statut)) await db.patch(`inscriptions?id=eq.${demande.id}`, { statut: 'proposition_envoyee', updated_at: new Date().toISOString() });
            setF({ ...f, statut: 'envoyee' }); await actualiser(); setMsg(demande ? 'Proforma envoyée. Demande passée à « Proposition envoyée ».' : 'Proforma envoyée.');
          }} />
      )}
    </div>
  );
}
