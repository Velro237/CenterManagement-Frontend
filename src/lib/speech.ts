import * as Speech from 'expo-speech';
import { useCallback, useRef, useState } from 'react';
import { Platform } from 'react-native';

/** BCP-47 locale for TTS / speech recognition per course language. */
export const SPEECH_LOCALES: Record<string, string> = {
  de: 'de-DE', en: 'en-GB', fr: 'fr-FR', es: 'es-ES', it: 'it-IT', pt: 'pt-PT', ar: 'ar-SA', ru: 'ru-RU', zh: 'zh-CN', ja: 'ja-JP', ko: 'ko-KR',
};
export const speechLocale = (language: string | null | undefined) => SPEECH_LOCALES[language ?? 'de'] ?? 'de-DE';

/** Speak text in the course language on the device (TTS). */
export function speak(text: string, language: string | null | undefined = 'de', rate = 0.9) {
  Speech.stop();
  Speech.speak(text, { language: speechLocale(language), rate });
}

/** Speak German text on the device (TTS). */
export function speakGerman(text: string, rate = 0.9) {
  speak(text, 'de', rate);
}

export function stopSpeaking() {
  Speech.stop();
}

interface RecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start: () => void;
  stop: () => void;
}

function recognitionCtor(): (new () => RecognitionLike) | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: new () => RecognitionLike; webkitSpeechRecognition?: new () => RecognitionLike };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/**
 * On-device speech-to-text. Web: Web Speech API (Chrome/Edge/Safari). Where it is not available
 * (native builds without a recognition module, Firefox) `supported` is false and the UI offers typing instead.
 */
export function useSpeechToText(onFinal: (text: string) => void, language: string | null | undefined = 'de') {
  const [supported] = useState(() => recognitionCtor() !== null);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<RecognitionLike | null>(null);

  const start = useCallback(() => {
    const Ctor = recognitionCtor();
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = speechLocale(language);
    r.interimResults = false;
    r.continuous = false;
    r.onresult = (e) => {
      const text = Array.from(e.results)
        .map((x) => x[0]?.transcript ?? '')
        .join(' ')
        .trim();
      if (text) onFinal(text);
    };
    r.onerror = (e) => setError(e.error);
    r.onend = () => setListening(false);
    rec.current = r;
    setError(null);
    setListening(true);
    r.start();
  }, [onFinal, language]);

  const stop = useCallback(() => {
    rec.current?.stop();
    setListening(false);
  }, []);

  return { supported, listening, error, start, stop };
}
