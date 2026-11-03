# Présidentielle française 1965 — pipeline

Décision Conseil constitutionnel n° 65-3 PDR (18 novembre 1965) : **6 candidats** parrainés (première élection au suffrage universel direct).

## Personnalités

- **4 nouveaux profils** : Barbu, Lecanuet, Marcilhacy, Tixier-Vignancour
- **2 déjà au catalogue** : de Gaulle, Mitterrand

## Partis

- **Snapshots 1965** : UNR, FGDS, MRP, comités Tixier-Vignancour, PR radical-socialiste
- **Sans étiquette de partido** : Barbu (`partyId` null)

Logo `comites-tixier-vignancour-1965` : copie calibrée du FN 1974 faute de symbole de parti enregistré sur Commons (campagne « T.V. » 1965).

```bash
python profile-audit/fr-1965-presidentielle/batch.py init-state
python profile-audit/fr-1965-presidentielle/batch.py prepare --batch-size 4
python profile-audit/fr-1965-presidentielle/build_audits.py
python profile-audit/fr-1965-presidentielle/batch.py merge --ids jean-lecanuet jean-louis-tixier-vignancour pierre-marcilhacy marcel-barbu

python profile-audit/fr-1965-presidentielle/parties-batch.py init-state
python profile-audit/fr-1965-presidentielle/parties-batch.py prepare --batch-size 10
python profile-audit/fr-1965-presidentielle/build_audits.py
python profile-audit/fr-1965-presidentielle/parties-batch.py merge --ids union-pour-la-cinquieme-republique-1965 federation-de-la-gauche-democrate-et-socialiste-1965 mouvement-republicain-populaire-1965 comites-tixier-vignancour-1965 parti-republicain-radical-socialiste-1965
```

Voir `manifest.json` et `parties-manifest.json`.
