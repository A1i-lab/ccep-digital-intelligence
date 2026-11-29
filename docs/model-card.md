# Fiche modèle et règles de décision

## Données

Générateur indépendant, graine NumPy `30112026`, 240 comptes fictifs, 12 références, 6 zones et 3 circuits. Période du 30 novembre 2025 au 28 novembre 2026. 17 113 commandes générées. Probabilité de commande selon le jour de semaine, taille du compte et saisonnalité annuelle. Prix et marge par référence fictifs. Le canal digital dépend d’une propension client aléatoire et d’une progression temporelle. Ce mécanisme crée une structure prévisible qui facilite artificiellement l’apprentissage ; il ne démontre aucune généralisation réelle.

## Régression

Une série quotidienne de CA net est construite pour la France et chacune des six zones. Variables : constante, tendance linéaire, sinus et cosinus annuels et six indicatrices de jour de semaine. Les variables sont connues à l’origine de la prévision. Une régression Ridge de pénalité 0,1 est ajustée par résolution du système normal ; l’interception n’est pas pénalisée. Les prévisions négatives sont ramenées à zéro. Poids exportés dans le JSON.

Aucune utilisation des ventes futures, aucun ajustement d’hyperparamètre sur le test. La pénalité est un choix fixé pour le démonstrateur. Il n’y a pas de recherche de modèle automatique. Une seule année de données et une seule fenêtre de test ne suffisent pas à établir la robustesse du modèle.

## Chronologie de validation

1. Modèle de calibration entraîné jusqu’au 3 octobre 2026 inclus.
2. Calibration du 4 au 31 octobre : quantile empirique supérieur à 90 % des erreurs absolues sur 28 jours. Cette fenêtre ne touche pas au test.
3. Modèle de test réentraîné sur l’historique jusqu’au 31 octobre, puis prévision du 1 au 28 novembre sans observations intermédiaires du test.
4. Comparaison avec la répétition de la dernière semaine connue : les ventes du 25 au 31 octobre, répétées quatre fois.
5. Modèle de démonstration final ajusté jusqu’au 28 novembre, pour les dates du 29 novembre au 26 décembre. Rayon d’intervalle conservé depuis la calibration, sans ajustement sur les erreurs du test.

L’intervalle est `max(0, prévision − rayon), prévision + rayon`. Le changement de fenêtre d’entraînement entre calibration et test ainsi que la dépendance temporelle excluent une garantie de couverture conformelle. C’est un intervalle empirique indicatif, sans garantie statistique future ni validation métier.

## Résultat France sur le test

| Indicateur | Valeur calculée |
|---|---:|
| WAPE Ridge | 12,48 % |
| WAPE référence hebdomadaire | 14,68 % |
| MAE | 1 175,25 € |
| Couverture empirique de l’intervalle | 96,4 % |
| Cible indicative | 90 % |
| Rayon de l’intervalle | 2 460,01 € |

WAPE = somme des erreurs absolues / somme des ventes observées. Les séries régionales peuvent donner des résultats différents et le modèle ne bat pas nécessairement la référence dans chaque zone. Les détails sont dans `data/model_metrics.json`. Les métriques évaluent la prédiction des ventes fictives, pas l’impact d’une action commerciale.

## Règles métier explicites

- Adoption : commandes digitales / toutes commandes sur 28 jours ; 0 si aucune commande. Découverte < 30 %, transition de 30 à < 70 %, autonomie ≥ 70 %.
- Priorité compte : arrondi de `0,6 × (100 − adoption) + min(40, CA_28j / 70)`. Pas de classificateur d’adoption ; pas de probabilité de conversion. L’interface explique la règle avant l’ajout au plan.
- Potentiel indicatif dans les données : `CA × part non digitale × 12 %`. Ce champ n’entre pas dans les KPI commerciaux et ne constitue pas une estimation causale.
- Qualité : moyenne de quatre booléens (titre, visuel, description, unité). Chaque champ vaut 25 points. Ne contrôle ni véracité, ni conformité réglementaire, ni GTIN.
- Demandes : routage fixe selon catégorie ; ancienneté figée au 28 novembre ; retard si âge > SLA et statut non résolu. SLA fictifs. Aucun modèle de langage, OCR ou classification IA n’est revendiqué pour le routage.

## Scénario de prix

Prix relatif `p = 1 + variation_prix/100 − remise/100` ; volume relatif `q = p^élasticité` ; CA scénario = CA de référence × p × q. Coût total = CA de référence × (1 − taux de marge de référence) × q. Contribution brute = CA scénario − coût total. La remise et la variation sont exprimées en points du même prix de référence, sans composition multiplicative.

L’élasticité est choisie par l’utilisateur, pas estimée. Coût unitaire constant, aucune contrainte de capacité/stock, aucun effet de mix, cannibalisation, réaction concurrentielle, fiscalité ou coût de campagne. Les variations peuvent réduire la contribution malgré un volume accru. Ce module illustre une analyse de sensibilité ; il ne recommande pas de prix.
