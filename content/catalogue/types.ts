/** Types du catalogue 2027. Les champs texte viennent du Word sans reformulation. */

export type Famille = 'T' | 'W' | 'C' | 'B';

export type Profil = 'dg' | 'dsi' | 'commercial' | 'drh' | 'exploitation';

export type Format = 'presentiel' | 'en-ligne' | 'in-house';

export interface Session {
  /** Date ISO de début (AAAA-MM-JJ) ; pour un mois sans jour précis, le 1er du mois. */
  debut: string;
  /** Date ISO de fin (incluse). */
  fin: string;
  /** Vrai quand le Word ne donne que le mois (ex. « juin 2027 »). */
  moisSeulement?: boolean;
  ville: string;
  pays: string;
}

export interface Tarif {
  /** Libellé affiché (ex. « DG », « par participant »). */
  libelle: string;
  /** Montant en euros. */
  montant: number;
}

/** Champs bruts extraits du Word (voir scripts/extract-catalogue.py). */
export interface FicheWord {
  code: string;
  titreWord: string;
  intitule: string;
  filAriane?: string;
  objectif: string | null;
  duree: string | null;
  format: string | null;
  public: string | null;
  prerequis: string | null;
  lieu: string | null;
  periode: string | null;
  cout: string | null;
  hebergement: string | null;
  problematique?: string;
  competences?: string;
  livrable?: string;
  prolonge?: string;
  portsConcernes?: string;
  differenceT2?: string;
  /** Précision libre du Word (W1, W2). */
  note?: string;
  contenu: string[];
}

export interface Formation extends FicheWord {
  famille: Famille;
  /** Référence complète, ex. CRF-27-T2 */
  reference: string;
  slug: string;
  /** Cible affichée sur la carte (libellé court). */
  cible: string;
  profils: Profil[];
  formatType: Format;
  /** Durée en jours (pour le filtre). */
  jours: number;
  sessions: Session[];
  tarifs: Tarif[];
  /** Vrai pour B1–B6 : sur devis, pas d'inscription directe. */
  surDevis: boolean;
  /** État d'inscription, réglé dans le panneau d'administration. */
  etat: EtatFormation;
  /** Annonce courte affichée sur la fiche (ex. « Plus que 3 places »), réglée dans le panneau. */
  annonce?: string | null;
  /** Cadre de la formation (ex. « Programme de formation AGPAOC 2027 · Pilier 3 »), réglé dans le panneau. */
  cadre?: string | null;
}

export type EtatFormation = 'ouverte' | 'complet' | 'reportee' | 'annulee';

/** Champs modifiables depuis le panneau d'administration (content/catalogue/surcharges.json). */
export interface Surcharge {
  lieu?: string | null; lieu_en?: string | null; periode?: string | null; periode_en?: string | null;
  cout?: string | null; cout_en?: string | null; sessions?: Session[] | null; tarifs?: Tarif[] | null;
  etat?: EtatFormation; annonce?: string | null; annonce_en?: string | null;
  famille?: Famille; intitule?: string; intitule_en?: string | null;
  /** Faux : la formation n'apparaît plus sur le site. */
  visible?: boolean;
  /** Vrai : formation ajoutée depuis le panneau (absente du Word) ; toute la fiche vient de la base. */
  ajoutee?: boolean; slug?: string | null;
  duree?: string | null; duree_en?: string | null; cadre?: string | null; cadre_en?: string | null;
  cible?: string | null; cible_en?: string | null; objectif?: string | null; objectif_en?: string | null;
  public_cible?: string | null; public_cible_en?: string | null; format?: string | null; format_en?: string | null;
  prerequis?: string | null; prerequis_en?: string | null; contenu?: string[] | null; contenu_en?: string[] | null;
}
