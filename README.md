# Duel de Dés — prototype

Duel fantasy 1 contre 1, local, dans le navigateur. Deux joueurs sur le même écran.

## Lancer

```bash
npm run dev      # http://localhost:3000
npm test         # 98 vérifications du moteur (règles, dégâts, résolution)
npm run build    # build de production + typecheck
```

Duel par défaut à l'écran de sélection : **Pyromancien (J1) vs Berserker (J2)**.

## Déroulement d'une manche

```
LANCER (les deux joueurs en même temps)
  → RELANCE gratuite J1  → RELANCE gratuite J2
  → ACTIONS J1           → ACTIONS J2
  → RÉSOLUTION simultanée
```

Les deux joueurs lancent ensemble parce que le Nécromancien et le Voleur ont besoin
d'un pool adverse à cibler. Les relances gratuites passent avant les capacités pour
que la malédiction du Nécromancien ne soit pas balayée gratuitement par l'adversaire.

En phase d'actions, les capacités (✨ 💀 🔒) et les attaques se jouent librement, dans
l'ordre voulu. **En validant le tour, tous les dés ⚔️ 🔥 🛡️ encore en main sont comptés
automatiquement** — aucun dé ne peut être gâché par oubli. Les capacités, elles, restent
manuelles : elles demandent une cible ou une direction.

À la résolution : `dégâts subis = max(0, dégâts adverses − sa défense) + 1 PV par 💀 restant`.
La pénalité 💀 ignore la défense (voir « Ordre de résolution » plus bas).

## Visuels

Les symboles des faces sont **dessinés en SVG** dans
[components/FaceGlyph.tsx](components/FaceGlyph.tsx) — plus aucun emoji à l'écran.
Le moteur écrit ses messages en texte pur (avec des emojis de faces) pour rester
testable hors navigateur ; [components/GlyphText.tsx](components/GlyphText.tsx) les
remplace par les glyphes au rendu.
Leurs couleurs sont des variables CSS (`--face-sword`, `--face-flame`, …) définies
dans [app/globals.css](app/globals.css).

**Portraits de classes — à déposer :**

```
public/portraits/berserker.png
public/portraits/gardien.png
public/portraits/pyromancien.png
public/portraits/arcaniste.png
public/portraits/necromancien.png
public/portraits/voleur.png
```

Format conseillé : **ratio 5/4 légèrement paysage, sujet centré** (ex. 800 × 640) —
la même image sert aux cartes de sélection (5/4) et aux vignettes de combat, où
elle est recadrée en carré. Tant qu'un fichier manque, la carte affiche un
cartouche avec le sigle d'affinité et le jeu reste jouable. Le nom de fichier vient
du champ `slug` dans [game/classes.ts](game/classes.ts).

Disposition : adversaire en haut (liseré rouge), joueur actif en bas (liseré bleu).
**Les deux bandeaux s'échangent à chaque tour** — celui qui joue est toujours en bas.

## Où toucher aux règles

