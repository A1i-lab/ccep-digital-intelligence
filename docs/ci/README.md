# Modèles de workflows

Les fichiers `quality.yml` et `deploy.yml` décrivent les contrôles et un déploiement via GitHub Actions. Ils sont fournis comme modèles, sans activation : l’authentification disponible lors de la livraison ne dispose pas de la permission `workflow` nécessaire pour les créer dans `.github/workflows/`.

Les tests ont été exécutés localement sur le build de production. Aucune exécution GitHub Actions de ces modèles n’est revendiquée. La démo publique est publiée depuis la branche statique `gh-pages`, gérée séparément du code source. Les prochaines publications doivent synchroniser le build avec cette branche, ou activer ultérieurement les workflows avec une authentification appropriée.
