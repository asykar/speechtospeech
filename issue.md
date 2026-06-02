# Issue: Stabilize MVP Voice Roleplay Session Lifecycle and Realtime Contract

## Summary

Repository saat ini sudah jauh lebih maju dibanding skeleton awal. Struktur sudah menjadi monorepo dengan `apps/api` dan `apps/web`, backend memakai Bun + Elysia, frontend memakai React + Vite, sudah ada schema roleplay, route realtime, CI, lint/typecheck, dan Swagger.

Namun MVP belum aman dianggap selesai karena ada beberapa bug pada lifecycle session dan kontrak Realtime API. Risiko utamanya: aplikasi bisa terlihat "berhasil" di UI, tetapi session database, token Realtime, safety metadata, dan status error tidak benar-benar valid.

Issue ini berfokus pada memperbaiki integritas session roleplay, kontrak endpoint `/realtime/session`, konfigurasi OpenAI Realtime, status frontend, dan quality gates lokal.

## Current State

Sudah tersedia:

- Monorepo `apps/api` dan `apps/web`.
- Backend Elysia dengan route health, roleplay, realtime, Swagger, CORS.
- Frontend React/Vite dengan halaman roleplay, status badge, log viewer, WebRTC client.
- Database schema `roleplay_sessions`.
- CI workflow untuk typecheck, lint, dan format.
- Drizzle migration/check.

Masih bermasalah:

- Session dapat ditutup walau `sessionId` tidak ada.
- Token Realtime tidak divalidasi terhadap session DB.
- `OpenAI-Safety-Identifier` belum dikirim saat membuat ephemeral token.
- `OPENAI_REALTIME_VOICE` belum dipakai dalam request OpenAI.
- Kontrak response token tidak konsisten dengan requirement awal.
- Error WebRTC bisa langsung tertutup oleh status `Disconnected`.
- Test gagal kalau env wajib tidak diset.
- Script tooling normal gagal karena wrapper `.bin` Bun/node_modules bermasalah.
- Prettier check gagal.
- Status `Creating Session` tidak terkena style loading.

## Priority Findings

### P0: `/roleplay/end` returns success for missing session

**Problem**

Endpoint `/roleplay/end` mengembalikan `200 {"status":"ended"}` walau `sessionId` tidak ditemukan di database. Ini false positive karena UI dan caller akan menganggap session sudah selesai, padahal tidak ada row yang berubah.

**Location**

- `apps/api/src/services/roleplay.service.ts`

**Expected behavior**

- Jika `sessionId` ada, update status menjadi `ended`, isi `endedAt`, dan return `200`.
- Jika `sessionId` tidak ada, return `404` dengan JSON error yang jelas.
- Jika session sudah `ended`, tentukan behavior eksplisit:
  - Disarankan idempotent: return `200` dengan status `ended` dan tidak mengubah `endedAt`, atau
  - Return `409` jika produk ingin mencegah double-end.

**Implementation notes**

- Cek affected rows dari hasil update Drizzle/MySQL.
- Route jangan selalu return sukses dari service.
- Tambahkan unit/integration test untuk `sessionId` tidak ditemukan.

---

### P0: `/realtime/session` ignores `userId` and `sessionId`

**Problem**

Route menerima `userId`, `sessionId`, `scenario`, dan `persona`, tetapi service hanya menerima `scenario` dan `persona`. Akibatnya token OpenAI tidak terikat ke session database dan tidak ada validasi bahwa session tersebut benar-benar ada serta masih `started`.

**Location**

- `apps/api/src/routes/realtime.route.ts`
- `apps/api/src/services/openai.service.ts`
- `apps/api/src/services/roleplay.service.ts`

**Expected behavior**

- `/realtime/session` wajib memvalidasi:
  - `sessionId` ada di DB.
  - `sessionId` milik `userId` yang sama.
  - Session status masih `started`.
- Jika invalid, return `404` atau `409` sesuai kasus.
- Baru setelah validasi, backend membuat ephemeral token OpenAI.

**Implementation notes**

- Tambahkan service/helper misalnya `getStartedSessionForUser(sessionId, userId)`.
- Hindari mempercayai `scenario` dan `persona` dari request realtime jika data sudah tersimpan di DB. Lebih aman ambil dari record session.
- Jika tetap menerima override, dokumentasikan secara eksplisit.

