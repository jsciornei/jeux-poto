'use client';

import { useState, type Dispatch, type DragEvent } from 'react';
import Die from './Die';
import {
  canReserve,
  canUnreserve,
  findCombo,
  freeReserveSlots,
  GAME_CONFIG,
  getCombo,
  getSelectedDice,
  isReserved,
} from '@/game';
import type { Command, GameState, PlayerId, PreparedCombo } from '@/game';

type DropZone = 'combo' | 'reserve';

/**
 * Barre sous les dés : les emplacements de combo à gauche, la réserve à droite.
 * On y amène les dés en les faisant glisser depuis la rangée. Les dés d'un
 * combo validé restent dans leurs cases, consommés, jusqu'à la résolution.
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
  const [over, setOver] = useState<DropZone | null>(null);
  const player = state.players[playerId];
  const reserved = player.dice.filter(isReserved);
  const selected = isActive ? getSelectedDice(state, playerId) : [];
  const slots = GAME_CONFIG.RESERVE_SLOTS;

  const combo = selected.length === 2 ? findCombo(selected[0].face, selected[1].face) : undefined;

  const dieFrom = (event: DragEvent) => {
    const id = event.dataTransfer.getData('text/plain');
    return player.dice.find((die) => die.id === id);
  };

  const allow = (zone: DropZone) => (event: DragEvent) => {
    if (!isActive) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    setOver(zone);
  };

  /** Déposer dans une case combo = engager le dé dans la combinaison. */
  const dropOnCombo = (event: DragEvent) => {
    event.preventDefault();
    setOver(null);
    const die = dieFrom(event);
    if (!die || !isActive) return;
    if (selected.some((item) => item.id === die.id)) return;
    // Les deux cases sont pleines : on repart d'une paire neuve.
    if (selected.length >= 2) dispatch({ type: 'CLEAR_SELECTION' });
    dispatch({ type: 'TOGGLE_SELECT', dieId: die.id });
  };

  const dropOnReserve = (event: DragEvent) => {
    event.preventDefault();
    setOver(null);
    const die = dieFrom(event);
    if (!die || !isActive) return;
    dispatch({ type: 'RESERVE_DIE', dieId: die.id });
  };

  return (
    <div className="tray">
      {/* ---- Combos ---- */}
      <div className="tray-zone">
        <span className="tray-label">Combo</span>

        {player.combos.map((prepared) => (
          <PreparedPair
            key={prepared.id}
            state={state}
            playerId={playerId}
            prepared={prepared}
            canCancel={isActive}
            onCancel={() => dispatch({ type: 'CANCEL_COMBO', comboId: prepared.id })}
          />
        ))}

        {isActive ? (
          <>
            <span
              className="flex items-center gap-1"
              onDragOver={allow('combo')}
              onDragLeave={() => setOver(null)}
              onDrop={dropOnCombo}
            >
              <ComboSlot die={selected[0]} highlight={over === 'combo'} />
              <span className="tray-plus">+</span>
              <ComboSlot die={selected[1]} highlight={over === 'combo'} />
            </span>
            <span className={`tray-hint ${combo ? 'tray-hint-on' : ''}`}>
              {combo
                ? combo.name
                : selected.length === 2
                  ? 'aucun combo'
                  : selected.length === 1
                    ? 'encore 1 dé'
                    : 'glissez 2 dés'}
            </span>
          </>
        ) : player.combos.length === 0 ? (
          <span className="tray-hint">—</span>
        ) : null}
      </div>

      {/* ---- Réserve ---- */}
      <div
        className="tray-zone ml-auto"
        onDragOver={allow('reserve')}
        onDragLeave={() => setOver(null)}
        onDrop={dropOnReserve}
      >
        <span className="tray-label">
          Réserve {reserved.length}/{slots}
        </span>
        <div className="flex items-center gap-1">
          {Array.from({ length: slots }, (_, index) => {
            const die = reserved[index];
            if (!die) {
              return (
                <span
                  key={index}
                  className={`tray-slot ${over === 'reserve' ? 'tray-slot-over' : ''}`}
                />
              );
            }
            const removable = isActive && canUnreserve(state, playerId, die);
            return (
              <span key={die.id} className="relative">
                <Die
                  die={die}
                  small
                  clickable={removable}
                  draggable={removable}
                  onClick={() => dispatch({ type: 'UNRESERVE_DIE', dieId: die.id })}
                />
                {die.exiled ? <span className="tray-exiled" title="💀 exilé — définitif" /> : null}
              </span>
            );
          })}
        </div>
        {isActive ? (
          <span className="tray-hint">
            {freeReserveSlots(state, playerId) > 0 ? 'glissez un dé' : 'pleine'}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function ComboSlot({
  die,
  highlight,
}: {
  die?: ReturnType<typeof getSelectedDice>[number];
  highlight?: boolean;
}) {
  if (!die) return <span className={`tray-slot ${highlight ? 'tray-slot-over' : ''}`} />;
  return <Die die={die} small />;
}

/** Un combo validé : ses deux dés restent en case, consommés. */
function PreparedPair({
  state,
  playerId,
  prepared,
  canCancel,
  onCancel,
}: {
  state: GameState;
  playerId: PlayerId;
  prepared: PreparedCombo;
  canCancel: boolean;
  onCancel: () => void;
}) {
  const player = state.players[playerId];
  const dice = prepared.diceIds
    .map((id) => player.dice.find((die) => die.id === id))
    .filter((die): die is NonNullable<typeof die> => Boolean(die));
  const def = getCombo(prepared.comboId);
  // Les combos à effet immédiat ont déjà touché au hasard : pas de retour.
  const reversible = canCancel && def?.target === 'none';

  return (
    <span className="tray-pair" title={`${prepared.name} — ${prepared.detail}`}>
      <span className="flex items-center gap-1">
        {dice.map((die) => (
          <Die key={die.id} die={die} small />
        ))}
      </span>
      <span className="tray-pair-name">{prepared.name}</span>
      {reversible ? (
        <button type="button" className="tray-pair-x" onClick={onCancel} aria-label="Annuler">
          ✕
        </button>
      ) : null}
    </span>
  );
}
