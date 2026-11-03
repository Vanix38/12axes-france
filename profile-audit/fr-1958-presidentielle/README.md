# Présidentielle française 1958 — pipeline

**Scrutin indirect** (collège électoral d’environ 80 000 grands électeurs : parlementaires, conseillers généraux, délégués municipaux, etc.) — **pas** le suffrage universel direct instauré en 1962 pour les présidentielles suivantes (1965+).

Décision de la commission constitutionnelle provisoire n° **58-1 PDR** (13 décembre 1958) : **3 candidats** retenus après parrainages du collège.

| Candidat | Score (voix CE / ~%) | Parti (snapshot) |
|----------|----------------------|------------------|
| Charles de Gaulle | 62 394 (~78,5 %) | UNR |
| Georges Marrane | 10 355 (~13,0 %) | PCF |
| Albert Châtelet | 6 721 (~8,5 %) | UFD |

Proclamation définitive : 21 décembre 1958 (élu au 1er tour, majorité absolue).

## Personnalités

- **2 nouveaux profils** : Marrane, Châtelet
- **1 déjà au catalogue** : de Gaulle (campagne 1958 liée via `partyId` snapshot)

## Partis

- **Snapshots 1958** : UNR (nouvelle République), PCF, Union des forces démocratiques (UFD)
- de Gaulle réutilise le profil existant ; le snapshot `union-pour-la-nouvelle-republique-1958` distingue la filière gaulliste fondatrice de l’UNR/Ve République 1965.

Logo `union-des-forces-democratiques-1958` : copie calibrée du SFIO 1969 faute de symbole UFD unique sur Commons (coalition de gauche non communiste, 1958).

```bash
python profile-audit/fr-1958-presidentielle/batch.py init-state
python profile-audit/fr-1958-presidentielle/batch.py prepare --batch-size 4
python profile-audit/fr-1958-presidentielle/build_audits.py
python profile-audit/fr-1958-presidentielle/batch.py merge --ids georges-marrane albert-chatelet

python profile-audit/fr-1958-presidentielle/parties-batch.py init-state
python profile-audit/fr-1958-presidentielle/parties-batch.py prepare --batch-size 10
python profile-audit/fr-1958-presidentielle/build_audits.py
python profile-audit/fr-1958-presidentielle/parties-batch.py merge --ids union-pour-la-nouvelle-republique-1958 parti-comuniste-frances-1958 union-des-forces-democratiques-1958
```

Voir `manifest.json` et `parties-manifest.json`.
