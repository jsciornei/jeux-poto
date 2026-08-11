'use client';

import type { Dispatch } from 'react';
import FaceGlyph from './FaceGlyph';
import GlyphText from './GlyphText';
import { getClass, getPotential, getUnusedCapacity, opponentOf, projectResolution } from '@/game';
import type { Command, GameState, PlayerId } from '@/game';

/**
 * Décompte en cours des DEUX camps. La projection passe par
 * `computeResolution`, la même fonction que la résolution réelle : ce que le
 * joueur lit ici est exactement ce qui sera appliqué.
 */
export default function ResolutionBar({
  state,
  dispatch,
}: {
  state: GameState;
  dispatch: Dispatch<Command>;
}) {
  const { phase, activePlayer } = state.turn;
  // Projection : les dés encore en main sont comptés, ils le seront de toute
  // façon à la validation du tour.
  const preview = projectResolution(state);
  const unspent = getPotential(state, activePlayer);
  const pending = phase === 'ACTION' && (unspent.damage > 0 || unspent.defense > 0);
  // Les capacités ne sont pas automatisables : les perdre doit se voir.
  const capacity = phase === 'ACTION' ? getUnusedCapacity(state, activePlayer) : null;
  const anythingDeclared =
    preview.P1.damageDealt > 0 ||
    preview.P2.damageDealt > 0 ||
    preview.P1.defense > 0 ||
    preview.P2.defense > 0 ||
    preview.P1.skulls > 0 ||
    preview.P2.skulls > 0;

  return (
    <div className="frame flex flex-col gap-2.5 p-3">
      <h3 className="panel-title">Décompte du tour</h3>

      <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-3">
        <Tally state={state} playerId="P1" active={activePlayer === 'P1'} />
        <span className="versus self-center">VS</span>
        <Tally state={state} playerId="P2" active={activePlayer === 'P2'} align="right" />
      </div>

      <div className="rule" />

      <div className="text-center text-[0.66rem] leading-relaxed">
        {anythingDeclared ? (
          <>
            <Projection
              state={state}
              playerId="P1"
              entry={preview.P1}
              summaryDamage={preview.P2.damageDealt}
            />
            <Projection
              state={state}
              playerId="P2"
              entry={preview.P2}
              summaryDamage={preview.P1.damageDealt}
            />
          </>
        ) : (
          <span className="text-[var(--muted)]">Aucun dé engagé pour l’instant.</span>
        )}
      </div>

      <div className="mt-auto flex justify-center pt-1">
        {phase === 'ROLL' ? (
          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={() => dispatch({ type: 'ROLL_ROUND' })}
          >
            Lancer les dés
          </button>
        ) : phase === 'REROLL' ? (
          <p className="text-center text-[0.66rem] text-[var(--muted)]">
            Préparez vos combos, votre réserve ou un Crochetage, puis choisissez les dés à relancer.
          </p>
        ) : phase === 'ACTION' ? (
          <div className="flex flex-col items-center gap-2">
            {pending ? (
              <p className="note-auto">
                Vos dés restants seront comptés :{' '}
                {unspent.damage > 0 ? (
                  <strong>
                    {unspent.damage} dégât{unspent.damage > 1 ? 's' : ''}
                  </strong>
                ) : null}
                {unspent.damage > 0 && unspent.defense > 0 ? ' · ' : null}
                {unspent.defense > 0 ? <strong>{unspent.defense} défense</strong> : null}
              </p>
            ) : null}
            {capacity ? (
              <p className="warn-capacity">
                ⚠ <strong>
                  {capacity.count} {capacity.label}
                </strong>{' '}
                non {capacity.count > 1 ? 'joués' : 'joué'} — {capacity.count > 1 ? 'ils seront perdus' : 'il sera perdu'}
              </p>
            ) : null}
            <button
              type="button"
              className={`btn btn-lg ${capacity ? '' : 'btn-primary'}`}
              onClick={() => dispatch({ type: 'END_TURN' })}
            >
              {activePlayer === 'P1' ? 'Passer au Joueur 2' : 'Résoudre le tour'}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Tally({
  state,
  playerId,
  active,
  align = 'left',
}: {
  state: GameState;
  playerId: PlayerId;
  active: boolean;
  align?: 'left' | 'right';
}) {
  const player = state.players[playerId];
  const profile = getClass(player.classId);
  const side = align === 'right' ? 'items-end text-right' : 'items-start text-left';
  // Engagé + ce que les dés en main vaudront à la validation.
  const potential = state.turn.phase === 'ACTION' ? getPotential(state, playerId) : { damage: 0, defense: 0 };
  const damage = player.pendingDamage + potential.damage;
  const defense = player.defense + potential.defense;

  return (
    <div className={`flex flex-col gap-1 ${side}`}>
      <span
        className={`text-[0.58rem] uppercase tracking-[0.14em] ${
          active ? 'text-[var(--gold-light)]' : 'text-[var(--muted)]'
        }`}
      >
        {active ? '▶ ' : ''}
        {profile.name}
      </span>

      <div className={`flex items-baseline gap-3 ${align === 'right' ? 'flex-row-reverse' : ''}`}>
        <span className="flex items-baseline gap-1" title="Dégâts annoncés">
          <FaceGlyph face="SWORD" className="h-3.5 w-3.5 translate-y-0.5" />
          <span className="big-number text-[1.6rem] text-[var(--enemy-light)]">
            {damage}
          </span>
        </span>
        <span className="flex items-baseline gap-1" title="Défense annoncée">
          <FaceGlyph face="SHIELD" className="h-3.5 w-3.5 translate-y-0.5" />
          <span className="big-number text-[1.6rem] text-[var(--self-light)]">
            {defense}
          </span>
        </span>
      </div>
    </div>
  );
}

/** Une ligne « X encaisse N PV », détaillée si des 💀 s'en mêlent. */
function Projection({
  state,
  playerId,
  entry,
  summaryDamage,
}: {
  state: GameState;
  playerId: PlayerId;
  entry: ReturnType<typeof projectResolution>[PlayerId];
  summaryDamage: number;
}) {
  const name = getClass(state.players[playerId].classId).name;
  const incoming = summaryDamage;
  if (entry.damageTaken === 0 && incoming === 0) return null;

  const parts: string[] = [];
  if (incoming > 0) {
    parts.push(
      entry.blocked > 0
        ? `${incoming} − ${entry.blocked} bloqués`
        : `${entry.damageThrough} reçu${entry.damageThrough > 1 ? 's' : ''}`,
    );
  }
  if (entry.skullDamage > 0) parts.push(`${entry.skullDamage} par 💀`);

  return (
    <div>
      <span className="text-[var(--muted)]">{name} encaisserait </span>
      <span className="font-mono text-[var(--enemy-light)]">{entry.damageTaken} PV</span>
      {parts.length > 0 ? (
        <span className="text-[var(--muted)]">
          {' ('}
          <GlyphText text={parts.join(' · ')} />
          {')'}
        </span>
      ) : null}
    </div>
  );
}
