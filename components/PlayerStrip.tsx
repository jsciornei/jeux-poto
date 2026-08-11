'use client';

import type { Dispatch } from 'react';
import ActionColumn from './ActionColumn';
import Die, { type DieTag } from './Die';
import FaceGlyph from './FaceGlyph';
import Portrait from './Portrait';
import Tray from './Tray';
import {
  canReroll,
  canUnreserve,
  getPotential,
  getUnusedCapacity,
  isLegalTarget,
  poolDice,
  GAME_CONFIG,
  getClass,
} from '@/game';
import type { Command, DiceFace, Die as DieModel, GameState, PlayerId } from '@/game';

interface PlayerStripProps {
  state: GameState;
  dispatch: Dispatch<Command>;
  playerId: PlayerId;
  /** true = c'est ce joueur qui joue en ce moment (bandeau bleu, en bas). */
  isActive: boolean;
  isSelected: (die: DieModel) => boolean;
  isTargetable: (die: DieModel) => boolean;
  isClickable: (die: DieModel) => boolean;
  isFreeReroll: (die: DieModel) => boolean;
  onDieClick: (dieId: string) => void;
  onTagClick: (dieId: string) => void;
  onLockPickDrop: (dieId: string, targetDieId: string) => void;
  showArcaneChoices: (die: DieModel) => boolean;
  onArcaneFacePick: (face: DiceFace) => void;
}

const PHASE_TITLE: Record<string, string> = {
  ROLL: 'en attente du lancer',
  REROLL: '1re manipulation',
  ACTION: '2e manipulation',
  RESOLUTION: 'résolution',
  GAME_OVER: 'fin du duel',
};

