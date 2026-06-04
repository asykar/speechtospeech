# AI Roleplay MVP

AI Roleplay MVP adalah aplikasi voice-to-voice untuk latihan percakapan roleplay. Frontend memakai React + Vite, backend memakai Bun + Elysia, database memakai MySQL + Drizzle ORM, dan koneksi suara memakai OpenAI Realtime API melalui WebRTC.

Fokus MVP ini adalah alur sederhana:

1. User membuka halaman roleplay.
2. User mengisi `User ID`, `Scenario`, dan `Persona`.
3. User menekan `Start Roleplay`.
4. Browser meminta akses microphone.
5. Backend membuat session di MySQL.
6. Backend membuat ephemeral token OpenAI Realtime.
7. Frontend membuka koneksi WebRTC.
8. User berbicara, AI menjawab dengan suara.
9. User menekan `Stop`, lalu session ditandai `ended`.

## Struktur Project

```txt
roleplayai/
|-- apps/
|   |-- api/
|   |   |-- src/
|   |   |   |-- db/
|   |   |   |-- routes/
|   |   |   |-- services/
|   |   |   |-- env.ts
|   |   |   `-- index.ts
|   |   |-- drizzle/
|   |   |-- test/
|   |   |-- .env.example
|   |   |-- drizzle.config.ts
|   |   `-- package.json
|   `-- web/
|       |-- src/
|       |   |-- components/
|       |   |-- hooks/
|       |   |-- lib/
|       |   |-- pages/
|       |   |-- App.tsx
|       |   `-- main.tsx
|       |-- .env.example
|       |-- index.html
|       |-- vite.config.ts
|       `-- package.json
|-- docker-compose.yml
|-- package.json
`-- README.md
```

## Prasyarat

- Bun 1.x atau lebih baru.
- MySQL lokal. Cara termudah adalah memakai `docker compose`.
- OpenAI API key yang memiliki akses ke Realtime API.
- Browser modern yang mendukung WebRTC dan `navigator.mediaDevices.getUserMedia`.

## Setup Environment

Buat file env backend:

```bash
cp apps/api/.env.example apps/api/.env
```

Isi minimal:

```env
PORT=3001
OPENAI_API_KEY=sk-...
OPENAI_REALTIME_MODEL=gpt-realtime-2
OPENAI_REALTIME_VOICE=marin
DATABASE_URL=mysql://root:password@localhost:3306/ai_roleplay
FRONTEND_ORIGIN=http://localhost:5173
```

Opsional, buat env frontend:

```bash
cp apps/web/.env.example apps/web/.env
```

Isi:

```env
VITE_API_URL=http://localhost:3001
```

Catatan keamanan:

- `OPENAI_API_KEY` hanya boleh ada di backend.
- Frontend hanya menerima ephemeral token dari backend.
- Jangan commit file `.env`.

## Menjalankan Database

```bash
docker compose up -d
```

Database default:

- Host: `localhost`
- Port: `3306`
- Database: `ai_roleplay`
- User: `root`
- Password: `password`

## Install Dependency

```bash
bun install
```

Jika Bun melaporkan masalah wrapper `.bin` atau `node_modules`, bersihkan instalasi lokal lalu install ulang:

```bash
bun install --force
```

Jika masih gagal di Windows karena permission atau postinstall `esbuild`, tutup proses terminal/editor yang mungkin mengunci `node_modules`, lalu ulangi install.

## Migrasi Database

Dari root project:

```bash
bun --filter @roleplayai/api db:push
```

Schema utama ada di:

```txt
apps/api/src/db/schema.ts
```

Tabel utama:

- `roleplay_sessions`

Kolom penting:

- `id`: UUID session.
- `user_id`: identifier user.
- `scenario`: skenario roleplay.
- `persona`: persona AI.
- `status`: `started` atau `ended`.
- `started_at`: waktu mulai.
- `ended_at`: waktu selesai.

## Menjalankan Aplikasi

Terminal 1, backend:

```bash
bun --filter @roleplayai/api dev
```

Backend berjalan di:

```txt
http://localhost:3001
```

Terminal 2, frontend:

```bash
bun --filter @roleplayai/web dev
```

Frontend berjalan di:

```txt
http://localhost:5173
```

