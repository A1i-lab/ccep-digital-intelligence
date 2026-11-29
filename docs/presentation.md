# Démonstration du 30 novembre 2026

## Ouverture · 20 secondes

« J’ai construit CCEP Digital Intelligence pour montrer comment je relie une problématique commerciale à une solution data utilisable. Je suis parti de vos enjeux publics autour de MyCCEP : adoption digitale, qualité produit, demandes clients et coordination opérationnelle. Tout le jeu de données est fictif ; le projet est indépendant. »

## Parcours · 3 minutes

1. **Vue d’ensemble, 30 s.** Choisir Ouest puis Distribution ; montrer que CA, commandes et taux sont recalculés. Expliquer qu’un taux global est un rapport de sommes, pas une moyenne de pourcentages. Revenir à France.
2. **Adoption digitale, 35 s.** Ouvrir un compte en haut de la liste, lire le motif et la règle du score, l’ajouter au plan. « Je transforme un signal en une action préparée. Aucun message n’est envoyé. »
3. **Prévisions & revenus, 40 s.** Montrer le WAPE du modèle et de la référence, les bornes d’incertitude, puis faire varier le prix de 2 à 8 %. « Le scénario n’est pas une recommandation ; l’élasticité est une hypothèse choisie. »
4. **Qualité des produits, 30 s.** Filtrer les fiches incomplètes, ouvrir une référence, compléter un champ et enregistrer. Montrer le nouveau score. « La correction se conserve dans ce navigateur ; il n’y a pas de connexion Salesforce. »
5. **Opérations digitales, 30 s.** Ouvrir une demande en retard, expliquer l’équipe de routage, la résoudre puis ouvrir le journal. « Le workflow est volontairement déterministe et explicable. »
6. **Méthode & sources, 15 s.** Montrer les sources officielles, le pipeline Python/SQL/React et les limites. Lancer la visite guidée si une personne souhaite explorer seule.

## Lien avec mon parcours

« Chez Air France Industries KLM Engineering & Maintenance, j’ai travaillé sur la fiabilisation des données, Power BI et l’automatisation. Ici, j’applique cette même démarche à un contexte commercial B2B : comprendre le besoin, structurer la donnée, rendre les indicateurs fiables, puis aider l’utilisateur à agir. Ma formation en économétrie m’aide à distinguer une prévision, une hypothèse et un effet réellement démontré. »

## Questions probables

- **S’agit-il de données CCEP ?** Non, toutes les ventes, comptes, stocks et demandes sont générés. Seul le contexte métier repose sur des sources publiques.
- **Pourquoi pas uniquement Power BI ?** Le besoin combine analyse, simulation et actions sur un workflow. Les exports et mesures DAX documentés permettent de prolonger le pilotage dans Power BI ; l’application React porte les interactions opérationnelles.
- **Quelle IA est utilisée ?** Une régression Ridge temporelle pour prévoir les ventes fictives. Le routage et la priorisation des comptes sont des règles explicites, pas un LLM. Aucune performance sur des données CCEP n’est revendiquée.
- **Comment l’intégrer au SI ?** Par des API sécurisées : comptes/cases/catalogue Salesforce, commandes et stocks SAP, pipeline analytique et orchestration Power Automate. Ce sont les prochaines interfaces à construire, pas des connexions existantes.
- **Est-ce prêt pour un usage interne réel ?** Prêt comme démonstrateur de portfolio. Un usage opérationnel requiert données réelles autorisées, validation métier, authentification, rôles, backend et journal serveur.
- **Comment le modèle est-il testé ?** Une fenêtre chronologique indépendante du 1 au 28 novembre, comparée à une référence hebdomadaire ; paramètres et intervalle fixés avant le test. Un seul split synthétique demeure une preuve limitée.

## Préparation pratique

Ouvrir l’application avant la visite. La page Méthode permet de remettre à zéro les modifications locales. Le mode visite guidée fonctionne sans compte. Garder la documentation et les captures du dépôt disponibles en secours. Ne présenter ni l’objectif de croissance, ni les scores, ni les délais fictifs comme des chiffres internes de CCEP.
