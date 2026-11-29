# Contrat de données

Tous les montants sont en euros, hors taxes fictives. Aucun GTIN réel, identifiant Salesforce ou contact réel n’est présent.

| Table / objet | Grain et champs |
|---|---|
| `orders` (CSV / SQLite) | Une commande à une ligne produit : `id`, `date` ISO, `customer_id`, `region`, `channel`, `product_id`, `units` (colis), `revenue` net, `margin` contribution brute, `digital` 0/1, `ontime` 0/1. |
| `daily` | Date × zone × circuit ; sommes additives de CA, marge, commandes, digitales, à l’heure et colis. Les combinaisons sans commande peuvent être absentes. |
| `customers` | Instantané fixe 28 jours ; ID fictif, nom, zone, circuit, CA, commandes, digitales, adoption en %, score de priorité, motif et potentiel illustratif. |
| `products` | ID SKU fictif, nom de marque cité à titre descriptif, catégorie, conditionnement, prix fictif, taux de contribution, couleur illustrative, stock en colis, quatre champs de complétude. Les visuels de canettes CSS sont génériques, portant la mention DEMO ; aucun visuel produit officiel n’est reproduit. |
| `tickets` | ID `CASE-DEMO-*`, compte fictif, zone, catégorie, sujet, âge figé en heures, SLA fictif, équipe de routage, statut et priorité. |
| `forecasts` | Séries France et six zones ; 28 observations récentes, 28 prévisions à partir du lendemain de la date de coupure, bornes indicatives et coefficients. |
| `metrics` | WAPE modèle/référence, MAE, couverture, rayon et dates du test/calibration/entraînement. |
| `meta` | Version, graine, dates, comptes, commandes et drapeau `synthetic=true`. |

Le CA et les commandes des comptes sur 28 jours se réconcilient avec les agrégats de la vue d’ensemble. Ne pas moyenner les taux régionaux : sommer les numérateurs et dénominateurs puis diviser. L’adoption par compte est arrondie à l’entier pour l’affichage et la règle de priorité ; le taux global est calculé sur les comptes de commandes exacts.

## Extension logistique 2.0

Le [dictionnaire supply](supply-chain.md#dictionnaire-complémentaire) décrit facilities, products, warehouse_inventory, routes, demand, scenarios, capacity, optimization_results, planned_flows et les états événementiels du navigateur. Les données SQL et JSON sont générées ensemble ; le catalogue commercial conserve ses identifiants SKU.
