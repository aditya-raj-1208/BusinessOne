import * as tf from '@tensorflow/tfjs';
import * as speechCommands from '@tensorflow-models/speech-commands';

const TRANSFER_MODEL_NAME = 'munimji-wake';
const IDB_MODEL_URL = 'indexeddb://businessone-munimji-wake';
const WAKE_LABEL = 'munimji';
const OTHER_LABEL = 'other_speech';
const NOISE_LABEL = '_background_noise_';

export type WakeSampleLabel = 'munimji' | 'other_speech' | '_background_noise_';

let baseRecognizer: speechCommands.SpeechCommandRecognizer | null = null;
let transferRecognizer: speechCommands.TransferSpeechCommandRecognizer | null = null;
let initPromise: Promise<speechCommands.TransferSpeechCommandRecognizer> | null = null;

async function getTransferRecognizer(): Promise<speechCommands.TransferSpeechCommandRecognizer> {
  if (transferRecognizer) return transferRecognizer;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    await tf.ready();
    if (!baseRecognizer) {
      baseRecognizer = speechCommands.create('BROWSER_FFT');
      await baseRecognizer.ensureModelLoaded();
    }
    try {
      transferRecognizer = baseRecognizer.createTransfer(TRANSFER_MODEL_NAME);
    } catch {
      baseRecognizer = speechCommands.create('BROWSER_FFT');
      await baseRecognizer.ensureModelLoaded();
      transferRecognizer = baseRecognizer.createTransfer(TRANSFER_MODEL_NAME);
    }
    return transferRecognizer;
  })();

  try {
    return await initPromise;
  } finally {
    initPromise = null;
  }
}

export async function hasTrainedWakeModel(): Promise<boolean> {
  try {
    const models = await tf.io.listModels();
    return Boolean(models[IDB_MODEL_URL]);
  } catch {
    return false;
  }
}

export async function loadSavedWakeModel(): Promise<boolean> {
  try {
    const exists = await hasTrainedWakeModel();
    if (!exists) return false;
    const rec = await getTransferRecognizer();
    await rec.load(IDB_MODEL_URL);
    return true;
  } catch {
    return false;
  }
}

export async function collectWakeSample(label: WakeSampleLabel): Promise<number> {
  const rec = await getTransferRecognizer();
  await rec.collectExample(label);
  const counts = rec.countExamples();
  return counts[label] ?? 0;
}

export async function getWakeSampleCounts(): Promise<{
  munimji: number;
  other: number;
  noise: number;
}> {
  try {
    const rec = await getTransferRecognizer();
    const counts = rec.countExamples();
    return {
      munimji: counts[WAKE_LABEL] ?? 0,
      other: counts[OTHER_LABEL] ?? 0,
      noise: counts[NOISE_LABEL] ?? 0,
    };
  } catch {
    return { munimji: 0, other: 0, noise: 0 };
  }
}

export async function trainAndSaveWakeModel(): Promise<void> {
  const rec = await getTransferRecognizer();
  await rec.train({
    epochs: 35,
    callback: {
      onEpochEnd: () => undefined,
    },
  });
  await rec.save(IDB_MODEL_URL);
}

export async function clearSavedWakeModel(): Promise<void> {
  try {
    await tf.io.removeModel(IDB_MODEL_URL);
  } catch {
    // Ignore if not saved
  }
  if (transferRecognizer) {
    try {
      transferRecognizer.clearExamples();
    } catch {
      // Ignore
    }
    transferRecognizer = null;
  }
  baseRecognizer = null;
  initPromise = null;
}

export async function startLocalWakeListening(
  onWakeDetected: () => void
): Promise<() => Promise<void>> {
  const rec = await getTransferRecognizer();
  const labels = rec.wordLabels();
  const wakeIndex = labels.indexOf(WAKE_LABEL);
  if (wakeIndex === -1) {
    throw new Error('Wake model not trained yet');
  }

  let lastTriggerMs = 0;
  const DEBOUNCE_MS = 2800;

  await rec.listen(
    async (result) => {
      const scores = result.scores as Float32Array;
      const wakeScore = scores[wakeIndex] ?? 0;

      let maxOtherScore = 0;
      for (let i = 0; i < scores.length; i++) {
        if (i !== wakeIndex && scores[i] > maxOtherScore) {
          maxOtherScore = scores[i];
        }
      }

      // Require high confidence (>= 0.92) AND clear margin over other speech/noise
      if (wakeScore >= 0.92 && wakeScore - maxOtherScore >= 0.4) {
        const now = Date.now();
        if (now - lastTriggerMs >= DEBOUNCE_MS) {
          lastTriggerMs = now;
          onWakeDetected();
        }
      }
    },
    {
      probabilityThreshold: 0.9,
      overlapFactor: 0.5,
      includeSpectrogram: false,
    }
  );

  return async () => {
    try {
      if (rec.isListening()) {
        await rec.stopListening();
      }
    } catch {
      // Ignore stop errors
    }
  };
}
