const assert = require('node:assert/strict');
const { GAME_CONFIG } = require('../.test-build/config.js');

const {
  OnlineMatchError,
  applyOnlineCommand,
  createOnlineMatch,
  getOnlineSnapshot,
  joinOnlineMatch,
  parseOnlineCommand,
} = require('../.test-build/online.js');

function expectMatchError(status, callback) {
  assert.throws(callback, (error) => error instanceof OnlineMatchError && error.status === status);
}

const host = createOnlineMatch('PYROMANCER');
const waiting = getOnlineSnapshot(host.matchId, host.token);
assert.equal(waiting.status, 'WAITING');
assert.equal(waiting.you, 'P1');
assert.equal(waiting.players.P2.classId, null);

const guest = joinOnlineMatch(host.matchId, 'BERSERKER');
let p1 = getOnlineSnapshot(host.matchId, host.token);
assert.equal(p1.status, 'PLAYING');
assert.equal(p1.state.turn.phase, 'ROLL');
assert.equal(p1.state.turn.activePlayer, 'P1');
assert.ok(
  p1.deadlineAt - Date.now() > GAME_CONFIG.ROLL_TIME_LIMIT_MS - 1_000 &&
    p1.deadlineAt - Date.now() <= GAME_CONFIG.ROLL_TIME_LIMIT_MS,
);

expectMatchError(403, () =>
  applyOnlineCommand(host.matchId, guest.token, { type: 'ROLL_ROUND' }, p1.version, 'guest-roll'),
);

p1 = applyOnlineCommand(host.matchId, host.token, { type: 'ROLL_ROUND' }, p1.version, 'host-roll');
assert.equal(p1.state.turn.phase, 'REROLL');
assert.equal(p1.state.turn.activePlayer, 'P1');
assert.equal(typeof p1.deadlineAt, 'number');

const duplicate = applyOnlineCommand(host.matchId, host.token, { type: 'ROLL_ROUND' }, p1.version, 'host-roll');
assert.equal(duplicate.version, p1.version);

expectMatchError(403, () =>
  applyOnlineCommand(host.matchId, guest.token, { type: 'CONFIRM_REROLL' }, p1.version, 'guest-reroll'),
);

p1 = applyOnlineCommand(host.matchId, host.token, { type: 'CONFIRM_REROLL' }, p1.version, 'host-reroll');
assert.equal(p1.state.turn.phase, 'REROLL');
assert.equal(p1.state.turn.activePlayer, 'P2');

const p2 = getOnlineSnapshot(host.matchId, guest.token);
expectMatchError(403, () =>
  applyOnlineCommand(host.matchId, host.token, { type: 'CONFIRM_REROLL' }, p2.version, 'host-second-reroll'),
);

const action = applyOnlineCommand(host.matchId, guest.token, { type: 'CONFIRM_REROLL' }, p2.version, 'guest-reroll');
assert.equal(action.state.turn.phase, 'ACTION');
assert.equal(action.state.turn.activePlayer, 'P1');

const p1Action = applyOnlineCommand(host.matchId, host.token, { type: 'END_TURN' }, action.version, 'host-action');
assert.equal(p1Action.state.turn.activePlayer, 'P2');

const resolution = applyOnlineCommand(host.matchId, guest.token, { type: 'END_TURN' }, p1Action.version, 'guest-action');
assert.equal(resolution.state.turn.phase, 'RESOLUTION');

expectMatchError(403, () =>
  applyOnlineCommand(host.matchId, host.token, { type: 'NEXT_ROUND' }, resolution.version, 'host-next-round'),
);

const round2 = applyOnlineCommand(guest.matchId, guest.token, { type: 'NEXT_ROUND' }, resolution.version, 'guest-next-round');
assert.equal(round2.state.turn.round, 2);
assert.equal(round2.state.turn.phase, 'ROLL');
assert.equal(round2.state.turn.activePlayer, 'P2');

expectMatchError(403, () =>
  applyOnlineCommand(host.matchId, host.token, { type: 'ROLL_ROUND' }, round2.version, 'host-round-two-roll'),
);

const p2RoundTwoRoll = applyOnlineCommand(guest.matchId, guest.token, { type: 'ROLL_ROUND' }, round2.version, 'guest-round-two-roll');
assert.equal(p2RoundTwoRoll.state.turn.phase, 'REROLL');
assert.equal(p2RoundTwoRoll.state.turn.activePlayer, 'P2');

expectMatchError(400, () => parseOnlineCommand({ type: 'START_GAME' }));

console.log('online match: assertions réussies, 0 échec');
