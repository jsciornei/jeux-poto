'use client';

import { useState, type Dispatch } from 'react';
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
  FACE_META,
  COMBOS,
} from '@/game';
import type { ClassId, ComboId, Command, DiceFace, Die as DieModel, GameState, PlayerId } from '@/game';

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
  timeRemainingSeconds: number | null;
}

const PHASE_TITLE: Record<string, string> = {
  ROLL: 'en attente du lancer',
  REROLL: '1re manipulation',
  ACTION: '2e manipulation',
  RESOLUTION: 'résolution',
  GAME_OVER: 'fin du duel',
};

const COMBO_EFFECT_SHORT: Record<ComboId, string> = {
  RESTORE: '+3♥',
  RIPOSTE: '+1🛡 · ↩2',
  PRECISE_STRIKE: '+2⚔ · −1🛡',
  EMBER_WALL: '+1🛡 · 🔥1',
  CURSED_ARMOR: '+3🛡 · −1♥',
  BLOOD_SACRIFICE: '+3⚔ · −1♥',
  FATE_CORRUPTION: '↻ adv. · −1♥',
  TRANSMUTATION: '→⚔',
  CURSED_FLAME: '−2♥ adv. · −1♥',
};

const AFFINITY_SUMMARY: Record<ClassId, string> = {
  BERSERKER: '×2 dégâts',
  GUARDIAN: '×2 défense',
  PYROMANCER: 'paliers',
  ARCANIST: 'illusion',
  NECROMANCER: 'immunisé',
  THIEF: 'échange',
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
  timeRemainingSeconds,
}: PlayerStripProps) {
  const [cardFlipped, setCardFlipped] = useState(false);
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
  const potential = phase === 'ROLL' ? { damage: 0, defense: 0 } : getPotential(state, playerId);
  const projectedDamage = player.pendingDamage + potential.damage;
  const projectedDefense = player.defense + potential.defense;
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
    <section className={`frame player-board ${isActive ? 'frame-self' : 'frame-enemy'}`}>
      <div className="player-board-grid">
        {/* ---- Identité ---- */}
        <aside
          className={`player-status ${cardFlipped ? 'player-status-flipped' : ''}`}
          role="button"
          tabIndex={0}
          aria-pressed={cardFlipped}
          aria-label={cardFlipped ? 'Afficher la fiche du joueur' : 'Afficher la liste des combos'}
          onClick={() => setCardFlipped((flipped) => !flipped)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              setCardFlipped((flipped) => !flipped);
            }
          }}
        >
          <div className="player-card-inner">
            <div className="player-card-face player-card-front">
              <div className="player-portrait">
                <Portrait profile={profile} className="player-portrait-image" />
                <div className="player-identity">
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
              </div>

              <div className="player-status-content">
            <div className="player-affinity">
              <FaceGlyph face={profile.affinity} className="h-3 w-3" />
              <span>Affinité · {FACE_META[profile.affinity].name} {AFFINITY_SUMMARY[profile.id]}</span>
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

            <div className="stat-line" title="Dégâts projetés pour la résolution">
              <span>Dégâts</span>
              <span className="stat-value">{projectedDamage}</span>
            </div>
            <div className="stat-line" title="Défense projetée pour la résolution">
              <span>Défense</span>
              <span className="stat-value">{projectedDefense}</span>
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
            </div>

            <div className="player-card-face player-card-back" aria-hidden={!cardFlipped}>
              <div className="player-card-back-heading">
                <span>Combinaisons</span>
              </div>
              <ul className="player-combo-list">
                {COMBOS.map((combo) => (
                  <li key={combo.id}>
                    <span className="player-combo-faces">
                      {combo.faces.map((face) => (
                        <FaceGlyph key={face} face={face} className="h-3.5 w-3.5" />
                      ))}
                    </span>
                    <span className="player-combo-copy">
                      {combo.name}{' '}
                      <span className="player-combo-effect">({COMBO_EFFECT_SHORT[combo.id]})</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>

        {/* ---- Dés ---- */}
        <div className="player-pool">
          <h2 className={`panel-title ${isActive ? 'panel-title-self' : 'panel-title-enemy'}`}>
            {isActive
              ? phase === 'REROLL'
                ? 'Votre tour — 1re manipulation'
                : 'Votre tour — 2e manipulation'
              : `Adversaire — ${PHASE_TITLE[phase] ?? ''}`}
            {timeRemainingSeconds !== null ? (
              <span
                className={`turn-timer ${timeRemainingSeconds <= 10 ? 'turn-timer-urgent' : ''}`}
                aria-label={`${timeRemainingSeconds} secondes restantes`}
              >
                <span className="turn-timer-value">{timeRemainingSeconds}s</span>
                <span className="turn-timer-track" aria-hidden="true">
                  <span
                    className="turn-timer-fill"
                    style={{ width: `${(timeRemainingSeconds / GAME_CONFIG.TURN_TIME_LIMIT_SECONDS) * 100}%` }}
                  />
                </span>
              </span>
            ) : null}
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

          {isActive ? (
            <TurnControls
              phase={phase}
              activePlayer={state.turn.activePlayer}
              markedCount={markedCount}
              rolling={rolling}
              rerollsLeft={player.rerollsLeft}
              dispatch={dispatch}
            />
          ) : null}
        </div>

        {/* ---- Actions ---- */}
        <div className="player-actions">
          <ActionColumn state={state} dispatch={dispatch} playerId={playerId} isActive={isActive} />
        </div>
      </div>
    </section>
  );
}

function TurnControls({
  phase,
  activePlayer,
  markedCount,
  rolling,
  rerollsLeft,
  dispatch,
}: {
  phase: GameState['turn']['phase'];
  activePlayer: PlayerId;
  markedCount: number;
  rolling: boolean;
  rerollsLeft: number;
  dispatch: Dispatch<Command>;
}) {
  if (phase === 'ROLL') {
    return (
      <div className="turn-controls">
        <span className="turn-control-spacer" />
        <span className="turn-control-label">Lancer les dés</span>
        <button type="button" className="turn-control turn-control-confirm" onClick={() => dispatch({ type: 'ROLL_ROUND' })} aria-label="Lancer les dés">
          ✓
        </button>
      </div>
    );
  }

  if (phase === 'REROLL') {
    if (rolling) return null;

    return (
      <div className="turn-controls">
        <button
          type="button"
          className="turn-control turn-control-reroll"
          disabled={markedCount === 0}
          onClick={() => dispatch({ type: 'APPLY_REROLL' })}
          aria-label="Relancer les dés sélectionnés"
          title="Relancer les dés sélectionnés"
        >
          ↻
        </button>
        <span className="turn-control-label">
          {markedCount > 0 ? `${markedCount} dé${markedCount > 1 ? 's' : ''} à relancer` : 'Choisissez les dés'}
          <small>Relance restante : {rerollsLeft}</small>
        </span>
        <button
          type="button"
          className="turn-control turn-control-confirm"
          onClick={() => dispatch({ type: 'CONFIRM_REROLL' })}
          aria-label="Garder ce lancer"
          title="Garder ce lancer"
        >
          ✓
        </button>
      </div>
    );
  }

  if (phase === 'ACTION') {
    const label = activePlayer === 'P1' ? 'Passer au Joueur 2' : 'Résoudre le tour';
    return (
      <div className="turn-controls">
        <span className="turn-control-spacer" />
        <span className="turn-control-label">{label}</span>
        <button
          type="button"
          className="turn-control turn-control-confirm"
          onClick={() => dispatch({ type: 'END_TURN' })}
          aria-label={label}
          title={label}
        >
          ✓
        </button>
      </div>
    );
  }

  return null;
}
