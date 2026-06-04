import { useEffect, useRef } from 'react';
import { Activity } from 'lucide-react';
import { type RealtimeEvent } from '../lib/realtime';

interface LogViewerProps {
  events: RealtimeEvent[];
}

/**
 * Komponen panel log untuk menampilkan rekam kejadian komunikasi WebRTC secara dinamis.
 * Secara otomatis melakukan scroll kebawah (auto-scroll) setiap kali ada event baru masuk.
 *
 * @param props - Object props berisi daftar events realtime yang akan ditampilkan.
 */
export function LogViewer({ events }: LogViewerProps) {
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [events]);

  return (
    <div className="log-viewer">
      {events.length === 0 ? (
        <div style={{ opacity: 0.5, textAlign: 'center', marginTop: '2rem' }}>
          <Activity size={24} style={{ marginBottom: '0.5rem' }} />
          <div>Event logs will appear here</div>
        </div>
      ) : (
        events.map((evt, i) => (
          <div key={i} className="log-entry">
            <span className="log-time">[{evt.time}]</span>
            <span
              style={{
                color: evt.source === 'client' ? '#a78bfa' : '#34d399',
                fontWeight: 600,
                marginRight: '0.5rem',
              }}
            >
              {evt.source.toUpperCase()}
            </span>
            <span>{evt.type}</span>
          </div>
        ))
      )}
      <div ref={logEndRef} />
    </div>
  );
}
