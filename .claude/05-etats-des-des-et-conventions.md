# États des dés et conventions de moteur

## États obligatoires

| État | Signification |
|---|---|
| `available` | Dé utilisable pour une manipulation ou un combo. Son effet standard sera automatiquement résolu s'il reste disponible. |
| `selected` | État d'interface temporaire : le joueur est en train de choisir ce dé pour une action. Il ne modifie aucune règle à lui seul. |
| `consumed` | Dé déjà engagé dans un combo ou utilisé comme coût d'une capacité. Il ne peut plus être utilisé pendant le tour et son effet standard ne se résout pas. |
| `locked` | Dé affichant `🔒`. Il ne peut être relancé, sélectionné, consommé ni participer à une action standard ou un combo. |
| `reserved` | Dé placé dans l'un des `3` emplacements de réserve. Il est exclu de la relance et de la résolution en cours ; il conserve sa face pour le tour suivant. |

## Règles du `🔒`

- Le verrou s'applique immédiatement dès que la face apparaît, y compris au premier lancer.
- Un dé verrouillé reste verrouillé jusqu'à la fin du tour.
- L'exception est le Voleur : il peut employer son propre `🔒` comme source de **Crochetage**, sans rendre ce dé utilisable normalement.
- Après Crochetage, le dé adverse devenu `🔒` est immédiatement `locked`. Le dé récupéré par le Voleur est `available` s'il n'affiche pas `🔒`.

## Conventions de calcul

- Préparer une action ne modifie pas immédiatement les PV, la défense ou les dégâts : elle crée une intention de résolution.
- Les effets qui changent un dé doivent cibler seulement des dés `available`, sauf règle explicitement différente.
- Les actions déclenchées par **Corruption du destin** et **Transmutation** sont exécutées pendant la manipulation, avant la validation.
- Une fois la validation effectuée, aucune nouvelle sélection ou modification de dé n'est autorisée.
- Les soins ne dépassent jamais le maximum de PV (`20` pour le prototype).
- Toutes les constantes numériques doivent être centralisées, pas dispersées dans l'interface.

## Réserve de dés

- Chaque joueur dispose de `3` emplacements de réserve au maximum.
- Un dé `available` peut être réservé avant ou après la relance générale.
- Un dé réservé ne peut pas être relancé, ciblé par une modification, ni contribuer à la résolution du tour en cours.
- Au tour suivant, le dé réservé conserve sa face. Pendant chacune des deux manipulations, son propriétaire peut le sortir de réserve : il redevient `available` et peut alors être consommé dans un combo ou résolu normalement. Il n'est pas relancé tant qu'il reste en réserve.
- Un dé `consumed` ou `locked` ne peut pas être réservé.

## Hors périmètre du prototype

- Pas de combos à trois dés.
- Pas de mana, de statuts persistants, de cartes, de dé signature ni de progression.
- Ne pas inventer de mécanique supplémentaire sans validation.

## Convention réseau

- Le multijoueur en ligne 1v1 emploie le même `GameState` et les mêmes commandes que le mode hors ligne.
- Seul le serveur fait évoluer cet état. Il vérifie que le joueur connecté possède le camp actif avant de transmettre une commande au moteur.
- Les deux camps restent visibles : le jeu ne possède pas d'information cachée à ce stade. Une vue en ligne ne doit donc masquer aucun dé, seulement désactiver les interactions du camp adverse.
