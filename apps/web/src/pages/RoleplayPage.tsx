import React, { useState, useEffect, useRef } from 'react';
import { RealtimeClient, type RealtimeStatus, type RealtimeEvent } from '../lib/realtime';
import { Mic, Square, Activity, Volume2 } from 'lucide-react';

export default function RoleplayPage() {
  const [userId, setUserId] = useState(`user-${Math.floor(Math.random() * 10000)}`);
  const [scenario, setScenario] = useState('You are a customer service representative at a bank. I am calling to report a lost credit card.');
  const [persona, setPersona] = useState('Polite, helpful, but requires strict identity verification before proceeding.');
  
  const [status, setStatus] = useState<RealtimeStatus>('Idle');
  const [events, setEvents] = useState<RealtimeEvent[]>([]);
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const clientRef = useRef<RealtimeClient | null>(null);
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [events]);

  const handleStart = async () => {
    setEvents([]);
    setIsVoiceActive(false);
    
    const client = new RealtimeClient({
      userId,
      scenario,
      persona,
      onStatusChange: (s) => setStatus(s),
      onEvent: (e) => setEvents(prev => [...prev, e]),
      onAudioStart: () => setIsVoiceActive(true),
      onAudioStop: () => setIsVoiceActive(false),
    });
    
    clientRef.current = client;
    await client.start();
  };

  const handleStop = () => {
    if (clientRef.current) {
      clientRef.current.stop();
      clientRef.current = null;
    }
  };

  return (
    <div className="glass-panel">
      <h1>AI Roleplay</h1>
      <p className="subtitle">Realtime Speech-to-Speech interaction</p>

      <div className="form-group">
        <label>User ID</label>
        <input 
          type="text" 
          className="form-input" 
          value={userId} 
          onChange={e => setUserId(e.target.value)}
          disabled={status !== 'Idle' && status !== 'Disconnected'}
        />
      </div>

      <div className="form-group">
        <label>Scenario</label>
        <textarea 
          className="form-textarea" 
          value={scenario}
          onChange={e => setScenario(e.target.value)}
          disabled={status !== 'Idle' && status !== 'Disconnected'}
        />
      </div>

      <div className="form-group">
        <label>Persona</label>
        <textarea 
          className="form-textarea" 
          value={persona}
          onChange={e => setPersona(e.target.value)}
          disabled={status !== 'Idle' && status !== 'Disconnected'}
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div className={`status-badge status-${status.replace(' ', '')}`}>
          <div className="status-dot"></div>
          {status}
        </div>
        
        {status === 'Connected' && (
          <div className={`voice-indicator ${isVoiceActive ? 'voice-active' : ''}`}>
            <Volume2 size={16} color={isVoiceActive ? '#3b82f6' : '#94a3b8'} style={{ marginRight: '4px' }}/>
            <div className="voice-bar"></div>
            <div className="voice-bar"></div>
            <div className="voice-bar"></div>
            <div className="voice-bar"></div>
            <div className="voice-bar"></div>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: '1rem' }}>
        <button 
          className="btn btn-primary"
          onClick={handleStart}
          disabled={status === 'Connecting' || status === 'Connected' || status === 'Creating Session'}
        >
          <Mic size={18} /> Start Roleplay
        </button>
        <button 
          className="btn btn-danger"
          onClick={handleStop}
          disabled={status === 'Idle' || status === 'Disconnected'}
        >
          <Square size={18} fill="currentColor" /> Stop
        </button>
      </div>

      <div className="log-viewer">
        {events.length === 0 ? (
          <div style={{ opacity: 0.5, textAlign: 'center', marginTop: '2rem' }}>
            <Activity size={24} style={{ marginBottom: '0.5rem' }}/>
            <div>Event logs will appear here</div>
          </div>
        ) : (
          events.map((evt, i) => (
            <div key={i} className="log-entry">
              <span className="log-time">[{evt.time}]</span>
              <span style={{ color: evt.source === 'client' ? '#a78bfa' : '#34d399', fontWeight: 600, marginRight: '0.5rem' }}>
                {evt.source.toUpperCase()}
              </span>
              <span>{evt.type}</span>
            </div>
          ))
        )}
        <div ref={logEndRef} />
      </div>
    </div>
  );
}
