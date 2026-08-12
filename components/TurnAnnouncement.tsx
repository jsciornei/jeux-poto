'use client';

import { getClass } from '@/game';
import type { GameState } from '@/game';

export default function TurnAnnouncement({
  state,
  embedded = false,
}: {
  state: GameState;
  embedded?: boolean;
}) {
  const { round, phase, activePlayer } = state.turn;
  const player = state.players[activePlayer];
  const profile = getClass(player.classId);
  const isRoll = phase === 'ROLL';

  const title = isRoll
    ? 'Lancer des dés'
    : phase === 'REROLL'
      ? 'Première manipulation'
      : 'Seconde manipulation';
  const instruction = isRoll
    ? 'Les deux combattants lancent leurs dés'
    : 'À vous de jouer';

  return (
    <div
      className={`turn-announcement ${embedded ? 'turn-announcement-embedded' : ''}`}
      role="status"
      aria-live="assertive"
      aria-atomic="true"
    >
      <div className="turn-announcement-card">
        <span className="turn-announcement-round">Manche {round}</span>
        <h2 className="title-serif turn-announcement-title">{title}</h2>
        <p className="turn-announcement-detail">
          {isRoll ? (
            instruction
          ) : (
            <>
              <strong>{player.name}</strong> · {profile.name}
              <span>{instruction}</span>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
