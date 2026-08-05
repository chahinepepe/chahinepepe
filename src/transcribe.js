import { config } from './config.js';

/**
 * Transcribe a Telegram voice note.
 *
 * @param {ArrayBuffer|Buffer} audio  the downloaded .oga/.ogg voice file
 * @returns {Promise<string>} transcribed text
 *
 * Uses any OpenAI-compatible /audio/transcriptions endpoint. Returns null if
 * transcription isn't configured so callers can fall back gracefully.
 */
export async function transcribeVoice(audio, filename = 'voice.oga') {
  if (!config.transcription.apiKey) return null;

  const form = new FormData();
  const blob = new Blob([audio], { type: 'audio/ogg' });
  form.append('file', blob, filename);
  form.append('model', config.transcription.model);
  if (config.transcription.language) {
    form.append('language', config.transcription.language);
  }

  const res = await fetch(
    `${config.transcription.baseUrl.replace(/\/$/, '')}/audio/transcriptions`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.transcription.apiKey}` },
      body: form,
    },
  );

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Transcription failed (${res.status}): ${detail.slice(0, 300)}`);
  }

  const data = await res.json();
  return (data.text || '').trim();
}

export const transcriptionEnabled = () => Boolean(config.transcription.apiKey);