Swagger backend tersedia di:

```txt
http://localhost:3001/swagger
```

## Script Penting

Root:

```bash
bun run test
bun run typecheck
bun run lint
bun run format:check
bun run format
```

Backend:

```bash
bun --filter @roleplayai/api dev
bun --filter @roleplayai/api test
bun --filter @roleplayai/api db:generate
bun --filter @roleplayai/api db:push
```

Frontend:

```bash
bun --filter @roleplayai/web dev
bun --filter @roleplayai/web build
bun --filter @roleplayai/web preview
```

## API Contract

### GET `/health`

Untuk mengecek backend hidup.

Response:

```json
{
  "status": "ok",
  "service": "ai-roleplay-api"
}
```

### POST `/roleplay/start`

Membuat session roleplay baru di database.

Request:

```json
{
  "userId": "demo-fa-001",
  "scenario": "Opening conversation dengan calon nasabah",
  "persona": "Nasabah sibuk dan agak ragu"
}
```

Response:

```json
{
  "sessionId": "uuid",
  "status": "started"
}
```

### POST `/roleplay/end`

Menutup session roleplay.

Request:

```json
{
  "sessionId": "uuid"
}
```

Response sukses:

```json
{
  "sessionId": "uuid",
  "status": "ended"
}
```

Jika `sessionId` tidak ditemukan, backend mengembalikan HTTP 404.

### POST `/realtime/session`

Membuat ephemeral token OpenAI Realtime untuk session yang valid.

Request:

```json
{
  "userId": "demo-fa-001",
  "sessionId": "uuid",
  "scenario": "ignored-by-backend",
  "persona": "ignored-by-backend"
}
```

Backend memvalidasi `sessionId` dan `userId` terhadap database. `scenario` dan `persona` yang dipakai untuk prompt diambil dari record session, bukan dari request realtime.

Response mengikuti response OpenAI Realtime client secret. Frontend membaca token dari:

```ts
sessionData.client_secret?.value ?? sessionData.value;
```

## Alur Backend

### `apps/api/src/index.ts`

Entry point backend. File ini membuat aplikasi Elysia, memasang Swagger, CORS, route health, route roleplay, route realtime, lalu menjalankan server pada `env.PORT`.

### `apps/api/src/env.ts`

Memvalidasi environment variable memakai Zod. Backend akan gagal start jika env wajib seperti `OPENAI_API_KEY` atau `DATABASE_URL` tidak tersedia.

### `apps/api/src/db/index.ts`

Membuat pool koneksi MySQL dan menghubungkannya ke Drizzle ORM.

### `apps/api/src/db/schema.ts`

Mendefinisikan schema database Drizzle. Saat ini schema utama adalah `roleplaySessions`.

### `apps/api/src/routes/health.route.ts`

Menyediakan endpoint `/health`.

### `apps/api/src/routes/roleplay.route.ts`

Menyediakan endpoint:

- `POST /roleplay/start`
- `POST /roleplay/end`

Route ini menerima request HTTP, validasi body dengan Elysia `t.Object`, lalu memanggil service roleplay.

### `apps/api/src/routes/realtime.route.ts`

Menyediakan endpoint `POST /realtime/session`. Route ini mengambil session dari database, memastikan session milik user yang benar, memastikan status masih `started`, lalu meminta token ephemeral ke OpenAI.

### `apps/api/src/services/roleplay.service.ts`

Berisi logic database untuk session roleplay:

- `getSession(sessionId)`: mengambil session berdasarkan ID.
- `createSession(userId, scenario, persona)`: membuat session baru dengan status `started`.
- `endSession(sessionId)`: mengubah session menjadi `ended`, atau return `null` jika session tidak ditemukan.

### `apps/api/src/services/prompt.service.ts`

Berisi fungsi pure untuk membangun instruksi roleplay:

- `buildRoleplayInstructions(scenario, persona)`: membuat prompt/instruksi untuk AI berdasarkan skenario dan persona.

### `apps/api/src/services/openai.service.ts`

Berisi logic integrasi OpenAI:

- `createRealtimeEphemeralToken(userId, scenario, persona)`: membuat ephemeral token untuk browser. Fungsi ini mengirim model, instructions, voice, dan `OpenAI-Safety-Identifier` ke OpenAI.

