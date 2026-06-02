import { db } from '../db';
import { roleplaySessions } from '../db/schema';
import { eq } from 'drizzle-orm';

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
  await db
    .update(roleplaySessions)
    .set({ status: 'ended', endedAt: new Date() })
    .where(eq(roleplaySessions.id, sessionId));
  return { sessionId, status: 'ended' };
}
