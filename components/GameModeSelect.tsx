'use client';

export type GameMode = 'LOCAL' | 'ONLINE';

export default function GameModeSelect({ onChoose }: { onChoose: (mode: GameMode) => void }) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center gap-5 px-4 py-6">
      <header className="text-center">
        <p className="text-[0.62rem] uppercase tracking-[0.26em] text-[var(--gold)]">Duel fantasy</p>
        <h1 className="title-serif mt-2 text-4xl tracking-wide text-[var(--gold-light)]">Duel de Dés</h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[var(--muted)]">
          Choisissez comment vous voulez vous affronter.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <button
          type="button"
          className="frame p-6 text-left transition hover:border-[var(--self-light)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--self-light)]"
          onClick={() => onChoose('LOCAL')}
        >
          <span className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-[var(--self-light)]">
            Hors ligne
          </span>
          <h2 className="title-serif mt-2 text-2xl text-[var(--gold-light)]">Même écran</h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
            Deux joueurs sur cet ordinateur. Le camp actif passe en bas du plateau.
          </p>
          <span className="mt-5 inline-block text-sm font-semibold text-[var(--self-light)]">Choisir les classes →</span>
        </button>

        <button
          type="button"
          className="frame p-6 text-left transition hover:border-[var(--enemy-light)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--enemy-light)]"
          onClick={() => onChoose('ONLINE')}
        >
          <span className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-[var(--enemy-light)]">
            En ligne · 1v1
          </span>
          <h2 className="title-serif mt-2 text-2xl text-[var(--gold-light)]">Un lien, deux joueurs</h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
            Créez un salon privé ou rejoignez-en un. Votre camp reste toujours affiché en bas.
          </p>
          <span className="mt-5 inline-block text-sm font-semibold text-[var(--enemy-light)]">Créer ou rejoindre →</span>
        </button>
      </div>
    </main>
  );
}
