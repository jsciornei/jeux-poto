import { getClass } from './classes';
import { ATTACK_NAMES, GAME_CONFIG, GUARD_NAMES, PYRO_SPELL_NAMES } from './config';
import { findCombo } from './combos';
import { GAME_CONFIG as CFG } from './config';
import { countFaces, isAvailable, isLocked, isReserved, isUsable } from './dice';
import type {
  ActionId,
  DiceFace,
  ActionOffer,
  CharacterClass,
  Die,
  GameState,
  PlayerId,
} from './types';

export function opponentOf(id: PlayerId): PlayerId {
  return id === 'P1' ? 'P2' : 'P1';
}

/** Dés du pool, 🔒 compris (utile pour l'affichage et le Crochetage). */
export function availableDice(state: GameState, id: PlayerId): Die[] {
  return state.players[id].dice.filter(isAvailable);
}

/** Dés réellement exploitables : pool, hors 🔒. */
export function usableDice(state: GameState, id: PlayerId): Die[] {
  return state.players[id].dice.filter(isUsable);
}

/**
 * Dés affichés dans la rangée du joueur : ni en réserve, ni engagés dans un
 * combo. Un dé posé dans une case de combo y reste jusqu'à la résolution, il
 * ne doit donc plus apparaître parmi les dés du tour.
 */
export function poolDice(state: GameState, id: PlayerId): Die[] {
  const engaged = new Set(state.players[id].combos.flatMap((combo) => combo.diceIds));
  return state.players[id].dice.filter((die) => !isReserved(die) && !engaged.has(die.id));
}

export function reservedDice(state: GameState, id: PlayerId): Die[] {
  return state.players[id].dice.filter(isReserved);
}

/** Places de réserve encore libres. */
export function freeReserveSlots(state: GameState, id: PlayerId): number {
  return Math.max(0, CFG.RESERVE_SLOTS - reservedDice(state, id).length);
}

/** Un dé peut-il rejoindre la réserve ? (ni 🔒, ni consommé, ni déjà réservé) */
export function canReserve(state: GameState, playerId: PlayerId, die: Die): boolean {
  const { phase, activePlayer, pendingAction } = state.turn;
  if (phase !== 'REROLL' && phase !== 'ACTION') return false;
  if (pendingAction || activePlayer !== playerId) return false;
  return isUsable(die) && freeReserveSlots(state, playerId) > 0;
}

/**
 * Sortir un dé de la réserve. Autorisé pendant les deux manipulations — le
 * fichier 05 ne le prévoyait que pour la première, mais la réserve doit rester
 * manipulable tout le tour. Un 💀 exilé, lui, ne sort jamais.
 */
export function canUnreserve(state: GameState, playerId: PlayerId, die: Die): boolean {
  const { phase, activePlayer, pendingAction } = state.turn;
  if (phase !== 'REROLL' && phase !== 'ACTION') return false;
  if (pendingAction || activePlayer !== playerId) return false;
  return isReserved(die) && !die.exiled;
}

export function getSelectedDice(state: GameState, id: PlayerId): Die[] {
  const selected = new Set(state.turn.selectedDiceIds);
  return state.players[id].dice.filter((die) => selected.has(die.id) && isAvailable(die));
}

/** Dés présents dans la zone Combo ; ils ne viennent que du glisser-déposer. */
export function getComboDice(state: GameState, id: PlayerId): Die[] {
  const combo = new Set(state.turn.comboDiceIds);
  return state.players[id].dice.filter((die) => combo.has(die.id) && isAvailable(die));
}

/* ------------------------------------------------------------------ */
/* Calcul des dégâts                                                   */
/* ------------------------------------------------------------------ */

/**
 * Dégâts d'une combinaison ⚔️/🔥. Renvoie null si la combinaison est illégale
 * pour cette classe (des 🔥 sans ⚔️ hors Pyromancien).
 *
 * Classe standard : chaque ⚔️ vaut `swordDamage`, chaque 🔥 ajoute +1 à une
 * attaque qui contient au moins un ⚔️.
 * Pyromancien : les 🔥 forment une attaque à part (paliers) ; un ⚔️ ajouté
 * apporte ses propres dégâts — le total est le même que s'il jouait les deux
 * séparément.
 */
