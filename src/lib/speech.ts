import * as Speech from 'expo-speech';
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import { useCallback, useRef, useState } from 'react';
import { Platform } from 'react-native';

/** BCP-47 locale for TTS / speech recognition per course language. */
export const SPEECH_LOCALES: Record<string, string> = {
  de: 'de-DE',
  en: 'en-GB',
  fr: 'fr-FR',
  es: 'es-ES',
  it: 'it-IT',
  pt: 'pt-PT',
  ar: 'ar-SA',
  ru: 'ru-RU',
  zh: 'zh-CN',
  ja: 'ja-JP',
  ko: 'ko-KR',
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

/** Native recognition (expo-speech-recognition, P2-13); false in Expo Go or on devices without a recognition service. */
export function nativeRecognitionAvailable(): boolean {
  if (Platform.OS === 'web') return false;
  try {
    return ExpoSpeechRecognitionModule.isRecognitionAvailable();
  } catch {
    return false;
  }
}

/**
 * Speech-to-text. Web: Web Speech API (Chrome/Edge/Safari). Android/iOS: expo-speech-recognition (on-device where the
 * phone offers it, which also works offline on most Android phones). Where neither is available (Firefox, Expo Go)
 * `supported` is false and the UI offers typing instead.
 */
export function useSpeechToText(onFinal: (text: string) => void, language: string | null | undefined = 'de') {
  const [supported] = useState(() => recognitionCtor() !== null || nativeRecognitionAvailable());
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<RecognitionLike | null>(null);
  const subs = useRef<{ remove: () => void }[]>([]);

  const cleanup = useCallback(() => {
    subs.current.forEach((x) => x.remove());
    subs.current = [];
  }, []);

  const startNative = useCallback(async () => {
    const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!perm.granted) {
      setError('not-allowed');
      return;
    }
    cleanup();
    subs.current = [
      ExpoSpeechRecognitionModule.addListener('result', (e) => {
        if (!e.isFinal) return;
        const text = (e.results[0]?.transcript ?? '').trim();
        if (text) onFinal(text);
      }),
      ExpoSpeechRecognitionModule.addListener('error', (e) => setError(e.error)),
      ExpoSpeechRecognitionModule.addListener('end', () => {
        setListening(false);
        cleanup();
      }),
    ];
    setError(null);
    setListening(true);
    ExpoSpeechRecognitionModule.start({ lang: speechLocale(language), interimResults: false, continuous: false, requiresOnDeviceRecognition: false });
  }, [onFinal, language, cleanup]);

  const start = useCallback(() => {
    const Ctor = recognitionCtor();
    if (!Ctor) {
      if (nativeRecognitionAvailable()) void startNative();
      return;
    }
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
  }, [onFinal, language, startNative]);

  const stop = useCallback(() => {
    if (rec.current) rec.current.stop();
    else if (nativeRecognitionAvailable()) ExpoSpeechRecognitionModule.stop();
    setListening(false);
  }, []);

  return { supported, listening, error, start, stop };
}
