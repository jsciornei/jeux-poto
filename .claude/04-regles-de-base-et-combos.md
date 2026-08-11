# Règles de base et combos

## Faces des dés

| Face | Effet standard |
|---|---|
| `⚔️ Assaut` | `1 attaque` ; `2 attaque` pour le Berserker. |
| `🛡️ Garde` | `1 défense` ; `2 défense` pour le Gardien. |
| `🔥 Puissance` | `+1 attaque` s'il y a au moins un `⚔️` hors combo et hors réserve dans l'attaque du joueur. Seul le Pyromancien peut l'utiliser sans `⚔️`. |
| `✨ Focus` | Pendant la manipulation, relance ce même dé. Il ne donne ni attaque ni défense à la résolution. |
| `💀 Ombre` | À la résolution, inflige automatiquement `1 dégât direct` à son propriétaire, sauf s'il est absorbé par un combo, placé en réserve ou si le joueur est Nécromancien. |
| `🔒 Verrou` | Dé bloqué : aucune attaque, aucune défense, aucun combo ni relance. Seul le Voleur peut l'échanger contre un dé adverse `available`. |

## Règles communes

- Les dés ordinaires restants, hors réserve, appliquent automatiquement leur effet standard à la résolution.
- `🔥` ajoute son bonus à l'attaque totale s'il existe au moins un `⚔️` standard restant. Il ne crée jamais une attaque seul, sauf chez le Pyromancien.
- Un combo consomme exactement les deux dés indiqués et remplace entièrement leurs effets standards.
- Il n'existe pas de combo à trois dés dans ce prototype.
- `⚔️ + 🔥` n'est pas un combo spécial : c'est la mécanique standard « assaut + puissance ».
- Les combos avec `💀` incluent leur coût de `1 PV` dans leur texte ; le `💀` ne déclenche donc pas une seconde pénalité standard.

## Combos universels

| Dés | Nom | Effet |
|---|---|---|
| `✨ + 🛡️` | Restauration | Rend `3 PV`. |
| `⚔️ + 🛡️` | Parade-Riposte | Donne `1 défense` ; si le joueur subit une attaque normale ce tour, inflige `2 dégâts directs` en retour. |
| `⚔️ + ✨` | Frappe précise | Donne `2 attaque` et retire `1 défense` adverse pour cette résolution. |
| `🔥 + 🛡️` | Barrière ardente | Donne `1 défense` ; si l'adversaire attaque ce tour, lui inflige `1 dégât direct`. |
| `💀 + 🛡️` | Armure maudite | Donne `3 défense`, puis le joueur perd `1 PV` en dégât direct. |
| `💀 + ⚔️` | Sacrifice sanglant | Donne `3 attaque`, puis le joueur perd `1 PV` en dégât direct. |
| `💀 + ✨` | Corruption du destin | Force l'adversaire à relancer un dé `available`, puis le joueur perd `1 PV` en dégât direct. |
| `🔥 + ✨` | Transmutation | Transforme un autre dé `available` du même joueur en `⚔️`. Ce troisième dé reste disponible et peut être utilisé ce tour. |
| `💀 + 🔥` | Flamme maudite | Inflige `2 dégâts directs` à l'adversaire, puis le joueur perd `1 PV` en dégât direct. |
