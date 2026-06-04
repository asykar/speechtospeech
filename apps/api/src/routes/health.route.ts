import { Elysia } from 'elysia';

/**
 * Mendefinisikan rute health check untuk memverifikasi kesiapan dan ketersediaan layanan backend API.
 * Dipanggil secara otomatis oleh checker internal atau developer untuk memantau status server.
 *
 * Endpoint:
 * - GET `/health` - Mengembalikan data ketersediaan server dengan status 200.
 */
export const healthRoute = new Elysia().get(
  '/health',
  () => ({ status: 'ok', service: 'ai-roleplay-api' }),
  { detail: { tags: ['Health'] } },
);
