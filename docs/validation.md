# Validation de la version 1.0

Vérification locale le **29 novembre 2026**, macOS ARM, Node 25.6.1, Python 3.10 / NumPy 2.2.6. Modèles CI prévus pour Ubuntu, Node 24 et Python 3.12 ; non activés, car la permission GitHub `workflow` est absente de l’authentification disponible.

| Contrôle | Résultat |
|---|---|
| TypeScript strict + absence d’imports inutilisés | Build de production réussi |
| Tests de domaine TypeScript exécutés par Node | 14 tests réussis |
| Tests pipeline Python / SQL | 5 tests réussis |
| Parcours Playwright sur build de production | 14 tests réussis |
| Axe-core, six modules et fenêtre de recherche | Aucune violation détectée sur les règles WCAG 2 A/AA exécutées, contrastes inclus |
| Reproductibilité du générateur | CSV, JSON de consultation et métriques identiques octet pour octet après régénération |
| Réconciliation | Comptes, agrégats quotidiens et requêtes SQL concordants |
| Audit npm | Aucune vulnérabilité signalée lors de l’audit de la version verrouillée |
| Contrôle avant publication | Aucun motif de jeton, coordonnée privée ou chemin local personnel détecté ; inspection manuelle des fichiers ajoutés |

## Parcours vérifiés

Filtrer zone/circuit/période et exporter ; rechercher et paginer les comptes ; ouvrir une fiche et l’ajouter au plan ; retrouver le plan après rechargement ; tester et réinitialiser un scénario de prix ; exporter les prévisions ; corriger une fiche et recalculer la complétude ; résoudre une demande et consulter le journal ; recherche globale et fermeture clavier ; réinitialisation locale ; visite guidée ; navigation mobile et absence de débordement horizontal.

Captures de l’interface desktop 1440 px et mobile 390 px disponibles dans `docs/screenshots/`. Les captures sont faites sur le build de production, animations réduites, état local isolé par test.

## Vérification du déploiement public

GitHub Pages a confirmé l’état `built` et l’URL publique retourne HTTP 200. Un test navigateur supplémentaire vérifie le chargement sous le chemin du projet, l’intégrité SHA-256 du JSON publié, les filtres et les parcours comptes/catalogue/demandes/prévisions/sources, sans erreur applicative ou ressource en échec.

## Limites de la vérification

Les contrôles Axe ne couvrent pas toute l’accessibilité et ne constituent pas une certification WCAG. Aucun test utilisateur avec lecteur d’écran ni validation sur tous les navigateurs n’est revendiqué. Le navigateur testé est Chromium. L’aperçu natif dans l’interface de l’application Codex n’a pas pu être ouvert, en raison de son composant local indisponible ; les tests navigateur utilisent un Chromium de test isolé.

Le modèle n’est évalué que sur un jeu synthétique et une fenêtre temporelle. Les règles de décision et SLA ne sont pas validés par CCEP. Le scan de secrets est conservateur et ne remplace pas une revue de sécurité exhaustive. Le logiciel n’a pas été audité pour un usage avec données réelles.
