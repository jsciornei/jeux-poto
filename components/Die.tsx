'use client';

import { useEffect, useRef, useState, type DragEvent } from 'react';
import FaceGlyph from './FaceGlyph';
import { arcaneTargets, FACES, GAME_CONFIG } from '@/game';
import type { DiceFace, Die as DieModel } from '@/game';

export type DieTag = 'keep' | 'reroll' | 'free' | 'locked';

interface DieProps {
  die: DieModel;
  small?: boolean;
  selected?: boolean;
  targetable?: boolean;
  clickable?: boolean;
  /** ✨ pendant la phase d'action : un clic le relance gratuitement. */
  free?: boolean;
  /** Le dé vient d'apparaître lors du lancer commun. */
  initialRollAnimating?: boolean;
  badge?: string;
  /** Pastille GARDER / RELANCER affichée sous le dé pendant la relance. */
  tag?: DieTag;
  onClick?: () => void;
  /** Clic sur la pastille GARDER/RELANCER, indépendant du clic sur le dé. */
  onTagClick?: () => void;
  /** Le dé peut être glissé vers une case combo ou la réserve. */
  draggable?: boolean;
  onDragStart?: () => void;
  onDragEnd?: () => void;
  /** Cible disponible pour un geste de glisser-déposer. */
  dropTargetable?: boolean;
  onDragOver?: (event: DragEvent<HTMLDivElement>) => void;
  onDrop?: (event: DragEvent<HTMLDivElement>) => void;
  /** Les quatre faces que l'Arcaniste peut choisir au-dessus de son ✨. */
  arcaneChoices?: boolean;
  onArcaneChoice?: (face: DiceFace) => void;
}

const TAG_LABEL: Record<DieTag, string> = {
  keep: 'GARDER',
  reroll: 'RELANCER',
  free: 'RELANCE LIBRE',
  locked: 'BLOQUÉ',
};

/**
 * Un dé. Le résultat est déjà décidé par le moteur : l'animation ne fait que
 * défiler des faces aléatoires avant d'afficher la vraie.
 */
export default function Die({
  die,
  small,
  selected,
  targetable,
  clickable,
  free,
  initialRollAnimating = false,
  badge,
  tag,
  onClick,
  onTagClick,
  draggable,
  onDragStart,
  onDragEnd,
  dropTargetable,
  onDragOver,
  onDrop,
  arcaneChoices,
  onArcaneChoice,
}: DieProps) {
  const [display, setDisplay] = useState<DiceFace>(die.face);
  const [rolling, setRolling] = useState(false);
  const previousNonce = useRef(die.rollNonce);
  const initialRollPlayed = useRef(false);

  useEffect(() => {
    const nonceChanged = die.rollNonce !== previousNonce.current;
    const shouldPlayInitialRoll = initialRollAnimating && !initialRollPlayed.current;
    if (!nonceChanged && !shouldPlayInitialRoll) {
      setDisplay(die.face);
      setRolling(false);
      return;
    }
    previousNonce.current = die.rollNonce;
    if (shouldPlayInitialRoll) initialRollPlayed.current = true;
    setRolling(true);

    const interval = window.setInterval(() => {
      setDisplay(FACES[Math.floor(Math.random() * FACES.length)]);
    }, 55);
    const timeout = window.setTimeout(() => {
      window.clearInterval(interval);
      setDisplay(die.face);
      setRolling(false);
    }, GAME_CONFIG.ROLL_ANIMATION_MS);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timeout);
    };
  }, [die.rollNonce, die.face, initialRollAnimating]);

  const classes = [
    'die',
    small ? 'die-sm' : '',
    rolling ? 'die-rolling' : '',
    clickable ? 'die-clickable' : '',
    selected ? 'die-selected' : '',
    die.markedForReroll ? 'die-marked' : '',
    die.status === 'consumed' ? 'die-consumed' : '',
    targetable ? 'die-targetable' : '',
    free ? 'die-free' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const interactive = Boolean(clickable && onClick);
  const acceptsDrop = Boolean(onDrop);
  const enablesDrag = Boolean(draggable);

  return (
    <div
      className={`relative flex flex-col items-center ${dropTargetable ? 'die-drop-target' : ''}`}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      {arcaneChoices ? (
        <div className="die-arcane-choices" role="group" aria-label="Choisir la nouvelle face du dé">
          {arcaneTargets().map((face) => (
            <button
              key={face}
              type="button"
              className="die-arcane-choice"
              onClick={() => onArcaneChoice?.(face)}
              aria-label={`Transformer en ${face}`}
            >
              <FaceGlyph face={face} />
            </button>
          ))}
        </div>
      ) : null}
      <button
        type="button"
        className={classes}
        draggable={draggable}
        onDragStart={(event) => {
          event.dataTransfer.setData('text/plain', die.id);
          event.dataTransfer.effectAllowed = 'move';
          onDragStart?.();
        }}
        onDragEnd={() => onDragEnd?.()}
        style={{ '--roll-duration': `${GAME_CONFIG.ROLL_ANIMATION_MS}ms` } as React.CSSProperties}
        onClick={interactive ? onClick : undefined}
        disabled={!interactive && !acceptsDrop && !enablesDrag}
        tabIndex={!interactive && (acceptsDrop || enablesDrag) ? -1 : undefined}
        aria-disabled={!interactive}
        aria-pressed={selected}
      >
        <FaceGlyph face={display} />
        {badge ? <span className="die-badge">{badge}</span> : null}
      </button>
      {tag ? (
        onTagClick ? (
          <button type="button" className={`die-tag die-tag-${tag} die-tag-btn`} onClick={onTagClick}>
            {TAG_LABEL[tag]}
          </button>
        ) : (
          <span className={`die-tag die-tag-${tag}`}>{TAG_LABEL[tag]}</span>
        )
      ) : null}
    </div>
  );
}
