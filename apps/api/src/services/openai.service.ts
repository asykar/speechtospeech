import { env } from '../env';

export function buildRoleplayInstructions(scenario: string, persona: string): string {
  return `You are participating in a roleplay session.
Scenario: ${scenario}
Persona: ${persona}

Please act out your persona strictly based on the scenario. Be natural and conversational.`;
}

export async function createRealtimeEphemeralToken(scenario: string, persona: string) {
  const instructions = buildRoleplayInstructions(scenario, persona);

  const response = await fetch('https://api.openai.com/v1/realtime/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: env.OPENAI_REALTIME_MODEL,
      voice: env.OPENAI_REALTIME_VOICE,
      instructions: instructions,
      turn_detection: {
        type: 'server_vad',
      },
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(
      JSON.stringify({
        message: 'Failed to fetch realtime session from OpenAI',
        details: errorData,
      }),
    );
  }

  const data = await response.json();
  return data;
}
