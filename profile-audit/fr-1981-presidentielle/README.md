# Présidentielle française 1981 — pipeline

Décision Conseil constitutionnel n° 81-40 PDR (9 avril 1981) : **10 candidats** parrainés.

## Personnalités

- **7 nouveaux profils** : Giscard d'Estaing, Marchais, Crépeau, Bouchardeau, Lalonde, Garaud, Debré
- **3 déjà au catalogue** : Mitterrand, Chirac, Laguiller

## Partis

- **Historiques (1981)** : PS, RPR, UDF, PCF, MRG, PSU, MEI
- **Réutilisés** : Lutte ouvrière (Laguiller)
- **Sans étiquette de partido** : Garaud, Debré (`partyId` null)

```bash
python profile-audit/fr-1981-presidentielle/batch.py init-state
python profile-audit/fr-1981-presidentielle/batch.py prepare --batch-size 7
python profile-audit/fr-1981-presidentielle/batch.py prompts --batch-size 7
python profile-audit/fr-1981-presidentielle/batch.py merge --ids <id> ...

python profile-audit/fr-1981-presidentielle/parties-batch.py init-state
python profile-audit/fr-1981-presidentielle/parties-batch.py prepare --batch-size 10
python profile-audit/fr-1981-presidentielle/parties-batch.py prompts --batch-size 10
python profile-audit/fr-1981-presidentielle/parties-batch.py merge --ids <id> ...
```

Voir `manifest.json` et `parties-manifest.json`.
