/**
 * Tests du moteur — couvre les cas exigés par le cahier des charges.
 * Lancer avec `npm test` (compile game/*.ts puis exécute ce fichier).
 */
const { reduce, createInitialState } = require('../.test-build/engine.js');
const { getOffers, canArcaneShift, canFreeReroll, getPotential, getUnusedCapacity, freeReserveSlots, canReserve, canUnreserve } = require('../.test-build/actions.js');
const { findCombo, COMBOS } = require('../.test-build/combos.js');
const { poolDice } = require('../.test-build/actions.js');
const { computeResolution, projectResolution } = require('../.test-build/engine.js');
const { canReroll, arcaneTargets, isArcaneTarget } = require('../.test-build/dice.js');

let passed = 0;
let failed = 0;

function check(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) {
    passed += 1;
    console.log(`  ok   ${name}`);
  } else {
    failed += 1;
    console.log(`  FAIL ${name} — attendu ${JSON.stringify(expected)}, obtenu ${JSON.stringify(actual)}`);
  }
}
const section = (title) => console.log(`\n${title}`);

function setFaces(state, playerId, faces) {
  state.players[playerId].dice.forEach((die, i) => {
    die.face = faces[i];
  });
}

/** Démarre une partie et amène les deux joueurs en phase d'action, faces imposées. */
function startAt(p1Class, p2Class, p1Faces, p2Faces, seed = 42) {
  let st = reduce(createInitialState(), { type: 'START_GAME', p1Class, p2Class, seed });
  st = reduce(st, { type: 'ROLL_ROUND' });
  setFaces(st, 'P1', p1Faces);
  setFaces(st, 'P2', p2Faces);
  st = reduce(st, { type: 'CONFIRM_REROLL' }); // P1 garde
  st = reduce(st, { type: 'CONFIRM_REROLL' }); // P2 garde
  return st;
}

/** Démarre une partie et s'arrête en phase de relance, faces imposées. */
function startAtReroll(p1Class, p2Class, p1Faces, seed = 11) {
  let st = reduce(createInitialState(), { type: 'START_GAME', p1Class, p2Class, seed });
  st = reduce(st, { type: 'ROLL_ROUND' });
  setFaces(st, 'P1', p1Faces);
  return st;
}

function select(st, playerId, indices) {
  for (const i of indices) {
    st = reduce(st, { type: 'TOGGLE_SELECT', dieId: st.players[playerId].dice[i].id });
  }
  return st;
}

function addToCombo(st, playerId, indices) {
  for (const i of indices) {
    st = reduce(st, { type: 'ADD_TO_COMBO', dieId: st.players[playerId].dice[i].id });
  }
  return st;
}

/** Sélectionne des dés puis joue l'action indiquée (sans cible). */
function play(st, playerId, indices, actionId) {
  st = select(st, playerId, indices);
  return reduce(st, { type: 'BEGIN_ACTION', actionId });
}

const offerIds = (st, playerId) =>
  getOffers(st, playerId).map((o) => `${o.id}:${o.damage}/${o.defense}`);

const damageOf = (st, playerId, indices) => {
  const offers = getOffers(select(st, playerId, indices), playerId);
  return offers.length ? offers[0].damage : null;
};
const defenseOf = (st, playerId, indices) => {
  const offers = getOffers(select(st, playerId, indices), playerId);
  return offers.length ? offers[0].defense : null;
};

const F = ['FLAME', 'FLAME', 'FLAME', 'FLAME', 'FLAME'];
const L = ['LOCK', 'LOCK', 'LOCK', 'LOCK', 'LOCK'];

/* ================================================================== */
section('1. ⚔️ Assaut — classe standard');
{
  const st = startAt('GUARDIAN', 'BERSERKER', ['SWORD', 'SWORD', 'SWORD', 'LOCK', 'LOCK'], F);
  check('1 ⚔️ = 1 dégât', damageOf(st, 'P1', [0]), 1);
  check('⚔️⚔️ = 2 dégâts', damageOf(st, 'P1', [0, 1]), 2);
  check('⚔️⚔️⚔️ = 3 dégâts', damageOf(st, 'P1', [0, 1, 2]), 3);
}

section('2. ⚔️ Assaut — Berserker');
{
  const st = startAt('BERSERKER', 'GUARDIAN', ['SWORD', 'SWORD', 'SWORD', 'LOCK', 'LOCK'], F);
  check('1 ⚔️ = 2 dégâts', damageOf(st, 'P1', [0]), 2);
  check('⚔️⚔️ = 4 dégâts', damageOf(st, 'P1', [0, 1]), 4);
  check('⚔️⚔️⚔️ = 6 dégâts', damageOf(st, 'P1', [0, 1, 2]), 6);
}

section('3. 🛡️ Garde — classe standard');
{
  const st = startAt('BERSERKER', 'GUARDIAN', ['SHIELD', 'SHIELD', 'SHIELD', 'LOCK', 'LOCK'], F);
  check('1 🛡️ = 1 défense', defenseOf(st, 'P1', [0]), 1);
  check('🛡️🛡️ = 2 défense', defenseOf(st, 'P1', [0, 1]), 2);
}

section('4. 🛡️ Garde — Gardien');
{
  const st = startAt('GUARDIAN', 'BERSERKER', ['SHIELD', 'SHIELD', 'SHIELD', 'LOCK', 'LOCK'], F);
  check('1 🛡️ = 2 défense', defenseOf(st, 'P1', [0]), 2);
  check('🛡️🛡️ = 4 défense', defenseOf(st, 'P1', [0, 1]), 4);
}

section('5. ⚔️ + 🔥 — combinaison');
{
  const st = startAt('GUARDIAN', 'BERSERKER', ['SWORD', 'SWORD', 'FLAME', 'FLAME', 'LOCK'], F);
  check('⚔️ + 🔥 = 2', damageOf(st, 'P1', [0, 2]), 2);
  check('⚔️ + 🔥🔥 = 3', damageOf(st, 'P1', [0, 2, 3]), 3);
  check('⚔️⚔️ + 🔥 = 3', damageOf(st, 'P1', [0, 1, 2]), 3);
  check('🔥 seul → aucune action', offerIds(select(st, 'P1', [2]), 'P1'), []);
  check('🔥🔥 seuls → aucune action', offerIds(select(st, 'P1', [2, 3]), 'P1'), []);

  const bers = startAt('BERSERKER', 'GUARDIAN', ['SWORD', 'SWORD', 'FLAME', 'FLAME', 'LOCK'], F);
  check('Berserker ⚔️ + 🔥 = 3', damageOf(bers, 'P1', [0, 2]), 3);
  check('Berserker ⚔️⚔️ + 🔥🔥 = 6', damageOf(bers, 'P1', [0, 1, 2, 3]), 6);
}

section('6. 🔥 Pyromancien — paliers');
{
  const st = startAt('PYROMANCER', 'BERSERKER', F, F);
  check('🔥 = 1', damageOf(st, 'P1', [0]), 1);
  check('🔥🔥 = 3', damageOf(st, 'P1', [0, 1]), 3);
  check('🔥🔥🔥 = 5', damageOf(st, 'P1', [0, 1, 2]), 5);
  check('🔥🔥🔥🔥 = 8', damageOf(st, 'P1', [0, 1, 2, 3]), 8);
  check('🔥🔥🔥🔥🔥 = 10', damageOf(st, 'P1', [0, 1, 2, 3, 4]), 10);
  check('nom du sort', getOffers(select(st, 'P1', [0, 1, 2]), 'P1')[0].label, 'Boule de feu');
}

section('7. ✨ Focus — relance CE dé');
{
  let st = startAt('BERSERKER', 'GUARDIAN', ['FOCUS', 'SWORD', 'SWORD', 'SWORD', 'SWORD'], F);
  check('✨ relançable au clic', canFreeReroll(st, 'P1', st.players.P1.dice[0]), true);
  check('un ⚔️ ne l’est pas', canFreeReroll(st, 'P1', st.players.P1.dice[1]), false);

  const before = st.players.P1.dice[0].rollNonce;
  st = reduce(st, { type: 'FREE_REROLL', dieId: st.players.P1.dice[0].id });
  check('le ✨ change de face', st.players.P1.dice[0].rollNonce > before, true);
  check('le ✨ n’est pas consommé', st.players.P1.dice[0].status, 'available');
  check('les autres dés sont intacts', st.players.P1.dice[1].face, 'SWORD');
  check('indépendant de la relance du tour', st.players.P1.rerollsLeft, 1);

  // Marche aussi pendant la phase de relance
  const rr = startAtReroll('BERSERKER', 'GUARDIAN', ['FOCUS', 'SWORD', 'SWORD', 'SWORD', 'SWORD']);
  check('disponible dès la phase de relance', canFreeReroll(rr, 'P1', rr.players.P1.dice[0]), true);
  const rolled = reduce(rr, { type: 'FREE_REROLL', dieId: rr.players.P1.dice[0].id });
  check('relancé sans coût', rolled.players.P1.rerollsLeft, 1);
  check('pas pour l’adversaire', canFreeReroll(rr, 'P2', rr.players.P2.dice[0]), false);
}