export function computeAttackDamage(
  profile: CharacterClass,
  swords: number,
  flames: number,
): number | null {
  if (swords === 0 && flames === 0) return null;

  if (profile.fireSolo) {
    const tiers = GAME_CONFIG.PYRO_FIRE_TIERS;
    const tier = tiers[Math.min(flames, tiers.length - 1)];
    return tier + swords * profile.swordDamage;
  }

  if (swords === 0) return null; // 🔥 seul : sans effet pour les autres classes
  return swords * profile.swordDamage + flames * GAME_CONFIG.FLAME_BONUS;
}

function attackLabel(profile: CharacterClass, swords: number, flames: number): string {
  if (profile.fireSolo && swords === 0) {
    return PYRO_SPELL_NAMES[Math.min(flames, PYRO_SPELL_NAMES.length - 1)];
  }
  if (flames > 0) return ATTACK_NAMES.withFlame;
  return swords > 1 ? ATTACK_NAMES.multi : ATTACK_NAMES.single;
}

/* ------------------------------------------------------------------ */
/* Interactions directes (clic sur un dé)                              */
/* ------------------------------------------------------------------ */

/**
 * ✨ Focus — relance CE dé, d'un simple clic, à n'importe quel moment de son
 * tour. Gratuit, le dé n'est pas consommé, et la relance générale du tour
 * n'est pas entamée. L'Arcaniste fait exception : chez lui le ✨ ouvre le
 * choix de transformation.
 */
export function canFreeReroll(state: GameState, playerId: PlayerId, die: Die): boolean {
  const { phase, activePlayer, pendingAction } = state.turn;
  if (phase !== 'REROLL' && phase !== 'ACTION') return false;
  if (pendingAction || activePlayer !== playerId) return false;
  if (!isUsable(die) || die.face !== 'FOCUS') return false;
  return getClass(state.players[playerId].classId).focusMode === 'selfReroll';
}

/** ✨ de l'Arcaniste : un clic ouvre directement ses quatre transformations. */
export function canArcaneShift(state: GameState, playerId: PlayerId, die: Die): boolean {
  const { phase, activePlayer, pendingAction } = state.turn;
  if ((phase !== 'REROLL' && phase !== 'ACTION') || pendingAction || activePlayer !== playerId) {
    return false;
  }
  if (!isUsable(die) || die.face !== 'FOCUS') return false;
  return getClass(state.players[playerId].classId).focusMode === 'shift';
}

/**
 * Ce que valent les dés ENCORE DISPONIBLES d'un joueur, sans rien dépenser :
 * les dégâts de la meilleure attaque possible et la défense totale.
 * Sert à afficher « ce que ton lancer vaut » à côté de ce qui est déjà engagé.
 */
export function getPotential(
  state: GameState,
  playerId: PlayerId,
): { damage: number; defense: number } {
  const profile = getClass(state.players[playerId].classId);
  const counts = countFaces(usableDice(state, playerId));
  const damage = computeAttackDamage(profile, counts.SWORD, counts.FLAME);
  return {
    damage: damage === null ? 0 : Math.max(0, damage),
    defense: counts.SHIELD * profile.shieldValue,
  };
}

/**
 * Capacité de classe encore disponible dans les dés en main, et qui serait
 * perdue si le joueur validait son tour. Contrairement aux ⚔️/🛡️, ces dés ne
 * peuvent pas être dépensés automatiquement : ils demandent une cible ou une
 * direction. On les signale donc explicitement.
 */
export interface UnusedCapacity {
  face: DiceFace;
  count: number;
  /** Nom de la capacité, accordé au nombre. */
  label: string;
}

