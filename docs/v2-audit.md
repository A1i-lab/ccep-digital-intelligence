# Audit et décisions de refonte

La version stable v1 est conservée sous le tag `stable/v1.0-before-digital-twin` ; développement isolé sur `feature/supply-chain-digital-twin`. AeroPredict MRO n'a pas été modifié.

La v1 avait un socle solide : agrégations cohérentes, test temporel de prévision, workflows locaux et tests fonctionnels. Elle ne comportait pas de véritable jumeau WebGL ; les produits du catalogue étaient des représentations CSS et la carte commerciale schématique ne décrivait pas l'industrie française. La répétition des cartes et le bandeau promotionnel prenaient trop de place pour une démonstration immersive.

La refonte ajoute une scène centrale sur socle ivoire, France continentale extrudée, bâtiments indépendants et détaillés, véhicules et courbes de transport. La navigation se compacte dans le Twin, les panneaux s'ouvrent à la sélection et les indicateurs restent limités aux décisions essentielles. Titres réduits, textes professionnels, palette neutre, accent rouge, contrastes et états de chargement vérifiés. Le bandeau d'accueil devient une entrée fonctionnelle vers le réseau.

Le Product Studio remplace le cylindre générique par un modèle de révolution avec pièces séparées, matériaux et éclairage de studio. Les références 50 cl sont présentées comme bouteilles PET. Les illustrations originales évitent la récupération d'habillages propriétaires. La visualisation est liée aux contrôles de qualité et au calcul de conditionnement.

Les captures `docs/screenshots/v2-*` ont été produites par le navigateur et inspectées : vue nationale, usine, région, mission, perturbation, produit, éclaté, palette, remorque, mobile et repli 2D. Le test de performance headless est conservé séparément de la mesure du navigateur natif, sans masquer les écarts. Les droits et les approximations sont détaillés dans les sources et la méthodologie.
