/** Navigation principale : ≤ 6 entrées (brief). Libellés dans src/i18n/ui.ts, chemins dans src/i18n/routes.ts. */
export const NAV = [
  { label: 'apropos', cle: 'apropos' },
  {
    label: 'activites', cle: 'activites',
    children: [
      { label: 'rubriques', cle: 'activites' },
      { label: 'diagnostic', cle: 'diagnostic' },
      { label: 'surmesure', cle: 'surmesure' },
      { label: 'recherche', cle: 'recherche' },
    ],
  },
  { label: 'catalogue', cle: 'catalogue' },
  { label: 'copaf', cle: 'copaf' },
  { label: 'contact', cle: 'contact' },
] as const;
