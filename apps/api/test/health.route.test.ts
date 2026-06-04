import { describe, expect, it } from 'bun:test';
import { Elysia } from 'elysia';
import { healthRoute } from '../src/routes/health.route';

/**
 * Uji coba unit untuk rute pemeriksaan kesehatan (/health).
 * Memverifikasi respon server berupa status HTTP 200 dan format JSON yang benar.
 */
describe('Health Route', () => {
  it('should return 200 OK and correct JSON response', async () => {
    const app = new Elysia().use(healthRoute);

    const response = await app.handle(new Request('http://localhost/health'));

    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json).toEqual({
      status: 'ok',
      service: 'ai-roleplay-api',
    });
  });
});
