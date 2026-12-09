/** Gestion du personnel (RH) : tables rh_* de Supabase (accès RH, Direction Générale, administrateurs). */
import { db, rpc, stockage } from '@/admin/session';
import { aujourdhui, joursAvant } from '@/commercial/modele';

export { aujourdhui, joursAvant };

export const CONTRATS = ['CDI', 'CDD', 'Stage', 'Prestataire', 'Consultant', 'Bénévole', 'Autre'] as const;
export const STATUTS_EMPLOYE = ['Actif', 'Suspendu', 'Sorti'] as const;
export const TYPES_CONGE = ['Congé annuel', 'Permission', 'Maladie', 'Maternité', 'Paternité', 'Formation', 'Sans solde', 'Autre'] as const;
export const STATUTS_CONGE = ['En attente', 'Approuvé', 'Refusé', 'Annulé'] as const;
export const CATEGORIES_DOC = ['Contrat', 'Avenant', 'Pièce d’identité', 'Diplôme', 'CV', 'Attestation', 'Bulletin de paie', 'Certificat médical', 'Autre'] as const;
// Valeur enregistrée en base (apostrophe droite)
export const categorieBase = (c: string) => c.replace('’', "'");
export const TYPES_EVENEMENT = ['Embauche', 'Promotion', 'Changement de poste', 'Renouvellement', 'Évaluation', 'Formation', 'Avertissement', 'Sanction', 'Départ', 'Note'] as const;
export const DIRECTIONS_RH = ['Direction Générale', 'Secrétariat', 'Service commercial', 'Comptabilité', 'Ressources Humaines', 'Direction du Numérique', 'Personnel', 'Prestataire externe'];

export interface Employe {
  id: number; user_id: string | null; matricule: string | null; nom: string; prenoms: string | null; sexe: 'F' | 'M' | null;
  date_naissance: string | null; lieu_naissance: string | null; nationalite: string | null; situation_familiale: string | null; enfants: number | null;
  telephone: string | null; email: string | null; adresse: string | null; piece_identite: string | null; num_securite_sociale: string | null; ifu: string | null;
  poste: string | null; direction: string | null; superieur: string | null; type_contrat: string | null; date_entree: string | null; fin_essai: string | null;
  fin_contrat: string | null; statut: 'Actif' | 'Suspendu' | 'Sorti'; date_sortie: string | null; motif_sortie: string | null;
  jours_conges_an: number; report_conges: number; urgence_nom: string | null; urgence_telephone: string | null; urgence_lien: string | null;
  notes: string | null; cree_par: string | null; created_at: string; updated_at: string;
}
export interface Conge {
  id: number; employe_id: number; type: string; debut: string; fin: string; jours: number; motif: string | null;
  statut: 'En attente' | 'Approuvé' | 'Refusé' | 'Annulé'; demande_par: string | null; decide_par: string | null; decide_le: string | null; commentaire: string | null; created_at: string;
}
export interface DocumentRH { id: number; employe_id: number; categorie: string; titre: string; chemin: string; type: string | null; taille: number | null; ajoute_par: string | null; created_at: string }
export interface Evenement { id: number; employe_id: number; date: string; type: string; titre: string; details: string | null; auteur: string | null; created_at: string }
export interface Solde { droit: number; pris: number; en_attente: number }

export const fichiersRH = stockage('rh');

export const charger = async () => {
  const [employes, conges] = await Promise.all([
    db.get<Employe[]>('rh_employes?select=*&order=nom.asc,prenoms.asc'),
    db.get<Conge[]>('rh_conges?select=*&order=debut.desc'),
  ]);
  return { employes, conges };
};
export const documents = (id: number) => db.get<DocumentRH[]>(`rh_documents?employe_id=eq.${id}&select=*&order=created_at.desc`);
export const evenements = (id: number) => db.get<Evenement[]>(`rh_evenements?employe_id=eq.${id}&select=*&order=date.desc,id.desc`);
export const solde = (id: number) => rpc<Solde>('rh_solde', { e: id });

export const nomComplet = (e: Pick<Employe, 'nom' | 'prenoms'>) => [e.prenoms, e.nom].filter(Boolean).join(' ');
export const initiales = (e: Pick<Employe, 'nom' | 'prenoms'>) => ((e.prenoms?.[0] ?? '') + (e.nom?.[0] ?? '')).toUpperCase();

