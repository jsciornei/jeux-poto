'use client';

import { useEffect, useRef } from 'react';
import GlyphText from './GlyphText';
import type { LogEntry } from '@/game';

const TONE_CLASS: Record<LogEntry['tone'], string> = {
  system: 'log-system',
  damage: 'log-damage',
  defense: 'log-defense',
  magic: 'log-magic',
  neutral: '',
};

export default function CombatLog({ log }: { log: LogEntry[] }) {
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'nearest' });
  }, [log.length]);

  return (
    <div className="frame flex flex-col gap-2 p-3">
      <h3 className="panel-title">Journal de combat</h3>
      <div className="log-scroll flex max-h-[11rem] min-h-[7rem] flex-1 flex-col gap-1 pr-1">
        {log.length === 0 ? (
          <p className="text-[0.7rem] text-[var(--muted)]">Le duel n’a pas encore commencé.</p>
        ) : (
          log.map((entry) => (
            <p key={entry.id} className={`log-line ${TONE_CLASS[entry.tone]}`}>
              <span className="mr-1.5 font-mono text-[0.6rem] text-[var(--muted)]">
                M{entry.round}
                {entry.player ? `·${entry.player}` : ''}
              </span>
              <GlyphText text={entry.text} />
            </p>
          ))
        )}
        <div ref={bottom} />
      </div>
    </div>
  );
}