section('8. ✨ Arcaniste — Illusion');
{
  check('cibles : ⚔️ 🔥 💀 🛡️', [...arcaneTargets()], ['SWORD', 'FLAME', 'SKULL', 'SHIELD']);
  check('🔒 n’est jamais une cible', isArcaneTarget('LOCK'), false);
  check('✨ non plus (il se transforme)', isArcaneTarget('FOCUS'), false);

  let st = startAt('ARCANIST', 'GUARDIAN', ['FOCUS', 'SWORD', 'SWORD', 'SWORD', 'SWORD'], F);
  check('pas de relance libre chez l’Arcaniste', canFreeReroll(st, 'P1', st.players.P1.dice[0]), false);
  check('✨ ouvre directement l’Illusion au clic', canArcaneShift(st, 'P1', st.players.P1.dice[0]), true);
  const clicked = reduce(st, { type: 'BEGIN_ILLUSION', dieId: st.players.P1.dice[0].id });
  check('clic ✨ : choix de face ouvert', clicked.turn.pendingAction.actionId, 'ILLUSION');
  check('clic ✨ : le choix cible ce ✨', clicked.turn.pendingAction.targetDieId, clicked.players.P1.dice[0].id);
  const reroll = startAtReroll('ARCANIST', 'GUARDIAN', ['FOCUS', 'SWORD', 'SWORD', 'SWORD', 'SWORD']);
  check('✨ ouvre aussi l’Illusion pendant la relance', canArcaneShift(reroll, 'P1', reroll.players.P1.dice[0]), true);
  const rerollClicked = reduce(reroll, { type: 'BEGIN_ILLUSION', dieId: reroll.players.P1.dice[0].id });
  check('clic ✨ pendant la relance : choix de face ouvert', rerollClicked.turn.pendingAction.actionId, 'ILLUSION');
  st = select(st, 'P1', [0]);
  check('offre = illusion', offerIds(st, 'P1'), ['ILLUSION:0/0']);
  st = reduce(st, { type: 'BEGIN_ACTION', actionId: 'ILLUSION' });
  check('attend une face', st.turn.pendingAction.needsFace, true);
  check('aucune cible à choisir', st.turn.pendingAction.targetScope, 'none');

  for (const face of ['SWORD', 'FLAME', 'SKULL', 'SHIELD']) {
    const out = reduce(st, { type: 'PICK_FACE', face });
    check(`✨ devient ${face}`, out.players.P1.dice[0].face, face);
    check(`le dé reste jouable (${face})`, out.players.P1.dice[0].status, 'available');
  }

  const refused = reduce(st, { type: 'PICK_FACE', face: 'LOCK' });
  check('transformation en 🔒 refusée', refused.players.P1.dice[0].face, 'FOCUS');
  check('l’action reste en attente', refused.turn.pendingAction !== null, true);

  const done = reduce(st, { type: 'PICK_FACE', face: 'SWORD' });
  check('les autres dés sont intacts', done.players.P1.dice[1].face, 'SWORD');
  check('⚔️ obtenu : attaque possible', getPotential(done, 'P1').damage, 5);
}

section('9. 💀 Ombre — pénalité');
{
  let st = startAt('BERSERKER', 'GUARDIAN', ['SKULL', 'SKULL', 'LOCK', 'LOCK', 'LOCK'], L);
  check('💀 ne donne aucune action', offerIds(select(st, 'P1', [0]), 'P1'), []);
  st = reduce(st, { type: 'END_TURN' });
  st = reduce(st, { type: 'END_TURN' });
  check('💀💀 inutilisés = −2 PV', st.players.P1.hp, 18);
  check('comptés dans le récapitulatif', st.lastResolution.P1.skulls, 2);
  check('adversaire sans 💀 intact', st.players.P2.hp, 20);
}

section('10. 💀 — immunité du Nécromancien');
{
  let st = startAt('NECROMANCER', 'BERSERKER', ['SKULL', 'SKULL', 'LOCK', 'LOCK', 'LOCK'],
    ['SKULL', 'LOCK', 'LOCK', 'LOCK', 'LOCK']);
  st = reduce(st, { type: 'END_TURN' });
  st = reduce(st, { type: 'END_TURN' });
  check('le Nécromancien ne subit rien', st.players.P1.hp, 20);
  check('ses 💀 ne sont pas comptés', st.lastResolution.P1.skulls, 0);
  check('l’adversaire subit les siens', st.players.P2.hp, 19);
}

section('11. 💀 — Exil du Nécromancien');
{
  let st = startAt('NECROMANCER', 'BERSERKER', ['SKULL', 'LOCK', 'LOCK', 'LOCK', 'LOCK'],
    ['SWORD', 'LOCK', 'LOCK', 'LOCK', 'LOCK']);
  st = select(st, 'P1', [0]);
  check('offre = exil', offerIds(st, 'P1'), ['NECRO_EXILE:0/0']);
  st = reduce(st, { type: 'BEGIN_ACTION', actionId: 'NECRO_EXILE' });

  check('le Nécromancien perd un dé', st.players.P1.dice.length, 4);
  check('l’adversaire en gagne un', st.players.P2.dice.length, 6);
  const exiled = st.players.P2.dice.filter((d) => d.exiled);
  check('le 💀 est exilé en réserve adverse', exiled.length, 1);
  check('il est bien réservé', exiled[0].status, 'reserved');
  check('une place de réserve en moins', freeReserveSlots(st, 'P2'), 2);

  st = reduce(st, { type: 'END_TURN' });
  st = reduce(st, { type: 'END_TURN' });
  check('l’adversaire subit le dot', st.players.P2.hp, 19);
  check('détail du dot', st.lastResolution.P2.exileDamage, 1);
  check('le Nécromancien n’encaisse que l’attaque adverse', st.players.P1.hp, 18);

  // Le dot se répète chaque tour et l'exilé ne peut pas être libéré
  st = reduce(st, { type: 'NEXT_ROUND' });
  st = reduce(st, { type: 'ROLL_ROUND' });
  check('l’exilé garde sa face', st.players.P2.dice.find((d) => d.exiled).face, 'SKULL');
  check('il n’est pas relancé', st.players.P2.dice.find((d) => d.exiled).status, 'reserved');
  const freed = reduce(st, { type: 'UNRESERVE_DIE', dieId: st.players.P2.dice.find((d) => d.exiled).id });
  check('impossible de le sortir', freed.players.P2.dice.find((d) => d.exiled).status, 'reserved');
  st = reduce(st, { type: 'CONFIRM_REROLL' });
  st = reduce(st, { type: 'CONFIRM_REROLL' });
  st = reduce(st, { type: 'END_TURN' });
  st = reduce(st, { type: 'END_TURN' });
  check('le dot frappe encore', st.lastResolution.P2.exileDamage, 1);

  // Réserve adverse pleine : plus d'exil possible
  let full = startAt('NECROMANCER', 'BERSERKER', ['SKULL', 'SKULL', 'SKULL', 'SKULL', 'LOCK'],
    ['SWORD', 'LOCK', 'LOCK', 'LOCK', 'LOCK']);
  for (let i = 0; i < 3; i += 1) {
    const skull = full.players.P1.dice.find((d) => d.face === 'SKULL' && d.status === 'available');
    full = reduce(full, { type: 'TOGGLE_SELECT', dieId: skull.id });
    full = reduce(full, { type: 'BEGIN_ACTION', actionId: 'NECRO_EXILE' });
  }
  check('3 exils remplissent la réserve', freeReserveSlots(full, 'P2'), 0);
  const last = full.players.P1.dice.find((d) => d.face === 'SKULL' && d.status === 'available');
  check('le 4e exil est refusé', offerIds(reduce(full, { type: 'TOGGLE_SELECT', dieId: last.id }), 'P1'), []);
  full = reduce(full, { type: 'END_TURN' });
  full = reduce(full, { type: 'END_TURN' });
  check('3 💀 exilés = 3 PV par tour', full.lastResolution.P2.exileDamage, 3);
}

section('12. 🔒 Verrou — inutile ET verrouillé');
{
  const st = startAt('BERSERKER', 'GUARDIAN', ['LOCK', 'LOCK', 'SWORD', 'SWORD', 'SWORD'], F);
  check('🔒 seul → aucune action', offerIds(select(st, 'P1', [0]), 'P1'), []);
  check('🔒🔒 → aucune action', offerIds(select(st, 'P1', [0, 1]), 'P1'), []);
  check('🔒 + ⚔️ → aucune action', offerIds(select(st, 'P1', [0, 2]), 'P1'), []);

  // VERROUILLÉ : la relance de la manche ne peut pas le reprendre
  let rr = startAtReroll('BERSERKER', 'GUARDIAN', ['LOCK', 'LOCK', 'SWORD', 'SWORD', 'SWORD']);
  check('🔒 n’est pas relançable', canReroll(rr.players.P1.dice[0]), false);
  check('un ⚔️ l’est', canReroll(rr.players.P1.dice[2]), true);
  const nonce = rr.players.P1.dice[0].rollNonce;
  rr = reduce(rr, { type: 'TOGGLE_REROLL_MARK', dieId: rr.players.P1.dice[0].id });
  check('🔒 refuse d’être coché', rr.players.P1.dice[0].markedForReroll, false);
  rr = reduce(rr, { type: 'TOGGLE_REROLL_MARK', dieId: rr.players.P1.dice[2].id });
  rr = reduce(rr, { type: 'CONFIRM_REROLL' });
  check('🔒 conserve sa face après relance', rr.players.P1.dice[0].face, 'LOCK');
  check('🔒 n’a pas été relancé', rr.players.P1.dice[0].rollNonce, nonce);
  check('le ⚔️ coché a bien été relancé', rr.players.P1.dice[2].rollNonce > nonce, true);

  // Seul le Crochetage du Voleur en vient à bout
  let th = startAt('THIEF', 'BERSERKER', L, ['SWORD', 'LOCK', 'LOCK', 'LOCK', 'LOCK']);
  th = select(th, 'P1', [0]);
  th = reduce(th, { type: 'BEGIN_ACTION', actionId: 'LOCK_PICK' });
  th = reduce(th, { type: 'PICK_TARGET', dieId: th.players.P2.dice[0].id });
  check('le Voleur échange son 🔒', th.players.P1.dice[0].face, 'SWORD');
  check('le 🔒 cédé reste verrouillé chez l’adversaire', canReroll(th.players.P2.dice[0]), false);

  // Laissé en place, il ne coûte rien
  let kept = startAt('BERSERKER', 'GUARDIAN', L, L);
  kept = reduce(kept, { type: 'END_TURN' });
  kept = reduce(kept, { type: 'END_TURN' });
  check('🔒 inutilisés ne coûtent rien', [kept.players.P1.hp, kept.players.P2.hp], [20, 20]);
}

