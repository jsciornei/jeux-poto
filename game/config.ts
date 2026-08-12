/**
 * Point unique d'équilibrage. Aucune valeur numérique de règle ne doit
 * exister ailleurs (surtout pas dans un composant React).
 */

export const GAME_CONFIG = {
  /** Unités de temps communes aux règles et à l'interface. */
  MILLISECONDS_PER_SECOND: 1_000,
  /** Temps maximum accordé à un joueur pour chaque manipulation. */
  TURN_TIME_LIMIT_SECONDS: 30,
  TURN_TIME_LIMIT_MS: 30 * 1_000,
  /** Temps accordé au joueur qui ouvre la manche pour lancer les dés. */
  ROLL_TIME_LIMIT_SECONDS: 15,
  ROLL_TIME_LIMIT_MS: 15 * 1_000,

  /** Points de vie de départ. */
  MAX_HP: 20,
  /** Nombre de dés par joueur, fixe pour toute la partie. */
  DICE_COUNT: 5,
  /** Emplacements de réserve par joueur (03 · 05). */
  RESERVE_SLOTS: 3,
  /** PV perdus par tour et par 💀 exilé dans sa réserve. */
  EXILE_DAMAGE_PER_SKULL: 1,

  /** Relances partielles gratuites par tour. */
  FREE_REROLLS_PER_ROUND: 1,

  /** Dégâts d'un ⚔️ pour une classe sans affinité Assaut. */
  BASE_ATTACK: 1,
  /** Défense d'un 🛡️ pour une classe sans affinité Garde. */
  BASE_GUARD: 1,
  /** Valeur de la face d'affinité (Berserker ⚔️, Gardien 🛡️). */
  AFFINITY_ATTACK: 2,
  AFFINITY_GUARD: 2,

  /**
   * Faces atteignables par la Transmutation de l'Arcaniste (✨ → …).
   * Ce sont les faces physiquement adjacentes au ✨ sur le dé : jamais 🔒,
   * qui lui est opposé. Voir .claude/02-classes-et-capacites.md.
   */
  ARCANE_TARGETS: ['SWORD', 'FLAME', 'SKULL', 'SHIELD'] as const,

  /** +dégâts par 🔥 greffé sur une attaque contenant au moins un ⚔️. */
  FLAME_BONUS: 1,

  /**
   * Paliers du Pyromancien : index = nombre de 🔥 utilisés ensemble.
   * PYRO_FIRE_TIERS[3] === 5 → 🔥🔥🔥 = 5 dégâts.
   */
  PYRO_FIRE_TIERS: [0, 1, 3, 5, 8, 10],

  /**
   * true = un dé 🔒 est verrouillé : la relance de la manche ne peut pas le
   * reprendre. Seul le Crochetage du Voleur permet de s'en défaire.
   */
  LOCK_BLOCKS_REROLL: true,

  /** Dégâts subis par 💀 non utilisé au moment de la résolution. */
  SKULL_SELF_DAMAGE: 1,
  /** true = la pénalité 💀 ignore sa propre défense. */
  SKULL_IGNORES_DEFENSE: true,

  /** Durée de l'animation de lancer (ms). */
  ROLL_ANIMATION_MS: 550,
  /** Temps laissé pour voir le résultat d'une relance avant de passer la main (ms). */
  REROLL_HANDOVER_MS: 1500,
} as const;

/** Noms d'attaques du Pyromancien, index = nombre de 🔥. */
export const PYRO_SPELL_NAMES = [
  '—',
  'Étincelle',
  'Trait de flamme',
  'Boule de feu',
  'Déflagration',
  'Cataclysme igné',
] as const;

export const ATTACK_NAMES = {
  single: 'Frappe',
  multi: 'Assaut',
  withFlame: 'Attaque enflammée',
} as const;

export const GUARD_NAMES = {
  single: 'Garde',
  multi: 'Muraille',
} as const;