---

### P0: Missing `OpenAI-Safety-Identifier`

**Problem**

Saat membuat ephemeral token ke OpenAI, backend belum mengirim header `OpenAI-Safety-Identifier`. Header ini seharusnya memakai identifier user, misalnya `userId` atau hash stabil dari `userId`.

**Location**

- `apps/api/src/services/openai.service.ts`

**Reference**

- OpenAI Realtime WebRTC guide: https://developers.openai.com/api/docs/guides/realtime-webrtc

**Expected behavior**

Request ke `https://api.openai.com/v1/realtime/client_secrets` mengirim:

```ts
headers: {
  Authorization: `Bearer ${env.OPENAI_API_KEY}`,
  'Content-Type': 'application/json',
  'OpenAI-Safety-Identifier': userId,
}
```

**Implementation notes**

- Ubah signature `createRealtimeEphemeralToken` agar menerima `userId`.
- Pertimbangkan hash user id jika identifier internal tidak boleh dikirim apa adanya.

---

### P1: `OPENAI_REALTIME_VOICE` is defined but unused

**Problem**

Env `OPENAI_REALTIME_VOICE` sudah ada, tetapi request `client_secrets` tidak mengirim `audio.output.voice`. Perubahan env tidak punya efek.

**Location**

- `apps/api/src/env.ts`
- `apps/api/src/services/openai.service.ts`

**Expected behavior**

Request OpenAI memakai voice dari env:

```ts
body: JSON.stringify({
  session: {
    type: 'realtime',
    model: env.OPENAI_REALTIME_MODEL,
    instructions,
    audio: {
      output: {
        voice: env.OPENAI_REALTIME_VOICE,
      },
    },
  },
})
```

---

### P1: Realtime token API contract is inconsistent

**Problem**

Requirement awal meminta backend mengembalikan response asli OpenAI agar frontend bisa membaca `data.value`. Saat ini backend membungkus response menjadi:

```json
{
  "status": "success",
  "data": { "...": "..." }
}
```

Frontend kemudian memakai workaround:

```ts
sessionData.data?.client_secret?.value || sessionData.data?.value
```

Kontrak ini membingungkan dan membuat frontend bergantung pada beberapa bentuk response.

**Location**

- `apps/api/src/routes/realtime.route.ts`
- `apps/web/src/lib/realtime.ts`

**Expected behavior**

Pilih salah satu kontrak dan konsisten.

Rekomendasi untuk mengikuti requirement awal:

- Backend mengembalikan response asli dari OpenAI.
- Frontend membaca:

```ts
const ephemeralKey = sessionData.client_secret?.value ?? sessionData.value;
```

Jika tetap ingin envelope internal, dokumentasikan di README dan update acceptance criteria.

---

### P1: WebRTC error status is overwritten by `Disconnected`

**Problem**

Pada catch block, frontend melakukan:

1. `onStatusChange('Error')`
2. `stop()`
3. `stop()` melakukan `onStatusChange('Disconnected')`

Akibatnya user kemungkinan hanya melihat `Disconnected`, bukan error sebenarnya.

**Location**

- `apps/web/src/lib/realtime.ts`

**Expected behavior**

- Jika start/connect gagal, status akhir tetap `Error`.
- Cleanup resource tetap dilakukan tanpa mengganti status menjadi `Disconnected`.
- Event log tetap menyimpan pesan error.

**Implementation notes**

- Tambahkan parameter pada `stop`, misalnya `stop({ finalStatus: 'Disconnected' })`.
- Atau pisahkan `cleanup()` dari `stop()`.

---

### P1: Tests fail without required env

**Problem**

`bun test` gagal karena test `openai.service.test.ts` mengimpor `openai.service.ts`, dan file itu langsung mengimpor `env` yang mem-parse env wajib (`OPENAI_API_KEY`, `DATABASE_URL`). Test pure function menjadi tergantung environment runtime.

**Location**

- `apps/api/test/openai.service.test.ts`
- `apps/api/src/services/openai.service.ts`
- `apps/api/src/env.ts`

**Expected behavior**

