'use client';

import { useState } from 'react';
import FaceGlyph from './FaceGlyph';
import GlyphText from './GlyphText';
import Portrait from './Portrait';
import { CLASS_ORDER, CLASSES, FACE_META, FACES, GAME_CONFIG } from '@/game';
import type { ClassId } from '@/game';

export default function ClassSelect({
  onStart,
  onBack,
}: {
  onStart: (p1: ClassId, p2: ClassId) => void;
  onBack?: () => void;
}) {
  // Duel de test demandé par défaut.
  const [p1, setP1] = useState<ClassId>('PYROMANCER');
  const [p2, setP2] = useState<ClassId>('BERSERKER');

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[840px] flex-col justify-center gap-3 px-4 py-5">
      <header className="text-center">
        {onBack ? (
          <button type="button" className="btn btn-ghost mb-3" onClick={onBack}>
            ← Mode de jeu
          </button>
        ) : null}
        <h1 className="title-serif text-2xl tracking-wide text-[var(--gold-light)]">
          Duel de Dés
        </h1>
        <p className="mt-1 text-[0.62rem] uppercase tracking-[0.2em] text-[var(--self-light)]">
          Hors ligne · même écran
        </p>
        <p className="mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[0.58rem] uppercase tracking-[0.16em] text-[var(--muted)]">
          <span>
            {GAME_CONFIG.MAX_HP} PV · {GAME_CONFIG.DICE_COUNT} dés ·{' '}
            {GAME_CONFIG.FREE_REROLLS_PER_ROUND} relance
          </span>
          {FACES.map((face) => (
            <span key={face} className="flex items-center gap-1">
              <FaceGlyph face={face} className="h-3 w-3" />
              {FACE_META[face].name}
            </span>
          ))}
        </p>
      </header>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {CLASS_ORDER.map((id) => {
          const profile = CLASSES[id];
          const takenBy = [p1 === id ? 'J1' : null, p2 === id ? 'J2' : null].filter(Boolean);

          return (
            <article
              key={id}
              className={`class-card ${takenBy.length > 0 ? 'class-card-p1' : ''}`}
            >
              <div className="class-card-art">
                <Portrait profile={profile} />
                {takenBy.length > 0 ? (
                  <span className="absolute right-1.5 top-1.5 rounded border border-[var(--gold-dim)] bg-black/75 px-1.5 py-0.5 text-[0.55rem] font-bold tracking-[0.12em] text-[var(--gold-light)]">
                    {takenBy.join(' + ')}
                  </span>
                ) : null}
                <div className="class-card-banner">
                  <h2 className="title-serif text-base leading-tight tracking-[0.1em] text-[var(--gold-light)]">
                    {profile.name.toUpperCase()}
                  </h2>
                  <p className="mt-0.5 flex items-center justify-center gap-1 text-[0.52rem] uppercase tracking-[0.14em] text-[var(--muted)]">
                    <FaceGlyph face={profile.affinity} className="h-2.5 w-2.5" />
                    Affinité : {FACE_META[profile.affinity].name}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5 p-1.5">
                <button
                  type="button"
                  className={`btn px-1 py-1 text-[0.6rem] ${p1 === id ? 'btn-primary' : ''}`}
                  onClick={() => setP1(id)}
                >
                  Joueur 1
                </button>
                <button
                  type="button"
                  className={`btn px-1 py-1 text-[0.6rem] ${p2 === id ? 'btn-blue' : ''}`}
                  onClick={() => setP2(id)}
                >
                  Joueur 2
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Récapitulatif du duel choisi : les règles des deux classes retenues */}
      <div className="grid gap-3 sm:grid-cols-2">
        {([p1, p2] as ClassId[]).map((id, index) => {
          const profile = CLASSES[id];
          return (
            <div key={`${id}-${index}`} className="frame p-3">
              <h3 className={`panel-title mb-2 ${index === 0 ? '' : 'panel-title-enemy'}`}>
                Joueur {index + 1} · {profile.name}
              </h3>
              <ul className="flex list-disc flex-col gap-1 pl-4 text-[0.66rem] leading-snug text-[var(--muted)]">
                {profile.rules.map((rule) => (
                  <li key={rule}>
                    <GlyphText text={rule} />
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="flex justify-center">
        <button type="button" className="btn btn-primary btn-lg" onClick={() => onStart(p1, p2)}>
          Commencer le duel local
        </button>
      </div>
    </main>
  );
}
