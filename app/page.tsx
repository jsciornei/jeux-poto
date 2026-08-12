import Game from '@/components/Game';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ match?: string | string[] }>;
}) {
  const { match } = await searchParams;
  const inviteMatchId = typeof match === 'string' ? match.toUpperCase() : undefined;
  return <Game initialMode={inviteMatchId ? 'ONLINE' : null} inviteMatchId={inviteMatchId} />;
}
