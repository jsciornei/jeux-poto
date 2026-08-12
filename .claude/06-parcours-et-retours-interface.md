# Parcours et retours d'interface

Ce document décrit les comportements visibles déjà implémentés. Il ne modifie
pas les règles du moteur définies dans `01` à `05`.

## Choix du mode

- L'accueil propose deux modes : **hors ligne** et **en ligne 1v1**.
- En hors ligne, les deux joueurs choisissent leur classe sur le même écran.
  Le camp du joueur actif est affiché en bas du plateau ; il peut donc changer
  de position lorsque la main passe.
- En ligne, chaque navigateur choisit uniquement sa propre classe. Son camp
  reste toujours en bas et celui de l'adversaire toujours en haut, quelle que
  soit la main active. Les contrôles du plateau sont désactivés lorsque ce
  n'est pas son tour.

## Salon privé en ligne

1. Le créateur choisit sa classe et crée un salon privé ; il reçoit un lien
   d'invitation et attend le second joueur.
2. L'ouverture d'un lien contenant le code du salon mène directement à l'écran
   d'invitation, pas au choix général du mode.
3. L'invité choisit sa propre classe puis rejoint ce salon. Le duel démarre
   aussitôt que cette seconde place est occupée.
4. Chaque place est liée à un jeton conservé dans le navigateur : ce même
   navigateur peut retrouver une partie en cours. Un salon n'accepte que deux
   joueurs.

Le serveur crée la seed, valide l'identité de la place active, applique les
commandes et gère les expirations. Le navigateur ne transmet jamais un état de
partie à accepter.

## Phases, contrôles et compte à rebours

- À chaque entrée dans `ROLL`, `REROLL` ou `ACTION`, une annonce courte indique
  la manche et la phase. En ligne, son sous-texte est uniquement **« À votre
  tour ! »** ou **« Tour de l'adversaire »**.
- Pendant `ROLL`, seul le joueur qui ouvre peut déclencher le lancer commun. Le
  contrôle est un grand dé `?` placé au centre, avec le libellé **« Lancer les
  dés »**. L'annonce reste au-dessus de ce contrôle.
- Le compte à rebours du lancer est de **15 secondes** et reste compact à côté
  du dé central. Chaque manipulation dure **30 secondes**.
- Dans les manipulations, le temps restant est normalement compact et le
  libellé du tour est placé du côté du camp concerné. À **10 secondes ou
  moins**, le compteur devient une alerte rouge, grande et clignotante ; ce
  compteur urgent est affiché seul.
- Lors du lancer commun, les dés des deux camps affichent une animation de
  lancer de **550 ms** avant leur résultat final. Cette animation est seulement
  visuelle : les faces et les effets ont déjà été calculés par le moteur. Elle
  se déclenche aussi après un lancer automatique ou un état reçu en ligne.

## Première manipulation et relance

- Pendant `REROLL`, un clic sur un dé éligible le marque pour la relance ; un
  second clic le démarque. Ce clic ne crée jamais de combo.
- Un combo est ajouté exclusivement par glisser-déposer de dés dans la zone
  **Combo**.
- La barre de validation comporte une seule action : sans dé marqué, le bouton
  bleu `✓` conserve le lancer ; avec au moins un dé marqué, il devient le bouton
  vert `↻` et applique la relance choisie.
- Après une relance appliquée, les dés concernés sont animés avant le passage de
  main. Cette attente visuelle n'altère ni le résultat ni l'ordre des phases.
