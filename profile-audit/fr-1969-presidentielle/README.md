# Présidentielle française 1969 — pipeline

Décision Conseil constitutionnel n° 69-13 PDR (15 mai 1969) : **7 candidats** parrainés.

## Personnalités

- **6 nouveaux profils** : Defferre, Ducatel, Duclos, Poher, Pompidou, Rocard
- **1 déjà au catalogue** : Krivine

## Partis

- **Snapshots 1969** : UDR, Centre démocrate, SFIO, PCF, Ligue communiste, PSU
- **Sans étiquette de partido** : Ducatel (`partyId` null)

```bash
python profile-audit/fr-1969-presidentielle/batch.py init-state
python profile-audit/fr-1969-presidentielle/batch.py prepare --batch-size 6
python profile-audit/fr-1969-presidentielle/build_audits.py
python profile-audit/fr-1969-presidentielle/batch.py merge --ids <id> ...

python profile-audit/fr-1969-presidentielle/parties-batch.py init-state
python profile-audit/fr-1969-presidentielle/parties-batch.py prepare --batch-size 10
python profile-audit/fr-1969-presidentielle/build_audits.py
python profile-audit/fr-1969-presidentielle/parties-batch.py merge --ids <id> ...
```

Voir `manifest.json` et `parties-manifest.json`.
