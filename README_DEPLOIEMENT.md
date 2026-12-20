# CargoTrack V6 — déploiement backend Supabase (révision 04)

Ce dossier contient les scripts et l'interface de raccordement. **Il ne constitue pas un serveur déjà hébergé** : aucun projet Supabase, domaine, secret, certificat ou compte n'est fourni. La synchronisation réelle ne fonctionne qu'après déploiement et configuration avec un projet contrôlé par le propriétaire.

## 1. Créer le projet

1. Créer un projet Supabase dans une région adaptée à la clientèle cible.
2. Dans SQL Editor, exécuter dans cet ordre :
   - `schema_postgresql_supabase.sql` ;
   - `migrations/002_security_and_business_rpcs.sql` ;
   - `migrations/003_public_api_and_atomic_events.sql` ;
   - `migrations/004_lock_down_direct_writes.sql`.
3. Dans Authentication > URL Configuration, ajouter l'URL HTTPS exacte de CargoTrack comme Site URL et URL autorisée.
4. Configurer la confirmation e-mail, le fournisseur SMTP et les règles de mot de passe avant d'ouvrir les inscriptions.
5. Récupérer l'URL du projet et la clé publique `anon`/`publishable`. Ces deux valeurs peuvent être saisies dans la section « Connexion sécurisée CargoTrack » de l'application.

## 2. Déployer le suivi public protégé

La fonction `public-track` est publique sans JWT, mais contrôle l'origine, valide le format du numéro et applique une limite de 30 recherches par adresse source et par fenêtre de 60 secondes. La clé `service_role` est utilisée uniquement dans l'environnement serveur de l'Edge Function.

Avec Supabase CLI dans un environnement de développement :

```bash
supabase login
supabase link --project-ref VOTRE_PROJECT_REF
supabase secrets set APP_ORIGIN=https://votre-domaine.example RATE_LIMIT_SALT=UNE_CHAINE_ALEATOIRE_D_AU_MOINS_32_CARACTERES
supabase functions deploy public-track --no-verify-jwt
```

`SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` sont fournis par l'environnement Edge Functions Supabase. Si le déploiement demande explicitement de les définir, les enregistrer comme secrets du projet, jamais dans le HTML. `APP_ORIGIN` doit correspondre exactement à l'origine HTTPS de l'application. Générer `RATE_LIMIT_SALT` avec un générateur cryptographique et le garder secret.

## 3. Utiliser l'application

1. Héberger le contenu du dossier à la racine du site HTTPS, en conservant les chemins `backend/`, `icons/`, `manifest.webmanifest` et `sw.js`.
2. Ouvrir CargoTrack dans Chrome.
3. Dans « Connexion sécurisée CargoTrack », saisir l'URL Supabase et la clé publique.
4. Créer un compte entreprise ou se connecter. Si la confirmation e-mail est activée, valider le message reçu avant la première connexion.
5. Créer un espace entreprise, le sélectionner puis enregistrer les expéditions.
6. Pour la recherche publique, le déploiement de l'Edge Function `public-track` est obligatoire.

## 4. Sécurité et limites

- Ne jamais mettre la clé `service_role` dans `index.html`, dans un APK, dans `cargotrack-cloud.js` ou dans un dépôt public.
- Le suivi public retourne uniquement numéro, origine, destination, mode, statut, date estimée et étapes publiques. Il ne retourne ni nom, ni e-mail, ni description privée.
- Les écritures d'étapes et changement de statut passent par une RPC transactionnelle.
- Les rôles `owner`, `admin`, `operator` et `viewer` sont contrôlés par RLS et les RPC. La migration 004 retire tous les accès directs aux tables pour les comptes navigateur, sauf la lecture authentifiée limitée par RLS : les modifications passent par les fonctions métier. La création de colis vérifie aussi les longueurs des champs et la date de la première étape. Les invitations et changements de rôle par un administrateur ne sont pas encore fournis : ne pas ajouter manuellement de membres dans une interface publique.
- Les sauvegardes automatiques, restauration, monitoring, alertes, politique de conservation et support ne sont pas activés par ce ZIP. Les configurer dans le projet réel.
- Le navigateur conserve l'URL et la clé publique; aucune clé secrète n'est demandée à l'utilisateur.
- Le mode local et le mode cloud sont séparés. Les données locales ne sont pas automatiquement migrées vers le cloud.

## 5. Tests d'acceptation obligatoires avant bêta

1. Inscription, confirmation e-mail, connexion et déconnexion.
2. Création d'une organisation par un compte connecté.
3. Un utilisateur non connecté ne peut pas créer ni lister les colis d'entreprise.
4. Un membre de l'organisation A ne peut ni lire ni modifier les colis de B.
5. Un `viewer` ne peut ni créer un colis ni publier une étape.
6. Un `operator` peut créer un colis et publier une étape dans son organisation.
7. Numéro de suivi unique généré côté serveur.
8. Une étape attachée à un colis d'une autre organisation est rejetée.
9. Une recherche publique retourne uniquement les champs autorisés.
10. Après 30 recherches par source sur 60 secondes, l'Edge Function renvoie HTTP 429.
11. Une panne réseau ne doit jamais afficher une écriture comme confirmée par le serveur.
12. Vérifier les mêmes données sur deux téléphones et deux réseaux différents.

**État de cette révision :** les fichiers d'intégration et les contrôles sont présents dans le projet; ils n'ont pas été déployés sur un compte Supabase réel. Aucun test multi-appareil en production n'a été réalisé.
