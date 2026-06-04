import { createHash } from 'crypto';
import { env } from '../env';
import { buildRoleplayInstructions } from './prompt.service';

/**
 * Membuat identifier keamanan yang stabil dan privacy-preserving dari userId.
 * Menggunakan algoritma SHA-256 secara deterministik agar tidak mengirimkan
 * data user ID sensitif secara mentah ke OpenAI.
 *
 * @param userId - ID user asli yang sensitif.
 * @returns Hash SHA-256 dalam format heksadesimal yang aman digunakan sebagai safety identifier.
 */
export function buildSafetyIdentifier(userId: string): string {
  return createHash('sha256').update(userId).digest('hex');
}

/**
 * Membuat ephemeral session token untuk OpenAI Realtime API.
 * Fungsi ini dipanggil dari route `/realtime/session` setelah backend berhasil
 * memvalidasi session ID dan kepemilikan user terhadap session tersebut di database.
 *
 * @param userId - ID user asli yang melakukan roleplay (akan di-hash sebelum dikirim).
 * @param scenario - Skenario roleplay yang tersimpan di database.
 * @param persona - Persona AI yang tersimpan di database.
 * @returns Object response mentah dari OpenAI yang berisi ephemeral client_secret.
 * @throws Error jika pemanggilan API OpenAI gagal atau mengembalikan respon tidak sukses.
 */
export async function createRealtimeEphemeralToken(
  userId: string,
  scenario: string,
  persona: string,
) {
  const instructions = buildRoleplayInstructions(scenario, persona);
  const safetyId = buildSafetyIdentifier(userId);

  const response = await fetch('https://api.openai.com/v1/realtime/client_secrets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
      'OpenAI-Safety-Identifier': safetyId,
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