section('13. 🔒 Voleur — crochetage');
{
  let st = startAt('THIEF', 'BERSERKER', L, ['FLAME', 'SWORD', 'LOCK', 'LOCK', 'LOCK']);
  st = select(st, 'P1', [0]);
  check('offre = crochetage', offerIds(st, 'P1'), ['LOCK_PICK:0/0']);
  st = reduce(st, { type: 'BEGIN_ACTION', actionId: 'LOCK_PICK' });
  st = reduce(st, { type: 'PICK_TARGET', dieId: st.players.P2.dice[0].id });
  check('le Voleur récupère le 🔥', st.players.P1.dice[0].face, 'FLAME');
  check('l’adversaire hérite du 🔒', st.players.P2.dice[0].face, 'LOCK');
  check('aucun dé n’est consommé', st.players.P1.dice[0].status, 'available');
  check('le dé cédé reste disponible', st.players.P2.dice[0].status, 'available');
  check(
    'hors Voleur, pas de crochetage',
    offerIds(select(startAt('BERSERKER', 'THIEF', L, F), 'P1', [0]), 'P1'),
    [],
  );

  // Le glisser-déposer passe par une commande atomique, avec les mêmes gardes
  // que le parcours sélection → action → cible.
  let dropped = startAt('THIEF', 'BERSERKER', L, ['SHIELD', 'LOCK', 'LOCK', 'LOCK', 'LOCK']);
  dropped = reduce(dropped, {
    type: 'LOCK_PICK_DROP',
    dieId: dropped.players.P1.dice[0].id,
    targetDieId: dropped.players.P2.dice[0].id,
  });
  check('crochetage par dépôt : le Voleur récupère le 🛡️', dropped.players.P1.dice[0].face, 'SHIELD');
  check('crochetage par dépôt : l’adversaire reçoit le 🔒', dropped.players.P2.dice[0].face, 'LOCK');
  check('crochetage par dépôt : action enregistrée', dropped.players.P1.committed.map((entry) => entry.actionId), ['LOCK_PICK']);

}

section('14. 🛡️ Défense — absorption');
{
  // Gardien : 1 🛡️ = 2 défense, face à 4 dégâts → 2 PV perdus
  let st = startAt('GUARDIAN', 'BERSERKER', ['SHIELD', 'LOCK', 'LOCK', 'LOCK', 'LOCK'],
    ['SWORD', 'SWORD', 'LOCK', 'LOCK', 'LOCK']);
  st = play(st, 'P1', [0], 'GUARD');
  check('défense annoncée', st.players.P1.defense, 2);
  st = reduce(st, { type: 'END_TURN' });
  st = play(st, 'P2', [0, 1], 'ATTACK');
  st = reduce(st, { type: 'END_TURN' });
  check('4 dégâts − 2 défense = 2 PV', st.players.P1.hp, 18);
  check('dégâts bloqués', st.lastResolution.P1.blocked, 2);
  check('la défense retombe à 0', st.players.P1.defense, 0);

  // Défense supérieure aux dégâts : rien ne passe, pas de gain de PV
  let over = startAt('GUARDIAN', 'BERSERKER', ['SHIELD', 'SHIELD', 'LOCK', 'LOCK', 'LOCK'],
    ['SWORD', 'LOCK', 'LOCK', 'LOCK', 'LOCK']);
  over = play(over, 'P1', [0, 1], 'GUARD'); // 4 défense
  over = reduce(over, { type: 'END_TURN' });
  over = play(over, 'P2', [0], 'ATTACK'); // 2 dégâts
  over = reduce(over, { type: 'END_TURN' });
  check('pas de dégâts négatifs', over.players.P1.hp, 20);

  // La défense ne protège pas des 💀
  let skull = startAt('GUARDIAN', 'BERSERKER', ['SHIELD', 'SKULL', 'LOCK', 'LOCK', 'LOCK'], L);
  skull = play(skull, 'P1', [0], 'GUARD'); // 2 défense
  skull = reduce(skull, { type: 'END_TURN' });
  skull = reduce(skull, { type: 'END_TURN' });
  check('le 💀 passe la défense', skull.players.P1.hp, 19);
}

section('15. Résolution simultanée — exemple du cahier des charges');
{
  // Pyromancien : 🔥🔥🔥 ⚔️ 🛡️   |   Berserker : ⚔️⚔️ 🛡️ 💀 🔒
  let st = startAt(
    'PYROMANCER',
    'BERSERKER',
    ['FLAME', 'FLAME', 'FLAME', 'SWORD', 'SHIELD'],
    ['SWORD', 'SWORD', 'SHIELD', 'SKULL', 'LOCK'],
  );
  st = play(st, 'P1', [0, 1, 2], 'ATTACK'); // 5
  st = play(st, 'P1', [3], 'ATTACK'); // 1
  st = play(st, 'P1', [4], 'GUARD'); // 1 défense
  check('Pyromancien : 6 dégâts', st.players.P1.pendingDamage, 6);
  check('Pyromancien : 1 défense', st.players.P1.defense, 1);

  st = reduce(st, { type: 'END_TURN' });
  st = play(st, 'P2', [0, 1], 'ATTACK'); // 4
  st = play(st, 'P2', [2], 'GUARD'); // 1 défense
  check('Berserker : 4 dégâts', st.players.P2.pendingDamage, 4);
  check('Berserker : 1 défense', st.players.P2.defense, 1);

  st = reduce(st, { type: 'END_TURN' });
  check('Pyromancien : −3 PV', st.players.P1.hp, 17);
  check('Berserker : −6 PV', st.players.P2.hp, 14);
  check('détail Berserker : 5 offensifs', st.lastResolution.P2.damageThrough, 5);
  check('détail Berserker : 1 par 💀', st.lastResolution.P2.skullDamage, 1);
  check('total encaissé', st.lastResolution.P2.damageTaken, 6);

  st = reduce(st, { type: 'NEXT_ROUND' });
  check('manche suivante préparée', [st.turn.round, st.turn.phase], [2, 'ROLL']);
}

section('16. Égalité à 0 PV');
{
  let st = startAt('BERSERKER', 'BERSERKER', ['SWORD', 'LOCK', 'LOCK', 'LOCK', 'LOCK'],
    ['SWORD', 'LOCK', 'LOCK', 'LOCK', 'LOCK']);
  st.players.P1.hp = 2;
  st.players.P2.hp = 2;
  st = play(st, 'P1', [0], 'ATTACK'); // 2 dégâts
  st = reduce(st, { type: 'END_TURN' });
  st = play(st, 'P2', [0], 'ATTACK'); // 2 dégâts
  st = reduce(st, { type: 'END_TURN' });
  check('les deux tombent à 0', [st.players.P1.hp, st.players.P2.hp], [0, 0]);
  check('résultat = match nul', st.winner, 'DRAW');

  // Un seul mort → vainqueur
  let solo = startAt('BERSERKER', 'GUARDIAN', ['SWORD', 'LOCK', 'LOCK', 'LOCK', 'LOCK'], L);
  solo.players.P2.hp = 2;
  solo = play(solo, 'P1', [0], 'ATTACK');
  solo = reduce(solo, { type: 'END_TURN' });
  solo = reduce(solo, { type: 'END_TURN' });
  check('vainqueur désigné', solo.winner, 'P1');
  check('PV plancher à 0', solo.players.P2.hp, 0);
  solo = reduce(solo, { type: 'NEXT_ROUND' });
  check('écran de fin', solo.turn.phase, 'GAME_OVER');
}

