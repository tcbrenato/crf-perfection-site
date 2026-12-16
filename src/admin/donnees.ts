/** Types et libellés du panneau d'administration. */
import { db } from './session';

export type Statut = 'nouvelle' | 'contactee' | 'proposition_envoyee' | 'confirmee' | 'annulee' | 'proforma_envoyee' | 'payee';

export interface Demande {
  id: number; numero: string; created_at: string; updated_at: string; statut: Statut; archivee: boolean;
  type_demande: string; formule: string | null; organisation: string; type_organisation: string | null; pays: string | null;
  contact_nom: string; contact_fonction: string | null; contact_email: string; contact_telephone: string | null;
  nb_participants_estime: number | null; theme: string | null; message: string | null; besoins: string | null; langue: string;
  inscription_items: { code: string; nb_participants: number }[];
  participants: { nom: string; prenom: string; email: string; fonction: string | null }[];
  prise_en_charge: 'organisation' | 'participant' | 'mixte' | 'a_definir' | null;
  suivi_nom: string | null; suivi_fonction: string | null; suivi_email: string | null; suivi_telephone: string | null;
  aide_hebergement: boolean; aide_visa: boolean;
}
export interface Participant {
  id: number; inscription_id: number; created_at: string; civilite: string | null; nom: string; prenom: string; fonction: string | null;
  email: string; telephone: string | null; nationalite: string | null; besoins_particuliers: string | null; codes: string[]; statut: StatutParticipant;
  inscriptions?: { numero: string; organisation: string; archivee: boolean } | null;
}
export type StatutParticipant = 'inscrit' | 'confirme' | 'present' | 'absent' | 'annule';
export const STATUTS_PARTICIPANT: { k: StatutParticipant; label: string; ton: string }[] = [
  { k: 'inscrit', label: 'Inscrit', ton: 'info' }, { k: 'confirme', label: 'Confirmé', ton: 'succes' },
  { k: 'present', label: 'Présent', ton: 'succes' }, { k: 'absent', label: 'Absent', ton: 'alerte' }, { k: 'annule', label: 'Annulé', ton: 'neutre' },
];
export const statutParticipant = (s: string) => STATUTS_PARTICIPANT.find((x) => x.k === s) ?? { k: s, label: s, ton: 'neutre' };

export interface LigneProforma { designation: string; detail?: string; quantite: number; prix: number }
export type Devise = 'EUR' | 'XOF' | 'USD';
export interface Proforma {
  id: number; numero: string; inscription_id: number | null; created_at: string; updated_at: string; auteur: string | null;
  client_organisation: string; client_nom: string | null; client_email: string | null; client_adresse: string | null; client_pays: string | null;
  devise: Devise; lignes: LigneProforma[]; remise_pct: number; total: number; validite_jours: number; conditions: string | null; notes: string | null;
  statut: StatutProforma; inscriptions?: { numero: string } | null;
}
export type StatutProforma = 'brouillon' | 'envoyee' | 'acceptee' | 'refusee' | 'annulee';
export const STATUTS_PROFORMA: { k: StatutProforma; label: string; ton: string }[] = [
  { k: 'brouillon', label: 'Brouillon', ton: 'neutre' }, { k: 'envoyee', label: 'Envoyée', ton: 'attente' },
  { k: 'acceptee', label: 'Acceptée', ton: 'succes' }, { k: 'refusee', label: 'Refusée', ton: 'alerte' }, { k: 'annulee', label: 'Annulée', ton: 'neutre' },
];
export const statutProforma = (s: string) => STATUTS_PROFORMA.find((x) => x.k === s) ?? { k: s, label: s, ton: 'neutre' };
export const DEVISES: Record<Devise, string> = { EUR: 'EUR', XOF: 'FCFA', USD: 'USD' };
export const montant = (n: number, d: Devise) => `${new Intl.NumberFormat('fr-FR', { minimumFractionDigits: d === 'XOF' ? 0 : 2, maximumFractionDigits: d === 'XOF' ? 0 : 2 }).format(n)} ${DEVISES[d]}`;
export const totaux = (lignes: LigneProforma[], remise: number) => {
  const sous = lignes.reduce((s, l) => s + (Number(l.quantite) || 0) * (Number(l.prix) || 0), 0);
  const r = Math.round(sous * (Number(remise) || 0)) / 100;
  return { sous, remise: r, total: sous - r };
};

export interface Membre { user_id: string; email: string; nom: string | null; role: 'administrateur' | 'equipe'; created_at: string; derniere_connexion: string | null; invite_le: string | null }

export interface Note { id: number; inscription_id: number; auteur: string; texte: string; created_at: string }
export interface Evenement { id: number; created_at: string; acteur: string | null; action: string; cible: string | null; details: Record<string, any> | null }
export interface Message { id: number; created_at: string; type: string; nom: string; fonction: string | null; organisation: string | null; pays: string | null; email: string; telephone: string | null; codes: string[]; message: string; archive: boolean }

