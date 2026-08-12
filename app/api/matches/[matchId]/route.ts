import { getOnlineSnapshot, OnlineMatchError } from '@/game/online';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ matchId: string }> },
) {
  try {
    const { matchId } = await params;
    return Response.json(getOnlineSnapshot(matchId, tokenFrom(request)), {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

function tokenFrom(request: Request): string {
  const token = request.headers.get('x-dice-duel-token');
  if (!token) throw new OnlineMatchError('Jeton de joueur manquant.', 401);
  return token;
}

function errorResponse(error: unknown) {
  if (error instanceof OnlineMatchError) {
    return Response.json({ message: error.message }, { status: error.status });
  }
  return Response.json({ message: 'Impossible de lire le salon.' }, { status: 500 });
}
