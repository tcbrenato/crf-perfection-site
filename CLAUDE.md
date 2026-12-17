# CRF Perfection — règles du projet

Site public crfperfection.pro et portail interne /espace (React 18, Vite, SSR prérendu ; base et fonctions sur Supabase).
Répondre en français. Ne jamais redessiner le logo. Ne rien inventer (numéro, e-mail, texte, chiffre).

## Sécurité — à respecter à chaque modification

1. **Secrets** — Aucune clé, aucun mot de passe dans le code, les commits ou la conversation.
   Navigateur : seulement la clé *publishable* Supabase (`VITE_SUPABASE_*`).
   Clés serveur (service_role, Resend, GitHub…) : uniquement dans les secrets des fonctions Supabase (`Deno.env.get`).
   Les mots de passe des directions sont saisis dans l'interface, jamais stockés ailleurs.

2. **Base de données** — Toute nouvelle table : `enable row level security` + règles écrites avec les fonctions de droits
   (`is_admin()`, `is_secretariat()`, `is_commercial()`, `is_carnet()`, `is_rh()`, `est_direction()`).
   Jamais de règle `using (true)` sur des données internes. Fonctions `security definer` : `set search_path = public`,
   contrôle des droits au début, et `revoke execute … from public, anon` si elles ne servent pas au site public.

3. **Comptes** — Aucune inscription publique : les comptes sont créés par invitation (fonction `portail` / `admin`).
   Un compte ne voit que les espaces qu'on lui a ouverts. La Direction Générale ne modifie pas les comptes administrateurs.

4. **Chiffrement / en-têtes** — HTTPS partout (HSTS), CSP stricte dans `public/.htaccess` : ajouter une origine
   seulement si elle est indispensable, jamais `unsafe-eval` ni de script externe.

5. **Abus** — Chaque formulaire public garde : champ piège `site_web`, validation côté serveur, limite par adresse
   et par heure (dans la fonction SQL ou la fonction serveur). Ne jamais écrire directement dans une table depuis le site public.

6. **Sessions** — Jeton Supabase à durée courte, rafraîchi ; « Se déconnecter » efface la session locale.
   Ne jamais mettre de jeton dans une URL partagée ou dans les journaux.

7. **Fichiers** — Buckets privés par défaut (`courriers`, `rh`, `formateurs`, `pieces-jointes`) avec règles RLS ;
   taille maximale et types autorisés ; vérifier le vrai type du fichier côté serveur. CV, cachet du DG,
   dossiers RH : jamais publics.

8. **Mises à jour** — `npm audit --omit=dev` avant chaque mise en ligne (0 faille depuis le passage à react-router 7,
   décembre 2026 ; importer depuis `react-router`, plus `react-router-dom`). Conseiller de sécurité Supabase : à relire après chaque migration.

9. **Surveillance** — Les actions sensibles sont tracées (journaux `_journal_*`, auteur et date des décisions).
   Données personnelles (carnet, RH, candidatures) : accès restreint, rien d'exporté hors du besoin, pas de montants
   dans le commercial ni le tableau de bord.

## Mise en ligne
`npm run build`, puis `git push origin main` et `git push origin main:cartes-digitales` (déploiement Hostinger).
Ne jamais travailler dans le dépôt tcbrenato/portfolio.
