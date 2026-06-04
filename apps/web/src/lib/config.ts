/**
 * Konfigurasi global aplikasi frontend.
 * Membaca URL endpoint API dari environment variables, dan menggunakan fallback default jika tidak didefinisikan.
 */
export const config = {
  API_BASE_URL: import.meta.env.VITE_API_URL || 'http://localhost:3001',
};