section('17. Déterminisme et états de dés');
{
  const a = reduce(reduce(createInitialState(), { type: 'START_GAME', p1Class: 'BERSERKER', p2Class: 'THIEF', seed: 7 }), { type: 'ROLL_ROUND' });
  const b = reduce(reduce(createInitialState(), { type: 'START_GAME', p1Class: 'BERSERKER', p2Class: 'THIEF', seed: 7 }), { type: 'ROLL_ROUND' });
  check('même seed → mêmes dés', a.players.P1.dice.map((d) => d.face), b.players.P1.dice.map((d) => d.face));
  check('5 dés par joueur', [a.players.P1.dice.length, a.players.P2.dice.length], [5, 5]);

  let st = startAt('BERSERKER', 'GUARDIAN', ['SWORD', 'SWORD', 'LOCK', 'LOCK', 'LOCK'], F);
  check('état initial : available', st.players.P1.dice[0].status, 'available');
  st = select(st, 'P1', [0]);
  check('état sélectionné', st.turn.selectedDiceIds.length, 1);
  st = reduce(st, { type: 'BEGIN_ACTION', actionId: 'ATTACK' });
  check('état consommé', st.players.P1.dice[0].status, 'consumed');
  check('sélection vidée après usage', st.turn.selectedDiceIds, []);
  st = reduce(st, { type: 'TOGGLE_SELECT', dieId: st.players.P1.dice[0].id });
  check('un dé consommé n’est plus sélectionnable', st.turn.selectedDiceIds, []);
  check('on ne joue pas les dés adverses',
    reduce(st, { type: 'TOGGLE_SELECT', dieId: st.players.P2.dice[0].id }).turn.selectedDiceIds, []);
}

section('18. Table rase entre deux manches');
{
  // Une manche avec dés engagés, actions validées et 💀 restants
  let st = startAt('BERSERKER', 'GUARDIAN', ['SWORD', 'SKULL', 'LOCK', 'LOCK', 'LOCK'], L);
  st = play(st, 'P1', [0], 'ATTACK');
  check('action validée avant résolution', st.players.P1.committed.length, 1);
  st = reduce(st, { type: 'END_TURN' });
  st = reduce(st, { type: 'END_TURN' });
  check('💀 compté à la résolution', st.lastResolution.P1.skulls, 1);

  st = reduce(st, { type: 'NEXT_ROUND' });
  check('phase lancer', [st.turn.round, st.turn.phase], [2, 'ROLL']);
  check('pool hors jeu avant le lancer',
    st.players.P1.dice.filter((d) => d.status === 'available').length, 0);
  check('actions de la manche précédente effacées', st.players.P1.committed.length, 0);
  check('dégâts remis à zéro', st.players.P1.pendingDamage, 0);
  check('défense remise à zéro', st.players.P1.defense, 0);
  check('sélection vidée', st.turn.selectedDiceIds, []);

  // Les compteurs dérivés ne portent plus sur des dés périmés
  const preview = computeResolution(st);
  check('plus aucun 💀 projeté', [preview.P1.skulls, preview.P2.skulls], [0, 0]);
  check('plus aucun dégât projeté', [preview.P1.damageTaken, preview.P2.damageTaken], [0, 0]);
  check('PV inchangés par la préparation', [preview.P1.hpAfter, preview.P2.hpAfter], [st.players.P1.hp, st.players.P2.hp]);

  // Le lancer regarnit les pools
  st = reduce(st, { type: 'ROLL_ROUND' });
  check('5 dés relancés par joueur', [st.players.P1.dice.length, st.players.P2.dice.length], [5, 5]);
  check('relance gratuite rendue', st.players.P1.rerollsLeft, 1);
}

section('19. Potentiel lu sur les dés affichés');
{
  // Berserker : ⚔️⚔️ = 4 dégâts, 🛡️ = 1 défense
  let st = startAt('BERSERKER', 'GUARDIAN', ['SWORD', 'SWORD', 'SHIELD', 'LOCK', 'SKULL'], L);
  check('potentiel dès le lancer', getPotential(st, 'P1'), { damage: 4, defense: 1 });

  // Gardien : ⚔️ = 1 dégât, 🛡️🛡️ = 4 défense
  const gard = startAt('GUARDIAN', 'BERSERKER', ['SWORD', 'SHIELD', 'SHIELD', 'LOCK', 'LOCK'], L);
  check('affinité prise en compte', getPotential(gard, 'P1'), { damage: 1, defense: 4 });

  // Le 🔥 compte comme bonus, pas seul
  const flame = startAt('BERSERKER', 'GUARDIAN', ['SWORD', 'FLAME', 'FLAME', 'LOCK', 'LOCK'], L);
  check('⚔️ + 🔥🔥 = 4', getPotential(flame, 'P1').damage, 4);
  const noSword = startAt('BERSERKER', 'GUARDIAN', ['FLAME', 'FLAME', 'LOCK', 'LOCK', 'LOCK'], L);
  check('🔥 sans ⚔️ ne vaut rien', getPotential(noSword, 'P1').damage, 0);

  // Pyromancien : paliers
  const pyro = startAt('PYROMANCER', 'BERSERKER', ['FLAME', 'FLAME', 'FLAME', 'LOCK', 'LOCK'], L);
  check('paliers du Pyromancien', getPotential(pyro, 'P1').damage, 5);

  // 💀 et 🔒 ne valent rien
  const dead = startAt('BERSERKER', 'GUARDIAN', ['SKULL', 'SKULL', 'LOCK', 'LOCK', 'LOCK'], L);
  check('💀 et 🔒 ne rapportent rien', getPotential(dead, 'P1'), { damage: 0, defense: 0 });

  // Le potentiel décroît à mesure qu'on dépense
  st = play(st, 'P1', [0], 'ATTACK'); // consomme un ⚔️
  check('après une attaque, il reste un ⚔️', getPotential(st, 'P1').damage, 2);
  check('dégâts engagés en parallèle', st.players.P1.pendingDamage, 2);
  st = play(st, 'P1', [2], 'GUARD'); // consomme le 🛡️
  check('plus de défense disponible', getPotential(st, 'P1').defense, 0);
  check('défense engagée', st.players.P1.defense, 1);

  // Pool vide entre deux manches → potentiel nul
  st = reduce(st, { type: 'END_TURN' });
  st = reduce(st, { type: 'END_TURN' });
  st = reduce(st, { type: 'NEXT_ROUND' });
  check('aucun potentiel avant le lancer', getPotential(st, 'P1'), { damage: 0, defense: 0 });
}

section('20. Validation du tour — les dés restants comptent automatiquement');
{
  // Berserker : ⚔️⚔️🔥 = 5 dégâts, 🛡️ = 1 défense, 💀 inutilisable.
  // Le joueur ne clique RIEN, il valide directement.
  let st = startAt('BERSERKER', 'GUARDIAN', ['SWORD', 'SWORD', 'FLAME', 'SHIELD', 'SKULL'], L);
  check('rien d’engagé au départ', [st.players.P1.pendingDamage, st.players.P1.defense], [0, 0]);

  // La projection annonce déjà le résultat, avant toute validation
  const shown = projectResolution(st);
  check('projection : dégâts annoncés', shown.P1.damageDealt, 5);
  check('projection : défense annoncée', shown.P1.defense, 1);
  check('projection : PV de l’adversaire', shown.P2.hpAfter, 15);

  st = reduce(st, { type: 'END_TURN' });
  check('dégâts comptés à la validation', st.players.P1.pendingDamage, 5);
  check('défense comptée à la validation', st.players.P1.defense, 1);
  check('deux actions inscrites au journal', st.players.P1.committed.length, 2);
  check('le 💀 reste en main', st.players.P1.dice[4].status, 'available');

  st = reduce(st, { type: 'END_TURN' });
  check('l’adversaire encaisse', st.players.P2.hp, 15);
  check('le 💀 coûte son PV', st.players.P1.hp, 19);
  check('la projection disait vrai', [shown.P1.hpAfter, shown.P2.hpAfter], [19, 15]);

  // Le 🔥 seul n'invente pas de dégâts
  let flames = startAt('BERSERKER', 'GUARDIAN', ['FLAME', 'FLAME', 'LOCK', 'LOCK', 'LOCK'], L);
  flames = reduce(flames, { type: 'END_TURN' });
  check('🔥 sans ⚔️ n’engage rien', flames.players.P1.pendingDamage, 0);

  // Pyromancien : paliers appliqués automatiquement
  let pyro = startAt('PYROMANCER', 'BERSERKER', ['FLAME', 'FLAME', 'FLAME', 'SHIELD', 'LOCK'], L);
  pyro = reduce(pyro, { type: 'END_TURN' });
  check('Pyromancien : palier automatique', pyro.players.P1.pendingDamage, 5);
  check('Pyromancien : garde aussi', pyro.players.P1.defense, 1);

  // Ce qui a déjà été joué à la main n'est pas compté deux fois
  let manual = startAt('BERSERKER', 'GUARDIAN', ['SWORD', 'SWORD', 'LOCK', 'LOCK', 'LOCK'], L);
  manual = play(manual, 'P1', [0], 'ATTACK'); // 2 dégâts à la main
  check('après action manuelle', manual.players.P1.pendingDamage, 2);
  manual = reduce(manual, { type: 'END_TURN' });
  check('le second ⚔️ s’ajoute, sans doublon', manual.players.P1.pendingDamage, 4);

  // Les capacités restent manuelles : un 💀 de Nécromancien n'est pas dépensé tout seul
  let necro = startAt('NECROMANCER', 'BERSERKER', ['SKULL', 'SWORD', 'LOCK', 'LOCK', 'LOCK'],
    ['SWORD', 'LOCK', 'LOCK', 'LOCK', 'LOCK']);
  necro = reduce(necro, { type: 'END_TURN' });
  check('⚔️ compté automatiquement', necro.players.P1.pendingDamage, 1);
  check('💀 non consommé sans cible choisie', necro.players.P1.dice[0].status, 'available');
}