/** Jours ouvrés (lundi à vendredi) entre deux dates incluses : proposition modifiable, les jours fériés ne sont pas déduits. */
export function joursOuvres(debut: string, fin: string) {
  if (!debut || !fin || fin < debut) return 0;
  let n = 0;
  for (let d = new Date(debut + 'T12:00:00'); d <= new Date(fin + 'T12:00:00'); d.setDate(d.getDate() + 1)) if (d.getDay() !== 0 && d.getDay() !== 6) n++;
  return n;
}
/** Vrai si la période couvre la date donnée. */
export const couvre = (c: Pick<Conge, 'debut' | 'fin'>, jour: string) => c.debut <= jour && c.fin >= jour;
export const chevauche = (c: Pick<Conge, 'debut' | 'fin'>, de: string, a: string) => c.debut <= a && c.fin >= de;

export const BADGE_CONGE: Record<string, string> = { 'En attente': 'adm-badge--attente', Approuvé: 'adm-badge--succes', Refusé: 'adm-badge--alerte', Annulé: 'adm-badge--neutre' };
export const BADGE_EMPLOYE: Record<string, string> = { Actif: 'adm-badge--succes', Suspendu: 'adm-badge--attente', Sorti: 'adm-badge--neutre' };

/** Ancienneté lisible (« 2 ans 3 mois »). */
export function anciennete(debut: string | null, fin?: string | null) {
  if (!debut) return '';
  const a = new Date(debut); const b = fin ? new Date(fin) : new Date();
  let m = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() - (b.getDate() < a.getDate() ? 1 : 0);
  if (m < 0) return 'à venir';
  const ans = Math.floor(m / 12); m %= 12;
  return [ans && `${ans} an${ans > 1 ? 's' : ''}`, m && `${m} mois`].filter(Boolean).join(' ') || 'moins d’un mois';
}
export const age = (naissance: string | null) => {
  if (!naissance) return null;
  const n = new Date(naissance); const t = new Date();
  return t.getFullYear() - n.getFullYear() - (t.getMonth() < n.getMonth() || (t.getMonth() === n.getMonth() && t.getDate() < n.getDate()) ? 1 : 0);
};

export type AlerteRH = { cle: string; employe: Employe; texte: string; date: string; ton: 'alerte' | 'attente' | 'info' };
/** Échéances à surveiller : fins de contrat (60 j), fins de période d'essai (30 j), anniversaires (7 j). */
export function alertes(employes: Employe[]): AlerteRH[] {
  const l: AlerteRH[] = [];
  const t = aujourdhui();
  for (const e of employes.filter((x) => x.statut !== 'Sorti')) {
    if (e.fin_contrat) { const j = joursAvant(e.fin_contrat); if (j <= 60) l.push({ cle: `c${e.id}`, employe: e, date: e.fin_contrat, ton: j < 0 ? 'alerte' : j <= 15 ? 'alerte' : 'attente', texte: j < 0 ? `Contrat terminé depuis ${-j} j` : j === 0 ? 'Fin de contrat aujourd’hui' : `Fin de contrat dans ${j} j` }); }
    if (e.fin_essai) { const j = joursAvant(e.fin_essai); if (j >= 0 && j <= 30) l.push({ cle: `e${e.id}`, employe: e, date: e.fin_essai, ton: 'attente', texte: j === 0 ? 'Fin de période d’essai aujourd’hui' : `Fin de période d’essai dans ${j} j` }); }
    if (e.date_naissance) {
      const n = new Date(e.date_naissance + 'T12:00:00'); const an = new Date(t + 'T12:00:00').getFullYear();
      let p = `${an}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
      if (p < t) p = `${an + 1}${p.slice(4)}`;
      const j = joursAvant(p); if (j <= 7) l.push({ cle: `n${e.id}`, employe: e, date: p, ton: 'info', texte: j === 0 ? 'Anniversaire aujourd’hui' : `Anniversaire dans ${j} j` });
    }
  }
  return l.sort((a, b) => a.date.localeCompare(b.date));
}
