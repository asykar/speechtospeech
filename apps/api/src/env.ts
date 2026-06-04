import { z } from 'zod';

/**
 * Schema validasi untuk environment variables menggunakan Zod.
 * Memastikan semua konfigurasi penting (API Key, Database URL, dll)
 * tersedia dan valid sebelum backend berjalan.
 */
const envSchema = z.object({
  PORT: z.coerce.number().default(3001),
  OPENAI_API_KEY: z.string().min(1, 'OPENAI_API_KEY is required'),
  OPENAI_REALTIME_MODEL: z.string().default('gpt-realtime-2'),
  OPENAI_REALTIME_VOICE: z.string().default('marin'),
  DATABASE_URL: z.string().url('DATABASE_URL must be a valid URL'),
  FRONTEND_ORIGIN: z.string().url().default('http://localhost:5173'),
});

export const env = envSchema.parse(process.env);
