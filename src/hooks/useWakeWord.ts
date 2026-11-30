import { useCallback, useEffect, useRef, useState } from 'react';
import { audioController } from '../lib/audio-controller';
import {
  clearSavedWakeModel,
  collectWakeSample,
  getWakeSampleCounts,
  loadSavedWakeModel,
  startLocalWakeListening,
  trainAndSaveWakeModel,
  type WakeSampleLabel,
} from '../lib/wakeword-tfjs';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function isFirefoxBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /firefox/i.test(navigator.userAgent);
}

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  if (isFirefoxBrowser()) return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

const WAKE_WORDS = [
  'munimji',
  'munim ji',
  'munim',
  'moneem',
  'monim',
  'मुनीमजी',
  'मुनीम जी',
  'मुनीम',
  'मुनिमजी',
  'मुनिम जी',
  'मुनिम',
  'मनीमजी',
  'मनीम जी',
  'मनीम',
];

function containsWakeWord(text: string): boolean {
  const lower = text.toLowerCase().replace(/[.,!?।]/g, ' ').trim();
  return WAKE_WORDS.some((w) => lower.includes(w));
}

export type WakeMode = 'tfjs-local' | 'browser-speech' | 'needs-training';

interface UseWakeWordOptions {
  enabled: boolean;
  paused: boolean;
  onWakeWordDetected: () => void;
}

