'use client';

import { useEffect, useRef, useState } from 'react';
import FaceGlyph from './FaceGlyph';
import type { CharacterClass, ClassId } from '@/game';

const PORTRAIT_PATHS: Record<ClassId, string> = {
  BERSERKER: '/portraits/berserker.webp',
  GUARDIAN: '/portraits/gardien.webp',
  PYROMANCER: '/portraits/Pyromancien.webp',
  ARCANIST: '/portraits/arcanist.webp',
  NECROMANCER: '/portraits/necromancien.webp',
  THIEF: '/portraits/voleur.webp',
};

/**
 * Portrait de classe. Les fichiers de `public/portraits` portent des noms
 * historiques ; le mapping ci-dessus les rend indépendants du slug métier.
 * Tant que le fichier n'existe pas, retombe sur un cartouche avec le sigle d'affinité.
 * Le conteneur impose la taille et le ratio, l'image se recadre dedans.
 */
export default function Portrait({
  profile,
  className = '',
}: {
  profile: CharacterClass;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = ref.current;
    // Le chargement échoue souvent AVANT l'hydratation React : dans ce cas
    // `onError` ne se déclenche jamais. On inspecte donc l'image au montage.
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, []);

  if (failed) {
    return (
      <div className={`portrait portrait-fallback ${className}`}>
        <FaceGlyph face={profile.affinity} className="portrait-sigil" />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={PORTRAIT_PATHS[profile.id]}
      alt={profile.name}
      className={`portrait ${className}`}
      onError={() => setFailed(true)}
    />
  );
}
