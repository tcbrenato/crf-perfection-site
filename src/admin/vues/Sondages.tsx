import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Save, Trash2, ChevronLeft, ChevronUp, ChevronDown, Copy, ExternalLink, Download, ClipboardCheck, Newspaper, Send } from 'lucide-react';
import type { Donnees, Vue } from '../AdminApp';
import { db, telechargerCsv, sessionCourante } from '../session';
import { dateCourte, dateHeure } from '../donnees';
import { Composer } from './Composer';

type TypeQ = 'choix' | 'multiple' | 'texte' | 'note';
interface Question { id: string; type: TypeQ; libelle: string; options?: string[]; obligatoire?: boolean }
interface Sondage { id: number; slug: string; titre: string; description: string | null; questions: Question[]; statut: 'brouillon' | 'ouvert' | 'ferme'; demander_identite: boolean; created_at: string; reponses_sondage?: { count: number }[] }
interface Reponse { id: number; created_at: string; nom: string | null; email: string | null; organisation: string | null; reponses: Record<string, string | string[] | number> }

const TYPES: Record<TypeQ, string> = { choix: 'Choix unique', multiple: 'Choix multiples', note: 'Note de 1 à 5', texte: 'Réponse libre' };
const STATUTS = { brouillon: { label: 'Brouillon', ton: 'neutre' }, ouvert: { label: 'Ouvert', ton: 'succes' }, ferme: { label: 'Fermé', ton: 'attente' } } as const;
const lien = (slug: string) => `https://crfperfection.pro/sondage/?s=${slug}`;
const nouvelId = () => Math.random().toString(36).slice(2, 9);

/** Modèle prêt à l'emploi : évaluation à chaud d'une formation. */
const MODELE: Question[] = [
  { id: nouvelId(), type: 'note', libelle: 'Globalement, êtes-vous satisfait(e) de la formation ?', obligatoire: true },
  { id: nouvelId(), type: 'note', libelle: 'Le contenu répondait-il à vos besoins professionnels ?', obligatoire: true },
  { id: nouvelId(), type: 'note', libelle: 'Qualité de l’animation et des intervenants', obligatoire: true },
  { id: nouvelId(), type: 'note', libelle: 'Organisation et logistique', obligatoire: false },
  { id: nouvelId(), type: 'choix', libelle: 'Recommanderiez-vous cette formation à un collègue ?', options: ['Oui', 'Peut-être', 'Non'], obligatoire: true },
  { id: nouvelId(), type: 'texte', libelle: 'Qu’avez-vous le plus apprécié ? Que pourrions-nous améliorer ?' },
];

