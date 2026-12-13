import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, Save, X, Plus, Trash2, UploadCloud, CalendarDays, Lock, EyeOff } from 'lucide-react';
import { db, action, rpc } from '../session';
import { FAMILLES, formatSession, type Session, type Tarif, type EtatFormation } from '@content/catalogue';

/** Formations : les trois axes, ce qui est affiché sur le site, et le suivi privé (réalisée ou non, chiffre d'affaires).
 *  Ouvert aux administrateurs et à la Direction Générale (règle peut_gerer_formations dans la base). */

type Axe = 'T' | 'C' | 'B';
const AXES: { k: Axe; n: number; nom: string }[] = [
  { k: 'T', n: 1, nom: 'Axe 1 · Formations phares (mini-conférences)' },
  { k: 'B', n: 2, nom: 'Axe 2 · Formations ciblées' },
  { k: 'C', n: 3, nom: 'Axe 3 · Autres formations' },
];
const nomAxe = (famille: string) => AXES.find((a) => a.k === famille)?.nom ?? (famille === 'W' ? 'Webinaires (retirés)' : famille);

interface Ligne {
  code: string; famille: string; intitule: string; intitule_en: string | null; lieu: string | null; lieu_en: string | null; periode: string | null; periode_en: string | null;
  cout: string | null; cout_en: string | null; sessions: Session[] | null; tarifs: Tarif[] | null; etat: EtatFormation; annonce: string | null; annonce_en: string | null; updated_at: string;
  visible: boolean; ajoutee: boolean; slug: string | null; duree: string | null; duree_en: string | null; cadre: string | null; cadre_en: string | null;
  cible: string | null; cible_en: string | null; objectif: string | null; objectif_en: string | null; public_cible: string | null; public_cible_en: string | null;
  format: string | null; format_en: string | null; prerequis: string | null; prerequis_en: string | null; contenu: string[] | null; contenu_en: string[] | null;
}
type StatutSuivi = 'prevue' | 'realisee' | 'non_realisee';
type Devise = 'EUR' | 'XOF' | 'USD';
interface Suivi { code: string; statut: StatutSuivi; participants: number | null; montant_encaisse: number | null; devise: Devise; notes: string | null; modifie_par: string | null; updated_at: string }
interface Chiffre { code: string; devise: Devise; montant: number; proformas: number }

const CHAMPS = 'code,famille,intitule,intitule_en,lieu,lieu_en,periode,periode_en,cout,cout_en,sessions,tarifs,etat,annonce,annonce_en,updated_at,'
  + 'visible,ajoutee,slug,duree,duree_en,cadre,cadre_en,cible,cible_en,objectif,objectif_en,public_cible,public_cible_en,format,format_en,prerequis,prerequis_en,contenu,contenu_en';

const ETATS: { k: EtatFormation; label: string; ton: string; aide: string }[] = [
  { k: 'ouverte', label: 'Inscriptions ouvertes', ton: 'succes', aide: 'Affichage normal.' },
  { k: 'complet', label: 'Complet', ton: 'alerte', aide: 'Badge « Complet » ; l’inscription est remplacée par « Être informé des prochaines dates ».' },
  { k: 'reportee', label: 'Reportée', ton: 'attente', aide: 'Badge « Session reportée » ; l’inscription reste possible.' },
  { k: 'annulee', label: 'Annulée', ton: 'neutre', aide: 'Badge « Session annulée » ; l’inscription est fermée.' },
];
const etatInfo = (k: string) => ETATS.find((e) => e.k === k) ?? ETATS[0];
const SUIVIS: { k: StatutSuivi; label: string; ton: string }[] = [
  { k: 'prevue', label: 'À venir', ton: 'info' },
  { k: 'realisee', label: 'Réalisée', ton: 'succes' },
  { k: 'non_realisee', label: 'Non réalisée', ton: 'neutre' },
];
const suiviInfo = (k?: string) => SUIVIS.find((s) => s.k === k) ?? SUIVIS[0];