- Unit test pure function bisa jalan tanpa env.
- Service yang membutuhkan env tetap divalidasi saat runtime backend.

**Implementation options**

- Pisahkan `buildRoleplayInstructions` ke file pure, misalnya `prompt.service.ts`.
- Atau gunakan test setup untuk set dummy env sebelum import.
- Tambahkan script `test` di `apps/api/package.json` dan root jika ingin masuk CI.

---

### P2: Tooling script wrappers are unhealthy locally

**Problem**

Command normal berikut gagal karena Bun melaporkan wrapper `.bin`/node_modules corrupt:

- `bun run typecheck`
- `bun run lint`
- `bun run format:check`
- frontend build via script

Percobaan `bun install --frozen-lockfile --force` gagal di postinstall `esbuild` dengan `Operation not permitted`.

**Observed workaround**

Direct CLI dari cache `node_modules/.bun` berhasil untuk:

- Typecheck backend/frontend
- Lint backend/frontend
- Vite build
- Drizzle check

**Expected behavior**

Script normal harus bisa berjalan tanpa workaround.

**Implementation notes**

- Bersihkan `node_modules` secara aman lalu reinstall.
- Pastikan tidak ada permission/antivirus lock pada postinstall `esbuild`.
- Jalankan ulang:

```bash
bun install --frozen-lockfile
bun run typecheck
bun run lint
bun run format:check
bun --filter @roleplayai/web build
```

---

### P2: Prettier check fails

**Problem**

Prettier check menemukan style issues.

**Files**

- `apps/api/src/services/openai.service.ts`
- `apps/api/test/health.route.test.ts`
- `apps/web/index.html`

**Expected behavior**

`bun run format:check` harus lulus.

**Implementation notes**

Run:

```bash
bun run format
```

Atau format file terkait saja.

---

### P2: `Creating Session` status badge does not use loading style

**Problem**

Komponen membuat class:

```tsx
status-CreatingSession
```

CSS mencari:

```css
.status-Creating .status-dot
```

Akibatnya status `Creating Session` tidak terkena style loading/pulse.

**Location**

- `apps/web/src/components/StatusBadge.tsx`
- `apps/web/src/index.css`

**Expected behavior**

Status `Creating Session` dan `Connecting` sama-sama menampilkan indikator loading.

**Implementation options**

- Normalisasi class name dengan replace semua whitespace:

```ts
status.replace(/\s+/g, '')
```

Lalu CSS pakai `.status-CreatingSession`.

- Atau mapping eksplisit status ke class.

---

## Acceptance Criteria

Backend:

- `GET /health` return `200` dengan `{ "status": "ok", "service": "ai-roleplay-api" }`.
- `POST /roleplay/start` membuat row `roleplay_sessions` dengan status `started`.
- `POST /roleplay/end`:
  - Return `200` untuk session valid.
  - Return `404` untuk `sessionId` yang tidak ada.
  - Tidak melaporkan sukses palsu.
- `POST /realtime/session`:
  - Memvalidasi `userId` dan `sessionId` terhadap DB.
  - Menolak session yang tidak ada atau tidak `started`.
  - Mengirim `OpenAI-Safety-Identifier`.
  - Menggunakan `OPENAI_REALTIME_MODEL`.
  - Menggunakan `OPENAI_REALTIME_VOICE`.
  - Mengembalikan kontrak token yang konsisten dan terdokumentasi.
- API key OpenAI tidak pernah dikirim ke frontend.

Frontend:

- Start roleplay tetap membuat session DB sebelum membuat Realtime token.
- Jika token/WebRTC gagal, status akhir tetap `Error`.
- Stop roleplay menutup peer connection, data channel, dan microphone tracks.
- Stop roleplay memanggil `/roleplay/end`.
- `Creating Session` menampilkan loading state dengan benar.
- Frontend membaca token sesuai kontrak backend final.

Testing/tooling:

- `bun test` lulus tanpa perlu env production.
- `bun run typecheck` lulus.
- `bun run lint` lulus.
- `bun run format:check` lulus.
- `bun --filter @roleplayai/web build` lulus.
- `bun --filter @roleplayai/api db:push` atau Drizzle check lulus.

## Verification Already Performed