export function Sondages({ data, aller }: { data: Donnees; aller: (v: Vue, id?: number | null) => void }) {
  const [liste, setListe] = useState<Sondage[]>([]);
  const [ouvert, setOuvert] = useState<Sondage | null>(null);
  const [msg, setMsg] = useState('');

  const charger = useCallback(async () => {
    try { const l = await db.get<Sondage[]>('sondages?select=*,reponses_sondage(count)&order=created_at.desc'); setListe(l); return l; }
    catch (e) { setMsg((e as Error).message); return []; }
  }, []);
  useEffect(() => { charger(); }, [charger]);

  const creer = async (modele: boolean) => {
    try {
      const s = await db.insert<Sondage>('sondages', modele
        ? { titre: 'Évaluation de la formation', description: 'Merci de prendre deux minutes pour nous donner votre avis.', questions: MODELE.map((q) => ({ ...q, id: nouvelId() })), auteur: sessionCourante()?.email ?? null }
        : { titre: 'Nouveau sondage', questions: [], auteur: sessionCourante()?.email ?? null });
      await charger(); setOuvert(s);
    } catch (e) { setMsg((e as Error).message); }
  };

  if (ouvert) return <Fiche s={ouvert} data={data} aller={aller} fermer={() => { setOuvert(null); charger(); }} />;
  const nb = (s: Sondage) => s.reponses_sondage?.[0]?.count ?? 0;

  return (
    <div className="adm-pile">
      <div className="adm-actions-rapides">
        <button type="button" className="adm-btn adm-btn--primaire" onClick={() => creer(true)}><ClipboardCheck aria-hidden="true" /> Évaluation de formation (modèle)</button>
        <button type="button" className="adm-btn adm-btn--clair" onClick={() => creer(false)}><Plus aria-hidden="true" /> Sondage vierge</button>
      </div>
      {msg && <p className="adm-erreur" role="alert">{msg}</p>}
      <div className="adm-table">
        <table>
          <thead><tr><th>Sondage</th><th>Questions</th><th>Réponses</th><th>Statut</th><th>Créé le</th></tr></thead>
          <tbody>{liste.map((s) => (
            <tr key={s.id} onClick={() => setOuvert(s)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setOuvert(s)}>
              <td><strong>{s.titre || 'Sans titre'}</strong>{s.description && <small>{s.description.slice(0, 80)}</small>}</td>
              <td>{s.questions.length}</td><td><strong>{nb(s)}</strong></td>
              <td><span className={`adm-badge adm-badge--${STATUTS[s.statut].ton}`}>{STATUTS[s.statut].label}</span></td>
              <td>{dateCourte(s.created_at)}</td>
            </tr>
          ))}</tbody>
        </table>
        {!liste.length && <div className="adm-vide adm-vide--grand"><ClipboardCheck aria-hidden="true" /><p>Aucun sondage. Partez du modèle « Évaluation de formation » pour recueillir l’avis des participants à la fin d’une session.</p></div>}
      </div>
    </div>
  );
}

