'use client';

import { useEffect, useReducer } from 'react';
import Board from './Board';
import ClassSelect from './ClassSelect';
import GameOverOverlay from './GameOverOverlay';
import ResolutionOverlay from './ResolutionOverlay';
import { createInitialState, GAME_CONFIG, randomSeed, reduce } from '@/game';
import type { ClassId } from '@/game';

/**
 * Seul point de couplage entre React et le moteur : `reduce` est le réducteur
 * pur du jeu, utilisé tel quel par useReducer.
 */
export default function Game() {
  const [state, dispatch] = useReducer(reduce, undefined, createInitialState);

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

  const start = (p1Class: ClassId, p2Class: ClassId) =>
    dispatch({ type: 'START_GAME', p1Class, p2Class, seed: randomSeed() });

  if (state.turn.phase === 'SETUP') {
    return <ClassSelect onStart={start} />;
  }

  return (
    <>
      <Board state={state} dispatch={dispatch} onQuit={() => dispatch({ type: 'RESTART' })} />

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
