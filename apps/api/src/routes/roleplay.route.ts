import { Elysia, t } from 'elysia';
import { createSession, endSession } from '../services/roleplay.service';

export const roleplayRoute = new Elysia({ prefix: '/roleplay' })
  .post(
    '/start',
    async ({ body, set }) => {
      try {
        const result = await createSession(body.userId, body.scenario, body.persona);
        return result;
      } catch (error: any) {
        set.status = 500;
        return { error: 'Failed to start session', details: error.message };
      }
    },
    {
      body: t.Object({
        userId: t.String(),
        scenario: t.String(),
        persona: t.String(),
      }),
    },
  )
  .post(
    '/end',
    async ({ body, set }) => {
      try {
        const result = await endSession(body.sessionId);
        return result;
      } catch (error: any) {
        set.status = 500;
        return { error: 'Failed to end session', details: error.message };
      }
    },
    {
      body: t.Object({
        sessionId: t.String(),
      }),
    },
  );
