# Prolongement Power BI

Le CSV `data/orders.csv` se charge dans Power Query avec typage explicite des dates, numériques et booléens 0/1. Séparateur virgule pour le fichier source, point décimal, dates ISO ; les exports de l’interface utilisent un point-virgule, un BOM UTF-8 et des cellules entre guillemets. Les comptes « DEMO » ne contiennent aucune coordonnée.

Modèle proposé : fait `Orders`, dimensions `Calendar`, `Customer`, `Product` et `Region`. Construire les dimensions par IDs uniques ; relation 1 vers N, filtre à sens unique. Une commande égale une ligne dans ce jeu, donc DISTINCTCOUNT et COUNTROWS coïncident ici. Dans une vraie table de lignes de commandes, utiliser DISTINCTCOUNT(OrderId) avec précaution pour les commandes multicanales.

```dax
CA net = SUM(Orders[revenue])
Commandes = DISTINCTCOUNT(Orders[id])
Commandes digitales = CALCULATE([Commandes], Orders[digital] = 1)
Adoption digitale = DIVIDE([Commandes digitales], [Commandes], 0)
Livraisons à l'heure = CALCULATE([Commandes], Orders[ontime] = 1)
Service à l'heure = DIVIDE([Livraisons à l'heure], [Commandes], 0)
Contribution brute = SUM(Orders[margin])
Taux de contribution = DIVIDE([Contribution brute], [CA net], 0)
```

Cette page fournit un contrat et des mesures de référence. Aucun fichier PBIX, rapport Power BI publié ni flux Power Automate actif n’est livré ou revendiqué. La réconciliation SQL est exécutable dans `data/analytics.sql` et les règles équivalentes sont testées dans TypeScript.
