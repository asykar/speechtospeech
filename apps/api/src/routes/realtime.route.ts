import { Elysia, t } from 'elysia';
import { createRealtimeEphemeralToken } from '../services/openai.service';

export const realtimeRoute = new Elysia({ prefix: '/realtime' }).post(
  '/session',
  async ({ body, set }) => {
    try {
      const data = await createRealtimeEphemeralToken(body.scenario, body.persona);

      return {
        status: 'success',
        data: data,
      };
    } catch (error: any) {
      console.error('Internal Server Error:', error);
      set.status = 500;
      return { error: 'Internal Server Error', details: error.message };
    }
  },
  {
    body: t.Object({
      userId: t.String(),
      sessionId: t.String(),
      scenario: t.String(),
      persona: t.String(),
    }),
  },
);
