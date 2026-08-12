'use client';

import { useEffect, useReducer, useState } from 'react';
import Board from './Board';
import ClassSelect from './ClassSelect';
import GameModeSelect, { type GameMode } from './GameModeSelect';
import GameOverOverlay from './GameOverOverlay';
import OnlineGame from './OnlineGame';
import ResolutionOverlay from './ResolutionOverlay';
import { createInitialState, GAME_CONFIG, randomSeed, reduce } from '@/game';
import type { ClassId } from '@/game';

/**
 * Seul point de couplage entre React et le moteur : `reduce` est le réducteur
 * pur du jeu, utilisé tel quel par useReducer.
 */
export default function Game({
  initialMode = null,
  inviteMatchId,
}: {
  initialMode?: GameMode | null;
  inviteMatchId?: string;
}) {
  const [mode, setMode] = useState<GameMode | null>(initialMode);

  if (!mode) return <GameModeSelect onChoose={setMode} />;
  if (mode === 'ONLINE') {
    return <OnlineGame onBack={() => setMode(null)} inviteMatchId={inviteMatchId} />;
  }
  return <LocalGame onBack={() => setMode(null)} />;
}

function LocalGame({ onBack }: { onBack: () => void }) {
  const [state, dispatch] = useReducer(reduce, undefined, createInitialState);
  const [announcementKey, setAnnouncementKey] = useState<string | null>(null);

  // Après une relance, on laisse les dés rouler avant de passer la main.
  const { rerollAnimating } = state.turn;
  useEffect(() => {
    if (!rerollAnimating) return;
    const timer = window.setTimeout(
      () => dispatch({ type: 'END_REROLL' }),
      GAME_CONFIG.REROLL_HANDOVER_MS,
    );
    return () => window.clearTimeout(timer);
  }, [rerollAnimating]);

  // Une annonce brève marque chaque passage de phase ou de joueur sans
  // interrompre la manipulation du plateau.
  const { round, phase, activePlayer } = state.turn;
  const transitionKey = `${round}:${phase}:${activePlayer}`;
  const timerKey = `${round}:${phase}:${activePlayer}`;
  const [timer, setTimer] = useState({ key: '', remainingSeconds: 0 });
  const isTimedPhase =
    (phase === 'ROLL' || phase === 'REROLL' || phase === 'ACTION') && !rerollAnimating;
  const timeLimitSeconds =
    phase === 'ROLL' ? GAME_CONFIG.ROLL_TIME_LIMIT_SECONDS : GAME_CONFIG.TURN_TIME_LIMIT_SECONDS;
  const timeLimitMs =
    phase === 'ROLL' ? GAME_CONFIG.ROLL_TIME_LIMIT_MS : GAME_CONFIG.TURN_TIME_LIMIT_MS;

  // Le lancer dure 10 s, chaque manipulation 30 s. Le délai est calculé sur
  // l'horloge réelle afin de ne pas dériver si l'onglet ralentit.
  useEffect(() => {
    if (!isTimedPhase) return;

    const deadline = Date.now() + timeLimitMs;
    const tick = () => {
      const remaining = Math.max(
        0,
        Math.ceil((deadline - Date.now()) / GAME_CONFIG.MILLISECONDS_PER_SECOND),
      );
      setTimer({ key: timerKey, remainingSeconds: remaining });
      if (remaining === 0) {
        dispatch({ type: 'TIMEOUT_PHASE', round, phase, playerId: activePlayer });
      }
    };

    tick();
    const timer = window.setInterval(tick, 200);
    return () => window.clearInterval(timer);
  }, [activePlayer, isTimedPhase, phase, round, timeLimitMs, timerKey]);

  useEffect(() => {
    const announce = phase === 'ROLL' || phase === 'REROLL' || phase === 'ACTION';
    if (!announce) {
      setAnnouncementKey(null);
      return;
    }

    setAnnouncementKey(transitionKey);
    const timer = window.setTimeout(() => {
      setAnnouncementKey((current) => (current === transitionKey ? null : current));
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [phase, transitionKey]);

  const start = (p1Class: ClassId, p2Class: ClassId) =>
    dispatch({ type: 'START_GAME', p1Class, p2Class, seed: randomSeed() });

  if (state.turn.phase === 'SETUP') {
    return <ClassSelect onStart={start} onBack={onBack} />;
  }

  return (
    <>
      <Board
        state={state}
        dispatch={dispatch}
        onQuit={() => dispatch({ type: 'RESTART' })}
        timeRemainingSeconds={
          isTimedPhase
            ? timer.key === timerKey
              ? timer.remainingSeconds
              : timeLimitSeconds
            : null
        }
        showAnnouncement={announcementKey === transitionKey}
      />

      {state.turn.phase === 'RESOLUTION' ? (
        <ResolutionOverlay state={state} dispatch={dispatch} />
      ) : null}

      {state.turn.phase === 'GAME_OVER' ? (
        <GameOverOverlay
          state={state}
          onRematch={() => start(state.players.P1.classId, state.players.P2.classId)}
          onChangeClasses={() => dispatch({ type: 'RESTART' })}
        />
      ) : null}
    </>
  );
}