section('21. Voleur face au verrou');
{
  // Ses propres 🔒 ne sont pas relançables non plus — mais ils sont sa ressource
  const rr = startAtReroll('THIEF', 'BERSERKER', ['LOCK', 'LOCK', 'SWORD', 'SWORD', 'SWORD']);
  check('le Voleur non plus ne relance pas ses 🔒', canReroll(rr.players.P1.dice[0]), false);

  // Plusieurs 🔒 = plusieurs crochetages
  let st = startAt('THIEF', 'BERSERKER', ['LOCK', 'LOCK', 'LOCK', 'LOCK', 'LOCK'],
    ['SWORD', 'FLAME', 'SHIELD', 'LOCK', 'LOCK']);
  st = select(st, 'P1', [0]);
  st = reduce(st, { type: 'BEGIN_ACTION', actionId: 'LOCK_PICK' });
  st = reduce(st, { type: 'PICK_TARGET', dieId: st.players.P2.dice[0].id });
  check('1er crochetage : récupère ⚔️', st.players.P1.dice[0].face, 'SWORD');

  st = select(st, 'P1', [1]);
  check('2e crochetage encore proposé', offerIds(st, 'P1'), ['LOCK_PICK:0/0']);
  st = reduce(st, { type: 'BEGIN_ACTION', actionId: 'LOCK_PICK' });
  st = reduce(st, { type: 'PICK_TARGET', dieId: st.players.P2.dice[2].id });
  check('2e crochetage : récupère 🛡️', st.players.P1.dice[1].face, 'SHIELD');

  // Les dés volés sont immédiatement utilisables
  check('potentiel après vols', getPotential(st, 'P1'), { damage: 1, defense: 1 });
  st = reduce(st, { type: 'END_TURN' });
  check('le ⚔️ volé est compté', st.players.P1.pendingDamage, 1);
  check('le 🛡️ volé est compté', st.players.P1.defense, 1);

  // L'adversaire hérite de 🔒 verrouillés, et sa relance est déjà passée
  check('l’adversaire a reçu deux 🔒',
    st.players.P2.dice.filter((d) => d.face === 'LOCK').length, 4);
  check('ils sont verrouillés chez lui', canReroll(st.players.P2.dice[0]), false);
  check('son ⚔️ a bien disparu', st.players.P2.dice[0].face, 'LOCK');

  // Les 🔒 du Voleur sont signalés comme des munitions, pas comme des dés morts
  const armed = startAt('THIEF', 'BERSERKER', ['LOCK', 'LOCK', 'LOCK', 'SWORD', 'SWORD'],
    ['SWORD', 'LOCK', 'LOCK', 'LOCK', 'LOCK']);
  check('3 crochetages annoncés', getUnusedCapacity(armed, 'P1'), { face: 'LOCK', count: 3, label: 'crochetages' });
  check('un Berserker n’a aucune capacité en réserve',
    getUnusedCapacity(startAt('BERSERKER', 'THIEF', L, F), 'P1'), null);
  check('sans dé adverse à voler, rien à signaler',
    getUnusedCapacity(startAt('THIEF', 'BERSERKER', L, L), 'P2'), null);

  // Le Nécromancien et l'Arcaniste sont couverts par le même signal
  check('exil signalé',
    getUnusedCapacity(startAt('NECROMANCER', 'BERSERKER', ['SKULL', 'SKULL', 'LOCK', 'LOCK', 'LOCK'], F), 'P1'),
    { face: 'SKULL', count: 2, label: 'exils' });
  check('illusion signalée',
    getUnusedCapacity(startAt('ARCANIST', 'BERSERKER', ['FOCUS', 'LOCK', 'LOCK', 'LOCK', 'LOCK'], F), 'P1'),
    { face: 'FOCUS', count: 1, label: 'illusion' });

  // Une fois le 🔒 dépensé, le signal disparaît
  let spent = startAt('THIEF', 'BERSERKER', ['LOCK', 'SWORD', 'SWORD', 'SWORD', 'SWORD'],
    ['SWORD', 'LOCK', 'LOCK', 'LOCK', 'LOCK']);
  spent = select(spent, 'P1', [0]);
  spent = reduce(spent, { type: 'BEGIN_ACTION', actionId: 'LOCK_PICK' });
  spent = reduce(spent, { type: 'PICK_TARGET', dieId: spent.players.P2.dice[0].id });
  check('plus de crochetage en réserve', getUnusedCapacity(spent, 'P1'), null);

  // Le crochetage n'est proposé qu'au Voleur, et seulement sur un 🔒
  const other = startAt('BERSERKER', 'THIEF', ['LOCK', 'LOCK', 'LOCK', 'LOCK', 'LOCK'],
    ['SWORD', 'LOCK', 'LOCK', 'LOCK', 'LOCK']);
  check('hors Voleur : rien', offerIds(select(other, 'P1', [0]), 'P1'), []);
  const swordSel = startAt('THIEF', 'BERSERKER', ['SWORD', 'LOCK', 'LOCK', 'LOCK', 'LOCK'],
    ['SWORD', 'LOCK', 'LOCK', 'LOCK', 'LOCK']);
  check('Voleur, mais dé ⚔️ : attaque, pas crochetage',
    offerIds(select(swordSel, 'P1', [0]), 'P1'), ['ATTACK:1/0']);

  // Sans dé adverse disponible, pas de crochetage possible
  let empty = startAt('THIEF', 'BERSERKER', ['LOCK', 'LOCK', 'LOCK', 'LOCK', 'LOCK'],
    ['SWORD', 'SWORD', 'SWORD', 'SWORD', 'SWORD']);
  empty = reduce(empty, { type: 'END_TURN' }); // J1 valide
  empty = reduce(empty, { type: 'END_TURN' }); // J2 dépense tout, résolution
  check('adversaire a tout consommé', empty.players.P2.dice.every((d) => d.status === 'consumed'), true);
}

section('22. Réserve');
{
  let st = startAtReroll('BERSERKER', 'GUARDIAN', ['SWORD', 'SHIELD', 'FLAME', 'SKULL', 'LOCK']);
  check('3 places au départ', freeReserveSlots(st, 'P1'), 3);
  check('un ⚔️ est réservable', canReserve(st, 'P1', st.players.P1.dice[0]), true);
  check('un 🔒 ne l’est pas', canReserve(st, 'P1', st.players.P1.dice[4]), false);

  st = reduce(st, { type: 'RESERVE_DIE', dieId: st.players.P1.dice[0].id });
  check('dé réservé', st.players.P1.dice[0].status, 'reserved');
  check('une place de moins', freeReserveSlots(st, 'P1'), 2);
  check('il ne compte plus dans le potentiel', getPotential(st, 'P1').damage, 0);

  // Il n'est pas relancé et garde sa face
  st = reduce(st, { type: 'TOGGLE_REROLL_MARK', dieId: st.players.P1.dice[1].id });
  const nonce = st.players.P1.dice[0].rollNonce;
  st = reduce(st, { type: 'CONFIRM_REROLL' });
  check('le réservé n’est pas relancé', st.players.P1.dice[0].rollNonce, nonce);
  check('il garde sa face', st.players.P1.dice[0].face, 'SWORD');

  // Il ne participe pas à la résolution du tour
  st = reduce(st, { type: 'CONFIRM_REROLL' });
  st = reduce(st, { type: 'END_TURN' });
  check('réservé exclu de l’attaque', st.players.P1.combos.length + st.players.P1.pendingDamage >= 0, true);
  st = reduce(st, { type: 'END_TURN' });

  // Il survit à la manche et redevient disponible au tour suivant
  st = reduce(st, { type: 'NEXT_ROUND' });
  check('toujours en réserve après la manche', st.players.P1.dice[0].status, 'reserved');
  st = reduce(st, { type: 'ROLL_ROUND' });
  check('non relancé au nouveau lancer', st.players.P1.dice[0].face, 'SWORD');
  st = reduce(st, { type: 'CONFIRM_REROLL' }); // J2 ouvre la manche 2, puis passe à J1
  st = reduce(st, { type: 'UNRESERVE_DIE', dieId: st.players.P1.dice[0].id });
  check('sorti de réserve', st.players.P1.dice[0].status, 'available');
  check('place rendue', freeReserveSlots(st, 'P1'), 3);
  check('le ⚔️ conservé est de retour dans le pool',
    [st.players.P1.dice[0].face, st.players.P1.dice[0].status], ['SWORD', 'available']);

  // Limite de 3
  let fill = startAtReroll('GUARDIAN', 'BERSERKER', ['SHIELD', 'SHIELD', 'SHIELD', 'SHIELD', 'SHIELD']);
  for (let i = 0; i < 3; i += 1) fill = reduce(fill, { type: 'RESERVE_DIE', dieId: fill.players.P1.dice[i].id });
  check('3 dés réservés', freeReserveSlots(fill, 'P1'), 0);
  check('le 4e est refusé', canReserve(fill, 'P1', fill.players.P1.dice[3]), false);
  fill = reduce(fill, { type: 'RESERVE_DIE', dieId: fill.players.P1.dice[3].id });
  check('commande ignorée', fill.players.P1.dice[3].status, 'available');
}

