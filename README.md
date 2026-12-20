# CargoTrack 360 — CargoTrack V6 + CAISSEPRO 360

Prototype web combiné basé sur le fichier CargoTrack V6 existant, avec un premier module CAISSEPRO 360 pour enregistrer des recettes et dépenses.

## Aperçu local
Ouvrir `index.html` dans un navigateur moderne.

## Déploiement Vercel (site statique)
Importer ce dépôt GitHub dans Vercel. Framework Preset : `Other`. Laisser Build Command vide et Output Directory sur `.` (ou laisser les réglages statiques détectés). Le fichier d'entrée est `index.html`.

## Limites importantes
- Les données CAISSEPRO sont stockées uniquement dans le navigateur (localStorage) et ne sont pas synchronisées entre appareils.
- Le module n'inclut pas encore une base de données, authentification sécurisée, rôles entreprise, facturation, ni intégration réelle de paiement.
- Les paiements par abonnement doivent être ajoutés côté serveur avec un prestataire compatible et des webhooks vérifiés. Ne jamais mettre de clés secrètes dans le code public.
- Le suivi CargoTrack conserve les limites déjà indiquées dans l'application : les cartes/itinéraires ne constituent pas un suivi GPS réel continu.

Ce ZIP est un prototype combiné de départ, pas encore une version SaaS prête à encaisser des paiements réels.
