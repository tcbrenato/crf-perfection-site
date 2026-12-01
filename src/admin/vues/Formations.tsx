import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, Save, X, Plus, Trash2, UploadCloud, CalendarDays } from 'lucide-react';
import { db, action } from '../session';
import { FORMATIONS, FAMILLES, formatSession, type Session, type Tarif, type EtatFormation } from '@content/catalogue';

interface Ligne {
  code: string; intitule: string; intitule_en: string | null; lieu: string | null; lieu_en: string | null; periode: string | null; periode_en: string | null;
  cout: string | null; cout_en: string | null; sessions: Session[] | null; tarifs: Tarif[] | null; etat: EtatFormation; annonce: string | null; annonce_en: string | null; updated_at: string;
}
const ETATS: { k: EtatFormation; label: string; ton: string; aide: string }[] = [
  { k: 'ouverte', label: 'Inscriptions ouvertes', ton: 'succes', aide: 'Affichage normal.' },
  { k: 'complet', label: 'Complet', ton: 'alerte', aide: 'Badge « Complet » ; l’inscription est remplacée par « Être informé des prochaines dates ».' },
  { k: 'reportee', label: 'Reportée', ton: 'attente', aide: 'Badge « Session reportée » ; l’inscription reste possible.' },
  { k: 'annulee', label: 'Annulée', ton: 'neutre', aide: 'Badge « Session annulée » ; l’inscription est fermée.' },
];
const etatInfo = (k: string) => ETATS.find((e) => e.k === k) ?? ETATS[0];

