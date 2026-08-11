# Classes et capacités

Chaque classe a une affinité avec une face. Il n'y a pas d'autre passif ni de compétence pour ce prototype.

| Classe | Affinité | Règle spéciale |
|---|---|---|
| Berserker | `⚔️ Assaut` | Chaque `⚔️` vaut `2 attaque` au lieu de `1`. |
| Gardien | `🛡️ Garde` | Chaque `🛡️` vaut `2 défense` au lieu de `1`. |
| Pyromancien | `🔥 Puissance` | Peut utiliser un groupe de `🔥` seul comme attaque magique, selon les paliers ci-dessous. |
| Arcaniste | `✨ Focus` | Au lieu de relancer son `✨`, peut le transformer en une face physiquement adjacente : `⚔️`, `🔥`, `💀` ou `🛡️`. Jamais `🔒`. |
| Nécromancien | `💀 Ombre` | Ne subit pas les dégâts de ses propres `💀`. À chaque manipulation, peut exiler un `💀` dans la réserve adverse jusqu'à la fin de la partie ; chaque `💀` exilé inflige `−1 PV` par tour. |
| Voleur | `🔒 Verrou` | Peut utiliser son propre `🔒` avec **Crochetage** : l'échanger contre un dé adverse valide. Le dé adverse devient `🔒` et est verrouillé ; le Voleur récupère l'ancienne face adverse. |

## Paliers du Pyromancien

| `🔥` utilisés seuls | Attaque magique |
|---:|---:|
| 1 | 1 |
| 2 | 3 |
| 3 | 5 |
| 4 | 8 |
| 5 | 10 |

Ces valeurs sont provisoires et doivent être centralisées dans la configuration du jeu.

## Cibles valides

- **Exil du Nécromancien** : son propre `💀` doit être `available` ; il est placé définitivement dans la réserve adverse, qui doit avoir une place libre.
- **Crochetage du Voleur** : un dé adverse `available` uniquement ; un dé `reserved`, `locked` ou `consumed` ne peut pas être ciblé. Après l'échange, le dé récupéré devient `available`, sauf s'il est lui-même `🔒`.
- L'Arcaniste transforme uniquement le dé qui affiche actuellement `✨` ; il ne modifie pas un autre dé.
