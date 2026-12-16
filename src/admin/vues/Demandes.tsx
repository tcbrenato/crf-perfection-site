import { useEffect, useMemo, useState } from 'react';
import { Search, X, Mail, Phone, FileDown, Archive, ArchiveRestore, Trash2, Send, ChevronLeft, AlertTriangle, StickyNote, Receipt, UserPlus, Users } from 'lucide-react';
import type { Donnees, Vue } from '../AdminApp';
import { db, action, telechargerBase64, sessionCourante } from '../session';
import { STATUTS, ACTIONS, FORMULES, STATUTS_PARTICIPANT, charger, statutInfo, statutProforma, montant, formuleDe, enRetard, dateCourte, dateHeure, ilYa, type Demande, type Note, type Evenement, type Statut } from '../donnees';
import { FormParticipant } from './Participants';
import { parCode } from '@content/catalogue';
import { Composer } from './Composer';

type Aller = (v: Vue, id?: number | null, depuis?: number | null) => void;

export function Demandes({ data, ouverte, setOuverte, actualiser, aller }: { data: Donnees; ouverte: number | null; setOuverte: (id: number | null) => void; actualiser: () => Promise<void>; aller: Aller }) {
  const [q, setQ] = useState('');
  const [fStatut, setFStatut] = useState('');
  const [fFormule, setFFormule] = useState('');
  const [fCode, setFCode] = useState('');
  const [archives, setArchives] = useState(false);
  const [retardSeul, setRetardSeul] = useState(false);

  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const liste = useMemo(() => data.demandes.filter((d) => {
    if (d.archivee !== archives) return false;
    if (fStatut && d.statut !== fStatut) return false;
    if (fFormule && (d.formule ?? d.type_demande) !== fFormule) return false;
    if (fCode && !d.inscription_items.some((i) => i.code === fCode)) return false;
    if (retardSeul && !enRetard(d)) return false;
    if (q) {
      const t = norm([d.numero, d.organisation, d.contact_nom, d.contact_email, d.pays ?? '', d.contact_fonction ?? ''].join(' '));
      if (!t.includes(norm(q))) return false;
    }
    return true;
  }), [data.demandes, q, fStatut, fFormule, fCode, archives, retardSeul]);

  const codes = [...new Set(data.demandes.flatMap((d) => d.inscription_items.map((i) => i.code)))].sort();
  const formules = [...new Set(data.demandes.map((d) => d.formule ?? d.type_demande))];
  const fiche = data.demandes.find((d) => d.id === ouverte) ?? null;
  const filtres = q || fStatut || fFormule || fCode || retardSeul;

  return (
    <div className={`adm-demandes${fiche ? ' avec-fiche' : ''}`}>
      <div className="adm-pile">
        <div className="adm-filtres">
          <label className="adm-recherche"><Search aria-hidden="true" /><span className="sr-only">Rechercher</span>
            <input type="search" placeholder="N°, organisation, nom, e-mail, pays…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <select aria-label="Statut" value={fStatut} onChange={(e) => setFStatut(e.target.value)}>
            <option value="">Tous les statuts</option>{STATUTS.map((s) => <option key={s.k} value={s.k}>{s.label}</option>)}
          </select>
          <select aria-label="Formule" value={fFormule} onChange={(e) => setFFormule(e.target.value)}>
            <option value="">Toutes les formules</option>{formules.map((f) => <option key={f} value={f}>{FORMULES[f] ?? f}</option>)}
          </select>
          <select aria-label="Formation" value={fCode} onChange={(e) => setFCode(e.target.value)}>
            <option value="">Toutes les formations</option>{codes.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="adm-filtres adm-filtres--bas">
          <div className="adm-onglets" role="group" aria-label="Affichage">
            <button type="button" aria-pressed={!archives} onClick={() => setArchives(false)}>En cours ({data.demandes.filter((d) => !d.archivee).length})</button>
            <button type="button" aria-pressed={archives} onClick={() => setArchives(true)}>Archivées ({data.demandes.filter((d) => d.archivee).length})</button>
          </div>
          <label className="adm-case"><input type="checkbox" checked={retardSeul} onChange={(e) => setRetardSeul(e.target.checked)} /> En retard uniquement</label>
          <span className="adm-compte">{liste.length} demande{liste.length > 1 ? 's' : ''}</span>
          {filtres && <button type="button" className="adm-lien" onClick={() => { setQ(''); setFStatut(''); setFFormule(''); setFCode(''); setRetardSeul(false); }}>Réinitialiser</button>}
        </div>

        <div className="adm-table">
          <table>
            <thead><tr><th>N°</th><th>Reçue</th><th>Organisation / contact</th><th>Formule</th><th>Formations</th><th>Statut</th></tr></thead>
            <tbody>
              {liste.map((d) => {
                const s = statutInfo(d.statut);
                return (
                  <tr key={d.id} className={d.id === ouverte ? 'is-sel' : ''} onClick={() => setOuverte(d.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setOuverte(d.id)}>
                    <td><strong>{d.numero}</strong>{enRetard(d) && <span className="adm-retard" title="Sans réponse depuis plus de 24 h"><AlertTriangle aria-hidden="true" /></span>}</td>
                    <td>{dateCourte(d.created_at)}<small>{ilYa(d.created_at)}</small></td>
                    <td><strong>{d.organisation}</strong><small>{d.contact_nom}{d.pays ? ` · ${d.pays}` : ''}</small></td>
                    <td>{formuleDe(d)}</td>
                    <td>{d.inscription_items.length ? d.inscription_items.map((i) => <span key={i.code} className="adm-code">{i.code}</span>) : <small>—</small>}</td>
                    <td><span className={`adm-badge adm-badge--${s.ton}`}>{s.label}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {liste.length === 0 && <p className="adm-vide">Aucune demande ne correspond.</p>}
        </div>
      </div>

      {fiche && <Fiche d={fiche} data={data} aller={aller} fermer={() => setOuverte(null)} actualiser={actualiser} />}
    </div>
  );
}

function Fiche({ d, data, aller, fermer, actualiser }: { d: Demande; data: Donnees; aller: Aller; fermer: () => void; actualiser: () => Promise<void> }) {
  const [ajout, setAjout] = useState(false);
  const inscrits = data.participants.filter((p) => p.inscription_id === d.id);
  const pfs = data.proformas.filter((p) => p.inscription_id === d.id);
  const [notes, setNotes] = useState<Note[]>([]);
  const [histo, setHisto] = useState<Evenement[]>([]);
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [composer, setComposer] = useState(false);
  const s = statutInfo(d.statut);

  const recharger = async () => {
    try { const [n, h] = await Promise.all([charger.notes(d.id), charger.journal(50, d.numero)]); setNotes(n); setHisto(h); } catch { /* ignore */ }
  };
  useEffect(() => { setMsg(''); setNote(''); recharger(); }, [d.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const faire = async (f: () => Promise<unknown>, ok: string) => {
    setOccupe(true); setMsg('');
    try { await f(); setMsg(ok); await actualiser(); await recharger(); } catch (e) { setMsg((e as Error).message); } finally { setOccupe(false); }
  };
  const statut = (k: Statut) => faire(() => db.patch(`inscriptions?id=eq.${d.id}`, { statut: k, updated_at: new Date().toISOString() }), `Statut : ${statutInfo(k).label}.`);
  const archiver = () => faire(() => db.patch(`inscriptions?id=eq.${d.id}`, { archivee: !d.archivee, updated_at: new Date().toISOString() }), d.archivee ? 'Demande désarchivée.' : 'Demande archivée.');
  const supprimer = () => { if (window.confirm(`Supprimer définitivement la demande ${d.numero} ? Cette action est irréversible.`)) faire(async () => { await db.del(`inscriptions?id=eq.${d.id}`); fermer(); }, 'Demande supprimée.'); };
  const ajouterNote = (e: React.FormEvent) => { e.preventDefault(); if (!note.trim()) return; faire(async () => { await db.post('notes', { inscription_id: d.id, auteur: sessionCourante()?.email ?? 'Équipe', texte: note.trim() }); setNote(''); }, 'Note ajoutée.'); };
  const pdf = () => faire(async () => { const r = await action<{ pdf: string; numero: string }>({ action: 'pdf', id: d.id }); telechargerBase64(r.pdf, `CRF-Perfection-${r.numero}.pdf`); }, 'PDF téléchargé.');

  const lignes: [string, React.ReactNode][] = ([
    ['Formule', formuleDe(d)],
    ['Participants (estimation)', d.nb_participants_estime ?? (d.participants.length || null)],
    ['Prise en charge', d.prise_en_charge ? ({ organisation: 'Par l’organisation', participant: 'Par le participant', mixte: 'Mixte', a_definir: 'À définir' } as const)[d.prise_en_charge] : null],
    ['Suivi de l’inscription', d.suivi_nom || d.suivi_email ? [d.suivi_nom, d.suivi_fonction, d.suivi_email, d.suivi_telephone].filter(Boolean).join(' · ') : null],
    ['Aide demandée', [d.aide_hebergement && 'Hébergement', d.aide_visa && 'Visa'].filter(Boolean).join(', ') || null],
    ['Besoin exprimé', d.theme ?? d.besoins],
    ['Message', d.message],
    ['Type d’organisation', d.type_organisation],
    ['Langue du site', d.langue === 'en' ? 'Anglais' : 'Français'],
  ] as [string, React.ReactNode][]).filter(([, v]) => v !== null && v !== undefined && v !== '');

  return (
    <aside className="adm-fiche" aria-label={`Demande ${d.numero}`}>
      <div className="adm-fiche__tete">
        <button type="button" className="adm-icone" onClick={fermer} aria-label="Fermer la fiche"><ChevronLeft className="adm-mobile-seul" /><X className="adm-cache-mobile" /></button>
        <div><p className="adm-sous">{d.numero} · reçue le {dateHeure(d.created_at)}</p><h2>{d.organisation}</h2></div>
        <span className={`adm-badge adm-badge--${s.ton}`}>{s.label}</span>
      </div>

      {enRetard(d) && <p className="adm-carte adm-carte--alerte adm-mini"><AlertTriangle aria-hidden="true" /> Sans réponse depuis {ilYa(d.created_at).replace('il y a ', '')} : le délai de 24 h annoncé est dépassé.</p>}

      <section className="adm-bloc">
        <h3>Statut</h3>
        <div className="adm-statuts" role="group" aria-label="Changer le statut">
          {STATUTS.map((x) => <button key={x.k} type="button" disabled={occupe} aria-pressed={d.statut === x.k} className={`adm-statut adm-statut--${x.ton}`} onClick={() => d.statut !== x.k && statut(x.k)}>{x.label}</button>)}
        </div>
      </section>

      <section className="adm-bloc">
        <h3>Actions</h3>
        <div className="adm-boutons">
          <button type="button" className="adm-btn adm-btn--primaire" onClick={() => setComposer(true)}><Send aria-hidden="true" /> Répondre par e-mail</button>
          <button type="button" className="adm-btn adm-btn--clair" onClick={() => aller('proforma', null, d.id)}><Receipt aria-hidden="true" /> Créer une proforma</button>
          <button type="button" className="adm-btn adm-btn--clair" onClick={pdf} disabled={occupe}><FileDown aria-hidden="true" /> PDF récapitulatif</button>
          <button type="button" className="adm-btn adm-btn--clair" onClick={archiver} disabled={occupe}>{d.archivee ? <><ArchiveRestore aria-hidden="true" /> Désarchiver</> : <><Archive aria-hidden="true" /> Archiver</>}</button>
          <button type="button" className="adm-btn adm-btn--danger" onClick={supprimer} disabled={occupe}><Trash2 aria-hidden="true" /> Supprimer</button>
        </div>
        {msg && <p className="adm-info" role="status">{msg}</p>}
      </section>

      <section className="adm-bloc">
        <h3>Contact</h3>
        <p className="adm-contact"><strong>{d.contact_nom}</strong>{d.contact_fonction && <span>{d.contact_fonction}</span>}<span>{d.organisation}{d.pays ? ` · ${d.pays}` : ''}</span></p>
        <div className="adm-boutons">
          <a className="adm-btn adm-btn--clair" href={`mailto:${d.contact_email}`}><Mail aria-hidden="true" /> {d.contact_email}</a>
          {d.contact_telephone && <a className="adm-btn adm-btn--clair" href={`tel:${d.contact_telephone.replace(/\s/g, '')}`}><Phone aria-hidden="true" /> {d.contact_telephone}</a>}
        </div>
      </section>

      {d.inscription_items.length > 0 && (
        <section className="adm-bloc">
          <h3>Formations demandées</h3>
          <ul className="adm-forms">
            {d.inscription_items.map((i) => { const f = parCode(i.code); return <li key={i.code}><span className="adm-code">{i.code}</span><span><strong>{f?.intitule ?? i.code}</strong>{f && <small>{f.periode} · {f.lieu}</small>}</span></li>; })}
          </ul>
        </section>
      )}

      <section className="adm-bloc">
        <h3>Détails de la demande</h3>
        <dl className="adm-dl">{lignes.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </section>

      <section className="adm-bloc">
        <div className="adm-carte__tete"><h3><Users aria-hidden="true" /> Participants ({inscrits.length}{d.nb_participants_estime ? ` sur ${d.nb_participants_estime} annoncés` : ''})</h3>
          {!ajout && <button type="button" className="adm-lien" onClick={() => setAjout(true)}><UserPlus aria-hidden="true" /> Ajouter</button>}</div>
        {ajout && <FormParticipant inscriptionId={d.id} codes={d.inscription_items.map((i) => i.code)} fermer={() => setAjout(false)} apres={async () => { setAjout(false); await actualiser(); await recharger(); }} />}
        {inscrits.length === 0 ? (!ajout && <p className="adm-vide">Aucun participant enregistré. Ajoutez-les dès que le client vous transmet les noms.</p>) : (
          <ul className="adm-personnes">{inscrits.map((p) => (
            <li key={p.id}>
              <span><strong>{p.civilite ? `${p.civilite} ` : ''}{p.prenom} {p.nom}</strong><small>{[p.fonction, p.email, p.telephone].filter(Boolean).join(' · ')}</small></span>
              <select aria-label={`Statut de ${p.prenom} ${p.nom}`} value={p.statut} disabled={occupe} onChange={(e) => faire(() => db.patch(`participants?id=eq.${p.id}`, { statut: e.target.value }), 'Statut du participant mis à jour.')}>
                {STATUTS_PARTICIPANT.map((x) => <option key={x.k} value={x.k}>{x.label}</option>)}
              </select>
              <button type="button" className="adm-icone" aria-label={`Retirer ${p.prenom} ${p.nom}`} disabled={occupe} onClick={() => window.confirm(`Retirer ${p.prenom} ${p.nom} de la demande ?`) && faire(() => db.del(`participants?id=eq.${p.id}`), 'Participant retiré.')}><Trash2 /></button>
            </li>
          ))}</ul>
        )}
      </section>

      {pfs.length > 0 && (
        <section className="adm-bloc">
          <h3><Receipt aria-hidden="true" /> Proformas</h3>
          <ul className="adm-liste">{pfs.map((p) => { const s = statutProforma(p.statut); return (
            <li key={p.id}><button type="button" onClick={() => aller('proforma', p.id)}><strong>{p.numero}</strong> · {montant(Number(p.total), p.devise)}<span className={`adm-badge adm-badge--${s.ton}`}>{s.label}</span></button></li>
          ); })}</ul>
        </section>
      )}

      <section className="adm-bloc">
        <h3><StickyNote aria-hidden="true" /> Notes internes</h3>
        <form onSubmit={ajouterNote} className="adm-note-form">
          <textarea rows={3} placeholder="Ex. : appelé le 2 déc., rappeler lundi pour confirmer 3 participants." value={note} onChange={(e) => setNote(e.target.value)} aria-label="Nouvelle note" />
          <button type="submit" className="adm-btn adm-btn--primaire" disabled={occupe || !note.trim()}>Ajouter la note</button>
        </form>
        {notes.length === 0 ? <p className="adm-vide">Aucune note.</p> : (
          <ul className="adm-notes">{notes.map((n) => <li key={n.id}><p>{n.texte}</p><small>{n.auteur || 'Équipe'} · {dateHeure(n.created_at)}</small></li>)}</ul>
        )}
      </section>

      <section className="adm-bloc">
        <h3>Historique</h3>
        {histo.length === 0 ? <p className="adm-vide">Aucun événement.</p> : (
          <ul className="adm-fil">{histo.map((e) => (
            <li key={e.id}><strong>{ACTIONS[e.action] ?? e.action}</strong>
              {e.action === 'statut_modifie' && e.details && <> : {statutInfo(e.details.avant).label} → {statutInfo(e.details.apres).label}</>}
              {e.action === 'email_envoye' && e.details?.sujet && <> : « {e.details.sujet} »</>}
              <span>{e.acteur === 'site' ? 'site' : e.acteur} · {dateHeure(e.created_at)}</span></li>
          ))}</ul>
        )}
      </section>

      {composer && (
        <Composer
          titre={`Répondre à ${d.contact_nom}`}
          a={[d.contact_email]} cible={d.numero} pdfDe={d.id} langue={d.langue === 'en' ? 'en' : 'fr'}
          sujet={d.langue === 'en' ? `Your request ${d.numero} · CRF Perfection` : `Votre demande ${d.numero} · CRF Perfection`}
          message={d.langue === 'en' ? `Dear ${d.contact_nom},\n\nThank you for your request ${d.numero}.\n\n` : `Bonjour ${d.contact_nom},\n\nMerci pour votre demande ${d.numero}.\n\n`}
          fermer={() => setComposer(false)}
          apres={async () => { if (d.statut === 'nouvelle') await db.patch(`inscriptions?id=eq.${d.id}`, { statut: 'contactee', updated_at: new Date().toISOString() }); await actualiser(); await recharger(); setMsg(d.statut === 'nouvelle' ? 'E-mail envoyé. Statut passé à « Contactée ».' : 'E-mail envoyé.'); }}
        />
      )}
    </aside>
  );
}
