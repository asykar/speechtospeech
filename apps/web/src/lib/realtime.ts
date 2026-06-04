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

/**
 * Class client utama untuk mengelola koneksi WebRTC ke OpenAI Realtime API.
 * Menangani siklus hidup session dari sisi client, pertukaran deskripsi sesi (SDP),
 * pengambilan media suara dari microphone, data channel, dan pemutaran audio balasan.
 */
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

  /**
   * Helper internal untuk mencatat log aktivitas client/server ke list events di UI.
   *
   * @param source - Sumber event ('client' atau 'server').
   * @param type - Tipe event (nama event).
   * @param data - Payload tambahan opsional.
   */
  private logEvent(source: 'client' | 'server', type: string, data?: unknown) {
    this.config.onEvent({
      time: new Date().toLocaleTimeString(),
      source,
      type,
      data,
    });
  }

  /**
   * Memulai session roleplay dan koneksi WebRTC.
   * Langkah:
   * 1. Memanggil backend untuk mencatat awal session di database.
   * 2. Meminta ephemeral key dari backend.
   * 3. Menginisialisasi RTCPeerConnection dan element audio.
   * 4. Meminta akses microphone dan menambahkan track ke koneksi peer.
   * 5. Membuat Data Channel untuk mendengarkan event dari server OpenAI.
   * 6. Membuat SDP offer, mengirimnya ke OpenAI, dan memasang SDP answer.
   *
   * @throws Error jika langkah database, perolehan token, akses mic, atau pertukaran SDP gagal.
   * @sideeffect Membuka microphone browser, mengirim data awal, dan mengubah status UI.
   */
  async start() {
    try {
      console.log('RealtimeClient starting (GA v2)...');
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
      const ephemeralKey = sessionData.client_secret?.value ?? sessionData.value;
      if (!ephemeralKey) throw new Error('Ephemeral token is missing from response');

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

      // Get Microphone with advanced noise and echo cancellation
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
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
          // Instructions are already pre-set on token generation,
          // but send update safely if available in response
          const instructions = sessionData.client_secret?.instructions ?? sessionData.instructions;
          if (instructions) {
            this.sendSessionUpdate(instructions);
          }
        } else if (event.type === 'error') {
          // Ketika terjadi error dari sisi server OpenAI, hentikan session secara bersih
          // dan set status akhir di UI menjadi 'Error' agar user bisa mencoba kembali.
          console.error('Server error event received:', event);
          this.stop('Error');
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

      const baseUrl = 'https://api.openai.com/v1/realtime/calls';
      console.log('Sending SDP offer to:', baseUrl);
      const sdpResponse = await fetch(baseUrl, {
        method: 'POST',
        body: offer.sdp,
        headers: {
          Authorization: `Bearer ${ephemeralKey}`,
          'Content-Type': 'application/sdp',
        },
      });

      const sdpText = await sdpResponse.text();
      console.log('SDP Response Status:', sdpResponse.status);
      console.log('SDP Response Text:', sdpText);

      if (!sdpResponse.ok) {
        throw new Error(`SDP exchange failed with status ${sdpResponse.status}: ${sdpText}`);
      }

      const answer: RTCSessionDescriptionInit = {
        type: 'answer',
        sdp: sdpText,
      };
      await this.pc.setRemoteDescription(answer);
    } catch (err: unknown) {
      const error = err as Error;
      console.error(error);
      this.logEvent('client', 'error', error.message);
      await this.stop('Error');
    }
  }

  /**
   * Mengirimkan update konfigurasi session (seperti instruksi prompt baru) melalui Data Channel.
   * Dipanggil secara otomatis saat koneksi channel berhasil dibuka (session.created).
   *
   * @param instructions - String prompt instruksi baru untuk model AI.
   * @sideeffect Mengirimkan stringified JSON event session.update melalui WebRTC Data Channel.
   */
  private sendSessionUpdate(instructions?: string) {
    if (!this.dc || this.dc.readyState !== 'open') return;

    const event = {
      type: 'session.update',
      session: {
        type: 'realtime',
        instructions: instructions,
      },
    };

    this.dc.send(JSON.stringify(event));
    this.logEvent('client', 'session.update');
  }

  /**
   * Menghentikan session secara bersih dan membebaskan semua resource hardware.
   * Langkah:
   * 1. Menutup koneksi RTCPeerConnection.
   * 2. Menghentikan semua audio track dari microphone.
   * 3. Memanggil backend untuk memperbarui status session di database menjadi 'ended'.
   * 4. Mengubah status UI ke status akhir (default: 'Disconnected').
   *
   * @param finalStatus - Status akhir yang akan dipasang di UI (misalnya 'Disconnected' atau 'Error').
   * @sideeffect Menutup microphone dan koneksi data, serta mengirim request HTTP POST ke backend.
   */
  async stop(finalStatus: RealtimeStatus = 'Disconnected') {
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

    this.config.onStatusChange(finalStatus);
    this.config.onAudioStop();
  }
}
