'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  ChevronDown,
  ChevronRight,
  Download,
  FileArchive,
  FolderOpen,
  Loader2,
  MousePointerClick,
  Puzzle,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import { AutomationConfig, GeminiVoiceName } from '@/lib/types';
import { FAIR_ROSETTA_VERSION } from '@/lib/version';

interface InstallGuideViewProps {
  config: AutomationConfig;
  languageName: string;
  onChangeConfig: (next: AutomationConfig) => void;
  onResetConfig: () => void;
  onDownloadBundle: () => void;
  bundleDownloading: boolean;
  onOpenDiagram: () => void;
  onOpenManual: () => void;
}

const VOICE_OPTIONS: { value: GeminiVoiceName; label: string; tone: string }[] = [
  { value: 'Kore', label: 'Kore', tone: 'Clear, balanced' },
  { value: 'Puck', label: 'Puck', tone: 'Upbeat, crisp' },
  { value: 'Charon', label: 'Charon', tone: 'Deep, steady' },
  { value: 'Fenrir', label: 'Fenrir', tone: 'Warm, resonant' },
  { value: 'Zephyr', label: 'Zephyr', tone: 'Bright, articulate' },
];

export default function InstallGuideView({
  config,
  languageName,
  onChangeConfig,
  onResetConfig,
  onDownloadBundle,
  bundleDownloading,
  onOpenDiagram,
  onOpenManual,
}: InstallGuideViewProps) {
  const [osTab, setOsTab] = useState<'windows' | 'mac' | 'linux'>('windows');
  const [showVoiceSettings, setShowVoiceSettings] = useState(false);

  const update = <K extends keyof AutomationConfig>(
    key: K,
    value: AutomationConfig[K]
  ) => {
    onChangeConfig({ ...config, [key]: value });
  };

  return (
    <div className="space-y-8">
      {/* Hero Download Panel */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>Chrome &amp; Edge Extension</span>
              <span aria-hidden="true">·</span>
              <span>1-Click Portable Launcher</span>
              <span aria-hidden="true">·</span>
              <span>Windows, macOS &amp; Linux</span>
            </div>

            <div className="flex items-center gap-3.5">
              <Image
                src="/assets/aistudio/Fair_Rosetta_Logo_116e3662.png"
                alt="Fair Rosetta logo"
                width={44}
                height={44}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-full object-cover shrink-0 border border-slate-200"
              />
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 text-balance">
                Download &amp; Install Fair Rosetta
              </h1>
            </div>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Grab the zip bundle below, extract the folder, and either double-click the launcher script or load the{' '}
              <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded text-slate-800">
                extension
              </code>{' '}
              folder straight into your browser.
            </p>
          </div>

          <div className="flex flex-col items-stretch sm:items-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onDownloadBundle}
              disabled={bundleDownloading}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 active:bg-blue-800 disabled:opacity-60 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              {bundleDownloading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Building fair-rosetta-bundle.zip...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Download fair-rosetta-bundle.zip</span>
                </>
              )}
            </button>
            <div className="text-xs text-slate-500 text-center sm:text-right">
              <span className="font-mono font-medium text-slate-700">v{FAIR_ROSETTA_VERSION}</span>
              <span aria-hidden="true"> · </span>
              Includes launchers + standalone{' '}
              <code className="font-mono text-slate-700">extension/</code> folder
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Installation Walkthrough */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Setup in Three Steps
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Follow steps 1 through 3 in order. Step 2 covers the automatic launcher, and Step 3 covers loading the extension folder directly in your browser.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium">
            <button
              type="button"
              onClick={onOpenDiagram}
              className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Inspect HUD Diagram</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenManual}
              className="inline-flex items-center gap-1 text-slate-700 hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Read Agent Manual</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* STEP 1: Download & Unzip */}
          <article className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wide text-blue-600">
                  01. Download &amp; Unzip
                </span>
                <FileArchive className="w-4 h-4 text-slate-400" aria-hidden="true" />
              </div>

              <h3 className="text-base font-semibold text-slate-900">
                Extract the Zip Folder First
              </h3>

              <p className="text-sm text-slate-600 leading-relaxed">
                Do not run files from inside the compressed zip preview. Extract the entire archive into a normal folder (for example, on your Desktop or Downloads).
              </p>

              <ul className="space-y-2 text-xs text-slate-700 pt-1">
                <li className="flex items-start gap-2">
                  <span className="font-mono font-semibold text-slate-900 shrink-0">
                    Win:
                  </span>
                  <span>
                    Right-click <code className="font-mono text-slate-900">fair-rosetta-bundle.zip</code> and choose{' '}
                    <strong className="font-semibold text-slate-900">Extract All...</strong>
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono font-semibold text-slate-900 shrink-0">
                    Mac:
                  </span>
                  <span>
                    Double-click <code className="font-mono text-slate-900">fair-rosetta-bundle.zip</code> to unpack the folder automatically.
                  </span>
                </li>
              </ul>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs font-mono text-slate-700 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <FolderOpen className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                <span>fair-rosetta-bundle/</span>
              </div>
              <div className="pl-5 text-slate-600">Double_Click_Me_Windows.bat</div>
              <div className="pl-5 text-slate-600">Double_Click_Me_Mac.command</div>
              <div className="pl-5 text-slate-600">Double_Click_Me_Linux.sh</div>
              <div className="pl-5 font-semibold text-blue-700">extension/</div>
            </div>
          </article>

          {/* STEP 2: Double-Click Launcher + Run Anyway Warning */}
          <article className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wide text-blue-600">
                  02. Double-Click Launcher
                </span>
                <MousePointerClick className="w-4 h-4 text-slate-400" aria-hidden="true" />
              </div>

              <h3 className="text-base font-semibold text-slate-900">
                Run One of the Double-Click Files
              </h3>

              <p className="text-sm text-slate-600 leading-relaxed">
                Open the unzipped folder and double-click the launcher for your computer. It sets up a local Chrome runtime with mic permissions ready.
              </p>

              {/* OS Segmented Selector */}
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md">
                {(
                  [
                    { id: 'windows', label: 'Windows' },
                    { id: 'mac', label: 'macOS' },
                    { id: 'linux', label: 'Linux' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setOsTab(item.id)}
                    className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                      osTab === item.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3">
                {osTab === 'windows' && (
                  <span>
                    Double-click{' '}
                    <code className="font-mono font-semibold text-slate-900">
                      Double_Click_Me_Windows.bat
                    </code>
                  </span>
                )}
                {osTab === 'mac' && (
                  <span>
                    Double-click{' '}
                    <code className="font-mono font-semibold text-slate-900">
                      Double_Click_Me_Mac.command
                    </code>
                  </span>
                )}
                {osTab === 'linux' && (
                  <span>
                    Run{' '}
                    <code className="font-mono font-semibold text-slate-900">
                      ./Double_Click_Me_Linux.sh
                    </code>
                  </span>
                )}
              </div>
            </div>

            {/* Antivirus / SmartScreen / Gatekeeper Explanation Box */}
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-950">
                <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                <span>Computer says &ldquo;Unknown App&rdquo; or flags a virus warning?</span>
              </div>
              {osTab === 'windows' ? (
                <p className="text-xs text-amber-900 leading-relaxed">
                  Windows Defender SmartScreen often warns on freshly downloaded <code className="font-mono">.bat</code> files. Click{' '}
                  <strong className="font-semibold">More info</strong> and then click{' '}
                  <strong className="font-semibold">Run anyway</strong>.
                </p>
              ) : osTab === 'mac' ? (
                <p className="text-xs text-amber-900 leading-relaxed">
                  If macOS Gatekeeper blocks the <code className="font-mono">.command</code> file, <strong className="font-semibold">Right-click (or Control-click)</strong> it, select{' '}
                  <strong className="font-semibold">Open</strong>, and click <strong className="font-semibold">Open</strong> again.
                </p>
              ) : (
                <p className="text-xs text-amber-900 leading-relaxed">
                  If your file manager opens it as text, mark it executable with{' '}
                  <code className="font-mono">chmod +x Double_Click_Me_Linux.sh</code> and run it in Terminal.
                </p>
              )}
            </div>
          </article>

          {/* STEP 3: Load Extension Folder Into Browser */}
          <article className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wide text-blue-600">
                  03. Load Extension in Browser
                </span>
                <Puzzle className="w-4 h-4 text-slate-400" aria-hidden="true" />
              </div>

              <h3 className="text-base font-semibold text-slate-900">
                Load the <code className="font-mono text-sm">extension</code> Folder
              </h3>

              <p className="text-sm text-slate-600 leading-relaxed">
                Want Fair Rosetta inside your regular Chrome, Edge, or Brave browser? Load the unpacked extension folder directly:
              </p>

              <ol className="space-y-2.5 text-xs text-slate-700 leading-relaxed list-decimal list-inside">
                <li>
                  Open a new tab and go to{' '}
                  <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-900">
                    chrome://extensions
                  </code>{' '}
                  (or <code className="font-mono text-slate-900">edge://extensions</code>).
                </li>
                <li>
                  Turn <strong className="font-semibold text-slate-900">Developer mode</strong> ON using the switch in the top-right corner.
                </li>
                <li>
                  Click <strong className="font-semibold text-slate-900">Load unpacked</strong> in the top-left bar.
                </li>
                <li>
                  Select the{' '}
                  <strong className="font-semibold text-blue-700">
                    <code className="font-mono">extension</code>
                  </strong>{' '}
                  folder inside your unzipped <code className="font-mono">fair-rosetta-bundle</code> folder.
                </li>
              </ol>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-600 leading-relaxed">
              <strong className="font-semibold text-slate-900">Tip:</strong> Pick the inner{' '}
              <code className="font-mono text-slate-900">extension</code> folder (the one containing{' '}
              <code className="font-mono">manifest.json</code>), not the outer zip folder. Then open{' '}
              <code className="font-mono text-slate-900">totale.rosettastone.com</code>.
            </div>
          </article>
        </div>
      </section>

      {/* Optional Voice & Bundle Customization */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowVoiceSettings((v) => !v)}
          className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <SlidersHorizontal className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-sm font-semibold text-slate-900">
                Optional: Customize Gemini Voice, Origin &amp; Speed Before Downloading
              </div>
              <div className="text-xs text-slate-500">
                Current voice: {config.voiceName} · Pre-speak delay: {config.preSpeakDelayMs}ms · {languageName}
              </div>
            </div>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-slate-500 transition-transform duration-150 shrink-0 ${
              showVoiceSettings ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {showVoiceSettings && (
          <div className="px-6 pb-6 pt-4 border-t border-slate-200 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label
                  htmlFor="install-api-url"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  TTS Server Origin
                </label>
                <input
                  id="install-api-url"
                  type="url"
                  value={config.apiBaseUrl}
                  onChange={(e) => update('apiBaseUrl', e.target.value)}
                  placeholder="https://your-app-url"
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600"
                />
              </div>

              <div>
                <label
                  htmlFor="install-voice-select"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Gemini TTS Voice
                </label>
                <select
                  id="install-voice-select"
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
                  htmlFor="install-style-prompt"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Pronunciation Style Directive
                </label>
                <input
                  id="install-style-prompt"
                  type="text"
                  value={config.stylePrompt}
                  onChange={(e) => update('stylePrompt', e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-slate-100">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="install-pre-speak"
                    className="text-xs font-medium text-slate-700"
                  >
                    Pre-Speak Delay
                  </label>
                  <span className="text-xs font-mono tabular-nums text-slate-600">
                    {config.preSpeakDelayMs} ms
                  </span>
                </div>
                <input
                  id="install-pre-speak"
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
                    htmlFor="install-step-delay"
                    className="text-xs font-medium text-slate-700"
                  >
                    Step Cooldown
                  </label>
                  <span className="text-xs font-mono tabular-nums text-slate-600">
                    {config.interStepDelayMs} ms
                  </span>
                </div>
                <input
                  id="install-step-delay"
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

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                {(
                  [
                    ['preFetchAllVisible', 'Pre-fetch visible cards'],
                    ['autoClickMic', 'Auto-trigger mic icon'],
                    ['injectIdleFloor', 'Maintain subtle idle mic floor'],
                    ['monitorInSpeakers', 'Monitor audio in speakers'],
                    ['autoAdvance', 'Start automation automatically'],
                    ['autoType', 'Auto-type typing exercises'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(config[key])}
                      onChange={(e) => update(key, e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              <button
                type="button"
                onClick={onResetConfig}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 px-2.5 py-1.5 rounded border border-slate-200 hover:bg-slate-50 transition-colors shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Defaults</span>
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
