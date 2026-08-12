'use client';

import { getClass } from '@/game';
import type { GameState, PlayerId } from '@/game';

export default function TurnAnnouncement({
  state,
  embedded = false,
  viewerId,
  compactOnline = false,
}: {
  state: GameState;
  embedded?: boolean;
  viewerId?: PlayerId;
  /** En ligne, l’annonce ne montre pas l’identité de l’adversaire. */
  compactOnline?: boolean;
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
    : viewerId && viewerId !== activePlayer
      ? 'L’adversaire joue'
      : 'À vous de jouer';
  const onlineInstruction = viewerId === activePlayer ? 'À votre tour !' : 'Tour de l’adversaire';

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
          {compactOnline ? (
            onlineInstruction
          ) : isRoll ? (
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
