import React from 'react';
import { Volume2 } from 'lucide-react';

interface VoiceIndicatorProps {
  isActive: boolean;
}

export function VoiceIndicator({ isActive }: VoiceIndicatorProps) {
  return (
    <div className={`voice-indicator ${isActive ? 'voice-active' : ''}`}>
      <Volume2 size={16} color={isActive ? '#3b82f6' : '#94a3b8'} style={{ marginRight: '4px' }} />
      <div className="voice-bar"></div>
      <div className="voice-bar"></div>
      <div className="voice-bar"></div>
      <div className="voice-bar"></div>
      <div className="voice-bar"></div>
    </div>
  );
}