export function useWakeWord({
  enabled,
  paused,
  onWakeWordDetected,
}: UseWakeWordOptions) {
  const [modelTrained, setModelTrained] = useState(false);
  const [isTraining, setIsTraining] = useState(false);
  const [isCollecting, setIsCollecting] = useState(false);
  const [sampleCounts, setSampleCounts] = useState<{
    munimji: number;
    other: number;
    noise: number;
  }>({
    munimji: 0,
    other: 0,
    noise: 0,
  });
  const [isListeningForWake, setIsListeningForWake] = useState(false);
  const [lastHeard, setLastHeard] = useState('');
  const [wakeError, setWakeError] = useState<string | null>(null);
  const [trainStatus, setTrainStatus] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const tfjsStopRef = useRef<(() => Promise<void>) | null>(null);
  const onWakeRef = useRef(onWakeWordDetected);
  onWakeRef.current = onWakeWordDetected;

  const hasBrowserSpeech = getSpeechRecognitionCtor() !== null;
  const wakeMode: WakeMode = modelTrained
    ? 'tfjs-local'
    : hasBrowserSpeech
    ? 'browser-speech'
    : 'needs-training';

  // Check IndexedDB for saved local TFJS wake model on mount
  useEffect(() => {
    void loadSavedWakeModel().then((loaded) => {
      setModelTrained(loaded);
    });
  }, []);

  // Release shared mic stream when hands-free mode is turned off
  useEffect(() => {
    if (!enabled) {
      audioController.forceRelease();
    }
  }, [enabled]);

  // Active listening loop (prefers 100% on-device TFJS model if trained)
  useEffect(() => {
    if (!enabled || paused) {
      if (tfjsStopRef.current) {
        void tfjsStopRef.current();
        tfjsStopRef.current = null;
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore
        }
        recognitionRef.current = null;
      }
      setIsListeningForWake(false);
      return;
    }

    let cancelled = false;

    if (modelTrained) {
      void (async () => {
        try {
          setWakeError(null);
          const stopFn = await startLocalWakeListening(() => {
            if (!cancelled) {
              onWakeRef.current();
            }
          });
          if (cancelled) {
            await stopFn();
            return;
          }
          tfjsStopRef.current = stopFn;
          setIsListeningForWake(true);
        } catch (err) {
          setWakeError(err instanceof Error ? err.message : 'Local wake-word failed');
          setIsListeningForWake(false);
        }
      })();

      return () => {
        cancelled = true;
        if (tfjsStopRef.current) {
          void tfjsStopRef.current();
          tfjsStopRef.current = null;
        }
        setIsListeningForWake(false);
      };
    }

    // Fallback to Chrome/Edge SpeechRecognition if TFJS model not trained yet
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setIsListeningForWake(false);
      return;
    }

    let restartTimer: ReturnType<typeof setTimeout> | null = null;
    let wakeDelayTimer: ReturnType<typeof setTimeout> | null = null;
    let cooldownUntil = 0;

    const startRecognition = () => {
      if (cancelled) return;
      try {
        const rec = new Ctor();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = 'hi-IN';

        rec.onresult = (event) => {
          if (Date.now() < cooldownUntil) return;
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i]?.[0]?.transcript ?? '';
            if (transcript.trim()) {
              setLastHeard(transcript.trim());
            }
            if (containsWakeWord(transcript)) {
              cooldownUntil = Date.now() + 2500;
              setWakeError(null);
              try {
                rec.abort();
              } catch {
                // Ignore
              }
              recognitionRef.current = null;
              setIsListeningForWake(false);
              wakeDelayTimer = setTimeout(() => {
                if (!cancelled) onWakeRef.current();
              }, 150);
              return;
            }
          }
        };

        rec.onerror = (ev) => {
          if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
            setWakeError('Mic permission blocked');
            cancelled = true;
            setIsListeningForWake(false);
          } else if (ev.error && ev.error !== 'no-speech' && ev.error !== 'aborted') {
            setWakeError(`Wake-word error: ${ev.error}`);
          }
        };

        rec.onend = () => {
          setIsListeningForWake(false);
          if (!cancelled) {
            restartTimer = setTimeout(startRecognition, 350);
          }
        };

        recognitionRef.current = rec;
        rec.start();
        setWakeError(null);
        setIsListeningForWake(true);
      } catch (err) {
        setWakeError(err instanceof Error ? err.message : 'Wake-word start failed');
        setIsListeningForWake(false);
      }
    };

    startRecognition();

    return () => {
      cancelled = true;
      if (restartTimer) clearTimeout(restartTimer);
      if (wakeDelayTimer) clearTimeout(wakeDelayTimer);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore
        }
        recognitionRef.current = null;
      }
      setIsListeningForWake(false);
    };
  }, [enabled, paused, modelTrained]);

  const recordSample = useCallback(async (label: WakeSampleLabel) => {
    setIsCollecting(true);
    setWakeError(null);
    setTrainStatus(
      label === 'munimji'
        ? '🎙️ Loading model & recording 1s... Say "Munimji"!'
        : label === 'other_speech'
        ? '🗣️ Recording 1s... Say any OTHER word (e.g. "Switch", "Hello")!'
        : '🔇 Recording 1s of silent shop background noise...'
    );
    try {
      await collectWakeSample(label);
      const counts = await getWakeSampleCounts();
      setSampleCounts(counts);
      setTrainStatus(
        label === 'munimji'
          ? `✅ Saved "Munimji" (${counts.munimji}/4)`
          : label === 'other_speech'
          ? `✅ Saved Other Word (${counts.other}/3)`
          : `✅ Saved Noise (${counts.noise}/2)`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sample recording failed';
      setWakeError(`Could not record sample: ${msg}`);
      setTrainStatus(null);
    } finally {
      setIsCollecting(false);
    }
  }, []);

  const trainModel = useCallback(async () => {
    setIsTraining(true);
    setWakeError(null);
    setTrainStatus('⚡ Training local model...');
    try {
      await trainAndSaveWakeModel();
      setModelTrained(true);
      setTrainStatus('✅ Local "Munimji" model ready!');
    } catch (err) {
      setWakeError(err instanceof Error ? err.message : 'Training failed');
      setTrainStatus(null);
    } finally {
      setIsTraining(false);
    }
  }, []);

  const resetModel = useCallback(async () => {
    await clearSavedWakeModel();
    setModelTrained(false);
    setSampleCounts({ munimji: 0, other: 0, noise: 0 });
  }, []);

  return {
    isSupported: true,
    wakeMode,
    modelTrained,
    isTraining,
    isCollecting,
    sampleCounts,
    isListeningForWake,
    lastHeard,
    wakeError,
    trainStatus,
    recordSample,
    trainModel,
    resetModel,
  };
}
