# Supply Chain Digital Twin 2.0

## Provenance et périmètre

Le réseau représente quatre sites de production publiquement identifiés par CCEP France : Socx, Grigny, Castanet-Tolosan et Les Pennes-Mirabeau. Issy-les-Moulineaux est un siège, Infineo une boucle PET/rPET ; ils n'ont ni capacité de boissons ni stock commercial dans le modèle. Six zones de distribution sont fictives. Les bâtiments, camions et miniatures sont des créations procédurales conceptuelles, sans plans industriels CCEP.

Les positions proviennent des centres communaux de l'API publique `geo.api.gouv.fr`, conservés avec codes INSEE et URLs dans `data/supply/commune-centers.json`. Ce ne sont pas les coordonnées exactes des installations. Issy et Grigny ont un décalage de miniature relié à leur ancrage pour éviter leur superposition. Clamart n'est pas une cinquième usine active dans le modèle : la source officielle annonce son transfert vers Grigny, sans prouver une date de clôture administrative.

La géométrie IGN / INSEE 2018 simplifiée par Grégoire David est projetée en Lambert 93 (EPSG:2154), 35 km par unité. Douze régions continentales, hors Corse et petites îles. Le socle et les régions sont réellement extrudés. Les trajets sont des corridors terrestres conceptuels calculés via un graphe de villes et points de passage. Le contrôle Shapely utilise un tampon côtier de 1,8 km ; aucune donnée routière ni restriction réelle de circulation n'est disponible. La distance projetée est majorée par 1,13. Ces lignes ne sont pas des itinéraires CCEP.

## Une chaîne de calcul identifiable

`build_data.py` conserve l'historique et les prévisions commerciales de la v1. `build_supply.py` transforme le CA régional prévu en demande de quatre références 33 cl :

`palettes = CA prévu × part historique du produit / prix fictif du colis / 48 × 28`

Le facteur 28 est une transposition de démonstration choisie pour exercer les capacités. Il ne représente aucun volume national réel. Les intervalles commerciaux sont propagés avec cette même conversion. Les horizons 7 et 14 jours découpent la prévision ; les jours 29–30 prolongent le profil hebdomadaire, sans prétendre être des sorties du modèle à 28 jours. Les dix sites avec stocks ont quatre références chacun.

Graine fixe `30112026`, état initial daté du 29 novembre 2026. Capacités nominales fictives : Socx 30, Grigny 34, Castanet 22 et Pennes 26 palettes/jour. Stocks réservés exclus de la disponibilité. Tous les plans respectent :

`stock final = initial + réception + production − expédition − consommation`

Le stock final reste supérieur ou égal au réservé. La demande non servie reste visible comme backlog ; aucun stock négatif ne masque une rupture. Les plans sont des équilibres de période ; le moteur événementiel peut connaître un retard transitoire d'approvisionnement, affiché séparément des résultats de fin de période.

## Optimisation reproductible

51 problèmes résolus par `scipy.optimize.linprog(method='highs')` : 17 scénarios × trois horizons. Variables continues de palettes par usine, zone et produit ; variables d'insuffisance de livraison. Objectif continu : minimiser la somme `palettes × (distance × 2 × coût_km / 20 + 0,15 × délai)` plus une pénalité de manque de 100 000 par palette. Le terme de temps est un poids de préférence hypothétique. Contraintes de stock mobilisable, capacité globale, disponibilité par produit (plafond de production de 40 % de la capacité par référence), demande et délai maximal conceptuel de 18 h. Une usine indisponible ne peut pas expédier, y compris son stock initial immobilisé.

La référence utilise l'usine géographiquement la plus proche et ne réaffecte pas les manques. Le plan optimisé réaffecte lorsque les contraintes le permettent. Il n'impose pas une rupture lorsqu'une fermeture peut être compensée. Le scénario de retard de 12 h ferme certaines possibilités et expose de la demande non servie.

Le calcul exact porte sur des **palettes continues**, pas un problème entier de tournées. Après résolution, les trajets sont arrondis en missions de 20 palettes maximum, **sans mélange de références dans un camion**. Les camions animés suivent cette même décomposition. L'arrondi peut augmenter les coûts ou émissions face à la référence ; le produit ne promet pas un gain sur toutes les métriques. Une hausse uniforme du coût/km peut conserver la même affectation. Aucune résolution SciPy n'est effectuée dans le navigateur : les scénarios discrets préparés sont sélectionnés instantanément.

Coût = kilomètres aller-retour × hypothèse €/km. Retour à vide systématique, donc 50 % de kilomètres à vide. Vitesse moyenne 62 km/h, consommation 0,30 l/km, facteur diesel historique 3,16 kgCO₂e/l (guide ministériel, tableau 17). Coût initial 1,40 €/km. Ces paramètres ne sont ni des tarifs ni des émissions mesurées CCEP. Les émissions excluent fabrication des véhicules, entrepôts et produits. Le transport PET est présenté séparément, sans crédit de CO₂ évité inventé.

Le PET collecté provient d'un pool hypothétique indépendant, indexé sur 10 % de l'activité simulée puis multiplié par le taux de collecte (8 %, 20 % ou 35 %). Il n'est jamais obtenu en transformant des canettes aluminium en PET. Chaque zone a sa propre mission vers Infineo.

