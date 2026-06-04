import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { env } from '../env';
import * as schema from './schema';

/**
 * Inisialisasi pool koneksi MySQL dan Drizzle ORM.
 * Menggunakan detail DATABASE_URL yang divalidasi oleh env.ts.
 *
 * Efek Samping:
 * - Membuka pool koneksi database MySQL persisten.
 */
const connection = mysql.createPool({
  uri: env.DATABASE_URL,
});

export const db = drizzle(connection, { schema, mode: 'default' });