export default function PlayerStrip({
  state,
  dispatch,
  playerId,
  isActive,
  isSelected,
  isTargetable,
  isClickable,
  isFreeReroll,
  onDieClick,
  onTagClick,
  onLockPickDrop,
  showArcaneChoices,
  onArcaneFacePick,
}: PlayerStripProps) {
  const player = state.players[playerId];
  const profile = getClass(player.classId);
  const { phase } = state.turn;
  const hpRatio = Math.max(0, player.hp) / GAME_CONFIG.MAX_HP;
  const inReroll = isActive && phase === 'REROLL';
  const rolling = state.turn.rerollAnimating;
  const markedCount = player.dice.filter((die) => die.markedForReroll).length;
  // Le pool du tour : la réserve a sa propre zone, et avant le lancer il n'y a rien.
  const pool = phase === 'ROLL' ? [] : poolDice(state, playerId);

  const skulls = profile.immuneToSkull
    ? 0
    : player.dice.filter((die) => die.status === 'available' && die.face === 'SKULL').length;
  // Ce que valent les dés encore en main, calculé par le moteur.
  const potential = getPotential(state, playerId);
  // Capacité de classe encore jouable (crochetage, contamination, transmutation).
  const capacity = getUnusedCapacity(state, playerId);
  // 🔒 vraiment morts : ceux que la classe ne sait pas exploiter.
  const deadLocks = profile.canSwap
    ? 0
    : player.dice.filter((die) => die.status === 'available' && die.face === 'LOCK').length;
  const activePlayer = state.turn.activePlayer;
  const activeProfile = getClass(state.players[activePlayer].classId);
  const canReceiveLockPick = (die: DieModel): boolean =>
    playerId !== activePlayer &&
    (phase === 'REROLL' || phase === 'ACTION') &&
    !state.turn.pendingAction &&
    activeProfile.canSwap &&
    state.players[activePlayer].dice.some(
      (candidate) => candidate.status === 'available' && candidate.face === 'LOCK',
    ) &&
    isLegalTarget('LOCK_PICK', die);

  const tagFor = (die: DieModel): DieTag | undefined => {
    if (die.status !== 'available') return undefined;
    // Le ✨ affiche sa relance libre même pendant la phase de relance.
    if (isFreeReroll(die)) return 'free';
    if (inReroll) {
      if (!canReroll(die)) return 'locked';
      return die.markedForReroll ? 'reroll' : undefined;
    }
    return undefined;
  };

  return (
    <section className={`frame ${isActive ? 'frame-self' : 'frame-enemy'} p-3`}>
      <div className="grid gap-3 lg:grid-cols-[224px_minmax(0,1fr)_216px]">
        {/* ---- Identité ---- */}
        <aside className="flex gap-2.5">
          <div className="aspect-square w-[76px] shrink-0">
            <Portrait profile={profile} />
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div>
              <div
                className={`text-[0.82rem] font-bold uppercase leading-tight tracking-[0.08em] ${
                  isActive ? 'text-[var(--self-light)]' : 'text-[var(--enemy-light)]'
                }`}
              >
                {profile.name}
              </div>
              <div className="text-[0.6rem] uppercase tracking-[0.16em] text-[var(--muted)]">
                {player.name}
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-baseline gap-1.5">
                <span className={isActive ? 'text-[var(--self-light)]' : 'text-[var(--enemy-light)]'}>
                  ♥
                </span>
                <span className="stat-value">{Math.max(0, player.hp)}</span>
                <span className="text-[0.65rem] text-[var(--muted)]">/ {GAME_CONFIG.MAX_HP}</span>
              </div>
              <div className="hp-track">
                <div
                  className={`hp-fill ${isActive ? 'hp-fill-self' : ''}`}
                  style={{ width: `${hpRatio * 100}%` }}
                />
              </div>
            </div>

            <div className="stat-line" title="Dégâts engagés · encore disponibles dans vos dés">
              <span>Dégâts</span>
              <span className="flex items-baseline gap-1.5">
                <span className="stat-value">{player.pendingDamage}</span>
                {potential.damage > 0 ? (
                  <span className="stat-potential text-[var(--enemy-light)]">
                    +{potential.damage}
                  </span>
                ) : null}
              </span>
            </div>
            <div className="stat-line" title="Défense engagée · encore disponible dans vos dés">
              <span>Défense</span>
              <span className="flex items-baseline gap-1.5">
                <span className="stat-value">{player.defense}</span>
                {potential.defense > 0 ? (
                  <span className="stat-potential text-[var(--self-light)]">
                    +{potential.defense}
                  </span>
                ) : null}
              </span>
            </div>

            <div className="stat-line !items-start">
              <span className="pt-0.5">Effets</span>
              <span className="flex flex-wrap justify-end gap-1">
                {skulls > 0 ? (
                  <span
                    className="flex items-center gap-1 text-[0.62rem] text-[var(--face-skull)]"
                    title="Perte de PV à la résolution"
                  >
                    <FaceGlyph face="SKULL" className="h-3 w-3" />−{skulls}
                  </span>
                ) : null}
                {capacity ? (
                  <span
                    className="capacity-chip"
                    title={`${capacity.count} ${capacity.label} encore jouable${capacity.count > 1 ? 's' : ''}`}
                  >
                    <FaceGlyph face={capacity.face} className="h-3 w-3" />×{capacity.count}
                  </span>
                ) : null}
                {deadLocks > 0 ? (
                  <span
                    className="flex items-center gap-1 text-[0.62rem] text-[var(--muted)]"
                    title="Dés sans effet pour cette classe"
                  >
                    <FaceGlyph face="LOCK" className="h-3 w-3 opacity-60" />×{deadLocks}
                  </span>
                ) : null}
                {skulls === 0 && deadLocks === 0 && !capacity ? (
                  <span className="text-[0.62rem] text-[var(--muted)]">—</span>
                ) : null}
              </span>
            </div>
          </div>
        </aside>

        {/* ---- Dés ---- */}
        <div className="flex flex-col gap-3">
          <h2 className={`panel-title ${isActive ? 'panel-title-self' : 'panel-title-enemy'}`}>
            {isActive
              ? phase === 'REROLL'
                ? 'Votre tour — 1re manipulation'
                : 'Votre tour — 2e manipulation'
              : `Adversaire — ${PHASE_TITLE[phase] ?? ''}`}
          </h2>

          <div
            className="flex flex-1 flex-wrap items-center justify-center gap-2.5"
            onDragOver={(event) => {
              if (isActive) event.preventDefault();
            }}
            onDrop={(event) => {
              // Ramener un dé de la réserve dans la rangée.
              event.preventDefault();
              const id = event.dataTransfer.getData('text/plain');
              const die = player.dice.find((candidate) => candidate.id === id);
              if (die && canUnreserve(state, playerId, die)) {
                dispatch({ type: 'UNRESERVE_DIE', dieId: id });
              }
            }}
          >
            {pool.length === 0 ? (
              <p className="py-6 text-[0.7rem] uppercase tracking-[0.18em] text-[var(--muted)]">
                Dés non lancés
              </p>
            ) : (
              pool.map((die) => (
                <Die
                  key={die.id}
                  die={die}
                  selected={isSelected(die)}
                  targetable={isTargetable(die)}
                  clickable={isClickable(die)}
                  free={isFreeReroll(die)}
                  badge={
                    die.status === 'consumed' ? '✓' : inReroll && die.markedForReroll ? '↻' : undefined
                  }
                  tag={tagFor(die)}
                  onClick={() => onDieClick(die.id)}
                  onTagClick={
                    inReroll && canReroll(die) ? () => onTagClick(die.id) : undefined
                  }
                  draggable={isActive && die.status === 'available'}
                  dropTargetable={canReceiveLockPick(die)}
                  onDragOver={
                    canReceiveLockPick(die)
                      ? (event) => {
                          event.preventDefault();
                          event.dataTransfer.dropEffect = 'move';
                        }
                      : undefined
                  }
                  onDrop={
                    canReceiveLockPick(die)
                      ? (event) => {
                          event.preventDefault();
                          onLockPickDrop(event.dataTransfer.getData('text/plain'), die.id);
                        }
                      : undefined
                  }
                  arcaneChoices={showArcaneChoices(die)}
                  onArcaneChoice={onArcaneFacePick}
                />
              ))
            )}
          </div>

          <Tray state={state} dispatch={dispatch} playerId={playerId} isActive={isActive} />

          <div className="flex flex-wrap items-center justify-center gap-2 border-t border-[var(--gold-dim)] pt-2.5">
            {inReroll ? (
              rolling ? (
                <span className="text-[0.62rem] uppercase tracking-[0.16em] text-[var(--self-light)]">
                  Les dés roulent…
                </span>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-blue"
                    disabled={markedCount === 0}
                    onClick={() => dispatch({ type: 'APPLY_REROLL' })}
                  >
                    ↻ Relancer les dés sélectionnés
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => dispatch({ type: 'CONFIRM_REROLL' })}
                  >
                    Garder ce lancer
                  </button>
                </>
              )
            ) : null}
            <span className="text-[0.6rem] uppercase tracking-[0.16em] text-[var(--muted)]">
              Relance restante : <span className="text-[var(--gold-light)]">{player.rerollsLeft}</span>
            </span>
          </div>
        </div>

        {/* ---- Actions ---- */}
        <div className="border-t border-[var(--gold-dim)] pt-3 lg:border-l lg:border-t-0 lg:pl-3 lg:pt-0">
          <ActionColumn state={state} dispatch={dispatch} playerId={playerId} isActive={isActive} />
        </div>
      </div>
    </section>
  );
}
