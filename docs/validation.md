# Validation de la version 2.0

Vérification le **29 novembre 2026**, macOS ARM / Apple M2, Node 25.6.1, Python 3.10, NumPy 2.2.6 et SciPy 1.15.3. Les modèles CI ciblent Node 24 et Python 3.12 mais ne sont pas activés : le jeton GitHub disponible ne possède pas la permission `workflow`. Les contrôles ci-dessous sont des exécutions locales réelles, pas des checks GitHub revendiqués.

| Contrôle | Résultat |
|---|---|
| TypeScript strict | `npm run check` réussi |
| ESLint | `npm run lint` réussi |
| Tests domaine, logistique et conditionnement | 27 tests Node réussis |
| Pipeline Python / SQL / géographie / optimisation | 10 tests réussis |
| Parcours Playwright sur build de production | 21 tests locaux réussis ; test public exécuté séparément après publication |
| Axe-core | Aucune violation sur règles WCAG 2 A/AA exécutées dans les six espaces historiques et les deux nouveaux espaces, contrastes inclus |
| Reproductibilité supply | JSON, géométrie et SQLite identiques octet pour octet après régénération |
| Réconciliation | Stocks conservés avec transit, non-négativité, capacités respectées, missions = trajets projetés, compression des temps morts sans perte d’événements, FKs SQLite valides |
| Audit npm | 0 vulnérabilité signalée sur dépendances verrouillées |
| Production | Build Vite réussi, modules 3D chargés à la demande |
| Confidentialité | Scan de motifs sensibles et revue des fichiers avant publication ; CV privé hors dépôt |

## Parcours fonctionnels

Les workflows v1 sont préservés : filtres commerciaux et exports, recherche/pagination comptes, plan local après rechargement, scénario de prix, corrections, demandes et journal, recherche clavier, réinitialisation et visite guidée. Les nouveaux tests couvrent sélection d'usine et de véhicule, caméras, pause/vitesse, scénarios demande/fermeture/retard, réaffectation et manque explicite, filtres de stock, formules de service et repli 2D.

Après la correction du cadencement, les sept contrôles Twin/Studio sont revalidés et la visite guidée est rejouée. Deux attentes initiales de 5 secondes ont expiré sous SwiftShader pendant la création du contexte/éclairage ; les traces montrent le canvas arrivant après ce délai. Les assertions de chargement 3D utilisent maintenant une limite explicite de 20 secondes, sans masquer les erreurs applicatives. La visite à huit étapes utilise une limite de 90 secondes pour ses créations successives de contextes, comme les autres parcours 3D ; sa limite historique de 30 secondes a également expiré sous rendu logiciel.

Le studio est testé pour sélection produit, éclaté, palette, remorque, dépassement limité à 33 palettes, correction Fanta persistante et événement d'audit. Mobile 390 px sans débordement de page. Captures réelles dans `docs/screenshots/v2-*`, inspectées pour cadrage, lisibilité, matériaux et contrôles. Les tests isolent le stockage local ; animations actives pour les nouveaux modules, réduction des mouvements pour les parcours historiques.

## Performance mesurée, pas garantie

Dans le navigateur natif visible sur l'Apple M2, module Supply Chain, mode équilibré, quatre relevés espacés de 2,6 secondes : **60, 60, 60 et 60 FPS**. Les appels de rendu observés étaient 313, 281, 317 et 253, avec environ 111 000–113 000 triangles. Fenêtre de l'aperçu d'environ 985 × 672 px ; la scène est partiellement visible. Ce relevé court valide un contexte précis, pas tous les appareils ni toutes les vues.

Chromium headless 141 utilise **ANGLE / Vulkan / SwiftShader**, rendu logiciel vérifié via `WEBGL_debug_renderer_info`. À 1500 × 1080, la passe complète donne **3, 7, 8 et 9 FPS** ; la revalidation ciblée finale sous charge donne **1, 2, 2 et 2 FPS**, échauffement inclus. Cette différence n'est pas masquée. Le mode équilibré diminue le DPR et les ombres ; un mode économique et une vue 2D restent disponibles. Aucun benchmark GPU physique n'est revendiqué pour le smartphone.

## Publication et contrôles distants

Le site conserve [l'URL GitHub Pages existante](https://a1i-lab.github.io/ccep-digital-intelligence/). Le test `deployed.spec.ts` vérifie HTTP/ressources, SHA-256 des deux contrats JSON, workflows commerciaux et chargement réel des chunks Three.js, sélection d'usine et vue éclatée. La branche statique `gh-pages` est publiée par le workflow Pages géré par GitHub ; les modèles de quality/deploy dans `docs/ci/` n'ont pas été activés par contournement d'autorisation.

## Limites des preuves

Axe ne constitue pas une certification WCAG ; pas de test utilisateur avec lecteur d'écran ni de couverture de tous les navigateurs. Les données et règles opérationnelles ne sont pas validées par CCEP. Le solveur utilise des scénarios discrets hors ligne et des flux continus ; les arrondis de missions peuvent dégrader un coût. Les corrections de catalogue ne relancent pas les plans préparés. La géographie est simplifiée, les corridors conceptuels et les coordonnées communales. Les bâtiments, habillages et plans de conditionnement sont conceptuels. Le scan n'est pas un audit de sécurité exhaustif. Voir [méthodologie et équations](supply-chain.md).
