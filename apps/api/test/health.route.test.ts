import { describe, expect, it } from 'bun:test';
import { Elysia } from 'elysia';
import { healthRoute } from '../src/routes/health.route';

describe('Health Route', () => {
  it('should return 200 OK and correct JSON response', async () => {
    const app = new Elysia().use(healthRoute);
    
    const response = await app.handle(
      new Request('http://localhost/health')
    );

    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json).toEqual({
      status: 'ok',
      service: 'ai-roleplay-api',
    });
  });
});
