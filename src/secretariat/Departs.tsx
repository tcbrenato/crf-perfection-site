import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Plus, Save, FileDown, FileText, Printer, Copy, Trash2, ChevronLeft, X, Hash, Mail, RefreshCw, Paperclip, Table } from 'lucide-react';
import { db, rpc, fichiers, telechargerCsv, sessionCourante } from '@/admin/session';
import { dateCourte } from '@/admin/donnees';
import { formatReference, nomFichier, dateLongue, DEFAUTS, type Courrier } from '@/admin/courrier/modele';
import { STATUTS_DEPART, statutCourrier, telecharger, Dossiers, PieceJointe, Suivi, type Ligne } from './commun';

/** Cachet signé du DG : stocké en base, lisible uniquement par les comptes connectés (administration, secrétariat). */
let cachetMemo: Promise<ArrayBuffer | null> | null = null;
function cachetDg() {
  if (!cachetMemo) cachetMemo = db.get<{ data: string }[]>('ressources?select=data&cle=eq.cachet_dg')
    .then((r) => (r[0] ? Uint8Array.from(atob(r[0].data), (c) => c.charCodeAt(0)).buffer : null)).catch(() => { cachetMemo = null; return null; });
  return cachetMemo;
}
const genererPdf = async (c: Courrier) => { const [{ courrierPdf }, cachet] = await Promise.all([import('@/admin/courrier/pdf'), c.cachet ? cachetDg() : Promise.resolve(null)]); return courrierPdf(c, cachet); };
/** Les formations phares (axe 1) du catalogue publié : intitulé court, dates, lieu. Rien n'est saisi à la main. */
const tableauPhares = async (langue: 'fr' | 'en') => {
  if (langue === 'en') {
    const { FORMATIONS_EN_LISTE } = await import('@content/en/catalogue');
    const lignes = FORMATIONS_EN_LISTE.filter((f) => f.famille === 'T').map((f) => `| ${f.intitule.split(': ')[0]} | ${f.periode ?? ''} | ${f.lieu ?? ''} |`);
    return ['| Course | Dates | Venue |', ...lignes].join('\n');
  }
  const { FORMATIONS } = await import('@content/catalogue');
  const lignes = FORMATIONS.filter((f) => f.famille === 'T').map((f) => {
    const s = f.sessions[0];
    return `| ${f.intitule.split(' : ')[0]} | ${f.periode ?? ''} | ${s ? `${s.ville} (${s.pays})` : f.lieu ?? ''} |`;
  });
  return ['| Formation | Dates | Lieu |', ...lignes].join('\n');
};
const genererDocx = async (c: Courrier) => { const [{ courrierDocx }, cachet] = await Promise.all([import('@/admin/courrier/docx'), c.cachet ? cachetDg() : Promise.resolve(null)]); return courrierDocx(c, cachet); };

