/** Administration du vivier de formateurs : candidatures, validation, publication, retrait, suppression. */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, X, FileText, Save, Trash2, UploadCloud, UserRound, Download } from 'lucide-react';
import { db, action, stockage, telechargerCsv } from '../session';
import { dateCourte } from '../donnees';
import { THEMES } from '@content/offres';

interface Formateur {
  id: number; created_at: string; updated_at: string; statut: 'candidat' | 'valide' | 'publie' | 'retire'; slug: string | null;
  nom: string; titre: string; domaines: string[]; langues: string[]; pays: string; bio: string; photo_publique: string | null;
  email: string; telephone: string | null; annees_experience: number | null; diplomes: string | null; langues_autres: string | null; disponibilite: string | null;
  cv_path: string | null; photo_path: string | null; tarif: string | null; notes_admin: string | null;
  consentement_traitement_at: string; consentement_publication_at: string; publie_le: string | null; retire_le: string | null;
}
const STATUTS = {
  candidat: { label: 'Candidat', ton: 'alerte' }, valide: { label: 'Validé', ton: 'info' },
  publie: { label: 'Publié', ton: 'succes' }, retire: { label: 'Retiré', ton: 'neutre' },
} as const;
const DOMAINES = THEMES.map((t) => t.titre);
const prive = stockage('formateurs');
const publicStock = stockage('formateurs-public');
const slugDe = (nom: string) => nom.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
/** Chemin d'une photo publique à partir de son URL. */
const cheminPublic = (url: string | null) => (url ? url.split('/formateurs-public/')[1] ?? null : null);

