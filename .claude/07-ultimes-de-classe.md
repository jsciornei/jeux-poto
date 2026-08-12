# Ultimes de classe — Yahtzee

## Règle commune

Un ultime est déclenché avec les `5 dés` de l'affinité de la classe : `⚔️×5`, `🛡️×5`, `🔥×5`, `✨×5`, `💀×5` ou `🔒×5`.

- Les cinq dés doivent appartenir au joueur et être dans son pool principal au moment du déclenchement.
- Ils doivent être `available`, sauf ceux du Voleur : ses `🔒` sont nécessairement `locked`, mais peuvent déclencher son ultime.
- Un dé `reserved`, déjà `consumed`, exilé ou contrôlé par l'Arcaniste ne peut pas servir à déclencher un ultime.
- Le déclenchement se fait à la validation de la **manipulation**, après la relance générale. Il remplace intégralement l'effet standard des cinq dés utilisés, sauf indication contraire de l'ultime de l'Arcaniste.
- Les dégâts et coûts préparés par l'ultime sont appliqués pendant la résolution simultanée, sauf les relances, transferts et verrouillages qui doivent prendre effet immédiatement pendant la manipulation.

## ⚔️ Berserker — Rage déchaînée

`⚔️×5`

1. Préparer une attaque normale de `10 dégâts` contre l'adversaire.
2. Les cinq `⚔️` de l'ultime sont immédiatement relancés, chacun obtenant une nouvelle face aléatoire.
3. Après ce lancer, ils redeviennent tous `available` et le Berserker peut les utiliser une seconde fois ce tour : effets standards, combos ou réserve.


L'idée est : le Berserker porte un coup massif, entre en rage et peut immédiatement enchaîner avec un nouveau pool aléatoire.

## 🛡️ Gardien — Égide invincible

`🛡️×5`

Le Gardien gagne l'état **Invulnérable** jusqu'à la fin de la résolution du tour.

- Il ne perd aucun PV ce tour, quels que soient les dégâts normaux, directs, conditionnels ou les malédictions.
- Ses cinq `🛡️` sont consommés par l'ultime : ils ne donnent pas leur défense standard en plus.
- L'invulnérabilité prend fin juste après la résolution.

## 🔥 Pyromancien — Blast total

`🔥×5`

Le Pyromancien prépare une attaque normale de `15 dégâts` contre l'adversaire.

- Ce sont des dégâts normaux : la défense adverse les absorbe selon la règle habituelle.
- Les cinq `🔥` sont consommés et ne produisent pas leurs effets standards en plus.

## ✨ Arcaniste — Vol du destin

`✨×5`

1. Les cinq `✨` de l'Arcaniste restent disponibles : ils font partie de son pool d'actions pour la fin du tour. Ils ne sont pas consommés automatiquement par le déclenchement de l'ultime.
2. L'Arcaniste prend temporairement le contrôle des **cinq dés adverses**, quel que soit leur emplacement ou état initial : pool, réserve, combo déjà préparé ou verrou.
3. Ces dés quittent immédiatement tous les emplacements adverses. Les combos adverses concernés sont annulés : aucun dé récupéré ne peut être résolu deux fois.
4. L'Arcaniste contrôle donc `10 dés` jusqu'à la résolution : ses cinq `✨` et les cinq dés capturés. Il peut organiser les dés capturés librement avec ses propres dés dans son pool principal, sa réserve ou ses deux emplacements de combo.
5. Les dés capturés gardent exactement leur face. Ils ne peuvent être ni relancés ni transformés, quel que soit leur état d'origine.
6. À la résolution, les effets standards et les combos créés avec ces `10 dés` sont résolus comme les actions de l'Arcaniste : les attaques et dégâts directs visent l'adversaire ; les défenses et soins profitent à l'Arcaniste ; les combos appliquent leur texte normalement. L'adversaire subit donc le total des effets offensifs et des combos que l'Arcaniste a réussi à reconstruire avec les dix dés.
7. Après la résolution, les cinq dés capturés retournent à leur propriétaire initial. Ils sont relancés normalement au tour suivant, sauf s'ils ont été exilés par une autre règle.


## 💀 Nécromancien — Exil funeste

`💀×5`

1. Le Nécromancien prépare un coût de `5 dégâts directs` sur lui-même.
2. Il choisit un dé adverse, quel que soit son état ou emplacement : pool, réserve, combo ou verrou.
3. Ce dé est **exilé définitivement** pour le reste de la partie. Il disparaît du pool adverse : il ne peut plus être lancé, réservé, combiné, verrouillé, ciblé ou récupéré.
4. Si le dé exilé appartenait à un combo adverse, ce combo est annulé et les autres dés de ce combo redeviennent `available` si la manipulation n'est pas encore validée.
5. Les cinq `💀` de l'ultime sont consommés ; leur pénalité standard ne s'applique pas en plus.

Le coût de `5 PV` est appliqué à la résolution avec les autres dégâts directs. Si les deux joueurs tombent à `0 PV` ou moins, le résultat reste un match nul.

## 🔒 Voleur — Grand casse

`🔒×5`

1. Le Voleur verrouille immédiatement tous les dés adverses : leur face devient `🔒` et leur état devient `locked`.
2. Les dés adverses sont `locked` quel que soit leur emplacement ou état initial : pool, réserve, combo déjà préparé ou verrou.
3. Les cinq `🔒` du Voleur sont déverrouillés, puis automatiquement relancés. Ils deviennent `available` avec leurs nouvelles faces.
4. Le Voleur peut utiliser ce nouveau lancer pendant le même tour : effets standards, combos ou réserve.
5. Il ne peut pas déclencher un second ultime ce tour.
