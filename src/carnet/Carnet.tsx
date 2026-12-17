import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  BookUser, Building2, ListChecks, Ban, Search, FileDown, X, Save, Phone, Mail, MessageCircle, Handshake, Plus, Trash2, Globe, Check, UserRound,
} from 'lucide-react';
import { db, rpc, telechargerCsv } from '@/admin/session';
import { chiffres } from '@/commercial/modele';
import '@/commercial/commercial.css';
import '@/rh/rh.css';
import './carnet.css';

export type VueCarnet = 'contacts' | 'organisations' | 'verifier' | 'exclusions';
export const TITRES_CARNET: Record<VueCarnet, [string, string]> = {
  contacts: ['Carnet d’adresses', 'Tous les contacts : ports, participants COPAF, partenaires, prospects'],
  organisations: ['Organisations', 'Ports, institutions et entreprises du carnet'],
  verifier: ['Fiches à vérifier', 'Doublons, fautes probables et identités à confirmer'],
  exclusions: ['Ne plus contacter', 'Adresses bloquées : aucun envoi, newsletter comprise'],
};
export const MENU_CARNET: { k: VueCarnet; label: string; icon: typeof BookUser }[] = [
  { k: 'contacts', label: 'Carnet d’adresses', icon: BookUser },
  { k: 'organisations', label: 'Organisations', icon: Building2 },
  { k: 'verifier', label: 'Fiches à vérifier', icon: ListChecks },
  { k: 'exclusions', label: 'Ne plus contacter', icon: Ban },
];

export interface Contact {
  id: string; civilite: string | null; prenom: string | null; nom: string | null; fonction: string | null; organisation: string | null; organisation_id: string | null;
  pays: string | null; email: string | null; email2: string | null; telephone: string | null; whatsapp: string | null; langue: string | null; categorie: string | null;
  copaf: string | null; role_copaf: string | null; attestation: string | null; delegation: string | null; statut_email: string | null; consentement: string | null;
  prospect: string | null; source: string | null; date_maj: string | null; notes: string | null; suivi_id: number | null;
}
export interface Organisation {
  id: string; nom: string; type: string | null; pays: string | null; bloc_linguistique: string | null; email: string | null; autres_emails: string | null; telephone: string | null;
  site_web: string | null; statut_email: string | null; verification: string | null; copaf: string | null; prospect: string | null; source: string | null; notes: string | null; com_organisation_id: number | null;
}
export interface Adhesion { organisation_id: string; association_id: string; qualite: string | null; source: string | null }
const QUALITES = ['Membre titulaire', 'Membre associé', 'Membre observateur', 'Port géré'];
/** Nom court d’une association : « AGPAOC / PMAWCA (…) » → « AGPAOC ». */
const sigle = (o: Organisation | undefined) => (o ? o.nom.split(/\s[(/—]/)[0].trim() : '?');
interface Exclusion { email: string; contact_id: string | null; nom: string | null; organisation: string | null; motif: string; detail: string | null; nb_avis: number | null; dernier_avis: string | null; present_dans: string | null; source: string | null; ajoute_par: string | null; created_at: string }
interface AVerifier { id: number; type: string; contact_id: string | null; nom: string | null; organisation: string | null; valeur: string | null; proposition: string | null; detail: string | null; sources: string | null; decision: string | null; traite_par: string | null; traite_le: string | null }

const DECISIONS = ['À corriger', 'Conserver tel quel', 'Fusionner', 'Écarter'] as const;
const CATEGORIES = ['Contact port / autorité portuaire', 'Participant COPAF', 'Intervenant COPAF', 'Exposant', 'Abonné newsletter', 'Lead brochure', 'Lead diagnostic', 'Interprète', 'Interne', 'Ancienne équipe', 'À qualifier'];
const CONSENTEMENTS = ['Non documenté', 'Annuaire réseau : visible', 'Inscrit COPAF (relation existante)', 'Formulaire du site (demande)', 'Abonné newsletter', 'Interne'];
const LANGUES = ['Français', 'Anglais', 'Portugais', 'Espagnol'];
/** Classement des organisations décidé avec le DG : chaque famille à part. */
const TYPES_ORG = ['Association', 'Association portuaire', 'Port / Autorité portuaire', 'Paraportuaire', 'Entreprise', 'Institution', 'Interne', 'À qualifier'];
const AIDE_TYPES: Record<string, string> = {
  Association: 'Associations et unions professionnelles (hors ports)',
  'Association portuaire': 'Associations de ports : AGPAOC, PMAESA…',
  'Port / Autorité portuaire': 'Ports, autorités et administrations portuaires',
  Paraportuaire: 'Manutention, consignation, transit, armateurs, guichets portuaires',
  Entreprise: 'Entreprises sans lien direct avec l’activité portuaire',
  Institution: 'Ministères, régulateurs, organismes publics',
  Interne: 'CRF Perfection et ses événements',
  'À qualifier': 'Type encore à préciser',
};

const vide = (s: string | null | undefined) => (s && String(s).trim() ? String(s).trim() : null);
export const nomContact = (c: Pick<Contact, 'civilite' | 'prenom' | 'nom'>) => [c.civilite, c.prenom, c.nom].filter(Boolean).join(' ') || 'Sans nom';
const initiales = (c: Contact) => ((c.prenom?.[0] ?? '') + (c.nom?.[0] ?? '')).toUpperCase();
const rebond = (s: string | null) => !!s && s.startsWith('Rebond dur');
const unique = (xs: (string | null)[]) => [...new Set(xs.filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, 'fr'));
const prochainId = (ids: string[], p: string, n: number) => p + String(Math.max(0, ...ids.map((i) => Number(i.slice(1)) || 0)) + 1).padStart(n, '0');

/** Carnet d'adresses du service commercial : contacts, organisations, contrôles et exclusions. */
export function Carnet({ vue, allerSuivi }: { vue: VueCarnet; allerSuivi: () => void }) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [orgs, setOrgs] = useState<Organisation[]>([]);
  const [exclus, setExclus] = useState<Exclusion[]>([]);
  const [aVerifier, setAVerifier] = useState<AVerifier[]>([]);
  const [adhesions, setAdhesions] = useState<Adhesion[]>([]);
  const [charge, setCharge] = useState(false);
  const [erreur, setErreur] = useState('');
  const [fiche, setFiche] = useState<string | 'nouveau' | null>(null);
  const [ficheOrg, setFicheOrg] = useState<string | 'nouveau' | null>(null);

  const recharger = useCallback(async () => {
    try {
      const [c, o, e, v, a] = await Promise.all([
        db.get<Contact[]>('crm_contacts?select=*&order=nom.asc.nullslast'), db.get<Organisation[]>('crm_organisations?select=*&order=nom.asc'),
        db.get<Exclusion[]>('crm_exclusions?select=*&order=created_at.desc'), db.get<AVerifier[]>('crm_a_verifier?select=*&order=id.asc'),
        db.get<Adhesion[]>('crm_adhesions?select=organisation_id,association_id,qualite,source'),
      ]);
      setContacts(c); setOrgs(o); setExclus(e); setAVerifier(v); setAdhesions(a); setErreur('');
    } catch (x) { setErreur((x as Error).message); } finally { setCharge(true); }
  }, []);
  useEffect(() => { recharger(); }, [recharger]);

  const exclusSet = useMemo(() => new Set(exclus.map((e) => e.email.toLowerCase())), [exclus]);
  const orgParId = useMemo(() => new Map(orgs.map((o) => [o.id, o])), [orgs]);
  const commun = { contacts, orgs, exclusSet, orgParId, adhesions, charge };

  return (
    <>
      {erreur && <p className="adm-erreur" role="alert">{erreur}</p>}
      {vue === 'contacts' && <Contacts {...commun} ouvrir={setFiche} />}
      {vue === 'organisations' && <Organisations {...commun} ouvrir={setFicheOrg} />}
      {vue === 'verifier' && <Verifier items={aVerifier} charge={charge} ouvrir={setFiche} contacts={contacts} recharger={recharger} />}
      {vue === 'exclusions' && <Exclusions items={exclus} charge={charge} recharger={recharger} />}
      {fiche && <FicheContact key={fiche} id={fiche} {...commun} fermer={() => setFiche(null)} apres={recharger} allerSuivi={allerSuivi} ouvrirOrg={(id) => { setFiche(null); setFicheOrg(id); }} />}
      {ficheOrg && <FicheOrganisation key={ficheOrg} id={ficheOrg} {...commun} fermer={() => setFicheOrg(null)} apres={recharger} allerSuivi={allerSuivi} ouvrirContact={(id) => { setFicheOrg(null); setFiche(id); }} ouvrirOrg={setFicheOrg} />}
    </>
  );
}

