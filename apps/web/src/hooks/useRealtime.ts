import { useState, useRef, useCallback } from 'react';
import { RealtimeClient, type RealtimeStatus, type RealtimeEvent } from '../lib/realtime';

interface UseRealtimeProps {
  userId: string;
  scenario: string;
  persona: string;
}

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
