# Issue: Finalisasi Stabilitas MVP dan Dokumentasi Developer

## Ringkasan

Perbaikan utama dari issue sebelumnya sudah berhasil dikerjakan:

- `/roleplay/end` sudah return 404 untuk session yang tidak ditemukan.
- `/realtime/session` sudah memvalidasi `sessionId`, `userId`, dan status session.
- Backend sudah memakai response token OpenAI secara langsung.
- `OpenAI-Safety-Identifier` sudah dikirim.
- `OPENAI_REALTIME_VOICE` sudah dipakai.
- Test `bun test` sudah lulus.
- Prettier, lint, typecheck, build, dan Drizzle check lulus jika dijalankan melalui direct CLI workaround.

Penghapusan `.github/`, `CONTRIBUTING.md`, dan issue lama memang disengaja agar repository lebih bersih. Karena itu, item tersebut bukan bug. Dokumentasi utama sekarang cukup dijaga di `README.md` dan `issue.md`.

Issue ini berfokus pada sisa pekerjaan agar MVP lebih stabil untuk developer lain:

- Memperbaiki workflow script Bun yang masih gagal karena wrapper `.bin`.
- Merapikan konfigurasi Drizzle agar tidak fallback ke database lama.
- Membuat safety identifier lebih privacy-preserving.
- Memperbaiki UX ketika status frontend `Error`.
- Membersihkan artefak root `drizzle/`.
- Melengkapi dokumentasi dan penjelasan setiap function dalam Bahasa Indonesia.

## Tujuan

Setelah issue ini selesai:

1. Programmer baru bisa menjalankan project hanya dengan mengikuti README.
2. Semua script utama berjalan lewat command normal, bukan workaround.
3. Semua fungsi penting punya dokumentasi Bahasa Indonesia yang jelas.
4. Alur backend dan frontend dapat dipahami tanpa harus membaca seluruh kode dari nol.
5. Tidak ada artefak lama yang membingungkan struktur project.

## Non-Goal

Jangan kerjakan dulu:

- Login user.
- Dashboard admin atau supervisor.
- Scoring otomatis.
- Transcript lengkap.
- Integrasi LMS.
- Deployment production.
- CI workflow baru.

CI sengaja tidak dipakai pada tahap ini. Quality gate tetap dijalankan secara lokal.

## Temuan yang Perlu Diperbaiki

### P1: Script normal Bun masih gagal karena wrapper `.bin`

**Masalah**

Command berikut masih gagal pada environment lokal:

```bash
bun run typecheck
bun run lint
bun run format:check
bun --filter @roleplayai/web build
bun --filter @roleplayai/api db:generate
```

Error yang muncul:

```txt
Bun failed to remap this bin to its proper location within node_modules
```

Direct CLI workaround berhasil, jadi masalahnya kemungkinan ada pada `node_modules/.bin` atau file lock di Windows, bukan pada source code.

**Expected behavior**

Command normal harus berjalan tanpa workaround:

```bash
bun run test
bun run typecheck
bun run lint
bun run format:check
bun --filter @roleplayai/web build
bun --filter @roleplayai/api db:push
```

**Instruksi implementasi**

1. Bersihkan dependency lokal dengan aman.
2. Install ulang dependency.
3. Pastikan tidak ada file lock dari terminal/editor.
4. Verifikasi semua script normal berjalan.
5. Dokumentasikan solusi troubleshooting di README.

---

### P1: Dokumentasi function belum lengkap

**Masalah**

Programmer baru masih perlu membaca banyak file untuk memahami fungsi utama. Dokumentasi harus dibuat dalam Bahasa Indonesia agar mudah dipahami oleh tim lokal.

**Expected behavior**

Setiap function, class method, route handler, hook, dan component utama memiliki dokumentasi singkat dalam Bahasa Indonesia.

**Standar dokumentasi**

Gunakan JSDoc atau komentar singkat di atas function. Dokumentasi harus menjelaskan:

- Tujuan function.
- Parameter yang diterima.
- Return value.
- Side effect, jika ada.
- Error atau kondisi gagal, jika relevan.

Contoh:

```ts
/**
 * Membuat session roleplay baru di database.
 *
 * @param userId - ID user yang memulai roleplay.
 * @param scenario - Skenario percakapan yang akan dipakai AI.
 * @param persona - Persona yang harus dimainkan AI.
 * @returns Object berisi sessionId dan status awal session.
 */
export async function createSession(userId: string, scenario: string, persona: string) {
  // ...
}
```

**File yang wajib didokumentasikan**