type Commun = { contacts: Contact[]; orgs: Organisation[]; exclusSet: Set<string>; orgParId: Map<string, Organisation>; adhesions: Adhesion[]; charge: boolean };

/* — Contacts — */
function Contacts({ contacts, exclusSet, charge, ouvrir }: Commun & { ouvrir: (id: string) => void }) {
  const F0 = { q: '', pays: '', categorie: '', langue: '', email: '', copaf: '', consentement: '' };
  const [f, setF] = useState(F0);
  const pays = useMemo(() => unique(contacts.map((c) => c.pays)), [contacts]);
  const categories = useMemo(() => unique(contacts.map((c) => c.categorie)), [contacts]);
  const liste = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    return contacts.filter((c) => {
      if (f.pays && c.pays !== f.pays) return false;
      if (f.categorie && c.categorie !== f.categorie) return false;
      if (f.langue && (f.langue === '-' ? c.langue : c.langue !== f.langue)) return false;
      if (f.email === 'ok' && (!c.email || rebond(c.statut_email) || exclusSet.has(c.email.toLowerCase()))) return false;
      if (f.email === 'ko' && !(rebond(c.statut_email) || (c.email && exclusSet.has(c.email.toLowerCase())))) return false;
      if (f.email === 'sans' && c.email) return false;
      if (f.copaf === 'oui' && !c.copaf?.startsWith('Oui') && !c.copaf?.startsWith('Inscrit')) return false;
      if (f.copaf === 'non' && (c.copaf?.startsWith('Oui') || c.copaf?.startsWith('Inscrit'))) return false;
      if (f.consentement && c.consentement !== f.consentement) return false;
      if (q && ![c.prenom, c.nom, c.fonction, c.organisation, c.email, c.email2, c.telephone, c.pays, c.id].some((x) => x?.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [contacts, exclusSet, f]);
  const actif = JSON.stringify(f) !== JSON.stringify(F0);
  const exporter = () => telechargerCsv([
    ['ID', 'Civilité', 'Prénom', 'Nom', 'Fonction', 'Organisation', 'Pays', 'E-mail', 'E-mail 2', 'Téléphone', 'WhatsApp', 'Langue', 'Catégorie', 'COPAF', 'Rôle COPAF', 'Statut e-mail', 'Consentement', 'Source', 'Notes'],
    ...liste.map((c) => [c.id, c.civilite, c.prenom, c.nom, c.fonction, c.organisation, c.pays, c.email, c.email2, c.telephone, c.whatsapp, c.langue, c.categorie, c.copaf, c.role_copaf, c.statut_email, c.consentement, c.source, c.notes]),
  ], 'carnet-contacts.csv');

  return (
    <div className="adm-pile">
      <div className="adm-filtres">
        <button type="button" className="adm-btn adm-btn--primaire" onClick={() => ouvrir('nouveau')}><Plus aria-hidden="true" /> Nouveau contact</button>
        <label className="adm-recherche"><Search aria-hidden="true" /><input type="search" placeholder="Nom, organisation, e-mail, téléphone…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} aria-label="Rechercher" /></label>
        <select value={f.pays} onChange={(e) => setF({ ...f, pays: e.target.value })} aria-label="Pays"><option value="">Tous les pays</option>{pays.map((s) => <option key={s}>{s}</option>)}</select>
        <select value={f.categorie} onChange={(e) => setF({ ...f, categorie: e.target.value })} aria-label="Catégorie"><option value="">Toutes les catégories</option>{categories.map((s) => <option key={s}>{s}</option>)}</select>
        <select value={f.langue} onChange={(e) => setF({ ...f, langue: e.target.value })} aria-label="Langue"><option value="">Toutes les langues</option>{LANGUES.map((s) => <option key={s}>{s}</option>)}<option value="-">Langue non renseignée</option></select>
        <select value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} aria-label="E-mail"><option value="">Tous les e-mails</option><option value="ok">E-mail utilisable</option><option value="ko">Rebond / bloqué</option><option value="sans">Sans e-mail</option></select>
        <select value={f.copaf} onChange={(e) => setF({ ...f, copaf: e.target.value })} aria-label="COPAF"><option value="">COPAF : tous</option><option value="oui">Participants COPAF</option><option value="non">Hors COPAF</option></select>
        {actif && <button type="button" className="adm-btn adm-btn--clair" onClick={() => setF(F0)}><X aria-hidden="true" /> Effacer</button>}
        <button type="button" className="adm-btn adm-btn--clair" onClick={exporter}><FileDown aria-hidden="true" /> Exporter (Excel)</button>
      </div>
      <p className="adm-sous">{liste.length} contact{liste.length > 1 ? 's' : ''}{actif ? ` sur ${contacts.length}` : ''}</p>
      {liste.length > 0 && (
        <div className="adm-table crm-table"><table>
          <thead><tr><th>Contact</th><th>Organisation</th><th>Catégorie</th><th>Joindre</th></tr></thead>
          <tbody>{liste.map((c) => {
            const tel = vide(c.whatsapp) ?? vide(c.telephone);
            return (
              <tr key={c.id} className="crm-ligne" onClick={() => ouvrir(c.id)}>
                <td><button type="button" className="rh-lien crm-qui" onClick={(e) => { e.stopPropagation(); ouvrir(c.id); }}>
                  <span className="rh-avatar crm-avatar" aria-hidden="true">{initiales(c) || <UserRound />}</span>
                  <span><strong>{nomContact(c)}</strong>{c.fonction && <small>{c.fonction}</small>}</span>
                </button></td>
                <td>{c.organisation || '—'}{c.pays && <small>{c.pays}{c.langue ? ` · ${c.langue}` : ''}</small>}</td>
                <td>{c.categorie && <span className="adm-badge adm-badge--neutre">{c.categorie}</span>}{c.copaf?.startsWith('Oui') && <small>COPAF{c.role_copaf ? ` · ${c.role_copaf}` : ''}</small>}</td>
                <td className="crm-joindre" onClick={(e) => e.stopPropagation()}>
                  {vide(c.telephone) && <a className="adm-icone" href={`tel:${chiffres(c.telephone!)}`} title={`Appeler ${c.telephone}`} aria-label="Appeler"><Phone /></a>}
                  {tel && <a className="adm-icone" href={`https://wa.me/${chiffres(tel).replace('+', '')}`} target="_blank" rel="noopener noreferrer" title="WhatsApp" aria-label="WhatsApp"><MessageCircle /></a>}
                  {c.email && !rebond(c.statut_email) && !exclusSet.has(c.email.toLowerCase()) && <a className="adm-icone" href={`mailto:${c.email}`} title={c.email} aria-label="E-mail"><Mail /></a>}
                </td>
              </tr>
            );
          })}</tbody>
        </table></div>
      )}
      {!charge && <p className="adm-vide">Chargement…</p>}
      {charge && !liste.length && <p className="adm-vide">{contacts.length ? 'Aucun contact ne correspond.' : 'Aucun contact pour l’instant.'}</p>}
    </div>
  );
}

/* — Organisations — */
function Organisations({ orgs, contacts, orgParId, adhesions, charge, ouvrir }: Commun & { ouvrir: (id: string) => void }) {
  const [f, setF] = useState({ q: '', pays: '', type: '', asso: '' });
  /** Associations ayant des membres, et pour chaque organisation ses associations. */
  const assos = useMemo(() => unique(adhesions.map((a) => a.association_id)).map((id) => orgParId.get(id)).filter(Boolean) as Organisation[], [adhesions, orgParId]);
  const assoDe = useMemo(() => { const m = new Map<string, string[]>(); adhesions.forEach((a) => m.set(a.organisation_id, [...(m.get(a.organisation_id) ?? []), a.association_id])); return m; }, [adhesions]);
  const membresDe = useMemo(() => new Set(adhesions.filter((a) => a.association_id === f.asso).map((a) => a.organisation_id)), [adhesions, f.asso]);
  const nb = useMemo(() => { const m = new Map<string, number>(); contacts.forEach((c) => c.organisation_id && m.set(c.organisation_id, (m.get(c.organisation_id) ?? 0) + 1)); return m; }, [contacts]);
  const pays = useMemo(() => unique(orgs.map((o) => o.pays)), [orgs]);
  const parType = useMemo(() => { const n = new Map<string, number>(); orgs.forEach((o) => (!f.pays || o.pays === f.pays) && n.set(o.type ?? '', (n.get(o.type ?? '') ?? 0) + 1)); return { n, total: orgs.filter((o) => !f.pays || o.pays === f.pays).length }; }, [orgs, f.pays]);
  const liste = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    return orgs.filter((o) => (!f.pays || o.pays === f.pays) && (!f.type || o.type === f.type) && (!f.asso || membresDe.has(o.id))
      && (!q || [o.nom, o.pays, o.email, o.site_web, o.telephone, o.id].some((x) => x?.toLowerCase().includes(q))));
  }, [orgs, f, membresDe]);
  const exporter = () => telechargerCsv([
    ['ID', 'Nom', 'Type', 'Pays', 'Bloc linguistique', 'E-mail', 'Autres e-mails', 'Téléphone', 'Site web', 'Statut e-mail', 'COPAF', 'Associations', 'Contacts', 'Notes'],
    ...liste.map((o) => [o.id, o.nom, o.type, o.pays, o.bloc_linguistique, o.email, o.autres_emails, o.telephone, o.site_web, o.statut_email, o.copaf, (assoDe.get(o.id) ?? []).map((i) => sigle(orgParId.get(i))).join(', '), nb.get(o.id) ?? 0, o.notes]),
  ], 'carnet-organisations.csv');
  return (
    <div className="adm-pile">
      <div className="adm-filtres">
        <button type="button" className="adm-btn adm-btn--primaire" onClick={() => ouvrir('nouveau')}><Plus aria-hidden="true" /> Nouvelle organisation</button>
        <label className="adm-recherche"><Search aria-hidden="true" /><input type="search" placeholder="Nom, pays, site, e-mail…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} aria-label="Rechercher" /></label>
        <select value={f.pays} onChange={(e) => setF({ ...f, pays: e.target.value })} aria-label="Pays"><option value="">Tous les pays</option>{pays.map((s) => <option key={s}>{s}</option>)}</select>
        <select value={f.asso} onChange={(e) => setF({ ...f, asso: e.target.value })} aria-label="Association"><option value="">Toutes les associations</option>{assos.map((a) => <option key={a.id} value={a.id}>{sigle(a)} — membres</option>)}</select>
        <button type="button" className="adm-btn adm-btn--clair" onClick={exporter}><FileDown aria-hidden="true" /> Exporter (Excel)</button>
      </div>
      <div className="crm-types" role="group" aria-label="Types d’organisation">
        <button type="button" aria-pressed={!f.type} onClick={() => setF({ ...f, type: '' })}>Toutes <span>{parType.total}</span></button>
        {TYPES_ORG.map((t) => <button key={t} type="button" aria-pressed={f.type === t} onClick={() => setF({ ...f, type: f.type === t ? '' : t })} title={AIDE_TYPES[t]}>{t} <span>{parType.n.get(t) ?? 0}</span></button>)}
      </div>
      <p className="adm-sous">{liste.length} organisation{liste.length > 1 ? 's' : ''}</p>
      {[...TYPES_ORG, ''].map((t) => {
        const groupe = liste.filter((o) => (t ? o.type === t : !TYPES_ORG.includes(o.type ?? '')));
        if (!groupe.length) return null;
        return (
          <section key={t || 'autre'} className="crm-groupe" aria-label={t || 'Sans type'}>
            <h3 className="crm-groupe__titre">{t || 'Sans type'} <small>{groupe.length} · {AIDE_TYPES[t] ?? 'À classer'}</small></h3>
            <div className="rh-cartes">{groupe.map((o) => (
          <button key={o.id} type="button" className="rh-carte" onClick={() => ouvrir(o.id)}>
            <span className="rh-avatar" aria-hidden="true"><Building2 /></span>
            <span className="rh-carte__corps">
              <strong>{o.nom}</strong>
              <span>{o.pays || 'Pays à renseigner'}</span>
              <span className="rh-carte__badges">
                <span className="adm-badge adm-badge--neutre">{nb.get(o.id) ?? 0} contact{(nb.get(o.id) ?? 0) > 1 ? 's' : ''}</span>
                {(assoDe.get(o.id) ?? []).map((i) => <span key={i} className="adm-badge adm-badge--info">{sigle(orgParId.get(i))}</span>)}
                {adhesions.some((a) => a.association_id === o.id) && <span className="adm-badge adm-badge--neutre">{adhesions.filter((a) => a.association_id === o.id).length} membres</span>}
                {o.copaf?.startsWith('Oui') && <span className="adm-badge adm-badge--info">COPAF</span>}
                {o.com_organisation_id && <span className="adm-badge adm-badge--succes">Au suivi</span>}
              </span>
            </span>
          </button>
            ))}</div>
          </section>
        );
      })}
      {!charge && <p className="adm-vide">Chargement…</p>}
      {charge && !liste.length && <p className="adm-vide">Aucune organisation ne correspond.</p>}
    </div>
  );
}

