'use client';

import type { Dispatch } from 'react';
import Die from './Die';
import FaceGlyph from './FaceGlyph';
import {
  canReserve,
  canUnreserve,
  findCombo,
  freeReserveSlots,
  GAME_CONFIG,
  getSelectedDice,
  isReserved,
} from '@/game';
import type { Command, GameState, PlayerId } from '@/game';

/**
 * Barre sous les dés : les deux emplacements de combo à gauche, la réserve à
 * droite. Elle n'existe que pour le joueur actif — l'adversaire ne voit que sa
 * propre réserve, en lecture seule.
 */
export default function Tray({
  state,
  dispatch,
  playerId,
  isActive,
}: {
  state: GameState;
  dispatch: Dispatch<Command>;
  playerId: PlayerId;
  isActive: boolean;
}) {
  const player = state.players[playerId];
  const reserved = player.dice.filter(isReserved);
  const selected = isActive ? getSelectedDice(state, playerId) : [];
  const slots = GAME_CONFIG.RESERVE_SLOTS;
  const free = freeReserveSlots(state, playerId);

  const combo = selected.length === 2 ? findCombo(selected[0].face, selected[1].face) : undefined;
  const reservable = selected.length === 1 && canReserve(state, playerId, selected[0]);

  return (
    <div className="tray">
      {/* ---- Emplacements de combo ---- */}
      <div className="tray-zone">
        <span className="tray-label">Combo</span>
        <div className="flex items-center gap-1">
          <ComboSlot state={state} index={0} selected={selected} />
          <span className="tray-plus">+</span>
          <ComboSlot state={state} index={1} selected={selected} />
        </div>
        <span className={`tray-hint ${combo ? 'tray-hint-on' : ''}`}>
          {combo ? combo.name : selected.length === 2 ? 'aucun combo' : '2 dés'}
        </span>
      </div>

      {/* ---- Combos déjà préparés ---- */}
      {player.combos.length > 0 ? (
        <div className="tray-zone">
          <span className="tray-label">Préparés</span>
          <div className="flex flex-wrap items-center gap-1">
            {player.combos.map((prepared) => (
              <button
                key={prepared.id}
                type="button"
                className="tray-combo"
                title={`${prepared.name} — ${prepared.detail}`}
                disabled={!isActive}
                onClick={() => dispatch({ type: 'CANCEL_COMBO', comboId: prepared.id })}
              >
                <FaceGlyph face={prepared.faces[0]} className="h-3 w-3" />
                <FaceGlyph face={prepared.faces[1]} className="h-3 w-3" />
                <span className="truncate">{prepared.name}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* ---- Réserve ---- */}
      <div className="tray-zone ml-auto">
        <span className="tray-label">
          Réserve {reserved.length}/{slots}
        </span>
        <div className="flex items-center gap-1">
          {Array.from({ length: slots }, (_, index) => {
            const die = reserved[index];
            if (!die) return <span key={index} className="tray-slot" />;
            const removable = isActive && canUnreserve(state, playerId, die);
            return (
              <span key={die.id} className="relative">
                <Die
                  die={die}
                  small
                  clickable={removable}
                  onClick={() => dispatch({ type: 'UNRESERVE_DIE', dieId: die.id })}
                />
                {die.exiled ? <span className="tray-exiled" title="💀 exilé — définitif" /> : null}
              </span>
            );
          })}
        </div>
        {isActive ? (
          <button
            type="button"
            className="btn px-2 py-1 text-[0.55rem]"
            disabled={!reservable}
            title={
              free === 0
                ? 'Réserve pleine'
                : 'Met le dé sélectionné de côté pour le tour suivant'
            }
            onClick={() =>
              reservable ? dispatch({ type: 'RESERVE_DIE', dieId: selected[0].id }) : undefined
            }
          >
            Réserver
          </button>
        ) : null}
      </div>
    </div>
  );
}

function ComboSlot({
  state,
  index,
  selected,
}: {
  state: GameState;
  index: number;
  selected: ReturnType<typeof getSelectedDice>;
}) {
  const die = selected[index];
  if (!die) return <span className="tray-slot" />;
  return <Die die={die} small />;
}