/* — Courrier départ : registre + rédaction — */
export function Departs({ liste, recharger, parametres, ouvrir, fermerOuvert }: {
  liste: Ligne[]; recharger: () => Promise<void>; parametres: Record<string, string>; ouvrir: Courrier | null; fermerOuvert: () => void;
}) {
  const [edition, setEdition] = useState<Courrier | null>(null);
  const [q, setQ] = useState('');
  const [statut, setStatut] = useState('');
  const [dossier, setDossier] = useState('');
  const [annee, setAnnee] = useState(String(new Date().getFullYear()));
  useEffect(() => { if (ouvrir) { setEdition(ouvrir); fermerOuvert(); } }, [ouvrir, fermerOuvert]);

  const departs = liste.filter((c) => c.sens === 'depart');
  const annees = [...new Set([String(new Date().getFullYear()), ...departs.map((c) => String(c.annee))])].sort().reverse();
  const dossiers = [...new Set(departs.map((c) => c.dossier).filter(Boolean) as string[])].sort();
  const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const filtres = useMemo(() => departs.filter((c) => (!annee || String(c.annee) === annee) && (!statut || c.statut === statut) && (!dossier || c.dossier === dossier)
    && (!q || norm([c.reference, c.objet, c.dest_organisation, c.dest_titre, c.dest_nom, c.mots_cles].join(' ')).includes(norm(q)))), [departs, q, statut, annee, dossier]); // eslint-disable-line react-hooks/exhaustive-deps

  const exporter = () => telechargerCsv([
    ['Référence', 'Date', 'Destinataire', 'Organisation', 'Objet', 'Dossier', 'Signataire', 'Statut', 'Envoyé le'],
    ...filtres.map((c) => [c.reference, dateCourte(c.date_courrier), [c.dest_titre, c.dest_nom].filter(Boolean).join(' '), c.dest_organisation, c.objet, c.dossier, c.signataire_nom, statutCourrier(c.statut).label, c.envoye_le ? dateCourte(c.envoye_le) : '']),
  ], `registre-depart-${annee || 'tous'}.csv`);
  const nouveauCourrier = async () => { const { nouveau } = await import('@/admin/courrier/modele'); setEdition(nouveau(parametres)); };

  if (edition) return <Editeur c0={edition} parametres={parametres} liste={liste} fermer={() => { setEdition(null); recharger(); }} />;

  return (
    <div className="adm-pile">
      <div className="adm-actions-rapides">
        <button type="button" className="adm-btn adm-btn--primaire" onClick={nouveauCourrier}><Plus aria-hidden="true" /> Nouveau courrier</button>
        <button type="button" className="adm-btn adm-btn--clair" onClick={exporter} disabled={!filtres.length}><FileDown aria-hidden="true" /> Registre départ (CSV)</button>
      </div>
      <div className="adm-kpis adm-kpis--petits">
        {(Object.keys(STATUTS_DEPART) as (keyof typeof STATUTS_DEPART)[]).map((k) => (
          <button key={k} type="button" className={`adm-kpi adm-kpi--${k === 'brouillon' ? 'bordeaux' : 'navy'}`} onClick={() => setStatut(statut === k ? '' : k)} aria-pressed={statut === k}>
            <strong>{departs.filter((c) => c.statut === k && (!annee || String(c.annee) === annee)).length}</strong><span className="adm-kpi__label">{STATUTS_DEPART[k].label}s</span>
          </button>
        ))}
      </div>
      <div className="adm-filtres">
        <label className="adm-recherche"><Search aria-hidden="true" /><input type="search" placeholder="Référence, objet, destinataire, mot-clé…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" /></label>
        <select aria-label="Année" value={annee} onChange={(e) => setAnnee(e.target.value)}><option value="">Toutes les années</option>{annees.map((a) => <option key={a}>{a}</option>)}</select>
        <select aria-label="Dossier" value={dossier} onChange={(e) => setDossier(e.target.value)}><option value="">Tous les dossiers</option>{dossiers.map((d) => <option key={d}>{d}</option>)}</select>
        <select aria-label="Statut" value={statut} onChange={(e) => setStatut(e.target.value)}><option value="">Tous les statuts</option>{Object.entries(STATUTS_DEPART).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}</select>
      </div>
      <div className="adm-table">
        <table>
          <thead><tr><th>Référence</th><th>Date</th><th>Destinataire</th><th>Objet</th><th>Dossier</th><th>Statut</th></tr></thead>
          <tbody>{filtres.map((c) => { const s = statutCourrier(c.statut); return (
            <tr key={c.id} onClick={() => setEdition(c)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setEdition(c)}>
              <td><strong>{c.reference || '—'}</strong></td>
              <td>{dateCourte(c.date_courrier)}</td>
              <td><strong>{c.dest_organisation || c.dest_nom || c.dest_titre || '—'}</strong><small>{[c.dest_titre, c.dest_nom].filter(Boolean).join(' · ')}</small></td>
              <td>{c.objet || <small>Sans objet</small>}{c.fichier_path && <small><Paperclip className="sec-ico" aria-hidden="true" /> {c.fichier_nom}</small>}</td>
              <td>{c.dossier ?? <small>—</small>}</td>
              <td><span className={`adm-badge adm-badge--${s.ton}`}>{s.label}</span></td>
            </tr>
          ); })}</tbody>
        </table>
        {!filtres.length && <div className="adm-vide adm-vide--grand"><Mail aria-hidden="true" /><p>{departs.length ? 'Aucun courrier ne correspond.' : 'Aucun courrier départ. Cliquez sur « Nouveau courrier » : le papier à en-tête, la mise en page et le cachet sont appliqués automatiquement.'}</p></div>}
      </div>
    </div>
  );
}

