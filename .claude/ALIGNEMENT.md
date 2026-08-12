# État d'alignement avec les règles

Comparaison du code actuel avec les cinq fichiers de règles de ce dossier.
À remettre à jour à chaque modification du jeu.

## ✅ Conforme

| Règle | Fichier | Où c'est vérifié |
|---|---|---|
| 20 PV, 5 dés, 6 faces, duel 1v1 local ou en ligne | 03 | `config.ts` · tests 17 |
| ⚔️ = 1 attaque, 2 pour le Berserker | 04, 02 | tests 1–2 |
| 🛡️ = 1 défense, 2 pour le Gardien | 04, 02 | tests 3–4 |
| 🔥 = +1 attaque avec au moins un ⚔️, jamais seul | 04 | tests 5 |
| Paliers du Pyromancien 1/3/5/8/10 | 02 | tests 6 |
| ✨ relance ce même dé (hors Arcaniste) | 04, 03 | tests 7 |
| ✨ ne donne ni attaque ni défense | 04 | `getPotential` · tests 19 |
| Arcaniste : transforme son ✨ en ⚔️ 🔥 💀 🛡️, **jamais 🔒** | 02 | tests 8 |
| 💀 = 1 dégât direct au propriétaire, ignore la défense | 04, 01 | tests 9, 14 |
| Nécromancien immunisé à ses propres 💀 | 02 | tests 10 |
| 🔒 : aucune attaque, aucune défense, aucune relance | 04, 05 | tests 12 |
| Verrou immédiat dès l'apparition de la face | 05 | `canReroll` · tests 12 |
| Crochetage : cible un dé adverse `available` uniquement | 02, 05 | tests 13, 21 |
| Après Crochetage, le dé adverse devient 🔒 verrouillé | 05 | tests 21 |
| Dés restants appliquant leur effet standard automatiquement | 01, 03 | tests 20 |
| Résolution simultanée, égalité si les deux tombent à 0 | 01 | tests 15–16 |
| Défense remise à 0 après résolution | 01 | tests 14 |
| Préparer n'altère pas les PV avant validation | 05 | tests 20 |
| Constantes centralisées, jamais dans l'interface | 05 | `config.ts` |
| États `available` / `selected` / `consumed` | 05 | tests 17 |

## ✅ Conforme — ajouté depuis

| Règle | Fichier | Vérifié par |
|---|---|---|
| Réserve de 3 emplacements, face conservée, ni relancée ni résolue | 03 · 05 | tests 22 |
| Sortie de réserve pendant la première manipulation seulement | 05 | tests 22 |
| Les 9 combos à deux dés | 04 | tests 23 |
| Soins plafonnés au maximum de PV | 04 · 05 | tests 23 |
| Dégâts directs hors 💀 (Flamme maudite, coûts des combos) | 01 · 04 | tests 23 |
| Réduction de défense adverse (Frappe précise) | 01 · 04 | tests 23 |
| Effets conditionnels (Parade-Riposte, Barrière ardente) | 01 | tests 23 |
| Un 💀 en combo ne déclenche pas sa pénalité standard | 04 | tests 23 |
| Corruption du destin et Transmutation exécutées pendant la manipulation | 05 | tests 23 |
| 🔒 exclu de tout combo | 04 · 05 | tests 23 |
| Exil du Nécromancien : réserve adverse, définitif, dot par tour, aux deux manipulations | 02 · 03 | tests 11 · 25 |
| Illusion de l'Arcaniste : ⚔️ 🔥 💀 🛡️, jamais 🔒, aux deux manipulations | 02 · 03 | tests 8 · 25 |
| Ordre strict de résolution (soins → défense → attaque → directs → conditionnels) | 01 | tests 15 · 23 |
| Lancer partiel : seuls les dés hors réserve sont relancés | 03 | tests 22 |
| J1 ouvre les manches impaires, J2 les paires ; lancer automatique après 10 s, puis 30 s par manipulation | 03 | tests 29–30 |
| Salon en ligne : serveur autoritaire, camp local fixe en bas, commandes vérifiées par siège | 03 · 05 | `online.ts` · tests réseau |

## ❌ Manquant

| Manque | Fichier | Note |
|---|---|---|
| **Deux phases de manipulation réellement séparées** | 03 | Simplification assumée : la phase de relance porte la 1re manipulation (combos, réserve et Crochetage), la phase d'action la 2e (autres capacités comprises). 4 passages de main au lieu de 6. L'interface nomme désormais les deux phases « 1re / 2e manipulation » pour lever l'ambiguïté. |

## Découpage effectif des manipulations

| Phase affichée | Autorisé | Fichier |
|---|---|---|
| **1re manipulation · relance** | réserver **et sortir de réserve**, préparer des combos, utiliser le 🔒 pour un Crochetage, exiler un 💀 dans la réserve adverse, transformer un ✨ avec Illusion, cocher les dés à relancer | 03 §2 et §3 |
| **2e manipulation · actions** | réserver **et sortir de réserve**, combos et toutes les capacités de manipulation | 03 §4 |

## ⚠️ Contradictions à trancher

1. ~~**Nécromancien — contamination ou exil ?**~~ **Tranché** : c'est l'**exil**.
   La contamination est supprimée. Le 💀 part définitivement dans la réserve
   adverse, y bloque une place et inflige 1 PV par tour.

2. ~~**Transmutation — combo ou capacité de classe ?**~~ **Tranché** : la
   **Transmutation** est le combo `🔥 + ✨`, ouvert à toutes les classes. La
   capacité de l'Arcaniste s'appelle désormais **Illusion**.

3. **`🔒` verrouillé mais consommable ?**
   `05` dit qu'un dé `locked` ne peut être « ni sélectionné, ni consommé ». Le
   Crochetage exige pourtant de sélectionner son propre 🔒. `05` prévoit l'exception
   (« sans rendre ce dé utilisable normalement »), le code la suit — à confirmer.

## Écarts assumés avec les fichiers

- `05` ne permet de **sortir un dé de la réserve** que pendant la première
  manipulation. Sur consigne, la réserve reste manipulable dans les deux : on peut
  y placer et en retirer un dé à tout moment de son tour. Un 💀 exilé fait
  exception, il n'en sort jamais.

## Écarts assumés avec les consignes orales

- Le cycle de faces `⚔️ → 🔥 → ✨ → 🔒 → 💀 → 🛡️` transmis oralement permettait
  `✨ → 🔒`. Les fichiers l'interdisent. **Les fichiers l'emportent** : la
  Transmutation propose désormais les 4 faces adjacentes.
- La validation du tour compte automatiquement les dés restants. C'est conforme à
  `01` (« un dé hors combo n'est jamais inutilisé ») et contredit la première
  consigne orale (« jamais automatique »). **Les fichiers l'emportent.**
