import { randomBytes, randomInt } from 'node:crypto';
import { CLASSES } from './classes';
import { GAME_CONFIG } from './config';
import { createInitialState, firstPlayerForRound, reduce } from './engine';
import type { ClassId, Command, GameState, PlayerId } from './types';

const MATCH_TTL_MS = 24 * 60 * 60 * 1000;

const CLIENT_COMMANDS = new Set<Command['type']>([
  'ROLL_ROUND',
  'TOGGLE_REROLL_MARK',
  'APPLY_REROLL',
  'CONFIRM_REROLL',
  'TOGGLE_SELECT',
  'ADD_TO_COMBO',
  'FREE_REROLL',
  'BEGIN_ILLUSION',
  'CLEAR_SELECTION',
  'BEGIN_ACTION',
  'CANCEL_ACTION',
  'PICK_TARGET',
  'LOCK_PICK_DROP',
  'NECRO_EXILE_DROP',
  'PICK_FACE',
  'CANCEL_COMMITTED',
  'RESERVE_DIE',
  'UNRESERVE_DIE',
  'CANCEL_COMBO',
  'END_TURN',
  'NEXT_ROUND',
]);

interface Seat {
  classId: ClassId;
  token: string;
}

interface OnlineMatch {
  id: string;
  createdAt: number;
  seats: Partial<Record<PlayerId, Seat>>;
  state: GameState | null;
  version: number;
  deadlineAt: number | null;
  commandVersions: Map<string, number>;
}

export interface OnlineSnapshot {
  id: string;
  version: number;
  you: PlayerId;
  status: 'WAITING' | 'PLAYING';
  players: Record<PlayerId, { classId: ClassId | null }>;
  state: GameState | null;
  deadlineAt: number | null;
}

export class OnlineMatchError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

declare global {
  var diceDuelMatches: Map<string, OnlineMatch> | undefined;
}

const matches = globalThis.diceDuelMatches ?? new Map<string, OnlineMatch>();
globalThis.diceDuelMatches = matches;

function newSecret(bytes = 18): string {
  return randomBytes(bytes).toString('base64url');
}

function matchId(): string {
  return randomBytes(5).toString('hex').toUpperCase();
}

function playerForToken(match: OnlineMatch, token: string): PlayerId {
  for (const id of ['P1', 'P2'] as const) {
    if (match.seats[id]?.token === token) return id;
  }
  throw new OnlineMatchError('Cette place de joueur n’est pas reconnue.', 401);
}

function getMatch(id: string): OnlineMatch {
  cleanupExpiredMatches();
  const match = matches.get(id.toUpperCase());
  if (!match) throw new OnlineMatchError('Salon introuvable ou expiré.', 404);
  return match;
}

function snapshot(match: OnlineMatch, you: PlayerId): OnlineSnapshot {
  return {
    id: match.id,
    version: match.version,
    you,
    status: match.state ? 'PLAYING' : 'WAITING',
    players: {
      P1: { classId: match.seats.P1?.classId ?? null },
      P2: { classId: match.seats.P2?.classId ?? null },
    },
    state: match.state,
    deadlineAt: match.deadlineAt,
  };
}

function timedPhase(state: GameState): boolean {
  return state.turn.phase === 'ROLL' || state.turn.phase === 'REROLL' || state.turn.phase === 'ACTION';
}

function setDeadline(match: OnlineMatch, previous: GameState | null, now: number): void {
  const state = match.state;
  if (!state) {
    match.deadlineAt = null;
    return;
  }

  if (state.turn.rerollAnimating) {
    if (!previous?.turn.rerollAnimating) {
      match.deadlineAt = now + GAME_CONFIG.REROLL_HANDOVER_MS;
    }
    return;
  }

  const ownerChanged =
    previous?.turn.phase !== state.turn.phase ||
    previous?.turn.activePlayer !== state.turn.activePlayer ||
    previous?.turn.rerollAnimating !== state.turn.rerollAnimating;
  if (timedPhase(state) && ownerChanged) {
    match.deadlineAt = now + (
      state.turn.phase === 'ROLL'
        ? GAME_CONFIG.ROLL_TIME_LIMIT_MS
        : GAME_CONFIG.TURN_TIME_LIMIT_MS
    );
  } else if (!timedPhase(state)) {
    match.deadlineAt = null;
  }
}

function advanceExpired(match: OnlineMatch, now: number): void {
  while (match.state && match.deadlineAt !== null && match.deadlineAt <= now) {
    const previous = match.state;
    match.state = previous.turn.rerollAnimating
      ? reduce(previous, { type: 'END_REROLL' })
      : reduce(previous, {
          type: 'TIMEOUT_PHASE',
          round: previous.turn.round,
          phase: previous.turn.phase as 'ROLL' | 'REROLL' | 'ACTION',
          playerId: previous.turn.activePlayer,
        });
    match.version += 1;
    setDeadline(match, previous, now);
  }
}

