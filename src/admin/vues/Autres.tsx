import { useMemo, useState } from 'react';
import { Search, Mail, Archive, ArchiveRestore, Download, Send, Construction, Phone } from 'lucide-react';
import type { Donnees, Vue } from '../AdminApp';
import { db, telechargerCsv } from '../session';
import { STATUTS, ACTIONS, FORMULES, DEVISES, statutInfo, statutParticipant, statutProforma, formuleDe, dateCourte, dateHeure, ilYa, type Message } from '../donnees';
import { Composer } from './Composer';

/* — Messages du formulaire de contact — */
export function Messages({ data, actualiser }: { data: Donnees; actualiser: () => Promise<void> }) {
  const [archives, setArchives] = useState(false);
  const [rep, setRep] = useState<Message | null>(null);
  const liste = data.messages.filter((m) => m.archive === archives);
  const basculer = async (m: Message) => { await db.patch(`contacts?id=eq.${m.id}`, { archive: !m.archive }); await actualiser(); };
  return (
    <div className="adm-pile">
      <div className="adm-filtres adm-filtres--bas">
        <div className="adm-onglets" role="group" aria-label="Affichage">
          <button type="button" aria-pressed={!archives} onClick={() => setArchives(false)}>À traiter ({data.messages.filter((m) => !m.archive).length})</button>
          <button type="button" aria-pressed={archives} onClick={() => setArchives(true)}>Archivés ({data.messages.filter((m) => m.archive).length})</button>
        </div>
      </div>
      {liste.length === 0 ? <div className="adm-carte"><p className="adm-vide">Aucun message.</p></div> : liste.map((m) => (
        <article key={m.id} className="adm-carte adm-message">
          <div className="adm-carte__tete">
            <div><h2>{m.nom}{m.organisation ? ` · ${m.organisation}` : ''}</h2><p className="adm-sous">{m.type === 'devis' ? 'Demande de devis' : 'Question'} · {dateHeure(m.created_at)}{m.pays ? ` · ${m.pays}` : ''}</p></div>
            {m.codes.length > 0 && <div>{m.codes.map((c) => <span key={c} className="adm-code">{c}</span>)}</div>}
          </div>
          <p className="adm-message__txt">{m.message}</p>
          <div className="adm-boutons">
            <button type="button" className="adm-btn adm-btn--primaire" onClick={() => setRep(m)}><Mail aria-hidden="true" /> Répondre</button>
            {m.telephone && <a className="adm-btn adm-btn--clair" href={`tel:${m.telephone.replace(/\s/g, '')}`}><Phone aria-hidden="true" /> {m.telephone}</a>}
            <button type="button" className="adm-btn adm-btn--clair" onClick={() => basculer(m)}>{m.archive ? <><ArchiveRestore aria-hidden="true" /> Désarchiver</> : <><Archive aria-hidden="true" /> Archiver</>}</button>
          </div>
        </article>
      ))}
      {rep && <Composer titre={`Répondre à ${rep.nom}`} a={[rep.email]} cible={rep.email} sujet="Votre message · CRF Perfection"
        message={`Bonjour ${rep.nom},\n\nMerci pour votre message.\n\n`} fermer={() => setRep(null)} apres={actualiser} />}
    </div>
  );
}

/* — Journal d'activité — */
export function Journal({ data, aller }: { data: Donnees; aller: (v: Vue, id?: number | null) => void }) {
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const liste = data.journal.filter((e) => (!type || e.action === type) && (!q || `${e.cible ?? ''} ${e.acteur ?? ''}`.toLowerCase().includes(q.toLowerCase())));
  const types = [...new Set(data.journal.map((e) => e.action))];
  const ouvrir = (cible: string | null) => { const d = data.demandes.find((x) => x.numero === cible); if (d) return aller('demandes', d.id); const p = data.proformas.find((x) => x.numero === cible); if (p) aller('proforma', p.id); };
  return (
    <div className="adm-pile">
      <div className="adm-filtres">
        <label className="adm-recherche"><Search aria-hidden="true" /><input type="search" placeholder="N° de demande, e-mail…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" /></label>
        <select aria-label="Type d’action" value={type} onChange={(e) => setType(e.target.value)}><option value="">Toutes les actions</option>{types.map((t) => <option key={t} value={t}>{ACTIONS[t] ?? t}</option>)}</select>
      </div>
      <div className="adm-table">
        <table>
          <thead><tr><th>Date</th><th>Action</th><th>Concerne</th><th>Détails</th><th>Par</th></tr></thead>
          <tbody>{liste.map((e) => (
            <tr key={e.id} onClick={() => ouvrir(e.cible)} className={data.demandes.some((d) => d.numero === e.cible) || data.proformas.some((p) => p.numero === e.cible) ? '' : 'sans-lien'}>
              <td>{dateHeure(e.created_at)}<small>{ilYa(e.created_at)}</small></td>
              <td><strong>{ACTIONS[e.action] ?? e.action}</strong></td>
              <td>{e.cible ?? '—'}</td>
              <td><small>{e.action === 'statut_modifie' ? `${statutInfo(e.details?.avant).label} → ${statutInfo(e.details?.apres).label}`
                : e.action === 'email_envoye' ? `« ${e.details?.sujet ?? ''} »${(e.details?.destinataires ?? 0) > 1 ? ` · ${e.details?.destinataires} destinataires` : ''}`
                : e.details?.organisation ?? e.details?.extrait ?? e.details?.nom ?? ''}</small></td>
              <td>{e.acteur === 'site' ? <span className="adm-badge adm-badge--neutre">site</span> : e.acteur}</td>
            </tr>
          ))}</tbody>
        </table>
        {liste.length === 0 && <p className="adm-vide">Aucune activité.</p>}
      </div>
    </div>
  );
}

