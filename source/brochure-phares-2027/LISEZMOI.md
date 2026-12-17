# Brochure A4 « Formations phares 2027 »

- `CRF_Perfection_Formations_phares_2027_A4_valide-DG.pdf` : version v6, validée par le DG le 16/12/2026
  (T2 Cyberattaque recentrée sur les simulations et cas pratiques ; T3, T4, T6 avec les nouveaux contenus).
- `brochure.mjs` : script de génération (Playwright, HTML vers PDF).
- `axe1.json`, `formations_site.json` : données utilisées par le script.

Archive de référence : ce dossier n'est pas publié sur crfperfection.pro.

## Version anglaise (projet, 17/12/2026, à faire valider)
- `CRF_Perfection_Flagship_courses_2027_A4_EN_projet.pdf` : même mise en page que la v6 française.
- `brochure-en.mjs` : script de génération ; textes des formations tirés de `site_en.json`,
  extrait du catalogue anglais du site par `extrait-en.ts` (aucune traduction ajoutée à la main pour les fiches).
- Liens vers crfperfection.pro/en/registration et /en/courses/… (tous testés, 200).

## Allègement (17/12/2026)
Les deux PDF passent de 4,4 Mo à 1,4 Mo : photos réencodées en JPEG (qualité 82) avant le rendu,
dossier `images-optimisees/`. Texte et liens identiques (contrôlés par comparaison du texte extrait).

## Version e-mail (17/12/2026)
`version-email/` : mêmes brochures FR et EN à 0,87 Mo pour les pièces jointes (photos à 1000 px, JPEG qualité 68).
Texte et 17 liens identiques. Non publiée sur le site (le site garde la version à 1,4 Mo, plus nette à l'impression).
