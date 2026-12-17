import { I18N_MAP } from '../config/i18n';
import { LanguageCode } from '../types/athlete';

let lastSpokenAt = 0;

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function hasVoiceForLanguage(language: LanguageCode): boolean {
  if (!isSpeechSupported()) return false;
  const targetPrefix = language === 'en' ? 'en' : language === 'ta' ? 'ta' : 'hi';
  const voices = window.speechSynthesis.getVoices();
  return voices.some((v) => v.lang.toLowerCase().startsWith(targetPrefix));
}

export function speakCoachingText(
  text: string,
  language: LanguageCode,
  enabled = true,
  minIntervalMs = 1300
): void {
  if (!enabled || !isSpeechSupported() || !text.trim()) return;
  const now = Date.now();
  if (now - lastSpokenAt < minIntervalMs) return;
  lastSpokenAt = now;

  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const locale = I18N_MAP[language].speechLocale;
    utter.lang = locale;

    const voices = window.speechSynthesis.getVoices();
    const prefix = language === 'en' ? 'en' : language === 'ta' ? 'ta' : 'hi';
    const match =
      voices.find((v) => v.lang.toLowerCase() === locale.toLowerCase()) ??
      voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
    if (match) {
      utter.voice = match;
    }
    utter.rate = 1.02;
    window.speechSynthesis.speak(utter);
  } catch {
    // Visible text feedback always remains active as fallback
  }
}
