import { GoogleGenAI } from '@google/genai';

export const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export const LANGUAGE_LABELS: Record<string, string> = {
  ESP: 'Spanish (Latin America)',
  ESC: 'Spanish (Spain)',
  FRA: 'French',
  DEU: 'German',
  ITA: 'Italian',
  POR: 'Portuguese (Brazil)',
  JPN: 'Japanese',
  KOR: 'Korean',
  ZHO: 'Chinese (Mandarin)',
  RUS: 'Russian',
  ARA: 'Arabic',
  ENG: 'English (US)',
  EBR: 'English (UK)',
  NLD: 'Dutch',
  SWE: 'Swedish',
  TUR: 'Turkish',
  POL: 'Polish',
  HIN: 'Hindi',
  VIE: 'Vietnamese',
};

export function resolveLanguageName(code?: string): string {
  if (!code) return 'Spanish (Latin America)';
  const upper = code.trim().toUpperCase();
  return LANGUAGE_LABELS[upper] ?? upper;
}
