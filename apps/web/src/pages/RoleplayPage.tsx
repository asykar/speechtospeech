import React, { useState } from 'react';
import { Mic, Square } from 'lucide-react';
import { useRealtime } from '../hooks/useRealtime';
import { StatusBadge } from '../components/StatusBadge';
import { VoiceIndicator } from '../components/VoiceIndicator';
import { LogViewer } from '../components/LogViewer';

export default function RoleplayPage() {
  const [userId, setUserId] = useState(`user-${Math.floor(Math.random() * 10000)}`);
  const [scenario, setScenario] = useState(
    'You are a customer service representative at a bank. I am calling to report a lost credit card.',
  );
  const [persona, setPersona] = useState(
    'Polite, helpful, but requires strict identity verification before proceeding.',
  );

  const { status, events, isVoiceActive, start, stop } = useRealtime({
    userId,
    scenario,
    persona,
  });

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
          onChange={(e) => setUserId(e.target.value)}
          disabled={status !== 'Idle' && status !== 'Disconnected'}
        />
      </div>

      <div className="form-group">
        <label>Scenario</label>
        <textarea
          className="form-textarea"
          value={scenario}
          onChange={(e) => setScenario(e.target.value)}
          disabled={status !== 'Idle' && status !== 'Disconnected'}
        />
      </div>

      <div className="form-group">
        <label>Persona</label>
        <textarea
          className="form-textarea"
          value={persona}
          onChange={(e) => setPersona(e.target.value)}
          disabled={status !== 'Idle' && status !== 'Disconnected'}
        />
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.5rem',
        }}
      >
        <StatusBadge status={status} />
        {status === 'Connected' && <VoiceIndicator isActive={isVoiceActive} />}
      </div>

      <div style={{ display: 'flex', gap: '1rem' }}>
        <button
          className="btn btn-primary"
          onClick={start}
          disabled={
            status === 'Connecting' || status === 'Connected' || status === 'Creating Session'
          }
        >
          <Mic size={18} /> Start Roleplay
        </button>
        <button
          className="btn btn-danger"
          onClick={stop}
          disabled={status === 'Idle' || status === 'Disconnected'}
        >
          <Square size={18} fill="currentColor" /> Stop
        </button>
      </div>

      <LogViewer events={events} />
    </div>
  );
}
