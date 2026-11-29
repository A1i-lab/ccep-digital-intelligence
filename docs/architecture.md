# Architecture

```mermaid
flowchart LR
 A[Python / NumPy · graine fixe] --> B[Commandes synthétiques]
 B --> C[SQLite + CSV]
 B --> D[Régression Ridge + test temporel]
 C --> E[JSON de consultation]
 D --> E
 E --> F[React / TypeScript]
 F --> G[Filtres + indicateurs + exports]
 F --> H[Simulateur RGM]
 F --> I[Workflows dans localStorage]
```

## Choix techniques

Application statique React 19, TypeScript strict, Vite, graphiques SVG Recharts et icônes Lucide. DM Sans et Manrope sont servies localement. Pas de script de mesure d’audience, de CDN de police, de serveur d’IA ou de clé API. Le chargement utilise un fichier JSON préparé hors ligne ; aucune formation de modèle au chargement.

`src/domain.ts` contient les règles pures partagées par l’interface et les tests : fenêtres temporelles inclusives, agrégations, scénarios de prix, scores de qualité et encodage CSV. Le CSV neutralise les préfixes de formules pour limiter l’injection lors d’une ouverture dans un tableur. Les chaînes sont rendues par React sans HTML arbitraire.

`public/data/platform.json` est le contrat de lecture versionné : métadonnées, agrégats quotidiens par zone/circuit, instantané des comptes sur 28 jours, catalogue, demandes, prévisions et métriques. `data/orders.csv` et `data/demo.sqlite` permettent de recalculer les indicateurs à la source. Une commande correspond à une ligne produit dans ce modèle volontairement simplifié.

## Persistance et limites

Les plans, corrections et statuts sont conservés dans quatre clés `ccep-v1-*` du navigateur. Le journal est limité à 100 événements. Il n’est ni immuable, ni partagé, ni un journal d’audit réglementaire. L’état n’est pas synchronisé entre appareils et peut être perdu lorsque le stockage du navigateur est effacé. Le stockage indisponible n’empêche pas la session courante, mais sa persistance n’est pas garantie. La page Méthode permet une réinitialisation explicite.

Le filtre de zone concerne le pilotage, les comptes, les prévisions et les demandes. Le catalogue est commun à toutes les zones ; la zone n’y change aucune fiche. Circuit et période concernent uniquement le pilotage. Les comptes utilisent un instantané fixe du 1 au 28 novembre 2026. Les prévisions portent sur les 28 jours suivants. La carte de la vue commerciale est une schématisation de six zones commerciales, pas une carte des régions administratives ou des sites industriels CCEP. Sa taille de bulle dépend du CA des 28 derniers jours tous circuits.

## Passage à une intégration réelle

Éléments à ajouter pour un déploiement opérationnel : authentification OIDC, API de service, base transactionnelle, rôles et autorisations, validation serveur, migrations, secrets gérés côté serveur, webhooks idempotents, journal central et suivi de qualité. Salesforce pourrait porter comptes/cases/catalogue ; SAP fournir commandes et disponibilité ; un pipeline analytique alimenter les agrégats ; Power Automate orchestrer des validations. Ces liens sont des propositions d’architecture, pas des connecteurs implémentés.

La version de portfolio n’accepte aucune donnée de production et n’expose aucune route d’écriture distante. Les enregistrements, ventes et contacts sont fictifs. Le nom de l’auteur et son parcours professionnel sont publics et inclus à sa demande ; coordonnées privées, CV, fichiers locaux et jetons sont exclus.

## Extension 2.0

`build_supply.py` utilise NumPy, SciPy/HiGHS, Shapely et pyproj. Il prépare les plans relationnels SQLite et le contrat `public/data/supply.json`, avec géographie séparée dans `public/data/geo/continental.json`. `src/supply/engine.ts` gère l'état temporel ; `SupplyChain.tsx` partage cet état avec les indicateurs, tables et rendus 2D/3D. `TwinScene.tsx` ne calcule pas de KPI indépendants. Le rendu et le studio sont chargés à la demande.

`src/three/primitives.ts` gère le studio, les bâtiments, véhicules et ressources GPU. `src/product/packaging.ts` porte les calculs physiques testés ; `models.ts` construit les géométries et textures originales. Les corrections du studio réutilisent la persistance du catalogue et le journal existants. Les clés v1 restent compatibles pour conserver les actions locales.

[Simulation, optimisation et limites](supply-chain.md) · [Sources et licences](sources-licenses.md).
