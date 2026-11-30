/**
 * Shared AudioController keeps a single MediaStream open while hands-free mode is active,
 * preventing dropped command beginnings and mic hardware lock races.
 */
class AudioController {
  private stream: MediaStream | null = null;
  private activeUsers = 0;

  async acquireStream(): Promise<MediaStream> {
    if (this.stream) {
      const hasLiveTrack = this.stream.getAudioTracks().some((t) => t.readyState === 'live');
      if (hasLiveTrack) {
        this.activeUsers++;
        return this.stream;
      }
      this.forceRelease();
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Microphone not supported in this browser');
    }

    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    this.activeUsers = 1;
    return this.stream;
  }

  releaseStream(keepAlive = false): void {
    this.activeUsers = Math.max(0, this.activeUsers - 1);
    if (!keepAlive && this.activeUsers === 0) {
      this.forceRelease();
    }
  }

  forceRelease(): void {
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }
    this.activeUsers = 0;
  }

  getExistingStream(): MediaStream | null {
    if (!this.stream) return null;
    const live = this.stream.getAudioTracks().some((t) => t.readyState === 'live');
    return live ? this.stream : null;
  }

  /**
   * Short two-tone chime played when "Munimji" wake word is detected.
   */
  async playReadyChime(): Promise<void> {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.setValueAtTime(1174.66, now + 0.09);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.23);

      await new Promise<void>((resolve) => {
        setTimeout(() => {
          void ctx.close().catch(() => undefined);
          resolve();
        }, 240);
      });
    } catch {
      // Audio chime is non-critical
    }
  }
}

export const audioController = new AudioController();
