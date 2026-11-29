# CCEP Digital Intelligence 2.0

**Commercial Intelligence & Digital Operations Platform**

Un démonstrateur indépendant qui transforme des signaux commerciaux B2B en décisions et actions : adoption digitale, prévisions, qualité catalogue et traitement des demandes. Créé par **Ali Abdelhamid** pour une présentation le **30 novembre 2026**.

**[Ouvrir la démonstration](https://A1i-lab.github.io/ccep-digital-intelligence/)** · **[Scénario de présentation en 3 minutes](docs/presentation.md)**

![Réseau industriel français en 3D](docs/screenshots/v2-national.png)

> Projet de portfolio indépendant, sans affiliation à Coca-Cola Europacific Partners. Toutes les commandes, données clients, stocks et demandes sont synthétiques. Aucun accès à MyCCEP, Salesforce, SAP ou à des données internes CCEP. Les marques sont citées à titre descriptif.

## Un parcours de décision complet

| Espace | Comportement livré |
|---|---|
| Vue d’ensemble | Filtres zone/circuit/période, comparaisons temporelles, KPI réconciliés, série de CA, carte commerciale schématique, export CSV. |
| Supply Chain Twin | France extrudée, quatre usines, siège, Infineo PET, véhicules événementiels, stocks, demande, service et 51 plans de scénarios préparés avec HiGHS. |
| Adoption digitale | Recherche, pagination, score explicable, fiche compte, plan d’accompagnement conservé localement et export. Aucun message envoyé. |
| Prévisions & revenus | Prévision à 28 jours, comparaison à une référence, intervalle indicatif, simulation de prix/remise/élasticité et export. |
| Qualité des produits | Product Studio 3D, vue éclatée, conditionnement jusqu’à la remorque, neuf contrôles de référentiel et quatre champs de complétude, correction locale tracée. |
| Opérations digitales | File de demandes, filtres, délais illustratifs, statuts, routage par règles et journal des actions du navigateur. |
| Méthode & sources | Sources publiques, provenance, limites, architecture, parcours professionnel et réinitialisation de la démo. |

Interface française responsive, polices servies localement, navigation clavier, fenêtres modales natives, recherche `Ctrl/⌘ K`, visite guidée. Les modifications sont locales à chaque navigateur.

## Jumeau logistique et studio produit

Les bâtiments et habillages sont des créations procédurales originales. Les implantations et formats sont documentés publiquement ; les capacités, stocks, missions et colis sont simulés. Les scénarios de demande, panne, coûts, retards et collecte PET changent les plans et la scène. Le programme linéaire continu est résolu **hors ligne** ; le navigateur sélectionne des hypothèses préparées, sans API ni abonnement.

Le moteur à pas fixe débite au départ, crédite à l'arrivée et conserve les boissons y compris en transit. Les retours PET sont séparés. La palettisation contrôle encombrement et masse simplifiés ; l'anomalie Fanta relie la 3D au référentiel et au journal local. Les plans de transport déjà préparés ne sont pas recalculés après une correction locale.

![Product Studio, habillage conceptuel original](docs/screenshots/v2-product.png)

[Modèle, équations et dictionnaire supply](docs/supply-chain.md) · [Sources et licences](docs/sources-licenses.md) · [Audit visuel v2](docs/v2-audit.md) · [Validation et performance](docs/validation.md)

## Recherche avant conception

Les sources officielles CCEP relient la stratégie B2B à MyCCEP, au RMGM, à l’analytique, à Salesforce et à la supply chain. Une annonce du pôle Omni Contact apporte un besoin précis : qualité produit, demandes clients et tests fonctionnels. La [note de recherche](docs/research.md) sépare faits établis, disponibilité des sources et décisions de conception.

Les chiffres publics groupe (environ 280 000 clients inscrits MyCCEP et 2,38 Md€ de revenus en 2025) fournissent uniquement le contexte. Le jeu fictif ne cherche pas à reproduire les volumes ou performances de CCEP France.

## Socle analytique reproductible

- **17 113 commandes fictives**, 240 comptes, 12 références, six zones commerciales et trois circuits.
- Générateur Python / NumPy, graine fixe `30112026`, transactions CSV et SQLite, agrégats JSON.
- Régression Ridge avec tendance, saison annuelle et jour de semaine, comparée à une répétition de la dernière semaine connue.
- Test temporel : **1–28 novembre 2026**, données d’entraînement arrêtées au 31 octobre. Calibration antérieure au test.

| Métrique France, test synthétique | Modèle | Référence hebdomadaire |
|---|---:|---:|
| WAPE | **12,48 %** | 14,68 % |
| MAE | **1 175,25 €** | — |
| Couverture de l’intervalle indicatif | **96,4 %** | cible 90 % |

Ces résultats portent sur un seul test synthétique. Ils ne démontrent ni robustesse sur de vraies ventes, ni impact commercial. La [fiche modèle](docs/model-card.md) détaille la chronologie, les équations, les biais et les règles de décision.

## Lancer et vérifier

Node **24+** et npm. Les données préparées sont incluses ; Python n’est pas nécessaire pour consulter la démo.

```bash
npm ci
npm run dev
```

Production et tests :

```bash
npm test
npm run lint
npm run check
npm run build
npx playwright install chromium
npm run test:e2e
npm audit
python3 scripts/scan_public.py
```

Pour régénérer les données et réentraîner les modèles :

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python scripts/build_data.py
python scripts/build_supply.py
python -m unittest discover -s tests -p "test_*.py"
```

Le test E2E démarre un serveur de prévisualisation du **build de production**. Il vérifie les actions, les exports, la persistance, les états vides, le mobile et l’absence d’erreurs applicatives. Axe-core inspecte les huit espaces (contrastes inclus) ; cela ne constitue pas une certification d’accessibilité. Les modèles de workflows GitHub Actions sont fournis dans `docs/ci/` mais ne sont pas activés : l’authentification disponible ne permet pas de créer des workflows. Voir [validation](docs/validation.md).

## Architecture et documentation

```text
Python / NumPy → transactions CSV + SQLite → agrégations + modèle → JSON
                                                                  ↓
                                              React / TypeScript / Recharts / Three.js
                                                                  ↓
                                  décision, simulation, workflows locaux, CSV
```

| Répertoire | Contenu |
|---|---|
| `src/` | Interface, types, agrégations et règles métier testées |
| `scripts/` | Générateur, entraînement et contrôle de publication |
| `data/` | Transactions fictives, SQLite, métriques et requêtes SQL |
| `public/data/` | Contrat JSON de consultation |
| `tests/` | Tests de domaine et parcours navigateur |
| `docs/` | Recherche, architecture, modèle, dictionnaire, Power BI, présentation et captures |
| `docs/ci/` | Modèles de contrôles CI et déploiement GitHub Pages |

[Architecture](docs/architecture.md) · [Dictionnaire de données](docs/data-dictionary.md) · [SQL](data/analytics.sql) · [Prolongement Power BI / DAX](docs/power-bi.md) · [Fiche modèle](docs/model-card.md) · [Recherche CCEP](docs/research.md)

## Portée et limites opérationnelles

Application statique autonome, pipeline hors ligne, aucun backend d’écriture ni authentification. Les actions sont conservées dans `localStorage`, sans partage interutilisateur. Le journal est modifiable et ne vaut pas audit réglementaire. Le catalogue est commun aux zones. Comptes et demandes utilisent un instantané fixe clairement daté. Le RGM dépend d’hypothèses choisies ; il ne recommande pas de prix.

Salesforce, SAP, Power Automate, Power BI et Databricks sont des prolongements documentés, pas des intégrations actives. Aucun PBIX ni OCR de production n’est revendiqué. Les évolutions pour un SI réel sont décrites dans l’architecture.

Code original et données générées sous MIT. Les marques et documents liés conservent leurs droits respectifs.