## Moteur événementiel et rendu

`SupplyEngine` est indépendant de React et WebGL. Pas fixe de 0,025 heure simulée, accumulation des deltas, départ conditionné au stock disponible, débit au départ, crédit à l'arrivée, consommation et backlog. Les trajets passent par les phases prévu, aller, déchargement, retour à vide et terminé. Chaque véhicule revient physiquement sur sa courbe avant de disparaître. Les départs sont répartis sur la période par créneaux pondérés selon le temps d’occupation du véhicule, une règle pédagogique sans prétention de planification optimale. L'accélération et le freinage utilisent une fonction monotone ; orientation et roues suivent la distance parcourue. La boucle pédagogique réinitialise l'état après l'horizon et 60 h de retour.

Conservation globale testée : `initial + produit − consommé = stock présent + en transit`. Les flux PET sont indépendants de ce bilan boissons. Les projections de période, le bilan à l'horloge courante et les missions effectivement arrivées ont des libellés distincts.

OTIF projeté = part des couples zone × produit servis intégralement dans la fenêtre. OTIF à l'horloge = missions arrivées avant l'échéance / missions arrivées. Ce ne sont pas des commandes commerciales réelles. Fill rate = demande servie / demande ; remplissage = palettes expédiées / capacité des missions ; rotation = consommation / stock moyen initial-final. Les infobulles indiquent les formules et périmètres, notamment pour les coûts nationaux lorsque les stocks sont filtrés par territoire.

Three.js anime les objets sans rendu React à chaque image. La caméra orthographique dispose d'orbite, zoom, vues nationale/régionale/industrielle, suivi et cinématique interrompue par l'utilisateur. Les matériaux et géométries statiques sont mutualisés ou fusionnés, les colis répétés sont instanciés. Rendu différé, trois niveaux de qualité, DPR adaptatif, ombres limitées, culling, arrêt hors écran/onglet masqué, libération des ressources GPU. Aucun GLB ni texture propriétaire à compresser ; KTX2 et Draco ne sont pas requis pour ces géométries procédurales. L'alternative 2D utilise le même moteur métier et reste exploitable sans WebGL.

## Product Studio et conditionnement

Les canettes sont des géométries de révolution : épaulement, col, sertissage, couvercle, languette ajourée, fond concave et bordure. UV recalées sur la hauteur physique, aluminium avec microtexture, peinture, gouttes discrètes, éclairage PBR et vues de détail. Vue éclatée animée et annotée, pédagogique et conceptuelle. Les bouteilles PET 50 cl ont une géométrie distincte.

Les habillages COLA / ORANGE / CITRUS sont originaux et ne reproduisent pas les artworks officiels. Les noms commerciaux servent à identifier le catalogue simulé. La fiche publique du 15 janvier 2025 confirme le matériau/volume des références, pas les dimensions, masses ni plans de chargement utilisés.

Hypothèses : carton de 24 canettes ou 12 bouteilles, 48 cartons/palette, palette 1,20 × 0,80 m ; remorque 13,60 × 2,45 × 2,70 m, 24 t, 33 palettes au sol. Le calcul contrôle poids, hauteur, encombrement et non-chevauchement simplifié. Une demande de 36 palettes est limitée à 33 avec explication. La visualisation n'est pas un logiciel certifié de chargement.

Neuf contrôles de référentiel complètent les quatre champs de complétude historiques. L'anomalie injectée Fanta (24 unités commerciales / 12 logistiques) peut être corrigée localement, augmente le score et inscrit un événement dans le journal. L'état de catalogue modifié est séparé des plans supply préparés : aucune correction locale ne relance l'optimisation hors ligne. Une intégration réelle devrait régénérer et versionner les plans après validation du référentiel.

## Dictionnaire complémentaire

| Table / contrat | Clé et grain | Unités / rôle |
|---|---|---|
| facilities | id site | type, provenance publique, commune, miniature et capacité nominale |
| products | id référence | volume ml, unités/carton, cartons/palette |
| warehouse_inventory | site × produit | palettes initiales, réservées, seuils |
| production_capacity | scénario × horizon × usine | palettes disponibles sur la période |
| transport_routes | origine × destination | points projetés, km conceptuels, rôle distribution/PET |
| regional_demand | jour × zone × produit | prévision et bornes en palettes |
| scenarios | id scénario | multiplicateurs demande/capacité, délai h, coût €/km, collecte |
| optimization_results | scénario × horizon × plan | 102 plans, métriques et statut solveur |
| planned_flows | plan × origine × destination × produit | palettes continues à expédier |
| SupplyEngine.balances | site × produit | journal dynamique de bilan et backlog, mémoire navigateur |
| SupplyEngine.missions | identifiant mission | phases, charge, horaires, courbe et progression, mémoire navigateur |

Les tables SQL ont clés étrangères et contraintes ; les événements/vehicules sont générés dans le moteur, sans fausse télémétrie persistante. `data/supply/supply.sqlite` et les JSON proviennent d'une seule exécution. Voir aussi le [dictionnaire commercial](data-dictionary.md).