export function Formations() {
  const [lignes, setLignes] = useState<Ligne[]>([]);
  const [q, setQ] = useState('');
  const [fam, setFam] = useState('');
  const [ouverte, setOuverte] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [publication, setPublication] = useState('');

  const charger = useCallback(async () => {
    try { setLignes(await db.get<Ligne[]>('formations?select=code,intitule,intitule_en,lieu,lieu_en,periode,periode_en,cout,cout_en,sessions,tarifs,etat,annonce,annonce_en,updated_at')); }
    catch (e) { setMsg((e as Error).message); }
  }, []);
  useEffect(() => { charger(); }, [charger]);

  // Ordre du catalogue (T, W, C, B)
  const ordre = FORMATIONS.map((f) => f.code);
  const liste = useMemo(() => lignes.filter((l) => (!fam || l.code[0] === fam) && (!q || `${l.code} ${l.intitule} ${l.lieu ?? ''}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => ordre.indexOf(a.code) - ordre.indexOf(b.code)), [lignes, q, fam]); // eslint-disable-line react-hooks/exhaustive-deps
  const fiche = lignes.find((l) => l.code === ouverte) ?? null;

  const publier = async () => {
    setPublication('…');
    try {
      const r = await action<{ mode: string }>({ action: 'publier_site' });
      setPublication(r.mode === 'immediat'
        ? 'Publication lancée : le site sera à jour dans 3 à 5 minutes.'
        : 'Les modifications seront en ligne à la prochaine publication automatique (à 6 h 23, 12 h 23 et 18 h 23, heure du Bénin), ou à la prochaine mise à jour du site.');
    } catch (e) { setPublication((e as Error).message); }
  };

  return (
    <div className={`adm-demandes adm-formations${fiche ? ' avec-fiche' : ''}`}>
      <div className="adm-pile">
        <div className="adm-carte adm-bandeau">
          <div><h2>Les modifications sont reprises sur le site à la publication</h2>
            <p className="adm-sous">Dates, lieux, coûts, état (complet, reporté, annulé) et annonce courte. Les textes pédagogiques restent ceux du catalogue.</p></div>
          <button type="button" className="adm-btn adm-btn--primaire" onClick={publier} disabled={publication === '…'}><UploadCloud aria-hidden="true" /> Publier sur le site</button>
        </div>
        {publication && publication !== '…' && <p className="adm-info" role="status">{publication}</p>}
        {msg && <p className="adm-erreur" role="alert">{msg}</p>}

        <div className="adm-filtres">
          <label className="adm-recherche"><Search aria-hidden="true" /><input type="search" placeholder="Code, intitulé, lieu…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" /></label>
          <select aria-label="Famille" value={fam} onChange={(e) => setFam(e.target.value)}>
            <option value="">Toutes les familles</option>{Object.entries(FAMILLES).map(([k, f]) => <option key={k} value={k}>{f.nom}</option>)}
          </select>
        </div>
        <div className="adm-table">
          <table>
            <thead><tr><th>Code</th><th>Formation</th><th>Dates · lieu</th><th>État</th></tr></thead>
            <tbody>{liste.map((l) => { const e = etatInfo(l.etat); return (
              <tr key={l.code} className={l.code === ouverte ? 'is-sel' : ''} onClick={() => setOuverte(l.code)} tabIndex={0} onKeyDown={(x) => x.key === 'Enter' && setOuverte(l.code)}>
                <td><span className="adm-code">{l.code}</span></td>
                <td><strong>{l.intitule}</strong>{l.annonce && <small>« {l.annonce} »</small>}</td>
                <td>{l.periode ?? '—'}<small>{l.lieu}</small></td>
                <td><span className={`adm-badge adm-badge--${e.ton}`}>{e.label}</span></td>
              </tr>
            ); })}</tbody>
          </table>
          {!lignes.length && !msg && <p className="adm-vide">Chargement…</p>}
        </div>
      </div>
      {fiche && <Fiche l={fiche} fermer={() => setOuverte(null)} apres={charger} />}
    </div>
  );
}

function Fiche({ l, fermer, apres }: { l: Ligne; fermer: () => void; apres: () => Promise<void> }) {
  const [f, setF] = useState<Ligne>(l);
  const [msg, setMsg] = useState('');
  const [occupe, setOccupe] = useState(false);
  useEffect(() => { setMsg(''); }, [l.code]);
  useEffect(() => { setF(l); }, [l.code, l.updated_at]); // eslint-disable-line react-hooks/exhaustive-deps
  const maj = (x: Partial<Ligne>) => setF({ ...f, ...x });
  const sessions = f.sessions ?? [];
  const tarifs = f.tarifs ?? [];
  const majSession = (i: number, x: Partial<Session>) => maj({ sessions: sessions.map((s, j) => (j === i ? { ...s, ...x } : s)) });
  const majTarif = (i: number, x: Partial<Tarif>) => maj({ tarifs: tarifs.map((t, j) => (j === i ? { ...t, ...x } : t)) });
  const modifie = JSON.stringify(f) !== JSON.stringify(l);

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg('');
    const ss = sessions.filter((s) => s.debut);
    if (ss.some((s) => !s.fin || s.fin < s.debut)) return setMsg('Chaque session doit avoir une date de fin postérieure ou égale au début.');
    setOccupe(true);
    try {
      const vide = (v: string | null) => (v?.trim() ? v.trim() : null);
      await db.patch(`formations?code=eq.${f.code}`, {
        etat: f.etat, annonce: vide(f.annonce), annonce_en: vide(f.annonce_en), periode: vide(f.periode), periode_en: vide(f.periode_en),
        lieu: vide(f.lieu), lieu_en: vide(f.lieu_en), cout: vide(f.cout), cout_en: vide(f.cout_en),
        sessions: ss.map((s) => ({ debut: s.debut, fin: s.fin, ville: s.ville.trim(), pays: s.pays.trim(), ...(s.moisSeulement ? { moisSeulement: true } : {}) })),
        tarifs: tarifs.filter((t) => t.libelle.trim() && Number(t.montant) > 0).map((t) => ({ libelle: t.libelle.trim(), montant: Number(t.montant) })),
        updated_at: new Date().toISOString(),
      });
      await apres(); setMsg('Enregistré. Cliquez sur « Publier sur le site » pour mettre le site à jour.');
    } catch (x) { setMsg((x as Error).message); } finally { setOccupe(false); }
  };
  const champ = (k: keyof Ligne, label: string, aide?: string) => (
    <label className="adm-champ"><span>{label}</span><input value={(f[k] as string) ?? ''} onChange={(e) => maj({ [k]: e.target.value } as Partial<Ligne>)} />{aide && <small className="adm-sous">{aide}</small>}</label>
  );

  return (
    <aside className="adm-fiche" aria-label={`Formation ${f.code}`}>
      <form onSubmit={enregistrer}>
        <div className="adm-fiche__tete">
          <button type="button" className="adm-icone" onClick={fermer} aria-label="Fermer"><X /></button>
          <div><p className="adm-sous">{f.code} · CRF-27-{f.code}</p><h2>{f.intitule}</h2></div>
        </div>

        <section className="adm-bloc">
          <h3>État des inscriptions</h3>
          <div className="adm-statuts" role="group" aria-label="État">
            {ETATS.map((e) => <button key={e.k} type="button" aria-pressed={f.etat === e.k} className={`adm-statut adm-statut--${e.ton}`} onClick={() => maj({ etat: e.k })}>{e.label}</button>)}
          </div>
          <p className="adm-sous">{etatInfo(f.etat).aide}</p>
          <div className="adm-grille-champs">
            {champ('annonce', 'Annonce courte (FR)', 'Ex. : « Plus que 4 places »')}
            {champ('annonce_en', 'Annonce courte (EN)')}
          </div>
        </section>

        <section className="adm-bloc">
          <h3>Affichage sur la fiche</h3>
          <div className="adm-grille-champs">
            {champ('periode', 'Dates (FR)')}{champ('periode_en', 'Dates (EN)')}
            {champ('lieu', 'Lieu (FR)')}{champ('lieu_en', 'Lieu (EN)')}
            {champ('cout', 'Coût (FR)')}{champ('cout_en', 'Coût (EN)')}
          </div>
        </section>

        <section className="adm-bloc">
          <div className="adm-carte__tete"><h3><CalendarDays aria-hidden="true" /> Sessions (calendrier du catalogue)</h3>
            <button type="button" className="adm-lien" onClick={() => maj({ sessions: [...sessions, { debut: '', fin: '', ville: '', pays: '' }] })}><Plus aria-hidden="true" /> Ajouter</button></div>
          {sessions.length === 0 && <p className="adm-vide">Aucune session datée (formation sur devis ou à convenir).</p>}
          {sessions.map((s, i) => (
            <div key={i} className="adm-sousform adm-session">
              <div className="adm-grille-champs">
                <label className="adm-champ"><span>Début</span><input type="date" value={s.debut} onChange={(e) => majSession(i, { debut: e.target.value, fin: s.fin || e.target.value })} /></label>
                <label className="adm-champ"><span>Fin</span><input type="date" value={s.fin} onChange={(e) => majSession(i, { fin: e.target.value })} /></label>
                <label className="adm-champ"><span>Ville</span><input value={s.ville} onChange={(e) => majSession(i, { ville: e.target.value })} /></label>
                <label className="adm-champ"><span>Pays</span><input value={s.pays} onChange={(e) => majSession(i, { pays: e.target.value })} /></label>
              </div>
              <div className="adm-boutons">
                <label className="adm-case"><input type="checkbox" checked={!!s.moisSeulement} onChange={(e) => majSession(i, { moisSeulement: e.target.checked })} /> Mois seulement (jour non fixé)</label>
                {s.debut && s.fin && <span className="adm-sous">Affiché : {formatSession(s)}</span>}
                <button type="button" className="adm-icone" aria-label={`Supprimer la session ${i + 1}`} onClick={() => maj({ sessions: sessions.filter((_, j) => j !== i) })}><Trash2 /></button>
              </div>
            </div>
          ))}
        </section>

        <section className="adm-bloc">
          <div className="adm-carte__tete"><h3>Tarifs (en euros, repris sur les proformas)</h3>
            <button type="button" className="adm-lien" onClick={() => maj({ tarifs: [...tarifs, { libelle: 'par participant', montant: 0 }] })}><Plus aria-hidden="true" /> Ajouter</button></div>
          {tarifs.length === 0 && <p className="adm-vide">Aucun tarif chiffré (sur demande ou sur devis).</p>}
          {tarifs.map((t, i) => (
            <div key={i} className="adm-tarif">
              <input aria-label="Libellé" value={t.libelle} onChange={(e) => majTarif(i, { libelle: e.target.value })} />
              <input aria-label="Montant en euros" type="number" min={0} value={t.montant} onChange={(e) => majTarif(i, { montant: Number(e.target.value) })} />
              <span>€</span>
              <button type="button" className="adm-icone" aria-label="Supprimer ce tarif" onClick={() => maj({ tarifs: tarifs.filter((_, j) => j !== i) })}><Trash2 /></button>
            </div>
          ))}
        </section>

        <section className="adm-bloc">
          {msg && <p className="adm-info" role="status">{msg}</p>}
          <div className="adm-boutons">
            <button type="submit" className="adm-btn adm-btn--primaire" disabled={occupe || !modifie}><Save aria-hidden="true" /> Enregistrer</button>
            {modifie && <button type="button" className="adm-btn adm-btn--clair" onClick={() => setF(l)}>Annuler les modifications</button>}
          </div>
        </section>
      </form>
    </aside>
  );
}
