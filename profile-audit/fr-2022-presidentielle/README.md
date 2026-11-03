# Présidentielle française 2022 — pipeline

## Personnalités

- **5 nouveaux profils** : Hidalgo, Jadot, Lassalle, Pécresse, Poutou
- **8 déjà au catalogue** (voir `existingCandidates` dans `manifest.json`) : Arthaud, Asselineau, Dupont-Aignan, Le Pen, Mélenchon, Macron, Roussel, Zemmour

```bash
python3 profile-audit/fr-2022-presidentielle/batch.py init-state
python3 profile-audit/fr-2022-presidentielle/batch.py prepare --batch-size 6
python3 profile-audit/fr-2022-presidentielle/batch.py prompts --batch-size 6
python3 profile-audit/fr-2022-presidentielle/batch.py merge --ids <id> ...
```

## Partis

- **Profils historiques (2022)** quand la ligne a changé depuis : `Rassemblement national (2022)`, LREM, EELV, LR, LFI, Reconquête, PS — suffixe `(2022)` dans le nom FR.
- **Nouveaux** : NPA, Résistons !
- **Réutilisés tels quels** : LO, UPR, Debout la France, PCF

```bash
python3 profile-audit/fr-2022-presidentielle/parties-batch.py init-state
python3 profile-audit/fr-2022-presidentielle/parties-batch.py prepare --batch-size 12
python3 profile-audit/fr-2022-presidentielle/parties-batch.py prompts --batch-size 12
python3 profile-audit/fr-2022-presidentielle/parties-batch.py merge --ids <id> ...
```
