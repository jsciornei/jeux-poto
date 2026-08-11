import type { ComboDef, ComboId, DiceFace } from './types';

/**
 * Les 9 combos universels à deux dés (.claude/04-regles-de-base-et-combos.md).
 * Toutes les valeurs vivent ici : c'est le point d'équilibrage des combos.
 *
 * Un combo consomme exactement ses deux dés et remplace entièrement leurs
 * effets standards — le 💀 d'un combo ne déclenche donc pas sa pénalité.
 */
/** Complète une définition partielle avec les valeurs neutres. */
function def(partial: Partial<ComboDef> & Pick<ComboDef, 'id' | 'name' | 'faces' | 'detail'>): ComboDef {
  return {
    attack: 0,
    defense: 0,
    heal: 0,
    selfDirect: 0,
    enemyDirect: 0,
    enemyDefenseDown: 0,
    riposte: 0,
    burn: 0,
    target: 'none',
    ...partial,
  };
}

export const COMBOS: readonly ComboDef[] = [
  def({
    id: 'RESTORE',
    name: 'Restauration',
    faces: ['FOCUS', 'SHIELD'],
    detail: 'Rend 3 PV',
    heal: 3,
  }),
  def({
    id: 'RIPOSTE',
    name: 'Parade-Riposte',
    faces: ['SWORD', 'SHIELD'],
    detail: '+1 défense · 2 dégâts directs si vous subissez une attaque',
    defense: 1,
    riposte: 2,
  }),
  def({
    id: 'PRECISE_STRIKE',
    name: 'Frappe précise',
    faces: ['SWORD', 'FOCUS'],
    detail: '+2 attaque · −1 défense adverse',
    attack: 2,
    enemyDefenseDown: 1,
  }),
  def({
    id: 'EMBER_WALL',
    name: 'Barrière ardente',
    faces: ['FLAME', 'SHIELD'],
    detail: '+1 défense · 1 dégât direct si l’adversaire attaque',
    defense: 1,
    burn: 1,
  }),
  def({
    id: 'CURSED_ARMOR',
    name: 'Armure maudite',
    faces: ['SKULL', 'SHIELD'],
    detail: '+3 défense · vous perdez 1 PV',
    defense: 3,
    selfDirect: 1,
  }),
  def({
    id: 'BLOOD_SACRIFICE',
    name: 'Sacrifice sanglant',
    faces: ['SKULL', 'SWORD'],
    detail: '+3 attaque · vous perdez 1 PV',
    attack: 3,
    selfDirect: 1,
  }),
  def({
    id: 'FATE_CORRUPTION',
    name: 'Corruption du destin',
    faces: ['SKULL', 'FOCUS'],
    detail: 'Force l’adversaire à relancer un dé · vous perdez 1 PV',
    selfDirect: 1,
    target: 'enemyDie',
  }),
  def({
    id: 'TRANSMUTATION',
    name: 'Transmutation',
    faces: ['FLAME', 'FOCUS'],
    detail: 'Transforme un autre de vos dés en ⚔️',
    target: 'ownDie',
  }),
  def({
    id: 'CURSED_FLAME',
    name: 'Flamme maudite',
    faces: ['SKULL', 'FLAME'],
    detail: '2 dégâts directs à l’adversaire · vous perdez 1 PV',
    enemyDirect: 2,
    selfDirect: 1,
  }),
];

const BY_ID = new Map<ComboId, ComboDef>(COMBOS.map((combo) => [combo.id, combo]));

export function getCombo(id: ComboId): ComboDef | undefined {
  return BY_ID.get(id);
}

/** Le combo formé par cette paire de faces, quel que soit l'ordre. */
export function findCombo(a: DiceFace, b: DiceFace): ComboDef | undefined {
  return COMBOS.find(
    (combo) =>
      (combo.faces[0] === a && combo.faces[1] === b) ||
      (combo.faces[0] === b && combo.faces[1] === a),
  );
}
