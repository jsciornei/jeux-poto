'use client';

import FaceGlyph from './FaceGlyph';
import { FACE_META, FACES } from '@/game';

/** Aide-mémoire permanent, en bas à gauche du plateau. */
export default function QuickRules() {
  return (
    <div className="frame flex flex-col gap-2.5 p-3">
      <h3 className="panel-title">Règles rapides</h3>

      <ol className="flex list-decimal flex-col gap-0.5 pl-4 text-[0.66rem] leading-snug text-[var(--muted)]">
        <li>Les deux joueurs lancent 5 dés.</li>
        <li>Chacun relance une fois.</li>
        <li>Chacun dépense ses dés.</li>
        <li>Tout se résout en même temps.</li>
      </ol>

      <div className="rule" />

      <ul className="flex flex-col gap-1">
        {FACES.map((face) => (
          <li key={face} className="flex items-start gap-2 text-[0.66rem] leading-snug">
            <FaceGlyph face={face} className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              <strong className="text-[var(--text)]">{FACE_META[face].name}</strong>
              <span className="text-[var(--muted)]"> — {FACE_META[face].short}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
