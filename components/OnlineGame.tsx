'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Board from './Board';
import FaceGlyph from './FaceGlyph';
import GameOverOverlay from './GameOverOverlay';
import Portrait from './Portrait';
import ResolutionOverlay from './ResolutionOverlay';
import TurnAnnouncement from './TurnAnnouncement';
import { CLASS_ORDER, CLASSES, firstPlayerForRound, GAME_CONFIG } from '@/game';
import type { ClassId, Command, GameState } from '@/game';
import type { OnlineSnapshot } from '@/game/online';

const SESSION_PREFIX = 'dice-duel:online:';

interface Session {
  matchId: string;
  token: string;
}

interface JoinResponse {
  matchId: string;
  token: string;
}

export default function OnlineGame({
  onBack,
  inviteMatchId,
}: {
  onBack: () => void;
  inviteMatchId?: string;
}) {
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    const matchId = inviteMatchId ?? new URLSearchParams(window.location.search).get('match')?.toUpperCase();
    if (!matchId) return;
    const token = window.localStorage.getItem(`${SESSION_PREFIX}${matchId}`);
    if (token) setSession({ matchId, token });
  }, []);

  const connect = (next: Session) => {
    window.localStorage.setItem(`${SESSION_PREFIX}${next.matchId}`, next.token);
    const url = new URL(window.location.href);
    url.searchParams.set('match', next.matchId);
    window.history.replaceState(null, '', `${url.pathname}${url.search}`);
    setSession(next);
  };

  const leave = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('match');
    window.history.replaceState(null, '', `${url.pathname}${url.search}`);
    setSession(null);
    onBack();
  };

  if (!session) {
    return <OnlineLobby initialInviteId={inviteMatchId} onConnected={connect} onBack={onBack} />;
  }
  return <OnlineMatch session={session} onQuit={leave} />;
}

