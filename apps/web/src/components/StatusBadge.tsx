import React from 'react';
import { RealtimeStatus } from '../lib/realtime';

interface StatusBadgeProps {
  status: RealtimeStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <div className={`status-badge status-${status.replace(' ', '')}`}>
      <div className="status-dot"></div>
      {status}
    </div>
  );
}
