import {
  canArcaneShift,
  canFreeReroll,
  getComboDice,
  getSelectedDice,
  canReserve,
  canUnreserve,
  freeReserveSlots,
  getOffers,
  isLegalTarget,
  opponentOf,
  usableDice,
} from './actions';
import { findCombo, getCombo } from './combos';
import { CLASSES, getClass } from './classes';
import { GAME_CONFIG } from './config';
import {
  canReroll,
  createDie,
  FACE_META,
  isArcaneTarget,
  isAvailable,
  isLocked,
  isReserved,
  isUsable,
  rollFace,
} from './dice';
import { createRng } from './rng';
import type {
  ActionId,
  DiceFace,
  ActionOffer,
  Command,
  Die,
  GameState,
  LogTone,
  Player,
  PlayerId,
  PlayerResolution,
  ComboDef,
  ComboId,
  ShiftTarget,
} from './types';

/* ------------------------------------------------------------------ */
/* Helpers internes                                                    */
/* ------------------------------------------------------------------ */

const PLAYER_NAMES: Record<PlayerId, string> = { P1: 'Joueur 1', P2: 'Joueur 2' };

/** La priorité de manche alterne : P1 ouvre les manches impaires, P2 les paires. */
export function firstPlayerForRound(round: number): PlayerId {
  return round % 2 === 1 ? 'P1' : 'P2';
}

const clone = (state: GameState): GameState => structuredClone(state);

function pushLog(
  draft: GameState,
  player: PlayerId | null,
  text: string,
  tone: LogTone = 'neutral',
): void {
  draft.log.push({
    id: draft.nextLogId,
    round: draft.turn.round,
    player,
    text,
    tone,
  });
  draft.nextLogId += 1;
  if (draft.log.length > 200) draft.log.splice(0, draft.log.length - 200);
}

function findDie(player: Player, dieId: string): Die | undefined {
  return player.dice.find((die) => die.id === dieId);
}

function consume(draft: GameState, playerId: PlayerId, dieIds: string[]): void {
  for (const id of dieIds) {
    const die = findDie(draft.players[playerId], id);
    if (die) {
      die.status = 'consumed';
      die.markedForReroll = false;
    }
  }
}

function facesLabel(player: Player, dieIds: string[]): string {
  return dieIds
    .map((id) => findDie(player, id))
    .filter((die): die is Die => Boolean(die))
    .map((die) => FACE_META[die.face].symbol)
    .join(' ');
}

function makePlayer(id: PlayerId, classId: keyof typeof CLASSES): Player {
  return {
    id,
    name: PLAYER_NAMES[id],
    classId,
    hp: GAME_CONFIG.MAX_HP,
    dice: [],
    pendingDamage: 0,
    defense: 0,
    rerollsLeft: GAME_CONFIG.FREE_REROLLS_PER_ROUND,
    committed: [],
    combos: [],
  };
}

/* ------------------------------------------------------------------ */
/* État initial                                                        */
/* ------------------------------------------------------------------ */

export function createInitialState(): GameState {
  return {
    players: {
      P1: makePlayer('P1', 'PYROMANCER'),
      P2: makePlayer('P2', 'BERSERKER'),
    },
    turn: {
      round: 0,
      phase: 'SETUP',
      activePlayer: 'P1',
      selectedDiceIds: [],
      comboDiceIds: [],
      pendingAction: null,
      rerollAnimating: false,
    },
    log: [],
    nextLogId: 1,
    nextActionId: 1,
    rng: createRng(1),
    lastResolution: null,
    winner: null,
  };
}

/* ------------------------------------------------------------------ */
/* Réducteur                                                           */
/* ------------------------------------------------------------------ */

export function reduce(state: GameState, command: Command): GameState {
  switch (command.type) {
    case 'START_GAME':
      return startGame(command.p1Class, command.p2Class, command.seed);

    case 'ROLL_ROUND':
      return state.turn.phase === 'ROLL' ? rollRound(state) : state;

    case 'TOGGLE_REROLL_MARK':
      return toggleRerollMark(state, command.dieId);

    case 'APPLY_REROLL':
      return applyReroll(state);

    case 'END_REROLL':
      return endReroll(state);

    case 'CONFIRM_REROLL':
      return endReroll(applyReroll(state));

    case 'TIMEOUT_PHASE':
      return timeoutPhase(state, command);

    case 'TOGGLE_SELECT':
      return toggleSelect(state, command.dieId);

    case 'ADD_TO_COMBO':
      return addToCombo(state, command.dieId);

    case 'FREE_REROLL':
      return freeReroll(state, command.dieId);

    case 'BEGIN_ILLUSION':
      return beginIllusion(state, command.dieId);

    case 'CLEAR_SELECTION': {
      if (state.turn.pendingAction) return state;
      const draft = clone(state);
      draft.turn.selectedDiceIds = [];
      return draft;
    }

    case 'BEGIN_ACTION':
      return beginAction(state, command.actionId);

    case 'CANCEL_ACTION': {
      if (!state.turn.pendingAction) return state;
      const draft = clone(state);
      draft.turn.pendingAction = null;
      // Un combo qui attend encore sa cible n'est pas engagé : l'annulation
      // rend donc la zone Combo et les dés immédiatement disponibles.
      if (state.turn.pendingAction.actionId === 'COMBO') {
        draft.turn.selectedDiceIds = [];
        draft.turn.comboDiceIds = [];
      }
      return draft;
    }

    case 'PICK_TARGET':
      return pickTarget(state, command.dieId);

    case 'LOCK_PICK_DROP':
      return lockPickDrop(state, command.dieId, command.targetDieId);

    case 'NECRO_EXILE_DROP':
      return necroExileDrop(state, command.dieId);

    case 'PICK_FACE':
      return pickFace(state, command.face);

    case 'CANCEL_COMMITTED':
      return cancelCommitted(state, command.committedId);

    case 'RESERVE_DIE':
      return reserveDie(state, command.dieId);

    case 'UNRESERVE_DIE':
      return unreserveDie(state, command.dieId);

    case 'CANCEL_COMBO':
      return cancelCombo(state, command.comboId);

    case 'END_TURN':
      return endTurn(state);

    case 'NEXT_ROUND':
      return nextRound(state);

    case 'RESTART':
      return createInitialState();

    default:
      return state;
  }
}

