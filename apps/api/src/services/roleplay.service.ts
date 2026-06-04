import { db } from '../db';
import { roleplaySessions } from '../db/schema';
import { eq } from 'drizzle-orm';

/**
 * Mengambil session roleplay berdasarkan ID session.
 * Dipanggil oleh route realtime/session untuk memvalidasi kepemilikan dan status session sebelum membuat token.
 *
 * @param sessionId - UUID session yang dicari.
 * @returns Object row session dari database jika ditemukan, atau null jika tidak ditemukan.
 */
export async function getSession(sessionId: string) {
  const [session] = await db
    .select()
    .from(roleplaySessions)
    .where(eq(roleplaySessions.id, sessionId));
  return session || null;
}

/**
 * Membuat session roleplay baru di database.
 * Dipanggil saat user mengklik "Start Roleplay" dari halaman frontend.
 *
 * @param userId - ID user yang memulai roleplay.
 * @param scenario - Detail deskripsi skenario percakapan.
 * @param persona - Karakter dan kepribadian yang akan dimainkan AI.
 * @returns Object berisi sessionId baru yang di-generate dan status awal 'started'.
 * @sideeffect Menyimpan data session baru ke database MySQL.
 */
export async function createSession(userId: string, scenario: string, persona: string) {
  const sessionId = crypto.randomUUID();
  await db.insert(roleplaySessions).values({
    id: sessionId,
    userId,
    scenario,
    persona,
    status: 'started',
  });
  return { sessionId, status: 'started' };
}

/**
 * Mengakhiri session roleplay secara idempotent di database.
 * Dipanggil ketika tombol "Stop" ditekan di frontend atau terjadi error koneksi.
 *
 * @param sessionId - UUID session yang ingin diselesaikan.
 * @returns Object status baru session jika berhasil, atau null jika session tidak ada di database.
 * @sideeffect Memperbarui kolom status menjadi 'ended' dan mengisi endedAt dengan waktu sekarang.
 */
export async function endSession(sessionId: string) {
  const session = await getSession(sessionId);
  if (!session) {
    return null;
  }

  if (session.status === 'ended') {
    return { sessionId, status: 'ended' };
  }

  await db
    .update(roleplaySessions)
    .set({ status: 'ended', endedAt: new Date() })
    .where(eq(roleplaySessions.id, sessionId));
  return { sessionId, status: 'ended' };
}
