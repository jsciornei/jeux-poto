'use client';

import type { Dispatch } from 'react';
import FaceGlyph from './FaceGlyph';
import GlyphText from './GlyphText';
import { arcaneTargets, getClass, getCombo, getOffers, getSelectionHint, FACE_META } from '@/game';
import type {
  ActionOffer,
  Command,
  CommittedAction,
  DiceFace,
  GameState,
  PlayerId,
  PreparedCombo,
} from '@/game';

/**
 * Colonne de droite d'un joueur : les actions déjà validées ce tour et, pour
 * le joueur actif, les combinaisons jouables avec sa sélection courante.
 */
export default function ActionColumn({
  state,
  dispatch,
  playerId,
  isSelf,
  isActive,
}: {
  state: GameState;
  dispatch: Dispatch<Command>;
  playerId: PlayerId;
  isSelf: boolean;
  isActive: boolean;
}) {
  const player = state.players[playerId];
  const { phase, pendingAction, selectedDiceIds } = state.turn;
  // Les combos se préparent dès la première manipulation (phase de relance).
  const canAct = isActive && (phase === 'ACTION' || phase === 'REROLL');

  const offers = canAct && !pendingAction
    ? getOffers(state, playerId).filter((offer) => offer.id !== 'COMBO')
    : [];
  const hint = canAct && !pendingAction ? getSelectionHint(state, playerId) : null;
  const hasSelection = selectedDiceIds.length > 0;
  const canLockPick = (phase === 'REROLL' || phase === 'ACTION') && getClass(player.classId).canSwap;

  return (
    <div className="flex h-full flex-col gap-2">
      <h3 className={`panel-title ${isSelf ? 'panel-title-self' : 'panel-title-enemy'}`}>
        {isSelf
          ? phase === 'REROLL'
            ? isActive
              ? 'Combos · 1re manip.'
              : 'Vos combos'
            : phase === 'ACTION'
              ? isActive
                ? 'Actions · 2e manip.'
                : 'Vos actions'
              : 'Vos actions'
          : 'Actions adverses'}
      </h3>

      {player.combos.length > 0 || player.committed.length > 0 ? (
        <ul className="flex flex-col gap-1.5">
          {/* Les combos restent affichés, nom et effet, jusqu'à la résolution. */}
          {player.combos.map((prepared) => (
            <ComboRow
              key={prepared.id}
              prepared={prepared}
              canCancel={canAct && !pendingAction && getCombo(prepared.comboId)?.target === 'none'}
              onCancel={() => dispatch({ type: 'CANCEL_COMBO', comboId: prepared.id })}
            />
          ))}
          {player.committed.map((entry) => (
            <CommittedRow
              key={entry.id}
              entry={entry}
              canCancel={canAct && entry.cancellable && !pendingAction}
              onCancel={() => dispatch({ type: 'CANCEL_COMMITTED', committedId: entry.id })}
            />
          ))}
        </ul>
      ) : (
        <p className="text-[0.66rem] leading-relaxed text-[var(--muted)]">
          {isSelf ? 'Aucune action validée.' : 'En attente.'}
        </p>
      )}

      {canAct ? (
        <div className="mt-auto flex flex-col gap-1.5 pt-2">
          {pendingAction ? (
            <TargetingBlock state={state} dispatch={dispatch} />
          ) : offers.length > 0 ? (
            <>
              <div className="rule" />
              {offers.map((offer) => (
                <OfferRow
                  key={offer.id}
                  offer={offer}
                  faces={offer.diceIds
                    .map((id) => player.dice.find((die) => die.id === id)?.face)
                    .filter((face): face is NonNullable<typeof face> => Boolean(face))}
                  dispatch={dispatch}
                />
              ))}
            </>
          ) : hasSelection ? (
            <p className="drop-hint">{hint ? <GlyphText text={hint} /> : null}</p>
          ) : (
            <p className="drop-hint">
              {phase === 'REROLL' ? (
                <>
                  Glissez deux dés dans la zone Combo.
                  <br />
                  {canLockPick
                    ? 'Glissez aussi un 🔒 sur un dé adverse pour le crocheter.'
                    : 'La pastille sous chaque dé gère la relance.'}
                </>
              ) : (
                <>
                  Cliquez vos dés pour composer une action, ou glissez-les dans Combo.
                  <br />
                  {canLockPick
                    ? 'Glissez aussi un 🔒 sur un dé adverse pour le crocheter.'
                    : 'La combinaison possible s’affiche ici.'}
                </>
              )}
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function valueClass(entry: { damage: number; defense: number }): string {
  if (entry.damage > 0) return 'action-value-damage';
  if (entry.defense > 0) return 'action-value-defense';
  return 'action-value-magic';
}

/** Un combo posé : nom, effet complet, jusqu'à la résolution. */
function ComboRow({
  prepared,
  canCancel,
  onCancel,
}: {
  prepared: PreparedCombo;
  canCancel: boolean;
  onCancel: () => void;
}) {
  return (
    <li className="action-row action-row-combo">
      <span className="flex shrink-0 items-center gap-0.5">
        {prepared.faces.map((face, index) => (
          <FaceGlyph key={`${face}-${index}`} face={face} className="h-4 w-4" />
        ))}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold text-[#d8bcf0]">{prepared.name}</span>
        <span className="offer-detail text-[var(--muted)]">{prepared.detail}</span>
      </span>
      {canCancel ? (
        <button
          type="button"
          className="action-remove"
          onClick={onCancel}
          title="Reprendre les deux dés"
          aria-label={`Annuler ${prepared.name}`}
        >
          ✕
        </button>
      ) : null}
    </li>
  );
}

function CommittedRow({
  entry,
  canCancel,
  onCancel,
}: {
  entry: CommittedAction;
  canCancel: boolean;
  onCancel: () => void;
}) {
  return (
    <li className="action-row">
      <span className="flex shrink-0 items-center gap-0.5">
        {entry.faces.map((face, index) => (
          <FaceGlyph key={`${face}-${index}`} face={face} className="h-4 w-4" />
        ))}
      </span>
      <span className="truncate">{entry.label}</span>
      <span className={`action-value ${valueClass(entry)}`}>{entry.detail}</span>
      {canCancel ? (
        <button
          type="button"
          className="action-remove"
          onClick={onCancel}
          title="Annuler cette action et récupérer les dés"
          aria-label={`Annuler ${entry.label}`}
        >
          ✕
        </button>
      ) : null}
    </li>
  );
}

function OfferRow({
  offer,
  faces,
  dispatch,
}: {
  offer: ActionOffer;
  faces: DiceFace[];
  dispatch: Dispatch<Command>;
}) {
  return (
    <button
      type="button"
      className="action-row action-row-offer"
      onClick={() => dispatch({ type: 'BEGIN_ACTION', actionId: offer.id })}
    >
      <span className="offer-plus">+</span>
      <span className="flex shrink-0 items-center gap-0.5">
        {faces.map((face, index) => (
          <FaceGlyph key={`${face}-${index}`} face={face} className="h-4 w-4" />
        ))}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{offer.label}</span>
        <span className={`offer-detail ${valueClass(offer)}`}>{offer.detail}</span>
      </span>
      {offer.targetScope !== 'none' ? (
        <span className="shrink-0 text-[var(--gold)]">›</span>
      ) : null}
    </button>
  );
}

function TargetingBlock({
  state,
  dispatch,
}: {
  state: GameState;
  dispatch: Dispatch<Command>;
}) {
  const pending = state.turn.pendingAction!;
  const player = state.players[state.turn.activePlayer];

  if (pending.needsFace && pending.targetDieId) {
    const face = player.dice.find((die) => die.id === pending.targetDieId)?.face ?? 'FOCUS';
    return (
      <div className="flex flex-col gap-1.5">
        <div className="rule" />
        <p className="text-[0.66rem] text-[var(--muted)]">
          Transformer ce <FaceGlyph face={face} className="inline-block h-3 w-3 align-[-0.15em]" />{' '}
          en :
        </p>
        {arcaneTargets().map((target) => (
          <button
            key={target}
            type="button"
            className="action-row action-row-offer"
            onClick={() => dispatch({ type: 'PICK_FACE', face: target })}
          >
            <FaceGlyph face={target} className="h-4 w-4 shrink-0" />
            <span className="truncate font-semibold">{FACE_META[target].name}</span>
            <span className="action-value action-value-magic">{FACE_META[target].short}</span>
          </button>
        ))}
        <button
          type="button"
          className="btn btn-ghost mt-1"
          onClick={() => dispatch({ type: 'CANCEL_ACTION' })}
        >
          Annuler
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="rule" />
      <p className="drop-hint">
        <strong className="text-[var(--gold-light)]">{pending.label}</strong>
        <br />
        Cliquez {pending.targetScope === 'ownDie' ? 'un de vos dés' : 'un dé adverse'} surligné.
      </p>
      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => dispatch({ type: 'CANCEL_ACTION' })}
      >
        Annuler
      </button>
    </div>
  );
}