/* ------------------------------------------------------------------ */
/* Mise en place                                                       */
/* ------------------------------------------------------------------ */

function startGame(
  p1Class: Player['classId'],
  p2Class: Player['classId'],
  seed: number,
): GameState {
  const state = createInitialState();
  state.players.P1 = makePlayer('P1', p1Class);
  state.players.P2 = makePlayer('P2', p2Class);
  state.rng = createRng(seed);
  // Les dés existent dès le départ et gardent leur identité toute la partie :
  // la réserve et l'exil déplacent des dés, ils ne les recréent pas.
  for (const id of ['P1', 'P2'] as const) {
    state.players[id].dice = Array.from({ length: GAME_CONFIG.DICE_COUNT }, (_, i) =>
      createDie(`${id}-${i}`, 'LOCK'),
    );
  }
  state.turn = {
    round: 1,
    phase: 'ROLL',
    activePlayer: firstPlayerForRound(1),
    selectedDiceIds: [],
    comboDiceIds: [],
    pendingAction: null,
    rerollAnimating: false,
  };
  pushLog(
    state,
    null,
    `${getClass(p1Class).name} contre ${getClass(p2Class).name} — ${GAME_CONFIG.MAX_HP} PV chacun.`,
    'system',
  );
  return state;
}

/* ------------------------------------------------------------------ */
/* Phase 1 — lancer commun                                             */
/* ------------------------------------------------------------------ */

/**
 * Les deux joueurs lancent en même temps : le Nécromancien et le Voleur ont
 * besoin d'un pool adverse existant pour cibler quoi que ce soit.
 */
function rollRound(state: GameState): GameState {
  const draft = clone(state);
  const round = draft.turn.round;

  for (const id of ['P1', 'P2'] as const) {
    const player = draft.players[id];
    // Les dés en réserve gardent leur face et ne sont pas relancés (03).
    for (const die of player.dice) {
      if (isReserved(die)) continue;
      const [face, rng] = rollFace(draft.rng);
      draft.rng = rng;
      die.face = face;
      die.status = 'available';
      die.markedForReroll = false;
      die.rollNonce += 1;
    }
    player.pendingDamage = 0;
    player.defense = 0;
    player.rerollsLeft = GAME_CONFIG.FREE_REROLLS_PER_ROUND;
    player.committed = [];
    player.combos = [];
  }

  draft.turn.phase = 'REROLL';
  draft.turn.activePlayer = firstPlayerForRound(round);
  draft.turn.rerollAnimating = false;
  draft.turn.selectedDiceIds = [];
  draft.turn.comboDiceIds = [];
  draft.turn.pendingAction = null;
  draft.lastResolution = null;

  pushLog(draft, null, `Manche ${round} — les dés sont jetés.`, 'system');
  return draft;
}

/* ------------------------------------------------------------------ */
/* Phase 2 — relance gratuite                                          */
/* ------------------------------------------------------------------ */

function toggleRerollMark(state: GameState, dieId: string): GameState {
  if (state.turn.phase !== 'REROLL') return state;
  const active = state.turn.activePlayer;
  const die = findDie(state.players[active], dieId);
  // Un 🔒 est verrouillé : il ne peut pas être marqué pour la relance.
  if (!die || !canReroll(die)) return state;

  const draft = clone(state);
  const target = findDie(draft.players[active], dieId)!;
  target.markedForReroll = !target.markedForReroll;
  return draft;
}

/**
 * Joue la relance et s'arrête là : les dés doivent pouvoir être vus rouler
 * avant que la main change. C'est `END_REROLL` qui passe au joueur suivant.
 */
function applyReroll(state: GameState): GameState {
  if (state.turn.phase !== 'REROLL' || state.turn.rerollAnimating) return state;
  const draft = clone(state);
  const active = draft.turn.activePlayer;
  const player = draft.players[active];
  const marked = player.dice.filter((die) => die.markedForReroll && canReroll(die));

  if (marked.length === 0 || player.rerollsLeft <= 0) {
    for (const die of player.dice) die.markedForReroll = false;
    pushLog(draft, active, 'Conserve son lancer.', 'neutral');
    return draft;
  }

  const before = marked.map((die) => FACE_META[die.face].symbol).join(' ');
  for (const die of marked) {
    const [face, rng] = rollFace(draft.rng);
    draft.rng = rng;
    die.face = face;
    die.rollNonce += 1;
    die.markedForReroll = false;
  }
  const after = marked.map((die) => FACE_META[die.face].symbol).join(' ');
  player.rerollsLeft -= 1;
  draft.turn.rerollAnimating = true;
  pushLog(draft, active, `Relance ${before} → ${after}`, 'neutral');
  return draft;
}

