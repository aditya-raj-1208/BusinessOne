import { audioController } from './audio-controller';

export function detectSupportedMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

export interface VoiceRecorderCallbacks {
  onAudioLevel?: (level: number) => void;
  onSilenceDetected?: () => void;
  onNoSpeechTimeout?: () => void;
  onError?: (message: string) => void;
}

export class VoiceRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private rafId: number | null = null;
  private maxTimerId: ReturnType<typeof setTimeout> | null = null;
  private silenceStart: number | null = null;
  private speechDetected = false;
  private speechFrames = 0;
  private mimeType = '';
  private keepStreamAlive = false;

  async start(
    callbacks: VoiceRecorderCallbacks,
    options: { keepStreamAlive?: boolean } = {}
  ): Promise<void> {
    this.keepStreamAlive = Boolean(options.keepStreamAlive);
    this.chunks = [];
    this.silenceStart = null;
    this.speechDetected = false;
    this.speechFrames = 0;

    const stream = await audioController.acquireStream();
    this.mimeType = detectSupportedMimeType();

    const recorderOptions: MediaRecorderOptions = this.mimeType
      ? { mimeType: this.mimeType }
      : {};
    this.mediaRecorder = new MediaRecorder(stream, recorderOptions);

    this.mediaRecorder.ondataavailable = (event: BlobEvent) => {
      if (event.data && event.data.size > 0) {
        this.chunks.push(event.data);
      }
    };

    // 1-second chunks prevent iOS memory crashes
    this.mediaRecorder.start(1000);

    const NO_SPEECH_CANCEL_MS = 5000;
    const SILENCE_DURATION_MS = 2500;
    const MAX_COMMAND_MS = 30000;

    this.maxTimerId = setTimeout(() => {
      callbacks.onSilenceDetected?.();
    }, MAX_COMMAND_MS);

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new AudioCtx();
      const source = this.audioCtx.createMediaStreamSource(stream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 512;
      source.connect(this.analyser);

      const freqData = new Uint8Array(this.analyser.frequencyBinCount);
      const sampleRate = this.audioCtx.sampleRate || 48000;
      const binHz = sampleRate / this.analyser.fftSize;
      // Human voice band: 300 Hz - 3400 Hz (ignores low-freq shop fan hum)
      const lowBin = Math.max(1, Math.floor(300 / binHz));
      const highBin = Math.min(freqData.length - 1, Math.ceil(3400 / binHz));

      let noiseFloor = 18;
      const startedAt = Date.now();

      const monitor = () => {
        if (!this.analyser || !this.mediaRecorder || this.mediaRecorder.state !== 'recording') {
          return;
        }
        this.analyser.getByteFrequencyData(freqData);
        let voiceSum = 0;
        let count = 0;
        for (let i = lowBin; i <= highBin; i++) {
          voiceSum += freqData[i];
          count++;
        }
        const voiceAvg = count > 0 ? voiceSum / count : 0;
        callbacks.onAudioLevel?.(Math.min(1, voiceAvg / 80));

        const elapsed = Date.now() - startedAt;

        // Adapt noise floor slowly during non-speech
        const isSpeakingNow = voiceAvg > Math.max(24, noiseFloor * 1.45);
        if (!isSpeakingNow) {
          noiseFloor = noiseFloor * 0.96 + voiceAvg * 0.04;
        }

        if (isSpeakingNow) {
          this.speechFrames++;
          if (this.speechFrames >= 4) {
            this.speechDetected = true;
          }
          this.silenceStart = null;
        } else if (this.speechDetected) {
          if (this.silenceStart === null) {
            this.silenceStart = Date.now();
          } else if (Date.now() - this.silenceStart >= SILENCE_DURATION_MS) {
            callbacks.onSilenceDetected?.();
            return;
          }
        } else if (elapsed >= NO_SPEECH_CANCEL_MS) {
          // Cancel if no command starts within 5 seconds
          callbacks.onNoSpeechTimeout?.();
          return;
        }

        this.rafId = requestAnimationFrame(monitor);
      };

      this.rafId = requestAnimationFrame(monitor);
    } catch {
      // Fallback: rely on maxTimer or manual stop
    }
  }

  /**
   * Stops recording and returns the Blob, or null if no speech was detected (discards empty clips locally).
   */
  async stop(discardIfSilent = true): Promise<Blob | null> {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.maxTimerId !== null) {
      clearTimeout(this.maxTimerId);
      this.maxTimerId = null;
    }

    if (this.audioCtx) {
      await this.audioCtx.close().catch(() => undefined);
      this.audioCtx = null;
      this.analyser = null;
    }

    const recorder = this.mediaRecorder;
    const hadSpeech = this.speechDetected;

    if (!recorder || recorder.state === 'inactive') {
      audioController.releaseStream(this.keepStreamAlive);
      this.mediaRecorder = null;
      if (discardIfSilent && !hadSpeech) return null;
      return new Blob(this.chunks, { type: this.mimeType || 'audio/webm' });
    }

    return new Promise<Blob | null>((resolve) => {
      recorder.onstop = () => {
        audioController.releaseStream(this.keepStreamAlive);
        this.mediaRecorder = null;
        if (discardIfSilent && !hadSpeech) {
          resolve(null);
          return;
        }
        const blob = new Blob(this.chunks, { type: this.mimeType || 'audio/webm' });
        resolve(blob.size > 0 ? blob : null);
      };
      recorder.stop();
    });
  }
}

let currentAudioSource: AudioBufferSourceNode | null = null;
let currentAudioCtx: AudioContext | null = null;

export function stopTTSPlayback(): void {
  try {
    if (currentAudioSource) {
      currentAudioSource.stop();
      currentAudioSource.disconnect();
      currentAudioSource = null;
    }
    if (currentAudioCtx) {
      void currentAudioCtx.close();
      currentAudioCtx = null;
    }
  } catch {
    // Ignore cleanup errors
  }
}

export async function playBase64Audio(base64: string): Promise<void> {
  stopTTSPlayback();

  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  currentAudioCtx = new AudioCtx();
  const audioBuffer = await currentAudioCtx.decodeAudioData(bytes.buffer);
  const source = currentAudioCtx.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(currentAudioCtx.destination);
  currentAudioSource = source;

  return new Promise<void>((resolve) => {
    source.onended = () => {
      currentAudioSource = null;
      resolve();
    };
    source.start(0);
  });
}