Hasil audit sebelumnya:

- `/health`: lulus, HTTP 200.
- `/roleplay/start`: lulus, membuat session DB.
- `/roleplay/end`: lulus untuk session valid.
- `/roleplay/end`: salah untuk session tidak ada karena tetap return 200.
- `/realtime/session`: berhasil membuat ephemeral token, token sudah direduksi saat audit.
- Typecheck backend/frontend: lulus via direct CLI workaround.
- Lint backend/frontend: lulus via direct CLI workaround.
- Vite build: lulus via direct CLI workaround.
- Drizzle check: lulus.
- Docker CLI tidak tersedia di PATH pada environment audit, tetapi MySQL lokal tetap bisa diakses.

## Suggested Implementation Plan

1. Rapikan state repo
   - Review perubahan lokal yang sudah ada.
   - Hapus atau pindahkan folder root `drizzle/` untracked jika itu artefak lama.
   - Jalankan Prettier untuk file yang gagal format.

2. Perbaiki backend session lifecycle
   - Tambahkan helper untuk mencari session by `sessionId` dan `userId`.
   - Update `/roleplay/end` agar cek affected rows.
   - Tambahkan response `404`/`409` sesuai kasus.

3. Perbaiki Realtime token flow
   - Ubah `createRealtimeEphemeralToken` agar menerima `userId` dan session record.
   - Ambil `scenario` dan `persona` dari DB setelah validasi session.
   - Kirim `OpenAI-Safety-Identifier`.
   - Pakai `OPENAI_REALTIME_VOICE`.
   - Putuskan dan dokumentasikan kontrak response token.

4. Perbaiki frontend lifecycle
   - Sesuaikan parsing token dengan kontrak backend final.
   - Pisahkan cleanup dari status transition agar error tidak tertimpa.
   - Tutup data channel secara eksplisit saat stop.
   - Perbaiki class status badge untuk `Creating Session`.

5. Perbaiki test dan tooling
   - Pisahkan pure prompt builder dari env-bound OpenAI service, atau tambah test setup env.
   - Tambahkan script `test`.
   - Perbaiki instalasi `node_modules`/Bun wrapper.
   - Jalankan semua quality gates.

## Manual Test Checklist

### Backend

```bash
curl http://localhost:3001/health
```

Expected:

```json
{
  "status": "ok",
  "service": "ai-roleplay-api"
}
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

Expected:

```json
{
  "sessionId": "<uuid>",
  "status": "started"
}
```

```bash
curl -X POST http://localhost:3001/roleplay/end \
  -H "Content-Type: application/json" \
  -d '{ "sessionId": "00000000-0000-4000-8000-000000000000" }'
```

Expected:

```json
{
  "error": "Session not found"
}
```

HTTP status should be `404`.

### Realtime

```bash
curl -X POST http://localhost:3001/realtime/session \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "demo-fa-001",
    "sessionId": "<uuid-from-start>",
    "scenario": "Opening conversation dengan calon nasabah",
    "persona": "Nasabah sibuk dan agak ragu"
  }'
```

Expected:

- Response contains an ephemeral token according to the final API contract.
- Backend request to OpenAI includes `OpenAI-Safety-Identifier`.
- Backend request to OpenAI includes configured voice.

### Frontend

1. Start backend and frontend.
2. Open frontend.
3. Fill user ID, scenario, and persona.
4. Click `Start Roleplay`.
5. Browser asks for microphone permission.
6. Status moves through `Creating Session`, `Connecting`, and `Connected`.
7. Speak into microphone.
8. AI answers with voice as the configured persona.
9. Click `Stop`.
10. Microphone stops.
11. Peer connection and data channel close.
12. Session status in DB becomes `ended`.
13. If OpenAI/WebRTC fails, UI remains in `Error` and logs the failure.

## Definition of Done

- No false success for missing sessions.
- Realtime token is only created for a valid started session.
- OpenAI client secret request includes safety identifier and configured voice.
- API token response contract is consistent between backend, frontend, README, and tests.
- Frontend preserves `Error` state on connection failure.
- Tests run without production env secrets.
- Formatting, lint, typecheck, build, and Drizzle checks pass through normal package scripts.
- Working tree is clean except intended committed changes.

