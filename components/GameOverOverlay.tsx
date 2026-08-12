'use client';

import Portrait from './Portrait';
import { getClass } from '@/game';
import type { GameState } from '@/game';

export default function GameOverOverlay({
  state,
  onRematch,
  onChangeClasses,
  showRematch = true,
  changeClassesLabel = 'Changer de classes',
}: {
  state: GameState;
  onRematch: () => void;
  onChangeClasses: () => void;
  showRematch?: boolean;
  changeClassesLabel?: string;
}) {
  if (!state.winner) return null;

  const winnerId = state.winner === 'DRAW' ? null : state.winner;
  const draw = winnerId === null;
  const winner = winnerId ? state.players[winnerId] : null;
  const profile = winner ? getClass(winner.classId) : null;

  return (
    <div className="overlay">
      <div className="frame rise-in w-full max-w-sm p-8 text-center">
        {profile ? (
          <div className="mx-auto mb-4 aspect-[5/4] w-36">
            <Portrait profile={profile} />
          </div>
        ) : (
          <div className="mb-4 text-5xl">⚖️</div>
        )}

        <h2 className="title-serif text-3xl tracking-wide text-[var(--gold-light)]">
          {draw ? 'Match nul' : `${winner?.name} l’emporte`}
        </h2>
        <p className="mt-2 text-[0.66rem] uppercase tracking-[0.16em] text-[var(--muted)]">
          {draw
            ? 'Les deux duellistes tombent ensemble'
            : `${profile?.name} · ${state.turn.round} manche${state.turn.round > 1 ? 's' : ''}`}
        </p>

        {/* Score final : les PV restants des deux camps. */}
        <div className="mt-5 flex items-stretch justify-center gap-3">
          {(['P1', 'P2'] as const).map((id) => {
            const player = state.players[id];
            const isWinner = state.winner === id;
            return (
              <div
                key={id}
                className={`frame flex-1 px-3 py-2.5 ${isWinner ? 'frame-self' : ''}`}
              >
                <div className="text-[0.55rem] uppercase tracking-[0.14em] text-[var(--muted)]">
                  {player.name}
                </div>
                <div className="text-[0.68rem] font-bold uppercase tracking-[0.08em] text-[var(--gold-light)]">
                  {getClass(player.classId).name}
                </div>
                <div
                  className={`stat-value mt-1 text-2xl ${
                    player.hp <= 0 ? 'text-[var(--enemy-light)]' : 'text-[var(--self-light)]'
                  }`}
                >
                  {player.hp}
                  <span className="ml-1 text-[0.55rem] uppercase tracking-[0.14em] text-[var(--muted)]">
                    PV
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-7 flex flex-wrap justify-center gap-2">
          {showRematch ? (
            <button type="button" className="btn btn-primary btn-lg" onClick={onRematch}>
              Rejouer
            </button>
          ) : null}
          <button type="button" className="btn" onClick={onChangeClasses}>
            {changeClassesLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
