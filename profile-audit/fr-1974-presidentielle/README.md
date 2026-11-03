# Présidentielle française 1974 — pipeline

Décision Conseil constitutionnel n° 74-24 PDR (18 avril 1974) : **12 candidats** parrainés.

## Personnalités

- **8 nouveaux profils** : Chaban-Delmas, Dumont, Héraud, Krivine, Muller, Renouvin, Royer, Sebag
- **4 déjà au catalogue** : Mitterrand, Giscard d'Estaing, Laguiller, Le Pen

## Partis

- **Snapshots 1974** : PS, FNRI, UDR, FN, LCR, écologie politique, MDSF, PFE, MFE
- **Réutilisés** : Lutte ouvrière (Laguiller)
- **Sans étiquette de partido** : Royer, Renouvin (`partyId` null)

```bash
python profile-audit/fr-1974-presidentielle/batch.py init-state
python profile-audit/fr-1974-presidentielle/batch.py prepare --batch-size 8
python profile-audit/fr-1974-presidentielle/batch.py prompts --batch-size 8
python profile-audit/fr-1974-presidentielle/batch.py merge --ids <id> ...

python profile-audit/fr-1974-presidentielle/parties-batch.py init-state
python profile-audit/fr-1974-presidentielle/parties-batch.py prepare --batch-size 10
python profile-audit/fr-1974-presidentielle/parties-batch.py prompts --batch-size 10
python profile-audit/fr-1974-presidentielle/parties-batch.py merge --ids <id> ...
```

Voir `manifest.json` et `parties-manifest.json`.
