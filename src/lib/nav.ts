/** Navigation principale : 5 entrées (validées par le DG). Libellés dans src/i18n/ui.ts, chemins dans src/i18n/routes.ts. */
export interface NavItem { label: string; cle: string; children?: { label: string; cle: string; hash?: string }[] }

export const NAV: NavItem[] = [
  { label: 'accueil', cle: 'accueil' },
  {
    label: 'apropos', cle: 'apropos',
    children: [
      { label: 'presentation', cle: 'apropos' },
      // « Nos experts » est ajouté automatiquement quand le seuil de profils publiés est atteint (voir Header).
      { label: 'devenirFormateur', cle: 'devenirFormateur' },
    ],
  },
  {
    label: 'offres', cle: 'activites',
    children: [
      { label: 'vueEnsemble', cle: 'activites' },
      { label: 'formations', cle: 'formations' },
      { label: 'conseil', cle: 'conseil' },
      { label: 'etudes', cle: 'etudes' },
      { label: 'evenements', cle: 'evenements' },
    ],
  },
  { label: 'contact', cle: 'contact' },
  { label: 'inscription', cle: 'inscription' },
];
