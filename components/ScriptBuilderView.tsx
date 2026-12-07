'use client';

import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Terminal,
  FileCode2,
  FolderArchive,
  Loader2,
} from 'lucide-react';
import { AutomationConfig } from '@/lib/types';
import { generateAutomationScript } from '@/lib/scriptGenerator';

interface ScriptBuilderViewProps {
  config: AutomationConfig;
  onDownloadBundle: () => void;
  bundleDownloading: boolean;
  onDownloadUserscript: () => void;
}

const BUNDLE_FILES = [
  {
    name: 'Double_Click_Me_Windows.bat',
    role: 'Auto-installs portable Node + Chromium and opens Rosetta Stone with the extension pre-loaded',
  },
  {
    name: 'Double_Click_Me_Mac.command',
    role: 'macOS one-click launcher (executable, auto-bootstraps Node + Chromium locally)',
  },
  {
    name: 'Double_Click_Me_Linux.sh',
    role: 'Linux launcher script with persistent browser session',
  },
  {
    name: 'runner.mjs',
    role: 'Runs a local neural TTS server on 127.0.0.1:47823 + launches Chromium with auto-granted mic permissions',
  },
  {
    name: 'extension/ (Manifest V3)',
    role: '100% standalone Chrome extension with built-in speech synthesis — works in regular Chrome with zero terminal needed',
  },
];

