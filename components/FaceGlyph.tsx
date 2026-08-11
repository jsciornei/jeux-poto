import type { ReactNode } from 'react';
import { FACE_META } from '@/game';
import type { DiceFace } from '@/game';

/**
 * Symboles des faces, dessinés en SVG (plus d'emojis).
 * Chaque glyphe utilise `currentColor` : la couleur est pilotée par le CSS via
 * `.glyph[data-face]`, donc la même icône marche sur dé en os ou sur fond sombre.
 */
const GLYPHS: Record<DiceFace, ReactNode> = {
  SWORD: (
    <>
      <path d="M12 1.6 14.1 6.2v8.1H9.9V6.2z" />
      <path d="M5.6 14.6h12.8v2.1H5.6z" opacity="0.85" />
      <path d="M11 16.9h2v4.1h-2z" />
      <path d="M9.2 20.6h5.6v1.8H9.2z" opacity="0.85" />
    </>
  ),
  SHIELD: (
    <>
      <path d="M12 1.8 20.4 5v6.2c0 4.9-3.4 8.9-8.4 11-5-2.1-8.4-6.1-8.4-11V5z" />
      <path
        d="M12 4.4 17.9 6.6v4.7c0 3.6-2.4 6.6-5.9 8.2-3.5-1.6-5.9-4.6-5.9-8.2V6.6z"
        opacity="0.35"
        fill="#0b0d12"
      />
    </>
  ),
  FLAME: (
    <>
      <path d="M12.4 1.6c3 4.2 5.4 5.6 5.4 9.6a5.8 5.8 0 1 1-11.6 0c0-2.9 1.8-4.4 3.2-6.6.1 2.2 1 3.3 2 3.3 1.2 0 1.6-3.1 1-6.3z" />
      <path
        d="M12.1 11.4c1.3 1.8 2.4 2.4 2.4 4a2.5 2.5 0 1 1-5 0c0-1.6 1.3-2.3 2.6-4z"
        opacity="0.45"
        fill="#fff3d0"
      />
    </>
  ),
  FOCUS: (
    <>
      <path d="M12 1.4 13.9 9 21.5 12 13.9 15 12 22.6 10.1 15 2.5 12 10.1 9z" />
      <path d="M12 7.6 12.9 11 16.4 12 12.9 13 12 16.4 11.1 13 7.6 12 11.1 11z" opacity="0.5" fill="#fff8e2" />
    </>
  ),
  SKULL: (
    <>
      <path d="M12 1.8c-5.1 0-8.4 3.6-8.4 8.3 0 2.7 1.2 4.6 2.7 5.8v3.2c0 1 .8 1.7 1.7 1.7h8c1 0 1.7-.8 1.7-1.7v-3.2c1.5-1.2 2.7-3.1 2.7-5.8 0-4.7-3.3-8.3-8.4-8.3z" />
      <circle cx="8.5" cy="10.4" r="2.3" fill="#150a1e" />
      <circle cx="15.5" cy="10.4" r="2.3" fill="#150a1e" />
      <path d="M12 13.6 13.3 16h-2.6z" fill="#150a1e" />
      <path d="M9.6 17.4h1.2v3.4H9.6zM13.2 17.4h1.2v3.4h-1.2z" fill="#150a1e" opacity="0.75" />
    </>
  ),
  LOCK: (
    <>
      <path
        d="M8.1 10.2V7.9a3.9 3.9 0 0 1 7.8 0v2.3"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <rect x="4.6" y="9.9" width="14.8" height="11.4" rx="2.6" />
      <circle cx="12" cy="14.8" r="1.8" fill="#0d0b0a" />
      <rect x="11.2" y="15.6" width="1.6" height="3.4" rx="0.8" fill="#0d0b0a" />
    </>
  ),
};

export default function FaceGlyph({
  face,
  className = '',
}: {
  face: DiceFace;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`glyph ${className}`}
      data-face={face}
      fill="currentColor"
      role="img"
      aria-label={FACE_META[face].name}
    >
      {GLYPHS[face]}
    </svg>
  );
}