export function getUnusedCapacity(
  state: GameState,
  playerId: PlayerId,
): UnusedCapacity | null {
  const profile = getClass(state.players[playerId].classId);
  const mine = state.players[playerId].dice.filter(isAvailable);
  const enemyHasDice = usableDice(state, opponentOf(playerId)).length > 0;
  const plural = (n: number, word: string) => (n > 1 ? `${word}s` : word);

  // Voleur : chaque 🔒 est un crochetage, pas un dé mort.
  if (profile.canSwap && enemyHasDice) {
    const count = mine.filter((die) => die.face === 'LOCK').length;
    if (count > 0) return { face: 'LOCK', count, label: plural(count, 'crochetage') };
  }
  // Nécromancien : chaque 💀 est une contamination.
  if (profile.canCurse && enemyHasDice) {
    const count = mine.filter((die) => die.face === 'SKULL').length;
    if (count > 0) return { face: 'SKULL', count, label: plural(count, 'exil') };
  }
  // Arcaniste : chaque ✨ est une transmutation.
  if (profile.focusMode === 'shift') {
    const count = mine.filter((die) => die.face === 'FOCUS').length;
    if (count > 0) return { face: 'FOCUS', count, label: plural(count, 'illusion') };
  }
  return null;
}

/** Une action peut-elle prendre ce dé pour cible ? */
export function isLegalTarget(actionId: ActionId, die: Die): boolean {
  // Le Crochetage cible un dé adverse `available` ; un 🔒 adverse est déjà
  // verrouillé et ne peut pas être volé.
  return isUsable(die);
}

/* ------------------------------------------------------------------ */
/* Offres d'action                                                     */
/* ------------------------------------------------------------------ */

/**
 * Toutes les actions jouables avec la sélection courante du joueur actif.
 * Fonction pure : l'UI l'appelle à chaque rendu, le moteur à l'exécution.
 */
export function getOffers(state: GameState, playerId: PlayerId): ActionOffer[] {
  const player = state.players[playerId];
  const profile = getClass(player.classId);
  const selected = getSelectedDice(state, playerId);
  if (selected.length === 0) return [];

  const ids = selected.map((die) => die.id);
  const counts = countFaces(selected);
  const offers: ActionOffer[] = [];
  const enemyTargets = usableDice(state, opponentOf(playerId));
  const locked = selected.filter(isLocked);

  /* Combos à deux dés — prioritaires dans la liste */
  if (selected.length === 2 && locked.length === 0) {
    const combo = findCombo(selected[0].face, selected[1].face);
    if (combo) {
      const needsEnemy = combo.target === 'enemyDie';
      const needsOwn = combo.target === 'ownDie';
      const ownTargets = usableDice(state, playerId).filter((die) => !ids.includes(die.id));
      const ready =
        (!needsEnemy || enemyTargets.length > 0) && (!needsOwn || ownTargets.length > 0);
      if (ready) {
        offers.push({
          id: 'COMBO',
          comboId: combo.id,
          label: combo.name,
          detail: combo.detail,
          damage: combo.attack,
          defense: combo.defense,
          targetScope: combo.target,
          needsFace: false,
          diceIds: ids,
        });
      }
    }
  }

  /* Un 🔒 ne participe à rien d'autre qu'au Crochetage */
  if (locked.length > 0 && !(selected.length === 1 && profile.canSwap)) return offers;

  /* ⚔️ / 🔥 — attaque */
  if (counts.SWORD + counts.FLAME === selected.length) {
    const damage = computeAttackDamage(profile, counts.SWORD, counts.FLAME);
    if (damage !== null && damage > 0) {
      offers.push({
        id: 'ATTACK',
        label: attackLabel(profile, counts.SWORD, counts.FLAME),
        detail: `${damage} dégât${damage > 1 ? 's' : ''}`,
        damage,
        defense: 0,
        targetScope: 'none',
        needsFace: false,
        diceIds: ids,
      });
    }
  }

  /* 🛡️ — garde */
  if (counts.SHIELD === selected.length) {
    const defense = counts.SHIELD * profile.shieldValue;
    offers.push({
      id: 'GUARD',
      label: counts.SHIELD > 1 ? GUARD_NAMES.multi : GUARD_NAMES.single,
      detail: `+${defense} défense`,
      damage: 0,
      defense,
      targetScope: 'none',
      needsFace: false,
      diceIds: ids,
    });
  }

  /* ✨ — Arcaniste : transforme CE dé vers une face adjacente */
  if (selected.length === 1 && counts.FOCUS === 1 && profile.focusMode === 'shift') {
    offers.push({
      id: 'ILLUSION',
      label: 'Illusion',
      detail: 'Transforme ce dé (jamais en 🔒)',
      damage: 0,
      defense: 0,
      targetScope: 'none',
      needsFace: true,
      diceIds: ids,
    });
  }

  /* 💀 — Nécromancien : exil dans la réserve adverse */
  if (
    selected.length === 1 &&
    counts.SKULL === 1 &&
    profile.canCurse &&
    freeReserveSlots(state, opponentOf(playerId)) > 0
  ) {
    offers.push({
      id: 'NECRO_EXILE',
      label: 'Exil',
      detail: `Ce 💀 hante la réserve adverse : −${CFG.EXILE_DAMAGE_PER_SKULL} PV par tour`,
      damage: 0,
      defense: 0,
      targetScope: 'none',
      needsFace: false,
      diceIds: ids,
    });
  }

  /* 🔒 — Voleur : crochetage, échange ce dé contre un dé adverse */
  if (
    selected.length === 1 &&
    counts.LOCK === 1 &&
    profile.canSwap &&
    enemyTargets.length > 0
  ) {
    offers.push({
      id: 'LOCK_PICK',
      label: 'Crochetage',
      detail: 'Échange ce 🔒 contre un dé adverse',
      damage: 0,
      defense: 0,
      targetScope: 'enemyDie',
      needsFace: false,
      diceIds: ids,
    });
  }

  // Crochetage, Exil et Illusion sont disponibles dès la première
  // manipulation : les deux joueurs ont déjà lancé leurs dés.
  if (state.turn.phase === 'REROLL') {
    return offers.filter(
      (offer) =>
        offer.id === 'COMBO' ||
        offer.id === 'LOCK_PICK' ||
        offer.id === 'NECRO_EXILE' ||
        offer.id === 'ILLUSION',
    );
  }

  return offers;
}