/** Échap ferme la fiche, où que soit le focus. */
function useEchap(fermer: () => void) {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && fermer(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [fermer]);
}

/* — Fiche contact — */
function FicheContact({ id, contacts, orgs, exclusSet, orgParId, fermer, apres, allerSuivi, ouvrirOrg }: Commun & { id: string | 'nouveau'; fermer: () => void; apres: () => Promise<void>; allerSuivi: () => void; ouvrirOrg: (id: string) => void }) {
  const c = id === 'nouveau' ? null : contacts.find((x) => x.id === id) ?? null;
  const [b, setB] = useState<Partial<Contact>>(c ?? { consentement: 'Non documenté', categorie: 'À qualifier' });
  const [msg, setMsg] = useState('');
  const [occupe, setOccupe] = useState(false);
  useEchap(fermer);
  const champ = (k: keyof Contact) => ({ value: (b[k] as string | null) ?? '', onChange: (e: { target: { value: string } }) => setB({ ...b, [k]: e.target.value }) });
  const org = b.organisation_id ? orgParId.get(b.organisation_id) : undefined;

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault();
    if (!vide(b.nom) && !vide(b.prenom)) { setMsg('Indiquez au moins un nom ou un prénom.'); return; }
    setOccupe(true); setMsg('');
    const champs: (keyof Contact)[] = ['civilite', 'prenom', 'nom', 'fonction', 'organisation_id', 'pays', 'email', 'email2', 'telephone', 'whatsapp', 'langue', 'categorie', 'consentement', 'notes'];
    const corps: Record<string, string | null> = Object.fromEntries(champs.map((k) => [k, vide(b[k] as string)]));
    corps.organisation = corps.organisation_id ? orgParId.get(corps.organisation_id)?.nom ?? null : vide(b.organisation);
    corps.date_maj = new Date().toISOString().slice(0, 10);
    try {
      if (c) await db.patch(`crm_contacts?id=eq.${encodeURIComponent(c.id)}`, corps);
      else await db.post('crm_contacts', { ...corps, id: prochainId(contacts.map((x) => x.id), 'C', 4), source: 'Saisie dans le portail' });
      await apres(); fermer();
    } catch (x) { setMsg((x as Error).message); setOccupe(false); }
  };
  const versSuivi = async () => {
    if (!c) return; setOccupe(true);
    try { await rpc('crm_vers_suivi', { p_contact: c.id }); await apres(); setMsg('Ajouté au suivi commercial.'); } catch (x) { setMsg((x as Error).message); } finally { setOccupe(false); }
  };
  const supprimer = async () => {
    if (!c || !window.confirm(`Supprimer définitivement ${nomContact(c)} du carnet ?`)) return;
    try { await db.del(`crm_contacts?id=eq.${encodeURIComponent(c.id)}`); await apres(); fermer(); } catch (x) { setMsg((x as Error).message); }
  };

  const tel = c && vide(c.telephone); const wa = c && (vide(c.whatsapp) ?? tel);
  const bloque = !!c?.email && (rebond(c.statut_email) || exclusSet.has(c.email.toLowerCase()));
  const infos: [string, string | null][] = c ? [['COPAF', c.copaf], ['Rôle COPAF', c.role_copaf], ['Délégation', c.delegation], ['Attestation', c.attestation], ['Prospect', c.prospect], ['Statut e-mail', c.statut_email], ['Source', c.source], ['Mise à jour', c.date_maj], ['Référence', c.id]] : [];

  return (
    <div className="adm-modal com-modal" role="dialog" aria-modal="true" aria-labelledby="crm-t">
      <div className="adm-modal__carte com-fiche rh-fiche">
        <div className="adm-modal__tete rh-fiche__tete">
          <span className="rh-avatar rh-avatar--grand" aria-hidden="true">{c ? initiales(c) || <UserRound /> : <UserRound />}</span>
          <div><h2 id="crm-t">{c ? nomContact(c) : 'Nouveau contact'}</h2>{c && <p className="adm-sous">{[c.fonction, c.organisation].filter(Boolean).join(' · ')}</p>}</div>
          <button type="button" className="adm-icone" onClick={fermer} aria-label="Fermer"><X /></button>
        </div>
        {c && (
          <div className="adm-boutons">
            {tel && <a className="adm-btn adm-btn--clair" href={`tel:${chiffres(tel)}`}><Phone aria-hidden="true" /> Appeler</a>}
            {wa && <a className="adm-btn adm-btn--clair" href={`https://wa.me/${chiffres(wa).replace('+', '')}`} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" /> WhatsApp</a>}
            {c.email && !bloque && <a className="adm-btn adm-btn--clair" href={`mailto:${c.email}`}><Mail aria-hidden="true" /> E-mail</a>}
            {c.suivi_id ? <button type="button" className="adm-btn adm-btn--clair" onClick={allerSuivi}><Handshake aria-hidden="true" /> Voir le suivi commercial</button>
              : <button type="button" className="adm-btn adm-btn--primaire" onClick={versSuivi} disabled={occupe}><Handshake aria-hidden="true" /> Ajouter au suivi commercial</button>}
          </div>
        )}
        {bloque && <p className="crm-regle"><Ban aria-hidden="true" /> <span>Cette adresse e-mail ne doit plus recevoir de message ({exclusSet.has(c!.email!.toLowerCase()) ? 'liste « Ne plus contacter »' : 'rebond dur'}). Utilisez le téléphone ou corrigez l’adresse.</span></p>}
        <form onSubmit={enregistrer} noValidate className="adm-pile crm-form">
          <fieldset className="com-bloc"><legend>Identité</legend>
            <div className="adm-grille-champs">
              <label className="adm-champ"><span>Civilité</span><select {...champ('civilite')}><option value="">—</option><option>M.</option><option>Mme</option><option>Dr</option><option>Pr</option></select></label>
              <label className="adm-champ"><span>Prénom</span><input {...champ('prenom')} autoFocus={!c} /></label>
              <label className="adm-champ"><span>Nom</span><input {...champ('nom')} /></label>
              <label className="adm-champ"><span>Fonction</span><input {...champ('fonction')} /></label>
              <label className="adm-champ"><span>Organisation</span><select {...champ('organisation_id')}><option value="">{b.organisation && !b.organisation_id ? `${b.organisation} (hors liste)` : '—'}</option>{orgs.map((o) => <option key={o.id} value={o.id}>{o.nom}</option>)}</select>
                {org && <button type="button" className="rh-lien crm-petit" onClick={() => ouvrirOrg(org.id)}>Ouvrir la fiche de l’organisation</button>}</label>
              <label className="adm-champ"><span>Pays</span><input {...champ('pays')} /></label>
            </div>
          </fieldset>
          <fieldset className="com-bloc"><legend>Coordonnées</legend>
            <div className="adm-grille-champs">
              <label className="adm-champ"><span>E-mail</span><input type="email" {...champ('email')} /></label>
              <label className="adm-champ"><span>Autre e-mail</span><input type="email" {...champ('email2')} /></label>
              <label className="adm-champ"><span>Téléphone</span><input type="tel" {...champ('telephone')} /></label>
              <label className="adm-champ"><span>WhatsApp</span><input type="tel" {...champ('whatsapp')} /></label>
              <label className="adm-champ"><span>Langue</span><select {...champ('langue')}><option value="">—</option>{LANGUES.map((s) => <option key={s}>{s}</option>)}</select></label>
            </div>
          </fieldset>
          <fieldset className="com-bloc"><legend>Classement</legend>
            <div className="adm-grille-champs">
              <label className="adm-champ"><span>Catégorie</span><select {...champ('categorie')}><option value="">—</option>{CATEGORIES.map((s) => <option key={s}>{s}</option>)}</select></label>
              <label className="adm-champ"><span>Consentement</span><select {...champ('consentement')}>{CONSENTEMENTS.map((s) => <option key={s}>{s}</option>)}</select><small>Newsletter et envois groupés seulement si le consentement est documenté.</small></label>
            </div>
            <label className="adm-champ"><span>Notes</span><textarea rows={3} {...champ('notes')} /></label>
          </fieldset>
          {infos.some(([, v]) => v) && <dl className="rh-dl crm-infos">{infos.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
          {msg && <p className={msg.startsWith('Ajouté') ? 'crm-ok' : 'adm-erreur'} role="status">{msg}</p>}
          <div className="adm-boutons">
            <button type="submit" className="adm-btn adm-btn--primaire" disabled={occupe}><Save aria-hidden="true" /> Enregistrer</button>
            {c && <button type="button" className="adm-btn adm-btn--clair crm-suppr" onClick={supprimer}><Trash2 aria-hidden="true" /> Supprimer</button>}
          </div>
        </form>
      </div>
    </div>
  );
}

/* — Fiche organisation — */
function FicheOrganisation({ id, orgs, contacts, exclusSet, orgParId, adhesions, fermer, apres, allerSuivi, ouvrirContact, ouvrirOrg }: Commun & { id: string | 'nouveau'; fermer: () => void; apres: () => Promise<void>; allerSuivi: () => void; ouvrirContact: (id: string) => void; ouvrirOrg: (id: string) => void }) {
  const o = id === 'nouveau' ? null : orgs.find((x) => x.id === id) ?? null;
  const [b, setB] = useState<Partial<Organisation>>(o ?? { type: 'À qualifier' });
  const [msg, setMsg] = useState('');
  const [occupe, setOccupe] = useState(false);
  useEchap(fermer);
  const champ = (k: keyof Organisation) => ({ value: (b[k] as string | null) ?? '', onChange: (e: { target: { value: string } }) => setB({ ...b, [k]: e.target.value }) });
  const membres = o ? contacts.filter((c) => c.organisation_id === o.id) : [];
  /** Membres de cette association (ports…), et associations dont elle est membre. */
  const parNom = (a: Organisation | undefined, b2: Organisation | undefined) => (a?.pays ?? '').localeCompare(b2?.pays ?? '', 'fr') || (a?.nom ?? '').localeCompare(b2?.nom ?? '', 'fr');
  const ports = o ? adhesions.filter((a) => a.association_id === o.id).sort((x, y) => parNom(orgParId.get(x.organisation_id), orgParId.get(y.organisation_id))) : [];
  const affiliations = o ? adhesions.filter((a) => a.organisation_id === o.id) : [];
  const candidats = orgs.filter((x) => (x.type === 'Association portuaire' || x.type === 'Association') && x.id !== o?.id && !affiliations.some((a) => a.association_id === x.id));
  const [ajout, setAjout] = useState({ asso: '', qualite: 'Membre titulaire' });
  const rattacher = async () => {
    if (!o || !ajout.asso) return; setOccupe(true); setMsg('');
    try { await db.post('crm_adhesions', { organisation_id: o.id, association_id: ajout.asso, qualite: ajout.qualite, source: 'Saisie dans le portail' }); setAjout({ ...ajout, asso: '' }); await apres(); }
    catch (x) { setMsg((x as Error).message); } finally { setOccupe(false); }
  };
  const detacher = async (a: Adhesion) => {
    if (!window.confirm(`Retirer « ${orgParId.get(a.organisation_id)?.nom} » de « ${sigle(orgParId.get(a.association_id))} » ?`)) return;
    setOccupe(true); setMsg('');
    try { await db.del(`crm_adhesions?organisation_id=eq.${encodeURIComponent(a.organisation_id)}&association_id=eq.${encodeURIComponent(a.association_id)}`); await apres(); }
    catch (x) { setMsg((x as Error).message); } finally { setOccupe(false); }
  };
  const enregistrer = async (e: FormEvent) => {
    e.preventDefault();
    if (!vide(b.nom)) { setMsg('Le nom est obligatoire.'); return; }
    setOccupe(true); setMsg('');
    const champs: (keyof Organisation)[] = ['nom', 'type', 'pays', 'bloc_linguistique', 'email', 'autres_emails', 'telephone', 'site_web', 'notes'];
    const corps = Object.fromEntries(champs.map((k) => [k, vide(b[k] as string)]));
    try {
      if (o) await db.patch(`crm_organisations?id=eq.${encodeURIComponent(o.id)}`, corps);
      else await db.post('crm_organisations', { ...corps, id: prochainId(orgs.map((x) => x.id), 'O', 3), source: 'Saisie dans le portail' });
      await apres(); fermer();
    } catch (x) { setMsg((x as Error).message); setOccupe(false); }
  };
  const versSuivi = async () => {
    if (!o) return; setOccupe(true);
    try { await rpc('crm_vers_suivi', { p_organisation: o.id }); await apres(); setMsg('Ajouté au suivi commercial.'); } catch (x) { setMsg((x as Error).message); } finally { setOccupe(false); }
  };
  const site = vide(o?.site_web);
  return (
    <div className="adm-modal com-modal" role="dialog" aria-modal="true" aria-labelledby="crm-o">
      <div className="adm-modal__carte com-fiche rh-fiche">
        <div className="adm-modal__tete rh-fiche__tete">
          <span className="rh-avatar rh-avatar--grand" aria-hidden="true"><Building2 /></span>
          <div><h2 id="crm-o">{o ? o.nom : 'Nouvelle organisation'}</h2>{o && <p className="adm-sous">{[o.type, o.pays].filter(Boolean).join(' · ')}</p>}</div>
          <button type="button" className="adm-icone" onClick={fermer} aria-label="Fermer"><X /></button>
        </div>
        {o && (
          <div className="adm-boutons">
            {vide(o.telephone) && <a className="adm-btn adm-btn--clair" href={`tel:${chiffres(o.telephone!)}`}><Phone aria-hidden="true" /> Appeler</a>}
            {o.email && !rebond(o.statut_email) && !exclusSet.has(o.email.toLowerCase()) && <a className="adm-btn adm-btn--clair" href={`mailto:${o.email}`}><Mail aria-hidden="true" /> E-mail</a>}
            {site && <a className="adm-btn adm-btn--clair" href={/^https?:/.test(site) ? site : `https://${site}`} target="_blank" rel="noopener noreferrer"><Globe aria-hidden="true" /> Site web</a>}
            {o.com_organisation_id ? <button type="button" className="adm-btn adm-btn--clair" onClick={allerSuivi}><Handshake aria-hidden="true" /> Voir le suivi commercial</button>
              : <button type="button" className="adm-btn adm-btn--primaire" onClick={versSuivi} disabled={occupe}><Handshake aria-hidden="true" /> Ajouter au suivi commercial</button>}
          </div>
        )}
        <form onSubmit={enregistrer} noValidate className="adm-pile crm-form">
          <fieldset className="com-bloc"><legend>Organisation</legend>
            <div className="adm-grille-champs">
              <label className="adm-champ"><span>Nom *</span><input {...champ('nom')} autoFocus={!o} /></label>
              <label className="adm-champ"><span>Type</span><select {...champ('type')}><option value="">—</option>{TYPES_ORG.map((s) => <option key={s}>{s}</option>)}</select></label>
              <label className="adm-champ"><span>Pays</span><input {...champ('pays')} /></label>
              <label className="adm-champ"><span>Bloc linguistique</span><input {...champ('bloc_linguistique')} /></label>
              <label className="adm-champ"><span>E-mail</span><input type="email" {...champ('email')} /></label>
              <label className="adm-champ"><span>Autres e-mails</span><input {...champ('autres_emails')} /></label>
              <label className="adm-champ"><span>Téléphone</span><input type="tel" {...champ('telephone')} /></label>
              <label className="adm-champ"><span>Site web</span><input {...champ('site_web')} /></label>
            </div>
            <label className="adm-champ"><span>Notes</span><textarea rows={3} {...champ('notes')} /></label>
          </fieldset>
          {o && (o.statut_email || o.verification || o.copaf) && <dl className="rh-dl crm-infos">{([['Statut e-mail', o.statut_email], ['Vérification', o.verification], ['COPAF', o.copaf], ['Source', o.source], ['Référence', o.id]] as const).filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
          {msg && <p className={msg.startsWith('Ajouté') ? 'crm-ok' : 'adm-erreur'} role="status">{msg}</p>}
          <div className="adm-boutons"><button type="submit" className="adm-btn adm-btn--primaire" disabled={occupe}><Save aria-hidden="true" /> Enregistrer</button></div>
        </form>
        {o && ports.length > 0 && <section className="com-bloc"><h3 className="crm-h3">{ports.length} membre{ports.length > 1 ? 's' : ''} de l’association</h3>
          {QUALITES.map((q) => { const g = ports.filter((a) => (a.qualite ?? 'Membre titulaire') === q); return g.length ? (
            <div key={q}><p className="adm-sous">{q.replace(/^(\S+) (\S+)$/, '$1s $2s')} ({g.length})</p><ul className="rh-demandes">{g.map((a) => { const m = orgParId.get(a.organisation_id); return (
              <li key={a.organisation_id}><button type="button" className="rh-demandes__qui" onClick={() => ouvrirOrg(a.organisation_id)}><strong>{m?.nom ?? a.organisation_id}</strong><small>{[m?.pays, m?.type].filter(Boolean).join(' · ')}</small></button>
                <button type="button" className="adm-icone" onClick={() => detacher(a)} disabled={occupe} aria-label={`Retirer ${m?.nom ?? ''} de l’association`}><Trash2 /></button></li>
            ); })}</ul></div>) : null; })}
        </section>}
        {o && <section className="com-bloc"><h3 className="crm-h3">Associations dont elle est membre</h3>
          {affiliations.length ? <ul className="rh-demandes">{affiliations.map((a) => (
            <li key={a.association_id}><button type="button" className="rh-demandes__qui" onClick={() => ouvrirOrg(a.association_id)}><strong>{orgParId.get(a.association_id)?.nom ?? a.association_id}</strong><small>{[a.qualite, a.source].filter(Boolean).join(' · ')}</small></button>
              <button type="button" className="adm-icone" onClick={() => detacher(a)} disabled={occupe} aria-label="Retirer de cette association"><Trash2 /></button></li>
          ))}</ul> : <p className="adm-vide">Aucune association renseignée.</p>}
          {candidats.length > 0 && <div className="adm-filtres">
            <select value={ajout.asso} onChange={(e) => setAjout({ ...ajout, asso: e.target.value })} aria-label="Association"><option value="">Rattacher à une association…</option>{candidats.map((x) => <option key={x.id} value={x.id}>{x.nom}</option>)}</select>
            <select value={ajout.qualite} onChange={(e) => setAjout({ ...ajout, qualite: e.target.value })} aria-label="Qualité">{QUALITES.map((q) => <option key={q}>{q}</option>)}</select>
            <button type="button" className="adm-btn adm-btn--clair" onClick={rattacher} disabled={occupe || !ajout.asso}><Plus aria-hidden="true" /> Rattacher</button>
          </div>}
        </section>}
        {o && <section className="com-bloc"><h3 className="crm-h3">{membres.length} contact{membres.length > 1 ? 's' : ''} dans cette organisation</h3>
          {membres.length ? <ul className="rh-demandes">{membres.map((c) => (
            <li key={c.id}><button type="button" className="rh-demandes__qui" onClick={() => ouvrirContact(c.id)}><strong>{nomContact(c)}</strong><small>{[c.fonction, c.email, c.telephone].filter(Boolean).join(' · ')}</small></button></li>
          ))}</ul> : <p className="adm-vide">Aucun contact rattaché.</p>}
        </section>}
      </div>
    </div>
  );
}

/* — Fiches à vérifier — */
function Verifier({ items, contacts, charge, ouvrir, recharger }: { items: AVerifier[]; contacts: Contact[]; charge: boolean; ouvrir: (id: string) => void; recharger: () => Promise<void> }) {
  const [f, setF] = useState({ type: '', etat: 'a-traiter' });
  const [err, setErr] = useState('');
  const types = useMemo(() => unique(items.map((i) => i.type)), [items]);
  const ids = useMemo(() => new Set(contacts.map((c) => c.id)), [contacts]);
  const liste = items.filter((i) => (!f.type || i.type === f.type) && (f.etat === '' || (f.etat === 'a-traiter' ? !i.decision : !!i.decision)));
  const restant = items.filter((i) => !i.decision).length;
  const decider = async (i: AVerifier, decision: string | null) => {
    try { await db.patch(`crm_a_verifier?id=eq.${i.id}`, { decision }); await recharger(); } catch (x) { setErr((x as Error).message); }
  };
  return (
    <div className="adm-pile">
      <p className="adm-sous">{restant} point{restant > 1 ? 's' : ''} à trancher sur {items.length}. Corrigez la fiche du contact si besoin, puis indiquez votre décision.</p>
      <div className="adm-filtres">
        <select value={f.etat} onChange={(e) => setF({ ...f, etat: e.target.value })} aria-label="État"><option value="a-traiter">À traiter</option><option value="traites">Déjà traités</option><option value="">Tous</option></select>
        <select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })} aria-label="Type"><option value="">Tous les types</option>{types.map((s) => <option key={s}>{s} ({items.filter((i) => i.type === s && !i.decision).length})</option>)}</select>
      </div>
      {err && <p className="adm-erreur" role="alert">{err}</p>}
      <ul className="crm-verifs">{liste.map((i) => (
        <li key={i.id} className="adm-carte">
          <div className="adm-carte__tete"><span className="adm-badge adm-badge--attente">{i.type}</span>{i.decision && <span className="adm-badge adm-badge--succes"><Check aria-hidden="true" /> {i.decision}</span>}</div>
          <p><strong>{i.nom || '—'}</strong>{i.organisation && <> · {i.organisation}</>}</p>
          {(i.valeur || i.proposition) && <p className="crm-valeurs">{i.valeur && <span><small>Valeur actuelle</small><code>{i.valeur}</code></span>}{i.proposition && <span><small>Proposition</small><code>{i.proposition}</code></span>}</p>}
          {i.detail && <p className="adm-sous">{i.detail}</p>}
          {i.decision && i.traite_par && <p className="adm-sous">Décidé par {i.traite_par}{i.traite_le ? ` le ${new Date(i.traite_le).toLocaleDateString('fr-FR')}` : ''}</p>}
          <div className="adm-boutons">
            {i.contact_id && ids.has(i.contact_id) && <button type="button" className="adm-btn adm-btn--clair" onClick={() => ouvrir(i.contact_id!)}><UserRound aria-hidden="true" /> Ouvrir la fiche</button>}
            {i.decision ? <button type="button" className="adm-btn adm-btn--clair" onClick={() => decider(i, null)}>Rouvrir</button>
              : DECISIONS.map((d) => <button key={d} type="button" className="adm-btn adm-btn--clair" onClick={() => decider(i, d)}>{d}</button>)}
          </div>
        </li>
      ))}</ul>
      {!charge && <p className="adm-vide">Chargement…</p>}
      {charge && !liste.length && <p className="adm-vide">{f.etat === 'a-traiter' ? 'Tout est traité.' : 'Rien à afficher.'}</p>}
    </div>
  );
}

/* — Ne plus contacter — */
function Exclusions({ items, charge, recharger }: { items: Exclusion[]; charge: boolean; recharger: () => Promise<void> }) {
  const [q, setQ] = useState('');
  const [n, setN] = useState({ email: '', motif: 'Demande de la personne', detail: '' });
  const [err, setErr] = useState('');
  const liste = items.filter((e) => !q || [e.email, e.nom, e.organisation, e.motif].some((x) => x?.toLowerCase().includes(q.toLowerCase())));
  const ajouter = async (e: FormEvent) => {
    e.preventDefault(); setErr('');
    const email = n.email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { setErr('Adresse e-mail invalide.'); return; }
    try { await db.post('crm_exclusions', { email, motif: n.motif, detail: vide(n.detail), source: 'Saisie dans le portail' }); setN({ ...n, email: '', detail: '' }); await recharger(); }
    catch (x) { setErr((x as Error).message); }
  };
  const retirer = async (e: Exclusion) => {
    if (!window.confirm(`Retirer ${e.email} de la liste ?\n\nL’adresse ne sera pas réabonnée automatiquement à la newsletter.`)) return;
    try { await db.del(`crm_exclusions?email=eq.${encodeURIComponent(e.email)}`); await recharger(); } catch (x) { setErr((x as Error).message); }
  };
  return (
    <div className="adm-pile">
      <p className="crm-regle"><Ban aria-hidden="true" /> <span>Une adresse ajoutée ici est bloquée partout : la newsletter la refuse et les fiches concernées sont marquées « Rebond dur ».</span></p>
      <form className="adm-filtres" onSubmit={ajouter}>
        <input type="email" placeholder="adresse@exemple.com" value={n.email} onChange={(e) => setN({ ...n, email: e.target.value })} aria-label="E-mail à bloquer" />
        <select value={n.motif} onChange={(e) => setN({ ...n, motif: e.target.value })} aria-label="Motif"><option>Demande de la personne</option><option>Rebond dur</option><option>Adresse erronée</option><option>Autre</option></select>
        <input placeholder="Précision (facultatif)" value={n.detail} onChange={(e) => setN({ ...n, detail: e.target.value })} aria-label="Précision" />
        <button type="submit" className="adm-btn adm-btn--primaire"><Ban aria-hidden="true" /> Bloquer</button>
        <label className="adm-recherche"><Search aria-hidden="true" /><input type="search" placeholder="Rechercher…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" /></label>
      </form>
      {err && <p className="adm-erreur" role="alert">{err}</p>}
      <p className="adm-sous">{items.length} adresse{items.length > 1 ? 's' : ''} bloquée{items.length > 1 ? 's' : ''}</p>
      {liste.length > 0 && <div className="adm-table"><table>
        <thead><tr><th>Adresse</th><th>Personne</th><th>Motif</th><th /></tr></thead>
        <tbody>{liste.map((e) => (
          <tr key={e.email}><td><strong>{e.email}</strong>{e.present_dans && <small>{e.present_dans}</small>}</td><td>{e.nom || '—'}{e.organisation && <small>{e.organisation}</small>}</td>
            <td><span className="adm-badge adm-badge--alerte">{e.motif}</span>{e.detail && <small>{e.detail}</small>}</td>
            <td><button type="button" className="adm-icone" onClick={() => retirer(e)} aria-label={`Retirer ${e.email}`} title="Retirer de la liste"><Trash2 /></button></td></tr>
        ))}</tbody>
      </table></div>}
      {!charge && <p className="adm-vide">Chargement…</p>}
    </div>
  );
}