/* — Envoyer un e-mail (un ou plusieurs destinataires) — */
export function EnvoyerEmail({ data, actualiser }: { data: Donnees; actualiser: () => Promise<void> }) {
  const [saisie, setSaisie] = useState('');
  const [statut, setStatut] = useState('');
  const [formule, setFormule] = useState('');
  const [ouvert, setOuvert] = useState(false);
  const [ok, setOk] = useState('');
  const groupe = useMemo(() => [...new Set(data.demandes.filter((d) => !d.archivee && (!statut || d.statut === statut) && (!formule || (d.formule ?? d.type_demande) === formule)).map((d) => d.contact_email.toLowerCase()))], [data.demandes, statut, formule]);
  const manuels = saisie.split(/[\s,;]+/).map((x) => x.trim().toLowerCase()).filter((x) => /^\S+@\S+\.\S+$/.test(x));
  const tous = [...new Set([...manuels, ...(statut || formule ? groupe : [])])];
  return (
    <div className="adm-pile">
      <section className="adm-carte">
        <h2>Destinataires</h2>
        <label className="adm-champ"><span>Adresses e-mail (séparées par des virgules ou des espaces)</span>
          <textarea rows={3} value={saisie} onChange={(e) => setSaisie(e.target.value)} placeholder="nom@organisation.com, autre@port.ci" /></label>
        <p className="adm-sous">… et/ou ajoutez tous les contacts des demandes en cours :</p>
        <div className="adm-filtres">
          <select aria-label="Statut" value={statut} onChange={(e) => setStatut(e.target.value)}><option value="">Statut : aucun groupe</option>{STATUTS.map((s) => <option key={s.k} value={s.k}>Statut : {s.label}</option>)}</select>
          <select aria-label="Formule" value={formule} onChange={(e) => setFormule(e.target.value)}><option value="">Formule : toutes</option>{Object.entries(FORMULES).map(([k, v]) => <option key={k} value={k}>Formule : {v}</option>)}</select>
        </div>
        <p className="adm-total"><strong>{tous.length}</strong> destinataire{tous.length > 1 ? 's' : ''}{tous.length > 50 && ' (maximum 50 par envoi)'}</p>
        <p className="adm-sous">Chaque personne reçoit son propre e-mail : personne ne voit l’adresse des autres.</p>
        <button type="button" className="adm-btn adm-btn--primaire" disabled={!tous.length || tous.length > 50} onClick={() => { setOk(''); setOuvert(true); }}><Send aria-hidden="true" /> Rédiger le message</button>
        {ok && <p className="adm-info" role="status">{ok}</p>}
      </section>
      {ouvert && <Composer titre="Nouveau message" a={tous} sujet="" message="Bonjour,\n\n" fermer={() => setOuvert(false)}
        apres={async () => { setOk(`Message envoyé à ${tous.length} destinataire${tous.length > 1 ? 's' : ''}.`); setSaisie(''); await actualiser(); }} />}
    </div>
  );
}