function commandIsAllowed(state: GameState, player: PlayerId, command: Command): boolean {
  if (command.type === 'ROLL_ROUND') {
    return state.turn.phase === 'ROLL' && player === state.turn.activePlayer;
  }
  if (command.type === 'NEXT_ROUND') {
    return state.turn.phase === 'RESOLUTION' && player === firstPlayerForRound(state.turn.round + 1);
  }
  return (
    (state.turn.phase === 'REROLL' || state.turn.phase === 'ACTION') &&
    state.turn.activePlayer === player
  );
}

function trimCommandHistory(match: OnlineMatch): void {
  while (match.commandVersions.size > 200) {
    const oldest = match.commandVersions.keys().next().value;
    if (!oldest) return;
    match.commandVersions.delete(oldest);
  }
}

function isClassId(value: unknown): value is ClassId {
  return typeof value === 'string' && value in CLASSES;
}

export function createOnlineMatch(classId: ClassId): { matchId: string; token: string } {
  if (!isClassId(classId)) throw new OnlineMatchError('Classe invalide.', 400);
  cleanupExpiredMatches();

  let id = matchId();
  while (matches.has(id)) id = matchId();
  const token = newSecret();
  matches.set(id, {
    id,
    createdAt: Date.now(),
    seats: { P1: { classId, token } },
    state: null,
    version: 0,
    deadlineAt: null,
    commandVersions: new Map(),
  });
  return { matchId: id, token };
}

export function joinOnlineMatch(matchIdValue: string, classId: ClassId): { matchId: string; token: string } {
  if (!isClassId(classId)) throw new OnlineMatchError('Classe invalide.', 400);
  const match = getMatch(matchIdValue);
  if (match.state || match.seats.P2) {
    throw new OnlineMatchError('Ce salon est déjà complet.', 409);
  }

  const token = newSecret();
  match.seats.P2 = { classId, token };
  match.state = reduce(createInitialState(), {
    type: 'START_GAME',
    p1Class: match.seats.P1!.classId,
    p2Class: classId,
    seed: randomInt(1, 2 ** 31),
  });
  match.version += 1;
  setDeadline(match, null, Date.now());
  return { matchId: match.id, token };
}

export function getOnlineSnapshot(matchIdValue: string, token: string): OnlineSnapshot {
  const match = getMatch(matchIdValue);
  const player = playerForToken(match, token);
  advanceExpired(match, Date.now());
  return snapshot(match, player);
}

export function applyOnlineCommand(
  matchIdValue: string,
  token: string,
  command: Command,
  expectedVersion: number,
  commandId: string,
): OnlineSnapshot {
  const match = getMatch(matchIdValue);
  const player = playerForToken(match, token);
  advanceExpired(match, Date.now());

  const duplicateVersion = match.commandVersions.get(`${player}:${commandId}`);
  if (duplicateVersion !== undefined) return snapshot(match, player);
  if (match.version !== expectedVersion) {
    throw new OnlineMatchError('La partie a changé : état actualisé requis.', 409);
  }
  if (!match.state) throw new OnlineMatchError('En attente du second joueur.', 409);
  if (!CLIENT_COMMANDS.has(command.type) || !commandIsAllowed(match.state, player, command)) {
    throw new OnlineMatchError('Cette action n’est pas autorisée maintenant.', 403);
  }

  const previous = match.state;
  const next = reduce(previous, command);
  if (next === previous) {
    throw new OnlineMatchError('Cette action n’est pas valide pour cet état.', 422);
  }

  match.state = next;
  match.version += 1;
  match.commandVersions.set(`${player}:${commandId}`, match.version);
  trimCommandHistory(match);
  setDeadline(match, previous, Date.now());
  return snapshot(match, player);
}

export function parseOnlineCommand(value: unknown): Command {
  if (!value || typeof value !== 'object' || !('type' in value)) {
    throw new OnlineMatchError('Commande invalide.', 400);
  }
  const command = value as Command;
  if (typeof command.type !== 'string' || !CLIENT_COMMANDS.has(command.type)) {
    throw new OnlineMatchError('Commande invalide.', 400);
  }
  return command;
}

export function cleanupExpiredMatches(now = Date.now()): void {
  for (const [id, match] of matches) {
    if (match.createdAt + MATCH_TTL_MS < now) matches.delete(id);
  }
}
