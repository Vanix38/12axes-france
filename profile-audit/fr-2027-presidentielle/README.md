# Présidentielle française 2027 — pipeline `/new_personality`

26 candidats déclarés/désignés avec portrait Wikimedia Commons (hors Mélenchon et Zemmour déjà présents). Quatre candidats sans image Commons ont été exclus du catalogue.

## Fichiers

- `manifest.json` — ids, rôles, métadonnées image
- `descriptions.json` — textes PT (source) + EN + FR pour les prompts
- `batch.py` — orchestration

## Commandes (depuis la racine du repo)

```bash
# Initialiser STATE.json.personality.pending (26 ids)
python3 profile-audit/fr-2027-presidentielle/batch.py init-state

# Lot de 6 : métadonnées + portraits + entrée FR
python3 profile-audit/fr-2027-presidentielle/batch.py prepare --batch-size 6

# Générer les prompts d'audit 240 questions
python3 profile-audit/fr-2027-presidentielle/batch.py prompts --batch-size 6

# Après subagent-out/<id>.json + validate.py OK :
python3 profile-audit/fr-2027-presidentielle/batch.py merge --ids id1 id2 ...
```

Les audits se lancent en **6 subagents parallèles** (modèle de qualité), un prompt par id dans `profile-audit/prompts/personality/`.

## Progression

Suivre `profile-audit/STATE.json` → `personality.pending` / `done`.

## Partis des candidats 2027

- `parties-manifest.json` — 14 partis/mouvements à créer (+ RN, Renaissance, LR déjà au catalogue)
- `party-descriptions.json` — textes PT/EN/FR + paragraphe de calibration audit
- `parties-batch.py` — même cycle : `init-state`, `prepare`, `prompts`, `merge`

```bash
python3 profile-audit/fr-2027-presidentielle/parties-batch.py init-state
python3 profile-audit/fr-2027-presidentielle/parties-batch.py prepare --batch-size 14
python3 profile-audit/fr-2027-presidentielle/parties-batch.py prompts --batch-size 14
python3 profile-audit/validate.py party <id>
python3 profile-audit/fr-2027-presidentielle/parties-batch.py merge --ids <id> ...
```
