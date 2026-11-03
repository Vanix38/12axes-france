# Présidentielle française 2012 — pipeline

## Personnalités

- **4 nouveaux profils** : Hollande, Sarkozy, Eva Joly, Bayrou
- **6 déjà au catalogue** : Le Pen, Mélenchon, Dupont-Aignan, Poutou, Arthaud, Cheminade

```bash
python3 profile-audit/fr-2012-presidentielle/batch.py init-state
python3 profile-audit/fr-2012-presidentielle/batch.py prepare --batch-size 6
python3 profile-audit/fr-2012-presidentielle/batch.py prompts --batch-size 6
python3 profile-audit/fr-2012-presidentielle/batch.py merge --ids <id> ...
```

## Partis

- **Historiques (2012)** : PS, UMP, Front national, Front de gauche, MoDem, EELV — suffixe `(2012)` en FR.
- **Réutilisés** : LO, DLF, NPA, Solidarité et Progrès

```bash
python3 profile-audit/fr-2012-presidentielle/parties-batch.py init-state
python3 profile-audit/fr-2012-presidentielle/parties-batch.py prepare --batch-size 8
python3 profile-audit/fr-2012-presidentielle/parties-batch.py prompts --batch-size 8
python3 profile-audit/fr-2012-presidentielle/parties-batch.py merge --ids <id> ...
```
