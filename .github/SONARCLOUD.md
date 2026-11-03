# SonarCloud

Ce dépôt **n’utilise pas SonarCloud dans GitHub Actions** (voir `.github/workflows/ci.yml`).

Si un check SonarCloud apparaît encore sur les PR :

1. [sonarcloud.io](https://sonarcloud.io) → votre organisation → **Administration** → **GitHub** : retirer ce dépôt ou désactiver l’analyse automatique.
2. GitHub → **Settings** → **Branches** → règles de protection sur `main` : retirer **SonarCloud** des statuts requis.