| Je veux changer… | Fichier |
| --- | --- |
| PV, nombre de dés, relances, paliers de feu, pénalité 💀 | [game/config.ts](game/config.ts) |
| Ce qui distingue une classe (valeurs, capacités, texte d'aide) | [game/classes.ts](game/classes.ts) |
| Quelles combinaisons de dés sont légales et ce qu'elles valent | [game/actions.ts](game/actions.ts) |
| Enchaînement des phases, résolution, journal | [game/engine.ts](game/engine.ts) |

Aucune valeur de règle ne vit dans un composant React. Après un changement de config,
`npm test` dit immédiatement quels chiffres ont bougé.

## Architecture

```
game/          moteur pur, zéro React — utilisable en test, serveur ou IA plus tard
  types.ts     DiceFace, Die, Player, CharacterClass, GameState, TurnState, Action, Effect
  config.ts    toutes les constantes d'équilibrage
  classes.ts   un ClassProfile par classe (ajouter une classe = ajouter une entrée)
  rng.ts       PRNG sérialisé dans l'état → même seed, même partie
  dice.ts      faces, cycle de l'Arcaniste, lancers
  actions.ts   quelles actions sont possibles avec la sélection courante
  engine.ts    réducteur pur (GameState, Command) → GameState
components/    UI React, ne connaît que `dispatch` et `GameState`
tests/         vérifications du moteur
```

`reduce` est branché tel quel sur `useReducer` : l'UI ne calcule aucune règle.
La résolution est déjà simultanée, donc passer à une sélection simultanée ou à du
réseau ne touchera pas au calcul des dégâts.

Les 16 cas de test exigés par le cahier des charges sont couverts un par un dans
[tests/engine.test.cjs](tests/engine.test.cjs), y compris l'exemple complet
Pyromancien vs Berserker (−3 PV / −6 PV).

## Règles implémentées

Les six faces : ⚔️ Assaut · 🛡️ Garde · 🔥 Puissance · ✨ Focus · 💀 Ombre · 🔒 Verrou.

| Face | Effet standard | Classe d'affinité |
| --- | --- | --- |
| ⚔️ | 1 dégât, cumulable | **Berserker** : 2 dégâts |
| 🛡️ | 1 défense, cumulable | **Gardien** : 2 défense |
| 🔥 | +1 dégât sur une attaque contenant au moins un ⚔️ ; jamais seul | **Pyromancien** : attaque autonome, paliers 1/3/5/8/10 |
| ✨ | relance **ce** dé, d'un clic, gratuit, non consommé, à tout moment de son tour | **Arcaniste** : transforme **ce** dé vers une face voisine du cycle |
| 💀 | −1 PV par 💀 inutilisé à la résolution, **ignore la défense** | **Nécromancien** : immunisé ; consomme un 💀 pour transformer un dé adverse en 💀 |
| 🔒 | aucun effet, aucune action — **verrouillé : la relance de la manche ne le reprend pas** | **Voleur** : Crochetage, échange ce 🔒 contre un dé adverse |

Cycle de l'Arcaniste : `⚔️ → 🔥 → ✨ → 🔒 → 💀 → 🛡️ → ⚔️`, dans les deux sens.

### Ordre de résolution

1. relever défenses et dégâts offensifs des deux joueurs (intentions figées) ;
2. la défense absorbe les dégâts offensifs reçus : `max(0, dégâts adverses − défense)` ;
3. appliquer les dégâts offensifs **simultanément** ;
4. appliquer ensuite les 💀 inutilisés, qui ignorent la défense ;
5. mettre les PV à jour, plancher à 0 ;
6. vérifier victoire — deux joueurs à 0 dans la même résolution = **match nul** ;
7. remettre la défense à 0 et préparer la manche suivante.

### Points tranchés

- **Pyromancien + ⚔️** : `palier(🔥) + nb⚔️ × 1`. Le total est identique à celui obtenu en
  jouant les deux attaques séparément — combiner ou séparer ne change rien.
- **Berserker + 🔥** : les ⚔️ comptent d'abord (2 chacun), les 🔥 ajoutent +1 ensuite.
- **Annulation** : les attaques et gardes validées ce tour peuvent être reprises (croix
  rouge dans « Vos actions »). Les manipulations de dés, non : elles ont déjà touché au
  hasard. C'est un confort d'interface, aucune règle n'en dépend.
- **Comptage automatique à la validation** : le cahier des charges disait « les dés ne sont
  jamais activés automatiquement ». En jeu, ça faisait perdre des tours entiers en silence.
  Composer ses actions à la main reste possible et prioritaire (c'est ce qui permet de
  répartir ses ⚔️ ou de garder un dé pour une capacité) ; la validation ne fait que ramasser
  ce qui reste. `projectResolution()` affiche le résultat avant de valider.

## Limite connue

En hot-seat les deux pools sont visibles en permanence (nécessaire pour cibler),
donc le J2 voit les dégâts déjà annoncés par le J1 avant de choisir. À retester :
si ça déséquilibre le ressenti, il faudra un écran de passage de manette ou une
sélection simultanée.

## Hors périmètre (volontairement)

Pas de compte, base de données, réseau, IA, progression ni boutique.
