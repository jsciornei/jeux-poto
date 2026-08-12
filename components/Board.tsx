'use client';

import { useCallback, useEffect, useRef, useState, type Dispatch } from 'react';
import CombatLog from './CombatLog';
import GlyphText from './GlyphText';
import PlayerStrip from './PlayerStrip';
import QuickRules from './QuickRules';
import TurnAnnouncement from './TurnAnnouncement';
import { canArcaneShift, canFreeReroll, canReroll, GAME_CONFIG, getClass, isLegalTarget, opponentOf } from '@/game';
import type { Command, Die, GameState, PlayerId } from '@/game';

const PHASE_LABEL: Record<string, string> = {
  ROLL: 'Lancer',
  REROLL: '1re manipulation · relance',
  ACTION: '2e manipulation · actions',
  RESOLUTION: 'Résolution',
  GAME_OVER: 'Terminé',
};

export default function Board({
  state,
  dispatch,
  onQuit,
  timeRemainingSeconds,
  showAnnouncement,
  localPlayerId,
  mode = 'LOCAL',
}: {
  state: GameState;
  dispatch: Dispatch<Command>;
  onQuit: () => void;
  timeRemainingSeconds: number | null;
  showAnnouncement: boolean;
  /** En ligne, le camp local reste toujours en bas du plateau. */
  localPlayerId?: PlayerId;
  mode?: 'LOCAL' | 'ONLINE';
}) {
  const { phase, activePlayer, selectedDiceIds, pendingAction } = state.turn;
  const [initialRollAnimating, setInitialRollAnimating] = useState(false);
  const previousPhase = useRef(phase);
  const rollAnimationTimeout = useRef<number | null>(null);

  const triggerInitialRollAnimation = useCallback(() => {
    setInitialRollAnimating(true);
    if (rollAnimationTimeout.current !== null) {
      window.clearTimeout(rollAnimationTimeout.current);
    }
    rollAnimationTimeout.current = window.setTimeout(() => {
      setInitialRollAnimating(false);
      rollAnimationTimeout.current = null;
    }, GAME_CONFIG.ROLL_ANIMATION_MS);
  }, []);

  useEffect(() => {
    return () => {
      if (rollAnimationTimeout.current !== null) {
        window.clearTimeout(rollAnimationTimeout.current);
      }
    };
  }, []);

  useEffect(() => {
    const previous = previousPhase.current;
    previousPhase.current = phase;
    if (previous === 'ROLL' && phase === 'REROLL') {
      triggerInitialRollAnimation();
    }
  }, [phase, triggerInitialRollAnimation]);

  const selected = new Set(selectedDiceIds);
  const self = localPlayerId ?? activePlayer;
  const opponent = opponentOf(self);
  const activeOpponent = opponentOf(activePlayer);
  const live = phase === 'ROLL' || phase === 'REROLL' || phase === 'ACTION';
  const canControl = !localPlayerId || activePlayer === localPlayerId;

  const targetOwner: PlayerId | null = pendingAction
    ? pendingAction.targetScope === 'ownDie'
      ? activePlayer
      : activeOpponent
    : null;

  const isTargetable = (ownerId: PlayerId, die: Die): boolean => {
    if (!pendingAction || !isLegalTarget(pendingAction.actionId, die)) return false;
    if (ownerId !== targetOwner) return false;
    // Les dés qui paient l'action ne peuvent pas être leur propre cible.
    if (ownerId === activePlayer && pendingAction.diceIds.includes(die.id)) return false;
    return true;
  };

  const isClickable = (ownerId: PlayerId, die: Die): boolean => {
    if (state.turn.rerollAnimating) return false;
    if (!canControl) return false;
    if (pendingAction) return isTargetable(ownerId, die);
    if (ownerId !== activePlayer || die.status !== 'available') return false;
    if (phase === 'REROLL') return canReroll(die);
    return phase === 'ACTION';
  };

  /** Un ✨ se relance ou ouvre son Illusion d'un clic ; les autres dés se sélectionnent. */
  const isFreeReroll = (ownerId: PlayerId, die: Die): boolean =>
    canFreeReroll(state, ownerId, die);

  const handleDieClick = (ownerId: PlayerId, dieId: string): void => {
    if (!canControl) return;
    if (pendingAction) {
      dispatch({ type: 'PICK_TARGET', dieId });
      return;
    }
    if (ownerId !== activePlayer) return;
    const die = state.players[ownerId].dice.find((candidate) => candidate.id === dieId);
    if (!die) return;

    // Le ✨ passe avant tout le reste : un clic = une relance gratuite,
    // à n'importe quelle phase du tour.
    if (isFreeReroll(ownerId, die)) {
      dispatch({ type: 'FREE_REROLL', dieId });
      return;
    }
    if (canArcaneShift(state, ownerId, die)) {
      dispatch({ type: 'BEGIN_ILLUSION', dieId });
      return;
    }
    if (phase === 'REROLL' && canReroll(die)) {
      dispatch({ type: 'TOGGLE_REROLL_MARK', dieId });
      return;
    }
    // En seconde manipulation, le clic sert à composer une action.
    dispatch({ type: 'TOGGLE_SELECT', dieId });
  };

  const handleTagClick = (ownerId: PlayerId, dieId: string): void => {
    if (!canControl || pendingAction || ownerId !== activePlayer || phase !== 'REROLL') return;
    dispatch({ type: 'TOGGLE_REROLL_MARK', dieId });
  };

  const strip = (id: PlayerId, isSelf: boolean) => (
    <PlayerStrip
      state={state}
      dispatch={dispatch}
      playerId={id}
      isSelf={isSelf}
      isActive={isSelf && canControl && live}
      initialRollAnimating={initialRollAnimating}
      isSelected={(die) => id === activePlayer && selected.has(die.id)}
      isTargetable={(die) => isTargetable(id, die)}
      isClickable={(die) => isClickable(id, die)}
      isFreeReroll={(die) => isFreeReroll(id, die)}
      onDieClick={(dieId) => handleDieClick(id, dieId)}
      onTagClick={(dieId) => handleTagClick(id, dieId)}
      onLockPickDrop={(dieId, targetDieId) =>
        dispatch({ type: 'LOCK_PICK_DROP', dieId, targetDieId })
      }
      showArcaneChoices={(die) =>
        id === activePlayer &&
        pendingAction?.actionId === 'ILLUSION' &&
        pendingAction.targetDieId === die.id
      }
      onArcaneFacePick={(face) => dispatch({ type: 'PICK_FACE', face })}
    />
  );

  const rollPrompt = phase === 'ROLL' && canControl;
  const urgentCountdown =
    phase !== 'ROLL' && timeRemainingSeconds !== null && timeRemainingSeconds <= 10;
  const timedTurn =
    timeRemainingSeconds !== null && (phase === 'ROLL' || phase === 'REROLL' || phase === 'ACTION');
  const turnAtBottom = activePlayer === self;

  return (
    <main className="board-page">
      <header className="board-header">
        <div className="flex items-baseline gap-3">
          <h1 className="title-serif text-lg tracking-wide text-[var(--gold-light)]">
            Duel de Dés
          </h1>
          <span className="text-[0.62rem] uppercase tracking-[0.2em] text-[var(--muted)]">
            Manche {state.turn.round} · {PHASE_LABEL[phase]}
            {live
              ? localPlayerId
                ? activePlayer === localPlayerId
                  ? ' · À vous'
                  : ' · Adversaire joue'
                : ` · ${state.players[activePlayer].name}`
              : ''}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <RulesDrawer state={state} />
          <span className="rounded border border-[var(--gold-dim)] px-2 py-1 text-[0.6rem] uppercase tracking-[0.14em] text-[var(--muted)]">
            {mode === 'ONLINE' ? 'En ligne' : 'Hors ligne'}
          </span>
          <button type="button" className="btn btn-ghost" onClick={onQuit}>
            {mode === 'ONLINE' ? 'Quitter' : 'Changer de classes'}
          </button>
        </div>
      </header>

      <div className="battle-layout">
        <section className="battlefield" aria-label="Plateau de duel">
          {/* En ligne, le camp local reste en bas, même quand l’adversaire joue. */}
          {strip(opponent, false)}

          <section className={`battlefield-arena ${rollPrompt ? 'battlefield-arena-roll' : ''}`} aria-label="Aire de résolution">
            <div className="arena-mark" aria-hidden="true">✦</div>
            {showAnnouncement ? (
              <TurnAnnouncement
                state={state}
                embedded
                viewerId={localPlayerId}
                compactOnline={mode === 'ONLINE'}
              />
            ) : null}
            {rollPrompt ? (
              <button
                type="button"
                className="arena-roll-action"
                onClick={() => {
                  triggerInitialRollAnimation();
                  dispatch({ type: 'ROLL_ROUND' });
                }}
                aria-label="Lancer les dés"
              >
                <span className="arena-roll-die" aria-hidden="true">?</span>
                <span className="arena-roll-label">Lancer les dés</span>
              </button>
            ) : null}
            {timedTurn ? (
              <div
                className={`arena-countdown ${rollPrompt ? 'arena-countdown-roll' : ''} ${urgentCountdown ? 'arena-countdown-urgent' : ''} ${showAnnouncement ? 'arena-countdown-with-announcement' : ''}`}
                role="status"
                aria-live={urgentCountdown ? 'assertive' : 'polite'}
              >
                {!urgentCountdown ? (
                  <span className={turnAtBottom ? 'arena-turn-bottom' : 'arena-turn-top'}>
                    {turnAtBottom ? 'À votre tour !' : 'Tour de l’adversaire'}
                  </span>
                ) : null}
                <strong>{timeRemainingSeconds}</strong>
              </div>
            ) : null}
          </section>

          {strip(self, true)}
        </section>

        <aside className="battle-sidebar" aria-label="Journal et règles">
          <CombatLog log={state.log} />
          <QuickRules />
        </aside>
      </div>
    </main>
  );
}

function RulesDrawer({ state }: { state: GameState }) {
  const profiles = (['P1', 'P2'] as const).map((id) => ({
    id,
    name: state.players[id].name,
    profile: getClass(state.players[id].classId),
  }));

  return (
    <details className="relative">
      <summary className="btn btn-ghost cursor-pointer list-none">Capacités</summary>
      <div className="frame absolute right-0 z-40 mt-2 w-[min(92vw,24rem)] p-4">
        {profiles.map(({ id, name, profile }) => (
          <div key={id} className="mb-3 last:mb-0">
            <h3 className="panel-title mb-1.5">
              {profile.name} · {name}
            </h3>
            <ul className="list-disc pl-4 text-[0.68rem] leading-snug text-[var(--muted)]">
              {profile.rules.map((rule) => (
                <li key={rule}>
                  <GlyphText text={rule} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </details>
  );
}