/* — Valeurs par défaut des nouveaux courriers — */
export function ParametresCourrier({ valeurs, fermer, actualiser }: { valeurs: Record<string, string>; fermer?: () => void; actualiser: () => Promise<void> }) {
  const cles = ['courrier_ville', 'courrier_format_ref', 'courrier_format_arrivee', 'courrier_signataire_titre', 'courrier_signataire_nom', 'courrier_politesse'] as const;
  const [v, setV] = useState(Object.fromEntries(cles.map((k) => [k, valeurs[k] ?? ''])) as Record<(typeof cles)[number], string>);
  const [msg, setMsg] = useState('');
  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg('');
    try { for (const k of cles) await db.patch(`parametres?cle=eq.${k}`, { valeur: v[k], updated_at: new Date().toISOString() }); await actualiser(); setMsg('Enregistré : repris sur les prochains courriers.'); }
    catch (x) { setMsg((x as Error).message); }
  };
  return (
    <form className="adm-carte" onSubmit={enregistrer}>
      <div className="adm-carte__tete"><h2>Valeurs par défaut des courriers</h2>{fermer && <button type="button" className="adm-icone" onClick={fermer} aria-label="Fermer"><X /></button>}</div>
      <div className="adm-grille-champs">
        <label className="adm-champ"><span>Ville</span><input value={v.courrier_ville} onChange={(e) => setV({ ...v, courrier_ville: e.target.value })} placeholder="Ex. : Cotonou" /></label>
        <label className="adm-champ"><span>Format de référence</span><input value={v.courrier_format_ref} onChange={(e) => setV({ ...v, courrier_format_ref: e.target.value })} />
          <small className="adm-sous">{'{n}'} = numéro (001), {'{annee}'} = année. Aperçu : {formatReference(v.courrier_format_ref, 1, new Date().getFullYear())}</small></label>
        <label className="adm-champ"><span>Format du n° d’arrivée</span><input value={v.courrier_format_arrivee} onChange={(e) => setV({ ...v, courrier_format_arrivee: e.target.value })} />
          <small className="adm-sous">Aperçu : {formatReference(v.courrier_format_arrivee, 1, new Date().getFullYear())}</small></label>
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
function Editeur({ c0, parametres, liste, fermer }: { c0: Courrier; parametres: Record<string, string>; liste: Ligne[]; fermer: () => void }) {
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
    const { id: _i, annee: _a, chrono: _c, created_at: _cr, statut: _s, auteur: _au, fichier_path: _f, fichier_nom: _fn, ...reste } = x as Ligne;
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
    const n = await rpc<number>('courrier_numeroter', { p_id: x.id });
    const reference = formatReference(parametres.courrier_format_ref, n, x.annee ?? new Date().getFullYear());
    await db.patch(`courriers?id=eq.${x.id}`, { reference, updated_at: new Date().toISOString() });
    setC({ ...x, chrono: n, reference });
  }, 'Numéro attribué (registre chronologique de l’année).');
  const pdf = () => faire(async () => { telecharger(new Blob([(await genererPdf(c)).bytes], { type: 'application/pdf' }), `${nomFichier(c)}.pdf`); }, '');
  const word = () => faire(async () => { telecharger(await genererDocx(c), `${nomFichier(c)}.docx`); }, '');
  const imprimer = () => { const w = window.open(apercu, '_blank'); if (!w) setMsg('Autorisez les fenêtres pour imprimer.'); };
  const statut = (s: NonNullable<Courrier['statut']>) => faire(() => sauver({ statut: s, ...(s === 'envoye' && !c.envoye_le ? { envoye_le: new Date().toISOString().slice(0, 10) } : {}) }), `Statut : ${statutCourrier(s).label}.`);
  const dupliquer = () => { const { id: _i, chrono: _c, reference: _r, statut: _s, envoye_le: _e, created_at: _cr, fichier_path: _f, fichier_nom: _fn, ...reste } = c as Ligne; setC({ ...reste, reference: null, date_courrier: new Date().toISOString().slice(0, 10) }); setModifie(true); setMsg('Copie prête : enregistrez-la, puis attribuez-lui un numéro.'); };
  const supprimer = () => window.confirm('Supprimer définitivement ce courrier ?') && faire(async () => { if (c.fichier_path) await fichiers.supprimer(c.fichier_path); await db.del(`courriers?id=eq.${c.id}`); fermer(); }, '');
  const origine = c.reponse_a ? liste.find((x) => x.id === c.reponse_a) : null;
  const st = statutCourrier(c.statut ?? 'brouillon');
  /** Langue des mentions fixes ; les valeurs par défaut non modifiées (appel, politesse, titre du signataire) suivent. */
  const changerLangue = (l: 'fr' | 'en') => {
    const de = DEFAUTS[l === 'en' ? 'fr' : 'en']; const vers = DEFAUTS[l];
    const suit = (k: 'salutation' | 'politesse' | 'signataire_titre') => ((c[k] ?? '').trim() === de[k] ? { [k]: vers[k] } : {});
    maj({ langue: l, ...suit('salutation'), ...suit('politesse'), ...suit('signataire_titre') });
  };
  /** Ajoute un bloc à la fin du texte, séparé par une ligne vide. */
  const ajouterAuCorps = (bloc: string) => { const avant = (c.corps ?? '').replace(/\s+$/, ''); maj({ corps: `${avant}${avant ? '\n\n' : ''}${bloc}\n\n` }); };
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
        <button type="button" className="adm-btn adm-btn--clair" onClick={() => (!modifie || window.confirm('Quitter sans enregistrer ?')) && fermer()}><ChevronLeft aria-hidden="true" /> Courrier départ</button>
        <div><h2>{c.objet || 'Nouveau courrier'}</h2><p className="adm-sous">{c.reference || 'Sans numéro'} · {c.date_courrier ? dateLongue(c.date_courrier, c.langue === 'en' ? 'en' : 'fr') : ''}{modifie ? ' · modifications non enregistrées' : ''}</p></div>
        <span className={`adm-badge adm-badge--${st.ton}`}>{st.label}</span>
      </div>

      <div className="adm-courrier">
        <div className="adm-pile">
          <section className="adm-carte">
            <h2>Références</h2>
            <div className="adm-grille-champs">
              {champ('ville', 'Ville', { ph: 'Ex. : Cotonou' })}
              {champ('date_courrier', 'Date', { type: 'date' })}
              <label className="adm-champ"><span>Langue du courrier</span>
                <select value={c.langue === 'en' ? 'en' : 'fr'} onChange={(e) => changerLangue(e.target.value as 'fr' | 'en')}>
                  <option value="fr">Français</option><option value="en">Anglais (English)</option>
                </select>
                <small className="adm-sous">Date, « Objet », « P.J. », « Copie » et tableau des formations dans cette langue.</small>
              </label>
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
            {champ('corps', 'Texte du courrier', { lignes: 14, aide: 'Laissez une ligne vide entre deux paragraphes. Au-delà d’une page, la suite passe automatiquement en page 2 (sans en-tête, avec le pied de page). Tableau : collez-le depuis Word ou Excel, ou une ligne par rangée avec « | » entre les colonnes ; la première rangée sert d’en-tête.' })}
            <div className="adm-actions-rapides">
              <button type="button" className="adm-btn adm-btn--clair" onClick={() => ajouterAuCorps(c.langue === 'en' ? '| Course | Dates | Venue |\n| … | … | … |' : '| Formation | Dates | Lieu |\n| … | … | … |')}><Table aria-hidden="true" /> Insérer un tableau</button>
              <button type="button" className="adm-btn adm-btn--clair" onClick={() => faire(async () => ajouterAuCorps(await tableauPhares(c.langue === 'en' ? 'en' : 'fr')), '')}><Table aria-hidden="true" /> Tableau des formations phares</button>
            </div>
            {champ('politesse', 'Formule de politesse', { lignes: 2, aide: '{salutation_courte} reprend l’appel sans la virgule.' })}
          </section>

          <section className="adm-carte">
            <h2>Classement</h2>
            {origine && <p className="adm-info">En réponse au courrier reçu {origine.reference ?? ''} de {origine.expediteur ?? '—'} : « {origine.objet} »</p>}
            <div className="adm-grille-champs">
              <label className="adm-champ"><span>Dossier</span><input list="dossiers-depart" value={t('dossier')} onChange={(e) => maj({ dossier: e.target.value })} placeholder="Ex. : Partenariats" /></label>
              {champ('mots_cles', 'Mots-clés (facultatif)')}
            </div>
            <Dossiers id="dossiers-depart" liste={liste} />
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
              {(Object.keys(STATUTS_DEPART) as (keyof typeof STATUTS_DEPART)[]).map((k) => (
                <button key={k} type="button" disabled={occupe} aria-pressed={(c.statut ?? 'brouillon') === k} className={`adm-statut adm-statut--${STATUTS_DEPART[k].ton}`} onClick={() => (c.statut ?? 'brouillon') !== k && statut(k)}>{STATUTS_DEPART[k].label}</button>
              ))}
            </div>
            <div className="adm-boutons">
              {c.id && <button type="button" className="adm-lien" onClick={dupliquer}><Copy aria-hidden="true" /> Dupliquer</button>}
              {c.id && <button type="button" className="adm-lien adm-lien--danger" onClick={supprimer}><Trash2 aria-hidden="true" /> Supprimer</button>}
              <span className="adm-sous">{pages ? `${pages} page${pages > 1 ? 's' : ''}` : <><RefreshCw aria-hidden="true" className="adm-tourne" /> Aperçu…</>}{c.envoye_le ? ` · envoyé le ${dateCourte(c.envoye_le)}` : ''}</span>
            </div>
            {msg && <p className="adm-info" role="status">{msg}</p>}
          </div>
          {c.id && <div className="adm-carte"><PieceJointe c={c as Ligne} libelle="Copie signée ou accusé de réception (scan)" apres={(x) => setC((v) => ({ ...v, ...x }))} /></div>}
          {c.id && <Suivi id={c.id} version={`${c.statut}${c.reference}${c.dossier}`} />}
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
