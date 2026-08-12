# Phases de jeu

## Mise en place

- Duel fantasy `1 contre 1`, jouable hors ligne sur le même écran ou en ligne dans un salon privé.
- Chaque joueur choisit une classe, commence à `20 PV` et possède `5 dés` identiques.
- Les faces sont `⚔️`, `🛡️`, `🔥`, `✨`, `💀` et `🔒`.

## Tour

Les deux joueurs préparent leurs décisions avant la résolution. L'interface peut les faire jouer successivement pour le prototype, mais aucun effet de combat ne doit être appliqué avant la validation des deux joueurs.

Le joueur qui ouvre la manche alterne : J1 ouvre les manches impaires, J2 les
manches paires. Il déclenche le lancer commun, puis joue avant l'autre joueur
dans chacune des deux manipulations.

### Séquence effective d'une manche

L'état de jeu enchaîne exactement les étapes suivantes :

```text
ROLL (joueur qui ouvre)
→ REROLL (1re manipulation du joueur qui ouvre)
→ REROLL (1re manipulation de l'adversaire)
→ ACTION (2e manipulation du joueur qui ouvre)
→ ACTION (2e manipulation de l'adversaire)
→ RESOLUTION
→ ROLL de la manche suivante
```

La phase technique `REROLL` regroupe donc la première manipulation et le choix
de la relance générale. Il n'existe pas de phase moteur séparée entre ces deux
moments. La phase `ACTION` correspond à la seconde manipulation.

## Mode en ligne

- Chaque navigateur est lié à un seul camp. Son propre camp reste toujours en bas du plateau et l'adversaire toujours en haut, même lorsque la main passe.
- Le serveur est l'autorité : il génère la seed, valide l'identité du joueur actif, applique les commandes et calcule les expirations. Le navigateur n'envoie jamais un état de partie à accepter.
- Les manipulations suivent le joueur qui ouvre la manche, puis son adversaire. La résolution reste simultanée.
- Un salon privé commence quand le second joueur a rejoint et choisi sa classe. Une partie en cours peut être rejointe depuis le même navigateur grâce à son jeton local.

Le parcours détaillé de création, d'invitation et d'affichage est défini dans
`06-parcours-et-retours-interface.md`.

### 1. Lancer

Le joueur qui ouvre la manche déclenche le lancer commun : chacun lance alors tous
ses dés qui ne sont pas dans sa réserve. Au premier tour, cela représente donc `5 dés`.
Il dispose de `15 secondes` pour lancer ; passé ce délai, le lancer commun est
déclenché automatiquement.

Un dé qui affiche `🔒` devient immédiatement `locked`, y compris au premier lancer.

### 2. Première manipulation

Avant la relance générale, le joueur organise son pool.

- Il peut sortir un dé de sa réserve : il redevient `available` et pourra être utilisé dans un combo ou résolu ce tour.
- Il peut **conserver** des dés : ils ne seront pas inclus dans la relance générale, mais participeront à la résolution s'ils ne sont ni consommés ni mis en réserve.
- Il peut préparer des **combos** avec des paires de dés disponibles. Les dés concernés deviennent `consumed` jusqu'au tour suivant et ne produisent plus leur effet standard.
- Il peut placer jusqu'à `3 dés` dans sa **réserve**. Un dé réservé est conservé pour le tour suivant, ne sera pas relancé et ne compte pas dans la résolution du tour en cours.
- Le Voleur peut déjà utiliser son `🔒` pour préparer un **Crochetage** sur un dé adverse valide : les deux pools ont été jetés.
- Le Nécromancien peut déjà exiler son `💀` dans la réserve adverse : il y reste jusqu'à la fin de la partie et inflige `−1 PV` par tour.
- L'Arcaniste peut déjà utiliser son `✨` pour choisir `⚔️`, `🔥`, `💀` ou `🛡️`, jamais `🔒`.

### 3. Relance générale

Chaque joueur dispose d'une seule relance partielle gratuite par tour.

- Il choisit les dés éligibles qu'il souhaite relancer.
- Les dés conservés et les dés déjà `consumed` ne sont pas relancés.
- Un dé `locked` ou `reserved` ne peut jamais être relancé.
- Tout `🔒` obtenu pendant cette relance devient immédiatement `locked`.

Pendant cette première manipulation, cliquer un dé éligible sert uniquement à
le marquer ou le démarquer pour la relance. Un combo ne peut être créé que par
glisser-déposer dans sa zone dédiée. Si au moins un dé est marqué, la validation
applique la relance sélectionnée ; sinon elle conserve le lancer et passe
immédiatement la main.

### 4. Seconde manipulation

Après la relance générale, le joueur peut de nouveau organiser son pool.

- Il peut préparer des combos supplémentaires avec les dés disponibles.
- Il peut placer des dés disponibles dans la réserve, dans la limite totale de `3` emplacements.
- Il peut utiliser les capacités de manipulation disponibles :
  - `✨` : relance ce dé lui-même pour toutes les classes sauf l'Arcaniste ;
  - **Corruption du destin** : force l'adversaire à relancer un dé disponible ;
  - **Transmutation** : transforme un autre dé disponible en `⚔️`.

Une relance de `✨` ou de **Corruption du destin** qui produit `🔒` verrouille immédiatement le dé.

Les dés restants, hors réserve, ne sont pas abandonnés : leurs effets standards seront calculés automatiquement lors de la résolution.

### 5. Validation puis résolution

Quand les deux joueurs ont validé, appliquer l'ordre défini dans `01-regles-de-resolution.md`.

## Limite de temps

Le joueur qui ouvre la manche dispose de **15 secondes** pour déclencher le lancer
commun. Chaque joueur dispose ensuite de **30 secondes** pour chacune de ses deux
manipulations. Le compte à rebours commence quand la main lui est donnée. À son expiration,
la manipulation en cours est validée automatiquement : la relance sélectionnée
est appliquée, sinon les dés sont conservés ; pendant la seconde manipulation,
les dés restants sont résolus comme lors d'une validation normale.

La défense temporaire disparaît. Les dés `consumed` et `locked` reviennent dans le pool de lancer au tour suivant ; les dés `reserved` conservent leur face et restent en réserve.
