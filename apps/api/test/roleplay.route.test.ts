import { describe, expect, it, mock } from 'bun:test';
import { Elysia } from 'elysia';

/**
 * Uji coba integrasi (integration testing) untuk route roleplay dan realtime.
 * Menggunakan mock module Bun untuk mengisolasi fungsionalitas database (Drizzle)
 * dan layanan API eksternal (OpenAI Realtime API).
 */
// Define mock data and mock implementation
const mockSessions: Record<
  string,
  { id: string; userId: string; scenario: string; persona: string; status: 'started' | 'ended' }
> = {
  'session-active-123': {
    id: 'session-active-123',
    userId: 'user-valid',
    scenario: 'Test Scenario',
    persona: 'Test Persona',
    status: 'started',
  },
  'session-ended-456': {
    id: 'session-ended-456',
    userId: 'user-valid',
    scenario: 'Test Scenario',
    persona: 'Test Persona',
    status: 'ended',
  },
};

mock.module('../src/services/roleplay.service', () => ({
  createSession: async (userId: string, scenario: string, persona: string) => {
    return { sessionId: 'new-session-id', status: 'started' };
  },
  getSession: async (sessionId: string) => {
    return mockSessions[sessionId] || null;
  },
  endSession: async (sessionId: string) => {
    const session = mockSessions[sessionId];
    if (!session) return null;
    return { sessionId, status: 'ended' };
  },
}));

mock.module('../src/services/openai.service', () => ({
  createRealtimeEphemeralToken: async (userId: string, scenario: string, persona: string) => {
    return {
      client_secret: {
        value: 'mock-openai-client-secret-value',
      },
    };
  },
}));

// Set dummy env variables for parsing
process.env.DATABASE_URL = 'mysql://root:password@localhost:3306/db';
process.env.OPENAI_API_KEY = 'sk-mock-key';

// Import routes after setting up mocks and environment variables
const { roleplayRoute } = await import('../src/routes/roleplay.route');
const { realtimeRoute } = await import('../src/routes/realtime.route');

describe('Roleplay Route', () => {
  it('should end a valid session', async () => {
    const app = new Elysia().use(roleplayRoute);
    const response = await app.handle(
      new Request('http://localhost/roleplay/end', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: 'session-active-123' }),
      }),
    );

    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json).toEqual({ sessionId: 'session-active-123', status: 'ended' });
  });

  it('should return 404 for an invalid session ID when ending', async () => {
    const app = new Elysia().use(roleplayRoute);
    const response = await app.handle(
      new Request('http://localhost/roleplay/end', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: 'session-invalid-xyz' }),
      }),
    );

    expect(response.status).toBe(404);
    const json = await response.json();
    expect(json).toEqual({ error: 'Session not found' });
  });
});

describe('Realtime Route', () => {
  it('should generate an ephemeral token for a valid active session', async () => {
    const app = new Elysia().use(realtimeRoute);
    const response = await app.handle(
      new Request('http://localhost/realtime/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'user-valid',
          sessionId: 'session-active-123',
          scenario: 'unused',
          persona: 'unused',
        }),
      }),
    );

    expect(response.status).toBe(200);
    const json = (await response.json()) as any;
    expect(json.client_secret.value).toBe('mock-openai-client-secret-value');
  });

  it('should return 404 if the session does not exist or user mismatch', async () => {
    const app = new Elysia().use(realtimeRoute);
    const response = await app.handle(
      new Request('http://localhost/realtime/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'user-mismatch',
          sessionId: 'session-active-123',
          scenario: 'unused',
          persona: 'unused',
        }),
      }),
    );

    expect(response.status).toBe(404);
    const json = await response.json();
    expect(json).toEqual({ error: 'Session not found' });
  });

  it('should return 409 if the session is already ended', async () => {
    const app = new Elysia().use(realtimeRoute);
    const response = await app.handle(
      new Request('http://localhost/realtime/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'user-valid',
          sessionId: 'session-ended-456',
          scenario: 'unused',
          persona: 'unused',
        }),
      }),
    );

    expect(response.status).toBe(409);
    const json = await response.json();
    expect(json).toEqual({ error: 'Session already ended' });
  });
});
