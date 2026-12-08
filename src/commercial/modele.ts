/** Suivi commercial (ports et partenaires) : tables com_* de Supabase, accès secrétariat et administration. */
import { db } from '@/admin/session';

export const STATUTS = ['Prospect', 'Premier contact', 'Offre en cours', 'Négociation', 'Gagné', 'Perdu'] as const;
export const PRIORITES = ['Haute', 'Moyenne', 'Basse'] as const;
export const CANAUX = ['Téléphone', 'E-mail', 'Courrier', 'WhatsApp', 'Rendez-vous', 'LinkedIn'] as const;
export type Statut = (typeof STATUTS)[number];
export type Priorite = (typeof PRIORITES)[number];

export interface Organisation { id: number; nom: string; pays: string | null; notes: string | null }
export interface Suivi {
  id: number; organisation_id: number | null; contact_nom: string | null; contact_fonction: string | null;
  telephone: string | null; whatsapp: string | null; email: string | null;
  statut: Statut; priorite: Priorite; canal: string | null; dernier_contact: string | null; prochaine_action: string | null;
  date_relance: string | null; observations: string | null; responsable: string | null; created_by: string | null; created_at: string; updated_at: string;
  organisation?: Organisation | null;
}
export interface Echange { id: number; suivi_id: number; date: string; canal: string | null; note: string; auteur: string | null; created_at: string }

export const charger = async () => {
  const [suivis, orgs] = await Promise.all([
    db.get<Suivi[]>('com_suivis?select=*,organisation:com_organisations(*)&order=id.asc'),
    db.get<Organisation[]>('com_organisations?select=*&order=nom.asc'),
  ]);
  return { suivis, orgs };
};
export const echanges = (id: number) => db.get<Echange[]>(`com_echanges?suivi_id=eq.${id}&select=*&order=date.desc,id.desc`);

/** Date du jour au format AAAA-MM-JJ, à l'heure locale. */
export const aujourdhui = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
export const joursAvant = (date: string) => Math.round((Date.parse(date) - Date.parse(aujourdhui())) / 86400000);

export type Alerte = 'retard' | 'semaine' | 'planifie' | null;
/** Même règle que la colonne « Alerte » de l'Excel du DG. */
export function alerte(s: Suivi): Alerte {
  if (!s.date_relance || s.statut === 'Gagné' || s.statut === 'Perdu') return null;
  const j = joursAvant(s.date_relance);
  return j < 0 ? 'retard' : j <= 7 ? 'semaine' : 'planifie';
}
export const ALERTES: Record<Exclude<Alerte, null>, { label: string; cls: string }> = {
  retard: { label: 'En retard', cls: 'adm-badge--alerte' },
  semaine: { label: 'Cette semaine', cls: 'adm-badge--attente' },
  planifie: { label: 'Planifié', cls: 'adm-badge--succes' },
};
export const delai = (date: string) => {
  const j = joursAvant(date);
  return j === 0 ? 'aujourd’hui' : j === 1 ? 'demain' : j === -1 ? 'hier' : j > 0 ? `dans ${j} j` : `il y a ${-j} j`;
};
export const BADGE_STATUT: Record<Statut, string> = {
  Prospect: 'adm-badge--neutre', 'Premier contact': 'adm-badge--info', 'Offre en cours': 'adm-badge--attente',
  Négociation: 'adm-badge--attente', Gagné: 'adm-badge--succes', Perdu: 'adm-badge--alerte',
};
export const nomLigne = (s: Suivi) => s.organisation?.nom || s.contact_nom || 'Sans nom';
export const chiffres = (t: string) => t.replace(/[^\d+]/g, '');
