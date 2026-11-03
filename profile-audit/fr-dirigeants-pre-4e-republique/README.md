# Dirigeants français avant la IVe République (Auriol) — pipeline

**Ordre chronologique inverse** depuis Vincent Auriol (élu président le 16 janvier 1947) : les **10 chefs d’État / dirigeants** immédiatement précédents, en incluant le GPRF, Vichy et les derniers présidents de la IIIe République.

Sources de référence : Constitution de 1946, lois constitutionnelles de 1945, magistrature suprême sous la IIIe République (présidence non exécutive), régime de Vichy (1940–1944).

| # | Dirigeant | Fonction / période | `partyId` (snapshot catalogue) |
|---|-----------|-------------------|----------------------------------|
| 1 | Léon Blum | Président du GPRF (déc. 1946 – janv. 1947) | `section-francaise-internationale-ouvriere-4e-republique` |
| 2 | Georges Bidault | Président du GPRF (juin – déc. 1946) | `mouvement-republicain-populaire-gprf-1946` |
| 3 | Félix Gouin | Président du GPRF (janv. – juin 1946) | `section-francaise-internationale-ouvriere-4e-republique` |
| 4 | Charles de Gaulle | Président du GPRF (1944–1946) | *(sans étiquette — union nationale)* |
| 5 | Philippe Pétain | Chef de l’État français / Vichy (1940–1944) | `revolution-nationale-etat-francais-1940` |
| 6 | Albert Lebrun | Président de la IIIe République (1932–1940) | `partido-radical-franca` |
| 7 | Paul Doumer | Président (1931–1932) | `partido-radical-franca` |
| 8 | Gaston Doumergue | Président (1924–1931) | `partido-radical-franca` |
| 9 | Alexandre Millerand | Président (1920–1924) | `partido-radical-franca` |
| 10 | Paul Deschanel | Président (1920) | `partido-radical-franca` |

**Réutilisés** (déjà au catalogue, audit 240 Q existant) : `charles-de-gaulle`, `philippe-petain`.

**Nouveaux profils personality** : 8 (`leon-blum`, `georges-bidault`, `felix-gouin`, `albert-lebrun`, `paul-doumer`, `gaston-doumergue`, `alexandre-millerand`, `paul-deschanel`).

**Nouveaux snapshots party** : `mouvement-republicain-populaire-gprf-1946`, `revolution-nationale-etat-francais-1940` (régime de Vichy — description factuelle, sans apologétique).

**Partis réutilisés** (profil déjà audité) : SFIO IVe République, Partido Radical (IIIe République).

```bash
python profile-audit/fr-dirigeants-pre-4e-republique/batch.py init-state
python profile-audit/fr-dirigeants-pre-4e-republique/batch.py prepare --batch-size 10
python profile-audit/fr-dirigeants-pre-4e-republique/build_audits.py
python profile-audit/fr-dirigeants-pre-4e-republique/batch.py merge --ids leon-blum georges-bidault felix-gouin albert-lebrun paul-doumer gaston-doumergue alexandre-millerand paul-deschanel

python profile-audit/fr-dirigeants-pre-4e-republique/parties-batch.py init-state
python profile-audit/fr-dirigeants-pre-4e-republique/parties-batch.py prepare --batch-size 4
python profile-audit/fr-dirigeants-pre-4e-republique/build_audits.py
python profile-audit/fr-dirigeants-pre-4e-republique/parties-batch.py merge --ids mouvement-republicain-populaire-gprf-1946 revolution-nationale-etat-francais-1940
```

Pétain / Vichy : entrée catalogue comme les autres figures autoritaires du projet ; le snapshot `revolution-nationale-etat-francais-1940` décrit la pratique du régime (collaboration d’État, statuts des Juifs, Révolution nationale), pas une valorisation.

**Logo Vichy** : le fichier Commons `Francisque.svg` est introuvable via l’API ; logo généré en 1:1 à partir de la bandeira `franca-de-vichy` (source URL pointe vers l’emblème documenté sur Commons).