/** Le joueur qui ouvre la manche relance puis agit avant son adversaire. */
function endReroll(state: GameState): GameState {
  if (state.turn.phase !== 'REROLL') return state;
  const draft = clone(state);
  draft.turn.rerollAnimating = false;
  const first = firstPlayerForRound(draft.turn.round);
  if (draft.turn.activePlayer === first) {
    draft.turn.activePlayer = opponentOf(first);
  } else {
    draft.turn.phase = 'ACTION';
    draft.turn.activePlayer = first;
  }
  draft.turn.selectedDiceIds = [];
  draft.turn.comboDiceIds = [];
  return draft;
}

/**
 * Un compte à rebours d'interface peut arriver en retard après un changement
 * de main. La phase, le joueur et la manche sont donc vérifiés par le moteur
 * avant toute validation automatique.
 */
function timeoutPhase(
  state: GameState,
  command: Extract<Command, { type: 'TIMEOUT_PHASE' }>,
): GameState {
  if (
    state.turn.round !== command.round ||
    state.turn.phase !== command.phase ||
    state.turn.activePlayer !== command.playerId ||
    state.turn.rerollAnimating
  ) {
    return state;
  }

  const draft = clone(state);
  const active = draft.turn.activePlayer;
  draft.turn.pendingAction = null;
  draft.turn.selectedDiceIds = [];
  draft.turn.comboDiceIds = [];
  pushLog(
    draft,
    active,
    command.phase === 'ROLL'
      ? 'Temps écoulé : lancer automatique.'
      : 'Temps écoulé : phase validée automatiquement.',
    'system',
  );

  if (command.phase === 'ROLL') return rollRound(draft);
  return command.phase === 'REROLL' ? endReroll(applyReroll(draft)) : endTurn(draft);
}

/* ------------------------------------------------------------------ */
/* Phases 3 & 4 — capacités et utilisation des dés                     */
/* ------------------------------------------------------------------ */

function toggleSelect(state: GameState, dieId: string): GameState {
  const { phase, pendingAction } = state.turn;
  // La sélection existe dès la première manipulation : on y prépare déjà des
  // combos et on y met des dés en réserve (03).
  if ((phase !== 'REROLL' && phase !== 'ACTION') || pendingAction) return state;
  const active = state.turn.activePlayer;
  const die = findDie(state.players[active], dieId);
  if (!die || !isAvailable(die)) return state;

  const draft = clone(state);
  const selected = draft.turn.selectedDiceIds;
  const index = selected.indexOf(dieId);
  if (index >= 0) selected.splice(index, 1);
  else selected.push(dieId);

  return draft;
}

/** Un combo est engagé uniquement depuis sa zone de glisser-déposer. */
function addToCombo(state: GameState, dieId: string): GameState {
  const { phase, pendingAction } = state.turn;
  if ((phase !== 'REROLL' && phase !== 'ACTION') || pendingAction) return state;
  const active = state.turn.activePlayer;
  const die = findDie(state.players[active], dieId);
  if (!die || !isUsable(die)) return state;

  const draft = clone(state);
  if (draft.turn.comboDiceIds.includes(dieId)) return state;
  if (getComboDice(draft, active).length >= 2) draft.turn.comboDiceIds = [];
  draft.turn.comboDiceIds.push(dieId);

  const pair = getComboDice(draft, active);
  if (pair.length !== 2 || !findCombo(pair[0].face, pair[1].face)) return draft;
  draft.turn.selectedDiceIds = [...draft.turn.comboDiceIds];
  // Les combos qui demandent une cible restent visibles dans la zone Combo
  // pendant ce choix. Les autres sont consommés immédiatement par applyOffer.
  const offer = getOffers(draft, active).find((candidate) => candidate.id === 'COMBO');
  if (!offer) {
    draft.turn.selectedDiceIds = [];
    draft.turn.comboDiceIds = [];
    return draft;
  }
  return beginAction(draft, 'COMBO');
}

/**
 * Relance libre du ✨ : un clic sur le dé, gratuit, sans le consommer et sans
 * entamer la relance de la manche. Répétable tant qu'il retombe sur ✨.
 */
function freeReroll(state: GameState, dieId: string): GameState {
  const active = state.turn.activePlayer;
  const die = findDie(state.players[active], dieId);
  if (!die || !canFreeReroll(state, active, die)) return state;

  const draft = clone(state);
  const target = findDie(draft.players[active], dieId)!;
  const from = target.face;
  const [face, rng] = rollFace(draft.rng);
  draft.rng = rng;
  target.face = face;
  target.rollNonce += 1;
  target.markedForReroll = false;
  // Le dé relancé n'est plus forcément jouable dans la sélection en cours.
  draft.turn.selectedDiceIds = draft.turn.selectedDiceIds.filter((id) => id !== dieId);
  draft.turn.comboDiceIds = draft.turn.comboDiceIds.filter((id) => id !== dieId);
  pushLog(
    draft,
    active,
    `✨ Relance libre : ${FACE_META[from].symbol} devient ${FACE_META[face].symbol}.`,
    'magic',
  );
  return draft;
}

