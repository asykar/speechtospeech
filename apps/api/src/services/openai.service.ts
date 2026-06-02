import { env } from '../env';
import { buildRoleplayInstructions } from './prompt.service';

export async function createRealtimeEphemeralToken(
  userId: string,
  scenario: string,
  persona: string,
) {
  const instructions = buildRoleplayInstructions(scenario, persona);

  const response = await fetch('https://api.openai.com/v1/realtime/client_secrets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
      'OpenAI-Safety-Identifier': userId,
    },
    body: JSON.stringify({
      session: {
        type: 'realtime',
        model: env.OPENAI_REALTIME_MODEL,
        instructions: instructions,
        audio: {
          output: {
            voice: env.OPENAI_REALTIME_VOICE,
          },
        },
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