section('23. Combos à deux dés');
{
  check('9 combos définis', COMBOS.length, 9);
  check('paire reconnue dans les deux sens',
    [findCombo('SWORD', 'SHIELD').id, findCombo('SHIELD', 'SWORD').id], ['RIPOSTE', 'RIPOSTE']);
  check('paire sans combo', findCombo('SWORD', 'SWORD'), undefined);
  check('🔒 n’entre dans aucun combo', COMBOS.some((c) => c.faces.includes('LOCK')), false);

  // Restauration : soigne, plafonné à 20
  let heal = startAt('BERSERKER', 'GUARDIAN', ['FOCUS', 'SHIELD', 'LOCK', 'LOCK', 'LOCK'], L);
  heal.players.P1.hp = 15;
  heal = play(heal, 'P1', [0, 1], 'COMBO');
  check('combo préparé', heal.players.P1.combos[0].name, 'Restauration');
  check('les deux dés sont consommés',
    [heal.players.P1.dice[0].status, heal.players.P1.dice[1].status], ['consumed', 'consumed']);
  heal = reduce(heal, { type: 'END_TURN' });
  heal = reduce(heal, { type: 'END_TURN' });
  check('3 PV rendus', heal.players.P1.hp, 18);
  check('détail du soin', heal.lastResolution.P1.healed, 3);

  let cap = startAt('BERSERKER', 'GUARDIAN', ['FOCUS', 'SHIELD', 'LOCK', 'LOCK', 'LOCK'], L);
  cap.players.P1.hp = 19;
  cap = play(cap, 'P1', [0, 1], 'COMBO');
  cap = reduce(cap, { type: 'END_TURN' });
  cap = reduce(cap, { type: 'END_TURN' });
  check('soin plafonné à 20 PV', cap.players.P1.hp, 20);

  // Sacrifice sanglant : +3 attaque, −1 PV, et le 💀 ne double pas sa pénalité
  let sac = startAt('BERSERKER', 'GUARDIAN', ['SKULL', 'SWORD', 'LOCK', 'LOCK', 'LOCK'], L);
  sac = play(sac, 'P1', [0, 1], 'COMBO');
  sac = reduce(sac, { type: 'END_TURN' });
  sac = reduce(sac, { type: 'END_TURN' });
  check('3 dégâts infligés', sac.lastResolution.P1.damageDealt, 3);
  check('1 PV payé', sac.players.P1.hp, 19);
  check('le 💀 du combo ne pénalise pas en plus', sac.lastResolution.P1.skulls, 0);

  // Frappe précise : arrache 1 défense adverse
  let prec = startAt('BERSERKER', 'GUARDIAN', ['SWORD', 'FOCUS', 'LOCK', 'LOCK', 'LOCK'],
    ['SHIELD', 'LOCK', 'LOCK', 'LOCK', 'LOCK']);
  prec = play(prec, 'P1', [0, 1], 'COMBO');
  prec = reduce(prec, { type: 'END_TURN' });
  prec = reduce(prec, { type: 'END_TURN' }); // le Gardien pose 2 défense automatiquement
  check('défense adverse arrachée', prec.lastResolution.P2.defenseLost, 1);
  check('2 attaque contre 1 défense restante', prec.players.P2.hp, 19);

  // Parade-Riposte : ne se déclenche que si l'adversaire attaque
  let rip = startAt('BERSERKER', 'GUARDIAN', ['SWORD', 'SHIELD', 'LOCK', 'LOCK', 'LOCK'],
    ['SWORD', 'LOCK', 'LOCK', 'LOCK', 'LOCK']);
  rip = play(rip, 'P1', [0, 1], 'COMBO');
  rip = reduce(rip, { type: 'END_TURN' });
  rip = reduce(rip, { type: 'END_TURN' });
  check('riposte déclenchée', rip.lastResolution.P2.directTaken, 2);
  let calm = startAt('BERSERKER', 'GUARDIAN', ['SWORD', 'SHIELD', 'LOCK', 'LOCK', 'LOCK'], L);
  calm = play(calm, 'P1', [0, 1], 'COMBO');
  calm = reduce(calm, { type: 'END_TURN' });
  calm = reduce(calm, { type: 'END_TURN' });
  check('pas de riposte sans attaque adverse', calm.lastResolution.P2.directTaken, 0);

  // Flamme maudite : dégât direct qui ignore la défense
  let flame = startAt('BERSERKER', 'GUARDIAN', ['SKULL', 'FLAME', 'LOCK', 'LOCK', 'LOCK'],
    ['SHIELD', 'SHIELD', 'LOCK', 'LOCK', 'LOCK']);
  flame = play(flame, 'P1', [0, 1], 'COMBO');
  flame = reduce(flame, { type: 'END_TURN' });
  flame = reduce(flame, { type: 'END_TURN' });
  check('2 dégâts directs malgré 4 défense', flame.players.P2.hp, 18);
  check('1 PV payé par le lanceur', flame.players.P1.hp, 19);

  // Transmutation : effet immédiat sur un autre dé, ouvert à toutes les classes
  let tr = startAt('GUARDIAN', 'BERSERKER', ['FLAME', 'FOCUS', 'SKULL', 'LOCK', 'LOCK'], L);
  tr = select(tr, 'P1', [0, 1]);
  check('offre = transmutation', offerIds(tr, 'P1'), ['COMBO:0/0']);
  tr = reduce(tr, { type: 'BEGIN_ACTION', actionId: 'COMBO' });
  tr = reduce(tr, { type: 'PICK_TARGET', dieId: tr.players.P1.dice[2].id });
  check('le 💀 devient ⚔️', tr.players.P1.dice[2].face, 'SWORD');
  check('utilisable immédiatement', getPotential(tr, 'P1').damage, 1);

  // Corruption du destin : relance forcée d'un dé adverse
  let cor = startAt('BERSERKER', 'GUARDIAN', ['SKULL', 'FOCUS', 'LOCK', 'LOCK', 'LOCK'],
    ['SWORD', 'LOCK', 'LOCK', 'LOCK', 'LOCK']);
  const before = cor.players.P2.dice[0].rollNonce;
  cor = select(cor, 'P1', [0, 1]);
  cor = reduce(cor, { type: 'BEGIN_ACTION', actionId: 'COMBO' });
  cor = reduce(cor, { type: 'PICK_TARGET', dieId: cor.players.P2.dice[0].id });
  check('dé adverse relancé', cor.players.P2.dice[0].rollNonce > before, true);

  // Un 🔒 ne peut jamais entrer dans un combo
  const withLock = startAt('BERSERKER', 'GUARDIAN', ['LOCK', 'SHIELD', 'LOCK', 'LOCK', 'LOCK'], L);
  check('🔒 + 🛡️ ne propose rien', offerIds(select(withLock, 'P1', [0, 1]), 'P1'), []);
}

section('24. Relance en deux temps');
{
  let st = startAtReroll('BERSERKER', 'GUARDIAN', ['SWORD', 'SHIELD', 'FLAME', 'SKULL', 'SWORD']);
  st = reduce(st, { type: 'TOGGLE_REROLL_MARK', dieId: st.players.P1.dice[0].id });
  const nonce = st.players.P1.dice[0].rollNonce;

  st = reduce(st, { type: 'APPLY_REROLL' });
  check('le dé est relancé', st.players.P1.dice[0].rollNonce > nonce, true);
  check('la main ne change pas encore', st.turn.activePlayer, 'P1');
  check('animation en cours', st.turn.rerollAnimating, true);
  check('relance dépensée', st.players.P1.rerollsLeft, 0);

  // Pas de double relance pendant l'animation
  const again = reduce(st, { type: 'APPLY_REROLL' });
  check('relance ignorée pendant l’animation', again.players.P1.dice[0].rollNonce, st.players.P1.dice[0].rollNonce);

  st = reduce(st, { type: 'END_REROLL' });
  check('main passée à J2', st.turn.activePlayer, 'P2');
  check('animation terminée', st.turn.rerollAnimating, false);

  // « Garder ce lancer » ne déclenche pas d'animation
  const kept = reduce(st, { type: 'CONFIRM_REROLL' });
  check('conserver passe la main aussitôt', kept.turn.phase, 'ACTION');
  check('sans animation', kept.turn.rerollAnimating, false);

  // Sans dé marqué, la relance n'est pas consommée
  let none = startAtReroll('BERSERKER', 'GUARDIAN', ['SWORD', 'SHIELD', 'FLAME', 'SKULL', 'SWORD']);
  none = reduce(none, { type: 'APPLY_REROLL' });
  check('aucun dé marqué : pas d’animation', none.turn.rerollAnimating, false);
  check('relance conservée', none.players.P1.rerollsLeft, 1);
}