export default function ScriptBuilderView({
  config,
  onDownloadBundle,
  bundleDownloading,
  onDownloadUserscript,
}: ScriptBuilderViewProps) {
  const [format, setFormat] = useState<'bundle' | 'userscript' | 'console'>(
    'bundle'
  );
  const [copied, setCopied] = useState(false);

  const scriptCode = useMemo(() => {
    if (format === 'bundle') return '';
    return generateAutomationScript(config, format);
  }, [config, format]);

  const lineCount = useMemo(
    () => (scriptCode ? scriptCode.split('\n').length : 0),
    [scriptCode]
  );

  const handleCopy = async () => {
    if (!scriptCode) return;
    try {
      await navigator.clipboard.writeText(scriptCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleDownloadConsole = () => {
    const blob = new Blob([scriptCode], {
      type: 'text/javascript;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fair-rosetta-console.js';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            1-Click Launcher &amp; Automation Script
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Download a self-contained folder that installs its own browser &amp; extension when double-clicked, or grab the standalone userscript / console snippet.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-500 tabular-nums shrink-0">
          <span>Target: totale.rosettastone.com</span>
          {format !== 'bundle' && (
            <>
              <span aria-hidden="true">·</span>
              <span>{lineCount} lines</span>
            </>
          )}
        </div>
      </div>

      {/* Mechanism-to-Outcome 3-step Chain */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-blue-600 mb-1">
            01. Hook Microphone Stream
          </div>
          <p className="text-sm font-medium text-slate-900">
            Virtual MediaStream Proxy
          </p>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Runs at <code className="font-mono text-[11px]">document-start</code> to replace <code className="font-mono text-[11px]">navigator.mediaDevices.getUserMedia</code> with a clean Web Audio <code className="font-mono text-[11px]">MediaStreamDestination</code>.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-blue-600 mb-1">
            02. Observe &amp; Pre-Fetch
          </div>
          <p className="text-sm font-medium text-slate-900">
            DOM Prompt Detection
          </p>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Watches <code className="font-mono text-[11px]">[data-qa^=&quot;ActText-&quot;]</code> and <code className="font-mono text-[11px]">[data-qa^=&quot;RSIcon-mic-&quot;]</code> via <code className="font-mono text-[11px]">MutationObserver</code> and pre-caches WAV clips from <code className="font-mono text-[11px]">/api/tts</code>.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-blue-600 mb-1">
            03. Inject Native Audio
          </div>
          <p className="text-sm font-medium text-slate-900">
            Zero-Noise Sonic Grading
          </p>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Decodes 24kHz Gemini TTS WAV buffers directly into Sonic&apos;s audio input stream without physical speakers or virtual audio cables.
          </p>
        </div>
      </div>

      {/* Format Selector & Output Panel */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          {/* Interactive Format Segmented Control */}
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md overflow-x-auto">
            <button
              type="button"
              onClick={() => setFormat('bundle')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                format === 'bundle'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FolderArchive className="w-3.5 h-3.5" aria-hidden="true" />
              <span>1-Click Bundle (.zip)</span>
            </button>
            <button
              type="button"
              onClick={() => setFormat('userscript')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                format === 'userscript'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tampermonkey (.user.js)</span>
            </button>
            <button
              type="button"
              onClick={() => setFormat('console')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                format === 'console'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>DevTools Snippet (.js)</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {format === 'bundle' ? (
              <button
                type="button"
                onClick={onDownloadBundle}
                disabled={bundleDownloading}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                {bundleDownloading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    <span>Building ZIP...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Download 1-Click Bundle (.zip)</span>
                  </>
                )}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  {copied ? (
                    <>
                      <Check
                        className="w-3.5 h-3.5 text-emerald-600"
                        aria-hidden="true"
                      />
                      <span className="text-emerald-700">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy Script</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={
                    format === 'userscript'
                      ? onDownloadUserscript
                      : handleDownloadConsole
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {format === 'userscript'
                      ? 'Download .user.js'
                      : 'Download .js'}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>

        {format === 'bundle' ? (
          <div className="p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Zero-Setup Double-Click Launcher Package
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  Unzip this folder anywhere and double-click the launcher for your OS. It automatically downloads a local portable runtime + Chromium on first run, pre-loads the built-in extension, auto-allows mic access, and opens Rosetta Stone ready to go.
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
              {BUNDLE_FILES.map((file) => (
                <div
                  key={file.name}
                  className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <code className="font-mono font-semibold text-slate-900 shrink-0">
                    {file.name}
                  </code>
                  <span className="text-slate-600">{file.role}</span>
                </div>
              ))}
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
              <h3 className="text-xs font-semibold text-slate-900 mb-2">
                3-Step Quick Start
              </h3>
              <ol className="space-y-1.5 text-xs text-slate-600 list-decimal list-inside">
                <li>
                  Click <strong className="font-medium text-slate-900">Download 1-Click Bundle (.zip)</strong> and extract the folder (e.g., to your Desktop).
                </li>
                <li>
                  Double-click <code className="font-mono text-slate-800">Double_Click_Me_Windows.bat</code> (Windows) or <code className="font-mono text-slate-800">Double_Click_Me_Mac.command</code> (macOS).
                </li>
                <li>
                  Log in to Rosetta Stone once in the opened browser window and click <strong className="font-medium text-slate-900">Start Auto</strong> in the bottom-right panel.
                </li>
              </ol>
            </div>
          </div>
        ) : (
          <div className="bg-slate-900 text-slate-100 overflow-x-auto max-h-[440px]">
            <pre className="p-4 text-xs font-mono leading-relaxed">
              <code>{scriptCode}</code>
            </pre>
          </div>
        )}
      </div>

      {/* Alternative Manual Chrome Extension Note */}
      {format !== 'bundle' ? (
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">
            How to Run on Rosetta Stone
          </h2>
          <ol className="space-y-2.5 text-xs text-slate-600 leading-relaxed list-decimal list-inside">
            <li>
              Install <strong className="font-medium text-slate-900">Tampermonkey</strong> or <strong className="font-medium text-slate-900">Violentmonkey</strong> in Chrome/Edge, then click <strong className="font-medium text-slate-900">Download .user.js</strong> and import the file.
            </li>
            <li>
              Keep this companion app running (or deployed at your configured <strong className="font-medium text-slate-900">TTS Server Origin</strong>) so the script can request <code className="font-mono text-slate-800">POST /api/tts</code>.
            </li>
            <li>
              Open any Rosetta Stone speaking activity on <code className="font-mono text-slate-800">totale.rosettastone.com</code> and click <strong className="font-medium text-slate-900">Start Auto</strong>.
            </li>
          </ol>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-2">
            Prefer Your Daily Chrome Browser?
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            The downloaded ZIP also contains a standalone <code className="font-mono text-slate-800">extension/</code> folder. You can load it directly into regular Chrome via <code className="font-mono text-slate-800">chrome://extensions</code> → Developer mode → <strong className="font-medium text-slate-900">Load unpacked</strong> without using the launcher or Tampermonkey.
          </p>
        </div>
      )}
    </div>
  );
}