/** Prépare l'Illusion depuis le clic direct sur le ✨ de l'Arcaniste. */
function beginIllusion(state: GameState, dieId: string): GameState {
  const active = state.turn.activePlayer;
  const die = findDie(state.players[active], dieId);
  if (!die || !canArcaneShift(state, active, die)) return state;

  const draft = clone(state);
  draft.turn.selectedDiceIds = [dieId];
  draft.turn.comboDiceIds = [];
  return beginAction(draft, 'ILLUSION');
}

function beginAction(state: GameState, actionId: ActionId): GameState {
  const { phase, pendingAction } = state.turn;
  // Les combos se préparent dès la 1re manipulation ; `getOffers` s'y limite
  // déjà aux combos, donc rien d'autre ne peut passer par cette porte.
  if ((phase !== 'ACTION' && phase !== 'REROLL') || pendingAction) return state;
  const active = state.turn.activePlayer;
  const offer = getOffers(state, active).find((candidate) => candidate.id === actionId);
  if (!offer) return state;

  // Sans cible et sans direction : exécution immédiate.
  if (offer.targetScope === 'none' && !offer.needsFace) {
    return applyOffer(clone(state), active, offer, null, null);
  }

  const draft = clone(state);
  draft.turn.pendingAction = {
    actionId: offer.id,
    comboId: offer.comboId,
    label: offer.label,
    targetScope: offer.targetScope,
    needsFace: offer.needsFace,
    // Une action sans cible qui demande une direction (Transmutation)
    // s'applique au dé sélectionné lui-même.
    targetDieId: offer.targetScope === 'none' ? offer.diceIds[0] : null,
    diceIds: offer.diceIds,
    damage: offer.damage,
    defense: offer.defense,
  };
  return draft;
}

function pickTarget(state: GameState, dieId: string): GameState {
  const pending = state.turn.pendingAction;
  if (!pending) return state;
  const active = state.turn.activePlayer;

  const ownerId = pending.targetScope === 'ownDie' ? active : opponentOf(active);
  const die = findDie(state.players[ownerId], dieId);
  if (!die || !isLegalTarget(pending.actionId, die)) return state;
  // Un dé engagé dans l'action ne peut pas être sa propre cible.
  if (ownerId === active && pending.diceIds.includes(dieId)) return state;

  if (pending.needsFace) {
    const draft = clone(state);
    draft.turn.pendingAction!.targetDieId = dieId;
    return draft;
  }

  const offer = toOffer(pending);
  return applyOffer(clone(state), active, offer, dieId, null);
}

/**
 * Raccourci d'interface pour le geste du Voleur. Les mêmes contraintes que le
 * parcours sélection → action → cible sont vérifiées ici, côté moteur.
 */
function lockPickDrop(state: GameState, dieId: string, targetDieId: string): GameState {
  if ((state.turn.phase !== 'REROLL' && state.turn.phase !== 'ACTION') || state.turn.pendingAction) {
    return state;
  }
  const active = state.turn.activePlayer;
  const player = state.players[active];
  const own = findDie(player, dieId);
  const target = findDie(state.players[opponentOf(active)], targetDieId);
  if (
    !getClass(player.classId).canSwap ||
    !own ||
    !isAvailable(own) ||
    !isLocked(own) ||
    !target ||
    !isLegalTarget('LOCK_PICK', target)
  ) {
    return state;
  }

  return applyOffer(
    clone(state),
    active,
    {
      id: 'LOCK_PICK',
      label: 'Crochetage',
      detail: 'Échange ce 🔒 contre un dé adverse',
      damage: 0,
      defense: 0,
      targetScope: 'enemyDie',
      needsFace: false,
      diceIds: [dieId],
    },
    targetDieId,
    null,
  );
}

/** Raccourci d'interface pour déposer un 💀 du Nécromancien en réserve adverse. */
function necroExileDrop(state: GameState, dieId: string): GameState {
  if ((state.turn.phase !== 'REROLL' && state.turn.phase !== 'ACTION') || state.turn.pendingAction) {
    return state;
  }
  const active = state.turn.activePlayer;
  const player = state.players[active];
  const skull = findDie(player, dieId);
  if (
    !getClass(player.classId).canCurse ||
    !skull ||
    !isUsable(skull) ||
    skull.face !== 'SKULL' ||
    freeReserveSlots(state, opponentOf(active)) === 0
  ) {
    return state;
  }

  return applyOffer(
    clone(state),
    active,
    {
      id: 'NECRO_EXILE',
      label: 'Exil',
      detail: `Ce 💀 hante la réserve adverse : −${GAME_CONFIG.EXILE_DAMAGE_PER_SKULL} PV par tour`,
      damage: 0,
      defense: 0,
      targetScope: 'none',
      needsFace: false,
      diceIds: [dieId],
    },
    null,
    null,
  );
}

