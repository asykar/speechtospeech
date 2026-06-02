import { config as appConfig } from './config';

export type RealtimeStatus =
  | 'Idle'
  | 'Creating Session'
  | 'Connecting'
  | 'Connected'
  | 'Error'
  | 'Disconnected';

export type RealtimeEvent = {
  time: string;
  source: 'client' | 'server';
  type: string;
  data?: unknown;
};

interface RealtimeConfig {
  userId: string;
  scenario: string;
  persona: string;
  onStatusChange: (status: RealtimeStatus) => void;
  onEvent: (event: RealtimeEvent) => void;
  onAudioStart: () => void;
  onAudioStop: () => void;
}

export class RealtimeClient {
  private pc: RTCPeerConnection | null = null;
  private dc: RTCDataChannel | null = null;
  private mediaStream: MediaStream | null = null;
  private audioElement: HTMLAudioElement | null = null;
  private config: RealtimeConfig;
  private sessionId: string | null = null;

  constructor(config: RealtimeConfig) {
    this.config = config;
  }

  private logEvent(source: 'client' | 'server', type: string, data?: unknown) {
    this.config.onEvent({
      time: new Date().toLocaleTimeString(),
      source,
      type,
      data,
    });
  }

  async start() {
    try {
      this.config.onStatusChange('Creating Session');

      // 1. Start Session in DB
      const startRes = await fetch(`${appConfig.API_BASE_URL}/roleplay/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: this.config.userId,
          scenario: this.config.scenario,
          persona: this.config.persona,
        }),
      });

      if (!startRes.ok) throw new Error('Failed to start roleplay session');
      const startData = await startRes.json();
      this.sessionId = startData.sessionId;

      // 2. Get Ephemeral Token
      const sessionRes = await fetch(`${appConfig.API_BASE_URL}/realtime/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: this.config.userId,
          sessionId: this.sessionId,
          scenario: this.config.scenario,
          persona: this.config.persona,
        }),
      });

      if (!sessionRes.ok) throw new Error('Failed to get realtime token');
      const sessionData = await sessionRes.json();
      const ephemeralKey = sessionData.data.client_secret.value;

      // 3. Setup WebRTC
      this.config.onStatusChange('Connecting');

      this.pc = new RTCPeerConnection();

      // Setup Audio Element
      this.audioElement = document.createElement('audio');
      this.audioElement.autoplay = true;
      this.pc.ontrack = (e) => {
        if (this.audioElement) {
          this.audioElement.srcObject = e.streams[0];
        }
      };

      // Get Microphone
      this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.pc.addTrack(this.mediaStream.getTracks()[0]);

      // Setup Data Channel
      this.dc = this.pc.createDataChannel('oai-events');
      this.dc.addEventListener('open', () => {
        this.logEvent('client', 'data_channel.open');
      });

      this.dc.addEventListener('message', (e) => {
        const event = JSON.parse(e.data);
        this.logEvent('server', event.type);

        if (event.type === 'session.created') {
          this.config.onStatusChange('Connected');
          // Send session.update to setup instructions and VAD
          this.sendSessionUpdate(sessionData.data.instructions);
        } else if (event.type === 'error') {
          this.config.onStatusChange('Error');
        } else if (event.type === 'input_audio_buffer.speech_started') {
          this.config.onAudioStart();
        } else if (
          event.type === 'input_audio_buffer.speech_stopped' ||
          event.type === 'response.done'
        ) {
          this.config.onAudioStop();
        } else if (event.type === 'response.audio.delta') {
          this.config.onAudioStart(); // Ensure animation plays when AI speaks
        }
      });

      // SDP Offer/Answer
      const offer = await this.pc.createOffer();
      await this.pc.setLocalDescription(offer);

      const baseUrl = 'https://api.openai.com/v1/realtime';
      const model = 'gpt-realtime-2';
      const sdpResponse = await fetch(`${baseUrl}?model=${model}`, {
        method: 'POST',
        body: offer.sdp,
        headers: {
          Authorization: `Bearer ${ephemeralKey}`,
          'Content-Type': 'application/sdp',
        },
      });

      const answer: RTCSessionDescriptionInit = {
        type: 'answer',
        sdp: await sdpResponse.text(),
      };
      await this.pc.setRemoteDescription(answer);
    } catch (err: unknown) {
      const error = err as Error;
      console.error(error);
      this.config.onStatusChange('Error');
      this.logEvent('client', 'error', error.message);
      this.stop();
    }
  }

  private sendSessionUpdate(instructions?: string) {
    if (!this.dc || this.dc.readyState !== 'open') return;

    const event = {
      type: 'session.update',
      session: {
        type: 'realtime',
        model: 'gpt-realtime-2',
        instructions: instructions,
        output_modalities: ['audio'],
        audio: {
          input: {
            format: { type: 'audio/pcm', rate: 24000 },
            turn_detection: { type: 'server_vad' },
          },
          output: {
            format: { type: 'audio/pcm' },
            voice: 'marin',
          },
        },
      },
    };

    this.dc.send(JSON.stringify(event));
    this.logEvent('client', 'session.update');
  }

  async stop() {
    if (this.pc) {
      this.pc.close();
      this.pc = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }

    if (this.sessionId) {
      fetch(`${appConfig.API_BASE_URL}/roleplay/end`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: this.sessionId }),
      }).catch(console.error);
      this.sessionId = null;
    }

    this.config.onStatusChange('Disconnected');
    this.config.onAudioStop();
  }
}
