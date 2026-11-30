import { config } from './config';
import { playBase64Audio } from './voice';

interface SarvamSTTResponse {
  transcript?: string;
}

interface SarvamTTSResponse {
  audios?: string[];
}

export async function speechToText(audioBlob: Blob): Promise<string> {
  if (!config.isSarvamConfigured) {
    throw new Error('Sarvam API key not configured');
  }

  const ext = audioBlob.type.includes('mp4') ? 'mp4' : 'webm';
  const formData = new FormData();
  const uploadType = audioBlob.type.split(';')[0].trim() || 'audio/webm';
  const uploadBlob = audioBlob.slice(0, audioBlob.size, uploadType);
  formData.append('file', uploadBlob, `recording.${ext}`);
  formData.append('language_code', 'hi-IN');
  formData.append('model', 'saaras:v4');
  formData.append('mode', 'codemix');

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch('https://api.sarvam.ai/speech-to-text', {
      method: 'POST',
      headers: {
        'api-subscription-key': config.sarvamApiKey,
      },
      signal: controller.signal,
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Sarvam STT failed (${response.status})`);
    }

    const data = (await response.json()) as SarvamSTTResponse;
    return data.transcript?.trim() ?? '';
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function speakText(text: string): Promise<void> {
  if (!config.isSarvamConfigured || !text.trim()) {
    return;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch('https://api.sarvam.ai/text-to-speech', {
      method: 'POST',
      headers: {
        'api-subscription-key': config.sarvamApiKey,
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
      body: JSON.stringify({
        text: text.slice(0, 2400),
        language_code: 'hi-IN',
        model: 'bulbul:v3',
        speaker: 'shubh',
        pace: 1.0,
        speech_sample_rate: 22050,
        output_audio_codec: 'wav',
      }),
    });

    if (!response.ok) return;

    const data = (await response.json()) as SarvamTTSResponse;
    const base64Audio = data.audios?.[0];
    if (base64Audio) {
      await playBase64Audio(base64Audio);
    }
  } catch {
    // TTS failure should never block the workflow
  } finally {
    clearTimeout(timeoutId);
  }
}
