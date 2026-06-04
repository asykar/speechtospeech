import { defineConfig } from 'drizzle-kit';

// Konfigurasi Drizzle Kit untuk manajemen migrasi database MySQL.
// Mengharuskan DATABASE_URL didefinisikan dalam environment variables untuk mencegah migrasi ke database yang salah.
if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is required');
}

export default defineConfig({
  out: './drizzle',
  schema: './src/db/schema.ts',
  dialect: 'mysql',
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
});