function OnlineLobby({
  onConnected,
  onBack,
  initialInviteId,
}: {
  onConnected: (session: Session) => void;
  onBack: () => void;
  initialInviteId?: string;
}) {
  const [classId, setClassId] = useState<ClassId>('PYROMANCER');
  const [joinId, setJoinId] = useState(initialInviteId ?? '');
  const [inviteId, setInviteId] = useState<string | null>(initialInviteId ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialInviteId) return;
    const matchId = new URLSearchParams(window.location.search).get('match');
    if (matchId) {
      const normalized = matchId.toUpperCase();
      setJoinId(normalized);
      setInviteId(normalized);
    }
  }, [initialInviteId]);

  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch('/api/matches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ classId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? 'Impossible de créer le salon.');
      onConnected(data as JoinResponse);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Impossible de créer le salon.');
    } finally {
      setBusy(false);
    }
  };

  const join = async () => {
    const matchId = inviteId ?? joinId.trim().toUpperCase();
    if (!matchId) {
      setError('Indiquez le code du salon à rejoindre.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/matches/${encodeURIComponent(matchId)}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ classId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? 'Impossible de rejoindre le salon.');
      onConnected(data as JoinResponse);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Impossible de rejoindre le salon.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="online-class-select">
      <header className="online-class-header text-center">
        <button type="button" className="btn btn-ghost mb-3" onClick={onBack}>
          ← {inviteId ? 'Accueil' : 'Mode de jeu'}
        </button>
        <h1 className="title-serif text-2xl tracking-wide text-[var(--gold-light)]">
          Duel de Dés
        </h1>
        <p className="mt-1 text-[0.62rem] uppercase tracking-[0.2em] text-[var(--self-light)]">
          {inviteId ? 'Invitation · salon privé' : 'En ligne · salon privé'}
        </p>
        <p className="mt-1 text-[0.58rem] uppercase tracking-[0.16em] text-[var(--muted)]">
          {inviteId
            ? 'Choisissez votre classe, puis rejoignez directement cette partie.'
            : 'Votre adversaire choisira la sienne depuis son navigateur.'}
        </p>
      </header>

      <div className="online-class-grid">
        {CLASS_ORDER.map((id) => {
          const profile = CLASSES[id];
          return (
            <article
              key={id}
              className={`class-card ${classId === id ? 'class-card-p1' : ''}`}
            >
              <button
                type="button"
                className="class-card-art block text-left"
                onClick={() => setClassId(id)}
                aria-pressed={classId === id}
                aria-label={`Choisir ${profile.name}`}
              >
                <Portrait profile={profile} />
                {classId === id ? (
                  <span className="absolute right-1.5 top-1.5 rounded border border-[var(--gold-dim)] bg-black/75 px-1.5 py-0.5 text-[0.55rem] font-bold tracking-[0.12em] text-[var(--gold-light)]">
                    VOUS
                  </span>
                ) : null}
                <div className="class-card-banner">
                  <h2 className="title-serif text-base leading-tight tracking-[0.1em] text-[var(--gold-light)]">
                    {profile.name.toUpperCase()}
                  </h2>
                  <p className="mt-0.5 flex items-center justify-center gap-1 text-[0.52rem] uppercase tracking-[0.14em] text-[var(--muted)]">
                    <FaceGlyph face={profile.affinity} className="h-2.5 w-2.5" />
                    {profile.tagline}
                  </p>
                </div>
              </button>
              <div className="p-1.5">
                <button
                  type="button"
                  className={`btn w-full px-1 py-1 text-[0.6rem] ${classId === id ? 'btn-primary' : ''}`}
                  onClick={() => setClassId(id)}
                  aria-pressed={classId === id}
                >
                  Votre classe
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <div className="online-class-actions">
        {inviteId ? (
          <section className="frame online-class-action-single">
            <p className="text-[0.64rem] font-bold uppercase tracking-[0.16em] text-[var(--enemy-light)]">Partie invitée</p>
            <h2 className="title-serif mt-1 text-xl text-[var(--gold-light)]">Salon {inviteId}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">Votre classe est prête. L’entrée dans le duel se fait ici.</p>
            <button type="button" className="btn btn-primary mt-4 w-full" disabled={busy} onClick={join}>
              Rejoindre le duel
            </button>
          </section>
        ) : (
          <>
            <section className="frame p-4">
              <p className="text-[0.64rem] font-bold uppercase tracking-[0.16em] text-[var(--self-light)]">Nouveau duel</p>
              <h2 className="title-serif mt-1 text-xl text-[var(--gold-light)]">Créer un salon privé</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">Partagez ensuite le lien avec votre adversaire.</p>
              <button type="button" className="btn btn-primary mt-4 w-full" disabled={busy} onClick={create}>
                Créer le salon
              </button>
            </section>

            <section className="frame p-4">
              <p className="text-[0.64rem] font-bold uppercase tracking-[0.16em] text-[var(--enemy-light)]">Invitation reçue</p>
              <h2 className="title-serif mt-1 text-xl text-[var(--gold-light)]">Rejoindre un salon</h2>
              <label className="mt-3 block text-[0.7rem] text-[var(--muted)]" htmlFor="match-code">Code du salon</label>
              <input
                id="match-code"
                value={joinId}
                onChange={(event) => setJoinId(event.target.value.toUpperCase())}
                className="mt-1 w-full rounded border border-[var(--gold-dim)] bg-black/30 px-3 py-2 font-mono uppercase tracking-[0.14em] text-[var(--gold-light)] outline-none focus:border-[var(--enemy-light)]"
                placeholder="EX. A1B2C3D4E5"
                autoComplete="off"
              />
              <button type="button" className="btn mt-3 w-full" disabled={busy} onClick={join}>
                Rejoindre le salon
              </button>
            </section>
          </>
        )}
        {error ? <p className="online-class-error">{error}</p> : null}
      </div>
    </main>
  );
}

function OnlineMatch({ session, onQuit }: { session: Session; onQuit: () => void }) {
  const [snapshot, setSnapshot] = useState<OnlineSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [announcementKey, setAnnouncementKey] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const headers = useMemo(() => ({ 'x-dice-duel-token': session.token }), [session.token]);
  const applySnapshot = useCallback((next: OnlineSnapshot) => {
    setSnapshot((current) => (!current || next.version >= current.version ? next : current));
  }, []);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`/api/matches/${encodeURIComponent(session.matchId)}`, {
        headers,
        cache: 'no-store',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? 'Connexion au salon impossible.');
      applySnapshot(data as OnlineSnapshot);
      setError(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Connexion au salon impossible.');
    }
  }, [applySnapshot, headers, session.matchId]);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 500);
    return () => window.clearInterval(timer);
  }, [refresh]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(timer);
  }, []);

  const dispatch = useCallback(
    (command: Command): void => {
      if (!snapshot || sending) return;
      setSending(true);
      void (async () => {
        try {
          const response = await fetch(`/api/matches/${encodeURIComponent(session.matchId)}/commands`, {
            method: 'POST',
            headers: { ...headers, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              command,
              expectedVersion: snapshot.version,
              commandId: crypto.randomUUID(),
            }),
          });
          const data = await response.json();
          if (!response.ok) throw new Error(data.message ?? 'Action refusée.');
          applySnapshot(data as OnlineSnapshot);
          setError(null);
        } catch (reason) {
          setError(reason instanceof Error ? reason.message : 'Action refusée.');
          void refresh();
        } finally {
          setSending(false);
        }
      })();
    },
    [applySnapshot, headers, refresh, sending, session.matchId, snapshot],
  );

  const state = snapshot?.state ?? null;
  const transitionKey = state ? `${state.turn.round}:${state.turn.phase}:${state.turn.activePlayer}` : null;
  const shouldAnnounce = Boolean(
    state && (state.turn.phase === 'ROLL' || state.turn.phase === 'REROLL' || state.turn.phase === 'ACTION'),
  );
  useEffect(() => {
    if (!transitionKey || !shouldAnnounce) {
      setAnnouncementKey(null);
      return;
    }
    setAnnouncementKey(transitionKey);
    const timer = window.setTimeout(() => {
      setAnnouncementKey((current) => (current === transitionKey ? null : current));
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [shouldAnnounce, transitionKey]);

  if (!snapshot) {
    return <LoadingScreen message={error ?? 'Connexion au salon…'} onQuit={onQuit} />;
  }

  if (snapshot.status === 'WAITING' || !state) {
    const link = typeof window === 'undefined'
      ? ''
      : `${window.location.origin}${window.location.pathname}?match=${snapshot.id}`;
    const ownClass = snapshot.players[snapshot.you].classId;
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center gap-4 px-4 py-6 text-center">
        <p className="text-[0.64rem] uppercase tracking-[0.22em] text-[var(--enemy-light)]">Salon privé · en ligne</p>
        <h1 className="title-serif text-3xl text-[var(--gold-light)]">En attente de l’adversaire</h1>
        <p className="text-sm leading-relaxed text-[var(--muted)]">
          Vous jouez {ownClass ? CLASSES[ownClass].name : 'votre classe'}. Partagez ce lien : le duel commencera dès que l’autre joueur aura choisi sa classe.
        </p>
        <input
          readOnly
          value={link}
          className="w-full rounded border border-[var(--gold-dim)] bg-black/30 px-3 py-2 text-center text-xs text-[var(--gold-light)] outline-none"
          aria-label="Lien d’invitation"
          onFocus={(event) => event.currentTarget.select()}
        />
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => void navigator.clipboard?.writeText(link)}
        >
          Copier le lien
        </button>
        <button type="button" className="btn btn-ghost" onClick={onQuit}>Quitter</button>
        {error ? <p className="text-sm text-[var(--enemy-light)]">{error}</p> : null}
      </main>
    );
  }

  const timed =
    (state.turn.phase === 'ROLL' || state.turn.phase === 'REROLL' || state.turn.phase === 'ACTION') &&
    !state.turn.rerollAnimating &&
    snapshot.deadlineAt !== null;
  const timeRemainingSeconds = timed
    ? Math.max(0, Math.ceil((snapshot.deadlineAt! - now) / GAME_CONFIG.MILLISECONDS_PER_SECOND))
    : null;

  return (
    <>
      <Board
        state={state}
        dispatch={dispatch}
        onQuit={onQuit}
        timeRemainingSeconds={timeRemainingSeconds}
        showAnnouncement={announcementKey === transitionKey}
        localPlayerId={snapshot.you}
        mode="ONLINE"
      />

      {state.turn.phase === 'RESOLUTION' ? (
        <ResolutionOverlay
          state={state}
          dispatch={dispatch}
          canAdvance={snapshot.you === firstPlayerForRound(state.turn.round + 1)}
        />
      ) : null}

      {state.turn.phase === 'GAME_OVER' ? (
        <GameOverOverlay
          state={state}
          onRematch={onQuit}
          onChangeClasses={onQuit}
          showRematch={false}
          changeClassesLabel="Retour à l’accueil"
        />
      ) : null}

      {sending ? <p className="online-sync" role="status">Synchronisation…</p> : null}
      {error ? <p className="online-error" role="status">{error}</p> : null}
    </>
  );
}

function LoadingScreen({ message, onQuit }: { message: string; onQuit: () => void }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="text-sm text-[var(--muted)]">{message}</p>
      <button type="button" className="btn btn-ghost" onClick={onQuit}>Retour</button>
    </main>
  );
}
