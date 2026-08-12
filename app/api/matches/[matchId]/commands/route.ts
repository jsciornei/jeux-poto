import { applyOnlineCommand, OnlineMatchError, parseOnlineCommand } from '@/game/online';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ matchId: string }> },
) {
  try {
    const { matchId } = await params;
    const body = (await request.json()) as {
      command?: unknown;
      expectedVersion?: unknown;
      commandId?: unknown;
    };
    if (
      typeof body.expectedVersion !== 'number' ||
      !Number.isInteger(body.expectedVersion) ||
      typeof body.commandId !== 'string' ||
      body.commandId.length === 0
    ) {
      throw new OnlineMatchError('Version ou identifiant de commande invalide.', 400);
    }
    return Response.json(
      applyOnlineCommand(
        matchId,
        tokenFrom(request),
        parseOnlineCommand(body.command),
        body.expectedVersion,
        body.commandId,
      ),
      { headers: { 'Cache-Control': 'no-store' } },
    );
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
  return Response.json({ message: 'Impossible de jouer cette action.' }, { status: 500 });
}