/** Statuts proposés dans le panneau (dans l'ordre du traitement). */
export const STATUTS: { k: Statut; label: string; ton: string }[] = [
  { k: 'nouvelle', label: 'Nouvelle', ton: 'alerte' },
  { k: 'contactee', label: 'Contactée', ton: 'info' },
  { k: 'proposition_envoyee', label: 'Proposition envoyée', ton: 'attente' },
  { k: 'confirmee', label: 'Confirmée', ton: 'succes' },
  { k: 'annulee', label: 'Annulée', ton: 'neutre' },
];
/** Anciens statuts (formulaire précédent), affichés mais plus proposés. */
const ANCIENS: Record<string, { label: string; ton: string }> = { proforma_envoyee: { label: 'Proforma envoyée', ton: 'attente' }, payee: { label: 'Payée', ton: 'succes' } };
export const statutInfo = (s: Statut) => STATUTS.find((x) => x.k === s) ?? { k: s, ...(ANCIENS[s] ?? { label: s, ton: 'neutre' }) };

export const FORMULES: Record<string, string> = {
  inter: 'Inter-entreprises', sur_mesure: 'Sur mesure', webinaire: 'Webinaire', copaf: 'COPAF 2027', conseil: 'Être conseillé',
  catalogue: 'Catalogue (ancien formulaire)', autre: 'Autre',
};
export const formuleDe = (d: Demande) => FORMULES[d.formule ?? d.type_demande] ?? d.type_demande;

export const ACTIONS: Record<string, string> = {
  demande_recue: 'Nouvelle demande reçue', statut_modifie: 'Statut modifié', note_ajoutee: 'Note ajoutée', archivee: 'Demande archivée',
  desarchivee: 'Demande désarchivée', participant_ajoute: 'Participant ajouté', participant_retire: 'Participant retiré', participant_statut: 'Statut d’un participant',
  proforma_creee: 'Proforma créée', proforma_statut: 'Statut de proforma', proforma_supprimee: 'Proforma supprimée',
  formateur_candidature: 'Candidature formateur', formateur_statut: 'Statut d’un formateur', formateur_supprime: 'Formateur supprimé',
  courrier_cree: 'Courrier créé', courrier_statut: 'Statut d’un courrier', courrier_supprime: 'Courrier supprimé',
  formation_modifiee: 'Formation modifiée', site_publie: 'Publication du site', newsletter_envoyee: 'Newsletter envoyée',
  sondage_cree: 'Sondage créé', sondage_statut: 'Statut de sondage', sondage_supprime: 'Sondage supprimé',
  membre_invite: 'Membre invité', membre_role: 'Rôle modifié', membre_retire: 'Membre retiré', supprimee: 'Demande supprimée', email_envoye: 'E-mail envoyé', message_recu: 'Message reçu', pdf_telecharge: 'PDF téléchargé',
};

export const dateCourte = (s: string) => new Date(s).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
export const dateHeure = (s: string) => new Date(s).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
export const heuresDepuis = (s: string) => (Date.now() - new Date(s).getTime()) / 3_600_000;
export const enRetard = (d: Demande) => d.statut === 'nouvelle' && !d.archivee && heuresDepuis(d.created_at) > 24;
export const ilYa = (s: string) => {
  const h = heuresDepuis(s);
  if (h < 1) return `il y a ${Math.max(1, Math.round(h * 60))} min`;
  if (h < 24) return `il y a ${Math.round(h)} h`;
  const j = Math.round(h / 24); return `il y a ${j} jour${j > 1 ? 's' : ''}`;
};

export const charger = {
  demandes: () => db.get<Demande[]>('inscriptions?select=*,inscription_items(code,nb_participants),participants(nom,prenom,email,fonction)&order=created_at.desc'),
  messages: () => db.get<Message[]>('contacts?select=*&order=created_at.desc'),
  journal: (limite = 200, cible?: string) => db.get<Evenement[]>(`journal?select=*&order=created_at.desc&limit=${limite}${cible ? `&cible=eq.${encodeURIComponent(cible)}` : ''}`),
  participants: () => db.get<Participant[]>('participants?select=*,inscriptions(numero,organisation,archivee)&order=created_at.desc'),
  proformas: () => db.get<Proforma[]>('proformas?select=*,inscriptions(numero)&order=created_at.desc'),
  parametres: async () => Object.fromEntries((await db.get<{ cle: string; valeur: string }[]>('parametres?select=cle,valeur')).map((p) => [p.cle, p.valeur])) as Record<string, string>,
  moi: (email: string) => db.get<{ role: string; nom: string | null }[]>(`admins?select=role,nom&email=eq.${encodeURIComponent(email)}`),
  notes: (id: number) => db.get<Note[]>(`notes?select=*&inscription_id=eq.${id}&order=created_at.desc`),
};
