import { createOnlineMatch, OnlineMatchError } from '@/game/online';
import type { ClassId } from '@/game';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { classId?: ClassId };
    return Response.json(createOnlineMatch(body.classId as ClassId), { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

function errorResponse(error: unknown) {
  if (error instanceof OnlineMatchError) {
    return Response.json({ message: error.message }, { status: error.status });
  }
  return Response.json({ message: 'Impossible de créer le salon.' }, { status: 500 });
}