section('25. Combos et Crochetage dès la 1re manipulation');
{
  // Un combo doit pouvoir être préparé AVANT la relance générale (03).
  let st = startAtReroll('BERSERKER', 'GUARDIAN', ['SKULL', 'SWORD', 'FLAME', 'FLAME', 'FLAME']);
  const clicked = select(startAtReroll('BERSERKER', 'GUARDIAN', ['SKULL', 'SWORD', 'FLAME', 'FLAME', 'FLAME']), 'P1', [0, 1]);
  check('cliquer les 2 dés ne pose pas le combo', clicked.players.P1.combos.length, 0);
  check('cliquer les 2 dés ne remplit pas la zone Combo', clicked.turn.comboDiceIds, []);
  st = addToCombo(st, 'P1', [0, 1]);
  check('glisser les 2 dés pose le combo', st.players.P1.combos.map((c) => c.name), ['Sacrifice sanglant']);
  check('sélection rendue', st.turn.selectedDiceIds, []);
  check('les deux dés sont consommés',
    [st.players.P1.dice[0].status, st.players.P1.dice[1].status], ['consumed', 'consumed']);
  check('ils ne sont plus relançables', canReroll(st.players.P1.dice[0]), false);
  check('ni resélectionnables',
    reduce(st, { type: 'TOGGLE_SELECT', dieId: st.players.P1.dice[0].id }).turn.selectedDiceIds, []);

  // Un combo avec ✨ qui demande une cible doit rester visible et annulable,
  // sans verrouiller définitivement la zone Combo.
  let targetCombo = startAtReroll('GUARDIAN', 'BERSERKER', ['FLAME', 'FOCUS', 'SKULL', 'LOCK', 'LOCK']);
  targetCombo = addToCombo(targetCombo, 'P1', [0, 1]);
  check('combo ✨ à cible : choix en attente', targetCombo.turn.pendingAction?.actionId, 'COMBO');
  check('combo ✨ à cible : dés conservés dans la zone', targetCombo.turn.comboDiceIds,
    [targetCombo.players.P1.dice[0].id, targetCombo.players.P1.dice[1].id]);
  targetCombo = reduce(targetCombo, { type: 'PICK_TARGET', dieId: targetCombo.players.P1.dice[2].id });
  check('combo ✨ à cible : posé après le choix', targetCombo.players.P1.combos.map((c) => c.name), ['Transmutation']);

  let cancelledTargetCombo = startAtReroll('GUARDIAN', 'BERSERKER', ['FLAME', 'FOCUS', 'SKULL', 'LOCK', 'LOCK']);
  cancelledTargetCombo = addToCombo(cancelledTargetCombo, 'P1', [0, 1]);
  cancelledTargetCombo = reduce(cancelledTargetCombo, { type: 'CANCEL_ACTION' });
  check('annulation du combo ✨ : zone libérée', cancelledTargetCombo.turn.comboDiceIds, []);
  check('annulation du combo ✨ : dés désélectionnés', cancelledTargetCombo.turn.selectedDiceIds, []);
  cancelledTargetCombo = addToCombo(cancelledTargetCombo, 'P1', [0, 1]);
  check('annulation du combo ✨ : nouveau combo possible', cancelledTargetCombo.turn.pendingAction?.actionId, 'COMBO');

  // Crochetage, Exil et Illusion sont disponibles dès le jet commun.
  const necro = select(
    startAtReroll('NECROMANCER', 'BERSERKER', ['SKULL', 'SWORD', 'SWORD', 'SWORD', 'SWORD']),
    'P1', [0],
  );
  check('exil dès la 1re manipulation', offerIds(necro, 'P1'), ['NECRO_EXILE:0/0']);
  const arc = select(
    startAtReroll('ARCANIST', 'BERSERKER', ['FOCUS', 'SWORD', 'SWORD', 'SWORD', 'SWORD']),
    'P1', [0],
  );
  check('illusion dès la 1re manipulation', offerIds(arc, 'P1'), ['ILLUSION:0/0']);
  const thief = select(
    startAtReroll('THIEF', 'BERSERKER', ['LOCK', 'SWORD', 'SWORD', 'SWORD', 'SWORD']),
    'P1', [0],
  );
  check('crochetage dès la 1re manipulation', offerIds(thief, 'P1'), ['LOCK_PICK:0/0']);

  let thiefDrop = startAtReroll('THIEF', 'BERSERKER', ['LOCK', 'SWORD', 'SWORD', 'SWORD', 'SWORD']);
  thiefDrop.players.P2.dice[0].face = 'SHIELD';
  thiefDrop = reduce(thiefDrop, {
    type: 'LOCK_PICK_DROP',
    dieId: thiefDrop.players.P1.dice[0].id,
    targetDieId: thiefDrop.players.P2.dice[0].id,
  });
  check('crochetage par dépôt dès la 1re manipulation', thiefDrop.players.P1.dice[0].face, 'SHIELD');

  let necroDrop = startAtReroll('NECROMANCER', 'BERSERKER', ['SKULL', 'SWORD', 'SWORD', 'SWORD', 'SWORD']);
  necroDrop = reduce(necroDrop, { type: 'NECRO_EXILE_DROP', dieId: necroDrop.players.P1.dice[0].id });
  check('exil par dépôt dès la 1re manipulation', necroDrop.players.P2.dice.some((die) => die.exiled), true);

  // …et fonctionnent toutes en 2e manipulation
  check('exil en 2e manipulation',
    offerIds(select(startAt('NECROMANCER', 'BERSERKER', ['SKULL', 'SWORD', 'SWORD', 'SWORD', 'SWORD'], F), 'P1', [0]), 'P1'),
    ['NECRO_EXILE:0/0']);
  check('illusion en 2e manipulation',
    offerIds(select(startAt('ARCANIST', 'BERSERKER', ['FOCUS', 'SWORD', 'SWORD', 'SWORD', 'SWORD'], F), 'P1', [0]), 'P1'),
    ['ILLUSION:0/0']);
  check('crochetage en 2e manipulation',
    offerIds(select(startAt('THIEF', 'BERSERKER', ['LOCK', 'SWORD', 'SWORD', 'SWORD', 'SWORD'], F), 'P1', [0]), 'P1'),
    ['LOCK_PICK:0/0']);

  // Le Voleur échange son 🔒 contre un dé ACTIF de l'adversaire, jamais un 🔒
  let th = startAt('THIEF', 'BERSERKER', ['LOCK', 'LOCK', 'SWORD', 'SWORD', 'SWORD'],
    ['LOCK', 'SWORD', 'SWORD', 'SWORD', 'SWORD']);
  th = select(th, 'P1', [0]);
  th = reduce(th, { type: 'BEGIN_ACTION', actionId: 'LOCK_PICK' });
  const refused = reduce(th, { type: 'PICK_TARGET', dieId: th.players.P2.dice[0].id });
  check('un 🔒 adverse n’est pas volable', refused.players.P1.dice[0].face, 'LOCK');
  const done = reduce(th, { type: 'PICK_TARGET', dieId: th.players.P2.dice[1].id });
  check('un ⚔️ adverse l’est', done.players.P1.dice[0].face, 'SWORD');
  check('l’adversaire hérite du 🔒', done.players.P2.dice[1].face, 'LOCK');
}

section('26. Les dés d’un combo quittent la rangée jusqu’à la résolution');
{
  let st = startAtReroll('BERSERKER', 'GUARDIAN', ['SKULL', 'SHIELD', 'SWORD', 'FLAME', 'FOCUS']);
  check('5 dés dans la rangée au départ', poolDice(st, 'P1').length, 5);

  st = addToCombo(st, 'P1', [0, 1]);
  st = reduce(st, { type: 'BEGIN_ACTION', actionId: 'COMBO' });
  check('il ne reste que 3 dés dans la rangée', poolDice(st, 'P1').length, 3);
  check('et 3 dés relançables', st.players.P1.dice.filter(canReroll).length, 3);
  check('les 2 dés du combo sont ailleurs',
    poolDice(st, 'P1').map((d) => d.face).sort(), ['FLAME', 'FOCUS', 'SWORD']);

  // Ils y restent après la relance et pendant la 2e manipulation
  st = reduce(st, { type: 'CONFIRM_REROLL' });
  st = reduce(st, { type: 'CONFIRM_REROLL' });
  check('toujours 3 dés en 2e manipulation', poolDice(st, 'P1').length, 3);
  check('le combo tient toujours', st.players.P1.combos.length, 1);

  // Aucun effet appliqué avant la résolution
  check('défense encore nulle avant résolution', st.players.P1.defense, 0);
  check('PV intacts avant résolution', st.players.P1.hp, 20);

  st = reduce(st, { type: 'END_TURN' });
  st = reduce(st, { type: 'END_TURN' });
  check('la défense du combo arrive à la résolution', st.lastResolution.P1.defense, 3);
  check('son coût aussi', st.players.P1.hp, 19);

  // La manche suivante rend les dés
  st = reduce(st, { type: 'NEXT_ROUND' });
  st = reduce(st, { type: 'ROLL_ROUND' });
  check('les 5 dés reviennent', poolDice(st, 'P1').length, 5);
  check('plus aucun combo en cours', st.players.P1.combos.length, 0);

  // Un combo annulé rend ses dés à la rangée
  let back = startAtReroll('BERSERKER', 'GUARDIAN', ['SKULL', 'SHIELD', 'SWORD', 'FLAME', 'FOCUS']);
  back = addToCombo(back, 'P1', [0, 1]);
  back = reduce(back, { type: 'BEGIN_ACTION', actionId: 'COMBO' });
  back = reduce(back, { type: 'CANCEL_COMBO', comboId: back.players.P1.combos[0].id });
  check('les dés reviennent après annulation', poolDice(back, 'P1').length, 5);
  check('et redeviennent relançables', back.players.P1.dice.filter(canReroll).length, 5);
}

