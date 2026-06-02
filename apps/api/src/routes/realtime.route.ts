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
    } catch (error: unknown) {
      console.error('Internal Server Error:', error);
      set.status = 500;
      return {
        error: 'Internal Server Error',
        details: error instanceof Error ? error.message : String(error),
      };
    }
  },
  {
    detail: { tags: ['Realtime'] },
    body: t.Object({
      userId: t.String({ description: 'Unique identifier for the user' }),
      sessionId: t.String({ description: 'Session ID returned from /roleplay/start' }),
      scenario: t.String({ description: 'Roleplay scenario description' }),
      persona: t.String({ description: 'AI persona instructions' }),
    }),
  },
);
