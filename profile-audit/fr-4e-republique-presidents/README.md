# Présidents de la IVe République (1947–1958) — pipeline

**Scrutin indirect** : le président de la République était élu par le **Congrès** (Parlement réuni à Versailles), collège d’environ 80 000 grands électeurs — pas le suffrage universel direct (instauré en 1962).

Constitution du 27 octobre 1946 ; régime parlementaire. **Deux seuls présidents** élus dans ce cadre (vérification historique : pas d’autres titulaires constitutionnels de la magistrature suprême entre 1947 et le référendum de 1958).

| Président | Mandat | Parti (snapshot catalogue) |
|-----------|--------|----------------------------|
| Vincent Auriol | 16 janvier 1947 – 16 janvier 1954 | SFIO (Section française de l’Internationale ouvrière) |
| René Coty | 16 janvier 1954 – 8 janvier 1959 | CNIP (Centre national des indépendants et paysans) |

Coty reste président jusqu’en janvier 1959 (Ve République naissante) ; le mandat IVe République couvre 1947–1958 institutionnellement.

## Personnalités

- **2 nouveaux profils** : `vincent-auriol`, `rene-coty`

## Partis

- **2 snapshots historiques** : SFIO (1947), CNIP (1954)
- Logos : SFIO via Commons (`SFIO.svg`, copie calibrée du snapshot 1969) ; CNIP via logo historique Commons si disponible, sinon copie calibrée depuis `federation-nationale-republicans-independants-1974` (filiale évolutive).

```bash
python profile-audit/fr-4e-republique-presidents/batch.py init-state
python profile-audit/fr-4e-republique-presidents/batch.py prepare --batch-size 4
python profile-audit/fr-4e-republique-presidents/build_audits.py
python profile-audit/fr-4e-republique-presidents/batch.py merge --ids vincent-auriol rene-coty

python profile-audit/fr-4e-republique-presidents/parties-batch.py init-state
python profile-audit/fr-4e-republique-presidents/parties-batch.py prepare --batch-size 4
python profile-audit/fr-4e-republique-presidents/build_audits.py
python profile-audit/fr-4e-republique-presidents/parties-batch.py merge --ids section-francaise-internationale-ouvriere-4e-republique centre-national-independants-paysans-4e-republique
```

Voir `manifest.json` et `parties-manifest.json`.