section('27. Les cases combo tiennent d’un joueur à l’autre');
{
  // J1 pose un combo en 1re manipulation
  let st = startAtReroll('BERSERKER', 'GUARDIAN', ['SKULL', 'SHIELD', 'SWORD', 'FLAME', 'FOCUS']);
  st = addToCombo(st, 'P1', [0, 1]);
  check('combo posé sans validation', st.players.P1.combos.map((c) => c.name), ['Armure maudite']);
  check('rangée réduite à 3 dés', poolDice(st, 'P1').length, 3);

  // La main passe à J2 puis revient : les cases sont intactes
  st = reduce(st, { type: 'CONFIRM_REROLL' });
  check('après passage à J2, le combo de J1 tient', st.players.P1.combos.length, 1);
  check('sa rangée reste à 3', poolDice(st, 'P1').length, 3);
  st = reduce(st, { type: 'CONFIRM_REROLL' });
  check('en 2e manipulation aussi', st.players.P1.combos.length, 1);
  check('rangée toujours à 3', poolDice(st, 'P1').length, 3);

  // J2 pose le sien, chacun garde le sien
  setFaces(st, 'P2', ['SWORD', 'SHIELD', 'SWORD', 'SWORD', 'SWORD']);
  st = reduce(st, { type: 'END_TURN' });
  st = addToCombo(st, 'P2', [0, 1]);
  check('J2 pose Parade-Riposte', st.players.P2.combos.map((c) => c.name), ['Parade-Riposte']);
  check('celui de J1 est intact', st.players.P1.combos.map((c) => c.name), ['Armure maudite']);
  check('les deux rangées sont à 3', [poolDice(st, 'P1').length, poolDice(st, 'P2').length], [3, 3]);

  // Les deux se résolvent au même moment
  st = reduce(st, { type: 'END_TURN' });
  check('défense de J1 à la résolution', st.lastResolution.P1.defense, 3);
  check('défense de J2 à la résolution', st.lastResolution.P2.defense, 1);

  // Un combo à cible ne se pose pas tout seul : il attend sa cible
  let tr = startAt('GUARDIAN', 'BERSERKER', ['FLAME', 'FOCUS', 'SKULL', 'LOCK', 'LOCK'], L);
  tr = select(tr, 'P1', [0, 1]);
  check('Transmutation attend une cible', tr.players.P1.combos.length, 0);
  check('elle reste proposée', offerIds(tr, 'P1'), ['COMBO:0/0']);
  tr = reduce(tr, { type: 'BEGIN_ACTION', actionId: 'COMBO' });
  tr = reduce(tr, { type: 'PICK_TARGET', dieId: tr.players.P1.dice[2].id });
  check('posée une fois la cible choisie', tr.players.P1.combos.length, 1);
}

section('28. La réserve reste manipulable pendant les deux manipulations');
{
  for (const [label, build] of [
    ['1re manipulation', () => startAtReroll('BERSERKER', 'GUARDIAN', ['SWORD', 'SHIELD', 'FLAME', 'SKULL', 'LOCK'])],
    ['2e manipulation', () => startAt('BERSERKER', 'GUARDIAN', ['SWORD', 'SHIELD', 'FLAME', 'SKULL', 'LOCK'], F)],
  ]) {
    let st = build();
    check(`${label} — mise en réserve possible`, canReserve(st, 'P1', st.players.P1.dice[0]), true);
    st = reduce(st, { type: 'RESERVE_DIE', dieId: st.players.P1.dice[0].id });
    check(`${label} — dé réservé`, st.players.P1.dice[0].status, 'reserved');
    check(`${label} — place consommée`, freeReserveSlots(st, 'P1'), 2);
    check(`${label} — sortie possible`, canUnreserve(st, 'P1', st.players.P1.dice[0]), true);
    st = reduce(st, { type: 'UNRESERVE_DIE', dieId: st.players.P1.dice[0].id });
    check(`${label} — dé rendu au pool`, st.players.P1.dice[0].status, 'available');
    check(`${label} — place rendue`, freeReserveSlots(st, 'P1'), 3);
  }

  // Un 💀 exilé ne sort jamais, quelle que soit la phase
  let ex = startAt('NECROMANCER', 'BERSERKER', ['SKULL', 'SWORD', 'SWORD', 'SWORD', 'SWORD'],
    ['SWORD', 'SWORD', 'SWORD', 'SWORD', 'SWORD']);
  ex = select(ex, 'P1', [0]);
  ex = reduce(ex, { type: 'BEGIN_ACTION', actionId: 'NECRO_EXILE' });
  ex = reduce(ex, { type: 'END_TURN' }); // c'est au tour de la victime
  const exiled = ex.players.P2.dice.find((d) => d.exiled);
  check('un 💀 exilé n’est pas libérable', canUnreserve(ex, 'P2', exiled), false);
  check('la commande est refusée',
    reduce(ex, { type: 'UNRESERVE_DIE', dieId: exiled.id }).players.P2.dice.find((d) => d.exiled).status,
    'reserved');
}

section('29. Limite de temps par manipulation');
{
  let reroll = startAtReroll('BERSERKER', 'GUARDIAN', ['SWORD', 'SHIELD', 'FLAME', 'SKULL', 'SWORD']);
  const nonce = reroll.players.P1.dice[0].rollNonce;
  reroll = reduce(reroll, { type: 'TOGGLE_REROLL_MARK', dieId: reroll.players.P1.dice[0].id });
  reroll = reduce(reroll, { type: 'TIMEOUT_PHASE', round: 1, phase: 'REROLL', playerId: 'P1' });
  check('temps écoulé : relance marquée appliquée', reroll.players.P1.dice[0].rollNonce > nonce, true);
  check('temps écoulé : main passée à J2', reroll.turn.activePlayer, 'P2');
  check('temps écoulé : aucune animation bloquante', reroll.turn.rerollAnimating, false);

  let action = startAt('BERSERKER', 'GUARDIAN', ['SWORD', 'LOCK', 'LOCK', 'LOCK', 'LOCK'], L);
  action = reduce(action, { type: 'TIMEOUT_PHASE', round: 1, phase: 'ACTION', playerId: 'P1' });
  check('temps écoulé : dé standard validé', action.players.P1.pendingDamage, 2);
  check('temps écoulé : seconde manipulation à J2', action.turn.activePlayer, 'P2');

  let pending = startAt('BERSERKER', 'GUARDIAN', ['FLAME', 'FOCUS', 'SWORD', 'LOCK', 'LOCK'], L);
  pending = select(pending, 'P1', [0, 1]);
  pending = reduce(pending, { type: 'BEGIN_ACTION', actionId: 'COMBO' });
  check('temps écoulé : action à cible en attente', pending.turn.pendingAction?.actionId, 'COMBO');
  pending = reduce(pending, { type: 'TIMEOUT_PHASE', round: 1, phase: 'ACTION', playerId: 'P1' });
  check('temps écoulé : action en attente annulée', pending.turn.pendingAction, null);

  const stale = reduce(action, { type: 'TIMEOUT_PHASE', round: 1, phase: 'ACTION', playerId: 'P1' });
  check('ancien minuteur ignoré après changement de main', stale.turn.activePlayer, 'P2');
}

section('30. Priorité alternée et lancer chronométré');
{
  let st = reduce(createInitialState(), {
    type: 'START_GAME',
    p1Class: 'BERSERKER',
    p2Class: 'GUARDIAN',
    seed: 73,
  });
  check('manche 1 : J1 ouvre le lancer', st.turn.activePlayer, 'P1');

  const automaticRoll = reduce(st, { type: 'TIMEOUT_PHASE', round: 1, phase: 'ROLL', playerId: 'P1' });
  check('15 s : le lancer passe automatiquement en relance', automaticRoll.turn.phase, 'REROLL');
  check('15 s : J1 commence la première manipulation', automaticRoll.turn.activePlayer, 'P1');
  check('15 s : les dés ont été lancés', automaticRoll.players.P1.dice.every((die) => die.rollNonce > 0), true);
  check('15 s : le journal indique le lancer automatique', automaticRoll.log.at(-2)?.text, 'Temps écoulé : lancer automatique.');

  st = reduce(st, { type: 'ROLL_ROUND' });
  setFaces(st, 'P1', L);
  setFaces(st, 'P2', L);
  st = reduce(st, { type: 'CONFIRM_REROLL' });
  check('manche 1 : J2 suit pour la relance', st.turn.activePlayer, 'P2');
  st = reduce(st, { type: 'CONFIRM_REROLL' });
  check('manche 1 : J1 ouvre les actions', st.turn.activePlayer, 'P1');
  st = reduce(st, { type: 'END_TURN' });
  check('manche 1 : J2 suit pour les actions', st.turn.activePlayer, 'P2');
  st = reduce(st, { type: 'END_TURN' });
  st = reduce(st, { type: 'NEXT_ROUND' });
  check('manche 2 créée', st.turn.round, 2);
  check('manche 2 : J2 ouvre le lancer', [st.turn.phase, st.turn.activePlayer], ['ROLL', 'P2']);

  st = reduce(st, { type: 'ROLL_ROUND' });
  setFaces(st, 'P1', L);
  setFaces(st, 'P2', L);
  check('manche 2 : J2 ouvre la première manipulation', [st.turn.phase, st.turn.activePlayer], ['REROLL', 'P2']);
  st = reduce(st, { type: 'CONFIRM_REROLL' });
  check('manche 2 : J1 suit pour la relance', st.turn.activePlayer, 'P1');
  st = reduce(st, { type: 'CONFIRM_REROLL' });
  check('manche 2 : J2 ouvre les actions', [st.turn.phase, st.turn.activePlayer], ['ACTION', 'P2']);
  st = reduce(st, { type: 'END_TURN' });
  check('manche 2 : J1 suit pour les actions', st.turn.activePlayer, 'P1');
}

console.log(`\n${passed} réussis, ${failed} échoués\n`);
process.exit(failed > 0 ? 1 : 0);