function Fiche({ s: s0, data, aller, fermer }: { s: Sondage; data: Donnees; aller: (v: Vue, id?: number | null) => void; fermer: () => void }) {
  const [s, setS] = useState<Sondage>(s0);
  const [onglet, setOnglet] = useState<'questions' | 'resultats'>(s0.statut === 'brouillon' ? 'questions' : 'resultats');
  const [reponses, setReponses] = useState<Reponse[]>([]);
  const [msg, setMsg] = useState('');
  const [modifie, setModifie] = useState(false);
  const [envoi, setEnvoi] = useState(false);

  const chargerReponses = useCallback(async () => { try { setReponses(await db.get<Reponse[]>(`reponses_sondage?select=*&sondage_id=eq.${s0.id}&order=created_at.desc`)); } catch { /* ignore */ } }, [s0.id]);
  useEffect(() => { chargerReponses(); }, [chargerReponses]);

  const maj = (x: Partial<Sondage>) => { setS({ ...s, ...x }); setModifie(true); };
  const majQ = (i: number, x: Partial<Question>) => maj({ questions: s.questions.map((q, j) => (j === i ? { ...q, ...x } : q)) });
  const deplacer = (i: number, d: number) => { const q = [...s.questions]; const [x] = q.splice(i, 1); q.splice(i + d, 0, x); maj({ questions: q }); };
  const sauver = async (extra: Partial<Sondage> = {}) => {
    const questions = s.questions.filter((q) => q.libelle.trim()).map((q) => ({ ...q, libelle: q.libelle.trim(), options: q.type === 'choix' || q.type === 'multiple' ? (q.options ?? []).map((o) => o.trim()).filter(Boolean) : undefined }));
    await db.patch(`sondages?id=eq.${s.id}`, { titre: s.titre.trim(), description: s.description?.trim() || null, demander_identite: s.demander_identite, questions, updated_at: new Date().toISOString(), ...extra });
    setS({ ...s, questions, ...extra }); setModifie(false);
  };
  const faire = async (fn: () => Promise<unknown>, ok: string) => { setMsg(''); try { await fn(); setMsg(ok); } catch (e) { setMsg((e as Error).message); } };
  const statut = (st: Sondage['statut']) => {
    if (st === 'ouvert' && (!s.titre.trim() || !s.questions.some((q) => q.libelle.trim()))) return setMsg('Ajoutez un titre et au moins une question avant d’ouvrir le sondage.');
    if (st === 'ouvert' && s.questions.some((q) => (q.type === 'choix' || q.type === 'multiple') && (q.options ?? []).filter((o) => o.trim()).length < 2)) return setMsg('Chaque question à choix doit avoir au moins deux options.');
    faire(() => sauver({ statut: st }), st === 'ouvert' ? 'Sondage ouvert : le lien est actif.' : st === 'ferme' ? 'Sondage fermé : plus aucune réponse n’est acceptée.' : 'Sondage repassé en brouillon.');
  };
  const copier = () => navigator.clipboard?.writeText(lien(s.slug)).then(() => setMsg('Lien copié.'), () => setMsg(lien(s.slug)));
  const annoncer = () => faire(async () => {
    const c = await db.insert<{ id: number }>('campagnes', { sujet: s.titre, contenu: `Bonjour,\n\n${s.description ?? 'Nous aimerions recueillir votre avis.'}\n\nRépondez en deux minutes ici : ${lien(s.slug)}\n\nMerci pour votre participation.`, auteur: sessionCourante()?.email ?? null });
    aller('newsletter', c.id);
  }, '');
  const exporter = () => telechargerCsv([
    ['Date', 'Nom', 'Organisation', 'E-mail', ...s.questions.map((q) => q.libelle)],
    ...reponses.map((r) => [dateHeure(r.created_at), r.nom, r.organisation, r.email, ...s.questions.map((q) => { const v = r.reponses[q.id]; return Array.isArray(v) ? v.join(' | ') : v ?? ''; })]),
  ], `sondage-${s.slug}-${new Date().toISOString().slice(0, 10)}.csv`);
  const emailsParticipants = [...new Set(data.participants.filter((p) => p.statut !== 'annule').map((p) => p.email))];
  const st = STATUTS[s.statut];

  return (
    <div className="adm-pile adm-editeur">
      <div className="adm-carte adm-editeur__tete">
        <button type="button" className="adm-btn adm-btn--clair" onClick={() => (!modifie || window.confirm('Quitter sans enregistrer ?')) && fermer()}><ChevronLeft aria-hidden="true" /> Tous les sondages</button>
        <div><h2>{s.titre || 'Sans titre'}</h2><p className="adm-sous">{reponses.length} réponse(s) · {s.questions.length} question(s)</p></div>
        <span className={`adm-badge adm-badge--${st.ton}`}>{st.label}</span>
      </div>

      <div className="adm-grille-edit">
        <div className="adm-pile">
          <div className="adm-onglets" role="tablist">
            <button type="button" role="tab" aria-selected={onglet === 'questions'} aria-pressed={onglet === 'questions'} onClick={() => setOnglet('questions')}>Questions</button>
            <button type="button" role="tab" aria-selected={onglet === 'resultats'} aria-pressed={onglet === 'resultats'} onClick={() => setOnglet('resultats')}>Résultats ({reponses.length})</button>
          </div>

          {onglet === 'questions' ? (
            <>
              <section className="adm-carte">
                <label className="adm-champ"><span>Titre</span><input value={s.titre} onChange={(e) => maj({ titre: e.target.value })} /></label>
                <label className="adm-champ"><span>Introduction (facultatif)</span><textarea rows={2} value={s.description ?? ''} onChange={(e) => maj({ description: e.target.value })} /></label>
                <label className="adm-case"><input type="checkbox" checked={s.demander_identite} onChange={(e) => maj({ demander_identite: e.target.checked })} /> Proposer de laisser nom, organisation et e-mail (facultatif pour le répondant)</label>
                {reponses.length > 0 && <p className="adm-sous">Ce sondage a déjà des réponses : évitez de supprimer ou renommer des questions, les résultats pourraient devenir difficiles à lire.</p>}
              </section>
              {s.questions.map((q, i) => (
                <section key={q.id} className="adm-carte adm-question">
                  <div className="adm-question__tete">
                    <span className="adm-code">{i + 1}</span>
                    <select aria-label="Type de question" value={q.type} onChange={(e) => majQ(i, { type: e.target.value as TypeQ, options: e.target.value === 'choix' || e.target.value === 'multiple' ? (q.options?.length ? q.options : ['', '']) : undefined })}>
                      {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                    <label className="adm-case"><input type="checkbox" checked={!!q.obligatoire} onChange={(e) => majQ(i, { obligatoire: e.target.checked })} /> Obligatoire</label>
                    <span className="adm-question__actions">
                      <button type="button" className="adm-icone" aria-label="Monter" disabled={i === 0} onClick={() => deplacer(i, -1)}><ChevronUp /></button>
                      <button type="button" className="adm-icone" aria-label="Descendre" disabled={i === s.questions.length - 1} onClick={() => deplacer(i, 1)}><ChevronDown /></button>
                      <button type="button" className="adm-icone" aria-label="Supprimer la question" onClick={() => maj({ questions: s.questions.filter((_, j) => j !== i) })}><Trash2 /></button>
                    </span>
                  </div>
                  <label className="adm-champ"><span>Question</span><input value={q.libelle} onChange={(e) => majQ(i, { libelle: e.target.value })} /></label>
                  {(q.type === 'choix' || q.type === 'multiple') && (
                    <div className="adm-options">
                      {(q.options ?? []).map((o, k) => (
                        <div key={k} className="adm-tarif">
                          <input aria-label={`Option ${k + 1}`} value={o} placeholder={`Option ${k + 1}`} onChange={(e) => majQ(i, { options: (q.options ?? []).map((x, m) => (m === k ? e.target.value : x)) })} />
                          <button type="button" className="adm-icone" aria-label={`Supprimer l’option ${k + 1}`} onClick={() => majQ(i, { options: (q.options ?? []).filter((_, m) => m !== k) })}><Trash2 /></button>
                        </div>
                      ))}
                      <button type="button" className="adm-lien" onClick={() => majQ(i, { options: [...(q.options ?? []), ''] })}><Plus aria-hidden="true" /> Ajouter une option</button>
                    </div>
                  )}
                </section>
              ))}
              <div className="adm-boutons">
                <button type="button" className="adm-btn adm-btn--clair" onClick={() => maj({ questions: [...s.questions, { id: nouvelId(), type: 'note', libelle: '', obligatoire: false }] })}><Plus aria-hidden="true" /> Ajouter une question</button>
                <button type="button" className="adm-btn adm-btn--primaire" disabled={!modifie} onClick={() => faire(() => sauver(), 'Sondage enregistré.')}><Save aria-hidden="true" /> Enregistrer</button>
              </div>
            </>
          ) : <Resultats s={s} reponses={reponses} />}
        </div>

        <aside className="adm-pile adm-editeur__cote">
          <section className="adm-carte">
            <h2>Statut</h2>
            <div className="adm-statuts" role="group" aria-label="Statut du sondage">
              {(Object.keys(STATUTS) as Sondage['statut'][]).map((k) => <button key={k} type="button" aria-pressed={s.statut === k} className={`adm-statut adm-statut--${STATUTS[k].ton}`} onClick={() => s.statut !== k && statut(k)}>{STATUTS[k].label}</button>)}
            </div>
            <p className="adm-sous">Seul un sondage « Ouvert » accepte des réponses.</p>
            {msg && <p className="adm-info" role="status">{msg}</p>}
          </section>
          <section className="adm-carte">
            <h2>Partager</h2>
            <p className="adm-lien-public">{lien(s.slug)}</p>
            <div className="adm-boutons adm-boutons--col">
              <button type="button" className="adm-btn adm-btn--clair" onClick={copier}><Copy aria-hidden="true" /> Copier le lien</button>
              <a className="adm-btn adm-btn--clair" href={lien(s.slug)} target="_blank" rel="noopener"><ExternalLink aria-hidden="true" /> Ouvrir le sondage</a>
              <button type="button" className="adm-btn adm-btn--clair" disabled={!emailsParticipants.length || s.statut !== 'ouvert'} onClick={() => setEnvoi(true)} title={s.statut !== 'ouvert' ? 'Ouvrez d’abord le sondage' : ''}><Send aria-hidden="true" /> Envoyer aux participants ({Math.min(emailsParticipants.length, 50)})</button>
              <button type="button" className="adm-btn adm-btn--clair" disabled={s.statut !== 'ouvert'} onClick={annoncer}><Newspaper aria-hidden="true" /> Annoncer dans une newsletter</button>
              <button type="button" className="adm-btn adm-btn--clair" disabled={!reponses.length} onClick={exporter}><Download aria-hidden="true" /> Exporter les réponses</button>
              {s.statut === 'brouillon' && !reponses.length && <button type="button" className="adm-btn adm-btn--danger" onClick={() => window.confirm('Supprimer ce sondage ?') && faire(async () => { await db.del(`sondages?id=eq.${s.id}`); fermer(); }, '')}><Trash2 aria-hidden="true" /> Supprimer</button>}
            </div>
          </section>
        </aside>
      </div>

      {envoi && <Composer titre="Envoyer le sondage aux participants" a={emailsParticipants.slice(0, 50)} cible={s.titre} sujet={s.titre}
        message={`Bonjour,\n\n${s.description ?? 'Nous aimerions recueillir votre avis.'}\n\nRépondez en deux minutes ici : ${lien(s.slug)}\n\nMerci pour votre participation.`}
        fermer={() => setEnvoi(false)} apres={() => setMsg('Lien envoyé aux participants.')} />}
    </div>
  );
}

function Resultats({ s, reponses }: { s: Sondage; reponses: Reponse[] }) {
  const stats = useMemo(() => s.questions.map((q) => {
    const vals = reponses.map((r) => r.reponses[q.id]).filter((v) => v !== undefined && v !== '' && !(Array.isArray(v) && !v.length));
    if (q.type === 'texte') return { q, n: vals.length, textes: vals.map(String) };
    if (q.type === 'note') {
      const ns = vals.map(Number).filter((n) => n >= 1 && n <= 5);
      return { q, n: ns.length, moyenne: ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : 0, dist: [1, 2, 3, 4, 5].map((k) => [String(k), ns.filter((n) => n === k).length] as [string, number]) };
    }
    const flat = vals.flatMap((v) => (Array.isArray(v) ? v : [String(v)]));
    return { q, n: vals.length, dist: (q.options ?? []).map((o) => [o, flat.filter((x) => x === o).length] as [string, number]) };
  }), [s.questions, reponses]);

  if (!reponses.length) return <div className="adm-carte"><p className="adm-vide">Aucune réponse pour l’instant.{s.statut !== 'ouvert' && ' Ouvrez le sondage puis partagez le lien.'}</p></div>;
  return (
    <>
      {stats.map((x, i) => (
        <section key={x.q.id} className="adm-carte">
          <div className="adm-carte__tete"><h2>{i + 1}. {x.q.libelle}</h2><span className="adm-sous">{x.n} réponse(s)</span></div>
          {'moyenne' in x && x.n > 0 && <p className="adm-moyenne"><strong>{x.moyenne!.toFixed(1).replace('.', ',')}</strong> / 5 en moyenne</p>}
          {'dist' in x && x.dist && (
            <ul className="adm-hbarres">{x.dist.map(([k, n]) => (
              <li key={k}><span className="adm-hbarres__l">{k}</span><strong>{n}</strong><span className="adm-hbarres__t"><span style={{ width: `${x.n ? (n / x.n) * 100 : 0}%` }} /></span></li>
            ))}</ul>
          )}
          {'textes' in x && x.textes && (x.textes.length ? <ul className="adm-notes">{x.textes.map((t, k) => <li key={k}><p>{t}</p></li>)}</ul> : <p className="adm-vide">Aucune réponse.</p>)}
        </section>
      ))}
      <section className="adm-carte">
        <h2>Répondants</h2>
        <ul className="adm-liste-simple">{reponses.map((r) => <li key={r.id}>{dateHeure(r.created_at)} · {[r.nom, r.organisation, r.email].filter(Boolean).join(' · ') || 'Anonyme'}</li>)}</ul>
      </section>
    </>
  );
}