export function Formateurs() {
  const [liste, setListe] = useState<Formateur[]>([]);
  const [seuil, setSeuil] = useState('8');
  const [q, setQ] = useState('');
  const [statut, setStatut] = useState('');
  const [domaine, setDomaine] = useState('');
  const [ouvert, setOuvert] = useState<number | null>(null);
  const [msg, setMsg] = useState('');

  const charger = useCallback(async () => {
    try {
      const [l, p] = await Promise.all([db.get<Formateur[]>('formateurs?select=*&order=created_at.desc'), db.get<{ valeur: string }[]>('parametres?select=valeur&cle=eq.formateurs_seuil')]);
      setListe(l); if (p[0]) setSeuil(p[0].valeur);
    } catch (e) { setMsg((e as Error).message); }
  }, []);
  useEffect(() => { charger(); }, [charger]);

  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const filtres = useMemo(() => liste.filter((f) => (!statut || f.statut === statut) && (!domaine || f.domaines.includes(domaine))
    && (!q || norm(`${f.nom} ${f.titre} ${f.pays} ${f.email}`).includes(norm(q)))), [liste, q, statut, domaine]); // eslint-disable-line react-hooks/exhaustive-deps
  const publies = liste.filter((f) => f.statut === 'publie').length;
  const fiche = liste.find((f) => f.id === ouvert) ?? null;

  const enregistrerSeuil = async () => {
    const n = Math.max(1, Math.min(200, Number(seuil) || 8));
    await db.patch('parametres?cle=eq.formateurs_seuil', { valeur: String(n), updated_at: new Date().toISOString() });
    setSeuil(String(n)); setMsg(`Seuil enregistré : la page « Nos experts » apparaîtra à partir de ${n} profils publiés.`);
  };
  const publierSite = async () => {
    try { const r = await action<{ mode: string }>({ action: 'publier_site' }); setMsg(r.mode === 'immediat' ? 'Publication du site lancée (3 à 5 minutes).' : 'Les profils publiés apparaîtront sur le site à la prochaine publication automatique (6 h 23, 12 h 23, 18 h 23, heure du Bénin).'); }
    catch (e) { setMsg((e as Error).message); }
  };

  return (
    <div className={`adm-demandes${fiche ? ' avec-fiche' : ''}`}>
      <div className="adm-pile">
        <div className="adm-kpis adm-kpis--petits">
          {(Object.keys(STATUTS) as (keyof typeof STATUTS)[]).map((k) => (
            <button key={k} type="button" className={`adm-kpi adm-kpi--${k === 'candidat' ? 'bordeaux' : 'navy'}`} aria-pressed={statut === k} onClick={() => setStatut(statut === k ? '' : k)}>
              <strong>{liste.filter((f) => f.statut === k).length}</strong><span className="adm-kpi__label">{STATUTS[k].label}s</span>
              {k === 'publie' && <small>{publies >= Number(seuil) ? 'page « Nos experts » visible' : `page visible à partir de ${seuil}`}</small>}
            </button>
          ))}
        </div>
        <div className="adm-carte adm-bandeau">
          <div><h2>Publication des profils</h2>
            <p className="adm-sous">Seuls les profils « Publiés » apparaissent sur le site, avec nom, photo, titre, domaines, pays, langues et biographie. Coordonnées, tarif et CV restent privés.</p></div>
          <div className="adm-boutons">
            <label className="adm-champ adm-champ--ligne"><span>Seuil</span><input type="number" min={1} max={200} value={seuil} onChange={(e) => setSeuil(e.target.value)} /></label>
            <button type="button" className="adm-btn adm-btn--clair" onClick={enregistrerSeuil}>Enregistrer le seuil</button>
            <button type="button" className="adm-btn adm-btn--primaire" onClick={publierSite}><UploadCloud aria-hidden="true" /> Publier sur le site</button>
          </div>
        </div>
        {msg && <p className="adm-info" role="status">{msg}</p>}
        <div className="adm-filtres">
          <label className="adm-recherche"><Search aria-hidden="true" /><input type="search" placeholder="Nom, titre, pays, e-mail…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" /></label>
          <select aria-label="Domaine" value={domaine} onChange={(e) => setDomaine(e.target.value)}><option value="">Tous les domaines</option>{DOMAINES.map((d) => <option key={d}>{d}</option>)}</select>
          <select aria-label="Statut" value={statut} onChange={(e) => setStatut(e.target.value)}><option value="">Tous les statuts</option>{Object.entries(STATUTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}</select>
          <button type="button" className="adm-btn adm-btn--clair" disabled={!filtres.length} onClick={() => telechargerCsv([['Nom', 'Titre', 'Pays', 'Domaines', 'Langues', 'Expérience', 'Statut', 'Reçu le'], ...filtres.map((f) => [f.nom, f.titre, f.pays, f.domaines.join(' | '), f.langues.join(', '), f.annees_experience, STATUTS[f.statut].label, dateCourte(f.created_at)])], 'formateurs.csv')}><Download aria-hidden="true" /> Exporter</button>
        </div>
        <div className="adm-table">
          <table>
            <thead><tr><th>Formateur</th><th>Domaines</th><th>Pays</th><th>Statut</th></tr></thead>
            <tbody>{filtres.map((f) => (
              <tr key={f.id} className={f.id === ouvert ? 'is-sel' : ''} onClick={() => setOuvert(f.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setOuvert(f.id)}>
                <td><strong>{f.nom}</strong><small>{f.titre}</small></td>
                <td><small>{f.domaines.join(' · ')}</small></td>
                <td>{f.pays}</td>
                <td><span className={`adm-badge adm-badge--${STATUTS[f.statut].ton}`}>{STATUTS[f.statut].label}</span></td>
              </tr>
            ))}</tbody>
          </table>
          {!filtres.length && <p className="adm-vide">{liste.length ? 'Aucun profil ne correspond.' : 'Aucune candidature pour l’instant. Le formulaire est sur /devenir-formateur.'}</p>}
        </div>
      </div>
      {fiche && <Fiche f0={fiche} fermer={() => setOuvert(null)} apres={charger} />}
    </div>
  );
}

function Fiche({ f0, fermer, apres }: { f0: Formateur; fermer: () => void; apres: () => Promise<void> }) {
  const [f, setF] = useState<Formateur>(f0);
  const [photo, setPhoto] = useState('');
  const [msg, setMsg] = useState('');
  const [occupe, setOccupe] = useState(false);
  useEffect(() => { setMsg(''); }, [f0.id]);
  useEffect(() => { setF(f0); }, [f0.id, f0.updated_at]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let u = '';
    setPhoto('');
    if (f0.photo_path) prive.lire(f0.photo_path).then((b) => { u = URL.createObjectURL(b); setPhoto(u); }).catch(() => {});
    return () => { if (u) URL.revokeObjectURL(u); };
  }, [f0.photo_path]);
  const maj = (x: Partial<Formateur>) => setF({ ...f, ...x });
  const faire = async (fn: () => Promise<unknown>, ok: string) => { setOccupe(true); setMsg(''); try { await fn(); await apres(); setMsg(ok); } catch (e) { setMsg((e as Error).message); } finally { setOccupe(false); } };
  const champs = () => ({
    nom: f.nom.trim(), titre: f.titre.trim(), domaines: f.domaines, langues: f.langues, pays: f.pays.trim(), bio: f.bio.trim().slice(0, 400),
    slug: f.slug?.trim() ? slugDe(f.slug) : null, tarif: f.tarif?.trim() || null, notes_admin: f.notes_admin?.trim() || null, updated_at: new Date().toISOString(),
  });
  const enregistrer = () => faire(() => db.patch(`formateurs?id=eq.${f.id}`, champs()), 'Enregistré.');
  const retirerPhotoPublique = async () => { const c = cheminPublic(f.photo_publique); if (c) await publicStock.supprimer(c); };
  const changer = (s: Formateur['statut']) => faire(async () => {
    const base: Record<string, unknown> = { ...champs(), statut: s };
    if (s === 'publie') {
      if (!f.photo_path) throw new Error('Aucune photo : impossible de publier ce profil.');
      if (!f.bio.trim() || !f.domaines.length) throw new Error('Biographie et domaines requis avant publication.');
      const slug = slugDe(f.slug || f.nom);
      if (!slug) throw new Error('Identifiant de page (slug) invalide.');
      await retirerPhotoPublique();
      const b = await prive.lire(f.photo_path);
      const ext = f.photo_path.split('.').pop() ?? 'jpg';
      const chemin = `${slug}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      await publicStock.envoyer(chemin, b);
      Object.assign(base, { slug, photo_publique: publicStock.urlPublique(chemin), publie_le: new Date().toISOString(), retire_le: null });
    } else {
      await retirerPhotoPublique();
      Object.assign(base, { photo_publique: null, ...(s === 'retire' ? { retire_le: new Date().toISOString() } : {}) });
    }
    await db.patch(`formateurs?id=eq.${f.id}`, base);
  }, s === 'publie' ? 'Profil publié : il apparaîtra sur le site à la prochaine publication.' : s === 'retire' ? 'Profil retiré du site (effectif à la prochaine publication).' : `Statut : ${STATUTS[s].label}.`);
  const voirCv = async () => {
    try { const b = await prive.lire(f.cv_path!); const u = URL.createObjectURL(b); window.open(u, '_blank'); setTimeout(() => URL.revokeObjectURL(u), 60_000); } catch (e) { setMsg((e as Error).message); }
  };
  const supprimer = () => window.confirm(`Supprimer définitivement la candidature de ${f.nom}, son CV et sa photo ? (droit à l’effacement)`) && faire(async () => {
    await retirerPhotoPublique();
    for (const c of [f.cv_path, f.photo_path]) if (c) await prive.supprimer(c);
    await db.del(`formateurs?id=eq.${f.id}`); fermer();
  }, 'Candidature supprimée.');

  return (
    <aside className="adm-fiche" aria-label={`Formateur ${f.nom}`}>
      <div className="adm-fiche__tete">
        <button type="button" className="adm-icone" onClick={fermer} aria-label="Fermer"><X /></button>
        <div><p className="adm-sous">Reçu le {dateCourte(f.created_at)}{f.publie_le ? ` · publié le ${dateCourte(f.publie_le)}` : ''}</p><h2>{f.nom}</h2></div>
        <span className={`adm-badge adm-badge--${STATUTS[f.statut].ton}`}>{STATUTS[f.statut].label}</span>
      </div>
      <section className="adm-bloc">
        <h3>Statut</h3>
        <div className="adm-statuts" role="group" aria-label="Statut">
          {(Object.keys(STATUTS) as (keyof typeof STATUTS)[]).map((k) => <button key={k} type="button" disabled={occupe} aria-pressed={f.statut === k} className={`adm-statut adm-statut--${STATUTS[k].ton}`} onClick={() => f.statut !== k && changer(k)}>{STATUTS[k].label}</button>)}
        </div>
        <p className="adm-sous">« Retiré » : à utiliser quand la personne demande le retrait de son profil. « Supprimer » efface tout (droit à l’effacement).</p>
        {msg && <p className="adm-info" role="status">{msg}</p>}
      </section>
      <section className="adm-bloc">
        <div className="formateur-adm__tete">
          {photo ? <img src={photo} alt="" className="formateur-adm__photo" /> : <span className="formateur-adm__photo" aria-hidden="true"><UserRound /></span>}
          <div className="adm-boutons">
            {f.cv_path ? <button type="button" className="adm-btn adm-btn--clair" onClick={voirCv}><FileText aria-hidden="true" /> Voir le CV</button> : <span className="adm-sous">CV non reçu</span>}
          </div>
        </div>
        <h3>Profil public</h3>
        <div className="adm-grille-champs">
          <label className="adm-champ"><span>Nom</span><input value={f.nom} onChange={(e) => maj({ nom: e.target.value })} /></label>
          <label className="adm-champ"><span>Titre ou fonction</span><input value={f.titre} onChange={(e) => maj({ titre: e.target.value })} /></label>
          <label className="adm-champ"><span>Pays</span><input value={f.pays} onChange={(e) => maj({ pays: e.target.value })} /></label>
          <label className="adm-champ"><span>Langues (virgules)</span><input value={f.langues.join(', ')} onChange={(e) => maj({ langues: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} /></label>
          <label className="adm-champ"><span>Adresse de la fiche</span><input value={f.slug ?? ''} placeholder={slugDe(f.nom)} onChange={(e) => maj({ slug: e.target.value })} /><small className="adm-sous">/formateurs/{slugDe(f.slug || f.nom)}</small></label>
        </div>
        <fieldset className="adm-cases"><legend>Domaines</legend>
          {DOMAINES.map((d) => <label key={d} className="adm-case"><input type="checkbox" checked={f.domaines.includes(d)} onChange={(e) => maj({ domaines: e.target.checked ? [...f.domaines, d] : f.domaines.filter((x) => x !== d) })} /> {d}</label>)}
        </fieldset>
        <label className="adm-champ"><span>Biographie ({f.bio.length}/400)</span><textarea rows={4} maxLength={400} value={f.bio} onChange={(e) => maj({ bio: e.target.value })} /></label>
      </section>
      <section className="adm-bloc">
        <h3>Informations privées</h3>
        <dl className="adm-dl">
          <div><dt>E-mail</dt><dd><a href={`mailto:${f.email}`}>{f.email}</a></dd></div>
          {f.telephone && <div><dt>Téléphone</dt><dd>{f.telephone}</dd></div>}
          <div><dt>Expérience</dt><dd>{f.annees_experience ?? '—'} an(s)</dd></div>
          {f.diplomes && <div><dt>Diplômes et certifications</dt><dd>{f.diplomes}</dd></div>}
          {f.disponibilite && <div><dt>Disponibilité</dt><dd>{f.disponibilite}</dd></div>}
          <div><dt>Consentements</dt><dd>Publication et traitement acceptés le {dateCourte(f.consentement_publication_at)}</dd></div>
        </dl>
        <div className="adm-grille-champs">
          <label className="adm-champ"><span>Tarif (privé)</span><input value={f.tarif ?? ''} onChange={(e) => maj({ tarif: e.target.value })} /></label>
        </div>
        <label className="adm-champ"><span>Notes internes</span><textarea rows={3} value={f.notes_admin ?? ''} onChange={(e) => maj({ notes_admin: e.target.value })} /></label>
      </section>
      <section className="adm-bloc">
        <div className="adm-boutons">
          <button type="button" className="adm-btn adm-btn--primaire" disabled={occupe} onClick={enregistrer}><Save aria-hidden="true" /> Enregistrer</button>
          <button type="button" className="adm-btn adm-btn--danger" disabled={occupe} onClick={supprimer}><Trash2 aria-hidden="true" /> Supprimer (effacement)</button>
        </div>
      </section>
    </aside>
  );
}
