import { Elysia, t } from 'elysia';
import { createSession, endSession } from '../services/roleplay.service';

/**
 * Mendefinisikan rute HTTP untuk mengelola siklus hidup (lifecycle) session roleplay.
 * Rute ini dipanggil oleh frontend untuk membuka session baru di awal,
 * serta menutup session ketika roleplay selesai secara wajar maupun tidak terduga.
 *
 * Endpoint:
 * - POST `/roleplay/start` - Membuat row session baru dengan status 'started'.
 * - POST `/roleplay/end` - Mengakhiri session tertentu dengan status 'ended' (kembalikan 404 jika ID session tidak ditemukan).
 */
export const roleplayRoute = new Elysia({ prefix: '/roleplay' })
  .post(
    '/start',
    async ({ body, set }) => {
      try {
        const result = await createSession(body.userId, body.scenario, body.persona);
        return result;
      } catch (error: unknown) {
        set.status = 500;
        return {
          error: 'Failed to start session',
          details: error instanceof Error ? error.message : String(error),
        };
      }
    },
    {
      detail: { tags: ['Roleplay'] },
      body: t.Object({
        userId: t.String({ description: 'Unique identifier for the user' }),
        scenario: t.String({ description: 'Roleplay scenario description' }),
        persona: t.String({ description: 'AI persona instructions' }),
      }),
    },
  )
  .post(
    '/end',
    async ({ body, set }) => {
      try {
        const result = await endSession(body.sessionId);
        if (!result) {
          set.status = 404;
          return { error: 'Session not found' };
        }
        return result;
      } catch (error: unknown) {
        set.status = 500;
        return {
          error: 'Failed to end session',
          details: error instanceof Error ? error.message : String(error),
        };
      }
    },
    {
      detail: { tags: ['Roleplay'] },
      body: t.Object({
        sessionId: t.String({ description: 'Session ID to end' }),
      }),
    },
  );
