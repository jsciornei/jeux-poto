# Classes et capacités

Chaque classe a une affinité avec une face. Il n'y a pas d'autre passif ni de compétence pour ce prototype.

| Classe | Affinité | Règle spéciale |
|---|---|---|
| Berserker | `⚔️ Assaut` | Chaque `⚔️` vaut `2 attaque` au lieu de `1`. |
| Gardien | `🛡️ Garde` | Chaque `🛡️` vaut `2 défense` au lieu de `1`. |
| Pyromancien | `🔥 Puissance` | Peut utiliser un groupe de `🔥` seul comme attaque magique, selon les paliers ci-dessous. |
| Arcaniste | `✨ Focus` | Au lieu de relancer son `✨`, peut le transformer en une face physiquement adjacente : `⚔️`, `🔥`, `💀` ou `🛡️`. Jamais `🔒`. |
| Nécromancien | `💀 Ombre` | Ne subit pas les dégâts de ses propres `💀`. Peut exiler un `💀` (placer son dès dans la reserve adverse jusqu'a la fin de partie ) celui-ci produit un dot à l'adversaire -1 PV pourle nombre de 💀 dans sa réserve . |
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

- **Contamination du Nécromancien** : un dé adverse `available` uniquement. Le `💀` du Nécromancien est consommé.
- **Crochetage du Voleur** : un dé adverse `available` uniquement ; un dé `reserved`, `locked` ou `consumed` ne peut pas être ciblé. Après l'échange, le dé récupéré devient `available`, sauf s'il est lui-même `🔒`.
- L'Arcaniste transforme uniquement le dé qui affiche actuellement `✨` ; il ne modifie pas un autre dé.
