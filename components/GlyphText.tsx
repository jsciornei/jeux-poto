import { Fragment } from 'react';
import FaceGlyph from './FaceGlyph';
import type { DiceFace } from '@/game';

/**
 * Le moteur écrit ses messages en texte pur (avec des emojis de faces) pour
 * rester testable hors navigateur. Ce composant remplace ces emojis par les
 * glyphes SVG au moment du rendu — aucun emoji ne subsiste à l'écran.
 */
const EMOJI_TO_FACE: Record<string, DiceFace> = {
  '⚔️': 'SWORD',
  '⚔': 'SWORD',
  '🛡️': 'SHIELD',
  '🛡': 'SHIELD',
  '🔥': 'FLAME',
  '✨': 'FOCUS',
  '💀': 'SKULL',
  '🔒': 'LOCK',
};

// Les formes longues (avec sélecteur de variante) d'abord, sinon la forme
// courte capturerait le caractère et laisserait le U+FE0F orphelin.
const PATTERN = new RegExp(
  `(${Object.keys(EMOJI_TO_FACE)
    .sort((a, b) => b.length - a.length)
    .join('|')})`,
  'g',
);

export default function GlyphText({ text }: { text: string }) {
  return (
    <>
      {text.split(PATTERN).map((part, index) => {
        const face = EMOJI_TO_FACE[part];
        return face ? (
          <FaceGlyph
            key={index}
            face={face}
            className="mx-[0.08em] inline-block h-[1.05em] w-[1.05em] align-[-0.18em]"
          />
        ) : (
          <Fragment key={index}>{part}</Fragment>
        );
      })}
    </>
  );
}
