'use client';

import { RotateCcw } from 'lucide-react';
import { AutomationConfig, GeminiVoiceName } from '@/lib/types';

interface ConfigSidebarProps {
  config: AutomationConfig;
  languageName: string;
  onChange: (next: AutomationConfig) => void;
  onReset: () => void;
}

const VOICE_OPTIONS: { value: GeminiVoiceName; label: string; tone: string }[] = [
  { value: 'Kore', label: 'Kore', tone: 'Clear, balanced' },
  { value: 'Puck', label: 'Puck', tone: 'Upbeat, crisp' },
  { value: 'Charon', label: 'Charon', tone: 'Deep, steady' },
  { value: 'Fenrir', label: 'Fenrir', tone: 'Warm, resonant' },
  { value: 'Zephyr', label: 'Zephyr', tone: 'Bright, articulate' },
];

export default function ConfigSidebar({
  config,
  languageName,
  onChange,
  onReset,
}: ConfigSidebarProps) {
  const update = <K extends keyof AutomationConfig>(
    key: K,
    value: AutomationConfig[K]
  ) => {
    onChange({ ...config, [key]: value });
  };

  return (
    <aside className="w-full lg:w-[272px] shrink-0 bg-white border border-slate-200 rounded-lg p-5 h-fit">
      <div className="flex items-center justify-between pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Automation Settings
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">{languageName}</p>
        </div>
        <button
          type="button"
          onClick={onReset}
          title="Reset default settings"
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded px-1.5 py-1"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <label
            htmlFor="api-base-url"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            TTS Server Origin
          </label>
          <input
            id="api-base-url"
            type="url"
            value={config.apiBaseUrl}
            onChange={(e) => update('apiBaseUrl', e.target.value)}
            placeholder="https://your-app-url"
            className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600"
          />
          <p className="text-[11px] text-slate-500 mt-1">
            Called cross-origin by the browser script at{' '}
            <code className="font-mono text-slate-700">/api/tts</code>.
          </p>
        </div>

        <div>
          <label
            htmlFor="voice-select"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Gemini TTS Voice
          </label>
          <select
            id="voice-select"
            value={config.voiceName}
            onChange={(e) =>
              update('voiceName', e.target.value as GeminiVoiceName)
            }
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600"
          >
            {VOICE_OPTIONS.map((v) => (
              <option key={v.value} value={v.value}>
                {v.label} — {v.tone}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="style-prompt"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Pronunciation Style Directive
          </label>
          <textarea
            id="style-prompt"
            rows={2}
            value={config.stylePrompt}
            onChange={(e) => update('stylePrompt', e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600 resize-none"
          />
        </div>

        <div className="pt-2 border-t border-slate-100 space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="pre-speak-delay"
                className="text-xs font-medium text-slate-700"
              >
                Pre-Speak Delay
              </label>
              <span className="text-xs font-mono tabular-nums text-slate-600">
                {config.preSpeakDelayMs} ms
              </span>
            </div>
            <input
              id="pre-speak-delay"
              type="range"
              min={0}
              max={2000}
              step={100}
              value={config.preSpeakDelayMs}
              onChange={(e) =>
                update('preSpeakDelayMs', Number(e.target.value))
              }
              className="w-full accent-blue-600"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="inter-step-delay"
                className="text-xs font-medium text-slate-700"
              >
                Step Cooldown
              </label>
              <span className="text-xs font-mono tabular-nums text-slate-600">
                {config.interStepDelayMs} ms
              </span>
            </div>
            <input
              id="inter-step-delay"
              type="range"
              min={300}
              max={3000}
              step={100}
              value={config.interStepDelayMs}
              onChange={(e) =>
                update('interStepDelayMs', Number(e.target.value))
              }
              className="w-full accent-blue-600"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 space-y-2.5">
          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={config.preFetchAllVisible}
              onChange={(e) => update('preFetchAllVisible', e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            <span className="text-xs text-slate-700 leading-snug">
              Pre-fetch TTS for all visible cards
            </span>
          </label>

          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={config.autoClickMic}
              onChange={(e) => update('autoClickMic', e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            <span className="text-xs text-slate-700 leading-snug">
              Auto-trigger mic icon on prompt
            </span>
          </label>

          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={config.injectIdleFloor}
              onChange={(e) => update('injectIdleFloor', e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            <span className="text-xs text-slate-700 leading-snug">
              Maintain subtle idle mic floor
            </span>
          </label>

          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={config.monitorInSpeakers}
              onChange={(e) => update('monitorInSpeakers', e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            <span className="text-xs text-slate-700 leading-snug">
              Monitor injected audio in speakers
            </span>
          </label>

          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={config.autoAdvance}
              onChange={(e) => update('autoAdvance', e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            <span className="text-xs text-slate-700 leading-snug">
              Start automation automatically
            </span>
          </label>

          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={config.autoType}
              onChange={(e) => update('autoType', e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            <span className="text-xs text-slate-700 leading-snug">
              Auto-type typing sections (fast)
            </span>
          </label>
        </div>
      </div>
    </aside>
  );
}
