'use client';

import type { Dispatch } from 'react';
import FaceGlyph from './FaceGlyph';
import Portrait from './Portrait';
import { getClass, getCombo, opponentOf } from '@/game';
import type { Command, DiceFace, GameState, PlayerId, ResolutionSummary } from '@/game';

export default function ResolutionOverlay({
  state,
  dispatch,
  canAdvance = true,
}: {
  state: GameState;
  dispatch: Dispatch<Command>;
  /** En ligne, le joueur qui ouvre la prochaine manche la lance. */
  canAdvance?: boolean;
}) {
  const summary = state.lastResolution;
  if (!summary) return null;

  return (
    <div className="overlay">
      <div className="frame rise-in resolution-panel">
        <header className="resolution-header">
          <h2 className="title-serif text-[var(--gold-light)]">
            Résolution — manche {summary.round}
          </h2>
          <p>Les deux camps frappent en même temps</p>
        </header>

        <div className="resolution-recaps">
          {(['P1', 'P2'] as PlayerId[]).map((id) => (
            <Recap key={id} state={state} playerId={id} summary={summary} />
          ))}
        </div>

        <div className="resolution-footer">
          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={() => dispatch({ type: 'NEXT_ROUND' })}
            disabled={!canAdvance}
          >
            {canAdvance
              ? state.winner
                ? 'Voir le résultat'
                : 'Manche suivante'
              : 'En attente du joueur qui ouvre la manche'}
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
  const opponentId = opponentOf(playerId);
  const opponent = summary[opponentId];
  const comboDefs = player.combos
    .map((combo) => getCombo(combo.comboId))
    .filter((combo): combo is NonNullable<typeof combo> => Boolean(combo));
  const attackFromDice = player.committed
    .filter((action) => action.actionId === 'ATTACK')
    .reduce((total, action) => total + action.damage, 0);
  const specialAttack = comboDefs.reduce((total, combo) => total + combo.attack, 0);
  const generatedDefense =
    player.committed
      .filter((action) => action.actionId === 'GUARD')
      .reduce((total, action) => total + action.defense, 0) +
    comboDefs.reduce((total, combo) => total + combo.defense, 0);
  const directDealt = opponent.directTaken;

  return (
    <article className="frame resolution-card">
      <header className="resolution-card-header">
        <div className="resolution-portrait">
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
      </header>

      <div className="resolution-details">
        {attackFromDice > 0 || specialAttack > 0 || directDealt > 0 || opponent.defenseLost > 0 ? (
          <section className="resolution-section">
            <h3>Offensive</h3>
            <Line icon="SWORD" label="Attaque des dés" value={attackFromDice} tone="damage" />
            <Line icon="FLAME" label="Attaque spéciale" value={specialAttack} tone="magic" />
            <Line icon="SKULL" label="Dégâts directs" value={directDealt} tone="damage" />
            <Line icon="FOCUS" label="Retrait de défense" value={opponent.defenseLost} tone="magic" />
            <Line label="Attaque totale" value={entry.damageDealt} tone="damage" strong />
          </section>
        ) : null}

        {generatedDefense > 0 || entry.defenseLost > 0 || entry.defense > 0 || entry.healed > 0 ? (
          <section className="resolution-section">
            <h3>Protection et soins</h3>
            <Line icon="SHIELD" label="Défense générée" value={generatedDefense} tone="defense" />
            <Line icon="FOCUS" label="Défense retirée" value={-entry.defenseLost} tone="damage" />
            <Line icon="SHIELD" label="Défense finale" value={entry.defense} tone="defense" />
            <Line icon="FOCUS" label="Soins" value={entry.healed} sign="+" tone="defense" />
          </section>
        ) : null}

        {opponent.damageDealt > 0 || entry.blocked > 0 || entry.damageThrough > 0 || entry.skullDamage > 0 || entry.exileDamage > 0 || entry.directTaken > 0 || entry.selfCost > 0 ? (
          <section className="resolution-section resolution-section-received">
            <h3>Dégâts reçus</h3>
            <Line icon="SWORD" label="Attaque adverse" value={opponent.damageDealt} />
            <Line icon="SHIELD" label="Absorbés par la garde" value={-entry.blocked} tone="defense" />
            <Line icon="SWORD" label="Dégâts normaux" value={entry.damageThrough} tone="damage" />
            <Line icon="SKULL" label={`Ombres (${entry.skulls})`} value={entry.skullDamage} tone="damage" />
            <Line icon="SKULL" label="Ombres exilées" value={entry.exileDamage} tone="damage" />
            <Line icon="FLAME" label="Directs adverses" value={entry.directTaken} tone="damage" />
            <Line icon="SKULL" label="Coût des combos" value={entry.selfCost} tone="damage" />
            <Line label="Total subi" value={entry.damageTaken} tone="damage" strong />
          </section>
        ) : null}

        {player.combos.length > 0 ? (
          <section className="resolution-section resolution-combos">
            <h3>Combos joués</h3>
            <ul>
              {player.combos.map((combo) => (
                <li key={combo.id} title={combo.detail}>
                  <span>{combo.faces.join(' + ')}</span>
                  <strong>{combo.name}</strong>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      <div className="resolution-hp">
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
    </article>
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
  icon?: DiceFace;
  label: string;
  value: number;
  /** « + » pour les dégâts qui s'ajoutent après la garde. */
  sign?: string;
  tone?: 'neutral' | 'damage' | 'defense' | 'magic' | 'muted';
  strong?: boolean;
}) {
  if (value === 0) return null;

  const color =
    tone === 'damage'
      ? 'text-[var(--enemy-light)]'
      : tone === 'defense'
        ? 'text-[var(--self-light)]'
        : tone === 'magic'
          ? 'text-[#c792e8]'
        : tone === 'muted'
          ? 'text-[var(--muted)]'
          : '';
  return (
    <div className={`resolution-line ${color}`}>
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