function pickFace(state: GameState, face: ShiftTarget): GameState {
  const pending = state.turn.pendingAction;
  if (!pending || !pending.targetDieId) return state;
  // Le 🔒 est opposé au ✨ sur le dé : il n'est jamais atteignable.
  if (!isArcaneTarget(face)) return state;
  const offer = toOffer(pending);
  return applyOffer(clone(state), state.turn.activePlayer, offer, pending.targetDieId, face);
}

function toOffer(pending: NonNullable<GameState['turn']['pendingAction']>): ActionOffer {
  return {
    id: pending.actionId,
    comboId: pending.comboId,
    label: pending.label,
    detail: '',
    damage: pending.damage,
    defense: pending.defense,
    targetScope: pending.targetScope,
    needsFace: pending.needsFace,
    diceIds: pending.diceIds,
  };
}

/** Applique une action sur un brouillon d'état (déjà cloné). */
function applyOffer(
  draft: GameState,
  playerId: PlayerId,
  offer: ActionOffer,
  targetDieId: string | null,
  face: ShiftTarget | null,
): GameState {
  const player = draft.players[playerId];
  const enemy = draft.players[opponentOf(playerId)];
  const used = facesLabel(player, offer.diceIds);
  // Relevé des faces avant consommation / modification, pour la liste d'actions.
  const engagedFaces = offer.diceIds
    .map((id) => findDie(player, id))
    .filter((die): die is Die => Boolean(die))
    .map((die) => die.face);

  switch (offer.id) {
    case 'ATTACK': {
      player.pendingDamage += offer.damage;
      consume(draft, playerId, offer.diceIds);
      pushLog(
        draft,
        playerId,
        `${used} → ${offer.label} : ${offer.damage} dégât${offer.damage > 1 ? 's' : ''} en attente.`,
        'damage',
      );
      break;
    }

    case 'GUARD': {
      player.defense += offer.defense;
      consume(draft, playerId, offer.diceIds);
      pushLog(draft, playerId, `${used} → ${offer.label} : +${offer.defense} défense.`, 'defense');
      break;
    }

    case 'ILLUSION': {
      // L'Arcaniste transforme CE dé vers une face voisine du cycle.
      // Le dé n'est pas consommé : il devient utilisable sous sa nouvelle face.
      const target = findDie(player, offer.diceIds[0]);
      if (!target || !face || !isArcaneTarget(face)) return draft;
      const from = target.face;
      target.face = face;
      target.rollNonce += 1;
      pushLog(
        draft,
        playerId,
        `✨ Illusion : ${FACE_META[from].symbol} devient ${FACE_META[target.face].symbol}.`,
        'magic',
      );
      break;
    }

    case 'NECRO_EXILE': {
      // Le 💀 quitte définitivement le pool du Nécromancien pour hanter la
      // réserve adverse : −1 PV par tour et une place de réserve en moins.
      const skull = findDie(player, offer.diceIds[0]);
      if (!skull) return draft;
      player.dice = player.dice.filter((die) => die.id !== skull.id);
      skull.status = 'reserved';
      skull.exiled = true;
      skull.markedForReroll = false;
      enemy.dice.push(skull);
      pushLog(
        draft,
        playerId,
        `💀 Exil : un 💀 hante la réserve adverse jusqu’à la fin de la partie.`,
        'magic',
      );
      break;
    }

    case 'COMBO': {
      const def = offer.comboId ? getCombo(offer.comboId) : undefined;
      if (!def) return draft;

      // Corruption du destin et Transmutation s'exécutent immédiatement (05).
      if (def.target === 'enemyDie') {
        const victim = targetDieId ? findDie(enemy, targetDieId) : undefined;
        if (!victim) return draft;
        const from = victim.face;
        const [newFace, rng] = rollFace(draft.rng);
        draft.rng = rng;
        victim.face = newFace;
        victim.rollNonce += 1;
        pushLog(
          draft,
          playerId,
          `${def.name} : le ${FACE_META[from].symbol} adverse est relancé en ${FACE_META[newFace].symbol}.`,
          'magic',
        );
      } else if (def.target === 'ownDie') {
        const own = targetDieId ? findDie(player, targetDieId) : undefined;
        if (!own) return draft;
        const from = own.face;
        own.face = 'SWORD';
        own.rollNonce += 1;
        pushLog(
          draft,
          playerId,
          `${def.name} : ${FACE_META[from].symbol} devient ⚔️.`,
          'magic',
        );
      } else {
        pushLog(draft, playerId, `${used} → ${def.name} : ${def.detail}.`, 'magic');
      }

      consume(draft, playerId, offer.diceIds);
      player.combos.push({
        id: draft.nextActionId,
        comboId: def.id,
        name: def.name,
        detail: def.detail,
        faces: [engagedFaces[0], engagedFaces[1]] as [DiceFace, DiceFace],
        diceIds: offer.diceIds,
      });
      draft.nextActionId += 1;
      draft.turn.selectedDiceIds = [];
      draft.turn.comboDiceIds = [];
      draft.turn.pendingAction = null;
      return draft;
    }

    case 'LOCK_PICK': {
      const own = findDie(player, offer.diceIds[0]);
      const target = targetDieId ? findDie(enemy, targetDieId) : undefined;
      if (!own || !target) return draft;
      const mine = own.face;
      own.face = target.face;
      target.face = mine;
      own.rollNonce += 1;
      target.rollNonce += 1;
      pushLog(
        draft,
        playerId,
        `🔒 Crochetage : récupère ${FACE_META[own.face].symbol} et laisse 🔒 à l’adversaire.`,
        'magic',
      );
      break;
    }

  }

  player.committed.push({
    id: draft.nextActionId,
    actionId: offer.id,
    label: offer.label,
    detail: committedDetail(offer),
    damage: offer.damage,
    defense: offer.defense,
    faces: engagedFaces,
    diceIds: offer.diceIds,
    // Attaques et gardes ne font que consommer des dés : réversible.
    // Les manipulations ont touché au hasard : on ne revient pas dessus.
    cancellable: offer.id === 'ATTACK' || offer.id === 'GUARD',
  });
  draft.nextActionId += 1;

  draft.turn.selectedDiceIds = [];
  draft.turn.comboDiceIds = [];
  draft.turn.pendingAction = null;
  return draft;
}

