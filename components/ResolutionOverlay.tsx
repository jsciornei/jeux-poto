'use client';

import type { Dispatch } from 'react';
import FaceGlyph from './FaceGlyph';
import Portrait from './Portrait';
import { getClass, opponentOf } from '@/game';
import type { Command, GameState, PlayerId, ResolutionSummary } from '@/game';

export default function ResolutionOverlay({
  state,
  dispatch,
}: {
  state: GameState;
  dispatch: Dispatch<Command>;
}) {
  const summary = state.lastResolution;
  if (!summary) return null;

  return (
    <div className="overlay">
      <div className="frame rise-in w-full max-w-3xl p-6">
        <h2 className="title-serif mb-1 text-center text-2xl text-[var(--gold-light)]">
          Résolution — manche {summary.round}
        </h2>
        <p className="mb-5 text-center text-[0.62rem] uppercase tracking-[0.16em] text-[var(--muted)]">
          Les deux camps frappent en même temps
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          {(['P1', 'P2'] as PlayerId[]).map((id) => (
            <Recap key={id} state={state} playerId={id} summary={summary} />
          ))}
        </div>

        <div className="mt-6 flex justify-center">
          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={() => dispatch({ type: 'NEXT_ROUND' })}
          >
            {state.winner ? 'Voir le résultat' : 'Manche suivante'}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Le détail complet du calcul, ligne à ligne :
 * attaque reçue − bloqué par la garde + 💀 restants = total subi.
 */
function Recap({
  state,
  playerId,
  summary,
}: {
  state: GameState;
  playerId: PlayerId;
  summary: ResolutionSummary;
}) {
  const player = state.players[playerId];
  const profile = getClass(player.classId);
  const entry = summary[playerId];
  const incoming = summary[opponentOf(playerId)].damageDealt;

  return (
    <div className="frame p-4">
      <div className="mb-3 flex items-center gap-3">
        <div className="aspect-square w-10 shrink-0">
          <Portrait profile={profile} />
        </div>
        <div>
          <div className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--gold-light)]">
            {profile.name}
          </div>
          <div className="text-[0.6rem] uppercase tracking-[0.16em] text-[var(--muted)]">
            {player.name}
          </div>
        </div>
      </div>

      {/* Ce qu'il inflige */}
      <Line
        icon="SWORD"
        label="Inflige à l’adversaire"
        value={entry.damageDealt}
        tone="damage"
      />

      <div className="my-2.5 h-px bg-[var(--gold-dim)]" />

      {/* Ce qu'il subit, décomposé */}
      <p className="mb-1.5 text-[0.58rem] uppercase tracking-[0.16em] text-[var(--muted)]">
        Ce qu’il encaisse
      </p>

      <Line icon="SWORD" label="Attaque reçue" value={incoming} />
      <Line
        icon="SHIELD"
        label={`Bloqué par la garde (${entry.defense})`}
        value={-entry.blocked}
        tone={entry.blocked > 0 ? 'defense' : 'muted'}
      />
      <Line
        icon="SKULL"
        label={`Ombres restées (${entry.skulls})`}
        value={entry.skullDamage}
        sign={entry.skullDamage > 0 ? '+' : ''}
        tone={entry.skullDamage > 0 ? 'damage' : 'muted'}
      />

      <div className="my-2 h-px bg-[var(--gold-dim)]" />

      <Line label="Total subi" value={entry.damageTaken} tone="damage" strong />

      <div className="mt-3 border-t border-[var(--gold-dim)] pt-2 text-center">
        <span className="stat-value text-lg">{entry.hpBefore}</span>
        <span className="mx-2 text-[var(--muted)]">→</span>
        <span
          className={`stat-value text-xl ${entry.hpAfter <= 0 ? 'text-[var(--enemy-light)]' : ''}`}
        >
          {entry.hpAfter}
        </span>
        <span className="ml-1 text-[0.6rem] uppercase tracking-[0.14em] text-[var(--muted)]">
          PV
        </span>
      </div>
    </div>
  );
}

function Line({
  icon,
  label,
  value,
  sign = '',
  tone = 'neutral',
  strong,
}: {
  icon?: 'SWORD' | 'SHIELD' | 'SKULL';
  label: string;
  value: number;
  /** « + » pour les dégâts qui s'ajoutent après la garde. */
  sign?: string;
  tone?: 'neutral' | 'damage' | 'defense' | 'muted';
  strong?: boolean;
}) {
  const color =
    tone === 'damage'
      ? 'text-[var(--enemy-light)]'
      : tone === 'defense'
        ? 'text-[var(--self-light)]'
        : tone === 'muted'
          ? 'text-[var(--muted)]'
          : '';
  return (
    <div className={`flex items-baseline justify-between gap-3 py-0.5 text-[0.72rem] ${color}`}>
      <span className="flex items-center gap-1.5">
        {icon ? <FaceGlyph face={icon} className="h-3 w-3 shrink-0" /> : null}
        <span className={strong ? 'font-semibold' : 'text-[var(--muted)]'}>{label}</span>
      </span>
      <span className={`font-mono ${strong ? 'text-base font-bold' : ''}`}>
        {sign}
        {value}
      </span>
    </div>
  );
}