Backend:

- `apps/api/src/index.ts`
- `apps/api/src/env.ts`
- `apps/api/src/db/index.ts`
- `apps/api/src/db/schema.ts`
- `apps/api/src/routes/health.route.ts`
- `apps/api/src/routes/roleplay.route.ts`
- `apps/api/src/routes/realtime.route.ts`
- `apps/api/src/services/roleplay.service.ts`
- `apps/api/src/services/prompt.service.ts`
- `apps/api/src/services/openai.service.ts`

Frontend:

- `apps/web/src/App.tsx`
- `apps/web/src/main.tsx`
- `apps/web/src/pages/RoleplayPage.tsx`
- `apps/web/src/hooks/useRealtime.ts`
- `apps/web/src/lib/config.ts`
- `apps/web/src/lib/realtime.ts`
- `apps/web/src/components/StatusBadge.tsx`
- `apps/web/src/components/VoiceIndicator.tsx`
- `apps/web/src/components/LogViewer.tsx`

Test:

- `apps/api/test/health.route.test.ts`
- `apps/api/test/openai.service.test.ts`
- `apps/api/test/roleplay.route.test.ts`

**Catatan**

Komentar tidak perlu menjelaskan hal yang terlalu jelas. Fokus pada alur bisnis, side effect, kontrak API, dan alasan teknis yang penting.

---

### P2: Drizzle config masih fallback ke database lama

**Masalah**

`apps/api/drizzle.config.ts` masih memiliki fallback:

```ts
mysql://root:password@localhost:3306/roleplay_db
```

Padahal database lokal yang dipakai project adalah:

```txt
ai_roleplay
```

**Expected behavior**

Drizzle config harus konsisten dengan `.env.example` dan `docker-compose.yml`.

**Instruksi implementasi**

Pilih salah satu:

1. Hilangkan fallback dan wajibkan `DATABASE_URL`.
2. Atau ubah fallback menjadi:

```txt
mysql://root:password@localhost:3306/ai_roleplay
```

Rekomendasi senior:

- Hilangkan fallback untuk menghindari migration ke database yang salah.
- Jika env tidak ada, tampilkan error yang jelas.

---

### P2: `OpenAI-Safety-Identifier` masih memakai raw `userId`

**Masalah**

Header `OpenAI-Safety-Identifier` sudah dikirim, tetapi masih memakai `userId` apa adanya.

**Expected behavior**

Gunakan identifier yang stabil dan privacy-preserving, misalnya hash dari user ID internal.

**Instruksi implementasi**

1. Tambahkan helper kecil, misalnya `buildSafetyIdentifier(userId)`.
2. Gunakan hashing deterministik.
3. Jangan kirim email, nama, atau identifier sensitif mentah.
4. Tambahkan unit test untuk memastikan output stabil untuk input yang sama.

Contoh pendekatan:

```ts
const encoder = new TextEncoder();
const digest = await crypto.subtle.digest('SHA-256', encoder.encode(userId));
```

Jika memakai Bun/Node crypto, gunakan API yang paling cocok dengan runtime project.

---

### P2: Form frontend terkunci saat status `Error`

**Masalah**

Pada `RoleplayPage`, input disabled ketika status bukan `Idle` atau `Disconnected`. Jika koneksi gagal dan status menjadi `Error`, user tidak bisa memperbaiki input tanpa reload page.

**Expected behavior**

Saat status `Error`, user boleh mengedit input dan mencoba `Start Roleplay` lagi.

**Instruksi implementasi**

1. Buat helper status, misalnya:

```ts
const canEditForm = status === 'Idle' || status === 'Disconnected' || status === 'Error';
const canStart = status === 'Idle' || status === 'Disconnected' || status === 'Error';
```

2. Gunakan helper tersebut untuk disabled state form dan tombol.
3. Pastikan event log error tetap terlihat sampai user start ulang.

---

### P3: Root `drizzle/` untracked adalah artefak lama

**Masalah**

Ada folder root:

```txt
drizzle/
```

Folder ini hanya berisi journal kosong dan tidak dipakai oleh monorepo saat ini. Migration resmi ada di:

```txt
apps/api/drizzle/
```

**Expected behavior**

Root project tidak memiliki folder migration kosong yang membingungkan.

**Instruksi implementasi**

1. Hapus root `drizzle/` jika memang tidak dipakai.
2. Pastikan `apps/api/drizzle/` tetap ada.
3. Jalankan Drizzle check setelah pembersihan.

---

## Instruksi Dokumentasi Bahasa Indonesia

