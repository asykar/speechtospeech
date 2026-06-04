import { type RealtimeStatus } from '../lib/realtime';

interface StatusBadgeProps {
  status: RealtimeStatus;
}

/**
 * Komponen UI sederhana untuk menampilkan status koneksi realtime.
 * Menampilkan label status beserta indikator lingkaran kecil (status dot) yang warnanya
 * berubah sesuai kondisi koneksi (Idle, Connected, Error, dll).
 *
 * @param props - Object props berisi status realtime saat ini.
 */
export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <div className={`status-badge status-${status.replace(' ', '')}`}>
      <div className="status-dot"></div>
      {status}
    </div>
  );
}
