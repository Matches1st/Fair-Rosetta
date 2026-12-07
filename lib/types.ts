export type GeminiVoiceName = 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';

export interface ActivityCard {
  index: number;
  text: string;
  hasMicActive: boolean;
  canSkip: boolean;
  cardSelector: string;
  textSelector: string;
  micIconSelector: string;
  audioIconSelector: string;
}

export interface CourseSnapshot {
  sourceName: string;
  courseId: string;
  pathId: string;
  languageCode: string;
  languageName: string;
  strictSpeechGrading: boolean;
  sonicVersion: string;
  scorePercent: number | null;
  correctCount: number | null;
  incorrectCount: number | null;
  skippedCount: number | null;
  totalCount: number | null;
  currentStep: number | null;
  activities: ActivityCard[];
}

export interface TtsClip {
  key: string;
  text: string;
  languageCode: string;
  voiceName: GeminiVoiceName;
  stylePrompt: string;
  status: 'idle' | 'generating' | 'ready' | 'error';
  audioBase64?: string;
  mimeType?: string;
  sampleRate?: number;
  durationSec?: number;
  error?: string;
}

export interface AutomationConfig {
  apiBaseUrl: string;
  voiceName: GeminiVoiceName;
  stylePrompt: string;
  preSpeakDelayMs: number;
  interStepDelayMs: number;
  autoClickMic: boolean;
  preFetchAllVisible: boolean;
  monitorInSpeakers: boolean;
  injectIdleFloor: boolean;
  autoAdvance: boolean;
  autoType: boolean;
}

export interface SimulatorLogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'success' | 'warn' | 'error';
  message: string;
  detail?: string;
}