Semua dokumentasi baru harus menggunakan Bahasa Indonesia.

### Wajib dijelaskan pada setiap function

Untuk setiap function atau method, jelaskan:

1. Fungsi ini dipakai untuk apa.
2. Kapan fungsi ini dipanggil.
3. Parameter penting dan artinya.
4. Return value.
5. Side effect, misalnya:
   - Menulis database.
   - Membuka microphone.
   - Membuat koneksi WebRTC.
   - Memanggil OpenAI.
   - Mengubah status UI.
6. Error atau kondisi gagal yang perlu diketahui.

### Bentuk dokumentasi yang disarankan

Gunakan JSDoc untuk function/service/hook/class method:

```ts
/**
 * Mengambil session roleplay berdasarkan ID.
 *
 * Dipakai oleh route realtime untuk memastikan token OpenAI hanya dibuat
 * untuk session yang valid.
 *
 * @param sessionId - ID session roleplay.
 * @returns Data session jika ditemukan, atau null jika tidak ada.
 */
export async function getSession(sessionId: string) {
  // ...
}
```

Gunakan komentar singkat untuk blok kompleks:

```ts
// Token ini hanya berlaku sementara dan aman dikirim ke browser.
const data = await createRealtimeEphemeralToken(...);
```

### Hindari dokumentasi seperti ini

Jangan menulis komentar yang hanya mengulang kode:

```ts
// Set status menjadi ended
status = 'ended';
```

Komentar harus memberi konteks, bukan menerjemahkan syntax.

## Acceptance Criteria

### Quality gate lokal

Semua command berikut wajib lulus tanpa workaround direct CLI:

```bash
bun run test
bun run typecheck
bun run lint
bun run format:check
bun --filter @roleplayai/web build
bun --filter @roleplayai/api db:push
```

### Backend

- `/health` return 200.
- `/roleplay/start` membuat session `started`.
- `/roleplay/end` return 200 untuk session valid.
- `/roleplay/end` return 404 untuk session tidak ditemukan.
- `/realtime/session` return 404 untuk user mismatch atau session tidak ada.
- `/realtime/session` return 409 untuk session yang sudah ended.
- `/realtime/session` hanya memakai scenario dan persona dari database.
- Request OpenAI memakai model, voice, instructions, dan safety identifier.
- Safety identifier tidak memakai data sensitif mentah.

### Frontend

- User bisa start roleplay dari status `Idle`, `Disconnected`, atau `Error`.
- User bisa edit form setelah status `Error`.
- Error status tidak langsung tertimpa `Disconnected`.
- Stop menutup peer connection dan microphone track.
- Stop memanggil `/roleplay/end`.

### Dokumentasi

- README tidak merujuk file yang sudah dihapus.
- README menjelaskan setup, env, database, script, API contract, alur backend, alur frontend, manual test, dan troubleshooting.
- Setiap function utama memiliki dokumentasi Bahasa Indonesia.
- Dokumentasi menjelaskan side effect dan error path untuk fungsi yang berisiko.

### Repository hygiene

- Tidak ada root `drizzle/` kosong.
- Tidak ada `.env` yang ter-track.
- Working tree hanya berisi perubahan yang memang akan dikirim.

## Manual Verification Checklist

Jalankan:

```bash
bun run test
bun run typecheck
bun run lint
bun run format:check
bun --filter @roleplayai/web build
```

Smoke test backend:

```bash
curl http://localhost:3001/health
```

```bash
curl -X POST http://localhost:3001/roleplay/start \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "demo-fa-001",
    "scenario": "Opening conversation dengan calon nasabah",
    "persona": "Nasabah sibuk dan agak ragu"
  }'
```

```bash
curl -X POST http://localhost:3001/roleplay/end \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "uuid-from-start"
  }'
```

Frontend voice test:

1. Jalankan backend.
2. Jalankan frontend.
3. Buka `http://localhost:5173`.
4. Klik `Start Roleplay`.
5. Izinkan microphone.
6. Pastikan status menjadi `Connected`.
7. Bicara dengan Bahasa Indonesia.
8. Pastikan AI menjawab dengan suara.
9. Klik `Stop`.
10. Pastikan microphone berhenti dan session menjadi `ended`.

## Definition of Done

- Semua temuan P1 dan P2 selesai.
- P3 dibersihkan jika memang artefak lama.
- README terbaru sudah akurat.
- Dokumentasi function berbahasa Indonesia sudah ditambahkan.
- Semua quality gate lokal lulus tanpa workaround.
- Manual voice test berhasil.
