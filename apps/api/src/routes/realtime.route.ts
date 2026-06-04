import { Elysia, t } from 'elysia';
import { createRealtimeEphemeralToken } from '../services/openai.service';
import { getSession } from '../services/roleplay.service';

/**
 * Mendefinisikan rute HTTP untuk integrasi OpenAI Realtime WebRTC.
 * Rute ini dipanggil oleh frontend untuk memperoleh ephemeral client secret key.
 *
 * Endpoint:
 * - POST `/realtime/session` - Memvalidasi kepemilikan session dari database,
 *   kemudian melempar permintaan token ke OpenAI Realtime.
 *   Mengembalikan status 404 jika session/user tidak valid, atau 409 jika session telah ditutup.
 */
export const realtimeRoute = new Elysia({ prefix: '/realtime' }).post(
  '/session',
  async ({ body, set }) => {
    try {
      const session = await getSession(body.sessionId);
      if (!session || session.userId !== body.userId) {
        set.status = 404;
        return { error: 'Session not found' };
      }

      if (session.status !== 'started') {
        set.status = 409;
        return { error: 'Session already ended' };
      }

      const data = await createRealtimeEphemeralToken(
        session.userId,
        session.scenario,
        session.persona,
      );

      return data;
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