const SYMB: Record<Devise, string> = { EUR: '€', XOF: 'FCFA', USD: 'USD' };
const montant = (n: number, d: Devise) => `${n.toLocaleString('fr-FR', { maximumFractionDigits: d === 'XOF' ? 0 : 2 }).replace(/[  ]/g, ' ')} ${SYMB[d]}`;
/** Somme par devise (les devises ne sont jamais converties entre elles). */
type Sommes = Partial<Record<Devise, number>>;
const ajouter = (s: Sommes, d: Devise, n: number) => { s[d] = (s[d] ?? 0) + n; return s; };
const afficher = (s: Sommes) => (Object.entries(s) as [Devise, number][]).filter(([, n]) => n).map(([d, n]) => montant(n, d)).join(' · ') || '—';

const slugifier = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-').slice(0, 7).join('-');
const prochainCode = (famille: Axe, lignes: Ligne[]) => `${famille}${Math.max(0, ...lignes.filter((l) => l.famille === famille).map((l) => Number(l.code.slice(1)) || 0)) + 1}`;

export function Formations() {
  const [lignes, setLignes] = useState<Ligne[]>([]);
  const [suivis, setSuivis] = useState<Record<string, Suivi>>({});
  const [chiffres, setChiffres] = useState<Chiffre[]>([]);
  const [q, setQ] = useState('');
  const [axe, setAxe] = useState('');
  const [statut, setStatut] = useState('');
  const [ouverte, setOuverte] = useState<string | null>(null);
  const [nouvelle, setNouvelle] = useState<Axe | null>(null);
  const [msg, setMsg] = useState('');
  const [publication, setPublication] = useState('');

  const charger = useCallback(async () => {
    try {
      const [l, s, c] = await Promise.all([
        db.get<Ligne[]>(`formations?select=${CHAMPS}`),
        db.get<Suivi[]>('formations_suivi?select=*'),
        rpc<Chiffre[]>('formations_chiffres', {}).catch(() => [] as Chiffre[]),
      ]);
      setLignes(l); setSuivis(Object.fromEntries(s.map((x) => [x.code, x]))); setChiffres(c);
    } catch (e) { setMsg((e as Error).message); }
  }, []);
  useEffect(() => { charger(); }, [charger]);

  const estime = useCallback((code: string) => chiffres.filter((c) => c.code === code).reduce((s, c) => ajouter(s, c.devise, Number(c.montant)), {} as Sommes), [chiffres]);
  const encaisse = useCallback((code: string) => { const s = suivis[code]; return s?.montant_encaisse ? { [s.devise]: Number(s.montant_encaisse) } as Sommes : {}; }, [suivis]);

  /** Ordre : axe, puis date de la première session, puis code. */
  const ordre = (l: Ligne) => `${['T', 'B', 'C', 'W'].indexOf(l.famille)}|${(l.sessions ?? []).map((s) => s.debut).sort()[0] ?? '9999'}|${String(Number(l.code.slice(1)) || 0).padStart(3, '0')}`;
  const liste = useMemo(() => lignes
    .filter((l) => (axe === 'retirees' ? !l.visible : (!axe || l.famille === axe) && (axe ? true : l.visible || !!q))
      && (!statut || (suivis[l.code]?.statut ?? 'prevue') === statut)
      && (!q || `${l.code} ${l.intitule} ${l.lieu ?? ''}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => ordre(a).localeCompare(ordre(b))), [lignes, q, axe, statut, suivis]);

  /** Synthèse par axe : formations, réalisées, participants, chiffre d'affaires estimé et encaissé. */
  const synthese = useMemo(() => AXES.map((a) => {
    const ls = lignes.filter((l) => l.famille === a.k && l.visible);
    const est: Sommes = {}; const enc: Sommes = {}; let participants = 0;
    for (const l of ls) {
      for (const [d, n] of Object.entries(estime(l.code)) as [Devise, number][]) ajouter(est, d, n);
      for (const [d, n] of Object.entries(encaisse(l.code)) as [Devise, number][]) ajouter(enc, d, n);
      participants += suivis[l.code]?.participants ?? 0;
    }
    return { ...a, total: ls.length, realisees: ls.filter((l) => suivis[l.code]?.statut === 'realisee').length,
      nonRealisees: ls.filter((l) => suivis[l.code]?.statut === 'non_realisee').length, participants, est, enc };
  }), [lignes, suivis, estime, encaisse]);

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
    <div className={`adm-demandes adm-formations${fiche || nouvelle ? ' avec-fiche' : ''}`}>
      <div className="adm-pile">
        <div className="adm-carte adm-bandeau">
          <div><h2>Les modifications sont reprises sur le site à la publication</h2>
            <p className="adm-sous">Dates, lieux, coûts, état, durée et formations ajoutées. Le suivi des sessions et le chiffre d’affaires restent privés (administration et Direction Générale).</p></div>
          <button type="button" className="adm-btn adm-btn--primaire" onClick={publier} disabled={publication === '…'}><UploadCloud aria-hidden="true" /> Publier sur le site</button>
        </div>
        {publication && publication !== '…' && <p className="adm-info" role="status">{publication}</p>}
        {msg && <p className="adm-erreur" role="alert">{msg}</p>}

        <div className="frm-axes">
          {synthese.map((a) => (
            <button key={a.k} type="button" className={`adm-carte frm-axe${axe === a.k ? ' is-sel' : ''}`} onClick={() => setAxe(axe === a.k ? '' : a.k)} aria-pressed={axe === a.k}>
              <span className="frm-axe__n">Axe {a.n}</span>
              <strong>{a.nom.split(' · ')[1]}</strong>
              <span className="frm-axe__ligne">{a.total} formation{a.total > 1 ? 's' : ''} · {a.realisees} réalisée{a.realisees > 1 ? 's' : ''}{a.nonRealisees ? ` · ${a.nonRealisees} non réalisée${a.nonRealisees > 1 ? 's' : ''}` : ''}</span>
              <span className="frm-axe__ligne">{a.participants} participant{a.participants > 1 ? 's' : ''}</span>
              <dl className="frm-axe__ca">
                <div><dt>Estimé (proformas acceptées)</dt><dd>{afficher(a.est)}</dd></div>
                <div><dt>Encaissé</dt><dd>{afficher(a.enc)}</dd></div>
              </dl>
            </button>
          ))}
        </div>

        <div className="adm-filtres">
          <label className="adm-recherche"><Search aria-hidden="true" /><input type="search" placeholder="Code, intitulé, lieu…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" /></label>
          <select aria-label="Axe" value={axe} onChange={(e) => setAxe(e.target.value)}>
            <option value="">Tous les axes</option>{AXES.map((a) => <option key={a.k} value={a.k}>{a.nom}</option>)}
            <option value="retirees">Retirées du site</option>
          </select>
          <select aria-label="Session" value={statut} onChange={(e) => setStatut(e.target.value)}>
            <option value="">Toutes les sessions</option>{SUIVIS.map((s) => <option key={s.k} value={s.k}>{s.label}</option>)}
          </select>
          <select aria-label="Ajouter une formation" value="" onChange={(e) => { if (e.target.value) { setOuverte(null); setNouvelle(e.target.value as Axe); } }}>
            <option value="">+ Nouvelle formation…</option>{AXES.map((a) => <option key={a.k} value={a.k}>dans l’{a.nom}</option>)}
          </select>
        </div>
        <div className="adm-table">
          <table>
            <thead><tr><th>Code</th><th>Formation</th><th>Dates · lieu</th><th>Session</th><th>Participants</th><th>Chiffre d’affaires</th></tr></thead>
            <tbody>{liste.map((l) => {
              const s = suivis[l.code]; const si = suiviInfo(s?.statut); const e = etatInfo(l.etat);
              const enc = encaisse(l.code); const est = estime(l.code);
              return (
                <tr key={l.code} className={l.code === ouverte ? 'is-sel' : ''} onClick={() => { setNouvelle(null); setOuverte(l.code); }} tabIndex={0} onKeyDown={(x) => x.key === 'Enter' && setOuverte(l.code)}>
                  <td><span className="adm-code">{l.code}</span></td>
                  <td><strong>{l.intitule}</strong>
                    <small>{nomAxe(l.famille)}{l.cadre ? ` · ${l.cadre}` : ''}</small>
                    {!l.visible && <small className="frm-retiree"><EyeOff aria-hidden="true" /> Retirée du site</small>}
                    {l.etat !== 'ouverte' && <small><span className={`adm-badge adm-badge--${e.ton}`}>{e.label}</span></small>}</td>
                  <td>{l.periode ?? '—'}<small>{l.lieu}</small></td>
                  <td><span className={`adm-badge adm-badge--${si.ton}`}>{si.label}</span></td>
                  <td>{s?.participants ?? '—'}</td>
                  <td>{Object.keys(enc).length ? <>{afficher(enc)}<small>encaissé</small></> : Object.keys(est).length ? <>{afficher(est)}<small>estimé</small></> : '—'}</td>
                </tr>
              ); })}</tbody>
          </table>
          {!lignes.length && !msg && <p className="adm-vide">Chargement…</p>}
          {!!lignes.length && !liste.length && <p className="adm-vide">Aucune formation ne correspond.</p>}
        </div>
      </div>
      {fiche && !nouvelle && <Fiche l={fiche} suivi={suivis[fiche.code]} estime={estime(fiche.code)} fermer={() => setOuverte(null)} apres={charger} />}
      {nouvelle && <Creation famille={nouvelle} code={prochainCode(nouvelle, lignes)} lignes={lignes} fermer={() => setNouvelle(null)}
        apres={async (code) => { await charger(); setNouvelle(null); setOuverte(code); }} />}
    </div>
  );
}

const vide = (v: string | null | undefined) => (v?.trim() ? v.trim() : null);
const lignesTexte = (v: string) => v.split('\n').map((x) => x.trim()).filter(Boolean);

function Fiche({ l, suivi, estime, fermer, apres }: { l: Ligne; suivi?: Suivi; estime: Sommes; fermer: () => void; apres: () => Promise<void> }) {
  const [f, setF] = useState<Ligne>(l);
  const [s, setS] = useState<Suivi | undefined>(suivi);
  const [msg, setMsg] = useState('');
  const [occupe, setOccupe] = useState(false);
  useEffect(() => { setMsg(''); }, [l.code]);
  useEffect(() => { setF(l); }, [l.code, l.updated_at]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setS(suivi); }, [l.code, suivi?.updated_at]); // eslint-disable-line react-hooks/exhaustive-deps
  const maj = (x: Partial<Ligne>) => setF({ ...f, ...x });
  const majS = (x: Partial<Suivi>) => setS({ code: l.code, statut: 'prevue', participants: null, montant_encaisse: null, devise: 'EUR', notes: null, modifie_par: null, updated_at: '', ...s, ...x });
  const sessions = f.sessions ?? [];
  const tarifs = f.tarifs ?? [];
  const majSession = (i: number, x: Partial<Session>) => maj({ sessions: sessions.map((v, j) => (j === i ? { ...v, ...x } : v)) });
  const majTarif = (i: number, x: Partial<Tarif>) => maj({ tarifs: tarifs.map((t, j) => (j === i ? { ...t, ...x } : t)) });
  const modifie = JSON.stringify(f) !== JSON.stringify(l) || JSON.stringify(s) !== JSON.stringify(suivi);

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg('');
    const ss = sessions.filter((v) => v.debut);
    if (ss.some((v) => !v.fin || v.fin < v.debut)) return setMsg('Chaque session doit avoir une date de fin postérieure ou égale au début.');
    if (!f.intitule.trim()) return setMsg('L’intitulé est obligatoire.');
    setOccupe(true);
    try {
      if (JSON.stringify(f) !== JSON.stringify(l)) {
        await db.patch(`formations?code=eq.${f.code}`, {
          etat: f.etat, annonce: vide(f.annonce), annonce_en: vide(f.annonce_en), periode: vide(f.periode), periode_en: vide(f.periode_en),
          lieu: vide(f.lieu), lieu_en: vide(f.lieu_en), cout: vide(f.cout), cout_en: vide(f.cout_en),
          duree: vide(f.duree), duree_en: vide(f.duree_en), cadre: vide(f.cadre), cadre_en: vide(f.cadre_en), visible: f.visible,
          sessions: ss.map((v) => ({ debut: v.debut, fin: v.fin, ville: v.ville.trim(), pays: v.pays.trim(), ...(v.moisSeulement ? { moisSeulement: true } : {}) })),
          tarifs: tarifs.filter((t) => t.libelle.trim() && Number(t.montant) > 0).map((t) => ({ libelle: t.libelle.trim(), montant: Number(t.montant) })),
          ...(f.ajoutee ? {
            intitule: f.intitule.trim(), intitule_en: vide(f.intitule_en), cible: vide(f.cible), cible_en: vide(f.cible_en),
            objectif: vide(f.objectif), objectif_en: vide(f.objectif_en), public_cible: vide(f.public_cible), public_cible_en: vide(f.public_cible_en),
            format: vide(f.format), format_en: vide(f.format_en), prerequis: vide(f.prerequis), prerequis_en: vide(f.prerequis_en),
            contenu: f.contenu ?? [], contenu_en: f.contenu_en ?? [],
          } : {}),
          updated_at: new Date().toISOString(),
        });
      }
      if (s && JSON.stringify(s) !== JSON.stringify(suivi)) {
        const corps = { statut: s.statut, participants: s.participants ?? null, montant_encaisse: s.montant_encaisse ?? null, devise: s.devise, notes: vide(s.notes), updated_at: new Date().toISOString() };
        if (suivi) await db.patch(`formations_suivi?code=eq.${l.code}`, corps); else await db.post('formations_suivi', { code: l.code, ...corps });
      }
      await apres(); setMsg('Enregistré. Pour ce qui est affiché sur le site, cliquez sur « Publier sur le site ».');
    } catch (x) { setMsg((x as Error).message); } finally { setOccupe(false); }
  };
  const champ = (k: keyof Ligne, label: string, aide?: string) => (
    <label className="adm-champ"><span>{label}</span><input value={(f[k] as string) ?? ''} onChange={(e) => maj({ [k]: e.target.value } as Partial<Ligne>)} />{aide && <small className="adm-sous">{aide}</small>}</label>
  );
  const zone = (k: 'contenu' | 'contenu_en', label: string) => (
    <label className="adm-champ"><span>{label}</span><textarea rows={4} value={(f[k] ?? []).join('\n')} onChange={(e) => maj({ [k]: e.target.value.split('\n') } as Partial<Ligne>)} onBlur={(e) => maj({ [k]: lignesTexte(e.target.value) } as Partial<Ligne>)} /><small className="adm-sous">Un point par ligne.</small></label>
  );

  return (
    <aside className="adm-fiche" aria-label={`Formation ${f.code}`}>
      <form onSubmit={enregistrer}>
        <div className="adm-fiche__tete">
          <button type="button" className="adm-icone" onClick={fermer} aria-label="Fermer"><X /></button>
          <div><p className="adm-sous">{f.code} · CRF-27-{f.code} · {nomAxe(f.famille)}</p><h2>{f.intitule}</h2></div>
        </div>

        <section className="adm-bloc frm-prive">
          <h3><Lock aria-hidden="true" /> Suivi de la session <small className="adm-sous">(privé)</small></h3>
          <div className="adm-statuts" role="group" aria-label="Session">
            {SUIVIS.map((x) => <button key={x.k} type="button" aria-pressed={(s?.statut ?? 'prevue') === x.k} className={`adm-statut adm-statut--${x.ton}`} onClick={() => majS({ statut: x.k })}>{x.label}</button>)}
          </div>
          <div className="adm-grille-champs">
            <label className="adm-champ"><span>Participants</span><input type="number" min={0} value={s?.participants ?? ''} onChange={(e) => majS({ participants: e.target.value === '' ? null : Number(e.target.value) })} /></label>
            <label className="adm-champ"><span>Montant encaissé</span>
              <span className="frm-montant"><input type="number" min={0} step="0.01" value={s?.montant_encaisse ?? ''} onChange={(e) => majS({ montant_encaisse: e.target.value === '' ? null : Number(e.target.value) })} />
                <select aria-label="Devise" value={s?.devise ?? 'EUR'} onChange={(e) => majS({ devise: e.target.value as Devise })}>{(['EUR', 'XOF', 'USD'] as Devise[]).map((d) => <option key={d} value={d}>{SYMB[d]}</option>)}</select></span></label>
          </div>
          <p className="adm-sous">Chiffre d’affaires estimé (proformas acceptées pour {f.code}) : <strong>{afficher(estime)}</strong></p>
          <label className="adm-champ"><span>Notes</span><textarea rows={2} value={s?.notes ?? ''} onChange={(e) => majS({ notes: e.target.value })} /></label>
        </section>

        <section className="adm-bloc">
          <h3>Sur le site</h3>
          <label className="adm-case"><input type="checkbox" checked={f.visible} onChange={(e) => maj({ visible: e.target.checked })} /> Affichée sur le site</label>
          <div className="adm-statuts" role="group" aria-label="État des inscriptions" style={{ marginTop: 12 }}>
            {ETATS.map((e) => <button key={e.k} type="button" aria-pressed={f.etat === e.k} className={`adm-statut adm-statut--${e.ton}`} onClick={() => maj({ etat: e.k })}>{e.label}</button>)}
          </div>
          <p className="adm-sous">{etatInfo(f.etat).aide}</p>
          <div className="adm-grille-champs">
            {champ('annonce', 'Annonce courte (FR)', 'Ex. : « Plus que 4 places »')}
            {champ('annonce_en', 'Annonce courte (EN)')}
            {champ('cadre', 'Cadre (FR)', 'Ex. : « Programme de formation AGPAOC 2027 · Pilier 3 »')}
            {champ('cadre_en', 'Cadre (EN)')}
          </div>
        </section>

        {f.ajoutee && (
          <section className="adm-bloc">
            <h3>Fiche de la formation</h3>
            <div className="adm-grille-champs">
              {champ('intitule', 'Intitulé (FR)')}{champ('intitule_en', 'Intitulé (EN)')}
              {champ('cible', 'Cible, en bref (FR)')}{champ('cible_en', 'Cible, en bref (EN)')}
              {champ('public_cible', 'Public (FR)')}{champ('public_cible_en', 'Public (EN)')}
              {champ('objectif', 'Objectif (FR)')}{champ('objectif_en', 'Objectif (EN)')}
              {champ('format', 'Format (FR)')}{champ('format_en', 'Format (EN)')}
              {champ('prerequis', 'Prérequis (FR)')}{champ('prerequis_en', 'Prérequis (EN)')}
              {zone('contenu', 'Contenu (FR)')}{zone('contenu_en', 'Contenu (EN)')}
            </div>
          </section>
        )}

        <section className="adm-bloc">
          <h3>Dates, lieu, durée, coût</h3>
          <div className="adm-grille-champs">
            {champ('periode', 'Dates (FR)')}{champ('periode_en', 'Dates (EN)')}
            {champ('lieu', 'Lieu (FR)')}{champ('lieu_en', 'Lieu (EN)')}
            {champ('duree', 'Durée (FR)', 'Ex. : « 3 jours »')}{champ('duree_en', 'Durée (EN)')}
            {champ('cout', 'Coût (FR)')}{champ('cout_en', 'Coût (EN)')}
          </div>
        </section>

        <section className="adm-bloc">
          <div className="adm-carte__tete"><h3><CalendarDays aria-hidden="true" /> Sessions (calendrier du catalogue)</h3>
            <button type="button" className="adm-lien" onClick={() => maj({ sessions: [...sessions, { debut: '', fin: '', ville: '', pays: '' }] })}><Plus aria-hidden="true" /> Ajouter</button></div>
          {sessions.length === 0 && <p className="adm-vide">Aucune session datée (formation sur devis ou à convenir).</p>}
          {sessions.map((v, i) => (
            <div key={i} className="adm-sousform adm-session">
              <div className="adm-grille-champs">
                <label className="adm-champ"><span>Début</span><input type="date" value={v.debut} onChange={(e) => majSession(i, { debut: e.target.value, fin: v.fin || e.target.value })} /></label>
                <label className="adm-champ"><span>Fin</span><input type="date" value={v.fin} onChange={(e) => majSession(i, { fin: e.target.value })} /></label>
                <label className="adm-champ"><span>Ville</span><input value={v.ville} onChange={(e) => majSession(i, { ville: e.target.value })} /></label>
                <label className="adm-champ"><span>Pays</span><input value={v.pays} onChange={(e) => majSession(i, { pays: e.target.value })} /></label>
              </div>
              <div className="adm-boutons">
                <label className="adm-case"><input type="checkbox" checked={!!v.moisSeulement} onChange={(e) => majSession(i, { moisSeulement: e.target.checked })} /> Mois seulement (jour non fixé)</label>
                {v.debut && v.fin && <span className="adm-sous">Affiché : {formatSession(v)}</span>}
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
            {modifie && <button type="button" className="adm-btn adm-btn--clair" onClick={() => { setF(l); setS(suivi); }}>Annuler les modifications</button>}
          </div>
        </section>
      </form>
    </aside>
  );
}

/** Nouvelle formation : code attribué automatiquement dans l'axe choisi (T7, C10, B7…). Le reste se complète ensuite dans la fiche. */
function Creation({ famille, code, lignes, fermer, apres }: { famille: Axe; code: string; lignes: Ligne[]; fermer: () => void; apres: (code: string) => Promise<void> }) {
  const [intitule, setIntitule] = useState('');
  const [msg, setMsg] = useState('');
  const [occupe, setOccupe] = useState(false);
  const creer = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg('');
    if (!intitule.trim()) return setMsg('Saisissez l’intitulé.');
    let slug = `${code.toLowerCase()}-${slugifier(intitule)}`;
    if (lignes.some((l) => l.slug === slug)) slug = `${slug}-${Date.now() % 1000}`;
    setOccupe(true);
    try {
      await db.post('formations', {
        code, famille, intitule: intitule.trim(), ajoutee: true, slug, etat: 'ouverte', sessions: [], tarifs: [], sur_devis: famille === 'B',
        // Une formation personnalisée se fait chez l'organisation : mêmes mentions que B1–B6.
        ...(famille === 'B' ? { lieu: 'Sur site, chez l’organisation bénéficiaire', periode: 'À convenir', cout: 'Sur devis' } : {}),
      });
      await db.post('formations_suivi', { code });
      await apres(code);
    } catch (x) { setMsg((x as Error).message); } finally { setOccupe(false); }
  };
  return (
    <aside className="adm-fiche" aria-label="Nouvelle formation">
      <form onSubmit={creer}>
        <div className="adm-fiche__tete">
          <button type="button" className="adm-icone" onClick={fermer} aria-label="Fermer"><X /></button>
          <div><p className="adm-sous">{FAMILLES[famille].nom}</p><h2>Nouvelle formation {code}</h2></div>
        </div>
        <section className="adm-bloc">
          <label className="adm-champ"><span>Intitulé (FR)</span><input value={intitule} onChange={(e) => setIntitule(e.target.value)} autoFocus /></label>
          <p className="adm-sous">Le code <strong>{code}</strong> est attribué automatiquement. Après la création, complétez la fiche (dates, lieu, coût, public, contenu), puis « Publier sur le site ».</p>
          {msg && <p className="adm-erreur" role="alert">{msg}</p>}
          <div className="adm-boutons"><button type="submit" className="adm-btn adm-btn--primaire" disabled={occupe}><Plus aria-hidden="true" /> Créer la formation</button></div>
        </section>
      </form>
    </aside>
  );
}
