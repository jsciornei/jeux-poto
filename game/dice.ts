import { GAME_CONFIG } from './config';
import { nextInt } from './rng';
import type { DiceFace, Die, RngState } from './types';

/** Les 6 faces, dans l'ordre d'affichage. */
export const FACES: readonly DiceFace[] = [
  'SWORD',
  'SHIELD',
  'FLAME',
  'FOCUS',
  'SKULL',
  'LOCK',
];

export interface FaceMeta {
  face: DiceFace;
  /** Emoji utilisé dans les textes du moteur ; l'UI le remplace par un SVG. */
  symbol: string;
  name: string;
  short: string;
}

export const FACE_META: Record<DiceFace, FaceMeta> = {
  SWORD: { face: 'SWORD', symbol: '⚔️', name: 'Assaut', short: 'Dégâts directs' },
  SHIELD: { face: 'SHIELD', symbol: '🛡️', name: 'Garde', short: 'Défense du tour' },
  FLAME: { face: 'FLAME', symbol: '🔥', name: 'Puissance', short: 'Amplifie les attaques' },
  FOCUS: { face: 'FOCUS', symbol: '✨', name: 'Focus', short: 'Se relance librement' },
  SKULL: { face: 'SKULL', symbol: '💀', name: 'Ombre', short: '−1 PV si inutilisé' },
  LOCK: { face: 'LOCK', symbol: '🔒', name: 'Verrou', short: 'Aucun effet, jamais relançable' },
};

/**
 * Faces vers lesquelles l'Arcaniste peut transformer son ✨ : les faces
 * physiquement adjacentes sur le dé. Le 🔒, opposé au ✨, est exclu.
 */
export function arcaneTargets(): readonly DiceFace[] {
  return GAME_CONFIG.ARCANE_TARGETS;
}

export function isArcaneTarget(face: DiceFace): boolean {
  return (GAME_CONFIG.ARCANE_TARGETS as readonly DiceFace[]).includes(face);
}

export function rollFace(rng: RngState): [DiceFace, RngState] {
  const [index, next] = nextInt(rng, FACES.length);
  return [FACES[index], next];
}

export function createDie(id: string, face: DiceFace): Die {
  return { id, face, status: 'available', markedForReroll: false, rollNonce: 1 };
}

/** Lance un pool complet de dés neufs. */
export function rollPool(
  rng: RngState,
  count: number,
  idPrefix: string,
): [Die[], RngState] {
  const dice: Die[] = [];
  let current = rng;
  for (let i = 0; i < count; i += 1) {
    const [face, next] = rollFace(current);
    current = next;
    dice.push(createDie(`${idPrefix}-${i}`, face));
  }
  return [dice, current];
}

/** Compte les faces d'une liste de dés. */
export function countFaces(dice: Die[]): Record<DiceFace, number> {
  const counts: Record<DiceFace, number> = {
    SWORD: 0,
    SHIELD: 0,
    FLAME: 0,
    FOCUS: 0,
    SKULL: 0,
    LOCK: 0,
  };
  for (const die of dice) counts[die.face] += 1;
  return counts;
}

/** Dé présent dans le pool du tour (ni consommé, ni en réserve). */
export function isAvailable(die: Die): boolean {
  return die.status === 'available';
}

/**
 * État `locked` du cahier des règles : dérivé de la face pour qu'il ne puisse
 * jamais diverger. Un 🔒 ne peut être ni relancé, ni combiné, ni résolu.
 */
export function isLocked(die: Die): boolean {
  return die.face === 'LOCK';
}

/**
 * Dé réellement exploitable : dans le pool et non verrouillé. C'est la
 * condition d'entrée pour un combo, une capacité, une cible et la résolution.
 */
export function isUsable(die: Die): boolean {
  return isAvailable(die) && !isLocked(die);
}

export function isReserved(die: Die): boolean {
  return die.status === 'reserved';
}

/**
 * Le 🔒 est verrouillé et la réserve est hors de portée : ni l'un ni l'autre
 * ne peut être repris par la relance générale.
 */
export function canReroll(die: Die): boolean {
  if (GAME_CONFIG.LOCK_BLOCKS_REROLL && isLocked(die)) return false;
  return isAvailable(die);
}
