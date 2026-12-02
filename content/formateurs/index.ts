/**
 * Vivier de formateurs : profils « publiés » synchronisés depuis l'administration au moment du build
 * (scripts/sync-formateurs.mjs). Aucune coordonnée, aucun tarif : uniquement les champs publics.
 */
import donnees from './publies.json';

export interface ProfilPublic {
  slug: string; nom: string; titre: string; domaines: string[]; langues: string[]; pays: string; bio: string; photo: string | null;
}
export const SEUIL: number = (donnees as { seuil: number }).seuil;
export const PROFILS = (donnees as { profils: ProfilPublic[] }).profils;
/** La page /formateurs et l'entrée « Nos experts » n'existent qu'à partir du seuil de profils publiés. */
export const EXPERTS_VISIBLES = PROFILS.length >= SEUIL;
export const profilParSlug = (slug: string) => PROFILS.find((p) => p.slug === slug);
