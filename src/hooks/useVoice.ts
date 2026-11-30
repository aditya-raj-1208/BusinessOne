import { useCallback, useRef, useState } from 'react';
import { audioController } from '../lib/audio-controller';
import { config } from '../lib/config';
import { speechToText, speakText } from '../lib/sarvam';
import { stopTTSPlayback, VoiceRecorder } from '../lib/voice';
import type { VoiceState } from '../types';

export function useVoice(
  onTranscriptReady: (transcript: string) => Promise<void>,
  keepStreamAlive = false
) {
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [audioLevel, setAudioLevel] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recorderRef = useRef<VoiceRecorder | null>(null);
  const isStoppingRef = useRef(false);

  const cancelSilentRecording = useCallback(async () => {
    if (isStoppingRef.current || !recorderRef.current) return;
    isStoppingRef.current = true;
    setAudioLevel(0);
    try {
      await recorderRef.current.stop(true);
      recorderRef.current = null;
      setVoiceError('Koi awaaz nahi sunai di (cancelled locally — 0 Sarvam credits used)');
    } finally {
      setVoiceState('idle');
      isStoppingRef.current = false;
    }
  }, []);

  const stopRecordingAndProcess = useCallback(async () => {
    if (isStoppingRef.current || !recorderRef.current) return;
    isStoppingRef.current = true;
    setVoiceState('processing');
    setAudioLevel(0);

    try {
      const audioBlob = await recorderRef.current.stop(true);
      recorderRef.current = null;

      if (!audioBlob) {
        // Empty/silent clip discarded locally — 0 Sarvam requests
        setVoiceError('Empty audio discarded locally');
        setVoiceState('idle');
        return;
      }

      if (!config.isSarvamConfigured) {
        setVoiceError('Voice unavailable (no Sarvam key) — type your command below');
        setVoiceState('idle');
        return;
      }

      const text = await speechToText(audioBlob);
      if (!text) {
        setVoiceError('Awaaz sunai nahi di. Dobara bolein ya type karein.');
        setVoiceState('idle');
        return;
      }

      setTranscript(text);
      await onTranscriptReady(text);
    } catch {
      setVoiceError('Voice unavailable — please type your command');
      setVoiceState('idle');
    } finally {
      isStoppingRef.current = false;
    }
  }, [onTranscriptReady]);

  const startListening = useCallback(
    async (playChime = false) => {
      stopTTSPlayback();
      setVoiceError(null);

      if (!config.isSarvamConfigured) {
        setVoiceError('Voice STT requires Sarvam API key — use text input below');
        return;
      }

      try {
        if (playChime) {
          await audioController.playReadyChime();
        }
        const recorder = new VoiceRecorder();
        recorderRef.current = recorder;
        setVoiceState('listening');
        await recorder.start(
          {
            onAudioLevel: (lvl) => setAudioLevel(lvl),
            onSilenceDetected: () => {
              void stopRecordingAndProcess();
            },
            onNoSpeechTimeout: () => {
              void cancelSilentRecording();
            },
            onError: (msg) => {
              setVoiceError(msg);
              setVoiceState('idle');
            },
          },
          { keepStreamAlive }
        );
      } catch {
        setVoiceError('Mic permission denied or unavailable. Type your command below.');
        setVoiceState('idle');
        recorderRef.current = null;
      }
    },
    [keepStreamAlive, stopRecordingAndProcess, cancelSilentRecording]
  );

  const toggleMic = useCallback(async () => {
    if (voiceState === 'listening') {
      await stopRecordingAndProcess();
    } else {
      await startListening(false);
    }
  }, [voiceState, startListening, stopRecordingAndProcess]);

  const submitText = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      stopTTSPlayback();
      setVoiceError(null);
      setTranscript(trimmed);
      setVoiceState('processing');
      try {
        await onTranscriptReady(trimmed);
      } catch {
        setVoiceState('idle');
      }
    },
    [onTranscriptReady]
  );

  const speak = useCallback(async (text: string) => {
    if (!config.isSarvamConfigured || !text.trim()) return;
    setVoiceState((prev) => (prev === 'idle' ? 'speaking' : prev));
    try {
      await speakText(text);
    } finally {
      setVoiceState((prev) => (prev === 'speaking' ? 'idle' : prev));
    }
  }, []);

  return {
    voiceState,
    setVoiceState,
    audioLevel,
    transcript,
    setTranscript,
    voiceError,
    setVoiceError,
    startListening,
    toggleMic,
    submitText,
    speak,
  };
}
