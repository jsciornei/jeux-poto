import { GAME_CONFIG } from './config';
import type { CharacterClass, ClassId } from './types';

/**
 * Toute la différenciation des classes tient dans ces profils.
 * Ajouter une classe = ajouter une entrée ici (+ son ClassId dans types.ts).
 */

const BASE = {
  swordDamage: GAME_CONFIG.BASE_ATTACK,
  shieldValue: GAME_CONFIG.BASE_GUARD,
  fireSolo: false,
  focusMode: 'selfReroll',
  immuneToSkull: false,
  canCurse: false,
  canSwap: false,
} satisfies Partial<CharacterClass>;

export const CLASSES: Record<ClassId, CharacterClass> = {
  BERSERKER: {
    ...BASE,
    id: 'BERSERKER',
    name: 'Berserker',
    slug: 'berserker',
    emoji: '⚔️',
    affinity: 'SWORD',
    tagline: 'Dégâts bruts, sans détour.',
    rules: [
      `⚔️ = ${GAME_CONFIG.AFFINITY_ATTACK} dégâts (au lieu de ${GAME_CONFIG.BASE_ATTACK}).`,
      `Chaque 🔥 joint à une attaque avec ⚔️ ajoute +${GAME_CONFIG.FLAME_BONUS}.`,
    ],
    swordDamage: GAME_CONFIG.AFFINITY_ATTACK,
  },

  GUARDIAN: {
    ...BASE,
    id: 'GUARDIAN',
    name: 'Gardien',
    slug: 'gardien',
    emoji: '🛡️',
    affinity: 'SHIELD',
    tagline: 'Encaisse, temporise, survit.',
    rules: [
      `🛡️ = ${GAME_CONFIG.AFFINITY_GUARD} défense (au lieu de ${GAME_CONFIG.BASE_GUARD}).`,
      'La défense absorbe les dégâts de la manche puis disparaît.',
    ],
    shieldValue: GAME_CONFIG.AFFINITY_GUARD,
  },

  PYROMANCER: {
    ...BASE,
    id: 'PYROMANCER',
    name: 'Pyromancien',
    slug: 'pyromancien',
    emoji: '🔥',
    affinity: 'FLAME',
    tagline: 'Accumule les flammes, explose.',
    rules: [
      'Les 🔥 forment une attaque à eux seuls.',
      `Paliers : 🔥=${GAME_CONFIG.PYRO_FIRE_TIERS[1]} · 🔥🔥=${GAME_CONFIG.PYRO_FIRE_TIERS[2]} · 🔥🔥🔥=${GAME_CONFIG.PYRO_FIRE_TIERS[3]} · 🔥🔥🔥🔥=${GAME_CONFIG.PYRO_FIRE_TIERS[4]} · 🔥🔥🔥🔥🔥=${GAME_CONFIG.PYRO_FIRE_TIERS[5]}.`,
      'Un ⚔️ ajouté à une gerbe de flammes ajoute ses dégâts normalement.',
    ],
    fireSolo: true,
  },

  ARCANIST: {
    ...BASE,
    id: 'ARCANIST',
    name: 'Arcaniste',
    slug: 'arcaniste',
    emoji: '✨',
    affinity: 'FOCUS',
    tagline: 'Ne subit pas le hasard, le corrige.',
    rules: [
      'Illusion : au lieu de relancer son ✨, il le transforme en ⚔️, 🔥, 💀 ou 🛡️.',
      'Jamais en 🔒 : c’est la face opposée au ✨ sur le dé.',
      'Le dé transformé reste utilisable sous sa nouvelle face.',
    ],
    focusMode: 'shift',
  },

  NECROMANCER: {
    ...BASE,
    id: 'NECROMANCER',
    name: 'Nécromancien',
    slug: 'necromancien',
    emoji: '💀',
    affinity: 'SKULL',
    tagline: 'Sème des tombes chez l’adversaire.',
    rules: [
      'Les 💀 restants ne lui infligent aucun dégât.',
      'Exil : son 💀 part définitivement dans la réserve adverse.',
      'Chaque 💀 exilé coûte 1 PV par tour à l’adversaire et lui bloque une place.',
    ],
    immuneToSkull: true,
    canCurse: true,
  },

  THIEF: {
    ...BASE,
    id: 'THIEF',
    name: 'Voleur',
    slug: 'voleur',
    emoji: '🔒',
    affinity: 'LOCK',
    tagline: 'Crochète ce dont il a besoin.',
    rules: [
      'Crochetage : échange ce dé 🔒 contre un dé adverse disponible.',
      'Il récupère la face adverse, l’adversaire hérite du 🔒 — verrouillé chez lui aussi.',
    ],
    canSwap: true,
  },
};

export const CLASS_ORDER: readonly ClassId[] = [
  'BERSERKER',
  'GUARDIAN',
  'PYROMANCER',
  'ARCANIST',
  'NECROMANCER',
  'THIEF',
];

export function getClass(id: ClassId): CharacterClass {
  return CLASSES[id];
}
