import { db } from '../db';
import { roleplaySessions } from '../db/schema';
import { eq } from 'drizzle-orm';

export async function getSession(sessionId: string) {
  const [session] = await db
    .select()
    .from(roleplaySessions)
    .where(eq(roleplaySessions.id, sessionId));
  return session || null;
}

export async function createSession(userId: string, scenario: string, persona: string) {
  const sessionId = crypto.randomUUID();
  await db.insert(roleplaySessions).values({
    id: sessionId,
    userId,
    scenario,
    persona,
    status: 'started',
  });
  return { sessionId, status: 'started' };
}

export async function endSession(sessionId: string) {
  const session = await getSession(sessionId);
  if (!session) {
    return null;
  }

  if (session.status === 'ended') {
    return { sessionId, status: 'ended' };
  }

  await db
    .update(roleplaySessions)
    .set({ status: 'ended', endedAt: new Date() })
    .where(eq(roleplaySessions.id, sessionId));
  return { sessionId, status: 'ended' };
}