const COMMITTED_DETAIL: Partial<Record<ActionId, string>> = {
  ILLUSION: 'dé transformé',
  NECRO_EXILE: '💀 exilé',
  LOCK_PICK: 'dé échangé',
};

function committedDetail(offer: ActionOffer): string {
  if (offer.damage > 0) return `${offer.damage} dégât${offer.damage > 1 ? 's' : ''}`;
  if (offer.defense > 0) return `${offer.defense} défense`;
  return COMMITTED_DETAIL[offer.id] ?? 'effet appliqué';
}

/** Annule une action déjà validée : rend les dés et retire ses effets. */
function cancelCommitted(state: GameState, committedId: number): GameState {
  if (state.turn.phase !== 'ACTION' || state.turn.pendingAction) return state;
  const active = state.turn.activePlayer;
  const entry = state.players[active].committed.find((item) => item.id === committedId);
  if (!entry || !entry.cancellable) return state;

  const draft = clone(state);
  const player = draft.players[active];
  for (const id of entry.diceIds) {
    const die = findDie(player, id);
    if (die) die.status = 'available';
  }
  player.pendingDamage -= entry.damage;
  player.defense -= entry.defense;
  player.committed = player.committed.filter((item) => item.id !== committedId);
  draft.turn.selectedDiceIds = [];
  draft.turn.comboDiceIds = [];
  pushLog(draft, active, `${entry.label} annulé — dés rendus.`, 'neutral');
  return draft;
}

/* ------------------------------------------------------------------ */
/* Réserve                                                             */
/* ------------------------------------------------------------------ */

function reserveDie(state: GameState, dieId: string): GameState {
  const active = state.turn.activePlayer;
  const die = findDie(state.players[active], dieId);
  if (!die || !canReserve(state, active, die)) return state;

  const draft = clone(state);
  const target = findDie(draft.players[active], dieId)!;
  target.status = 'reserved';
  target.markedForReroll = false;
  draft.turn.selectedDiceIds = draft.turn.selectedDiceIds.filter((id) => id !== dieId);
  draft.turn.comboDiceIds = draft.turn.comboDiceIds.filter((id) => id !== dieId);
  pushLog(
    draft,
    active,
    `${FACE_META[target.face].symbol} mis en réserve (${freeReserveSlots(draft, active)} place${freeReserveSlots(draft, active) > 1 ? 's' : ''} restante${freeReserveSlots(draft, active) > 1 ? 's' : ''}).`,
    'neutral',
  );
  return draft;
}

function unreserveDie(state: GameState, dieId: string): GameState {
  const active = state.turn.activePlayer;
  const die = findDie(state.players[active], dieId);
  if (!die || !canUnreserve(state, active, die)) return state;

  const draft = clone(state);
  const target = findDie(draft.players[active], dieId)!;
  target.status = 'available';
  pushLog(draft, active, `${FACE_META[target.face].symbol} sort de la réserve.`, 'neutral');
  return draft;
}

/* ------------------------------------------------------------------ */
/* Combos                                                              */
/* ------------------------------------------------------------------ */

function cancelCombo(state: GameState, comboId: number): GameState {
  if (state.turn.phase !== 'ACTION' && state.turn.phase !== 'REROLL') return state;
  if (state.turn.pendingAction) return state;
  const active = state.turn.activePlayer;
  const entry = state.players[active].combos.find((item) => item.id === comboId);
  if (!entry) return state;
  // Les combos à effet immédiat ont déjà touché au hasard : pas de retour.
  const def = getCombo(entry.comboId);
  if (!def || def.target !== 'none') return state;

  const draft = clone(state);
  const player = draft.players[active];
  for (const id of entry.diceIds) {
    const die = findDie(player, id);
    if (die) die.status = 'available';
  }
  player.combos = player.combos.filter((item) => item.id !== comboId);
  draft.turn.selectedDiceIds = [];
  draft.turn.comboDiceIds = [];
  pushLog(draft, active, `${entry.name} annulé — dés rendus.`, 'neutral');
  return draft;
}

/**
 * Engage automatiquement tout ce que les dés encore disponibles d'un joueur
 * peuvent produire : la meilleure attaque avec les ⚔️/🔥, la garde avec les 🛡️.
 * Les capacités (✨ 💀 🔒) ne sont pas automatisables — elles demandent une
 * cible ou une direction — et restent donc à la main du joueur.
 */
