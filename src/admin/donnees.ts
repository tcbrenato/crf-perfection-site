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
}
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
  desarchivee: 'Demande désarchivée', supprimee: 'Demande supprimée', email_envoye: 'E-mail envoyé', message_recu: 'Message reçu', pdf_telecharge: 'PDF téléchargé',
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
  notes: (id: number) => db.get<Note[]>(`notes?select=*&inscription_id=eq.${id}&order=created_at.desc`),
};
