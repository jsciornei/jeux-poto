import type { RngState } from './types';

/**
 * PRNG mulberry32, purement fonctionnel : chaque tirage renvoie la valeur ET
 * le nouvel état. L'état vit dans GameState, donc rejouer la même seed rejoue
 * exactement la même partie (utile pour les tests et le futur mode réseau).
 */

export function createRng(seed: number): RngState {
  // On force un entier 32 bits non nul.
  return { seed: (Math.floor(seed) || 1) >>> 0 };
}

/** Tire un flottant dans [0, 1) et renvoie le nouvel état. */
export function nextFloat(rng: RngState): [number, RngState] {
  let a = (rng.seed + 0x6d2b79f5) | 0;
  let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [value, { seed: a >>> 0 }];
}

/** Tire un entier dans [0, maxExclusive) et renvoie le nouvel état. */
export function nextInt(rng: RngState, maxExclusive: number): [number, RngState] {
  const [value, next] = nextFloat(rng);
  return [Math.floor(value * maxExclusive), next];
}

/** Seed aléatoire — à n'appeler que côté UI (jamais pendant le rendu SSR). */
export function randomSeed(): number {
  return Math.floor(Math.random() * 0x7fffffff) + 1;
}
