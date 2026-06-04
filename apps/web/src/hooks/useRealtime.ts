import { useState, useRef, useCallback } from 'react';
import { RealtimeClient, type RealtimeStatus, type RealtimeEvent } from '../lib/realtime';

interface UseRealtimeProps {
  userId: string;
  scenario: string;
  persona: string;
}

/**
 * Custom React hook untuk menghubungkan state UI dengan class helper RealtimeClient.
 * Mengelola state status koneksi, daftar log event WebRTC, dan status deteksi audio.
 *
 * @param props - Object berisi userId, scenario, dan persona.
 * @returns Object berisi state status, events, isVoiceActive, serta fungsi control start dan stop.
 */
export function useRealtime({ userId, scenario, persona }: UseRealtimeProps) {
  const [status, setStatus] = useState<RealtimeStatus>('Idle');
  const [events, setEvents] = useState<RealtimeEvent[]>([]);
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const clientRef = useRef<RealtimeClient | null>(null);

  const start = useCallback(async () => {
    setEvents([]);
    setIsVoiceActive(false);

    const client = new RealtimeClient({
      userId,
      scenario,
      persona,
      onStatusChange: (s) => setStatus(s),
      onEvent: (e) => setEvents((prev) => [...prev, e]),
      onAudioStart: () => setIsVoiceActive(true),
      onAudioStop: () => setIsVoiceActive(false),
    });

    clientRef.current = client;
    await client.start();
  }, [userId, scenario, persona]);

  const stop = useCallback(() => {
    if (clientRef.current) {
      clientRef.current.stop();
      clientRef.current = null;
    }
  }, []);

  return {
    status,
    events,
    isVoiceActive,
    start,
    stop,
  };
}
