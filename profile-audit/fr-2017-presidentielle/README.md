# Présidentielle française 2017 — pipeline

## Personnalités

- **3 nouveaux profils** : Fillon, Hamon, Cheminade
- **8 déjà au catalogue** (`existingCandidates`) : Macron, Le Pen, Mélenchon, Dupont-Aignan, Poutou, Arthaud, Asselineau, Lassalle (sans étiquette en 2017)

```bash
python3 profile-audit/fr-2017-presidentielle/batch.py init-state
python3 profile-audit/fr-2017-presidentielle/batch.py prepare --batch-size 6
python3 profile-audit/fr-2017-presidentielle/batch.py prompts --batch-size 6
python3 profile-audit/fr-2017-presidentielle/batch.py merge --ids <id> ...
```

## Partis

- **Historiques (2017)** : Front national, En marche !, LR, LFI, PS — suffixe `(2017)` en FR.
- **Nouveau** : Solidarité et Progrès
- **Réutilisés** : LO, UPR, DLF, NPA

```bash
python3 profile-audit/fr-2017-presidentielle/parties-batch.py init-state
python3 profile-audit/fr-2017-presidentielle/parties-batch.py prepare --batch-size 8
python3 profile-audit/fr-2017-presidentielle/parties-batch.py prompts --batch-size 8
python3 profile-audit/fr-2017-presidentielle/parties-batch.py merge --ids <id> ...
```