## Alur Frontend

### `apps/web/src/App.tsx`

Root component frontend. Saat ini langsung merender `RoleplayPage`.

### `apps/web/src/pages/RoleplayPage.tsx`

Halaman utama MVP. Menyediakan form `User ID`, `Scenario`, `Persona`, tombol `Start Roleplay`, tombol `Stop`, status koneksi, indikator suara, dan log event.

### `apps/web/src/hooks/useRealtime.ts`

Hook React untuk menghubungkan state UI dengan `RealtimeClient`.

State yang dikelola:

- `status`
- `events`
- `isVoiceActive`

Action yang disediakan:

- `start()`
- `stop()`

### `apps/web/src/lib/config.ts`

Menyimpan konfigurasi frontend, terutama `API_BASE_URL`.

### `apps/web/src/lib/realtime.ts`

Berisi class `RealtimeClient`, yaitu client WebRTC utama.

Method penting:

- `start()`: membuat session roleplay, meminta ephemeral token, meminta akses microphone, membuat `RTCPeerConnection`, membuat data channel, mengirim SDP offer ke OpenAI, lalu memasang SDP answer.
- `sendSessionUpdate(instructions)`: mengirim event `session.update` melalui data channel jika diperlukan.
- `stop(finalStatus)`: menutup peer connection, menghentikan microphone track, memanggil `/roleplay/end`, dan mengubah status akhir UI.

### `apps/web/src/components/StatusBadge.tsx`

Menampilkan status koneksi:

- `Idle`
- `Creating Session`
- `Connecting`
- `Connected`
- `Error`
- `Disconnected`

### `apps/web/src/components/VoiceIndicator.tsx`

Menampilkan animasi sederhana saat user atau AI sedang aktif berbicara.

### `apps/web/src/components/LogViewer.tsx`

Menampilkan event client/server dari Realtime data channel.

## Manual Test

### Health check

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

### Start session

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
  "sessionId": "uuid",
  "status": "started"
}
```

### End session

```bash
curl -X POST http://localhost:3001/roleplay/end \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "uuid-from-start"
  }'
```

Expected:

```json
{
  "sessionId": "uuid-from-start",
  "status": "ended"
}
```

### Voice test

1. Jalankan backend.
2. Jalankan frontend.
3. Buka `http://localhost:5173`.
4. Isi `User ID`, `Scenario`, dan `Persona`.
5. Klik `Start Roleplay`.
6. Izinkan akses microphone.
7. Pastikan status berubah menjadi `Connected`.
8. Bicara menggunakan Bahasa Indonesia.
9. Pastikan AI membalas dengan suara sesuai persona.
10. Klik `Stop`.
11. Pastikan microphone berhenti dan session berubah menjadi `ended`.

## Troubleshooting

### `bun run typecheck` atau `bun run lint` gagal karena `.bin`

Jika muncul error:

```txt
Bun failed to remap this bin to its proper location within node_modules
```

Coba reinstall dependency:

```bash
bun install --force
```

Jika masih terjadi, kemungkinan ada file lock di Windows. Anda dapat mematikan seluruh instansi proses Node.js dan Bun yang sedang berjalan di background menggunakan terminal:

```bash
taskkill /f /im node.exe; taskkill /f /im bun.exe; taskkill /f /im vite.exe
```

Setelah itu, bersihkan folder `node_modules` dan lakukan instalasi ulang secara bersih:

```bash
Remove-Item -Recurse -Force node_modules
bun install --frozen-lockfile
```

### Backend gagal start karena env

Pastikan `apps/api/.env` ada dan berisi:

```env
OPENAI_API_KEY=sk-...
DATABASE_URL=mysql://root:password@localhost:3306/ai_roleplay
```

### Browser tidak meminta microphone

Pastikan frontend dibuka dari:

```txt
http://localhost:5173
```

Browser biasanya memblokir microphone untuk origin yang tidak aman, kecuali `localhost`.

### Realtime token gagal

Cek:

- `OPENAI_API_KEY` valid.
- Model `OPENAI_REALTIME_MODEL` tersedia.
- Backend dapat mengakses internet.
- Session masih berstatus `started`.
