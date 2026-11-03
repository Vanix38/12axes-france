# Présidentielle française 2027 — pipeline `/new_personality`

30 candidats déclarés/désignés absents du catalogue (hors Mélenchon et Zemmour déjà présents).

## Fichiers

- `manifest.json` — ids, rôles, métadonnées image
- `descriptions.json` — textes PT (source) + EN + FR pour les prompts
- `batch.py` — orchestration

## Commandes (depuis la racine du repo)

```bash
# Initialiser STATE.json.personality.pending (30 ids)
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
