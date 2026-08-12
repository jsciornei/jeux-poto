# Résolution d'un tour

## Principe

Les deux joueurs préparent leur tour avant toute application d'effet. Lorsque les deux ont validé, la résolution est simultanée : une action préparée reste donc valide même si son propriétaire tombe à 0 PV pendant cette même résolution.

Un dé hors combo et hors réserve n'est jamais « inutilisé » : il applique automatiquement son effet standard à la résolution, sauf `✨` et `🔒`.

## Ordre strict

1. Appliquer les soins déjà préparés pendant la phase de manipulation. Les modifications de dés ont déjà été exécutées pendant cette phase.
2. Calculer la défense totale de chaque joueur.
3. Appliquer les réductions de défense adverse préparées (notamment **Frappe précise**).
4. Calculer l'attaque totale de chaque joueur.
5. Calculer, pour chaque joueur : `degats_normaux = max(0, attaque_adverse - defense)`.
6. Appliquer les dégâts normaux aux deux joueurs simultanément.
7. Appliquer les dégâts directs, qui ignorent la défense :
   - chaque `💀` restant hors combo inflige `1 PV` à son propriétaire ;
   - **Flamme maudite** inflige `2 dégâts` à l'adversaire ;
   - tout futur effet explicitement indiqué comme dégât direct.
8. Appliquer les effets conditionnels :
   - **Parade-Riposte** si son propriétaire a réellement subi une attaque normale ;
   - **Barrière ardente** si l'adversaire a attaqué.
9. Vérifier les PV : un ou deux joueurs à `0 PV` ou moins donnent respectivement une victoire, une défaite ou une égalité.
10. Remettre la défense temporaire à `0`, puis commencer le tour suivant avec un nouveau lancer.

## Définitions importantes

- Une « attaque » est une attaque normale avec une valeur d'attaque strictement positive, avant absorption par la défense.
- « A réellement subi une attaque » signifie que l'adversaire a produit une attaque normale, même si la défense a réduit les dégâts à `0`.
- Les dégâts directs sont ajoutés après les dégâts normaux et ne sont jamais réduits par la défense.
- Un joueur **Invulnérable** ne subit aucun dégât direct ou conditionnel ce tour.
- Un dé inclus dans un combo n'applique jamais son effet standard en plus du combo.

## Exemple

Joueur A : `4 attaque / 2 défense`  
Joueur B : `5 attaque / 1 défense`

- A subit `max(0, 5 - 2) = 3` dégâts.
- B subit `max(0, 4 - 1) = 3` dégâts.

Les deux pertes de PV sont appliquées simultanément.