/**
 * Message d'aide quand la sélection ne produit aucune action.
 * Purement informatif — l'UI l'affiche sous les dés.
 */
export function getSelectionHint(state: GameState, playerId: PlayerId): string | null {
  const selected = getSelectedDice(state, playerId);
  if (selected.length === 0) return null;

  const profile = getClass(state.players[playerId].classId);
  const counts = countFaces(selected);
  const enemyTargets = availableDice(state, opponentOf(playerId));

  // Le Crochetage est la seule capacité utilisable dès la première manipulation.
  if (state.turn.phase === 'REROLL') {
    if (selected.length === 2 && findCombo(selected[0].face, selected[1].face)) {
      return 'Ce combo se prépare en glissant les dés dans la zone Combo.';
    }
    return selected.length === 2
      ? 'Ces deux dés ne forment aucun combo.'
      : 'Ici : combos (2 dés), réserve, Crochetage avec un 🔒, Exil avec un 💀 et Illusion avec un ✨.';
  }

  if (selected.length === 2 && findCombo(selected[0].face, selected[1].face)) {
    return 'Ce combo se prépare en glissant les dés dans la zone Combo.';
  }

  if (counts.FLAME > 0 && counts.SWORD === 0 && !profile.fireSolo) {
    return 'Le 🔥 ne blesse pas seul : ajoutez au moins un ⚔️ à la sélection.';
  }
  if (counts.SKULL > 0 && !profile.canCurse) {
    return 'Le 💀 est inutilisable : relancez-le, sinon il coûtera 1 PV par 💀 à la résolution.';
  }
  if (counts.LOCK > 0 && !profile.canSwap) {
    return 'Le 🔒 n’a aucun effet pour cette classe : dé perdu pour ce tour.';
  }
  if ((counts.SKULL > 0 || counts.LOCK > 0) && enemyTargets.length === 0) {
    return 'Plus aucun dé adverse disponible à cibler.';
  }
  if (counts.FOCUS > 0 && selected.length > 1) {
    return 'Le ✨ s’utilise seul, un dé à la fois.';
  }
  if (counts.SHIELD > 0 && counts.SHIELD !== selected.length) {
    return 'Le 🛡️ ne se combine pas avec une attaque : utilisez-le séparément.';
  }
  return 'Cette combinaison ne produit aucun effet.';
}