function autoUse(state: GameState, playerId: PlayerId): GameState {
  let draft = state;
  for (const kind of ['ATTACK', 'GUARD'] as const) {
    const ids = draft.players[playerId].dice
      .filter(isUsable)
      .filter((die) =>
        kind === 'ATTACK' ? die.face === 'SWORD' || die.face === 'FLAME' : die.face === 'SHIELD',
      )
      .map((die) => die.id);
    if (ids.length === 0) continue;

    draft.turn.selectedDiceIds = ids;
    const offer = getOffers(draft, playerId).find((candidate) => candidate.id === kind);
    if (!offer) {
      draft.turn.selectedDiceIds = [];
      continue;
    }
    draft = applyOffer(draft, playerId, offer, null, null);
  }
  draft.turn.selectedDiceIds = [];
  return draft;
}

/**
 * Résultat de la manche tel qu'il tomberait si on validait maintenant : les
 * dés encore en main des deux camps sont comptés, puisqu'ils le seront de
 * toute façon à la validation du tour.
 */
export function projectResolution(state: GameState): Record<PlayerId, PlayerResolution> {
  if (state.turn.phase !== 'ACTION') return computeResolution(state);
  let draft = clone(state);
  draft = autoUse(draft, 'P1');
  draft = autoUse(draft, 'P2');
  return computeResolution(draft);
}

/* ------------------------------------------------------------------ */
/* Fin de tour et résolution                                           */
/* ------------------------------------------------------------------ */

function endTurn(state: GameState): GameState {
  if (state.turn.phase !== 'ACTION') return state;
  let draft = clone(state);
  draft.turn.pendingAction = null;
  draft.turn.selectedDiceIds = [];
  draft.turn.comboDiceIds = [];

  // Valider le tour compte automatiquement tous les dés encore utilisables :
  // aucun dé ne peut plus être gâché par oubli.
  draft = autoUse(draft, draft.turn.activePlayer);
  draft.turn.selectedDiceIds = [];

  const first = firstPlayerForRound(draft.turn.round);
  if (draft.turn.activePlayer === first) {
    draft.turn.activePlayer = opponentOf(first);
    return draft;
  }
  return resolveRound(draft);
}

function countRemainingSkulls(player: Player): number {
  const profile = getClass(player.classId);
  if (profile.immuneToSkull) return 0;
  return player.dice.filter((die) => isAvailable(die) && die.face === 'SKULL').length;
}

/**
 * Résolution simultanée : les deux joueurs appliquent leurs dégâts en même
 * temps, la défense annoncée pendant la manche absorbe ce qui arrive.
 * (Structure volontairement indépendante de l'ordre des tours.)
 */
/**
 * Calcule le résultat de la manche SANS rien modifier.
 * Utilisée par la résolution ET par l'affichage du décompte en cours : les
 * deux ne peuvent donc pas diverger.
 */
export function computeResolution(state: GameState): Record<PlayerId, PlayerResolution> {
  const ids = ['P1', 'P2'] as const;
  const summary = {} as Record<PlayerId, PlayerResolution>;

  const combosOf = (id: PlayerId): ComboDef[] =>
    state.players[id].combos
      .map((prepared) => getCombo(prepared.comboId))
      .filter((def): def is ComboDef => Boolean(def));

  const sum = (id: PlayerId, key: keyof ComboDef): number =>
    combosOf(id).reduce((total, def) => total + (def[key] as number), 0);

  // 1 — soins préparés (Restauration), plafonnés au maximum de PV.
  const healed = {} as Record<PlayerId, number>;
  const hpAfterHeal = {} as Record<PlayerId, number>;
  for (const id of ids) {
    const player = state.players[id];
    const target = Math.min(GAME_CONFIG.MAX_HP, player.hp + sum(id, 'heal'));
    healed[id] = target - player.hp;
    hpAfterHeal[id] = target;
  }

  // 2 — défense totale, puis 3 — réductions adverses (Frappe précise).
  const defense = {} as Record<PlayerId, number>;
  const defenseLost = {} as Record<PlayerId, number>;
  for (const id of ids) {
    const raw = state.players[id].defense + sum(id, 'defense');
    const down = sum(opponentOf(id), 'enemyDefenseDown');
    defenseLost[id] = Math.min(raw, down);
    defense[id] = Math.max(0, raw - down);
  }

  // 4 — attaque totale.
  const attack = {} as Record<PlayerId, number>;
  for (const id of ids) attack[id] = state.players[id].pendingDamage + sum(id, 'attack');

  for (const id of ids) {
    const player = state.players[id];
    const foe = opponentOf(id);
    const incoming = attack[foe];

    // 5 — dégâts normaux, absorbés par la défense.
    const blocked = Math.min(defense[id], incoming);
    const damageThrough = Math.max(0, incoming - defense[id]);

    // 7 — dégâts directs, qui ignorent la défense.
    const profile = getClass(player.classId);
    const skulls = profile.immuneToSkull
      ? 0
      : player.dice.filter((die) => isUsable(die) && die.face === 'SKULL').length;
    const skullDamage = skulls * GAME_CONFIG.SKULL_SELF_DAMAGE;
    const exiled = player.dice.filter((die) => isReserved(die) && die.exiled).length;
    const exileDamage = exiled * GAME_CONFIG.EXILE_DAMAGE_PER_SKULL;
    const selfCost = sum(id, 'selfDirect');

    // 8 — effets conditionnels : ils ne se déclenchent que si CE joueur a
    //     réellement produit une attaque normale, même entièrement bloquée.
    const attacked = attack[id] > 0;
    const directTaken =
      sum(foe, 'enemyDirect') + (attacked ? sum(foe, 'riposte') + sum(foe, 'burn') : 0);

    // 6 puis 7-8 — application, PV plancher à 0.
    const hpAfterOffense = Math.max(0, hpAfterHeal[id] - damageThrough);
    const directTotal = skullDamage + exileDamage + selfCost + directTaken;

    summary[id] = {
      damageDealt: attack[id],
      defense: defense[id],
      defenseLost: defenseLost[id],
      blocked,
      damageThrough,
      skulls,
      skullDamage,
      exileDamage,
      directTaken,
      selfCost,
      healed: healed[id],
      damageTaken: damageThrough + directTotal,
      hpBefore: player.hp,
      hpAfterOffense,
      hpAfter: Math.max(0, hpAfterOffense - directTotal),
    };
  }

  return summary;
}