/* — Exports CSV — */
export function Exports({ data }: { data: Donnees }) {
  const date = new Date().toISOString().slice(0, 10);
  const exp = [
    { t: 'Demandes', d: `${data.demandes.length} lignes · toutes les demandes, archivées comprises`, f: () => telechargerCsv([
      ['Numéro', 'Date', 'Statut', 'Archivée', 'Formule', 'Organisation', 'Pays', 'Contact', 'Fonction', 'E-mail', 'Téléphone', 'Formations', 'Participants estimés', 'Besoin / message', 'Langue'],
      ...data.demandes.map((d) => [d.numero, dateCourte(d.created_at), statutInfo(d.statut).label, d.archivee ? 'oui' : 'non', formuleDe(d), d.organisation, d.pays, d.contact_nom, d.contact_fonction, d.contact_email, d.contact_telephone,
        d.inscription_items.map((i) => i.code).join(' '), d.nb_participants_estime, d.theme ?? d.message ?? d.besoins, d.langue]),
    ], `crf-demandes-${date}.csv`) },
    { t: 'Contacts des demandes', d: 'Une ligne par contact (nom, organisation, e-mail, téléphone), pour un publipostage', f: () => telechargerCsv([
      ['Nom', 'Fonction', 'Organisation', 'Pays', 'E-mail', 'Téléphone', 'Dernière demande'],
      ...[...new Map(data.demandes.map((d) => [d.contact_email.toLowerCase(), d])).values()].map((d) => [d.contact_nom, d.contact_fonction, d.organisation, d.pays, d.contact_email, d.contact_telephone, d.numero]),
    ], `crf-contacts-${date}.csv`) },
    { t: 'Participants', d: `${data.participants.length} lignes · toutes les personnes inscrites`, f: () => telechargerCsv([
      ['Demande', 'Organisation', 'Civilité', 'Prénom', 'Nom', 'Fonction', 'E-mail', 'Téléphone', 'Nationalité', 'Formations', 'Statut', 'Besoins particuliers'],
      ...data.participants.map((p) => [p.inscriptions?.numero, p.inscriptions?.organisation, p.civilite, p.prenom, p.nom, p.fonction, p.email, p.telephone, p.nationalite, p.codes.join(' '), statutParticipant(p.statut).label, p.besoins_particuliers]),
    ], `crf-participants-${date}.csv`) },
    { t: 'Proformas', d: `${data.proformas.length} lignes · numéro, client, total, statut`, f: () => telechargerCsv([
      ['N°', 'Date', 'Client', 'Contact', 'E-mail', 'Demande', 'Devise', 'Total', 'Statut'],
      ...data.proformas.map((x) => [x.numero, dateCourte(x.created_at), x.client_organisation, x.client_nom, x.client_email, x.inscriptions?.numero, DEVISES[x.devise], Number(x.total), statutProforma(x.statut).label]),
    ], `crf-proformas-${date}.csv`) },
    { t: 'Messages', d: `${data.messages.length} lignes · formulaire de contact`, f: () => telechargerCsv([
      ['Date', 'Type', 'Nom', 'Fonction', 'Organisation', 'Pays', 'E-mail', 'Téléphone', 'Codes', 'Message', 'Archivé'],
      ...data.messages.map((m) => [dateCourte(m.created_at), m.type, m.nom, m.fonction, m.organisation, m.pays, m.email, m.telephone, m.codes.join(' '), m.message, m.archive ? 'oui' : 'non']),
    ], `crf-messages-${date}.csv`) },
    { t: 'Journal d’activité', d: `${data.journal.length} derniers événements`, f: () => telechargerCsv([
      ['Date', 'Action', 'Concerne', 'Par', 'Détails'], ...data.journal.map((e) => [dateHeure(e.created_at), ACTIONS[e.action] ?? e.action, e.cible, e.acteur, JSON.stringify(e.details ?? {})]),
    ], `crf-journal-${date}.csv`) },
  ];
  return (
    <div className="adm-grille-2">
      {exp.map((x) => (
        <section key={x.t} className="adm-carte">
          <h2>{x.t}</h2><p className="adm-sous">{x.d}</p>
          <button type="button" className="adm-btn adm-btn--primaire" onClick={x.f}><Download aria-hidden="true" /> Télécharger (CSV)</button>
        </section>
      ))}
      <p className="adm-sous">Les fichiers CSV s’ouvrent directement dans Excel (séparateur point-virgule, accents conservés).</p>
    </div>
  );
}

export function Bientot({ titre }: { titre: string }) {
  return (
    <div className="adm-carte adm-bientot-carte">
      <Construction aria-hidden="true" />
      <h2>{titre} : prochaine étape</h2>
      <p className="adm-sous">Ce module fait partie des étapes suivantes du chantier d’administration.</p>
    </div>
  );
}