function resolveRound(draft: GameState): GameState {
  const summary = computeResolution(draft);

  // 4 & 6 — appliquer simultanément, puis mettre les PV à jour.
  for (const id of ['P1', 'P2'] as const) {
    const player = draft.players[id];
    const entry = summary[id];
    const incoming = summary[opponentOf(id)].damageDealt;

    if (incoming > 0) {
      pushLog(
        draft,
        opponentOf(id),
        entry.blocked > 0
          ? `${incoming} dégâts → ${entry.blocked} bloqués, ${entry.damageThrough} encaissés par ${player.name}.`
          : `${entry.damageThrough} dégâts encaissés par ${player.name}.`,
        'damage',
      );
    }
    if (entry.healed > 0) {
      pushLog(draft, id, `${player.name} récupère ${entry.healed} PV.`, 'defense');
    }
    if (entry.defenseLost > 0) {
      pushLog(draft, id, `Frappe précise : ${entry.defenseLost} défense arrachée.`, 'magic');
    }
    if (entry.skulls > 0) {
      pushLog(
        draft,
        id,
        `${entry.skulls} 💀 inutilisé${entry.skulls > 1 ? 's' : ''} : ${entry.skullDamage} PV perdu${entry.skullDamage > 1 ? 's' : ''} (la défense n’y peut rien).`,
        'damage',
      );
    }
    if (entry.exileDamage > 0) {
      pushLog(draft, id, `💀 exilés en réserve : ${entry.exileDamage} PV perdus.`, 'damage');
    }
    if (entry.selfCost > 0) {
      pushLog(draft, id, `Coût des combos : ${entry.selfCost} PV.`, 'damage');
    }
    if (entry.directTaken > 0) {
      pushLog(draft, id, `Dégâts directs subis : ${entry.directTaken} PV.`, 'damage');
    }

    player.hp = entry.hpAfter;
    player.pendingDamage = 0;
    // 8 — la défense retombe à 0 après la résolution.
    player.defense = 0;
  }

  draft.lastResolution = { round: draft.turn.round, P1: summary.P1, P2: summary.P2 };

  // 7 — victoire, défaite ou égalité si les deux tombent dans la même résolution.
  const p1Dead = draft.players.P1.hp <= 0;
  const p2Dead = draft.players.P2.hp <= 0;
  if (p1Dead && p2Dead) draft.winner = 'DRAW';
  else if (p1Dead) draft.winner = 'P2';
  else if (p2Dead) draft.winner = 'P1';

  if (draft.winner) {
    pushLog(
      draft,
      null,
      draft.winner === 'DRAW'
        ? 'Double K.O. — match nul.'
        : `${PLAYER_NAMES[draft.winner]} l’emporte !`,
      'system',
    );
  }

  draft.turn.phase = 'RESOLUTION';
  draft.turn.selectedDiceIds = [];
  draft.turn.comboDiceIds = [];
  draft.turn.pendingAction = null;
  return draft;
}

function nextRound(state: GameState): GameState {
  if (state.turn.phase !== 'RESOLUTION') return state;
  const draft = clone(state);
  if (draft.winner) {
    draft.turn.phase = 'GAME_OVER';
    return draft;
  }
  draft.turn.round += 1;
  draft.turn.phase = 'ROLL';
  draft.turn.activePlayer = firstPlayerForRound(draft.turn.round);

  // Table rase AVANT le lancer : sans ça le plateau afficherait encore les dés
  // et les actions de la manche précédente, et les compteurs dérivés (💀, 🔒,
  // projection de dégâts) porteraient sur des dés périmés.
  for (const id of ['P1', 'P2'] as const) {
    const player = draft.players[id];
    // Les dés hors réserve quittent l'écran jusqu'au prochain lancer ;
    // la réserve, elle, persiste avec ses faces.
    for (const die of player.dice) {
      if (!isReserved(die)) die.status = 'consumed';
    }
    player.committed = [];
    player.combos = [];
    player.pendingDamage = 0;
    player.defense = 0;
  }
  draft.turn.selectedDiceIds = [];
  draft.turn.comboDiceIds = [];
  draft.turn.pendingAction = null;
  return draft;
}
