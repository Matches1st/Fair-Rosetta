import JSZip from 'jszip';
import { AutomationConfig } from './types';
import { FAIR_ROSETTA_VERSION } from './version';
import {
  FAIR_ROSETTA_ICON_16_BASE64,
  FAIR_ROSETTA_ICON_48_BASE64,
  FAIR_ROSETTA_ICON_128_BASE64,
} from './fairRosettaIcons';

// REMINDER: Update FAIR_ROSETTA_VERSION in lib/version.ts per MAJOR.MINOR.PATCH rules
// (MAJOR = core ability change, MINOR = new features/bot behavior, PATCH = bug fixes/small additions)
// and ensure Netlify CLI zip export stays updated.

function normalizeOrigin(url: string): string {
  const cleaned = (url || 'http://localhost:3000').trim().replace(/\/+$/, '');
  return cleaned || 'http://localhost:3000';
}

function escapeJs(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r?\n/g, ' ');
}

export async function generateOneClickBundle(
  config: AutomationConfig
): Promise<Uint8Array> {
  const zip = new JSZip();
  const origin = normalizeOrigin(config.apiBaseUrl);

  const windowsBat = [
    '@echo off',
    'setlocal EnableExtensions',
    'cd /d "%~dp0"',
    'title Fair Rosetta Launcher',
    '',
    'echo ===================================================',
    'echo   Fair Rosetta - 1-Click Launcher',
    'echo ===================================================',
    'echo.',
    '',
    'set "LOCAL_NODE_DIR=%~dp0.node\\node-v22.14.0-win-x64"',
    'if exist "%LOCAL_NODE_DIR%\\node.exe" (',
    '  set "PATH=%LOCAL_NODE_DIR%;%PATH%"',
    ')',
    '',
    'where node >nul 2>nul',
    'if errorlevel 1 (',
    '  echo [1/4] Node.js not found. Downloading portable Node.js v22 LTS...',
    '  if not exist "%~dp0.node" mkdir "%~dp0.node"',
    '  powershell -NoProfile -ExecutionPolicy Bypass -Command "Invoke-WebRequest -Uri \'https://nodejs.org/dist/v22.14.0/node-v22.14.0-win-x64.zip\' -OutFile \'%~dp0.node\\node.zip\'; Expand-Archive -Path \'%~dp0.node\\node.zip\' -DestinationPath \'%~dp0.node\' -Force; Remove-Item \'%~dp0.node\\node.zip\' -Force"',
    '  if not exist "%LOCAL_NODE_DIR%\\node.exe" (',
    '    echo ERROR: Failed to download portable Node.js. Check your internet connection.',
    '    pause',
    '    exit /b 1',
    '  )',
    '  set "PATH=%LOCAL_NODE_DIR%;%PATH%"',
    ') else (',
    '  echo [1/4] Node.js found.',
    ')',
    '',
    'if not exist "%~dp0node_modules\\playwright" (',
    '  echo [2/4] Installing launcher dependencies (first run only)...',
    '  call npm install --no-audit --no-fund',
    '  if errorlevel 1 (',
    '    echo ERROR: npm install failed.',
    '    pause',
    '    exit /b 1',
    '  )',
    ') else if not exist "%~dp0node_modules\\msedge-tts" (',
    '  echo [2/4] Updating local TTS engine dependencies...',
    '  call npm install --no-audit --no-fund',
    '  if errorlevel 1 (',
    '    echo ERROR: npm install failed.',
    '    pause',
    '    exit /b 1',
    '  )',
    ') else (',
    '  echo [2/4] Launcher dependencies ready.',
    ')',
    '',
    'if not exist "%~dp0.chromium-installed" (',
    '  echo [3/4] Installing Chromium browser for extension auto-loading (first run only)...',
    '  call npx playwright install chromium',
    '  if errorlevel 1 (',
    '    echo ERROR: Failed to install Chromium.',
    '    pause',
    '    exit /b 1',
    '  )',
    '  echo ok > "%~dp0.chromium-installed"',
    ') else (',
    '  echo [3/4] Chromium browser ready.',
    ')',
    '',
    'echo [4/4] Starting local TTS server + Rosetta Stone browser...',
    'node "%~dp0runner.mjs"',
    'if errorlevel 1 (',
    '  echo.',
    '  echo Launcher exited with an error.',
    '  pause',
    ')',
    '',
  ].join('\r\n');

  const macCommand = [
    '#!/bin/bash',
    'set -e',
    'cd "$(dirname "$0")"',
    '',
    'echo "==================================================="',
    'echo "  Fair Rosetta - 1-Click Launcher"',
    'echo "==================================================="',
    '',
    'ARCH="$(uname -m)"',
    'if [ "$ARCH" = "arm64" ]; then',
    '  NODE_TAG="node-v22.14.0-darwin-arm64"',
    'else',
    '  NODE_TAG="node-v22.14.0-darwin-x64"',
    'fi',
    'LOCAL_NODE_DIR="$(pwd)/.node/$NODE_TAG"',
    '',
    'if [ -x "$LOCAL_NODE_DIR/bin/node" ]; then',
    '  export PATH="$LOCAL_NODE_DIR/bin:$PATH"',
    'fi',
    '',
    'if ! command -v node >/dev/null 2>&1; then',
    '  echo "[1/4] Node.js not found. Downloading portable Node.js ($ARCH)..."',
    '  mkdir -p .node',
    '  curl -fsSL "https://nodejs.org/dist/v22.14.0/${NODE_TAG}.tar.gz" -o .node/node.tar.gz',
    '  tar -xzf .node/node.tar.gz -C .node',
    '  rm -f .node/node.tar.gz',
    '  export PATH="$LOCAL_NODE_DIR/bin:$PATH"',
    'else',
    '  echo "[1/4] Node.js found."',
    'fi',
    '',
    'if [ ! -d "node_modules/playwright" ] || [ ! -d "node_modules/msedge-tts" ]; then',
    '  echo "[2/4] Installing launcher & TTS dependencies (first run only)..."',
    '  npm install --no-audit --no-fund',
    'else',
    '  echo "[2/4] Launcher dependencies ready."',
    'fi',
    '',
    'if [ ! -f ".chromium-installed" ]; then',
    '  echo "[3/4] Installing Chromium browser (first run only)..."',
    '  npx playwright install chromium',
    '  touch .chromium-installed',
    'else',
    '  echo "[3/4] Chromium browser ready."',
    'fi',
    '',
    'echo "[4/4] Starting local TTS server + Rosetta Stone browser..."',
    'node runner.mjs',
    '',
  ].join('\n');

  const linuxSh = [
    '#!/usr/bin/env bash',
    'set -e',
    'cd "$(dirname "$0")"',
    '',
    'if [ ! -d "node_modules/playwright" ] || [ ! -d "node_modules/msedge-tts" ]; then',
    '  echo "[1/3] Installing launcher & TTS dependencies..."',
    '  npm install --no-audit --no-fund',
    'fi',
    '',
    'if [ ! -f ".chromium-installed" ]; then',
    '  echo "[2/3] Installing Chromium browser..."',
    '  npx playwright install chromium',
    '  touch .chromium-installed',
    'fi',
    '',
    'echo "[3/3] Starting local TTS server + Rosetta Stone..."',
    'node runner.mjs',
    '',
  ].join('\n');

  const pkgJson = JSON.stringify(
    {
      name: 'fair-rosetta-launcher',
      version: '1.1.0',
      private: true,
      type: 'module',
      dependencies: {
        'msedge-tts': '^1.4.0',
        playwright: '^1.50.0',
      },
    },
    null,
    2
  );

  const runnerMjs = `import { chromium } from 'playwright';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import http from 'node:http';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const extensionPath = path.join(__dirname, 'extension');
const userDataDir = path.join(__dirname, 'browser-data');
const LOCAL_PORT = 47823;
const REMOTE_ORIGIN = '${escapeJs(origin)}';

const MALE_GEMINI_VOICES = new Set([
  'Puck', 'Charon', 'Fenrir', 'Orus', 'Enceladus', 'Iapetus', 'Umbriel',
  'Algieba', 'Algenib', 'Rasalgethi', 'Alnilam', 'Schedar', 'Achird',
  'Zubenelgenubi', 'Sadachbia', 'Sadaltager',
]);

const EDGE_VOICE_MAP = {
  ESP: { female: 'es-MX-DaliaNeural', male: 'es-MX-JorgeNeural' },
  ESC: { female: 'es-ES-ElviraNeural', male: 'es-ES-AlvaroNeural' },
  FRA: { female: 'fr-FR-DeniseNeural', male: 'fr-FR-HenriNeural' },
  DEU: { female: 'de-DE-KatjaNeural', male: 'de-DE-ConradNeural' },
  ITA: { female: 'it-IT-ElsaNeural', male: 'it-IT-DiegoNeural' },
  POR: { female: 'pt-BR-FranciscaNeural', male: 'pt-BR-AntonioNeural' },
  JPN: { female: 'ja-JP-NanamiNeural', male: 'ja-JP-KeitaNeural' },
  KOR: { female: 'ko-KR-SunHiNeural', male: 'ko-KR-InJoonNeural' },
  ZHO: { female: 'zh-CN-XiaoxiaoNeural', male: 'zh-CN-YunxiNeural' },
  CHI: { female: 'zh-CN-XiaoxiaoNeural', male: 'zh-CN-YunxiNeural' },
  RUS: { female: 'ru-RU-SvetlanaNeural', male: 'ru-RU-DmitryNeural' },
  ARA: { female: 'ar-SA-ZariyahNeural', male: 'ar-SA-HamedNeural' },
  NLD: { female: 'nl-NL-ColetteNeural', male: 'nl-NL-MaartenNeural' },
  SWE: { female: 'sv-SE-SofieNeural', male: 'sv-SE-MattiasNeural' },
  TUR: { female: 'tr-TR-EmelNeural', male: 'tr-TR-AhmetNeural' },
  POL: { female: 'pl-PL-ZofiaNeural', male: 'pl-PL-MarekNeural' },
  HIN: { female: 'hi-IN-SwaraNeural', male: 'hi-IN-MadhurNeural' },
  VIE: { female: 'vi-VN-HoaiMyNeural', male: 'vi-VN-NamMinhNeural' },
  ENG: { female: 'en-US-AriaNeural', male: 'en-US-GuyNeural' },
  EBR: { female: 'en-GB-SoniaNeural', male: 'en-GB-RyanNeural' },
};

const ttsCache = new Map();

function pickEdgeVoice(languageCode, geminiVoice) {
  const code = String(languageCode || 'ESP').toUpperCase();
  const pair = EDGE_VOICE_MAP[code] || EDGE_VOICE_MAP.ESP;
  return MALE_GEMINI_VOICES.has(geminiVoice) ? pair.male : pair.female;
}

async function synthesizeEdgeTts(text, edgeVoice) {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(edgeVoice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream(text);

  return await new Promise((resolve, reject) => {
    const chunks = [];
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error('Edge TTS timed out'));
    }, 15000);

    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const buf = Buffer.concat(chunks);
      if (buf.length === 0) {
        reject(new Error('Edge TTS returned empty audio stream'));
      } else {
        resolve({
          audioBase64: buf.toString('base64'),
          mimeType: 'audio/mpeg',
          engine: 'msedge-tts',
        });
      }
    };

    audioStream.on('data', (chunk) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });
    audioStream.on('end', finish);
    audioStream.on('close', finish);
    audioStream.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    });
  });
}

async function synthesizeOsFallback(text) {
  const tmpFile = path.join(os.tmpdir(), 'rs-tts-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '.wav');
  try {
    if (process.platform === 'win32') {
      const safeText = text.replace(/'/g, "''");
      const safePath = tmpFile.replace(/'/g, "''");
      const ps = [
        'Add-Type -AssemblyName System.Speech;',
        '$s = New-Object System.Speech.Synthesis.SpeechSynthesizer;',
        "$s.SetOutputToWaveFile('" + safePath + "');",
        "$s.Speak('" + safeText + "');",
        '$s.Dispose();',
      ].join(' ');
      await new Promise((resolve, reject) => {
        execFile('powershell', ['-NoProfile', '-NonInteractive', '-Command', ps], { timeout: 12000 }, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });
      const buf = await fs.readFile(tmpFile);
      return { audioBase64: buf.toString('base64'), mimeType: 'audio/wav', engine: 'windows-sapi' };
    }

    if (process.platform === 'darwin') {
      await new Promise((resolve, reject) => {
        execFile('say', ['-o', tmpFile, '--data-format=LEI16@24000', text], { timeout: 12000 }, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });
      const buf = await fs.readFile(tmpFile);
      return { audioBase64: buf.toString('base64'), mimeType: 'audio/wav', engine: 'macos-say' };
    }

    throw new Error('No OS speech fallback available on ' + process.platform);
  } finally {
    await fs.unlink(tmpFile).catch(() => {});
  }
}

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, engine: 'local-runner-tts' }));
    return;
  }

  if (req.method === 'POST' && req.url === '/api/tts') {
    try {
      const body = await readJsonBody(req);
      const text = typeof body.text === 'string' ? body.text.trim() : '';
      const languageCode = typeof body.languageCode === 'string' ? body.languageCode : 'ESP';
      const voiceName = typeof body.voiceName === 'string' ? body.voiceName : 'Aoede';

      if (!text) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Text is required' }));
        return;
      }

      const edgeVoice = pickEdgeVoice(languageCode, voiceName);
      const cacheKey = text + '::' + edgeVoice;

      if (ttsCache.has(cacheKey)) {
        const cached = ttsCache.get(cacheKey);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ...cached, cached: true }));
        return;
      }

      let result;
      try {
        result = await synthesizeEdgeTts(text, edgeVoice);
      } catch (edgeErr) {
        console.warn('[TTS] Edge TTS fallback for "' + text + '":', edgeErr.message);
        result = await synthesizeOsFallback(text);
      }

      const payload = {
        audioBase64: result.audioBase64,
        mimeType: result.mimeType,
        voice: edgeVoice,
        languageCode,
        engine: result.engine,
        cached: false,
      };

      if (ttsCache.size >= 200) {
        const firstKey = ttsCache.keys().next().value;
        if (firstKey) ttsCache.delete(firstKey);
      }
      ttsCache.set(cacheKey, payload);

      console.log('[TTS] "' + text + '" (' + edgeVoice + ') via ' + result.engine);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(payload));
    } catch (err) {
      console.error('[TTS Error]', err);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err && err.message ? err.message : 'Local TTS synthesis failed' }));
    }
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

await new Promise((resolve, reject) => {
  server.once('error', async (err) => {
    if (err && err.code === 'EADDRINUSE') {
      try {
        const check = await fetch('http://127.0.0.1:' + LOCAL_PORT + '/health');
        if (check.ok) {
          console.log('Reusing existing local TTS server on http://127.0.0.1:' + LOCAL_PORT);
          resolve();
          return;
        }
      } catch {}
    }
    reject(err);
  });
  server.listen(LOCAL_PORT, '127.0.0.1', () => {
    console.log('Local Neural TTS server listening on http://127.0.0.1:' + LOCAL_PORT);
    resolve();
  });
});

console.log('Launching Chromium with Fair Rosetta extension...');
console.log('Remote Studio Fallback Origin:', REMOTE_ORIGIN);

const context = await chromium.launchPersistentContext(userDataDir, {
  headless: false,
  viewport: null,
  ignoreDefaultArgs: ['--enable-automation'],
  args: [
    \`--disable-extensions-except=\${extensionPath}\`,
    \`--load-extension=\${extensionPath}\`,
    '--use-fake-ui-for-media-stream',
    '--autoplay-policy=no-user-gesture-required',
    '--start-maximized',
  ],
});

const pages = context.pages();
const page = pages.length > 0 ? pages[0] : await context.newPage();

await page.goto('https://totale.rosettastone.com', { waitUntil: 'domcontentloaded' });

console.log('Browser opened! Log in to Rosetta Stone and click "Start Auto" in the bottom-right panel.');
console.log('Close the browser window when you are done.');

await new Promise((resolve) => {
  context.on('close', resolve);
});

server.close();
`;

  const manifestJson = JSON.stringify(
    {
      manifest_version: 3,
      name: 'Fair Rosetta',
      version: FAIR_ROSETTA_VERSION,
      description:
        'Intercepts getUserMedia and injects synthesized speech audio into Rosetta Stone Sonic SRE.',
      icons: {
        '16': 'icon16.png',
        '48': 'icon48.png',
        '128': 'icon128.png',
      },
      permissions: ['storage', 'notifications'],
      host_permissions: [
        'https://totale.rosettastone.com/*',
        'https://translate.googleapis.com/*',
        'https://translate.google.com/*',
        'http://127.0.0.1:47823/*',
        'http://localhost:47823/*',
        `${origin}/*`,
        'http://localhost:3000/*',
      ],
      background: {
        service_worker: 'background.js',
      },
      content_scripts: [
        {
          matches: ['https://totale.rosettastone.com/*'],
          js: ['inject.js'],
          run_at: 'document_start',
          world: 'MAIN',
        },
        {
          matches: ['https://totale.rosettastone.com/*'],
          js: ['bridge.js'],
          run_at: 'document_start',
        },
      ],
      action: {
        default_icon: {
          '16': 'icon16.png',
          '48': 'icon48.png',
          '128': 'icon128.png',
        },
        default_popup: 'popup.html',
        default_title: 'Fair Rosetta',
      },
    },
    null,
    2
  );

  const backgroundJs = `const LOCAL_ENDPOINT = 'http://127.0.0.1:47823/api/tts';
const REMOTE_ENDPOINT = '${escapeJs(origin)}/api/tts';

const RS_TO_GOOGLE_TL = {
  ESP: 'es-419',
  ESC: 'es-ES',
  FRA: 'fr',
  DEU: 'de',
  ITA: 'it',
  POR: 'pt-BR',
  JPN: 'ja',
  KOR: 'ko',
  ZHO: 'zh-CN',
  CHI: 'zh-CN',
  RUS: 'ru',
  ARA: 'ar',
  NLD: 'nl',
  SWE: 'sv',
  TUR: 'tr',
  POL: 'pl',
  HIN: 'hi',
  VIE: 'vi',
  HEB: 'iw',
  ELL: 'el',
  GRE: 'el',
  ENG: 'en-US',
  EBR: 'en-GB',
  IND: 'id',
  FIL: 'tl',
  TGL: 'tl',
  FAS: 'fa',
  PER: 'fa',
  GLE: 'ga',
  IRI: 'ga',
};

const swAudioCache = new Map();

function mapLanguageCode(languageCode) {
  const code = String(languageCode || 'ESP').toUpperCase();
  return RS_TO_GOOGLE_TL[code] || 'es-419';
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function tryJsonTtsEndpoint(endpoint, payload, timeoutMs) {
  const res = await fetchWithTimeout(
    endpoint,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    timeoutMs
  );

  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(endpoint + ' returned non-JSON HTTP ' + res.status);
  }

  if (!res.ok) {
    throw new Error((data && data.error) || endpoint + ' HTTP ' + res.status);
  }
  if (!data || !data.audioBase64) {
    throw new Error(endpoint + ' returned no audio data');
  }
  return data;
}

async function tryDirectGoogleTts(payload) {
  const rawText = String((payload && payload.text) || '').trim();
  if (!rawText) throw new Error('Text is required');

  const safeText = rawText.length > 180 ? rawText.slice(0, 180) : rawText;
  const tl = mapLanguageCode(payload && payload.languageCode);
  const q = encodeURIComponent(safeText);

  const urls = [
    'https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=' + encodeURIComponent(tl) + '&q=' + q,
    'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=' + encodeURIComponent(tl) + '&q=' + q,
  ];

  const errs = [];
  for (const url of urls) {
    try {
      const res = await fetchWithTimeout(url, { method: 'GET' }, 10000);
      if (!res.ok) {
        throw new Error('HTTP ' + res.status);
      }
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      const buffer = await res.arrayBuffer();
      if (!buffer || buffer.byteLength < 100) {
        throw new Error('Empty audio payload');
      }
      if (contentType && !contentType.includes('audio') && !contentType.includes('octet-stream')) {
        throw new Error('Unexpected content-type: ' + contentType);
      }
      return {
        audioBase64: arrayBufferToBase64(buffer),
        mimeType: 'audio/mpeg',
        languageCode: tl,
        engine: 'google-direct-tts',
      };
    } catch (err) {
      errs.push((err && err.message) || 'Google TTS failed');
    }
  }

  throw new Error('Standalone Google TTS failed: ' + errs.join('; '));
}

const notificationTabMap = new Map();

if (chrome.notifications && chrome.notifications.onClicked) {
  chrome.notifications.onClicked.addListener((notifId) => {
    const info = notificationTabMap.get(notifId);
    notificationTabMap.delete(notifId);
    if (info) {
      if (info.windowId !== undefined && chrome.windows) {
        chrome.windows.update(info.windowId, { focused: true }).catch(() => {});
      }
      if (info.tabId !== undefined && chrome.tabs) {
        chrome.tabs.update(info.tabId, { active: true }).catch(() => {});
      }
    }
    chrome.notifications.clear(notifId).catch(() => {});
  });
}

if (chrome.notifications && chrome.notifications.onClosed) {
  chrome.notifications.onClosed.addListener((notifId) => {
    notificationTabMap.delete(notifId);
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message) return false;

  if (message.type === 'RS_NOTIFY_COMPLETE') {
    const payload = message.payload || {};
    const title = String(payload.title || 'Section Complete!').slice(0, 120);
    const body = String(payload.message || 'You finished the section!').slice(0, 240);
    if (!chrome.notifications || !chrome.notifications.create) {
      sendResponse({ ok: false, error: 'chrome.notifications unavailable' });
      return false;
    }
    const notifId = 'rs-complete-' + Date.now();
    if (sender && sender.tab) {
      notificationTabMap.set(notifId, {
        tabId: sender.tab.id,
        windowId: sender.tab.windowId,
      });
    }
    const sendDesktopNotification = () => {
      chrome.notifications.create(
        notifId,
        {
          type: 'basic',
          iconUrl: chrome.runtime.getURL('icon.png'),
          title,
          message: body,
          priority: 2,
          requireInteraction: false,
        },
        () => {
          const err = chrome.runtime.lastError;
          sendResponse({ ok: !err, error: err ? err.message : undefined });
        }
      );
    };
    if (chrome.notifications.getPermissionLevel) {
      chrome.notifications.getPermissionLevel((level) => {
        if (level === 'denied') {
          sendResponse({ ok: false, error: 'Chrome notification permission denied' });
          return;
        }
        sendDesktopNotification();
      });
    } else {
      sendDesktopNotification();
    }
    return true;
  }

  if (message.type !== 'RS_SYNTHESIZE_TTS') return false;

  (async () => {
    const payload = message.payload || {};
    const text = String(payload.text || '').trim();
    const lang = String(payload.languageCode || 'ESP').toUpperCase();
    const voice = String(payload.voiceName || 'Aoede');
    const cacheKey = text + '::' + lang + '::' + voice;

    if (swAudioCache.has(cacheKey)) {
      sendResponse({ ok: true, data: swAudioCache.get(cacheKey) });
      return;
    }

    const stored = await chrome.storage.local.get(['ttsOrigin']);
    const customOrigin = (stored.ttsOrigin || '').trim().replace(/\\/+$/, '');
    const errors = [];

    if (customOrigin) {
      try {
        const data = await tryJsonTtsEndpoint(customOrigin + '/api/tts', payload, 8000);
        swAudioCache.set(cacheKey, data);
        sendResponse({ ok: true, data });
        return;
      } catch (err) {
        errors.push('Custom server -> ' + ((err && err.message) || 'Failed'));
      }
    }

    try {
      const data = await tryJsonTtsEndpoint(LOCAL_ENDPOINT, payload, 1200);
      swAudioCache.set(cacheKey, data);
      sendResponse({ ok: true, data });
      return;
    } catch (err) {
      errors.push('Local server -> ' + ((err && err.message) || 'Not running'));
    }

    try {
      const data = await tryDirectGoogleTts(payload);
      if (swAudioCache.size >= 200) {
        const firstKey = swAudioCache.keys().next().value;
        if (firstKey) swAudioCache.delete(firstKey);
      }
      swAudioCache.set(cacheKey, data);
      sendResponse({ ok: true, data });
      return;
    } catch (err) {
      errors.push((err && err.message) || 'Standalone TTS failed');
    }

    if (REMOTE_ENDPOINT && !REMOTE_ENDPOINT.startsWith('http://127.0.0.1:47823') && !REMOTE_ENDPOINT.startsWith('http://localhost:47823')) {
      try {
        const data = await tryJsonTtsEndpoint(REMOTE_ENDPOINT, payload, 6000);
        swAudioCache.set(cacheKey, data);
        sendResponse({ ok: true, data });
        return;
      } catch (err) {
        errors.push('Remote fallback -> ' + ((err && err.message) || 'Failed'));
      }
    }

    sendResponse({
      ok: false,
      error: errors.join(' | ') || 'All TTS sources failed',
    });
  })();

  return true;
});
`;

  const bridgeJs = `window.addEventListener('message', (event) => {
  if (event.source !== window) return;
  const msg = event.data;
  if (!msg || msg.source !== 'RS_AUTOMATOR_MAIN') return;

  if (msg.type === 'RS_TTS_REQUEST') {
    chrome.runtime.sendMessage(
      { type: 'RS_SYNTHESIZE_TTS', payload: msg.payload },
      (response) => {
        const err = chrome.runtime.lastError;
        window.postMessage(
          {
            source: 'RS_AUTOMATOR_BRIDGE',
            type: 'RS_TTS_RESPONSE',
            id: msg.id,
            ok: !err && response && response.ok,
            data: response && response.data,
            error: err ? err.message : response && response.error,
          },
          '*'
        );
      }
    );
    return;
  }

  if (msg.type === 'RS_NOTIFY_COMPLETE') {
    chrome.runtime.sendMessage(
      { type: 'RS_NOTIFY_COMPLETE', payload: msg.payload },
      (response) => {
        const err = chrome.runtime.lastError;
        window.postMessage(
          {
            source: 'RS_AUTOMATOR_BRIDGE',
            type: 'RS_NOTIFY_RESPONSE',
            id: msg.id,
            ok: !err && response && response.ok,
            error: err ? err.message : response && response.error,
          },
          '*'
        );
      }
    );
  }
});
`;

  const injectJs = `// Fair Rosetta v${FAIR_ROSETTA_VERSION}
(function () {
  'use strict';

  if (window.__rsVoiceAutomatorActive) return;
  window.__rsVoiceAutomatorActive = true;

  const CONFIG = {
    voiceName: '${escapeJs(config.voiceName)}',
    stylePrompt: '${escapeJs(config.stylePrompt)}',
    preSpeakDelayMs: ${Math.max(0, Math.round(config.preSpeakDelayMs))},
    interStepDelayMs: ${Math.max(200, Math.round(config.interStepDelayMs))},
    autoClickMic: ${Boolean(config.autoClickMic)},
    preFetchAllVisible: ${Boolean(config.preFetchAllVisible)},
    monitorInSpeakers: ${Boolean(config.monitorInSpeakers)},
    injectIdleFloor: ${Boolean(config.injectIdleFloor)},
    autoRun: ${Boolean(config.autoAdvance)},
    autoType: ${Boolean(config.autoType)},
  };

  const state = {
    enabled: CONFIG.autoRun,
    audioCtx: null,
    masterGain: null,
    silentSink: null,
    activeStreams: new Set(),
    liveMicCount: 0,
    lastLiveMicAt: 0,
    speaking: false,
    lastSpokenKey: '',
    lastSpokenAt: 0,
    retryCountForKey: 0,
    lastErrorKey: '',
    lastErrorAt: 0,
    cache: new Map(),
    statusText: 'Waiting for voice prompt',
    streamHooked: false,
    micRequested: false,
    origGetUserMedia: null,
    lastAudioConstraints: null,
    realMicStream: null,
    realMicSource: null,
    realMicGain: null,
    realMicPromise: null,
    realMicStatus: 'idle',
    realMicError: '',
    idleFloorGain: null,
    rosettaPauses: (() => {
      try {
        return localStorage.getItem('rs_automator_rosetta_pauses') === 'true';
      } catch {
        return false;
      }
    })(),
    autoSelect: (() => {
      try {
        return localStorage.getItem('rs_automator_auto_select') === 'true';
      } catch {
        return false;
      }
    })(),
    autoType: (() => {
      try {
        const saved = localStorage.getItem('rs_automator_auto_type');
        return saved === null ? CONFIG.autoType : saved === 'true';
      } catch {
        return CONFIG.autoType;
      }
    })(),
    selecting: false,
    lastSelectedKey: '',
    lastSelectedAt: 0,
    typing: false,
    lastTypedKey: '',
    lastTypedAt: 0,
    lastSonicPhrase: '',
    lastSonicSinglePhrase: '',
    lastSonicPhraseAt: 0,
    lastSonicCmd: '',
    sfxCtx: null,
    soundAndNotify: (() => {
      try {
        return localStorage.getItem('rs_automator_alerts') !== 'false';
      } catch {
        return true;
      }
    })(),
    inCompletionScreen: false,
    lastCompletionKey: '',
    lastCompletionAt: 0,
    origDocTitle: '',
    titleFlashTimer: null,
    lastCalibrationActionAt: 0,
    lastCalibrationPrefetchAt: 0,
    micSetupRetryCount: 0,
    lastResetModalActionAt: 0,
    activeSpeechStop: null,
    activeSpeechKey: '',
    rosettaAudioSpeaking: false,
    rosettaAudioLastSpeakingAt: 0,
    rosettaAudioLastFinishedAt: 0,
    rosettaAudioPostTimer: null,
    stepSeenKey: '',
    stepSeenAt: 0,
    agent: null,
    agentPickMode: 'idle',
    agentLastNavAt: 0,
    agentLastCompletionActionAt: 0,
    agentLastCircleClickAt: 0,
    agentLastRedoClickAt: 0,
    agentLastTaskAt: 0,
    agentRetryingStep: null,
    agentActiveWorkStep: null,
    agentRetryEntered: false,
    agentRetryIdleSince: 0,
    agentLastCurStep: null,
    agentNeedsForwardResume: false,
    agentReturnStep: 0,
    agentCircleRetryCounts: {},
    agentRetriedPendingSteps: {},
    agentUnfinishedSteps: {},
    agentKnownCorrectSteps: {},
    agentSkippedGreenStep: null,
    agentLastModalDismissAt: 0,
    agentModalDismissAttempts: 0,
    agentLastModalStep: null,
    agentIdlePlayerSince: 0,
    hudDragging: false,
    agentUiSignature: '',
    lastDoingKey: '',
    activePathMeta: null,
    lastMenuUnit: null,
    lastMenuLesson: null,
    powerOff: (() => {
      try {
        return localStorage.getItem('rs_automator_power_off') === 'true';
      } catch {
        return false;
      }
    })(),
    hudCollapsed: (() => {
      try {
        return localStorage.getItem('rs_automator_hud_collapsed') === 'true';
      } catch {
        return false;
      }
    })(),
  };

  const AGENT_STORAGE_KEY = 'rs_automator_agent_state';
  const HUD_POS_STORAGE_KEY = 'rs_automator_hud_pos';
  const ACTIVE_PATH_META_KEY = 'rs_automator_active_path_meta';
  const ACTIVE_MENU_LOC_KEY = 'rs_automator_last_menu_loc';

  function loadLastMenuLoc() {
    try {
      const raw = sessionStorage.getItem(ACTIVE_MENU_LOC_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  }

  function saveLastMenuLoc(unit, lesson) {
    if (unit) state.lastMenuUnit = Number(unit) || state.lastMenuUnit;
    if (lesson) state.lastMenuLesson = Number(lesson) || state.lastMenuLesson;
    try {
      sessionStorage.setItem(
        ACTIVE_MENU_LOC_KEY,
        JSON.stringify({
          unit: state.lastMenuUnit || null,
          lesson: state.lastMenuLesson || null,
        })
      );
    } catch {}
  }

  function loadActivePathMeta() {
    try {
      const raw = sessionStorage.getItem(ACTIVE_PATH_META_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  }

  function saveActivePathMeta(meta) {
    state.activePathMeta = meta || null;
    try {
      if (meta) {
        sessionStorage.setItem(ACTIVE_PATH_META_KEY, JSON.stringify(meta));
      } else {
        sessionStorage.removeItem(ACTIVE_PATH_META_KEY);
      }
    } catch {}
  }

  state.activePathMeta = loadActivePathMeta();
  const savedMenuLoc = loadLastMenuLoc();
  if (savedMenuLoc) {
    if (savedMenuLoc.unit) state.lastMenuUnit = Number(savedMenuLoc.unit) || null;
    if (savedMenuLoc.lesson) state.lastMenuLesson = Number(savedMenuLoc.lesson) || null;
  }

  function createDefaultAgentState() {
    return {
      enabled: false,
      expanded: false,
      startMark: null,
      endMark: null,
      noNoMarks: {},
      redoTryFor100: false,
      onlyFailed: false,
      cursor: null,
      currentSection: null,
      activePathId: '',
      activePathKind: '',
      completedPaths: {},
      attemptedPaths: {},
      failedPathsCount: {},
    };
  }

  function loadAgentState() {
    const def = createDefaultAgentState();
    try {
      const raw = localStorage.getItem(AGENT_STORAGE_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return def;
      return {
        ...def,
        ...parsed,
        noNoMarks:
          parsed.noNoMarks && typeof parsed.noNoMarks === 'object' ? parsed.noNoMarks : {},
        completedPaths:
          parsed.completedPaths && typeof parsed.completedPaths === 'object'
            ? parsed.completedPaths
            : {},
        attemptedPaths:
          parsed.attemptedPaths && typeof parsed.attemptedPaths === 'object'
            ? parsed.attemptedPaths
            : {},
        failedPathsCount:
          parsed.failedPathsCount && typeof parsed.failedPathsCount === 'object'
            ? parsed.failedPathsCount
            : {},
      };
    } catch {
      return def;
    }
  }

  function saveAgentState() {
    try {
      localStorage.setItem(AGENT_STORAGE_KEY, JSON.stringify(state.agent));
    } catch {}
  }

  state.agent = loadAgentState();
  if (state.powerOff) {
    state.enabled = false;
    state.agent.enabled = false;
    state.statusText = 'Extension Shut Down — Rosetta Stone unaffected';
  } else if (state.agent.enabled) {
    state.enabled = true;
    state.autoSelect = true;
    state.autoType = true;
  }

  const pendingRequests = new Map();
  let reqSeq = 0;

  window.addEventListener('message', (event) => {
    if (event.source !== window) return;
    const msg = event.data;
    if (!msg || msg.source !== 'RS_AUTOMATOR_BRIDGE') return;
    if (msg.type === 'RS_TTS_RESPONSE' || msg.type === 'RS_NOTIFY_RESPONSE') {
      const pending = pendingRequests.get(msg.id);
      if (!pending) return;
      pendingRequests.delete(msg.id);
      if (msg.ok) pending.resolve(msg.data);
      else pending.reject(new Error(msg.error || 'Extension bridge failed'));
    }
  });

  function requestTtsFromExtension(payload) {
    return new Promise((resolve, reject) => {
      const id = 'rs-' + ++reqSeq + '-' + Date.now();
      const timer = setTimeout(() => {
        pendingRequests.delete(id);
        reject(new Error('TTS request timed out'));
      }, 20000);
      pendingRequests.set(id, {
        resolve: (data) => {
          clearTimeout(timer);
          resolve(data);
        },
        reject: (err) => {
          clearTimeout(timer);
          reject(err);
        },
      });
      window.postMessage(
        { source: 'RS_AUTOMATOR_MAIN', type: 'RS_TTS_REQUEST', id, payload },
        '*'
      );
    });
  }

  function requestExtensionNotification(payload) {
    return new Promise((resolve) => {
      const id = 'rs-notif-' + ++reqSeq + '-' + Date.now();
      const timer = setTimeout(() => {
        pendingRequests.delete(id);
        resolve(false);
      }, 4000);
      pendingRequests.set(id, {
        resolve: () => {
          clearTimeout(timer);
          resolve(true);
        },
        reject: () => {
          clearTimeout(timer);
          resolve(false);
        },
      });
      window.postMessage(
        { source: 'RS_AUTOMATOR_MAIN', type: 'RS_NOTIFY_COMPLETE', id, payload },
        '*'
      );
    });
  }

  function ensureSpeakerAudioCtx() {
    if (!state.sfxCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        try {
          state.sfxCtx = new Ctx();
        } catch {}
      }
    }
    if (state.sfxCtx && state.sfxCtx.state === 'suspended') {
      state.sfxCtx.resume().catch(() => {});
    }
    return state.sfxCtx || state.audioCtx;
  }

  function requestWebNotificationPermission() {
    try {
      if (
        state.soundAndNotify &&
        typeof Notification !== 'undefined' &&
        Notification.permission === 'default'
      ) {
        Notification.requestPermission().catch(() => {});
      }
    } catch {}
  }

  function unlockAudioContext() {
    if (state.powerOff) return;
    if (state.audioCtx && state.audioCtx.state === 'suspended') {
      state.audioCtx.resume().catch(() => {});
    }
    if (state.sfxCtx && state.sfxCtx.state === 'suspended') {
      state.sfxCtx.resume().catch(() => {});
    }
  }

  window.addEventListener('pointerdown', unlockAudioContext, { capture: true, passive: true });
  window.addEventListener('mousedown', unlockAudioContext, { capture: true, passive: true });
  window.addEventListener('keydown', unlockAudioContext, { capture: true, passive: true });
  window.addEventListener('touchstart', unlockAudioContext, { capture: true, passive: true });

  function syncMicRouting() {
    const muteRealMic = state.enabled || state.speaking;
    if (state.realMicGain) {
      state.realMicGain.gain.value = muteRealMic ? 0 : 1;
    }
    if (state.idleFloorGain) {
      state.idleFloorGain.gain.value = muteRealMic ? 1 : 0;
    }
    if (state.realMicStream) {
      state.realMicStream.getAudioTracks().forEach((track) => {
        try {
          track.enabled = !muteRealMic;
        } catch {}
      });
    }
  }

  function ensureAudioPipeline() {
    if (!state.audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      state.audioCtx = new Ctx();
      state.masterGain = state.audioCtx.createGain();
      state.masterGain.gain.value = 1.0;

      state.realMicGain = state.audioCtx.createGain();
      state.realMicGain.gain.value = state.enabled || state.speaking ? 0 : 1;
      state.realMicGain.connect(state.masterGain);

      // Silent keepalive sink keeps Chromium pulling the WebAudio graph continuously
      state.silentSink = state.audioCtx.createGain();
      state.silentSink.gain.value = 0;
      state.masterGain.connect(state.silentSink);
      state.silentSink.connect(state.audioCtx.destination);

      if (CONFIG.injectIdleFloor) {
        const bufferSize = state.audioCtx.sampleRate;
        const noiseBuffer = state.audioCtx.createBuffer(1, bufferSize, state.audioCtx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = (Math.random() * 2 - 1) * 0.00025;
        }
        state.idleFloorGain = state.audioCtx.createGain();
        state.idleFloorGain.gain.value = state.enabled || state.speaking ? 1 : 0;
        const noise = state.audioCtx.createBufferSource();
        noise.buffer = noiseBuffer;
        noise.loop = true;
        noise.connect(state.idleFloorGain);
        state.idleFloorGain.connect(state.masterGain);
        noise.start();
      }
    }
    if (state.audioCtx.state === 'suspended') {
      state.audioCtx.resume().catch(() => {});
    }
  }

  function detachRealMicStream() {
    if (state.realMicSource) {
      try {
        state.realMicSource.disconnect();
      } catch {}
      state.realMicSource = null;
    }
    if (state.realMicStream) {
      state.realMicStream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {}
      });
      state.realMicStream = null;
    }
  }

  async function ensureRealMicConnected() {
    ensureAudioPipeline();
    if (state.audioCtx && state.audioCtx.state === 'suspended') {
      await state.audioCtx.resume().catch(() => {});
    }

    const existingTracks = state.realMicStream ? state.realMicStream.getAudioTracks() : [];
    if (existingTracks.length > 0 && existingTracks.every((t) => t.readyState === 'live')) {
      state.realMicStatus = 'live';
      syncMicRouting();
      updateHud();
      return state.realMicStream;
    }

    if (state.realMicPromise) {
      return state.realMicPromise;
    }

    if (!state.origGetUserMedia) {
      state.realMicStatus = 'denied';
      state.realMicError = 'Microphone API unavailable';
      updateHud();
      return null;
    }

    state.realMicStatus = 'requesting';
    state.realMicError = '';
    updateHud();

    state.realMicPromise = (async () => {
      try {
        let stream = null;
        try {
          stream = await state.origGetUserMedia({
            audio: state.lastAudioConstraints || true,
          });
        } catch (firstErr) {
          if (state.lastAudioConstraints && state.lastAudioConstraints !== true) {
            stream = await state.origGetUserMedia({ audio: true });
          } else {
            throw firstErr;
          }
        }

        detachRealMicStream();
        ensureAudioPipeline();
        state.realMicStream = stream;
        state.realMicSource = state.audioCtx.createMediaStreamSource(stream);
        state.realMicSource.connect(state.realMicGain);
        state.realMicStatus = 'live';

        stream.getAudioTracks().forEach((track) => {
          track.addEventListener(
            'ended',
            () => {
              if (state.realMicStream === stream) {
                detachRealMicStream();
                state.realMicStatus = 'idle';
                updateHud();
              }
            },
            { once: true }
          );
        });

        syncMicRouting();
        updateHud();
        return stream;
      } catch (err) {
        state.realMicStatus = 'denied';
        state.realMicError = (err && err.message) || 'Mic permission denied';
        if (!state.enabled) {
          state.statusText = 'Paused (allow mic permission to talk)';
        }
        updateHud();
        return null;
      } finally {
        state.realMicPromise = null;
      }
    })();

    return state.realMicPromise;
  }

  // IMPORTANT: Rosetta Stone Sonic calls track.stop() during mic_check, AudioEnumerator,
  // and after every phrase (__stopMic). Return a FRESH MediaStreamDestination stream each
  // time so stopping an earlier track never kills the shared virtual microphone pipeline.
  function createVirtualStream() {
    ensureAudioPipeline();
    const dest = state.audioCtx.createMediaStreamDestination();
    state.masterGain.connect(dest);

    const stream = dest.stream;
    const tracks = stream.getAudioTracks();
    state.activeStreams.add(stream);

    let cleaned = false;
    let countedLive = false;
    const liveTimer = setTimeout(() => {
      if (!cleaned && tracks.length > 0 && tracks.every((t) => t.readyState === 'live')) {
        countedLive = true;
        state.liveMicCount += 1;
        state.lastLiveMicAt = Date.now();
        updateHud();
      }
    }, 60);

    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      clearTimeout(liveTimer);
      state.activeStreams.delete(stream);
      if (countedLive) {
        state.liveMicCount = Math.max(0, state.liveMicCount - 1);
      }
      try {
        state.masterGain.disconnect(dest);
      } catch {}
      updateHud();
    };

    for (const track of tracks) {
      const origStop = track.stop.bind(track);
      track.stop = function () {
        cleanup();
        return origStop();
      };
      track.addEventListener('ended', cleanup, { once: true });
    }

    return stream;
  }

  function installGetUserMediaHook() {
    if (!navigator.mediaDevices) return;
    const origGetUserMedia = navigator.mediaDevices.getUserMedia
      ? navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
      : null;
    state.origGetUserMedia = origGetUserMedia;

    const hookedGetUserMedia = async function (constraints) {
      if (state.powerOff) {
        if (origGetUserMedia) {
          return origGetUserMedia(constraints);
        }
        throw new Error('getUserMedia is not supported');
      }
      if (constraints && constraints.audio) {
        state.micRequested = true;
        state.lastAudioConstraints = constraints.audio;
        if (!state.enabled) {
          ensureRealMicConnected().catch(() => {});
        }
        updateHud();
        return createVirtualStream();
      }
      if (origGetUserMedia) {
        return origGetUserMedia(constraints);
      }
      throw new Error('getUserMedia is not supported');
    };

    try {
      Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
        value: hookedGetUserMedia,
        configurable: true,
        writable: true,
      });
      state.streamHooked = true;
    } catch {
      navigator.mediaDevices.getUserMedia = hookedGetUserMedia;
      state.streamHooked = true;
    }

    if (navigator.mediaDevices.enumerateDevices) {
      const origEnum = navigator.mediaDevices.enumerateDevices.bind(navigator.mediaDevices);
      const hookedEnum = async function () {
        if (state.powerOff) {
          return origEnum();
        }
        let devices = [];
        try {
          devices = await origEnum();
        } catch {}
        const hasAudioInput = devices.some((d) => d && d.kind === 'audioinput');
        if (!hasAudioInput) {
          return [
            ...devices,
            {
              deviceId: 'default',
              kind: 'audioinput',
              label: 'Rosetta Virtual Microphone',
              groupId: 'rosetta-virtual-mic',
              toJSON() {
                return {
                  deviceId: this.deviceId,
                  kind: this.kind,
                  label: this.label,
                  groupId: this.groupId,
                };
              },
            },
          ];
        }
        return devices;
      };
      try {
        Object.defineProperty(navigator.mediaDevices, 'enumerateDevices', {
          value: hookedEnum,
          configurable: true,
          writable: true,
        });
      } catch {
        navigator.mediaDevices.enumerateDevices = hookedEnum;
      }
    }
  }

  installGetUserMediaHook();

  function shouldSuppressPauseEvent(target, type, event) {
    if (
      type === 'visibilitychange' ||
      type === 'webkitvisibilitychange' ||
      type === 'mozvisibilitychange' ||
      type === 'pagehide' ||
      type === 'freeze'
    ) {
      return true;
    }
    if (type === 'blur') {
      return (
        !event ||
        event.target === window ||
        event.target === document ||
        (target === window && !event.relatedTarget)
      );
    }
    if (type === 'focusout') {
      return !event || !event.relatedTarget;
    }
    return false;
  }

  function installAntiPauseHook() {
    try {
      const pauseEvents = new Set([
        'blur',
        'focusout',
        'visibilitychange',
        'webkitvisibilitychange',
        'mozvisibilitychange',
        'pagehide',
        'freeze',
      ]);
      const listenerRegistry = new WeakMap();
      const origAdd = EventTarget.prototype.addEventListener;
      const origRemove = EventTarget.prototype.removeEventListener;

      EventTarget.prototype.addEventListener = function (type, listener, options) {
        if (
          (this === window || this === document) &&
          pauseEvents.has(type) &&
          (typeof listener === 'function' || (listener && typeof listener === 'object'))
        ) {
          const capture = Boolean(
            typeof options === 'boolean' ? options : options && options.capture
          );
          let entries = listenerRegistry.get(listener);
          if (!entries) {
            entries = [];
            listenerRegistry.set(listener, entries);
          }
          let record = entries.find(
            (e) => e.target === this && e.type === type && e.capture === capture
          );
          if (!record) {
            const wrapped = function (event) {
              if (!state.powerOff && !state.rosettaPauses && shouldSuppressPauseEvent(this, type, event)) {
                return;
              }
              if (typeof listener === 'function') {
                return listener.call(this, event);
              }
              if (typeof listener.handleEvent === 'function') {
                return listener.handleEvent(event);
              }
            };
            record = { target: this, type, capture, wrapped };
            entries.push(record);
          }
          return origAdd.call(this, type, record.wrapped, options);
        }
        return origAdd.call(this, type, listener, options);
      };

      EventTarget.prototype.removeEventListener = function (type, listener, options) {
        if (
          (this === window || this === document) &&
          pauseEvents.has(type) &&
          listener &&
          listenerRegistry.has(listener)
        ) {
          const capture = Boolean(
            typeof options === 'boolean' ? options : options && options.capture
          );
          const entries = listenerRegistry.get(listener);
          const idx = entries.findIndex(
            (e) => e.target === this && e.type === type && e.capture === capture
          );
          if (idx !== -1) {
            const wrapped = entries[idx].wrapped;
            entries.splice(idx, 1);
            return origRemove.call(this, type, wrapped, options);
          }
        }
        return origRemove.call(this, type, listener, options);
      };

      const origHasFocus = document.hasFocus ? document.hasFocus.bind(document) : null;
      if (origHasFocus) {
        try {
          Object.defineProperty(document, 'hasFocus', {
            configurable: true,
            writable: true,
            value: function () {
              if (!state.powerOff && !state.rosettaPauses) return true;
              return origHasFocus();
            },
          });
        } catch {}
      }

      const patchVisibilityProp = (prop, activeValue) => {
        const desc =
          Object.getOwnPropertyDescriptor(Document.prototype, prop) ||
          Object.getOwnPropertyDescriptor(document, prop);
        if (!desc || !desc.get) return;
        try {
          Object.defineProperty(document, prop, {
            configurable: true,
            enumerable: desc.enumerable,
            get: function () {
              if (!state.powerOff && !state.rosettaPauses) return activeValue;
              return desc.get.call(this);
            },
          });
        } catch {}
      };

      patchVisibilityProp('hidden', false);
      patchVisibilityProp('webkitHidden', false);
      patchVisibilityProp('visibilityState', 'visible');
      patchVisibilityProp('webkitVisibilityState', 'visible');

      const winBlurDesc = Object.getOwnPropertyDescriptor(window, 'onblur');
      if (winBlurDesc && winBlurDesc.configurable) {
        let userOnBlur = null;
        try {
          Object.defineProperty(window, 'onblur', {
            configurable: true,
            enumerable: true,
            get: () => userOnBlur,
            set: (fn) => {
              userOnBlur = fn;
              if (winBlurDesc.set) {
                winBlurDesc.set.call(
                  window,
                  typeof fn === 'function'
                    ? function (event) {
                        if (!state.powerOff && !state.rosettaPauses) return;
                        return fn.call(this, event);
                      }
                    : fn
                );
              }
            },
          });
        } catch {}
      }
    } catch {}
  }

  installAntiPauseHook();

  function cleanPhraseText(raw) {
    if (typeof raw !== 'string') return '';
    return raw
      .replace(/[\\u200B-\\u200D\\uFEFF]/g, '')
      .replace(/\\s+/g, ' ')
      .trim();
  }

  function cleanJsgfGrammar(grammar) {
    if (typeof grammar !== 'string') return '';
    const eqIdx = grammar.indexOf('=');
    let body = eqIdx !== -1 ? grammar.slice(eqIdx + 1) : grammar;
    const semiIdx = body.indexOf(';');
    if (semiIdx !== -1) body = body.slice(0, semiIdx);
    if (body.includes('|')) {
      body = body.split('|')[0];
    }
    body = body
      .replace(/\\/[\\d.]+\\//g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/[()[\\]{}*+]/g, ' ');
    return cleanPhraseText(body);
  }

  function normalizeCompareText(raw) {
    return cleanPhraseText(raw || '')
      .toLowerCase()
      .replace(/^[¿¡"'\\x60«»]+/, '')
      .replace(/[.!?¿¡,;:"'\\x60«»()]+$/g, '')
      .replace(/\\s+/g, ' ')
      .trim();
  }

  function extractPhraseFromValue(val) {
    if (!val) return '';
    if (typeof val === 'string') return cleanPhraseText(val);
    if (Array.isArray(val)) {
      const joinedParts = val
        .map((item) => {
          if (typeof item === 'string') return item;
          if (item && typeof item === 'object') {
            return item.basicText || item.text || item.actText || item.cueText || '';
          }
          return '';
        })
        .filter(Boolean);
      if (joinedParts.length === 1) return cleanPhraseText(joinedParts[0]);
      if (val.every((item) => typeof item === 'string')) {
        return cleanPhraseText(joinedParts[0] || '');
      }
      return cleanPhraseText(joinedParts.join(''));
    }
    if (typeof val === 'object') {
      const candidate =
        val.actText ||
        val.basicText ||
        val.text ||
        val.cueText ||
        val.phrase ||
        val.displayText ||
        val.expectedText ||
        val.targetText ||
        val.correctText ||
        val.speechText ||
        val.answer ||
        val.value ||
        val['#text'] ||
        (val.texts && extractPhraseFromValue(val.texts));
      return extractPhraseFromValue(candidate);
    }
    return '';
  }

  function recordSonicCommand(cmdStr, params) {
    if (!cmdStr || !params || typeof params !== 'object') return;
    let phrase = '';
    let isSingle = false;

    if (cmdStr === 'createListenForOnePhraseSession_SpeechEngine') {
      phrase = extractPhraseFromValue(params.phrase);
      isSingle = true;
    } else if (cmdStr === 'createReadingTrackerSession_SpeechEngine') {
      phrase = extractPhraseFromValue(params.text);
      isSingle = true;
    } else if (cmdStr === 'createListenForPhrasesSession_SpeechEngine') {
      if (typeof params.phrases === 'string') {
        phrase = cleanPhraseText(params.phrases);
        isSingle = true;
      } else if (Array.isArray(params.phrases) && params.phrases.length > 0) {
        phrase = extractPhraseFromValue(params.phrases[0]);
        isSingle = params.phrases.length === 1;
      }
    } else if (cmdStr === 'createOpenEndedSession_SpeechEngine') {
      if (Array.isArray(params.phrases) && params.phrases.length > 0) {
        phrase = extractPhraseFromValue(params.phrases[0]);
      } else {
        phrase = extractPhraseFromValue(params.phrases);
      }
    } else if (cmdStr === 'createGrammarSession_SpeechEngine') {
      phrase = cleanJsgfGrammar(params.grammar);
    } else if (cmdStr === 'createListenForKeyphrasesSession_SpeechEngine') {
      if (Array.isArray(params.keyphrases) && params.keyphrases.length > 0) {
        phrase = extractPhraseFromValue(params.keyphrases[0]);
      } else {
        phrase = extractPhraseFromValue(params.keyphrases);
      }
    } else if (cmdStr === 'createListenForSyllableSession_SpeechEngine') {
      phrase = cleanPhraseText(params.contextWord || params.syllable || '');
      isSingle = true;
    }

    if (phrase) {
      state.lastSonicPhrase = phrase;
      if (isSingle || !state.lastSonicSinglePhrase) {
        state.lastSonicSinglePhrase = phrase;
      }
      state.lastSonicPhraseAt = Date.now();
      state.lastSonicCmd = cmdStr;
    }
  }

  function installSonicWorkerHook() {
    try {
      if (window.Worker && window.Worker.prototype && window.Worker.prototype.postMessage) {
        const origPostMessage = window.Worker.prototype.postMessage;
        const wrappedPostMessage = function (message, transfer) {
          try {
            if (!state.powerOff) {
              if (message && message.msgType === 'command' && message.data && message.data.cmd_str) {
                recordSonicCommand(message.data.cmd_str, message.data.cmd_params);
              } else if (message && message.cmd_str) {
                recordSonicCommand(message.cmd_str, message.cmd_params);
              }
            }
          } catch {}
          if (arguments.length > 1) {
            return origPostMessage.call(this, message, transfer);
          }
          return origPostMessage.call(this, message);
        };
        try {
          Object.defineProperty(window.Worker.prototype, 'postMessage', {
            value: wrappedPostMessage,
            configurable: true,
            writable: true,
          });
        } catch {
          window.Worker.prototype.postMessage = wrappedPostMessage;
        }
      }
    } catch {}
  }

  installSonicWorkerHook();

  function getReactFiberFromDom(el) {
    if (!el || typeof el !== 'object') return null;
    try {
      const keys = Object.keys(el);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')) {
          return el[k];
        }
      }
    } catch {}
    return null;
  }

  function readActTextFromProps(props, expectedIdx) {
    if (!props || typeof props !== 'object') return '';
    const hasMismatchingSlot =
      props.slotOrder !== undefined &&
      expectedIdx !== '' &&
      String(props.slotOrder) !== String(expectedIdx);

    if (!hasMismatchingSlot) {
      if (typeof props.actText === 'string') {
        const cleaned = cleanPhraseText(props.actText);
        if (cleaned) return cleaned;
      }
      if (props.actText && typeof props.actText === 'object') {
        const cleaned = extractPhraseFromValue(props.actText);
        if (cleaned) return cleaned;
      }
      if (props.actData) {
        const fromData = extractPhraseFromValue(props.actData);
        if (fromData) return fromData;
      }
    }

    if (
      expectedIdx !== '' &&
      props.rawPathStepData &&
      props.rawPathStepData.acts &&
      Array.isArray(props.rawPathStepData.acts.act)
    ) {
      const numIdx = Number(expectedIdx);
      if (Number.isInteger(numIdx) && numIdx >= 0 && numIdx < props.rawPathStepData.acts.act.length) {
        const fromStep = extractPhraseFromValue(props.rawPathStepData.acts.act[numIdx]);
        if (fromStep) return fromStep;
      }
    }
    return '';
  }

  function extractReactActText(card, cardIdx) {
    const startNodes = [];
    if (card) startNodes.push(card);
    const header = card && card.querySelector('[data-qa="ActHeaderWrapperSoundTextContainer"]');
    if (header) startNodes.push(header);

    for (const domNode of startNodes) {
      const fiber = getReactFiberFromDom(domNode);
      if (!fiber) continue;

      let cur = fiber;
      for (let depth = 0; depth < 14 && cur; depth++) {
        const fromMemo = readActTextFromProps(cur.memoizedProps, cardIdx);
        if (fromMemo) return fromMemo;
        if (cur.stateNode && cur.stateNode.props) {
          const fromState = readActTextFromProps(cur.stateNode.props, cardIdx);
          if (fromState) return fromState;
        }
        cur = cur.return;
      }

      const queue = [fiber.child];
      let visited = 0;
      while (queue.length > 0 && visited < 40) {
        const node = queue.shift();
        if (!node) continue;
        visited++;
        const fromChild = readActTextFromProps(node.memoizedProps, cardIdx);
        if (fromChild) return fromChild;
        if (node.child) queue.push(node.child);
        if (node.sibling) queue.push(node.sibling);
      }
    }
    return '';
  }

  function base64ToArrayBuffer(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }

  function getLanguageCode() {
    return (window.zoom_course_vars && window.zoom_course_vars.target_language_rs_code) || 'ESP';
  }

  function computeSpeechGain(buffer) {
    let maxPeak = 0;
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
      const data = buffer.getChannelData(ch);
      const step = Math.max(1, Math.floor(data.length / 4000));
      for (let i = 0; i < data.length; i += step) {
        const abs = Math.abs(data[i]);
        if (abs > maxPeak) maxPeak = abs;
      }
    }
    if (maxPeak < 0.01) return 1.8;
    return Math.min(2.6, Math.max(1.0, 0.78 / maxPeak));
  }

  function getOrFetchAudioBuffer(text, overrideLanguageCode) {
    const languageCode = overrideLanguageCode || getLanguageCode();
    const cacheKey = text + '::' + languageCode + '::' + CONFIG.voiceName;
    if (state.cache.has(cacheKey)) return state.cache.get(cacheKey);

    const promise = (async () => {
      ensureAudioPipeline();
      const data = await requestTtsFromExtension({
        text,
        languageCode,
        voiceName: CONFIG.voiceName,
        stylePrompt: CONFIG.stylePrompt,
      });
      if (!data || !data.audioBase64) throw new Error('Missing audio payload');
      return await state.audioCtx.decodeAudioData(base64ToArrayBuffer(data.audioBase64));
    })().catch((err) => {
      state.cache.delete(cacheKey);
      throw err;
    });

    state.cache.set(cacheKey, promise);
    return promise;
  }

  function normalizeCalibrationPhrase(rawText) {
    const cleaned = cleanPhraseText(rawText || '');
    if (!cleaned) return '1, 2, 3, 4, 5';
    if (/^\\d+(?:\\s+\\d+)+$/.test(cleaned)) {
      return cleaned.replace(/\\s+/g, ', ');
    }
    return cleaned;
  }

  function stopActiveSpeech() {
    if (typeof state.activeSpeechStop === 'function') {
      try {
        state.activeSpeechStop();
      } catch {}
      state.activeSpeechStop = null;
    }
    state.speaking = false;
    syncMicRouting();
  }

  function parseSvgPoints(str) {
    if (!str) return [];
    const nums = String(str).match(/-?\\d*\\.?\\d+(?:e[+-]?\\d+)?/gi);
    if (!nums || nums.length < 2) return [];
    const pts = [];
    for (let i = 0; i + 1 < nums.length; i += 2) {
      pts.push({ x: parseFloat(nums[i]), y: parseFloat(nums[i + 1]) });
    }
    return pts;
  }

  function isFullBoxBounds(minX, minY, maxX, maxY, vbW, vbH) {
    const w = maxX - minX;
    const h = maxY - minY;
    return w >= vbW * 0.72 && h >= vbH * 0.72;
  }

  function classifySvgSource(svgText) {
    if (!svgText || typeof svgText !== 'string') return 'unknown';
    const lower = svgText.toLowerCase();
    const cleanedBody = svgText.replace(/<defs[\\s\\S]*?<\\/defs>/gi, '');

    let vbW = 24;
    let vbH = 24;
    const vbMatch = cleanedBody.match(/viewBox\\s*=\\s*["']\\s*[-\\d.]+\\s+[-\\d.]+\\s+([\\d.]+)\\s+([\\d.]+)/i);
    if (vbMatch) {
      const w = parseFloat(vbMatch[1]);
      const h = parseFloat(vbMatch[2]);
      if (w > 0 && h > 0) {
        vbW = w;
        vbH = h;
      }
    }

    if (
      /\\b(?:ic_)?(?:audio_)?pause\\b|pause_icon|ic_stop/i.test(lower) &&
      !/\\bplay\\b/i.test(lower)
    ) {
      return 'speaking';
    }

    let verticalRects = 0;
    const rectTags = cleanedBody.match(/<rect\\b[^>]*>/gi) || [];
    for (let i = 0; i < rectTags.length; i++) {
      const tag = rectTags[i];
      if (/fill\\s*=\\s*["'](?:none|transparent)["']/i.test(tag)) continue;
      const wM = tag.match(/\\bwidth\\s*=\\s*["']([\\d.]+)/i);
      const hM = tag.match(/\\bheight\\s*=\\s*["']([\\d.]+)/i);
      const w = wM ? parseFloat(wM[1]) : 0;
      const h = hM ? parseFloat(hM[1]) : 0;
      if (w <= 0 || h <= 0) continue;
      if (w >= vbW * 0.7 && h >= vbH * 0.7) continue;
      if (h > w * 1.15 && w <= vbW * 0.35) {
        verticalRects++;
      }
    }
    if (verticalRects >= 2) return 'speaking';

    let verticalLines = 0;
    const lineTags = cleanedBody.match(/<line\\b[^>]*>/gi) || [];
    for (let i = 0; i < lineTags.length; i++) {
      const tag = lineTags[i];
      const x1M = tag.match(/\\bx1\\s*=\\s*["']([\\d.-]+)/i);
      const x2M = tag.match(/\\bx2\\s*=\\s*["']([\\d.-]+)/i);
      const y1M = tag.match(/\\by1\\s*=\\s*["']([\\d.-]+)/i);
      const y2M = tag.match(/\\by2\\s*=\\s*["']([\\d.-]+)/i);
      if (!x1M || !x2M || !y1M || !y2M) continue;
      const dx = Math.abs(parseFloat(x2M[1]) - parseFloat(x1M[1]));
      const dy = Math.abs(parseFloat(y2M[1]) - parseFloat(y1M[1]));
      if (dx <= 2 && dy >= vbH * 0.2) verticalLines++;
    }
    if (verticalLines >= 2) return 'speaking';

    let trianglePolys = 0;
    let barPolys = 0;
    const polyTags = cleanedBody.match(/<polygon\\b[^>]*>/gi) || [];
    for (let i = 0; i < polyTags.length; i++) {
      const tag = polyTags[i];
      if (/fill\\s*=\\s*["'](?:none|transparent)["']/i.test(tag)) continue;
      const ptsM = tag.match(/points\\s*=\\s*["']([^"']+)/i);
      if (!ptsM) continue;
      const pts = parseSvgPoints(ptsM[1]);
      if (pts.length < 3) continue;
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const p of pts) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
      if (isFullBoxBounds(minX, minY, maxX, maxY, vbW, vbH)) continue;
      const bw = maxX - minX;
      const bh = maxY - minY;
      if (pts.length === 3) {
        trianglePolys++;
      } else if (pts.length === 4 && bh > bw * 1.15 && bw <= vbW * 0.35) {
        barPolys++;
      }
    }
    if (barPolys >= 2) return 'speaking';
    if (trianglePolys >= 1 && barPolys === 0) return 'triangle';

    let barSubpaths = 0;
    let triangleSubpaths = 0;
    const pathTags = cleanedBody.match(/<path\\b[^>]*>/gi) || [];
    for (let i = 0; i < pathTags.length; i++) {
      const tag = pathTags[i];
      if (/fill\\s*=\\s*["'](?:none|transparent)["']/i.test(tag)) continue;
      const dM = tag.match(/\\bd\\s*=\\s*["']([^"']+)/i);
      if (!dM) continue;
      const dStr = dM[1].trim();
      if (!dStr) continue;
      const segments = dStr.split(/(?=[Mm])/).map((s) => s.trim()).filter(Boolean);
      for (const seg of segments) {
        if (/[CcQqSsTtAa]/.test(seg)) continue;
        const zClosed = /[Zz]/.test(seg);
        const cmdCount = (seg.match(/[MmLlHhVv]/g) || []).length;
        if (zClosed && (cmdCount === 4 || cmdCount === 5)) {
          barSubpaths++;
        } else if (zClosed && cmdCount === 3) {
          triangleSubpaths++;
        }
      }
    }
    if (barSubpaths >= 2 && triangleSubpaths === 0) return 'speaking';
    if (triangleSubpaths >= 1 && barSubpaths === 0) return 'triangle';

    return 'unknown';
  }

  function classifyAudioUrl(urlStr) {
    if (!urlStr || typeof urlStr !== 'string') return 'unknown';
    const trimmed = urlStr.trim();
    if (!trimmed || trimmed === 'none') return 'unknown';

    let url = trimmed;
    const cssUrlMatch = trimmed.match(/url\\(\\s*["']?([^"')]+)["']?\\s*\\)/i);
    if (cssUrlMatch) {
      url = cssUrlMatch[1];
    }

    if (url.startsWith('data:image/svg+xml')) {
      try {
        let svgText = '';
        const commaIdx = url.indexOf(',');
        if (commaIdx !== -1) {
          const meta = url.slice(0, commaIdx).toLowerCase();
          const body = url.slice(commaIdx + 1);
          if (meta.includes(';base64')) {
            svgText = atob(body.replace(/\\s+/g, ''));
          } else {
            svgText = decodeURIComponent(body);
          }
        }
        const res = classifySvgSource(svgText);
        if (res !== 'unknown') return res;
      } catch {}
    }

    const lower = url.toLowerCase();
    if (/ic_audio_rest|audio_rest|ic_play_rest|play_rest|ic_audio_hover|audio_hover|ic_audio_disabled/.test(lower)) {
      return 'triangle';
    }
    if (/ic_audio_pause|audio_pause|ic_pause|pause_rest|pause_active|ic_audio_playing|audio_playing|ic_audio_active|audio_active|ic_audio_on|audio_on|ic_audio_stop|audio_stop/.test(lower)) {
      return 'speaking';
    }
    if (lower.includes('pause') || lower.includes('playing')) {
      return 'speaking';
    }
    return 'unknown';
  }

  function classifyInlineSvg(svgEl) {
    if (!svgEl) return 'unknown';
    const fromMarkup = classifySvgSource(svgEl.outerHTML || '');
    if (fromMarkup !== 'unknown') return fromMarkup;

    try {
      const shapes = svgEl.querySelectorAll('rect, path, polygon, line');
      const bars = [];
      const svgRect = svgEl.getBoundingClientRect ? svgEl.getBoundingClientRect() : null;
      const maxW = svgRect && svgRect.width > 0 ? svgRect.width : 32;
      const maxH = svgRect && svgRect.height > 0 ? svgRect.height : 32;
      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i];
        const cs = window.getComputedStyle(s);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        if (
          (cs.fill === 'none' || cs.fill === 'transparent') &&
          (cs.stroke === 'none' || cs.stroke === 'transparent')
        ) {
          continue;
        }
        const r = s.getBoundingClientRect ? s.getBoundingClientRect() : null;
        if (!r || r.width <= 0 || r.height <= 0) continue;
        if (r.width >= maxW * 0.7 && r.height >= maxH * 0.7) continue;
        if (r.height > r.width * 1.2 && r.width <= maxW * 0.35) {
          bars.push(r);
        }
      }
      if (bars.length === 2 && Math.abs(bars[0].left - bars[1].left) >= 2) {
        return 'speaking';
      }
    } catch {}
    return 'unknown';
  }

  function inspectRosettaAudioButton(btn) {
    if (!btn || !btn.isConnected) return 'unknown';
    const nodes = [btn].concat(Array.from(btn.querySelectorAll('*')));

    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      const qa = ((node.getAttribute && node.getAttribute('data-qa')) || '').toLowerCase();
      const aria = (
        (node.getAttribute && (node.getAttribute('aria-label') || node.getAttribute('title'))) ||
        ''
      ).toLowerCase();

      if (
        qa.includes('audioactive') ||
        qa.includes('audiopause') ||
        qa.includes('audioplaying') ||
        qa.includes('audio-active') ||
        qa.includes('audio-pause') ||
        qa.includes('audio_active') ||
        qa.includes('audio_pause') ||
        qa.includes('rsicon-pause')
      ) {
        return 'speaking';
      }
      if (aria && (aria.includes('pause') || aria.includes('stop audio') || aria.includes('playing'))) {
        return 'speaking';
      }

      if (node.tagName === 'IMG' && node.getAttribute('src')) {
        const res = classifyAudioUrl(node.getAttribute('src'));
        if (res === 'speaking') return 'speaking';
      }

      if (node.style && node.style.backgroundImage && node.style.backgroundImage !== 'none') {
        const res = classifyAudioUrl(node.style.backgroundImage);
        if (res === 'speaking') return 'speaking';
      }

      try {
        const bg = window.getComputedStyle(node).backgroundImage;
        if (bg && bg !== 'none') {
          const res = classifyAudioUrl(bg);
          if (res === 'speaking') return 'speaking';
        }
      } catch {}

      if (node.tagName && node.tagName.toLowerCase() === 'svg') {
        const res = classifyInlineSvg(node);
        if (res === 'speaking') return 'speaking';
      }
    }

    try {
      let cur = getReactFiberFromDom(btn);
      for (let d = 0; d < 4 && cur; d++) {
        const p = cur.memoizedProps;
        if (p && typeof p === 'object') {
          if (
            p.isPlaying === true ||
            p.playing === true ||
            p.isAudioPlaying === true ||
            p.audioPlaying === true
          ) {
            return 'speaking';
          }
          const iconStr = String(p.iconName || p.icon || p.name || p.src || '').toLowerCase();
          if (
            iconStr &&
            (iconStr.includes('pause') ||
              iconStr.includes('audioactive') ||
              iconStr.includes('audio_active') ||
              iconStr.includes('playing'))
          ) {
            return 'speaking';
          }
        }
        cur = cur.return;
      }
    } catch {}

    return 'triangle';
  }

  function isRosettaAudioButtonCandidate(el) {
    if (!el || !el.isConnected) return false;
    if (el.closest && el.closest('#rs-voice-automator-hud')) return false;
    if (el.closest && el.closest('[data-qa="CalibrationWindow"]')) return false;
    const qa = (el.getAttribute && el.getAttribute('data-qa')) || '';
    if (qa.includes('GlobalPause') || qa.includes('SkipActButton') || qa.includes('Pathstep')) {
      return false;
    }
    return isDomVisible(el);
  }

  function findCardAudioButton(card) {
    if (!card || !card.isConnected) return null;
    const selectors =
      '[data-qa^="RSIcon-audio"], [data-qa*="audioActive"], [data-qa*="audioPause"], [data-qa*="audioPlay"], [data-qa*="AudioIcon"]';
    const candidates = Array.from(card.querySelectorAll(selectors));
    for (const el of candidates) {
      if (isRosettaAudioButtonCandidate(el)) return el;
    }
    return null;
  }

  function findAllRosettaAudioButtons() {
    const selectors =
      '[data-qa^="RSIcon-audio"], [data-qa*="audioActive"], [data-qa*="audioPause"], [data-qa*="audioPlay"], [data-qa*="AudioIcon"]';
    const scope = document.querySelector('[data-qa="CoursePlayerMainPathStepLayout"]') || document;
    const nodes = Array.from(scope.querySelectorAll(selectors));
    const result = [];
    for (const el of nodes) {
      if (isRosettaAudioButtonCandidate(el)) {
        result.push(el);
      }
    }
    return result;
  }

  function interruptForRosettaAudio() {
    const interruptedKey = state.activeSpeechKey;
    const wasActive = Boolean(state.speaking || typeof state.activeSpeechStop === 'function');
    if (wasActive) {
      stopActiveSpeech();
      if (interruptedKey && state.lastSpokenKey === interruptedKey) {
        state.lastSpokenKey = '';
        state.lastSpokenAt = 0;
      }
      if (state.enabled) {
        state.statusText = 'Rosetta Stone speaking — waiting...';
        updateHud();
      }
    }
  }

  function syncRosettaAudioState() {
    const buttons = findAllRosettaAudioButtons();
    let isSpeakingNow = false;
    for (let i = 0; i < buttons.length; i++) {
      if (inspectRosettaAudioButton(buttons[i]) === 'speaking') {
        isSpeakingNow = true;
        break;
      }
    }
    const now = Date.now();
    if (isSpeakingNow) {
      state.rosettaAudioLastSpeakingAt = now;
      if (!state.rosettaAudioSpeaking) {
        state.rosettaAudioSpeaking = true;
        clearTimeout(state.rosettaAudioPostTimer);
        state.rosettaAudioPostTimer = null;
      }
      interruptForRosettaAudio();
    } else if (state.rosettaAudioSpeaking) {
      state.rosettaAudioSpeaking = false;
      state.rosettaAudioLastFinishedAt = now;
      clearTimeout(state.rosettaAudioPostTimer);
      state.rosettaAudioPostTimer = setTimeout(() => {
        state.rosettaAudioPostTimer = null;
        if (state.enabled && !state.speaking) {
          scanAndRun();
        }
      }, 1020);
      if (state.enabled && !state.speaking) {
        state.statusText = 'Prompt finished — waiting 1s...';
        updateHud();
      }
    }
    return state.rosettaAudioSpeaking;
  }

  function resolveClickableFromSelector(scope, selector, excludedSubstrings) {
    if (!scope) return null;
    const nodes = Array.from(scope.querySelectorAll(selector));
    for (const node of nodes) {
      const btn =
        (node.closest &&
          node.closest('button, [role="button"], [data-qa="ContinueButton"], [data-qa="PromptButton"]')) ||
        node;
      if (!isDomVisible(btn) && !isDomVisible(node)) continue;
      if (btn.disabled || btn.getAttribute('aria-disabled') === 'true') continue;
      const label = cleanPhraseText(
        btn.textContent || node.textContent || btn.getAttribute('aria-label') || ''
      ).toLowerCase();
      if (
        excludedSubstrings &&
        excludedSubstrings.some((ex) => label.includes(ex))
      ) {
        continue;
      }
      return btn;
    }
    return null;
  }

  function findModalActionButton(root, exactLabels, excludedSubstrings) {
    if (!root) return null;
    const candidates = Array.from(
      root.querySelectorAll('button, [role="button"], [data-qa="ContinueButton"], [data-qa="PromptButton"], a, [data-qa]')
    );
    const items = [];
    const seenBtns = new Set();
    for (const rawEl of candidates) {
      const btn =
        (rawEl.closest &&
          rawEl.closest('button, [role="button"], [data-qa="ContinueButton"], [data-qa="PromptButton"]')) ||
        rawEl;
      if (seenBtns.has(btn)) continue;
      if (!isDomVisible(btn) && !isDomVisible(rawEl)) continue;
      if (btn.disabled || btn.getAttribute('aria-disabled') === 'true') continue;
      if (btn.querySelector && btn.querySelector('button')) continue;
      const rawLabel = cleanPhraseText(
        btn.textContent || rawEl.textContent || btn.getAttribute('aria-label') || ''
      ).toLowerCase();
      const label = rawLabel.replace(/[!.,:;]+$/g, '').trim();
      if (!label || label.length > 48) continue;
      if (
        excludedSubstrings &&
        excludedSubstrings.some((ex) => label.includes(ex))
      ) {
        continue;
      }
      seenBtns.add(btn);
      items.push({ el: btn, label });
    }

    for (const target of exactLabels) {
      const hit = items.find((item) => item.label === target);
      if (hit) return hit.el;
    }
    for (const target of exactLabels) {
      if (target.length < 4) continue;
      const hit = items.find((item) => item.label.startsWith(target));
      if (hit) return hit.el;
    }
    return null;
  }

  function getVisibleModalRoots() {
    const roots = [];
    const seen = new Set();
    const pushIfActive = (el) => {
      if (!el || seen.has(el)) return;
      if (!isContainerActive(el, '[data-qa], button, [role="button"], select, span, h1, h2, h3')) {
        return;
      }
      seen.add(el);
      roots.push(el);
    };

    const calWin = document.querySelector('[data-qa="CalibrationWindow"]');
    if (calWin) pushIfActive(calWin);

    const modalContainer = document.getElementById('modal-container');
    if (modalContainer) {
      const children = Array.from(modalContainer.children || []);
      for (const child of children) {
        pushIfActive(child);
      }
      pushIfActive(modalContainer);
    }

    document.querySelectorAll('[role="dialog"], [aria-modal="true"]').forEach(pushIfActive);
    return roots;
  }

  function inspectMicCalibrationModal() {
    const EXCLUDED_BTNS = [
      'without speech',
      'sin voz',
      'cancel',
      'cancelar',
      'refresh',
      'tips',
      'help',
      'close',
    ];
    const roots = getVisibleModalRoots();

    for (const root of roots) {
      const calRoot =
        (root.getAttribute && root.getAttribute('data-qa') === 'CalibrationWindow'
          ? root
          : root.querySelector('[data-qa="CalibrationWindow"]')) || root;

      const isCalibrationWin =
        (calRoot.getAttribute && calRoot.getAttribute('data-qa') === 'CalibrationWindow') ||
        Boolean(root.querySelector('[data-qa="CalibrationWindow"]')) ||
        Boolean(calRoot.querySelector('[data-qa="mic_calibration_begin"]')) ||
        Boolean(calRoot.querySelector('[data-qa="mic_calibration_text_act_label"]')) ||
        Boolean(calRoot.querySelector('[data-qa="mic_calibration_checking_microphone"]')) ||
        Boolean(calRoot.querySelector('[data-qa="CalibrateMeter"]'));

      const calText = cleanPhraseText(calRoot.textContent || '').toLowerCase();
      const fullText = cleanPhraseText(root.textContent || '').toLowerCase();
      const combinedText = calText || fullText;

      if (
        !isCalibrationWin &&
        !combinedText.includes('microphone') &&
        !combinedText.includes('calibrate') &&
        !combinedText.includes('audio input')
      ) {
        continue;
      }

      // 1. Check RETRY stage first (e.g. "Microphone check unsuccessful" + "Try again" / "Retry")
      const retryBtn =
        resolveClickableFromSelector(
          calRoot,
          '[data-qa="mic_calibration_try_again"], [data-qa="mic_calibration_retry"], [data-qa*="try_again"], [data-qa*="retry"]',
          EXCLUDED_BTNS
        ) ||
        findModalActionButton(
          calRoot,
          [
            'try again',
            'retry',
            'try microphone again',
            'test again',
            'intentar de nuevo',
            'reintentar',
          ],
          EXCLUDED_BTNS
        );

      const hasRetryText =
        combinedText.includes('unsuccessful') ||
        combinedText.includes('audio input was not detected') ||
        combinedText.includes('microphone check failed') ||
        combinedText.includes("didn't catch") ||
        combinedText.includes('did not catch') ||
        combinedText.includes("couldn't hear") ||
        combinedText.includes('could not hear') ||
        combinedText.includes('try again');

      if (retryBtn) {
        return {
          stage: 'retry',
          root: calRoot,
          button: retryBtn,
          phrase: '1, 2, 3, 4, 5',
          languageCode: 'ENG',
        };
      }
      if (hasRetryText) {
        const fallbackRetryBtn = findModalActionButton(
          calRoot,
          ['begin', 'start', 'ok', 'continue'],
          EXCLUDED_BTNS
        );
        if (fallbackRetryBtn) {
          return {
            stage: 'retry',
            root: calRoot,
            button: fallbackRetryBtn,
            phrase: '1, 2, 3, 4, 5',
            languageCode: 'ENG',
          };
        }
      }

      // 2. Check INTRO stage BEFORE Active ("Let's make sure your microphone is set up properly" + "Begin")
      const beginQaBtn = resolveClickableFromSelector(
        calRoot,
        '[data-qa="mic_calibration_begin"]',
        EXCLUDED_BTNS
      );
      const isIntroText =
        Boolean(calRoot.querySelector('[data-qa="mic_calibration_start_next_prompt"]')) ||
        Boolean(calRoot.querySelector('[data-qa="mic_calibration_set_up_prompt"]')) ||
        combinedText.includes('on the next step') ||
        combinedText.includes('set up properly') ||
        combinedText.includes('following microphone');

      const beginBtn =
        beginQaBtn ||
        (isIntroText
          ? findModalActionButton(
              calRoot,
              ['begin', 'start', 'next', 'empezar', 'comenzar'],
              EXCLUDED_BTNS
            )
          : null);

      if (beginBtn || (isIntroText && !combinedText.includes('checking microphone'))) {
        if (beginBtn) {
          return {
            stage: 'intro',
            root: calRoot,
            button: beginBtn,
            phrase: '1, 2, 3, 4, 5',
            languageCode: 'ENG',
          };
        }
        return {
          stage: 'wait',
          root: calRoot,
          phrase: '1, 2, 3, 4, 5',
          languageCode: 'ENG',
        };
      }

      // 3. Check SUCCESS stage BEFORE Active ("Microphone check successful" / "You're all set!" + "Continue")
      const hasSuccessCopy =
        (combinedText.includes('successful') ||
          combinedText.includes('all set') ||
          combinedText.includes('calibration complete') ||
          combinedText.includes('microphone is ready') ||
          combinedText.includes('ready to go')) &&
        !combinedText.includes('unsuccessful') &&
        !combinedText.includes('on the next step');

      const doneLabels = hasSuccessCopy
        ? ['continue', 'ok', 'done', 'finish', 'next', 'start', 'continuar']
        : ['continue', 'ok', 'done', 'finish', 'continuar'];

      const doneBtn =
        resolveClickableFromSelector(
          calRoot,
          '[data-qa="mic_calibration_continue"], [data-qa*="calibration_success"] button',
          EXCLUDED_BTNS
        ) || findModalActionButton(calRoot, doneLabels, EXCLUDED_BTNS);

      if ((hasSuccessCopy || doneBtn) && doneBtn) {
        return {
          stage: 'success',
          root: calRoot,
          button: doneBtn,
        };
      }

      // 4. ACTIVE calibration stage ("Checking microphone..." + "1 2 3 4 5")
      const labelEl = calRoot.querySelector('[data-qa="mic_calibration_text_act_label"]');
      const hasActiveMarkers =
        Boolean(labelEl) ||
        Boolean(calRoot.querySelector('[data-qa="mic_calibration_checking_microphone"]')) ||
        Boolean(calRoot.querySelector('[data-qa="CalibrateMeter"]')) ||
        combinedText.includes('checking microphone') ||
        combinedText.includes('please say') ||
        isCalibrationWin;

      if (hasActiveMarkers) {
        let rawPrompt = cleanPhraseText((labelEl && labelEl.textContent) || '');
        if (!rawPrompt) {
          const match = (calRoot.textContent || '').match(/\\b1\\s+2\\s+3\\s+4\\s+5\\b/);
          if (match) rawPrompt = match[0];
        }
        const phrase = normalizeCalibrationPhrase(rawPrompt || '1 2 3 4 5');
        const isEnglishOrDigits =
          /^[\\d\\s,.;:!?-]+$/.test(phrase) ||
          combinedText.includes('checking microphone') ||
          combinedText.includes('please say') ||
          isCalibrationWin;

        return {
          stage: 'active',
          root: calRoot,
          phrase,
          rawText: rawPrompt || '1 2 3 4 5',
          languageCode: isEnglishOrDigits ? 'ENG' : getLanguageCode(),
        };
      }
    }

    return null;
  }

  function handleMicCalibrationUi() {
    const calState = inspectMicCalibrationModal();
    if (!calState) {
      const modalContainer = document.getElementById('modal-container');
      const hasOpenModal =
        modalContainer && modalContainer.children && modalContainer.children.length > 0;
      if (!hasOpenModal || document.querySelector('[data-qa^="ActComponent-"]')) {
        state.micSetupRetryCount = 0;
      }
      return false;
    }

    const now = Date.now();
    if (calState.phrase && now - state.lastCalibrationPrefetchAt > 1500) {
      state.lastCalibrationPrefetchAt = now;
      getOrFetchAudioBuffer(calState.phrase, calState.languageCode || 'ENG').catch(() => {});
    }

    if (!state.enabled) {
      return false;
    }

    if (calState.stage === 'wait') {
      stopActiveSpeech();
      return true;
    }

    if (calState.stage === 'intro' && calState.button) {
      stopActiveSpeech();
      if (now - state.lastCalibrationActionAt < 900) return true;
      state.lastCalibrationActionAt = now;
      state.micSetupRetryCount = 0;
      state.lastSpokenKey = '';
      state.lastSpokenAt = 0;
      state.retryCountForKey = 0;
      state.lastErrorKey = '';
      state.lastErrorAt = 0;
      state.statusText = 'Clicking Begin for mic check...';
      updateHud();
      ensureAudioPipeline();
      clickChoiceElement(calState.button, 'modal');
      setTimeout(scanAndRun, 350);
      return true;
    }

    if (calState.stage === 'retry' && calState.button) {
      stopActiveSpeech();
      if (state.micSetupRetryCount >= 10) {
        state.statusText = 'Mic check failed 10x — check audio';
        updateHud();
        return true;
      }
      if (now - state.lastCalibrationActionAt < 900) return true;
      state.lastCalibrationActionAt = now;
      state.micSetupRetryCount += 1;
      state.lastSpokenKey = '';
      state.lastSpokenAt = 0;
      state.retryCountForKey = 0;
      state.lastErrorKey = '';
      state.lastErrorAt = 0;
      state.statusText = 'Mic check retry #' + state.micSetupRetryCount + '...';
      updateHud();
      ensureAudioPipeline();
      clickChoiceElement(calState.button, 'modal');
      setTimeout(scanAndRun, 350);
      return true;
    }

    if (calState.stage === 'success' && calState.button) {
      stopActiveSpeech();
      if (now - state.lastCalibrationActionAt < 900) return true;
      state.lastCalibrationActionAt = now;
      state.micSetupRetryCount = 0;
      state.lastSpokenKey = '';
      state.lastSpokenAt = 0;
      state.statusText = 'Microphone check complete';
      updateHud();
      clickChoiceElement(calState.button, 'modal');
      setTimeout(scanAndRun, 350);
      return true;
    }

    return false;
  }

  function inspectResetPathModal() {
    const candidates = [];
    const seenRoots = new Set();
    const addRoot = (el) => {
      if (!el || seenRoots.has(el)) return;
      if (!isContainerActive(el, 'button, [role="button"], [data-qa]')) return;
      seenRoots.add(el);
      candidates.push(el);
    };

    const explicitModal = document.querySelector('[data-qa="ResetPathModal"]');
    if (explicitModal) addRoot(explicitModal);
    for (const root of getVisibleModalRoots()) {
      addRoot(root);
    }

    for (const root of candidates) {
      const innerModal =
        root.getAttribute && root.getAttribute('data-qa') === 'ResetPathModal'
          ? root
          : root.querySelector('[data-qa="ResetPathModal"]');
      const scope = innerModal || root;
      const fullText = cleanPhraseText(scope.textContent || '').toLowerCase();
      const hasYesSpan = Boolean(scope.querySelector('[data-qa="reset_path_yes"]'));
      const hasRestartOnlyYesSpan = Boolean(
        scope.querySelector('[data-qa="reset_path_only_yes"]')
      );
      const hasRestartOnlyMain = Boolean(
        scope.querySelector('[data-qa="reset_path_only_main"]')
      );
      const isResetPrompt =
        Boolean(innerModal) ||
        hasYesSpan ||
        hasRestartOnlyYesSpan ||
        hasRestartOnlyMain ||
        fullText.includes('continue your current progress') ||
        fullText.includes('reset your score and restart') ||
        (fullText.includes('reset my score') &&
          (fullText.includes('yes, continue') || fullText.includes('yes, reset my score')));

      if (!isResetPrompt) continue;

      const yesSpan = scope.querySelector('[data-qa="reset_path_yes"]');
      if (yesSpan) {
        const yesBtn =
          (yesSpan.closest &&
            yesSpan.closest('button, [role="button"], [data-qa="PromptButton"]')) ||
          yesSpan;
        if (
          isDomVisible(yesBtn) &&
          !yesBtn.disabled &&
          yesBtn.getAttribute('aria-disabled') !== 'true' &&
          !(yesBtn.querySelector && yesBtn.querySelector('[data-qa="reset_path_no"]'))
        ) {
          return { root: scope, button: yesBtn, isRestartOnly: false };
        }
      }

      const restartYesSpan = scope.querySelector('[data-qa="reset_path_only_yes"]');
      if (restartYesSpan) {
        const restartBtn =
          (restartYesSpan.closest &&
            restartYesSpan.closest('button, [role="button"], [data-qa="PromptButton"]')) ||
          restartYesSpan;
        if (
          isDomVisible(restartBtn) &&
          !restartBtn.disabled &&
          restartBtn.getAttribute('aria-disabled') !== 'true' &&
          !(
            restartBtn.querySelector &&
            restartBtn.querySelector('[data-qa="reset_path_only_no"]')
          )
        ) {
          return { root: scope, button: restartBtn, isRestartOnly: true };
        }
      }

      const buttons = Array.from(scope.querySelectorAll('button, [role="button"]'));
      for (const btn of buttons) {
        if (!isDomVisible(btn)) continue;
        if (btn.disabled || btn.getAttribute('aria-disabled') === 'true') continue;
        if (btn.querySelector && btn.querySelector('button')) continue;
        if (
          btn.querySelector &&
          (btn.querySelector('[data-qa="reset_path_no"]') ||
            btn.querySelector('[data-qa="reset_path_only_no"]'))
        ) {
          continue;
        }
        const label = cleanPhraseText(
          btn.textContent || btn.getAttribute('aria-label') || ''
        ).toLowerCase();
        if (!label || label.length > 120) continue;
        if (
          label.startsWith('no,') ||
          label === 'no' ||
          label.includes('return me to the home screen')
        ) {
          continue;
        }
        if (
          label === 'yes, continue my current progress' ||
          label.startsWith('yes, continue') ||
          (label.startsWith('yes') && label.includes('continue'))
        ) {
          return { root: scope, button: btn, isRestartOnly: false };
        }
      }

      if (!hasYesSpan && !fullText.includes('continue your current progress')) {
        for (const btn of buttons) {
          if (!isDomVisible(btn)) continue;
          if (btn.disabled || btn.getAttribute('aria-disabled') === 'true') continue;
          if (btn.querySelector && btn.querySelector('button')) continue;
          if (
            btn.querySelector &&
            (btn.querySelector('[data-qa="reset_path_no"]') ||
              btn.querySelector('[data-qa="reset_path_only_no"]'))
          ) {
            continue;
          }
          const label = cleanPhraseText(
            btn.textContent || btn.getAttribute('aria-label') || ''
          ).toLowerCase();
          if (!label || label.length > 120) continue;
          if (
            label === 'yes, reset my score and restart' ||
            (label.startsWith('yes, reset') && label.includes('restart'))
          ) {
            return { root: scope, button: btn, isRestartOnly: true };
          }
        }
      }
    }

    return null;
  }

  function handleResetPathModal() {
    const resetState = inspectResetPathModal();
    if (!resetState || !resetState.button) return false;
    if (resetState.isRestartOnly && !state.enabled && !(state.agent && state.agent.enabled)) {
      return true;
    }

    const now = Date.now();
    if (now - state.lastResetModalActionAt < 900) return true;
    state.lastResetModalActionAt = now;
    if (resetState.isRestartOnly) {
      state.lastSpokenKey = '';
      state.lastSelectedKey = '';
      state.lastTypedKey = '';
      state.lastErrorKey = '';
      state.agentRetryingStep = null;
      state.agentActiveWorkStep = null;
      state.agentRetryEntered = false;
      state.agentRetryIdleSince = 0;
      state.agentNeedsForwardResume = false;
      state.agentReturnStep = 0;
      state.agentCircleRetryCounts = {};
      state.agentRetriedPendingSteps = {};
      state.agentUnfinishedSteps = {};
      state.agentKnownCorrectSteps = {};
      state.agentSkippedGreenStep = null;
      state.statusText = 'Restarting review activity...';
    } else {
      state.statusText = 'Continuing current progress...';
    }
    updateHud();
    clickChoiceElement(resetState.button, 'modal');
    setTimeout(scanAndRun, 450);
    return true;
  }

  function findActiveVoiceTask() {
    const calState = inspectMicCalibrationModal();
    if (calState && calState.stage === 'active' && calState.phrase) {
      return {
        index: 'calibration',
        text: calState.phrase,
        rawText: calState.rawText || calState.phrase,
        languageCode: calState.languageCode || 'ENG',
        source: 'calibration',
        isCalibration: true,
        card: calState.root,
        idleMic: null,
        activeMic: null,
        anyMic: null,
        hasError: false,
      };
    }

    const cards = Array.from(document.querySelectorAll('[data-qa^="ActComponent-"]'));
    for (const card of cards) {
      const qa = card.getAttribute('data-qa') || '';
      const idx = qa.replace('ActComponent-', '');
      const sreBox = card.querySelector('[data-qa="SREEchoBox"]');
      const errBox = card.querySelector('[data-qa="SREEchoBoxErrorWrapper"]');
      const idleMic = card.querySelector('[data-qa^="RSIcon-mic-"]');
      const activeMic = card.querySelector('[data-qa^="RSIcon-micActive-"]');
      const anyMic = idleMic || activeMic || card.querySelector('[data-qa*="mic"]');
      if (!sreBox && !anyMic) continue;

      const textEl = card.querySelector('[data-qa^="ActText-"]');
      const domText = cleanPhraseText((textEl && textEl.textContent) || '');
      let text = domText;
      let source = domText ? 'dom' : '';

      if (!text) {
        text = extractReactActText(card, idx);
        if (text) source = 'react';
      }

      if (!text) {
        const isFreshSonic =
          state.lastSonicPhraseAt && Date.now() - state.lastSonicPhraseAt < 30000;
        if (state.lastSonicSinglePhrase && (activeMic || state.liveMicCount > 0 || isFreshSonic)) {
          text = state.lastSonicSinglePhrase;
          source = 'sonic';
        } else if (state.lastSonicPhrase && (activeMic || state.liveMicCount > 0 || isFreshSonic)) {
          text = state.lastSonicPhrase;
          source = 'sonic';
        }
      }

      const boxText = ((sreBox && sreBox.textContent) || '').toLowerCase();
      const hasError =
        Boolean(errBox) || boxText.includes('hear you') || boxText.includes('try again');

      if (text) {
        return {
          index: idx,
          text,
          source,
          card,
          idleMic,
          activeMic,
          anyMic,
          hasError,
        };
      }
    }
    return null;
  }

  function prefetchAllVisibleCards() {
    if (!CONFIG.preFetchAllVisible) return;
    document.querySelectorAll('[data-qa^="ActComponent-"]').forEach((card) => {
      const qa = card.getAttribute('data-qa') || '';
      const idx = qa.replace('ActComponent-', '');
      const textEl = card.querySelector('[data-qa^="ActText-"]');
      const phrase =
        cleanPhraseText((textEl && textEl.textContent) || '') || extractReactActText(card, idx);
      if (phrase) getOrFetchAudioBuffer(phrase).catch(() => {});
    });
  }

  function findPropsMatching(domEl, predicate) {
    const fiber = getReactFiberFromDom(domEl);
    if (!fiber) return null;

    let cur = fiber;
    for (let depth = 0; depth < 24 && cur; depth++) {
      if (cur.memoizedProps && predicate(cur.memoizedProps)) {
        return cur.memoizedProps;
      }
      if (cur.stateNode && cur.stateNode.props && predicate(cur.stateNode.props)) {
        return cur.stateNode.props;
      }
      cur = cur.return;
    }

    const queue = [fiber.child];
    let visited = 0;
    while (queue.length > 0 && visited < 80) {
      const node = queue.shift();
      if (!node) continue;
      visited++;
      if (node.memoizedProps && predicate(node.memoizedProps)) {
        return node.memoizedProps;
      }
      if (node.child) queue.push(node.child);
      if (node.sibling) queue.push(node.sibling);
    }
    return null;
  }

  function collectFiberPropsList(domEl, maxUp = 24, maxDown = 80) {
    const list = [];
    const seen = new Set();
    const fiber = getReactFiberFromDom(domEl);
    if (!fiber) return list;

    const pushProps = (p) => {
      if (p && typeof p === 'object' && !seen.has(p)) {
        seen.add(p);
        list.push(p);
      }
    };

    let cur = fiber;
    for (let depth = 0; depth < maxUp && cur; depth++) {
      pushProps(cur.memoizedProps);
      if (cur.stateNode && cur.stateNode.props) {
        pushProps(cur.stateNode.props);
      }
      cur = cur.return;
    }

    const queue = [fiber.child];
    let visited = 0;
    while (queue.length > 0 && visited < maxDown) {
      const node = queue.shift();
      if (!node) continue;
      visited++;
      pushProps(node.memoizedProps);
      if (node.child) queue.push(node.child);
      if (node.sibling) queue.push(node.sibling);
    }

    return list;
  }

  function isDomVisible(el) {
    if (!el || !el.isConnected) return false;
    try {
      const style = window.getComputedStyle(el);
      if (
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        parseFloat(style.opacity || '1') <= 0.01
      ) {
        return false;
      }
    } catch {}
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function isContainerActive(container, childSelector) {
    if (!container || !container.isConnected) return false;
    try {
      const style = window.getComputedStyle(container);
      if (
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        parseFloat(style.opacity || '1') <= 0.01
      ) {
        return false;
      }
    } catch {}
    if (isDomVisible(container)) return true;
    if (childSelector) {
      const children = container.querySelectorAll(childSelector);
      for (let i = 0; i < children.length; i++) {
        if (isDomVisible(children[i])) return true;
      }
    }
    return false;
  }

  function isInteractiveStepState(stepState) {
    return (
      !stepState ||
      stepState === 'INTERACTION_START' ||
      stepState === 'INTERACTION_RETRY' ||
      stepState === 'INTERACTION_IN_PROGRESS'
    );
  }

  function idsMatch(a, b) {
    if (a === undefined || a === null || a === '' || b === undefined || b === null || b === '') {
      return false;
    }
    return String(a) === String(b);
  }

  function actOrCueMatches(a, b) {
    if (!a || !b) return false;
    if (
      idsMatch(a.id, b.id) ||
      idsMatch(a.id, b.actId) ||
      idsMatch(a.actId, b.id) ||
      idsMatch(a.cueId, b.cueId) ||
      idsMatch(a.cueId, b.id) ||
      idsMatch(a.id, b.cueId)
    ) {
      return true;
    }
    const textA = normalizeCompareText(extractPhraseFromValue(a));
    const textB = normalizeCompareText(extractPhraseFromValue(b));
    return Boolean(textA && textB && textA === textB);
  }

  function readPromptDialogStat(dlg, qaPrefix) {
    const icon =
      dlg.querySelector('[data-qa="' + qaPrefix + '-0"]') ||
      dlg.querySelector('[data-qa^="' + qaPrefix + '-"]');
    if (!icon) return null;
    const row = (icon.closest('div') && icon.closest('div').parentElement) || icon.parentElement;
    if (icon.parentElement && icon.parentElement.nextElementSibling) {
      const m = cleanPhraseText(icon.parentElement.nextElementSibling.textContent || '').match(
        /(\\d+)/
      );
      if (m) return Number(m[1]);
    }
    if (row) {
      const m = cleanPhraseText(row.textContent || '').match(/(\\d+)/);
      if (m) return Number(m[1]);
    }
    return null;
  }

  function inspectRedoPromptModal() {
    const dialogs = Array.from(document.querySelectorAll('[data-qa="PromptDialog"]'));
    for (const dlg of dialogs) {
      if (!isDomVisible(dlg)) continue;
      const retrySpan = dlg.querySelector('[data-qa="RSIcon-Retry-0"]');
      if (!retrySpan) continue;
      const retryBtn = retrySpan.closest('button, [role="button"]') || retrySpan;
      if (!isDomVisible(retryBtn)) continue;
      const correctCount = readPromptDialogStat(dlg, 'RSIcon-Correct');
      let incorrectCount = readPromptDialogStat(dlg, 'RSIcon-IncorrectRed');
      if (incorrectCount === null) {
        incorrectCount = readPromptDialogStat(dlg, 'RSIcon-Incorrect');
      }
      if (incorrectCount === null && correctCount !== null) {
        incorrectCount = 0;
      }
      return { dialog: dlg, button: retryBtn, correctCount, incorrectCount };
    }
    return null;
  }

  function dismissRedoPromptModal(dlg) {
    if (!dlg) return false;
    let invoked = false;
    const wrapper = dlg.parentElement;
    const backdrop = wrapper && wrapper.previousElementSibling;

    const tryInvokeCloseProps = (el, propNames) => {
      let fiber = getReactFiberFromDom(el);
      let depth = 0;
      while (fiber && depth < 14) {
        const props = fiber.memoizedProps || fiber.pendingProps;
        if (props && typeof props === 'object') {
          for (const key of propNames) {
            if (typeof props[key] === 'function') {
              try {
                props[key]({
                  target: el,
                  currentTarget: el,
                  preventDefault() {},
                  stopPropagation() {},
                });
                invoked = true;
              } catch {}
            }
          }
        }
        fiber = fiber.return;
        depth++;
      }
    };

    tryInvokeCloseProps(dlg, [
      'onRequestClose',
      'onClose',
      'closeModal',
      'handleClose',
      'onDismiss',
      'dismiss',
      'onBackdropClick',
      'onClickOutside',
    ]);
    if (backdrop) {
      tryInvokeCloseProps(backdrop, ['onClick', 'onMouseDown', 'onClose', 'onRequestClose']);
    }
    if (wrapper) {
      tryInvokeCloseProps(wrapper, ['onClick', 'onMouseDown', 'onClose', 'onRequestClose']);
    }

    const evtOpts = { bubbles: true, cancelable: true, view: window };
    const dispatchOutsideClick = (target) => {
      if (!target || target === dlg || dlg.contains(target)) return;
      try {
        if (typeof PointerEvent === 'function') {
          target.dispatchEvent(new PointerEvent('pointerdown', evtOpts));
        }
      } catch {}
      try {
        target.dispatchEvent(new MouseEvent('mousedown', evtOpts));
      } catch {}
      try {
        if (typeof PointerEvent === 'function') {
          target.dispatchEvent(new PointerEvent('pointerup', evtOpts));
        }
      } catch {}
      try {
        target.dispatchEvent(new MouseEvent('mouseup', evtOpts));
      } catch {}
      if (typeof target.click === 'function') {
        try {
          target.click();
          return;
        } catch {}
      }
      try {
        target.dispatchEvent(new MouseEvent('click', evtOpts));
      } catch {}
    };

    if (backdrop && isDomVisible(backdrop)) {
      dispatchOutsideClick(backdrop);
    }
    if (wrapper && isDomVisible(wrapper)) {
      dispatchOutsideClick(wrapper);
    }

    const escOpts = {
      key: 'Escape',
      code: 'Escape',
      keyCode: 27,
      which: 27,
      bubbles: true,
      cancelable: true,
    };
    for (const target of [dlg, document.activeElement, document]) {
      if (!target || typeof target.dispatchEvent !== 'function') continue;
      try {
        target.dispatchEvent(new KeyboardEvent('keydown', escOpts));
        target.dispatchEvent(new KeyboardEvent('keyup', escOpts));
      } catch {}
    }

    return invoked || Boolean(backdrop || wrapper);
  }

  function isBlockedOverlayActive() {
    const completion = document.querySelector('[data-qa="CompletionScreenContainer"]');
    if (isDomVisible(completion)) return true;
    const pauseScreen = document.querySelector('[data-qa="PauseScreen"]');
    if (pauseScreen && pauseScreen.children.length > 0 && isDomVisible(pauseScreen)) return true;
    const promptDialogs = Array.from(document.querySelectorAll('[data-qa="PromptDialog"]'));
    if (promptDialogs.some((dlg) => isDomVisible(dlg))) return true;
    if (inspectResetPathModal()) return true;
    if (inspectMicCalibrationModal()) return true;
    return false;
  }

  function findActiveChoiceTask() {
    // 1. Inline / dropdown Tile choice exercises
    const tileWraps = Array.from(document.querySelectorAll('[data-qa^="ActTileChooserWrap-"]'));
    for (const wrap of tileWraps) {
      const wrapQa = wrap.getAttribute('data-qa') || '';
      const partIdx = Number(wrapQa.replace('ActTileChooserWrap-', ''));
      if (!Number.isInteger(partIdx) || partIdx < 0) continue;

      const hasVisibleTileWrap =
        isContainerActive(wrap, '[data-qa^="ActTileChoice-"], button, [role="button"], span') ||
        isDomVisible(document.querySelector('[data-qa^="ActTileChoice-' + partIdx + '-"]'));
      if (!hasVisibleTileWrap) continue;

      const propsList = collectFiberPropsList(wrap, 24, 80);
      const tileProps = propsList.find(
        (p) =>
          p.actTileDataByCurrentIndex &&
          Array.isArray(p.actTileDataByCurrentIndex.finalSentenceObjects)
      );
      if (!tileProps) continue;

      const stepProps = propsList.find((p) => typeof p.stepState === 'string');
      const stepState =
        tileProps.stepState !== undefined
          ? tileProps.stepState
          : stepProps
            ? stepProps.stepState
            : undefined;
      if (!isInteractiveStepState(stepState)) continue;

      const isAnswered = propsList.some(
        (p) =>
          (p.slotOrder === undefined || String(p.slotOrder) === String(partIdx)) &&
          (p.isSlotCorrectlyAnswered === true ||
            p.isAnswerCorrect === true ||
            (p.showAnsweredState === true && p.isAnswerCorrect))
      );
      if (isAnswered) continue;

      const sentenceObj = tileProps.actTileDataByCurrentIndex.finalSentenceObjects[partIdx];
      if (!sentenceObj || !Array.isArray(sentenceObj.choices)) continue;

      const choiceIdx = sentenceObj.choices.findIndex(
        (c) =>
          c &&
          (c.correct === 'true' ||
            c.correct === true ||
            c.isCorrect === 'true' ||
            c.isCorrect === true)
      );
      if (choiceIdx === -1) continue;

      const tileBtn =
        wrap.querySelector('[data-qa="ActTileChoice-' + partIdx + '-' + choiceIdx + '"]') ||
        document.querySelector('[data-qa="ActTileChoice-' + partIdx + '-' + choiceIdx + '"]');
      if (!isDomVisible(tileBtn)) continue;

      const label =
        cleanPhraseText(tileBtn.textContent || '') ||
        extractPhraseFromValue(sentenceObj.choices[choiceIdx]) ||
        'Tile #' + (choiceIdx + 1);
      const cueIdxProp = propsList.find((p) => p.currentCueIndex !== undefined);
      const cueIdx = cueIdxProp ? cueIdxProp.currentCueIndex : '';
      return {
        kind: 'tile',
        key: 'tile::' + cueIdx + '::' + partIdx + '::' + choiceIdx + '::' + label,
        element: tileBtn,
        label,
      };
    }

    // 2. Cue Choice exercises (pick the matching cue card; cueWrap can have height: 0px)
    const cueWrap = document.querySelector('[data-qa="CuesComponentWrapperCueChoice"]');
    if (isContainerActive(cueWrap, '[data-qa^="CueChoiceCuesWrapper-"]')) {
      let propsList = collectFiberPropsList(cueWrap, 28, 90);
      if (!propsList.some((p) => p.cuesComputedByActForCueChoice)) {
        const stepLayout = document.querySelector('[data-qa="CoursePlayerMainPathStepLayout"]');
        if (stepLayout) {
          propsList = propsList.concat(collectFiberPropsList(stepLayout, 18, 90));
        }
      }

      const cueProps =
        propsList.find((p) => p.isCueChoiceMode === true && p.cuesComputedByActForCueChoice) ||
        propsList.find((p) => p.cuesComputedByActForCueChoice);

      if (cueProps && cueProps.isCueChoiceMode !== false) {
        const showCuesProp = propsList.find((p) => typeof p.showCueChoiceCues === 'boolean');
        const showCueChoiceCues =
          typeof cueProps.showCueChoiceCues === 'boolean'
            ? cueProps.showCueChoiceCues
            : showCuesProp
              ? showCuesProp.showCueChoiceCues
              : true;

        const stepProp = propsList.find((p) => typeof p.stepState === 'string');
        const stepState =
          typeof cueProps.stepState === 'string'
            ? cueProps.stepState
            : stepProp
              ? stepProp.stepState
              : undefined;

        const answeredProp = propsList.find(
          (p) => p.showAnsweredState !== undefined || p.isAnswerCorrect !== undefined
        );
        const showAnsweredState =
          cueProps.showAnsweredState !== undefined
            ? cueProps.showAnsweredState
            : answeredProp
              ? answeredProp.showAnsweredState
              : false;
        const isAnswerCorrect =
          cueProps.isAnswerCorrect !== undefined
            ? cueProps.isAnswerCorrect
            : answeredProp
              ? answeredProp.isAnswerCorrect
              : false;

        const animProp = propsList.find((p) => p.cueCueChoiceAnimationPlayState !== undefined);
        const animState =
          cueProps.cueCueChoiceAnimationPlayState !== undefined
            ? cueProps.cueCueChoiceAnimationPlayState
            : animProp
              ? animProp.cueCueChoiceAnimationPlayState
              : null;
        const animRunning = Array.isArray(animState)
          ? animState.some((s) => s === 'running')
          : animState === 'running';

        if (
          showCueChoiceCues !== false &&
          isInteractiveStepState(stepState) &&
          (!showAnsweredState || !isAnswerCorrect) &&
          !animRunning
        ) {
          const cueIdxProp = propsList.find(
            (p) =>
              p.cueIndex !== undefined ||
              p.currentCueIndex !== undefined ||
              p.activeCueIndex !== undefined
          );
          const rawCueIdx =
            cueProps.cueIndex !== undefined
              ? cueProps.cueIndex
              : cueProps.currentCueIndex !== undefined
                ? cueProps.currentCueIndex
                : cueIdxProp
                  ? cueIdxProp.cueIndex !== undefined
                    ? cueIdxProp.cueIndex
                    : cueIdxProp.currentCueIndex !== undefined
                      ? cueIdxProp.currentCueIndex
                      : cueIdxProp.activeCueIndex
                  : 0;
          const cueIdx =
            typeof rawCueIdx === 'number' && !Number.isNaN(rawCueIdx)
              ? rawCueIdx
              : /^\\d+$/.test(String(rawCueIdx))
                ? Number(rawCueIdx)
                : 0;

          const cueWrappers = Array.from(
            cueWrap.querySelectorAll('[data-qa^="CueChoiceCuesWrapper-"]')
          );
          const visibleWrapperTexts = cueWrappers.map((w) => {
            const tEl = w.querySelector('[data-qa^="CueText-"]');
            return normalizeCompareText((tEl && tEl.textContent) || w.textContent || '');
          });

          const byActMap = cueProps.cuesComputedByActForCueChoice;
          let choices = Array.isArray(byActMap[cueIdx]) ? byActMap[cueIdx] : null;
          if (!choices && byActMap && typeof byActMap === 'object') {
            const candidateArrays = Object.values(byActMap).filter(
              (arr) => Array.isArray(arr) && arr.length > 0
            );
            let bestScore = -1;
            for (const arr of candidateArrays) {
              let score = 0;
              if (arr.length === cueWrappers.length) score += 2;
              for (let i = 0; i < arr.length; i++) {
                const phrase = normalizeCompareText(extractPhraseFromValue(arr[i]));
                if (phrase && visibleWrapperTexts.includes(phrase)) score += 3;
              }
              if (score > bestScore) {
                bestScore = score;
                choices = arr;
              }
            }
          }

          const correctActProp = propsList.find((p) => p.dataForCorrectActCueChoice);
          const rawDataProp = propsList.find(
            (p) => p.rawPathStepData && p.rawPathStepData.acts && Array.isArray(p.rawPathStepData.acts.act)
          );

          // Collect currently unanswered empty ActComponent cards from the DOM as a reliable fallback
          const blankInteractiveCards = [];
          const actCards = Array.from(document.querySelectorAll('[data-qa^="ActComponent-"]'));
          for (const card of actCards) {
            if (card.querySelector('[data-qa^="ActText-"]')) continue;
            const cardQa = card.getAttribute('data-qa') || '';
            const slotIdx = cardQa.replace('ActComponent-', '');
            const cardPropsList = collectFiberPropsList(card, 14, 24);
            const actProp = cardPropsList.find(
              (p) =>
                p.actData &&
                (p.slotOrder === undefined || String(p.slotOrder) === String(slotIdx))
            );
            if (!actProp || !actProp.actData) continue;
            if (actProp.actData.usage === 'given' || actProp.actData.usage === 'context') continue;
            const slotAnswered = cardPropsList.some(
              (p) =>
                (p.slotOrder === undefined || String(p.slotOrder) === String(slotIdx)) &&
                p.isSlotCorrectlyAnswered === true
            );
            if (slotAnswered) continue;
            blankInteractiveCards.push(actProp.actData);
          }

          let targetAct =
            cueProps.dataForCorrectActCueChoice ||
            (correctActProp && correctActProp.dataForCorrectActCueChoice) ||
            null;

          if (!targetAct && blankInteractiveCards.length > 0) {
            if (Array.isArray(choices)) {
              targetAct =
                (blankInteractiveCards[cueIdx] &&
                  choices.some((c) => actOrCueMatches(c, blankInteractiveCards[cueIdx])) &&
                  blankInteractiveCards[cueIdx]) ||
                blankInteractiveCards.find((act) =>
                  choices.some((c) => actOrCueMatches(c, act))
                ) ||
                blankInteractiveCards[0];
            } else {
              targetAct = blankInteractiveCards[cueIdx] || blankInteractiveCards[0];
            }
          }

          if (!targetAct && rawDataProp) {
            const allActs = rawDataProp.rawPathStepData.acts.act;
            const interactiveActs = allActs.filter(
              (a) => a && a.usage !== 'given' && a.usage !== 'context'
            );
            targetAct =
              interactiveActs[cueIdx] ||
              (allActs[cueIdx] &&
              allActs[cueIdx].usage !== 'given' &&
              allActs[cueIdx].usage !== 'context'
                ? allActs[cueIdx]
                : null) ||
              (Array.isArray(choices)
                ? interactiveActs.find((a) => choices.some((c) => actOrCueMatches(c, a)))
                : null) ||
              interactiveActs[0] ||
              allActs[cueIdx];
          }

          if (Array.isArray(choices) && targetAct) {
            let winIdx = choices.findIndex((c) => actOrCueMatches(c, targetAct));
            if (winIdx === -1) {
              winIdx = choices.findIndex(
                (c) =>
                  c &&
                  (c.correct === true ||
                    c.correct === 'true' ||
                    c.isCorrect === true ||
                    c.isCorrect === 'true')
              );
            }
            if (winIdx === -1) {
              const targetNorm = normalizeCompareText(extractPhraseFromValue(targetAct));
              if (targetNorm) {
                winIdx = visibleWrapperTexts.findIndex((t) => t && t === targetNorm);
              }
            }

            if (winIdx !== -1) {
              const choiceEl =
                cueWrap.querySelector('[data-qa="CueChoiceCuesWrapper-' + winIdx + '"]') ||
                cueWrappers[winIdx] ||
                null;
              if (
                isContainerActive(
                  choiceEl,
                  '[data-qa^="CueText-"], [data-qa="HoverableDiv"], img'
                )
              ) {
                const textEl = choiceEl.querySelector('[data-qa^="CueText-"]');
                const domLabel = cleanPhraseText(
                  (textEl && textEl.textContent) || choiceEl.textContent || ''
                );
                const label =
                  domLabel ||
                  extractPhraseFromValue(choices[winIdx]) ||
                  extractPhraseFromValue(targetAct) ||
                  'Cue #' + (winIdx + 1);
                const targetId =
                  targetAct.id !== undefined ? String(targetAct.id) : normalizeCompareText(label);
                return {
                  kind: 'cueChoice',
                  key: 'cueChoice::' + cueIdx + '::' + targetId + '::' + winIdx,
                  element: choiceEl,
                  label,
                };
              }
            }
          }
        }
      }
    }

    // 3. Act Choice exercises (pick the matching card for the active cue)
    const cards = Array.from(document.querySelectorAll('[data-qa^="ActComponent-"]'));
    for (const card of cards) {
      if (
        !isContainerActive(
          card,
          '[data-qa="ActImageContainer"], [data-qa^="ActText-"], [data-qa="HoverableDiv"]'
        )
      ) {
        continue;
      }
      if (card.querySelector('[data-qa="SREEchoBox"], [data-qa^="RSIcon-mic"]')) continue;
      const qa = card.getAttribute('data-qa') || '';
      const slotIdx = qa.replace('ActComponent-', '');

      const propsList = collectFiberPropsList(card, 24, 40);
      const actProps = propsList.find(
        (p) =>
          p.actData &&
          (p.slotOrder === undefined || String(p.slotOrder) === String(slotIdx))
      );
      if (!actProps || !actProps.actData) continue;

      const modeProp = propsList.find((p) => p.isActChoiceMode !== undefined);
      const isActChoiceMode =
        actProps.isActChoiceMode !== undefined
          ? actProps.isActChoiceMode
          : modeProp
            ? modeProp.isActChoiceMode
            : false;
      if (isActChoiceMode !== true) continue;

      const showCueProp = propsList.find((p) => typeof p.showActChoiceCue === 'boolean');
      const showActChoiceCue =
        typeof actProps.showActChoiceCue === 'boolean'
          ? actProps.showActChoiceCue
          : showCueProp
            ? showCueProp.showActChoiceCue
            : true;
      if (showActChoiceCue === false) continue;

      const stepProp = propsList.find((p) => typeof p.stepState === 'string');
      const stepState =
        typeof actProps.stepState === 'string'
          ? actProps.stepState
          : stepProp
            ? stepProp.stepState
            : undefined;
      if (!isInteractiveStepState(stepState)) continue;

      const animProp = propsList.find((p) => p.cueToActActChoiceAnimationPlayState !== undefined);
      const animPlayState =
        actProps.cueToActActChoiceAnimationPlayState !== undefined
          ? actProps.cueToActActChoiceAnimationPlayState
          : animProp
            ? animProp.cueToActActChoiceAnimationPlayState
            : undefined;
      if (animPlayState === 'running') continue;

      const isSlotAnswered = propsList.some(
        (p) =>
          (p.slotOrder === undefined || String(p.slotOrder) === String(slotIdx)) &&
          p.isSlotCorrectlyAnswered === true
      );
      if (isSlotAnswered) continue;

      const answeredProp = propsList.find(
        (p) => p.showAnsweredState !== undefined || p.isAnswerCorrect !== undefined
      );
      if (answeredProp && answeredProp.showAnsweredState && answeredProp.isAnswerCorrect) continue;

      if (actProps.actData.usage === 'given' || actProps.actData.usage === 'context') continue;

      const cueProp = propsList.find((p) => p.currentCueActChoice);
      const currentCue = actProps.currentCueActChoice || (cueProp && cueProp.currentCueActChoice);
      if (!currentCue || !actOrCueMatches(currentCue, actProps.actData)) {
        continue;
      }

      const label =
        extractPhraseFromValue(currentCue) ||
        extractPhraseFromValue(actProps.actData) ||
        'Card #' + (Number(slotIdx) + 1);
      const cueKey = currentCue.id !== undefined ? String(currentCue.id) : normalizeCompareText(label);
      return {
        kind: 'actChoice',
        key: 'actChoice::' + cueKey + '::' + slotIdx,
        element: card,
        label,
      };
    }

    return null;
  }

  function clickElement(el) {
    if (!el) return;
    const target = el.querySelector('span, button, svg') || el;
    target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    if (typeof el.click === 'function') {
      try {
        el.click();
      } catch {}
    }
  }

  function clickChoiceElement(el, taskKind) {
    if (!el) return;
    let target = el;
    if (taskKind === 'cueChoice') {
      const inner =
        el.querySelector('[data-qa^="CueText-"]') ||
        el.querySelector('[data-qa="HoverableDiv"]') ||
        el.querySelector('img');
      if (inner && isDomVisible(inner) && !inner.closest('[data-qa*="audio"]')) {
        target = inner;
      }
    } else if (taskKind === 'actChoice') {
      const inner =
        el.querySelector('[data-qa="ActImageContainer"]') ||
        el.querySelector('[data-qa^="ActText-"]') ||
        el.querySelector('[data-qa="HoverableDiv"]');
      if (inner && isDomVisible(inner) && !inner.closest('[data-qa*="audio"]')) {
        target = inner;
      }
    } else if (taskKind === 'circle') {
      const inner = el.querySelector('span');
      if (inner && isDomVisible(inner)) {
        target = inner;
      }
    }

    const evtOpts = { bubbles: true, cancelable: true, view: window };
    try {
      if (typeof PointerEvent === 'function') {
        target.dispatchEvent(new PointerEvent('pointerdown', evtOpts));
      }
    } catch {}
    target.dispatchEvent(new MouseEvent('mousedown', evtOpts));
    try {
      if (typeof PointerEvent === 'function') {
        target.dispatchEvent(new PointerEvent('pointerup', evtOpts));
      }
    } catch {}
    target.dispatchEvent(new MouseEvent('mouseup', evtOpts));
    if (typeof target.click === 'function') {
      try {
        target.click();
        return;
      } catch {}
    }
    target.dispatchEvent(new MouseEvent('click', evtOpts));
  }

  async function selectCorrectChoice(task) {
    if (!task || !task.element || state.selecting) return;
    const now = Date.now();
    if (state.lastSelectedKey === task.key && now - state.lastSelectedAt < 2500) {
      return;
    }

    state.selecting = true;
    state.statusText = 'Selecting: "' + task.label + '"';
    updateHud();

    try {
      await new Promise((r) => setTimeout(r, 450));
      if (!state.autoSelect || state.speaking || isBlockedOverlayActive()) {
        state.statusText = state.enabled ? 'Waiting for voice prompt' : 'Paused — real mic passing through';
        updateHud();
        return;
      }

      const latest = findActiveChoiceTask();
      if (!latest || latest.key !== task.key || !latest.element) {
        state.statusText = state.enabled ? 'Waiting for voice prompt' : 'Auto Select: On';
        updateHud();
        return;
      }

      clickChoiceElement(latest.element, latest.kind);
      state.lastSelectedKey = latest.key;
      state.lastSelectedAt = Date.now();
      state.statusText = 'Selected: "' + latest.label + '"';
      updateHud();
    } finally {
      state.selecting = false;
    }
  }

  function cleanTypedRaw(raw) {
    if (typeof raw !== 'string') return '';
    return raw.replace(/[\\u200B-\\u200D\\uFEFF]/g, '');
  }

  function readTypingTargetFromProps(props, expectedIdx, actId) {
    if (!props || typeof props !== 'object') return '';
    const hasMismatchingSlot =
      props.slotOrder !== undefined &&
      expectedIdx !== '' &&
      String(props.slotOrder) !== String(expectedIdx);

    if (!hasMismatchingSlot) {
      const directFields = [
        props.expectedText,
        props.targetText,
        props.correctAnswer,
        props.correctText,
        props.textToType,
        props.writingText,
        props.answer,
        props.actText,
        props.actData,
      ];
      for (const field of directFields) {
        if (!field) continue;
        const extracted = extractPhraseFromValue(field);
        if (extracted) return extracted;
      }
    }

    if (
      props.rawPathStepData &&
      props.rawPathStepData.acts &&
      Array.isArray(props.rawPathStepData.acts.act)
    ) {
      const acts = props.rawPathStepData.acts.act;
      if (actId) {
        const byId = acts.find((a) => a && String(a.id) === String(actId));
        if (byId) {
          const fromId = extractPhraseFromValue(byId);
          if (fromId) return fromId;
        }
      }
      if (expectedIdx !== '') {
        const numIdx = Number(expectedIdx);
        if (Number.isInteger(numIdx) && numIdx >= 0 && numIdx < acts.length) {
          const fromStep = extractPhraseFromValue(acts[numIdx]);
          if (fromStep) return fromStep;
        }
      }
    }

    if (!hasMismatchingSlot && props.currentCue && typeof props.currentCue === 'object') {
      const fromCue = extractPhraseFromValue(props.currentCue);
      if (fromCue) return fromCue;
    }

    return '';
  }

  function isTypingPropsAnswered(props, expectedIdx) {
    if (!props || typeof props !== 'object') return false;
    const slotMatch =
      props.slotOrder === undefined ||
      expectedIdx === '' ||
      String(props.slotOrder) === String(expectedIdx);
    if (!slotMatch) return false;
    if (props.isSlotCorrectlyAnswered === true || props.isAnswerCorrect === true) return true;
    if (props.showAnsweredState === true && props.isAnswerCorrect) return true;
    if (props.stepState && props.stepState !== 'INTERACTION_START') return true;
    return false;
  }

  function extractTypingTarget(card, textBox, keyboardWrapper, cardIdx, actId) {
    const startNodes = [];
    if (textBox) startNodes.push(textBox);
    if (card) startNodes.push(card);
    if (keyboardWrapper) startNodes.push(keyboardWrapper);
    const vkInput = document.getElementById('virtualkeyboardinput');
    if (vkInput) startNodes.push(vkInput);

    for (const domNode of startNodes) {
      const fiber = getReactFiberFromDom(domNode);
      if (!fiber) continue;

      let cur = fiber;
      for (let depth = 0; depth < 24 && cur; depth++) {
        const fromMemo = readTypingTargetFromProps(cur.memoizedProps, cardIdx, actId);
        if (fromMemo) return fromMemo;
        if (cur.stateNode && cur.stateNode.props) {
          const fromState = readTypingTargetFromProps(cur.stateNode.props, cardIdx, actId);
          if (fromState) return fromState;
        }
        cur = cur.return;
      }

      const queue = [fiber.child];
      let visited = 0;
      while (queue.length > 0 && visited < 45) {
        const node = queue.shift();
        if (!node) continue;
        visited++;
        const fromChild = readTypingTargetFromProps(node.memoizedProps, cardIdx, actId);
        if (fromChild) return fromChild;
        if (node.child) queue.push(node.child);
        if (node.sibling) queue.push(node.sibling);
      }
    }
    return '';
  }

  function findActiveTypingTask() {
    const keyboardWrapper =
      document.querySelector('[data-qa="keyboard-wrapper-true"]') ||
      document.getElementById('virtualkeyboardinput');
    const boxes = Array.from(
      document.querySelectorAll(
        'textarea[data-qa="ComponentUsageTextBox"], textarea[id^="virtualkeyboardconsumer"]'
      )
    );
    if (boxes.length === 0) return null;

    const candidates = [];
    for (const textBox of boxes) {
      if (!isDomVisible(textBox)) continue;
      if (textBox.disabled || textBox.getAttribute('aria-disabled') === 'true') continue;

      const card = textBox.closest('[data-qa^="ActComponent-"]');
      const qa = card ? card.getAttribute('data-qa') || '' : '';
      const cardIdx = qa ? qa.replace('ActComponent-', '') : '';
      const idMatch = (textBox.id || '').match(/ACT_(\\d+)_(\\d+)/);
      const actId = idMatch ? idMatch[1] : '';
      const slotIdx = cardIdx !== '' ? cardIdx : idMatch ? idMatch[2] : '0';

      const answered =
        Boolean(findPropsMatching(textBox, (p) => isTypingPropsAnswered(p, slotIdx))) ||
        (card && Boolean(findPropsMatching(card, (p) => isTypingPropsAnswered(p, slotIdx))));
      if (answered) continue;

      const hasCursor = Boolean(card && card.querySelector('[id^="blinking-cursor"]'));
      let text = extractTypingTarget(card, textBox, keyboardWrapper, slotIdx, actId);
      if (!text && card) {
        const actTextEl = card.querySelector('[data-qa^="ActText-"]');
        if (actTextEl && !textBox.contains(actTextEl)) {
          text = cleanPhraseText(actTextEl.textContent || '');
        }
      }
      if (!text) continue;

      candidates.push({
        kind: 'typing',
        hasCursor,
        key: 'typing::' + (actId || slotIdx) + '::' + text,
        text,
        textBox,
        card,
        keyboardWrapper:
          document.querySelector('[data-qa="keyboard-wrapper-true"]') ||
          (keyboardWrapper && keyboardWrapper.parentElement) ||
          document.body,
        vkInput: document.getElementById('virtualkeyboardinput'),
      });
    }

    if (candidates.length === 0) return null;
    return candidates.find((c) => c.hasCursor) || candidates[0];
  }

  const NON_CHAR_KEY_IDS = {
    virtualkeyboardinput: true,
    spacedefault: true,
    spaceleft: true,
    spaceright: true,
    default: true,
    helpmodal: true,
    tab: true,
    bksp: true,
    accept: true,
    meta5: true,
    meta6: true,
  };

  const COMBINING_DEAD_KEY_MAP = {
    '\\u0301': { labels: ['\\u00B4', '\\u02CA'], fallbackIds: ['meta1'] },
    '\\u0300': { labels: ['\\x60', '\\u02CB'], fallbackIds: ['meta2'] },
    '\\u0302': { labels: ['^', '\\u02C6'], fallbackIds: ['meta3'] },
    '\\u0308': { labels: ['\\u00A8'], fallbackIds: ['meta4', 'meta1'] },
    '\\u0303': { labels: ['~', '\\u02DC'], fallbackIds: ['meta3', 'meta2'] },
    '\\u0327': { labels: ['\\u00B8'], fallbackIds: [] },
    '\\u030A': { labels: ['\\u00B0', '\\u02DA'], fallbackIds: [] },
  };

  function findVirtualKey(wrapper, keyId) {
    if (!wrapper || !keyId) return null;
    const all = wrapper.querySelectorAll('[data-qa], [id]');
    let hiddenFallback = null;
    let ciVisible = null;
    let ciHidden = null;
    const keyLower = keyId.length === 1 ? keyId.toLowerCase() : null;
    for (let i = 0; i < all.length; i++) {
      const el = all[i];
      const qa = el.getAttribute('data-qa') || '';
      const id = el.id || '';
      if (qa === keyId || id === keyId) {
        if (isDomVisible(el)) return el;
        if (!hiddenFallback) hiddenFallback = el;
      } else if (
        keyLower &&
        ((qa.length === 1 && qa.toLowerCase() === keyLower) ||
          (id.length === 1 && id.toLowerCase() === keyLower))
      ) {
        if (isDomVisible(el)) {
          if (!ciVisible) ciVisible = el;
        } else if (!ciHidden) {
          ciHidden = el;
        }
      }
    }
    return hiddenFallback || ciVisible || ciHidden;
  }

  function findShiftKey(wrapper) {
    if (!wrapper) return null;
    const icons = wrapper.querySelectorAll('[data-qa*="KeyboardShiftButton"]');
    for (let i = 0; i < icons.length; i++) {
      const key = icons[i].closest('[id], [data-qa]');
      if (key && key !== wrapper && isDomVisible(key)) return key;
    }
    return findVirtualKey(wrapper, 'meta5') || findVirtualKey(wrapper, 'meta2');
  }

  function findCapsLockKey(wrapper) {
    if (!wrapper) return null;
    const icons = wrapper.querySelectorAll('[data-qa*="KeyboardCapsLockButton"]');
    for (let i = 0; i < icons.length; i++) {
      const key = icons[i].closest('[id], [data-qa]');
      if (key && key !== wrapper && isDomVisible(key)) return key;
    }
    return findVirtualKey(wrapper, 'meta6') || findVirtualKey(wrapper, 'meta3');
  }

  function findHomeKey(wrapper) {
    if (!wrapper) return null;
    const icons = wrapper.querySelectorAll('[data-qa*="KeyboardHomeButton"]');
    for (let i = 0; i < icons.length; i++) {
      const key = icons[i].closest('[id], [data-qa]');
      if (key && key !== wrapper && isDomVisible(key)) return key;
    }
    const def = findVirtualKey(wrapper, 'default');
    return def && isDomVisible(def) ? def : null;
  }

  function isOnDiacriticSubLayer(wrapper) {
    if (!wrapper) return false;
    const homeKey = findHomeKey(wrapper);
    if (!homeKey) return false;
    const spaceKey = findVirtualKey(wrapper, 'space');
    if (spaceKey && isDomVisible(spaceKey)) return false;
    return true;
  }

  async function returnToHomeKeyboard(wrapper) {
    if (!isOnDiacriticSubLayer(wrapper)) return true;
    const homeBtn = findHomeKey(wrapper);
    if (!homeBtn) return false;
    pressVirtualKey(homeBtn);
    return await waitUntilCondition(() => !isOnDiacriticSubLayer(wrapper), 200, 12);
  }

  function pressVirtualKey(el) {
    if (!el) return;
    const target = el.querySelector('.standardChar, .iconKey') || el;
    const rect = target.getBoundingClientRect ? target.getBoundingClientRect() : null;
    const clientX = rect ? rect.left + rect.width / 2 : 0;
    const clientY = rect ? rect.top + rect.height / 2 : 0;
    const baseOpts = {
      bubbles: true,
      cancelable: true,
      view: window,
      clientX,
      clientY,
    };
    try {
      if (typeof PointerEvent === 'function') {
        target.dispatchEvent(
          new PointerEvent('pointerdown', Object.assign({ pointerId: 1, button: 0, buttons: 1 }, baseOpts))
        );
      }
    } catch {}
    target.dispatchEvent(new MouseEvent('mousedown', Object.assign({ button: 0, buttons: 1 }, baseOpts)));
    try {
      if (typeof PointerEvent === 'function') {
        target.dispatchEvent(
          new PointerEvent('pointerup', Object.assign({ pointerId: 1, button: 0, buttons: 0 }, baseOpts))
        );
      }
    } catch {}
    target.dispatchEvent(new MouseEvent('mouseup', Object.assign({ button: 0, buttons: 0 }, baseOpts)));
    target.dispatchEvent(new MouseEvent('click', Object.assign({ button: 0, detail: 1 }, baseOpts)));
  }

  function isNonCharKeyElement(el) {
    if (!el) return true;
    const id = el.id || '';
    const qa = el.getAttribute('data-qa') || '';
    if (NON_CHAR_KEY_IDS[id] || NON_CHAR_KEY_IDS[qa]) return true;
    if (el.querySelectorAll('.standardChar').length > 1) return true;
    if (el.querySelector('.iconKey') && !el.querySelector('.standardChar')) return true;
    return false;
  }

  function getVirtualKeyDisplayedChar(el) {
    if (!el) return '';
    const id = el.id || '';
    const qa = el.getAttribute('data-qa') || '';
    if (id === 'space' || qa === 'space') return ' ';
    if (isNonCharKeyElement(el)) return '';

    const sc = el.querySelector('.standardChar');
    if (sc) {
      const txt = (sc.textContent || '').replace(/[\\u200B-\\u200D\\uFEFF]/g, '').trim();
      return txt || '';
    }
    if (el.children.length === 0) {
      const txt = (el.textContent || '').replace(/[\\u200B-\\u200D\\uFEFF]/g, '').trim();
      if (txt) return txt;
    }
    if (qa && qa.length === 1) return qa;
    if (id && id.length === 1) return id;
    return '';
  }

  function getCharEquivalents(ch) {
    if (ch === '\\u00A0') return [' '];
    if (ch === '\\u2018' || ch === '\\u2019' || ch === '\\u02BC') return [ch, "'"];
    if (ch === '\\u201C' || ch === '\\u201D') return [ch, '"'];
    if (ch === '\\u2013' || ch === '\\u2014') return [ch, '-'];
    return [ch];
  }

  function normalizeTypedCompare(str) {
    return cleanTypedRaw(str)
      .normalize('NFC')
      .replace(/\\u00A0/g, ' ')
      .replace(/[\\u2018\\u2019\\u02BC]/g, "'")
      .replace(/[\\u201C\\u201D]/g, '"')
      .replace(/[\\u2013\\u2014]/g, '-');
  }

  function findKeyByDisplayedChar(wrapper, ch) {
    if (!wrapper || !ch) return null;
    if (ch === ' ' || ch === '\\u00A0') {
      return findVirtualKey(wrapper, 'space') || document.getElementById('space');
    }
    const equivs = getCharEquivalents(ch);
    const all = wrapper.querySelectorAll('[data-qa], [id]');
    for (let eIdx = 0; eIdx < equivs.length; eIdx++) {
      const target = equivs[eIdx];
      for (let i = 0; i < all.length; i++) {
        const el = all[i];
        if (!isDomVisible(el)) continue;
        if (getVirtualKeyDisplayedChar(el) === target) return el;
      }
    }
    return null;
  }

  function isVirtualKeyboardUpper(wrapper) {
    if (!wrapper) return null;
    const all = wrapper.querySelectorAll('[data-qa], [id]');
    let lowerCount = 0;
    let upperCount = 0;
    for (let i = 0; i < all.length; i++) {
      const el = all[i];
      if (!isDomVisible(el) || isNonCharKeyElement(el)) continue;
      const label = getVirtualKeyDisplayedChar(el);
      if (label.length !== 1) continue;
      const lower = label.toLowerCase();
      const upper = label.toUpperCase();
      if (lower === upper) continue;
      if (label === upper) {
        upperCount++;
      } else if (label === lower) {
        lowerCount++;
      }
      if (upperCount >= 3 && lowerCount === 0) return true;
      if (lowerCount >= 3 && upperCount === 0) return false;
    }
    if (upperCount > lowerCount) return true;
    if (lowerCount > upperCount) return false;
    return null;
  }

  async function waitUntilCondition(predicate, timeoutMs, stepMs) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (predicate()) return true;
      await new Promise((r) => setTimeout(r, stepMs));
    }
    return Boolean(predicate());
  }

  let vkShiftActivated = false;

  async function ensureVirtualKeyboardShift(wrapper, wantUpper) {
    const cur = isVirtualKeyboardUpper(wrapper);
    if (cur === null) return false;
    if (cur === wantUpper) {
      if (!wantUpper) vkShiftActivated = false;
      return true;
    }

    const steps = wantUpper
      ? ['shift', 'caps']
      : vkShiftActivated
      ? ['shift', 'caps', 'shift', 'caps']
      : ['caps', 'shift', 'caps', 'shift'];

    for (let i = 0; i < steps.length; i++) {
      const kind = steps[i];
      const btn = kind === 'shift' ? findShiftKey(wrapper) : findCapsLockKey(wrapper);
      if (!btn) continue;
      pressVirtualKey(btn);
      if (kind === 'shift') {
        vkShiftActivated = wantUpper ? true : !vkShiftActivated;
      }
      const ok = await waitUntilCondition(
        () => isVirtualKeyboardUpper(wrapper) === wantUpper,
        180,
        12
      );
      if (ok) {
        if (!wantUpper) vkShiftActivated = false;
        return true;
      }
    }

    const finalUpper = isVirtualKeyboardUpper(wrapper);
    if (finalUpper === false) vkShiftActivated = false;
    return finalUpper === wantUpper;
  }

  async function findKeyByShiftingWithMeta5(wrapper, labels) {
    const shiftBtn = findShiftKey(wrapper);
    if (!shiftBtn) return null;
    const findAny = () => {
      for (let i = 0; i < labels.length; i++) {
        const found = findKeyByDisplayedChar(wrapper, labels[i]);
        if (found) return found;
      }
      return null;
    };
    pressVirtualKey(shiftBtn);
    vkShiftActivated = !vkShiftActivated;
    let matched = null;
    await waitUntilCondition(() => {
      matched = findAny();
      return Boolean(matched);
    }, 180, 12);
    if (matched) return matched;
    const revertBtn = findShiftKey(wrapper);
    if (revertBtn) {
      pressVirtualKey(revertBtn);
      vkShiftActivated = !vkShiftActivated;
      await waitUntilCondition(() => isVirtualKeyboardUpper(wrapper) !== null, 60, 12);
    }
    return null;
  }

  function isDeadKeyActive(wrapper, deadBtn) {
    if (!wrapper || !deadBtn) return false;
    const refKey =
      findVirtualKey(wrapper, 'a') ||
      findVirtualKey(wrapper, 'e') ||
      findVirtualKey(wrapper, 's');
    if (!refKey || refKey === deadBtn) return false;
    try {
      const deadBg = window.getComputedStyle(deadBtn).backgroundColor || '';
      const refBg = window.getComputedStyle(refKey).backgroundColor || '';
      if (deadBg && refBg && deadBg !== refBg) return true;
    } catch {}
    return false;
  }

  async function typeCharViaVirtualKeyboard(wrapper, ch, deadKeySettleMs, ignoreDeadKeyHighlight) {
    if (!wrapper || !ch) return false;

    if (ch === ' ' || ch === '\\u00A0') {
      if (isOnDiacriticSubLayer(wrapper)) {
        await returnToHomeKeyboard(wrapper);
      }
      const spaceBtn = findVirtualKey(wrapper, 'space') || document.getElementById('space');
      if (spaceBtn && isDomVisible(spaceBtn)) {
        pressVirtualKey(spaceBtn);
        return true;
      }
      return false;
    }

    const directKey = findKeyByDisplayedChar(wrapper, ch);
    if (directKey) {
      pressVirtualKey(directKey);
      return true;
    }

    const curUpper = isVirtualKeyboardUpper(wrapper);
    const isUpperLetter = ch !== ch.toLowerCase() && ch === ch.toUpperCase();
    const isLowerLetter = ch !== ch.toUpperCase() && ch === ch.toLowerCase();
    const skipPreShift =
      isUpperLetter &&
      ch.normalize('NFD').length >= 2 &&
      !isOnDiacriticSubLayer(wrapper) &&
      !findKeyByDisplayedChar(wrapper, ch.toLowerCase());

    if ((isUpperLetter || isLowerLetter) && !skipPreShift) {
      const wantUpper = isUpperLetter;
      if (curUpper === null || wantUpper !== curUpper) {
        await ensureVirtualKeyboardShift(wrapper, wantUpper);
        const shiftedDirect = findKeyByDisplayedChar(wrapper, ch);
        if (shiftedDirect) {
          pressVirtualKey(shiftedDirect);
          return true;
        }
        if (
          isUpperLetter &&
          isVirtualKeyboardUpper(wrapper) === true &&
          ch.normalize('NFD').length === 1
        ) {
          const lowerIdFallback = findVirtualKey(wrapper, ch.toLowerCase());
          if (lowerIdFallback && isDomVisible(lowerIdFallback)) {
            const disp = getVirtualKeyDisplayedChar(lowerIdFallback);
            if (!disp || disp.toLowerCase() === ch.toLowerCase()) {
              pressVirtualKey(lowerIdFallback);
              return true;
            }
          }
        }
        if (curUpper !== null && isVirtualKeyboardUpper(wrapper) !== curUpper) {
          await ensureVirtualKeyboardShift(wrapper, curUpper);
        }
      }
    } else if (!isUpperLetter && !isLowerLetter) {
      const shiftedSymbolKey = await findKeyByShiftingWithMeta5(wrapper, [ch]);
      if (shiftedSymbolKey) {
        pressVirtualKey(shiftedSymbolKey);
        return true;
      }
    }

    if (isOnDiacriticSubLayer(wrapper)) {
      await returnToHomeKeyboard(wrapper);
      const homeDirect = findKeyByDisplayedChar(wrapper, ch);
      if (homeDirect) {
        pressVirtualKey(homeDirect);
        return true;
      }
      if (isUpperLetter || isLowerLetter) {
        const wantUpper = isUpperLetter;
        if (isVirtualKeyboardUpper(wrapper) !== wantUpper) {
          await ensureVirtualKeyboardShift(wrapper, wantUpper);
        }
        const homeShifted = findKeyByDisplayedChar(wrapper, ch);
        if (homeShifted) {
          pressVirtualKey(homeShifted);
          return true;
        }
        if (isVirtualKeyboardUpper(wrapper) === true) {
          await ensureVirtualKeyboardShift(wrapper, false);
        }
      }
    }

    const nfd = ch.normalize('NFD');
    if (nfd.length >= 2) {
      const baseChar = nfd[0];
      let deadSpec = null;
      for (let k = 1; k < nfd.length; k++) {
        if (COMBINING_DEAD_KEY_MAP[nfd[k]]) {
          deadSpec = COMBINING_DEAD_KEY_MAP[nfd[k]];
          break;
        }
      }

      if (deadSpec) {
        if (isVirtualKeyboardUpper(wrapper) === true) {
          await ensureVirtualKeyboardShift(wrapper, false);
        }
        const wantBaseUpper =
          baseChar !== baseChar.toLowerCase() && baseChar === baseChar.toUpperCase();
        let deadBtn = null;
        for (let li = 0; li < deadSpec.labels.length && !deadBtn; li++) {
          deadBtn = findKeyByDisplayedChar(wrapper, deadSpec.labels[li]);
        }
        if (!deadBtn) {
          deadBtn = await findKeyByShiftingWithMeta5(wrapper, deadSpec.labels);
        }
        if (!deadBtn && deadSpec.fallbackIds && deadSpec.fallbackIds.length > 0) {
          for (let fi = 0; fi < deadSpec.fallbackIds.length && !deadBtn; fi++) {
            const fbBtn = findVirtualKey(wrapper, deadSpec.fallbackIds[fi]);
            if (fbBtn && isDomVisible(fbBtn)) {
              const fbDisp = getVirtualKeyDisplayedChar(fbBtn);
              if (!fbDisp || deadSpec.labels.includes(fbDisp)) {
                deadBtn = fbBtn;
              }
            }
          }
        }

        if (deadBtn) {
          const wasOnSubLayer = isOnDiacriticSubLayer(wrapper);
          const alreadyActive =
            !wasOnSubLayer && !ignoreDeadKeyHighlight && isDeadKeyActive(wrapper, deadBtn);
          if (!alreadyActive) {
            const beforeClass = deadBtn.className;
            let beforeBg = '';
            try {
              beforeBg = window.getComputedStyle(deadBtn).backgroundColor || '';
            } catch {}
            pressVirtualKey(deadBtn);
            await new Promise((r) =>
              setTimeout(r, Math.max(35, Math.round(deadKeySettleMs * 0.6)))
            );
            await waitUntilCondition(() => {
              if (!deadBtn.isConnected) return true;
              if (!wasOnSubLayer && isOnDiacriticSubLayer(wrapper)) return true;
              if (
                findKeyByDisplayedChar(wrapper, ch) ||
                findKeyByDisplayedChar(wrapper, ch.toLowerCase())
              ) {
                return true;
              }
              if (deadBtn.className !== beforeClass) return true;
              try {
                return (window.getComputedStyle(deadBtn).backgroundColor || '') !== beforeBg;
              } catch {
                return false;
              }
            }, Math.max(deadKeySettleMs, 150), 12);
            await new Promise((r) => setTimeout(r, 20));
          }

          let targetBtn = findKeyByDisplayedChar(wrapper, ch);
          if (!targetBtn) {
            await ensureVirtualKeyboardShift(wrapper, wantBaseUpper);
            await new Promise((r) => setTimeout(r, 15));
            targetBtn = findKeyByDisplayedChar(wrapper, ch);
          }
          if (!targetBtn) {
            targetBtn = findKeyByDisplayedChar(wrapper, baseChar);
          }
          if (!targetBtn && isVirtualKeyboardUpper(wrapper) === wantBaseUpper) {
            const fallbackCandidates = [ch.toLowerCase(), baseChar.toLowerCase()];
            for (let ci = 0; ci < fallbackCandidates.length && !targetBtn; ci++) {
              const cand = findVirtualKey(wrapper, fallbackCandidates[ci]);
              if (cand && isDomVisible(cand)) {
                const disp = getVirtualKeyDisplayedChar(cand);
                if (
                  disp === ch ||
                  disp === baseChar ||
                  (!disp && (ci === 0 || !isOnDiacriticSubLayer(wrapper)))
                ) {
                  targetBtn = cand;
                }
              }
            }
          }
          if (targetBtn) {
            pressVirtualKey(targetBtn);
            return true;
          }
          if (!wasOnSubLayer && isOnDiacriticSubLayer(wrapper)) {
            await returnToHomeKeyboard(wrapper);
          }
        }
      }
    }

    return false;
  }

  function pressVirtualBackspace(wrapper, vkInput) {
    const bkspBtn = findVirtualKey(wrapper, 'bksp') || document.getElementById('bksp');
    if (bkspBtn) {
      pressVirtualKey(bkspBtn);
      return;
    }
    const target = vkInput || wrapper;
    if (target) {
      target.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Backspace',
          code: 'Backspace',
          keyCode: 8,
          which: 8,
          bubbles: true,
          cancelable: true,
        })
      );
    }
  }

  async function waitForTypedPredicate(textBox, predicate, timeoutMs, stepMs) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, stepMs));
      const val = cleanTypedRaw(textBox.value).normalize('NFC');
      if (predicate(val)) return true;
    }
    return Boolean(predicate(cleanTypedRaw(textBox.value).normalize('NFC')));
  }

  function setNativeTextareaValue(el, value) {
    if (!el) return;
    const proto =
      el.tagName === 'INPUT' ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype;
    const desc = Object.getOwnPropertyDescriptor(proto, 'value');
    if (desc && desc.set) {
      desc.set.call(el, value);
    } else {
      el.value = value;
    }
    if (el._valueTracker && typeof el._valueTracker.setValue === 'function') {
      el._valueTracker.setValue('');
    }
  }

  function typeViaKeyboardInput(vkInput, wrapper, textBox, ch) {
    const targetEl = vkInput || wrapper || textBox;
    if (!targetEl) return;
    try {
      targetEl.focus({ preventScroll: true });
    } catch {}
    const beforeLen = cleanTypedRaw(textBox.value).length;
    const charCode = ch.charCodeAt(0);
    const keyOpts = {
      key: ch,
      keyCode: charCode,
      which: charCode,
      bubbles: true,
      cancelable: true,
    };
    targetEl.dispatchEvent(new KeyboardEvent('keydown', keyOpts));
    if (cleanTypedRaw(textBox.value).length > beforeLen) {
      targetEl.dispatchEvent(new KeyboardEvent('keyup', keyOpts));
      return;
    }
    targetEl.dispatchEvent(new KeyboardEvent('keypress', keyOpts));
    if (cleanTypedRaw(textBox.value).length > beforeLen) {
      targetEl.dispatchEvent(new KeyboardEvent('keyup', keyOpts));
      return;
    }
    if (vkInput) {
      setNativeTextareaValue(vkInput, ch);
      try {
        vkInput.dispatchEvent(
          new InputEvent('input', {
            bubbles: true,
            cancelable: false,
            data: ch,
            inputType: 'insertText',
          })
        );
      } catch {
        vkInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      setNativeTextareaValue(vkInput, '');
    }
    targetEl.dispatchEvent(new KeyboardEvent('keyup', keyOpts));
  }

  async function performAutoType(task) {
    if (!task || !task.text || !task.textBox || state.typing) return;
    const now = Date.now();
    if (state.lastTypedKey === task.key && now - state.lastTypedAt < 2500) {
      return;
    }

    state.typing = true;
    state.statusText = 'Typing: "' + task.text + '"';
    updateHud();

    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    try {
      const wrapper = task.keyboardWrapper;
      const vkInput = task.vkInput || document.getElementById('virtualkeyboardinput');
      const textBox = task.textBox;
      const targetNorm = task.text.normalize('NFC');
      const targetCompare = normalizeTypedCompare(targetNorm);

      await sleep(40);
      if (!state.autoType || state.speaking || isBlockedOverlayActive() || !textBox.isConnected) {
        return;
      }

      const cursorEl =
        (task.card && task.card.querySelector('[id^="blinking-cursor"]')) ||
        document.querySelector('[id^="blinking-cursor"]');
      if (
        cursorEl &&
        cursorEl.nextElementSibling &&
        (cursorEl.nextElementSibling.textContent || '').length > 0
      ) {
        const focusTarget = vkInput || wrapper || textBox;
        for (let m = 0; m < 40; m++) {
          focusTarget.dispatchEvent(
            new KeyboardEvent('keydown', {
              key: 'ArrowRight',
              code: 'ArrowRight',
              keyCode: 39,
              which: 39,
              bubbles: true,
              cancelable: true,
            })
          );
          await sleep(8);
          if (!cursorEl.nextElementSibling || (cursorEl.nextElementSibling.textContent || '').length === 0) {
            break;
          }
        }
      }

      let current = cleanTypedRaw(textBox.value).normalize('NFC');
      let bkspLimit = current.length + 6;
      while (
        current.length > 0 &&
        !targetCompare.startsWith(normalizeTypedCompare(current)) &&
        bkspLimit-- > 0
      ) {
        if (!state.autoType || isBlockedOverlayActive() || !textBox.isConnected) return;
        const beforeLen = current.length;
        pressVirtualBackspace(wrapper, vkInput);
        await waitForTypedPredicate(textBox, (v) => v.length < beforeLen, 160, 12);
        current = cleanTypedRaw(textBox.value).normalize('NFC');
      }

      let safetySteps = targetNorm.length * 3 + 8;
      while (current.length < targetNorm.length && safetySteps-- > 0) {
        if (!state.autoType || state.speaking || isBlockedOverlayActive() || !textBox.isConnected) {
          return;
        }

        const pos = current.length;
        const ch = targetNorm[pos];
        const expectedPrefixCompare = normalizeTypedCompare(targetNorm.slice(0, pos + 1));
        let typedCorrectly = false;

        for (let attempt = 0; attempt < 3; attempt++) {
          if (!state.autoType || state.speaking || isBlockedOverlayActive() || !textBox.isConnected) {
            return;
          }
          const beforeVal = cleanTypedRaw(textBox.value).normalize('NFC');
          const beforeLen = beforeVal.length;

          if (attempt < 2) {
            const deadKeySettleMs = attempt === 0 ? 55 : 110;
            await typeCharViaVirtualKeyboard(wrapper, ch, deadKeySettleMs, attempt > 0);
          } else {
            typeViaKeyboardInput(vkInput, wrapper, textBox, ch);
          }

          await waitForTypedPredicate(textBox, (v) => v.length !== beforeLen, 220, 12);
          const afterVal = cleanTypedRaw(textBox.value).normalize('NFC');

          if (normalizeTypedCompare(afterVal) === expectedPrefixCompare) {
            typedCorrectly = true;
            current = afterVal;
            break;
          }

          if (afterVal.length > beforeLen) {
            const removeCount = Math.min(4, afterVal.length - beforeLen);
            for (let b = 0; b < removeCount; b++) {
              const curLen = cleanTypedRaw(textBox.value).normalize('NFC').length;
              pressVirtualBackspace(wrapper, vkInput);
              await waitForTypedPredicate(textBox, (v) => v.length < curLen, 160, 12);
            }
          } else {
            await sleep(30);
          }
        }

        if (!typedCorrectly) {
          state.lastTypedKey = task.key;
          state.lastTypedAt = Date.now();
          state.statusText = 'Type paused on "' + ch + '"';
          updateHud();
          return;
        }
      }

      if (!state.autoType || isBlockedOverlayActive() || !textBox.isConnected) return;

      const finalTyped = cleanTypedRaw(textBox.value).normalize('NFC');
      if (normalizeTypedCompare(finalTyped) !== targetCompare) {
        state.lastTypedKey = task.key;
        state.lastTypedAt = Date.now();
        state.statusText = 'Type mismatch — paused before submit';
        updateHud();
        return;
      }

      await sleep(75);
      const acceptBtn =
        findVirtualKey(wrapper, 'accept') ||
        document.getElementById('accept') ||
        document.querySelector('[data-qa="accept"]');
      if (acceptBtn) {
        pressVirtualKey(acceptBtn);
      } else {
        const enterTarget = vkInput || wrapper || textBox;
        enterTarget.dispatchEvent(
          new KeyboardEvent('keydown', {
            key: 'Enter',
            code: 'Enter',
            keyCode: 13,
            which: 13,
            bubbles: true,
            cancelable: true,
          })
        );
      }

      state.lastTypedKey = task.key;
      state.lastTypedAt = Date.now();
      state.statusText = 'Typed: "' + task.text + '"';
      updateHud();
    } finally {
      state.typing = false;
    }
  }

  async function waitForLiveMic(timeoutMs, shouldCancel) {
    const deadline = Date.now() + timeoutMs;
    while (state.liveMicCount === 0 && Date.now() < deadline) {
      if (typeof shouldCancel === 'function' && shouldCancel()) return false;
      await new Promise((r) => setTimeout(r, 40));
    }
    return state.liveMicCount > 0;
  }

  async function injectSpeech(task, force = false) {
    if (!task || !task.text) return;
    const now = Date.now();
    const stepKey = task.index + '::' + task.text;
    const isCalibration = Boolean(task.isCalibration);

    if (state.stepSeenKey !== stepKey) {
      state.stepSeenKey = stepKey;
      state.stepSeenAt = now;
    }

    syncRosettaAudioState();

    if (!force) {
      if (state.speaking) return;
      if (!isCalibration && state.rosettaAudioSpeaking) {
        if (state.enabled) {
          state.statusText = 'Rosetta Stone speaking — waiting...';
          updateHud();
        }
        getOrFetchAudioBuffer(task.text, task.languageCode).catch(() => {});
        return;
      }
      if (state.lastErrorKey === stepKey && now - state.lastErrorAt < (isCalibration ? 2500 : 8000)) {
        return;
      }
      if (state.lastSpokenKey === stepKey) {
        if (isCalibration) {
          if (now - state.lastSpokenAt < 900) {
            return;
          }
        } else if (task.hasError) {
          if (state.retryCountForKey >= 4 || now - state.lastSpokenAt < 1400) {
            return;
          }
        } else if (now - state.lastSpokenAt < Math.max(4500, CONFIG.interStepDelayMs * 3)) {
          return;
        }
      } else {
        state.retryCountForKey = 0;
      }
    } else {
      state.retryCountForKey = 0;
    }

    const cardAudioBtn = !isCalibration ? findCardAudioButton(task.card) : null;
    const hasAudioBtn = Boolean(cardAudioBtn);
    const isFirstAttempt =
      !force && !isCalibration && state.lastSpokenKey !== stepKey && !task.hasError;
    const sourceTag = isCalibration
      ? ' (mic check)'
      : task.source && task.source !== 'dom'
        ? ' (hidden)'
        : '';

    let turnAborted = false;
    const abortWaiters = new Set();
    const triggerTurnAbort = () => {
      if (turnAborted) return;
      turnAborted = true;
      abortWaiters.forEach((fn) => {
        try {
          fn();
        } catch {}
      });
      abortWaiters.clear();
    };

    const isTurnCancelled = () =>
      turnAborted ||
      (!force && !state.enabled) ||
      (!force && !isCalibration && state.rosettaAudioSpeaking);

    const sleepForTurn = (ms) => {
      if (ms <= 0 || isTurnCancelled()) return Promise.resolve();
      return new Promise((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          abortWaiters.delete(finish);
          resolve();
        };
        const timer = setTimeout(finish, ms);
        abortWaiters.add(finish);
      });
    };

    state.speaking = true;
    state.activeSpeechKey = stepKey;
    state.activeSpeechStop = triggerTurnAbort;
    syncMicRouting();
    state.statusText =
      (isFirstAttempt ? 'Preparing' : isCalibration ? 'Calibrating' : 'Synthesizing') +
      sourceTag +
      ': "' +
      task.text +
      '"';
    updateHud();

    try {
      ensureAudioPipeline();
      if (state.audioCtx && state.audioCtx.state === 'suspended') {
        await state.audioCtx.resume().catch(() => {});
      }

      const bufferPromise = getOrFetchAudioBuffer(task.text, task.languageCode);

      if (!force && !isCalibration) {
        const nowWait = Date.now();
        const sinceFinish = state.rosettaAudioLastFinishedAt
          ? nowWait - state.rosettaAudioLastFinishedAt
          : Infinity;
        const finishedDuringThisStep =
          state.rosettaAudioLastFinishedAt >= state.stepSeenAt;

        let initialWaitMs = 0;
        let waitReason = 'Waiting 1s';

        if (sinceFinish < 1000) {
          initialWaitMs = 1000 - sinceFinish;
          waitReason = 'Waiting 1s after prompt';
        } else if (isFirstAttempt && (!hasAudioBtn || !finishedDuringThisStep)) {
          const sinceStep = nowWait - state.stepSeenAt;
          initialWaitMs = Math.max(0, 1000 - sinceStep);
          waitReason = 'Waiting 1s';
        }

        if (initialWaitMs > 0) {
          state.statusText = waitReason + sourceTag + ': "' + task.text + '"';
          updateHud();
          await Promise.all([
            bufferPromise.catch(() => null),
            sleepForTurn(initialWaitMs),
          ]);
        }

        syncRosettaAudioState();
        if (isTurnCancelled()) {
          return;
        }
      }

      const buffer = await Promise.race([
        bufferPromise,
        new Promise((resolve) => {
          if (isTurnCancelled()) {
            resolve(null);
            return;
          }
          abortWaiters.add(() => resolve(null));
        }),
      ]);
      syncRosettaAudioState();
      if (!buffer || isTurnCancelled()) {
        return;
      }

      const latestTask = isFirstAttempt || isCalibration ? findActiveVoiceTask() : task;
      if (isFirstAttempt || isCalibration) {
        if (!latestTask || latestTask.index + '::' + latestTask.text !== stepKey) {
          return;
        }
      }
      const activeTask = latestTask || task;

      // Re-open the mic if Sonic showed "We can't hear you" or the mic isn't actively live
      const needClickMic =
        !isCalibration &&
        (activeTask.hasError ||
          (CONFIG.autoClickMic && Boolean(activeTask.idleMic) && !activeTask.activeMic) ||
          (CONFIG.autoClickMic && state.liveMicCount === 0 && Boolean(activeTask.anyMic)));

      if (needClickMic && activeTask.anyMic) {
        clickElement(activeTask.idleMic || activeTask.anyMic);
        await waitForLiveMic(1400, isTurnCancelled);
      } else if (state.liveMicCount === 0) {
        await waitForLiveMic(isCalibration ? 1200 : 800, isTurnCancelled);
      }

      syncRosettaAudioState();
      if (isTurnCancelled()) {
        return;
      }

      if (state.audioCtx && state.audioCtx.state === 'suspended') {
        await state.audioCtx.resume().catch(() => {});
      }

      // Wait for Sonic's SpeechPrompt.mp3 ding (~550-700ms after start_microphone) to finish,
      // because Sonic discards incoming audio frames while SpeechPrompt.mp3 is playing.
      const elapsedSinceMic = state.lastLiveMicAt ? Date.now() - state.lastLiveMicAt : 9999;
      const neededAfterMic = isCalibration
        ? Math.min(350, Math.max(200, CONFIG.preSpeakDelayMs))
        : Math.max(750, CONFIG.preSpeakDelayMs);
      const waitMs =
        state.liveMicCount > 0 && elapsedSinceMic < neededAfterMic
          ? neededAfterMic - elapsedSinceMic
          : needClickMic
            ? Math.max(250, CONFIG.preSpeakDelayMs)
            : isCalibration
              ? 180
              : 120;

      if (waitMs > 0) {
        state.statusText = 'Waiting for mic ready...';
        updateHud();
        await sleepForTurn(waitMs);
      }

      syncRosettaAudioState();
      if (isTurnCancelled()) {
        return;
      }

      if (isCalibration && !findActiveVoiceTask()) {
        return;
      }

      if (state.audioCtx && state.audioCtx.state === 'suspended') {
        state.statusText = 'Click page or Start Auto to unlock audio';
        updateHud();
        return;
      }

      state.statusText = 'Speaking' + sourceTag + ': "' + task.text + '"';
      updateHud();

      let speechAborted = false;
      await new Promise((resolve) => {
        if (isTurnCancelled()) {
          speechAborted = true;
          resolve();
          return;
        }

        const src = state.audioCtx.createBufferSource();
        src.buffer = buffer;

        const gainNode = state.audioCtx.createGain();
        gainNode.gain.value = computeSpeechGain(buffer);

        src.connect(gainNode);
        gainNode.connect(state.masterGain);

        if (CONFIG.monitorInSpeakers) {
          gainNode.connect(state.audioCtx.destination);
        }

        let settled = false;
        let fallbackTimer = null;
        const cleanup = () => {
          if (settled) return;
          settled = true;
          clearTimeout(fallbackTimer);
          if (state.activeSpeechStop === abortPlayback) {
            state.activeSpeechStop = null;
          }
          try {
            src.disconnect();
            gainNode.disconnect();
          } catch {}
          resolve();
        };
        const abortPlayback = () => {
          speechAborted = true;
          triggerTurnAbort();
          try {
            src.stop();
          } catch {}
          cleanup();
        };
        state.activeSpeechStop = abortPlayback;

        syncRosettaAudioState();
        if (isTurnCancelled()) {
          speechAborted = true;
          cleanup();
          return;
        }

        const maxMs = Math.max(2000, Math.ceil((buffer.duration || 2) * 1000) + 1500);
        fallbackTimer = setTimeout(cleanup, maxMs);
        src.onended = cleanup;
        src.start();
      });

      if (speechAborted || isTurnCancelled()) return;

      // Allow clean trailing floor noise for Sonic's end-of-speech VAD detection
      await sleepForTurn(250);
      syncRosettaAudioState();
      if (isTurnCancelled()) return;

      if (isCalibration) {
        const calNow = inspectMicCalibrationModal();
        if (!calNow || calNow.stage !== 'active') {
          return;
        }
      }

      if (state.lastSpokenKey === stepKey) {
        state.retryCountForKey += 1;
      } else {
        state.retryCountForKey = 1;
      }
      state.lastSpokenKey = stepKey;
      state.lastSpokenAt = Date.now();
      state.lastErrorKey = '';
      state.lastErrorAt = 0;
      state.statusText = 'Completed' + sourceTag + ': "' + task.text + '"';
      updateHud();
    } catch (err) {
      state.lastErrorKey = stepKey;
      state.lastErrorAt = Date.now();
      state.statusText = 'Error: ' + (err && err.message ? err.message : 'TTS failed');
      updateHud();
    } finally {
      if (state.activeSpeechStop === triggerTurnAbort) {
        state.activeSpeechStop = null;
      }
      state.activeSpeechKey = '';
      state.speaking = false;
      syncMicRouting();
      if (isCalibration && state.enabled) {
        setTimeout(scanAndRun, 350);
        setTimeout(scanAndRun, 950);
      }
    }
  }

  let hudEl = null;


  function playCompletionChime() {
    try {
      const ctx = ensureSpeakerAudioCtx();
      if (!ctx || typeof ctx.createOscillator !== 'function' || typeof ctx.createGain !== 'function') {
        return;
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const startAt = ctx.currentTime + 0.02;
      const notes = [
        { freq: 523.25, offset: 0.0, dur: 0.34, gain: 0.13 },
        { freq: 659.25, offset: 0.09, dur: 0.34, gain: 0.13 },
        { freq: 783.99, offset: 0.18, dur: 0.38, gain: 0.14 },
        { freq: 1046.5, offset: 0.28, dur: 0.62, gain: 0.17 },
      ];

      for (const note of notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(note.freq, startAt + note.offset);

        gain.gain.setValueAtTime(0.0001, startAt + note.offset);
        gain.gain.exponentialRampToValueAtTime(note.gain, startAt + note.offset + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + note.offset + note.dur);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.onended = () => {
          try {
            osc.disconnect();
            gain.disconnect();
          } catch {}
        };
        osc.start(startAt + note.offset);
        osc.stop(startAt + note.offset + note.dur + 0.03);
      }
    } catch {}
  }

  function flashCompletionDocumentTitle(label) {
    try {
      if (!document.hidden) return;
      if (!state.origDocTitle) {
        state.origDocTitle = document.title || 'Rosetta Stone';
      }
      clearTimeout(state.titleFlashTimer);
      document.title = 'Section Complete! - ' + (label || state.origDocTitle);
      const restore = () => {
        if (!document.hidden && state.origDocTitle) {
          document.title = state.origDocTitle;
          state.origDocTitle = '';
          document.removeEventListener('visibilitychange', restore);
        }
      };
      document.addEventListener('visibilitychange', restore);
      state.titleFlashTimer = setTimeout(() => {
        if (state.origDocTitle) {
          document.title = state.origDocTitle;
          state.origDocTitle = '';
        }
        document.removeEventListener('visibilitychange', restore);
      }, 15000);
    } catch {}
  }

  function formatUnitNotificationPart(raw) {
    const s = cleanPhraseText(raw == null ? '' : String(raw)).replace(/[:\\-]+$/g, '').trim();
    if (!s) return '';
    if (/^\\d+$/.test(s)) return 'Unit ' + s;
    const m = s.match(/^u(?:nit)?\\s*[-:#.]?\\s*(\\d+)(?:\\s*[:\\-]\\s*(.*))?$/i);
    if (m) return 'Unit ' + m[1];
    return /^unit\\b/i.test(s) ? 'Unit' + s.slice(4) : s;
  }

  function formatLessonNotificationPart(raw) {
    const s = cleanPhraseText(raw == null ? '' : String(raw)).replace(/[:\\-]+$/g, '').trim();
    if (!s) return '';
    if (/^\\d+$/.test(s)) return 'Lesson ' + s;
    const m = s.match(/^l(?:esson)?\\s*[-:#.]?\\s*(\\d+)(?:\\s*[:\\-]\\s*(.*))?$/i);
    if (m) return 'Lesson ' + m[1];
    return /^lesson\\b/i.test(s) ? 'Lesson' + s.slice(6) : s;
  }

  function formatSectionNotificationPart(raw) {
    const s = cleanPhraseText(raw == null ? '' : String(raw)).replace(/[:\\-]+$/g, '').trim();
    if (!s || s.toLowerCase() === 'section') return '';
    if (s.includes('_') || s === s.toLowerCase()) {
      return s
        .replace(/_/g, ' ')
        .replace(/\\s+/g, ' ')
        .trim()
        .split(' ')
        .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : ''))
        .join(' ');
    }
    return s;
  }

  function extractCompletionCourseMetadata(searchRoot, fallbackEls) {
    let rawUnit = '';
    let rawLesson = '';
    let rawSection = '';

    const currentPathId = getCurrentPlayerPathId();
    const meta = state.activePathMeta || loadActivePathMeta();
    const curSec = state.agent && state.agent.currentSection ? state.agent.currentSection : null;

    // 1. Authoritative session/agent metadata matching the active pathId
    if (meta && meta.pathId && currentPathId && meta.pathId === currentPathId) {
      if (meta.unit) rawUnit = String(meta.unit);
      if (meta.lesson) rawLesson = String(meta.lesson);
      if (meta.sectionTitle) rawSection = String(meta.sectionTitle);
    }

    if (
      state.agent &&
      state.agent.enabled &&
      curSec &&
      (!currentPathId || !curSec.pathId || curSec.pathId === currentPathId)
    ) {
      if (!rawUnit && curSec.unit) rawUnit = String(curSec.unit);
      if (!rawLesson && curSec.lesson) rawLesson = String(curSec.lesson);
      if (!rawSection && curSec.title) rawSection = String(curSec.title);
    }

    // 2. Scoped Completion DOM (never match menu Lesson 1..4 tabs or Units grid cards)
    const findScopedCourseEl = (root, selector) => {
      if (!root) return null;
      const list = Array.from(root.querySelectorAll(selector));
      return (
        list.find(
          (el) =>
            !el.closest('[data-qa^="lesson-number-"]') &&
            !el.closest('[data-qa^="UnitItem-"]') &&
            !el.closest('[data-qa="course-menu-container"]')
        ) || null
      );
    };

    const completionContainer = document.querySelector('[data-qa="CompletionScreenContainer"]');
    const scopedRoot =
      completionContainer || (searchRoot && searchRoot !== document ? searchRoot : null);

    if (scopedRoot) {
      if (!rawUnit) {
        const unitEl = findScopedCourseEl(
          scopedRoot,
          '[data-qa="unit_number"], [data-qa*="unit_number"]'
        );
        if (unitEl && unitEl.textContent) rawUnit = unitEl.textContent.trim();
      }
      if (!rawLesson) {
        const lessonNumEl = findScopedCourseEl(
          scopedRoot,
          '[data-qa="lesson_number"], [data-qa*="lesson_number"]'
        );
        if (lessonNumEl && lessonNumEl.textContent) rawLesson = lessonNumEl.textContent.trim();
      }
      if (!rawSection) {
        const pathTypeEl = findScopedCourseEl(
          scopedRoot,
          '[data-qa="path_type_general"], [data-qa^="path_type_"]'
        );
        if (pathTypeEl && pathTypeEl.textContent) rawSection = pathTypeEl.textContent.trim();
      }
    }

    if (!rawSection) {
      const pathTypeEl = findScopedCourseEl(
        document,
        '[data-qa="path_type_general"], [data-qa^="path_type_"]'
      );
      if (pathTypeEl && pathTypeEl.textContent) rawSection = pathTypeEl.textContent.trim();
    }

    // 3. Global Rosetta course vars (only if path_id matches or absent)
    try {
      const zcv = window.zoom_course_vars;
      if (
        zcv &&
        typeof zcv === 'object' &&
        (!currentPathId || !zcv.path_id || String(zcv.path_id) === currentPathId)
      ) {
        if (!rawUnit && (zcv.unit_number || zcv.unit)) rawUnit = String(zcv.unit_number || zcv.unit);
        if (!rawLesson && (zcv.lesson_number || zcv.lesson))
          rawLesson = String(zcv.lesson_number || zcv.lesson);
        if (!rawSection && (zcv.path_type || zcv.path_title))
          rawSection = String(zcv.path_type || zcv.path_title);
      }
    } catch {}

    // 4. React Fiber props on Completion / CoursePlayer containers
    if (!rawUnit || !rawLesson || !rawSection) {
      const fiberRoots = [
        scopedRoot,
        document.querySelector('[data-qa="CoursePlayerMainPathStepLayout"]'),
        document.querySelector('[data-qa="CoursePlayerFooterWrapper"]'),
        ...(fallbackEls || []),
      ].filter(Boolean);

      const readScalar = (obj, keys) => {
        if (!obj || typeof obj !== 'object') return '';
        for (const k of keys) {
          const v = obj[k];
          if (typeof v === 'string' && v.trim()) return v.trim();
          if (typeof v === 'number' && Number.isFinite(v) && v > 0) return String(v);
        }
        return '';
      };

      const checkObj = (obj) => {
        if (!obj || typeof obj !== 'object') return;
        const objPid = readScalar(obj, ['pathId', 'path_id', 'id']);
        const matchesPath =
          !objPid || !objPid.startsWith('PATH_') || !currentPathId || objPid === currentPathId;
        if (!matchesPath) return;

        if (!rawUnit) {
          rawUnit = readScalar(obj, ['unitNumber', 'unit_number', 'unitNum', 'unitTitle', 'unitName']);
        }
        if (!rawLesson) {
          rawLesson = readScalar(obj, [
            'lessonNumber',
            'lesson_number',
            'lessonNum',
            'lessonTitle',
            'lessonName',
          ]);
        }
        if (!rawSection) {
          rawSection = readScalar(obj, [
            'pathType',
            'path_type',
            'pathTitle',
            'pathName',
            'sectionTitle',
            'sectionName',
          ]);
        }
      };

      for (const rootEl of fiberRoots) {
        if (rawUnit && rawLesson && rawSection) break;
        let propsList = [];
        try {
          propsList = collectFiberPropsList(rootEl, 28, 60);
        } catch {}
        for (const p of propsList) {
          if (!p || typeof p !== 'object') continue;
          checkObj(p);
          if (!rawUnit && p.unit && typeof p.unit === 'object') {
            rawUnit = readScalar(p.unit, ['unitNumber', 'number', 'unitNum', 'title', 'name']);
          }
          if (!rawLesson && p.lesson && typeof p.lesson === 'object') {
            rawLesson = readScalar(p.lesson, ['lessonNumber', 'number', 'lessonNum', 'title', 'name']);
          }
          for (const pk of [
            'path',
            'currentPath',
            'pathData',
            'activePath',
            'courseVars',
            'zoomCourseVars',
          ]) {
            if (p[pk] && typeof p[pk] === 'object') {
              checkObj(p[pk]);
            }
          }
          if (rawUnit && rawLesson && rawSection) break;
        }
      }
    }

    // 5. Course Menu DOM fallback: only inspect lessontitleunit & active lesson tab (never lesson-number-0 blindly)
    if (!rawUnit || !rawLesson) {
      const courseMenu = document.querySelector('[data-qa="course-menu-container"]');
      if (courseMenu) {
        const titleTag = courseMenu.querySelector('[data-qa^="lessontitleunit"]');
        if (titleTag) {
          const qa = titleTag.getAttribute('data-qa') || '';
          const m = qa.match(/lessontitleunit(\\d+)lesson(\\d+)/i);
          if (m) {
            if (!rawUnit) rawUnit = m[1];
            if (!rawLesson) rawLesson = m[2];
          }
        }
        if (!rawUnit) {
          const menuUnitEl = courseMenu.querySelector('[data-qa="unit_number"]');
          if (menuUnitEl && menuUnitEl.textContent) rawUnit = menuUnitEl.textContent.trim();
        }
        if (!rawLesson) {
          const tabs = Array.from(courseMenu.querySelectorAll('[data-qa^="lesson-number-"]'));
          for (const tab of tabs) {
            const qa = tab.getAttribute('data-qa') || '';
            const idxM = qa.match(/lesson-number-(\\d+)/);
            if (!idxM) continue;
            let isActiveTab =
              (tab.className && tab.className.includes('41y4a9')) ||
              tab.getAttribute('aria-selected') === 'true' ||
              tab.getAttribute('data-selected') === 'true';
            if (!isActiveTab) {
              try {
                const bg = window.getComputedStyle(tab).backgroundColor || '';
                if (bg === 'rgb(255, 255, 255)') isActiveTab = true;
              } catch {}
            }
            if (isActiveTab) {
              rawLesson = String(Number(idxM[1]) + 1);
              break;
            }
          }
        }
      }
    }

    // 6. Fallback to agent cursor, stored activePathMeta (when pathId missing), or last seen menu unit/lesson
    if (
      state.agent &&
      state.agent.enabled &&
      state.agent.cursor &&
      (!currentPathId || !state.agent.activePathId || state.agent.activePathId === currentPathId)
    ) {
      if (!rawUnit && state.agent.cursor.unit) rawUnit = String(state.agent.cursor.unit);
      if (!rawLesson && state.agent.cursor.lesson) rawLesson = String(state.agent.cursor.lesson);
    }

    if (meta && (!currentPathId || !meta.pathId || meta.pathId === currentPathId)) {
      if (!rawUnit && meta.unit) rawUnit = String(meta.unit);
      if (!rawLesson && meta.lesson) rawLesson = String(meta.lesson);
      if (!rawSection && meta.sectionTitle) rawSection = String(meta.sectionTitle);
    }

    if (!rawUnit && state.lastMenuUnit) {
      rawUnit = String(state.lastMenuUnit);
    }
    if (!rawLesson && state.lastMenuLesson) {
      rawLesson = String(state.lastMenuLesson);
    }

    const unitLabel = formatUnitNotificationPart(rawUnit);
    const lessonNumLabel = formatLessonNotificationPart(rawLesson);
    const pathTypeLabel = formatSectionNotificationPart(rawSection);
    const lessonLabel = [unitLabel, lessonNumLabel, pathTypeLabel].filter(Boolean).join(' - ');

    return { unitLabel, lessonNumLabel, pathTypeLabel, lessonLabel };
  }

  function detectCompletionScreen() {
    const container = document.querySelector('[data-qa="CompletionScreenContainer"]');
    const h1El = document.querySelector('[data-qa="zoom_end_of_path_success_h1"]');
    const h2El = document.querySelector('[data-qa="zoom_end_of_path_success_h2"]');
    const nextBtn = document.querySelector('[data-qa="zoom_end_of_path_next_button"]');
    const repeatBtn = document.querySelector('[data-qa="zoom_end_of_path_repeat_button"]');

    const visible =
      isDomVisible(container) || isDomVisible(h1El) || isDomVisible(nextBtn) || isDomVisible(repeatBtn);
    if (!visible) return null;

    const searchRoot = container || document;
    const rawTitle = ((h1El && h1El.textContent) || '').trim();
    const rawSubtitle = ((h2El && h2El.textContent) || '').trim();
    const courseMeta = extractCompletionCourseMetadata(searchRoot, [h1El, h2El, nextBtn, repeatBtn]);
    const lessonLabel = courseMeta.lessonLabel;

    if (!rawTitle && !rawSubtitle && !nextBtn && !repeatBtn && !lessonLabel) {
      return null;
    }

    const title = rawTitle || 'Section Complete!';
    const subtitle = rawSubtitle || 'You finished this section!';

    let scoreText = '';
    const svgTextEls = Array.from(searchRoot.querySelectorAll('svg text'));
    if (svgTextEls.length > 0) {
      const combined = svgTextEls
        .map((el) => (el.textContent || '').trim())
        .filter(Boolean)
        .join(' ')
        .replace(/\\s+/g, ' ')
        .trim();
      if (/\\d/.test(combined)) {
        scoreText = combined;
      }
    }

    const containerText = cleanPhraseText(searchRoot.textContent || '').toLowerCase();
    const pctMatch = (scoreText || containerText).match(/(\\d{1,3})\\s*%/);
    const pct = pctMatch ? Number(pctMatch[1]) : null;

    const rootButtons = Array.from(searchRoot.querySelectorAll('button, [role="button"]')).filter((b) =>
      isDomVisible(b)
    );
    const tryAgainBtn =
      rootButtons.find((b) => cleanPhraseText(b.textContent || '').toLowerCase().includes('try again')) ||
      null;
    const continueBtn =
      (nextBtn && isDomVisible(nextBtn) ? nextBtn : null) ||
      rootButtons.find((b) => {
        const t = cleanPhraseText(b.textContent || '').toLowerCase();
        return t === 'continue' || t === 'next' || t.startsWith('next ');
      }) ||
      null;

    const isFailed =
      Boolean(tryAgainBtn) ||
      containerText.includes('try again') ||
      containerText.includes('needs improvement') ||
      containerText.includes('did not pass') ||
      containerText.includes("didn't pass") ||
      (containerText.includes('need') && containerText.includes('to pass')) ||
      (pct !== null && pct < 90 && (!h1El || !isDomVisible(h1El)));

    const notifyTitle = lessonLabel ? title + ' — ' + lessonLabel : title;
    const notifyBody =
      [subtitle, scoreText ? 'Score: ' + scoreText : ''].filter(Boolean).join(' • ') ||
      'You finished this section!';
    const key =
      (window.location && window.location.pathname ? window.location.pathname : '') +
      '::' +
      title +
      '::' +
      lessonLabel +
      '::' +
      scoreText +
      '::' +
      (isFailed ? 'fail' : 'pass');

    return {
      key,
      title,
      subtitle,
      lessonLabel,
      scoreText,
      pct,
      isFailed,
      tryAgainBtn: tryAgainBtn || (isFailed && repeatBtn && isDomVisible(repeatBtn) ? repeatBtn : null),
      continueBtn,
      notifyTitle,
      notifyBody,
    };
  }

  async function notifySectionComplete(info) {
    if (!info) return;
    state.statusText =
      (info.isFailed ? 'Section failed' : 'Section complete!') +
      (info.scoreText ? ' (' + info.scoreText + ')' : '');
    updateHud();

    if (!state.soundAndNotify) return;

    playCompletionChime();
    flashCompletionDocumentTitle(info.lessonLabel || info.title);

    const extOk = await requestExtensionNotification({
      title: info.notifyTitle,
      message: info.notifyBody,
    }).catch(() => false);

    if (!extOk) {
      try {
        if (typeof Notification !== 'undefined') {
          const spawnWebNotification = () => {
            const n = new Notification(info.notifyTitle, {
              body: info.notifyBody,
              tag: 'rs-section-complete',
            });
            n.onclick = () => {
              try {
                window.focus();
                n.close();
              } catch {}
            };
            setTimeout(() => {
              try {
                n.close();
              } catch {}
            }, 10000);
          };
          if (Notification.permission === 'granted') {
            spawnWebNotification();
          } else if (Notification.permission === 'default') {
            Notification.requestPermission()
              .then((perm) => {
                if (perm === 'granted') spawnWebNotification();
              })
              .catch(() => {});
          }
        }
      } catch {}
    }
  }

  function getCurrentPlayerPathId() {
    try {
      const m = (window.location && window.location.pathname ? window.location.pathname : '').match(
        /(PATH_[A-Za-z0-9_-]+)/
      );
      if (m) return m[1];
    } catch {}
    try {
      if (window.zoom_course_vars && window.zoom_course_vars.path_id) {
        return String(window.zoom_course_vars.path_id);
      }
    } catch {}
    return state.agent.activePathId || '';
  }

  function findHomeNavButton() {
    const homeSpan = document.querySelector('[data-qa="app_navbar_home"]');
    if (!homeSpan || !isDomVisible(homeSpan)) return null;
    return (
      homeSpan.closest('button, a, [role="button"], [class*="HeaderContainer"]') ||
      homeSpan.parentElement ||
      homeSpan
    );
  }

  function handleAgentCompletionNavigation(info) {
    if (!state.agent || !state.agent.enabled || !info) return;
    const now = Date.now();
    if (now - state.lastCompletionAt < 1100) return;
    if (now - state.agentLastCompletionActionAt < 2000) return;

    const pathId = getCurrentPlayerPathId();
    state.agentLastCompletionActionAt = now;
    state.agentRetryingStep = null;
    state.agentActiveWorkStep = null;
    state.agentRetryEntered = false;
    state.agentRetryIdleSince = 0;
    state.agentLastCurStep = null;
    state.agentNeedsForwardResume = false;
    state.agentReturnStep = 0;
    state.agentCircleRetryCounts = {};
    state.agentRetriedPendingSteps = {};
    state.agentUnfinishedSteps = {};
    state.agentKnownCorrectSteps = {};
    state.agentSkippedGreenStep = null;
    state.agentModalDismissAttempts = 0;
    state.lastSpokenKey = '';
    state.lastSelectedKey = '';
    state.lastTypedKey = '';

    if (info.isFailed) {
      if (pathId) {
        state.agent.failedPathsCount[pathId] = (state.agent.failedPathsCount[pathId] || 0) + 1;
        saveAgentState();
      }
      const failCount = pathId ? state.agent.failedPathsCount[pathId] || 1 : 1;
      if (failCount <= 2 && info.tryAgainBtn && isDomVisible(info.tryAgainBtn)) {
        state.statusText = 'Agent: Section failed — clicking Try again...';
        updateHud();
        clickChoiceElement(info.tryAgainBtn, 'nav');
        setTimeout(scanAndRun, 700);
        return;
      }
      const homeBtn = findHomeNavButton();
      if (homeBtn) {
        state.statusText = 'Agent: Returning Home from failed section...';
        updateHud();
        clickChoiceElement(homeBtn, 'nav');
        setTimeout(scanAndRun, 800);
      }
      return;
    }

    if (pathId) {
      state.agent.completedPaths[pathId] = true;
      state.agent.activePathId = '';
      state.agent.activePathKind = '';
      saveAgentState();
    }

    const homeBtn = findHomeNavButton();
    if (homeBtn) {
      state.statusText = 'Agent: Passed! Returning Home...';
      updateHud();
      clickChoiceElement(homeBtn, 'nav');
      setTimeout(scanAndRun, 800);
    } else if (info.continueBtn && isDomVisible(info.continueBtn)) {
      state.statusText = 'Agent: Passed! Advancing...';
      updateHud();
      clickChoiceElement(info.continueBtn, 'nav');
      setTimeout(scanAndRun, 800);
    }
  }

  function checkSectionCompletion() {
    const info = detectCompletionScreen();
    if (!info) {
      if (state.inCompletionScreen) {
        state.inCompletionScreen = false;
      }
      return false;
    }

    const isRepeatAfterCooldown = Date.now() - state.lastCompletionAt > 3000;
    if (
      !state.inCompletionScreen ||
      (info.key !== state.lastCompletionKey && isRepeatAfterCooldown)
    ) {
      state.inCompletionScreen = true;
      state.lastCompletionKey = info.key;
      state.lastCompletionAt = Date.now();
      notifySectionComplete(info);
    }
    handleAgentCompletionNavigation(info);
    return true;
  }

  // Agent Mode: Course Menu Parsing, Marking Overlay, Navigation & Circle Recovery
  function makeNoNoKey(sec) {
    if (sec && sec.pathId) return 'path::' + sec.pathId;
    if (sec && sec.unit && sec.lesson !== undefined && sec.sectionIndex !== undefined) {
      return 'pos::' + sec.unit + '::' + sec.lesson + '::' + sec.sectionIndex;
    }
    return '';
  }

  function isSectionNoNo(sec) {
    if (!sec || !state.agent || !state.agent.noNoMarks) return false;
    const marks = state.agent.noNoMarks;
    for (const k of Object.keys(marks)) {
      const m = marks[k];
      if (!m) continue;
      if (sec.pathId && m.pathId && sec.pathId === m.pathId) return true;
      if (
        sec.unit === m.unit &&
        sec.lesson === m.lesson &&
        sec.sectionIndex === m.sectionIndex
      ) {
        return true;
      }
    }
    return false;
  }

  function toggleNoNoMark(sec) {
    if (!sec) return false;
    const marks = state.agent.noNoMarks;
    let removed = false;
    for (const k of Object.keys(marks)) {
      const m = marks[k];
      if (!m) continue;
      if (
        (sec.pathId && m.pathId && sec.pathId === m.pathId) ||
        (sec.unit === m.unit && sec.lesson === m.lesson && sec.sectionIndex === m.sectionIndex)
      ) {
        delete marks[k];
        removed = true;
      }
    }
    if (!removed) {
      const key = makeNoNoKey(sec);
      if (key) {
        marks[key] = {
          pathId: sec.pathId || '',
          unit: sec.unit,
          lesson: sec.lesson,
          sectionIndex: sec.sectionIndex,
          title: sec.title || 'Section #' + (sec.sectionIndex + 1),
        };
      }
    }
    saveAgentState();
    return !removed;
  }

  function sectionOrderValue(m) {
    if (!m) return 0;
    return (Number(m.unit) || 0) * 10000 + (Number(m.lesson) || 0) * 100 + (Number(m.sectionIndex) || 0);
  }

  function getNormalizedAgentRange() {
    const s = state.agent.startMark;
    const e = state.agent.endMark;
    if (!s && !e) return null;
    if (s && !e) return { start: s, end: s, singlePoint: true };
    if (!s && e) return { start: e, end: e, singlePoint: true };
    return sectionOrderValue(s) <= sectionOrderValue(e)
      ? { start: s, end: e, singlePoint: false }
      : { start: e, end: s, singlePoint: false };
  }

  function isSectionInRange(sec, range) {
    if (!sec || !range) return false;
    const v = sectionOrderValue(sec);
    return v >= sectionOrderValue(range.start) && v <= sectionOrderValue(range.end);
  }

  function matchesMark(sec, mark) {
    if (!sec || !mark) return false;
    if (sec.pathId && mark.pathId && sec.pathId === mark.pathId) return true;
    return (
      sec.unit === mark.unit &&
      sec.lesson === mark.lesson &&
      sec.sectionIndex === mark.sectionIndex
    );
  }

  function formatMarkLabel(m) {
    if (!m) return 'Not set';
    return (
      'U' +
      m.unit +
      ' L' +
      m.lesson +
      ' #' +
      (m.sectionIndex + 1) +
      (m.title ? ' ' + m.title : '')
    );
  }

  function getAgentDoingInfo() {
    if (!state.agent) {
      return { shortCode: 'Idle', suffix: '', active: false, title: 'Agent Mode is idle' };
    }
    const cur = state.agent.currentSection;
    const meta = state.activePathMeta || loadActivePathMeta();
    const curPid = getCurrentPlayerPathId();
    const curMatchesPath = Boolean(cur && cur.unit && cur.lesson && (!curPid || !cur.pathId || cur.pathId === curPid));
    const metaMatchesPath = Boolean(meta && meta.unit && meta.lesson && (!curPid || !meta.pathId || meta.pathId === curPid));

    if (!state.agent.enabled) {
      if (curMatchesPath) {
        const code =
          'U' +
          cur.unit +
          ' L' +
          cur.lesson +
          (cur.sectionIndex !== null && cur.sectionIndex !== undefined
            ? ' #' + (Number(cur.sectionIndex) + 1)
            : '');
        return {
          shortCode: 'Paused · ' + code,
          suffix: cur.title ? cur.title : '',
          active: false,
          title: 'Paused at ' + code + (cur.title ? ' ' + cur.title : ''),
        };
      }
      if (curPid && metaMatchesPath) {
        const hasIdx = meta.sectionIndex !== null && meta.sectionIndex !== undefined;
        const code =
          'U' + meta.unit + ' L' + meta.lesson + (hasIdx ? ' #' + (Number(meta.sectionIndex) + 1) : '');
        const suffix = meta.sectionTitle || '';
        return {
          shortCode: 'Idle · ' + code,
          suffix,
          active: false,
          title: 'Idle on ' + code + (suffix ? ' ' + suffix : ''),
        };
      }
      return { shortCode: 'Idle', suffix: '', active: false, title: 'Agent Mode is idle' };
    }

    if (curMatchesPath) {
      const hasIdx = cur.sectionIndex !== null && cur.sectionIndex !== undefined;
      const code =
        'U' + cur.unit + ' L' + cur.lesson + (hasIdx ? ' #' + (Number(cur.sectionIndex) + 1) : '');
      const suffix = cur.title ? cur.title : !hasIdx ? 'Finding section...' : '';
      return {
        shortCode: code,
        suffix,
        active: true,
        title: code + (suffix ? ' ' + suffix : ''),
      };
    }

    if (metaMatchesPath) {
      const hasIdx = meta.sectionIndex !== null && meta.sectionIndex !== undefined;
      const code =
        'U' + meta.unit + ' L' + meta.lesson + (hasIdx ? ' #' + (Number(meta.sectionIndex) + 1) : '');
      const suffix = meta.sectionTitle || '';
      return {
        shortCode: code,
        suffix,
        active: true,
        title: code + (suffix ? ' ' + suffix : ''),
      };
    }

    if (state.agent.cursor && state.agent.cursor.unit && state.agent.cursor.lesson) {
      const code = 'U' + state.agent.cursor.unit + ' L' + state.agent.cursor.lesson;
      return {
        shortCode: code,
        suffix: 'Navigating...',
        active: true,
        title: code + ' Navigating...',
      };
    }

    return { shortCode: 'Starting...', suffix: '', active: true, title: 'Agent Mode starting...' };
  }

  function detectCourseViewContext() {
    const courseContainer = document.querySelector('[data-qa="course-menu-container"]');
    const showMenuSpan = document.querySelector('[data-qa="zoom_course_menu_unit_menu_open"]');
    const pathBadges = Array.from(document.querySelectorAll('[data-qa="path-badge"]')).filter((el) =>
      isDomVisible(el)
    );
    const unitItems = Array.from(document.querySelectorAll('[data-qa^="UnitItem-"]')).filter((el) =>
      isDomVisible(el)
    );

    if (courseContainer && (showMenuSpan || pathBadges.length > 0)) {
      let unit = null;
      let lesson = null;
      const lessonTitleEl = courseContainer.querySelector('[data-qa^="lessontitleunit"]');
      if (lessonTitleEl) {
        const qa = lessonTitleEl.getAttribute('data-qa') || '';
        const m = qa.match(/lessontitleunit(\\d+)lesson(\\d+)/i);
        if (m) {
          unit = Number(m[1]);
          lesson = Number(m[2]);
        }
      }
      if (!unit) {
        const unitEl = courseContainer.querySelector('[data-qa="unit_number"]');
        const m = ((unitEl && unitEl.textContent) || '').match(/(\\d+)/);
        if (m) unit = Number(m[1]);
      }
      if (!lesson) {
        const tabs = Array.from(courseContainer.querySelectorAll('[data-qa^="lesson-number-"]'));
        for (const tab of tabs) {
          const qa = tab.getAttribute('data-qa') || '';
          const idxM = qa.match(/lesson-number-(\\d+)/);
          if (!idxM) continue;
          let isActiveTab =
            (tab.className && tab.className.includes('41y4a9')) ||
            tab.getAttribute('aria-selected') === 'true' ||
            tab.getAttribute('data-selected') === 'true';
          if (!isActiveTab) {
            try {
              const bg = window.getComputedStyle(tab).backgroundColor || '';
              if (bg === 'rgb(255, 255, 255)') isActiveTab = true;
            } catch {}
          }
          if (isActiveTab) {
            lesson = Number(idxM[1]) + 1;
            break;
          }
        }
      }

      if (unit || lesson) saveLastMenuLoc(unit, lesson);

      const showMenuBtn = showMenuSpan
        ? showMenuSpan.closest('button, [role="button"]') || showMenuSpan
        : null;

      return {
        screen: 'lesson_menu',
        unit,
        lesson,
        pathBadges,
        showMenuBtn,
        courseContainer,
      };
    }

    if (unitItems.length > 0) {
      return { screen: 'units_grid', unitItems };
    }

    const inPlayer =
      Boolean(
        document.querySelector(
          '[data-qa="CoursePlayerMainPathStepLayout"], [data-qa="CoursePlayerFooterWrapper"], [data-qa^="ActComponent-"]'
        )
      ) || (window.location && window.location.pathname && window.location.pathname.includes('/course/'));

    if (inPlayer) {
      return { screen: 'player', pathId: getCurrentPlayerPathId() };
    }

    return { screen: 'unknown' };
  }

  function classifySectionRow(row, unit, lesson, sectionIndex) {
    const actionBtn = row.querySelector(
      'button[data-qa^="PathButtonCourseMenu-"], [data-qa^="PathButtonCourseMenu-"]'
    );
    const btnQa = (actionBtn && actionBtn.getAttribute('data-qa')) || '';
    const statusEl = row.querySelector('[data-qa^="completion-status-"]');
    const statusQa = (statusEl && statusEl.getAttribute('data-qa')) || '';

    const pathMatch = (btnQa + ' ' + statusQa).match(/(PATH_[A-Za-z0-9_-]+)/);
    const pathId = pathMatch ? pathMatch[1] : '';

    const statusKindMatch = statusQa.match(/^completion-status-([A-Z]+)-/);
    const statusKind = statusKindMatch ? statusKindMatch[1] : 'UNKNOWN';

    const titleEl = row.querySelector('[data-qa^="path_type_"]');
    const title = cleanPhraseText((titleEl && titleEl.textContent) || '') || 'Section';
    const btnText = cleanPhraseText((actionBtn && actionBtn.textContent) || '').toLowerCase();

    const pctEl = row.querySelector('[data-qa$="-actual_time_plural"]') || row;
    const pctText = cleanPhraseText(pctEl.textContent || '');
    const pctMatch = pctText.match(/(\\d{1,3})\\s*%/);
    const pct = pctMatch ? Math.min(100, Math.max(0, Number(pctMatch[1]))) : null;

    const rowLower = cleanPhraseText(row.textContent || '').toLowerCase();
    const hasCompletedState =
      Boolean(row.querySelector('[data-qa="zoom_course_menu_path_completion_state_completed"]')) ||
      /\\bcompleted\\b/.test(rowLower);
    const hasNeedsImprovement =
      Boolean(
        row.querySelector(
          '[data-qa="zoom_course_menu_path_completion_state_completed_needs_improvement"]'
        )
      ) ||
      (rowLower.includes('need') && rowLower.includes('to pass'));
    const hasInProgress =
      Boolean(row.querySelector('[data-qa="in_progress"]')) || rowLower.includes('in progress');

    let kind = 'unknown';
    if (pct === 100) {
      kind = 'completed_100';
    } else if (statusKind === 'ERROR' || btnText === 'try again' || hasNeedsImprovement) {
      kind = 'failed';
    } else if (btnText.includes('try for 100')) {
      kind = 'try_for_100';
    } else if ((statusKind === 'COMPLETE' || hasCompletedState) && pct !== null && pct < 100) {
      kind = 'try_for_100';
    } else if (btnText === 'review' || statusKind === 'COMPLETE' || hasCompletedState) {
      kind = 'completed_done';
    } else if (btnText === 'continue' || statusKind === 'ACTIVE' || hasInProgress) {
      kind = 'in_progress';
    } else if (btnText === 'start' || statusKind === 'INACTIVE') {
      kind = 'not_started';
    }

    return {
      row,
      actionBtn,
      pathId,
      unit: unit || 0,
      lesson: lesson || 0,
      sectionIndex,
      title,
      btnText,
      statusKind,
      pct,
      kind,
    };
  }

  function isSectionEligibleForAgent(sec) {
    if (!sec || !sec.actionBtn || !isDomVisible(sec.actionBtn)) {
      return { ok: false, reason: 'no-button' };
    }
    if (isSectionNoNo(sec)) {
      return { ok: false, reason: 'no-no' };
    }
    if (sec.kind === 'completed_100' || sec.pct === 100) {
      return { ok: false, reason: '100%' };
    }
    if (sec.kind === 'completed_done') {
      return { ok: false, reason: 'review' };
    }
    if (sec.kind === 'try_for_100') {
      if (state.agent.onlyFailed) return { ok: false, reason: 'only-failed' };
      if (!state.agent.redoTryFor100) return { ok: false, reason: 'ignore-try100' };
      if (sec.pathId && (state.agent.attemptedPaths[sec.pathId] || 0) >= 2) {
        return { ok: false, reason: 'attempted' };
      }
      return { ok: true, reason: 'try100' };
    }
    if (sec.kind === 'failed') {
      if (sec.pathId && (state.agent.failedPathsCount[sec.pathId] || 0) >= 3) {
        return { ok: false, reason: 'max-fails' };
      }
      if (sec.pathId && (state.agent.attemptedPaths[sec.pathId] || 0) >= 4) {
        return { ok: false, reason: 'attempted' };
      }
      return { ok: true, reason: 'failed' };
    }
    if (sec.kind === 'in_progress' || sec.kind === 'not_started') {
      if (state.agent.onlyFailed) return { ok: false, reason: 'only-failed' };
      if (sec.pathId && state.agent.completedPaths[sec.pathId]) {
        return { ok: false, reason: 'completed' };
      }
      if (sec.pathId && (state.agent.attemptedPaths[sec.pathId] || 0) >= 3) {
        return { ok: false, reason: 'attempted' };
      }
      return { ok: true, reason: sec.kind };
    }
    return { ok: false, reason: 'unknown' };
  }

  function ensureAgentMenuStyles() {
    if (document.getElementById('rs-automator-agent-styles')) return;
    const styleEl = document.createElement('style');
    styleEl.id = 'rs-automator-agent-styles';
    styleEl.textContent =
      '[data-rs-agent-row]{position:relative!important;transition:box-shadow 120ms ease,outline-color 120ms ease;}' +
      '[data-rs-agent-row][data-rs-agent-mark="range"]{outline:2px solid rgba(59,130,246,0.45)!important;outline-offset:-2px;}' +
      '[data-rs-agent-row][data-rs-agent-mark="start"]{outline:2px solid #10b981!important;outline-offset:-2px;box-shadow:inset 4px 0 0 #10b981!important;}' +
      '[data-rs-agent-row][data-rs-agent-mark="end"]{outline:2px solid #2563eb!important;outline-offset:-2px;box-shadow:inset -4px 0 0 #2563eb!important;}' +
      '[data-rs-agent-row][data-rs-agent-mark="both"]{outline:2px solid #0ea5e9!important;outline-offset:-2px;}' +
      '[data-rs-agent-row][data-rs-agent-mark="nono"]{outline:2px solid #ef4444!important;outline-offset:-2px;background-color:rgba(254,226,226,0.35)!important;}' +
      'body[data-rs-agent-picking="1"] [data-qa="path-badge"]{cursor:crosshair!important;}' +
      'body[data-rs-agent-picking="1"] [data-qa="path-badge"]:hover{outline:2px dashed #2563eb!important;outline-offset:-2px;}';
    (document.head || document.documentElement).appendChild(styleEl);
  }

  function applyMarkToSection(mode, sec) {
    if (!sec || !sec.unit || !sec.lesson) return;
    const markObj = {
      unit: sec.unit,
      lesson: sec.lesson,
      sectionIndex: sec.sectionIndex,
      pathId: sec.pathId || '',
      title: sec.title || '',
    };
    if (mode === 'start') {
      state.agent.startMark = markObj;
      state.agentPickMode = 'idle';
      state.statusText = 'Start set: ' + formatMarkLabel(markObj);
    } else if (mode === 'end') {
      state.agent.endMark = markObj;
      state.agentPickMode = 'idle';
      state.statusText = 'End set: ' + formatMarkLabel(markObj);
    } else if (mode === 'nono') {
      const added = toggleNoNoMark(sec);
      state.statusText = (added ? 'No-No added: ' : 'No-No removed: ') + formatMarkLabel(markObj);
    }
    saveAgentState();
    refreshCourseMenuAgentOverlay();
    updateHud();
  }

  function refreshCourseMenuAgentOverlay() {
    if (state.powerOff) {
      if (document.body) {
        document.body.removeAttribute('data-rs-agent-picking');
      }
      document.querySelectorAll('[data-rs-agent-row-bar]').forEach((el) => el.remove());
      document.querySelectorAll('[data-rs-agent-row]').forEach((row) => {
        row.removeAttribute('data-rs-agent-row');
        row.removeAttribute('data-rs-agent-mark');
        try {
          delete row.__rsAgentSec;
        } catch {}
      });
      const styleEl = document.getElementById('rs-automator-agent-styles');
      if (styleEl) styleEl.remove();
      return;
    }

    ensureAgentMenuStyles();
    if (document.body) {
      if (state.agentPickMode !== 'idle') {
        document.body.setAttribute('data-rs-agent-picking', '1');
      } else {
        document.body.removeAttribute('data-rs-agent-picking');
      }
    }

    const view = detectCourseViewContext();
    if (view.screen !== 'lesson_menu' || !view.unit || !view.lesson) return;

    const range = getNormalizedAgentRange();
    const showControls = Boolean(
      state.agent.expanded || state.agent.enabled || state.agentPickMode !== 'idle'
    );

    view.pathBadges.forEach((row, idx) => {
      const sec = classifySectionRow(row, view.unit, view.lesson, idx);
      row.__rsAgentSec = sec;
      row.setAttribute('data-rs-agent-row', '1');

      const isStart = matchesMark(sec, state.agent.startMark);
      const isEnd = matchesMark(sec, state.agent.endMark);
      const isNoNo = isSectionNoNo(sec);
      const inRange = range ? isSectionInRange(sec, range) : false;

      if (isNoNo) row.setAttribute('data-rs-agent-mark', 'nono');
      else if (isStart && isEnd) row.setAttribute('data-rs-agent-mark', 'both');
      else if (isStart) row.setAttribute('data-rs-agent-mark', 'start');
      else if (isEnd) row.setAttribute('data-rs-agent-mark', 'end');
      else if (inRange) row.setAttribute('data-rs-agent-mark', 'range');
      else row.removeAttribute('data-rs-agent-mark');

      let bar = row.querySelector('[data-rs-agent-row-bar]');
      const needBar = showControls || isStart || isEnd || isNoNo || inRange;
      if (!needBar) {
        if (bar) bar.remove();
        return;
      }

      if (!bar) {
        bar = document.createElement('div');
        bar.setAttribute('data-rs-agent-row-bar', '1');
        bar.style.cssText =
          'position:absolute;top:4px;right:12px;display:flex;align-items:center;gap:4px;z-index:20;font-family:system-ui,sans-serif;';
        bar.addEventListener('click', (ev) => {
          ev.stopPropagation();
        });
        row.appendChild(bar);
      }

      const sig = [
        showControls ? 1 : 0,
        isStart ? 1 : 0,
        isEnd ? 1 : 0,
        isNoNo ? 1 : 0,
        inRange ? 1 : 0,
        sec.kind,
      ].join('|');
      if (bar.getAttribute('data-sig') === sig) return;
      bar.setAttribute('data-sig', sig);
      bar.innerHTML = '';

      const addBadge = (text, bg, fg, bd) => {
        const sp = document.createElement('span');
        sp.textContent = text;
        sp.style.cssText =
          'font-size:10px;font-weight:700;padding:1px 5px;border-radius:4px;border:1px solid ' +
          bd +
          ';background:' +
          bg +
          ';color:' +
          fg +
          ';';
        bar.appendChild(sp);
      };

      if (isNoNo) addBadge('NO-NO', '#fef2f2', '#b91c1c', '#fca5a5');
      if (isStart) addBadge('START', '#ecfdf5', '#047857', '#6ee7b7');
      if (isEnd) addBadge('END', '#eff6ff', '#1d4ed8', '#93c5fd');
      if (!isStart && !isEnd && !isNoNo && inRange) {
        addBadge(sec.kind === 'completed_100' ? '100% SKIP' : 'IN RANGE', '#f0f9ff', '#0369a1', '#bae6fd');
      }

      if (showControls) {
        const makePickBtn = (label, active, activeBg, activeFg, mode, titleText) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.textContent = label;
          btn.title = titleText;
          btn.style.cssText =
            'font-size:10px;font-weight:700;padding:1px 5px;border-radius:4px;cursor:pointer;border:1px solid ' +
            (active ? activeFg : '#cbd5e1') +
            ';background:' +
            (active ? activeBg : '#ffffff') +
            ';color:' +
            (active ? activeFg : '#475569') +
            ';';
          btn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            const curSec = row.__rsAgentSec || sec;
            applyMarkToSection(mode, curSec);
          });
          bar.appendChild(btn);
        };
        makePickBtn('S', isStart, '#dcfce7', '#15803d', 'start', 'Mark as Agent Start section');
        makePickBtn('E', isEnd, '#dbeafe', '#1d4ed8', 'end', 'Mark as Agent End section');
        makePickBtn('✕', isNoNo, '#fee2e2', '#b91c1c', 'nono', 'Toggle No-No exclude mark');
      }
    });
  }

  document.addEventListener(
    'click',
    (ev) => {
      if (state.powerOff) return;
      if (hudEl && hudEl.contains(ev.target)) return;
      const row =
        ev.target && ev.target.closest ? ev.target.closest('[data-qa="path-badge"]') : null;
      if (!row) return;
      if (state.agentPickMode === 'idle') {
        const view = detectCourseViewContext();
        if (view.screen === 'lesson_menu' && (view.unit || view.lesson)) {
          const idx = view.pathBadges.indexOf(row);
          const sec = classifySectionRow(row, view.unit, view.lesson, idx !== -1 ? idx : 0);
          saveActivePathMeta({
            pathId: sec.pathId || '',
            unit: view.unit || sec.unit || null,
            lesson: view.lesson || sec.lesson || null,
            sectionIndex: idx !== -1 ? idx : sec.sectionIndex,
            sectionTitle: sec.title && sec.title !== 'Section' ? sec.title : '',
          });
        }
        return;
      }
      ev.preventDefault();
      ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === 'function') {
        ev.stopImmediatePropagation();
      }
      const view = detectCourseViewContext();
      if (view.screen !== 'lesson_menu' || !view.unit || !view.lesson) return;
      const idx = view.pathBadges.indexOf(row);
      if (idx === -1) return;
      const sec = classifySectionRow(row, view.unit, view.lesson, idx);
      applyMarkToSection(state.agentPickMode, sec);
    },
    true
  );

  document.addEventListener('keydown', (ev) => {
    if (!state.powerOff && ev.key === 'Escape' && state.agentPickMode !== 'idle') {
      state.agentPickMode = 'idle';
      state.statusText = 'Pick mode cancelled';
      refreshCourseMenuAgentOverlay();
      updateHud();
    }
  });

  function advanceAgentCursor(range) {
    if (!range || !state.agent.cursor) return false;
    let { unit, lesson } = state.agent.cursor;
    const endU = range.end.unit;
    const endL = range.end.lesson;

    if (unit < endU && lesson < 4) {
      lesson += 1;
    } else if (unit < endU && lesson >= 4) {
      unit += 1;
      lesson = 1;
    } else if (unit === endU && lesson < endL) {
      lesson += 1;
    } else {
      return false;
    }

    state.agent.cursor = { unit, lesson };
    state.agent.currentSection = { unit, lesson, sectionIndex: null, pathId: '', title: '' };
    saveAgentState();
    return true;
  }

  function finishAgentRun(reason) {
    state.agent.enabled = false;
    state.agent.cursor = null;
    state.agent.currentSection = null;
    state.agent.activePathId = '';
    state.agent.activePathKind = '';
    saveAgentState();
    state.statusText = reason || 'Agent Mode complete!';
    updateHud();
    refreshCourseMenuAgentOverlay();
    if (state.soundAndNotify) {
      playCompletionChime();
    }
  }

  function runCourseMenuAgentNavigation(view) {
    if (!state.agent || !state.agent.enabled) return false;
    const now = Date.now();
    if (now - state.agentLastNavAt < 1100) return true;

    const range = getNormalizedAgentRange();
    if (!range) {
      finishAgentRun('Mark Start & End sections first');
      return true;
    }

    if (!state.agent.cursor) {
      state.agent.cursor = { unit: range.start.unit, lesson: range.start.lesson };
      saveAgentState();
    }

    let targetUnit = Math.max(range.start.unit, Math.min(range.end.unit, state.agent.cursor.unit));
    let targetLesson = state.agent.cursor.lesson;
    if (targetUnit === range.start.unit && targetLesson < range.start.lesson) {
      targetLesson = range.start.lesson;
    }
    if (targetUnit === range.end.unit && targetLesson > range.end.lesson) {
      targetLesson = range.end.lesson;
    }
    if (targetUnit !== state.agent.cursor.unit || targetLesson !== state.agent.cursor.lesson) {
      state.agent.cursor = { unit: targetUnit, lesson: targetLesson };
      saveAgentState();
    }

    if (view.screen === 'units_grid') {
      state.agent.currentSection = {
        unit: targetUnit,
        lesson: targetLesson,
        sectionIndex: null,
        pathId: '',
        title: '',
      };
      saveAgentState();
      const unitCard = document.querySelector('[data-qa="UnitItem-' + targetUnit + '"]');
      if (unitCard && isDomVisible(unitCard)) {
        state.agentLastNavAt = now;
        state.statusText = 'Agent: Opening Unit ' + targetUnit + '...';
        updateHud();
        try {
          unitCard.scrollIntoView({ block: 'center', behavior: 'instant' });
        } catch {}
        clickChoiceElement(unitCard, 'nav');
        setTimeout(scanAndRun, 700);
        return true;
      }
      state.statusText = 'Agent: Waiting for Unit ' + targetUnit + ' card...';
      updateHud();
      return true;
    }

    if (view.screen === 'lesson_menu') {
      if (!view.unit || !view.lesson) return true;

      if (view.unit !== targetUnit) {
        state.agent.currentSection = {
          unit: targetUnit,
          lesson: targetLesson,
          sectionIndex: null,
          pathId: '',
          title: '',
        };
        saveAgentState();
        if (view.showMenuBtn && isDomVisible(view.showMenuBtn)) {
          state.agentLastNavAt = now;
          state.statusText = 'Agent: Clicking Show Menu (need Unit ' + targetUnit + ')...';
          updateHud();
          clickChoiceElement(view.showMenuBtn, 'nav');
          setTimeout(scanAndRun, 700);
          return true;
        }
        return true;
      }

      if (view.lesson !== targetLesson) {
        state.agent.currentSection = {
          unit: targetUnit,
          lesson: targetLesson,
          sectionIndex: null,
          pathId: '',
          title: '',
        };
        saveAgentState();
        const tab = document.querySelector('[data-qa="lesson-number-' + (targetLesson - 1) + '"]');
        if (tab && isDomVisible(tab)) {
          state.agentLastNavAt = now;
          state.statusText = 'Agent: Switching to Unit ' + targetUnit + ' Lesson ' + targetLesson + '...';
          updateHud();
          clickChoiceElement(tab, 'nav');
          setTimeout(scanAndRun, 700);
          return true;
        }
        return true;
      }

      if (view.pathBadges.length === 0) return true;

      const minIdx =
        targetUnit === range.start.unit && targetLesson === range.start.lesson
          ? range.start.sectionIndex
          : 0;
      const maxIdx =
        targetUnit === range.end.unit && targetLesson === range.end.lesson
          ? range.end.sectionIndex
          : 9999;

      for (let idx = 0; idx < view.pathBadges.length; idx++) {
        if (idx < minIdx || idx > maxIdx) continue;
        const sec = classifySectionRow(view.pathBadges[idx], view.unit, view.lesson, idx);
        const elig = isSectionEligibleForAgent(sec);
        if (elig.ok) {
          state.agentLastNavAt = now;
          state.agent.activePathId = sec.pathId || '';
          state.agent.activePathKind = sec.kind || '';
          state.agent.currentSection = {
            unit: view.unit || sec.unit,
            lesson: view.lesson || sec.lesson,
            sectionIndex: idx,
            pathId: sec.pathId || '',
            title: sec.title && sec.title !== 'Section' ? sec.title : '',
          };
          if (sec.pathId) {
            state.agent.attemptedPaths[sec.pathId] =
              (state.agent.attemptedPaths[sec.pathId] || 0) + 1;
          }
          saveActivePathMeta({
            pathId: sec.pathId || '',
            unit: view.unit || sec.unit || null,
            lesson: view.lesson || sec.lesson || null,
            sectionIndex: idx,
            sectionTitle: sec.title && sec.title !== 'Section' ? sec.title : '',
          });
          saveAgentState();
          state.agentRetryingStep = null;
          state.agentActiveWorkStep = null;
          state.agentRetryEntered = false;
          state.agentRetryIdleSince = 0;
          state.agentLastCurStep = null;
          state.agentNeedsForwardResume = false;
          state.agentReturnStep = 0;
          state.agentCircleRetryCounts = {};
          state.agentRetriedPendingSteps = {};
          state.agentUnfinishedSteps = {};
          state.agentKnownCorrectSteps = {};
          state.agentSkippedGreenStep = null;
          state.agentModalDismissAttempts = 0;
          state.lastSpokenKey = '';
          state.lastSelectedKey = '';
          state.lastTypedKey = '';
          state.statusText =
            'Agent: Entering U' + view.unit + ' L' + view.lesson + ' #' + (idx + 1) + ' (' + sec.title + ')';
          updateHud();
          try {
            sec.actionBtn.scrollIntoView({ block: 'center', behavior: 'instant' });
          } catch {}
          clickChoiceElement(sec.actionBtn, 'nav');
          setTimeout(scanAndRun, 800);
          return true;
        }
      }

      const hasMore = advanceAgentCursor(range);
      if (hasMore) {
        state.statusText =
          'Agent: Moving to U' + state.agent.cursor.unit + ' L' + state.agent.cursor.lesson + '...';
        updateHud();
        setTimeout(scanAndRun, 250);
      } else {
        finishAgentRun('Agent Mode complete! Range finished.');
      }
      return true;
    }

    return false;
  }

  function shouldRedoFailedCirclesInPlayer(prog, hasActiveTask) {
    if (!prog || !prog.incorrectCircles || prog.incorrectCircles.length === 0) {
      return false;
    }
    const passPct = 90;
    const maxAllowedIncorrect =
      prog.total > 0 ? Math.floor(prog.total * (1 - passPct / 100)) : null;

    const cannotReachPassByScore =
      prog.total > 0 &&
      maxAllowedIncorrect !== null &&
      prog.incorrect > maxAllowedIncorrect;

    const endedUnderPass =
      prog.notStartedCircles.length === 0 &&
      !hasActiveTask &&
      ((prog.total > 0 && prog.scorePct !== null && prog.scorePct < passPct) || prog.total === 0);

    const cannotReachPassByCircles =
      prog.total === 0 &&
      prog.totalCircles >= 3 &&
      (prog.totalCircles - prog.incorrectCircles.length) / prog.totalCircles < passPct / 100;

    const wants100Redo = Boolean(
      state.agent &&
        state.agent.redoTryFor100 &&
        (!state.agent.activePathKind || state.agent.activePathKind === 'try_for_100')
    );

    return Boolean(
      cannotReachPassByScore || endedUnderPass || cannotReachPassByCircles || wants100Redo
    );
  }

  function handleRedoPromptModal() {
    const redo = inspectRedoPromptModal();
    if (!redo || !redo.button) {
      state.agentModalDismissAttempts = 0;
      state.agentLastModalStep = null;
      return false;
    }
    if (!state.agent || !state.agent.enabled) {
      state.agentModalDismissAttempts = 0;
      return true;
    }

    const now = Date.now();
    const prog = inspectPlayerProgress();
    const curStep = prog.currentCircles[0] ? prog.currentCircles[0].step : null;
    if (curStep !== state.agentLastModalStep) {
      state.agentLastModalStep = curStep;
      state.agentModalDismissAttempts = 0;
    }
    const pathId = getCurrentPlayerPathId() || 'unknown';
    const rKey = curStep !== null ? pathId + '::' + curStep : '';
    const circleRetries = rKey ? state.agentCircleRetryCounts[rKey] || 0 : 0;
    const isZeroIncorrect = redo.incorrectCount === 0;
    const isRetriesExhausted =
      !isZeroIncorrect &&
      rKey &&
      (state.agentRetryingStep === curStep ? circleRetries > 3 : circleRetries >= 3);

    const nextBlankTarget =
      prog.notStartedCircles.find((c) => curStep !== null && c.step < curStep) ||
      (state.agentReturnStep
        ? prog.notStartedCircles.find(
            (c) => c.step >= state.agentReturnStep && c.step !== curStep
          )
        : null) ||
      prog.notStartedCircles.find((c) => curStep === null || c.step > curStep) ||
      prog.notStartedCircles.find((c) => c.step !== curStep) ||
      null;

    const rawIncorrectTarget =
      prog.incorrectCircles.find(
        (c) =>
          c.step !== curStep &&
          (state.agentCircleRetryCounts[pathId + '::' + c.step] || 0) < 3
      ) || null;
    const nextIncorrectTarget =
      rawIncorrectTarget && shouldRedoFailedCirclesInPlayer(prog, false)
        ? rawIncorrectTarget
        : null;

    const finalCircle = prog.finalCircle || null;
    const isOnFinalCircle = Boolean(finalCircle && curStep !== null && curStep === finalCircle.step);
    const hasNoRemainingCircles = !nextBlankTarget && !nextIncorrectTarget;
    const mustRedoFinalToEscape = Boolean(
      isOnFinalCircle && hasNoRemainingCircles && isZeroIncorrect
    );

    if ((isZeroIncorrect || isRetriesExhausted) && !mustRedoFinalToEscape) {
      if (now - state.agentLastModalDismissAt < 650) return true;
      state.agentLastModalDismissAt = now;
      if (curStep !== null) {
        state.agentSkippedGreenStep = curStep;
        delete state.agentRetriedPendingSteps[curStep];
        delete state.agentUnfinishedSteps[curStep];
        state.agentKnownCorrectSteps[curStep] = true;
      }
      if (state.agentRetryingStep === curStep) {
        state.agentRetryingStep = null;
        state.agentRetryEntered = false;
        state.agentRetryIdleSince = 0;
      }
      if (state.agentActiveWorkStep === curStep) {
        state.agentActiveWorkStep = null;
      }
      state.agentIdlePlayerSince = 0;
      const attempt = state.agentModalDismissAttempts || 0;
      state.agentModalDismissAttempts = attempt + 1;

      const directTarget = nextBlankTarget || nextIncorrectTarget;
      if (!directTarget && finalCircle && !isOnFinalCircle) {
        state.agentRetryingStep = null;
        state.agentActiveWorkStep = null;
        state.agentNeedsForwardResume = false;
        state.agentReturnStep = 0;
        state.statusText =
          'Agent: Jumping to final circle #' + finalCircle.step + ' to finish...';
        updateHud();
        if (attempt >= 1) {
          dismissRedoPromptModal(redo.dialog);
        }
        if (attempt === 0 || now - state.agentLastCircleClickAt >= 1200) {
          state.agentLastCircleClickAt = now;
          clickChoiceElement(finalCircle.el, 'circle');
        }
        setTimeout(scanAndRun, 550);
        return true;
      }

      state.agentNeedsForwardResume = true;
      state.statusText = isZeroIncorrect
        ? 'Agent: Green circle' +
          (curStep ? ' #' + curStep : '') +
          ' (0 wrong) — skipping...'
        : 'Agent: Circle' +
          (curStep ? ' #' + curStep : '') +
          ' retry limit reached — skipping...';
      updateHud();
      dismissRedoPromptModal(redo.dialog);

      // Fallback if backdrop/Escape did not unmount the PromptDialog on the first attempt:
      // directly navigate to the next eligible failed or unfinished circle in the footer.
      if (attempt >= 1 && directTarget) {
        state.agentLastCircleClickAt = now;
        state.agentModalDismissAttempts = 0;
        delete state.agentKnownCorrectSteps[directTarget.step];
        state.agentUnfinishedSteps[directTarget.step] = true;
        if (prog.incorrectCircles.some((c) => c.step === directTarget.step)) {
          state.agentRetryingStep = directTarget.step;
          state.agentRetryEntered = false;
          state.agentRetryIdleSince = 0;
          state.agentActiveWorkStep = null;
        } else {
          state.agentRetryingStep = null;
          state.agentActiveWorkStep = directTarget.step;
          state.agentRetriedPendingSteps[directTarget.step] = true;
        }
        clickChoiceElement(directTarget.el, 'circle');
      }
      setTimeout(scanAndRun, 550);
      return true;
    }

    if (now - state.agentLastRedoClickAt < 900) return true;
    state.agentModalDismissAttempts = 0;
    state.agentLastRedoClickAt = now;
    state.agentLastTaskAt = now;
    if (curStep !== null) {
      if (state.agentRetryingStep !== curStep) {
        if (rKey && !isZeroIncorrect) {
          state.agentCircleRetryCounts[rKey] = (state.agentCircleRetryCounts[rKey] || 0) + 1;
        }
        state.agentRetryingStep = curStep;
        state.agentNeedsForwardResume = !mustRedoFinalToEscape;
      }
      state.agentActiveWorkStep = curStep;
      state.agentRetriedPendingSteps[curStep] = true;
      state.agentUnfinishedSteps[curStep] = true;
      delete state.agentKnownCorrectSteps[curStep];
      state.agentRetryEntered = false;
      state.agentRetryIdleSince = 0;
    }
    if (mustRedoFinalToEscape) {
      state.agentNeedsForwardResume = false;
      state.agentReturnStep = 0;
    }
    state.lastSpokenKey = '';
    state.lastSpokenAt = 0;
    state.lastSelectedKey = '';
    state.lastSelectedAt = 0;
    state.lastTypedKey = '';
    state.lastTypedAt = 0;
    state.lastErrorKey = '';
    state.lastErrorAt = 0;
    state.statusText = mustRedoFinalToEscape
      ? 'Agent: Redoing final circle #' + curStep + ' to finish...'
      : 'Agent: Clicking Redo on question...';
    updateHud();
    clickChoiceElement(redo.button, 'modal');
    setTimeout(scanAndRun, 350);
    return true;
  }

  function inspectPlayerProgress() {
    const footer = document.querySelector('[data-qa="CoursePlayerFooterWrapper"]') || document;
    const rawIcons = Array.from(footer.querySelectorAll('[data-qa^="RSIcon-Pathstep"]'));

    const correctCircles = [];
    const incorrectCircles = [];
    const currentCircles = [];
    const notStartedCircles = [];

    for (const el of rawIcons) {
      if (el.closest('table') || el.closest('[data-qa="ScorePopupHeader"]')) continue;
      const qa = el.getAttribute('data-qa') || '';
      const m = qa.match(/^RSIcon-Pathstep(Correct|Incorrect|Current|NotStarted)-(\\d+)$/);
      if (!m) continue;
      const stepNum = Number(m[2]);
      if (!stepNum || stepNum <= 0) continue;
      const entry = { kind: m[1], step: stepNum, el };
      if (m[1] === 'Correct') correctCircles.push(entry);
      else if (m[1] === 'Incorrect') incorrectCircles.push(entry);
      else if (m[1] === 'Current') currentCircles.push(entry);
      else if (m[1] === 'NotStarted') notStartedCircles.push(entry);
    }

    const allCircles = correctCircles
      .concat(incorrectCircles, currentCircles, notStartedCircles)
      .sort((a, b) => a.step - b.step);
    const finalCircle = allCircles.length ? allCircles[allCircles.length - 1] : null;

    const readNumCell = (qaName) => {
      const labelEl = footer.querySelector('[data-qa="' + qaName + '"]');
      if (!labelEl) return null;
      const next = labelEl.nextElementSibling;
      const txt = cleanPhraseText((next && next.textContent) || '');
      const m = txt.match(/(\\d+)/);
      return m ? Number(m[1]) : null;
    };

    let scorePct = null;
    const scoreLabel = footer.querySelector('[data-qa="zoom_score_popup_score"]');
    if (scoreLabel && scoreLabel.parentElement) {
      const m = (scoreLabel.parentElement.textContent || '').match(/(\\d{1,3})\\s*%/);
      if (m) scorePct = Number(m[1]);
    }

    const correct = readNumCell('zoom_score_popup_correct');
    const incorrect = readNumCell('zoom_score_popup_incorrect');
    const skipped = readNumCell('zoom_score_popup_skipped');

    let total = null;
    const totalLabel = footer.querySelector('[data-qa="zoom_score_popup_total"]');
    if (totalLabel && totalLabel.parentElement) {
      const m = (totalLabel.parentElement.textContent || '').match(/(\\d+)/);
      if (m) total = Number(m[1]);
    }

    return {
      scorePct,
      correct: correct !== null ? correct : 0,
      incorrect: incorrect !== null ? incorrect : 0,
      skipped: skipped !== null ? skipped : 0,
      total: total !== null ? total : 0,
      correctCircles,
      incorrectCircles,
      currentCircles,
      notStartedCircles,
      allCircles,
      finalCircle,
      maxStep: finalCircle ? finalCircle.step : null,
      totalCircles:
        correctCircles.length +
        incorrectCircles.length +
        currentCircles.length +
        notStartedCircles.length,
    };
  }

  function handlePlayerAgentRecovery(hasActiveTask) {
    if (!state.agent || !state.agent.enabled) return false;
    if (state.speaking || state.typing || state.selecting || isBlockedOverlayActive()) {
      state.agentIdlePlayerSince = 0;
      state.agentRetryIdleSince = 0;
      return false;
    }

    const view = detectCourseViewContext();
    if (view.screen !== 'player') return false;

    const now = Date.now();
    const prog = inspectPlayerProgress();
    const curStep = prog.currentCircles[0] ? prog.currentCircles[0].step : null;
    const pathId = getCurrentPlayerPathId() || 'unknown';

    for (let i = 0; i < prog.correctCircles.length; i++) {
      const s = prog.correctCircles[i].step;
      state.agentKnownCorrectSteps[s] = true;
      delete state.agentRetriedPendingSteps[s];
      delete state.agentUnfinishedSteps[s];
    }
    for (let i = 0; i < prog.incorrectCircles.length; i++) {
      const s = prog.incorrectCircles[i].step;
      delete state.agentKnownCorrectSteps[s];
      state.agentUnfinishedSteps[s] = true;
    }
    for (let i = 0; i < prog.notStartedCircles.length; i++) {
      const s = prog.notStartedCircles[i].step;
      delete state.agentKnownCorrectSteps[s];
      state.agentUnfinishedSteps[s] = true;
    }

    if (curStep !== state.agentLastCurStep) {
      state.agentLastCurStep = curStep;
      state.agentIdlePlayerSince = 0;
      state.agentRetryIdleSince = 0;
      if (curStep !== null) {
        if (curStep !== state.agentSkippedGreenStep) {
          state.agentSkippedGreenStep = null;
        }
        if (state.agentActiveWorkStep !== null && curStep !== state.agentActiveWorkStep) {
          state.agentActiveWorkStep = null;
        }
      }
    }

    const isCurCorrect =
      curStep !== null && prog.correctCircles.some((c) => c.step === curStep);
    const isCurIncorrect =
      curStep !== null && prog.incorrectCircles.some((c) => c.step === curStep);
    const isCurSkipped =
      curStep !== null && curStep === state.agentSkippedGreenStep;
    const isCurGreenOrSkipped = Boolean(isCurCorrect || isCurSkipped);
    const isAudioRecent =
      state.rosettaAudioSpeaking ||
      (state.rosettaAudioLastSpeakingAt && now - state.rosettaAudioLastSpeakingAt < 1800) ||
      (state.rosettaAudioLastFinishedAt && now - state.rosettaAudioLastFinishedAt < 1800);

    if (
      (hasActiveTask || isAudioRecent) &&
      curStep !== null &&
      !isCurGreenOrSkipped &&
      !isCurIncorrect &&
      !state.agentKnownCorrectSteps[curStep]
    ) {
      state.agentActiveWorkStep = curStep;
      state.agentUnfinishedSteps[curStep] = true;
    }

    if (isAudioRecent) {
      state.agentIdlePlayerSince = 0;
      state.agentRetryIdleSince = 0;
      return false;
    }

    // Never abandon a circle we clicked Redo on while it is still active/unfinished.
    if (state.agentRetryingStep !== null && curStep === state.agentRetryingStep) {
      if (isCurGreenOrSkipped) {
        delete state.agentRetriedPendingSteps[curStep];
        delete state.agentUnfinishedSteps[curStep];
        state.agentRetryingStep = null;
        state.agentActiveWorkStep = null;
        state.agentRetryEntered = false;
        state.agentRetryIdleSince = 0;
      } else {
        state.agentRetryEntered = true;
        state.agentActiveWorkStep = curStep;
        state.agentRetriedPendingSteps[curStep] = true;
        state.agentUnfinishedSteps[curStep] = true;
        delete state.agentKnownCorrectSteps[curStep];
        state.agentIdlePlayerSince = 0;
        state.agentRetryIdleSince = 0;
        return false;
      }
    } else if (state.agentRetryingStep !== null && curStep === null) {
      if (
        (state.agentLastRedoClickAt && now - state.agentLastRedoClickAt < 8000) ||
        (state.agentLastCircleClickAt && now - state.agentLastCircleClickAt < 8000)
      ) {
        return false;
      }
      state.agentRetryingStep = null;
      state.agentRetryEntered = false;
      state.agentRetryIdleSince = 0;
    } else if (state.agentRetryingStep !== null && curStep !== state.agentRetryingStep) {
      if (
        !state.agentRetryEntered &&
        ((state.agentLastRedoClickAt && now - state.agentLastRedoClickAt < 6000) ||
          (state.agentLastCircleClickAt && now - state.agentLastCircleClickAt < 6000))
      ) {
        return false;
      }
      state.agentRetryingStep = null;
      state.agentRetryEntered = false;
      state.agentRetryIdleSince = 0;
    }

    // Stay on any unfinished/in-progress circle until Rosetta completes it and advances curStep.
    const isCurMustFinish =
      curStep !== null &&
      !isCurGreenOrSkipped &&
      !isCurIncorrect &&
      !state.agentKnownCorrectSteps[curStep] &&
      (curStep === state.agentActiveWorkStep ||
        Boolean(state.agentRetriedPendingSteps[curStep]) ||
        Boolean(state.agentUnfinishedSteps[curStep]));
    if (isCurMustFinish) {
      state.agentIdlePlayerSince = 0;
      return false;
    }

    if (
      now - state.agentLastCircleClickAt < 1600 ||
      now - state.agentLastRedoClickAt < 1800 ||
      now - state.agentLastModalDismissAt < 500 ||
      now - state.agentLastTaskAt < 1300
    ) {
      return false;
    }

    // If we landed on a circle whose prior state isn't known-green yet and has no task yet,
    // wait briefly so slow-loading steps can activate before deciding it's an idle completed step.
    if (curStep !== null && !isCurGreenOrSkipped && !isCurIncorrect && !state.agentKnownCorrectSteps[curStep]) {
      if (hasActiveTask) {
        state.agentActiveWorkStep = curStep;
        state.agentUnfinishedSteps[curStep] = true;
        state.agentIdlePlayerSince = 0;
        return false;
      }
      if (!state.agentIdlePlayerSince) state.agentIdlePlayerSince = now;
      if (now - state.agentIdlePlayerSince < 4000) {
        return false;
      }
    }

    const wantsRedoFailed = shouldRedoFailedCirclesInPlayer(prog, hasActiveTask);
    const eligibleCircle = wantsRedoFailed
      ? prog.incorrectCircles.find(
          (c) => (state.agentCircleRetryCounts[pathId + '::' + c.step] || 0) < 3
        ) || null
      : null;

    // Finish any pending/retried blank circle or earlier blank circle BEFORE moving to the next red circle.
    const pendingBlankTarget =
      prog.notStartedCircles.find((c) => Boolean(state.agentRetriedPendingSteps[c.step])) ||
      (eligibleCircle
        ? prog.notStartedCircles.find((c) => c.step < eligibleCircle.step) || null
        : null) ||
      (state.agentNeedsForwardResume && curStep !== null
        ? prog.notStartedCircles.find((c) => c.step < curStep) || null
        : null);

    if (pendingBlankTarget) {
      state.agentLastCircleClickAt = now;
      state.agentIdlePlayerSince = 0;
      state.agentRetryIdleSince = 0;
      state.agentRetryingStep = null;
      state.agentRetryEntered = false;
      state.agentActiveWorkStep = pendingBlankTarget.step;
      state.agentRetriedPendingSteps[pendingBlankTarget.step] = true;
      state.agentUnfinishedSteps[pendingBlankTarget.step] = true;
      delete state.agentKnownCorrectSteps[pendingBlankTarget.step];
      state.statusText =
        'Agent: Finishing pending circle #' + pendingBlankTarget.step + '...';
      updateHud();
      clickChoiceElement(pendingBlankTarget.el, 'circle');
      setTimeout(scanAndRun, 350);
      return true;
    }

    if (eligibleCircle) {
      const rKey = pathId + '::' + eligibleCircle.step;
      state.agentCircleRetryCounts[rKey] = (state.agentCircleRetryCounts[rKey] || 0) + 1;
      state.agentLastCircleClickAt = now;
      if (curStep && curStep !== eligibleCircle.step) {
        state.agentReturnStep = state.agentReturnStep
          ? Math.min(state.agentReturnStep, curStep)
          : curStep;
      }
      state.agentNeedsForwardResume = true;
      state.agentIdlePlayerSince = 0;
      state.agentRetryIdleSince = 0;
      state.agentRetryEntered = false;
      state.agentActiveWorkStep = null;
      state.agentRetryingStep = eligibleCircle.step;
      state.agentUnfinishedSteps[eligibleCircle.step] = true;
      delete state.agentKnownCorrectSteps[eligibleCircle.step];
      state.statusText =
        'Agent: Redoing failed circle #' +
        eligibleCircle.step +
        (prog.total ? ' (' + prog.incorrect + ' failed/' + prog.total + ')' : '');
      updateHud();
      clickChoiceElement(eligibleCircle.el, 'circle');
      setTimeout(scanAndRun, 350);
      return true;
    }

    // After finishing failed circles, resume remaining forward blank circles.
    if (state.agentNeedsForwardResume) {
      if (!hasActiveTask) {
        const forwardTarget =
          (state.agentReturnStep
            ? prog.notStartedCircles.find(
                (c) => c.step >= state.agentReturnStep && c.step !== curStep
              )
            : null) ||
          prog.notStartedCircles.find((c) => curStep === null || c.step > curStep) ||
          prog.notStartedCircles.find((c) => c.step !== curStep);

        if (forwardTarget) {
          const isOnCompleted =
            isCurGreenOrSkipped ||
            (curStep !== null && Boolean(state.agentKnownCorrectSteps[curStep]));

          if (!isOnCompleted) {
            if (!state.agentIdlePlayerSince) state.agentIdlePlayerSince = now;
            if (now - state.agentIdlePlayerSince <= 5000) {
              return false;
            }
          }

          state.agentLastCircleClickAt = now;
          state.agentNeedsForwardResume = false;
          state.agentReturnStep = 0;
          state.agentIdlePlayerSince = 0;
          state.agentSkippedGreenStep = null;
          state.agentActiveWorkStep = forwardTarget.step;
          state.agentRetriedPendingSteps[forwardTarget.step] = true;
          state.agentUnfinishedSteps[forwardTarget.step] = true;
          delete state.agentKnownCorrectSteps[forwardTarget.step];
          state.statusText = 'Agent: Resuming at circle #' + forwardTarget.step + '...';
          updateHud();
          clickChoiceElement(forwardTarget.el, 'circle');
          setTimeout(scanAndRun, 350);
          return true;
        }
        state.agentNeedsForwardResume = false;
        state.agentReturnStep = 0;
      } else {
        state.agentIdlePlayerSince = 0;
      }
    }

    const hasEligibleIncorrectCircle = Boolean(eligibleCircle);

    if (
      !hasActiveTask &&
      prog.notStartedCircles.length === 0 &&
      !hasEligibleIncorrectCircle &&
      prog.finalCircle &&
      curStep !== null &&
      curStep !== prog.finalCircle.step
    ) {
      const canJumpFinalNow =
        isCurGreenOrSkipped || Boolean(state.agentKnownCorrectSteps[curStep]);
      if (!canJumpFinalNow) {
        if (!state.agentIdlePlayerSince) state.agentIdlePlayerSince = now;
        if (now - state.agentIdlePlayerSince <= 1800) {
          return false;
        }
      }
      state.agentLastCircleClickAt = now;
      state.agentNeedsForwardResume = false;
      state.agentReturnStep = 0;
      state.agentIdlePlayerSince = 0;
      state.agentSkippedGreenStep = curStep;
      state.statusText =
        'Agent: Jumping to final circle #' + prog.finalCircle.step + ' to finish...';
      updateHud();
      clickChoiceElement(prog.finalCircle.el, 'circle');
      setTimeout(scanAndRun, 450);
      return true;
    } else if (hasActiveTask || !state.agentNeedsForwardResume) {
      state.agentIdlePlayerSince = 0;
    }

    return false;
  }

  function loadHudPosition() {
    try {
      const raw = localStorage.getItem(HUD_POS_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        typeof parsed.left === 'number' &&
        Number.isFinite(parsed.left)
      ) {
        if (typeof parsed.bottom === 'number' && Number.isFinite(parsed.bottom)) {
          return { left: parsed.left, bottom: parsed.bottom };
        }
        if (typeof parsed.top === 'number' && Number.isFinite(parsed.top)) {
          const rect = hudEl ? hudEl.getBoundingClientRect() : null;
          const h = (rect && rect.height) || 180;
          return {
            left: parsed.left,
            bottom: Math.max(8, Math.round(window.innerHeight - parsed.top - h)),
          };
        }
      }
    } catch {}
    return null;
  }

  function saveHudPosition(pos) {
    try {
      if (pos && Number.isFinite(pos.left) && Number.isFinite(pos.bottom)) {
        localStorage.setItem(
          HUD_POS_STORAGE_KEY,
          JSON.stringify({ left: pos.left, bottom: pos.bottom })
        );
      } else {
        localStorage.removeItem(HUD_POS_STORAGE_KEY);
      }
    } catch {}
  }

  function clampHudPosition(left, top) {
    if (!hudEl) return { left, top };
    const rect = hudEl.getBoundingClientRect();
    const w = rect.width || 318;
    const h = rect.height || 180;
    const maxL = Math.max(8, window.innerWidth - w - 8);
    const maxT = Math.max(8, window.innerHeight - h - 8);
    return {
      left: Math.round(Math.max(8, Math.min(maxL, left))),
      top: Math.round(Math.max(8, Math.min(maxT, top))),
    };
  }

  function clampHudBottomPosition(left, bottom) {
    if (!hudEl) return { left, bottom };
    const rect = hudEl.getBoundingClientRect();
    const w = rect.width || 318;
    const h = rect.height || 180;
    const maxL = Math.max(8, window.innerWidth - w - 8);
    const maxB = Math.max(8, window.innerHeight - h - 8);
    return {
      left: Math.round(Math.max(8, Math.min(maxL, left))),
      bottom: Math.round(Math.max(8, Math.min(maxB, bottom))),
    };
  }

  function applyHudPosition() {
    if (!hudEl) return;
    const saved = loadHudPosition();
    if (saved) {
      const clamped = clampHudBottomPosition(saved.left, saved.bottom);
      hudEl.style.right = 'auto';
      hudEl.style.top = 'auto';
      hudEl.style.left = clamped.left + 'px';
      hudEl.style.bottom = clamped.bottom + 'px';
    } else {
      const rect = hudEl.getBoundingClientRect();
      const h = rect.height || 180;
      const maxB = Math.max(8, window.innerHeight - h - 8);
      const defaultBottom = Math.round(Math.max(8, Math.min(maxB, 76)));
      hudEl.style.left = 'auto';
      hudEl.style.top = 'auto';
      hudEl.style.right = '16px';
      hudEl.style.bottom = defaultBottom + 'px';
    }
    const resetPosBtn = hudEl.querySelector('[data-rs-hud-reset-pos]');
    if (resetPosBtn) {
      resetPosBtn.style.display = saved ? 'inline-flex' : 'none';
    }
  }

  function setExtensionPowerOff(nextPowerOff) {
    state.powerOff = Boolean(nextPowerOff);
    try {
      localStorage.setItem('rs_automator_power_off', String(state.powerOff));
    } catch {}
    if (state.powerOff) {
      clearTimeout(scanTimer);
      scanTimer = null;
      clearTimeout(state.rosettaAudioPostTimer);
      state.rosettaAudioPostTimer = null;
      clearTimeout(state.titleFlashTimer);
      state.titleFlashTimer = null;
      if (state.origDocTitle) {
        try {
          document.title = state.origDocTitle;
        } catch {}
        state.origDocTitle = '';
      }
      stopActiveSpeech();
      state.enabled = false;
      state.rosettaAudioSpeaking = false;
      state.selecting = false;
      state.typing = false;
      state.agentPickMode = 'idle';
      if (state.agent && state.agent.enabled) {
        state.agent.enabled = false;
        state.agent.cursor = null;
        state.agent.currentSection = null;
        saveAgentState();
      }
      if (state.idleFloorGain) {
        try {
          state.idleFloorGain.gain.value = 0;
        } catch {}
      }
      detachRealMicStream();
      state.realMicStatus = 'idle';
      state.realMicError = '';
      state.statusText = 'Extension Shut Down — Rosetta Stone unaffected';
      refreshCourseMenuAgentOverlay();
      updateHud();
    } else {
      state.statusText = 'Extension Active — click Start Auto when ready';
      refreshCourseMenuAgentOverlay();
      updateHud();
      scanAndRun();
    }
  }

  function setHudCollapsed(nextCollapsed) {
    state.hudCollapsed = Boolean(nextCollapsed);
    try {
      localStorage.setItem('rs_automator_hud_collapsed', String(state.hudCollapsed));
    } catch {}
    updateHud();
  }

  function updateHud() {
    if (!hudEl) return;
    const expandedView = hudEl.querySelector('[data-rs-hud-expanded-view]');
    const collapsedView = hudEl.querySelector('[data-rs-hud-collapsed-view]');
    const collapsedImg = hudEl.querySelector('[data-rs-hud-collapsed-img]');
    const mainControls = hudEl.querySelector('[data-rs-hud-main-controls]');
    const powerBtn = hudEl.querySelector('[data-rs-power-toggle]');
    const toggleBtn = hudEl.querySelector('[data-rs-auto-toggle]');
    const selectBtn = hudEl.querySelector('[data-rs-auto-select]');
    const typeBtn = hudEl.querySelector('[data-rs-auto-type]');
    const pausesBtn = hudEl.querySelector('[data-rs-rosetta-pauses]');
    const alertsBtn = hudEl.querySelector('[data-rs-section-alerts]');
    const statusEl = hudEl.querySelector('[data-rs-auto-status]');
    const micEl = hudEl.querySelector('[data-rs-auto-mic]');

    const agentToggleBtn = hudEl.querySelector('[data-rs-agent-toggle]');
    const agentExpandBtn = hudEl.querySelector('[data-rs-agent-expand]');
    const agentDrawer = hudEl.querySelector('[data-rs-agent-drawer]');
    const markStartBtn = hudEl.querySelector('[data-rs-agent-mark-start]');
    const markEndBtn = hudEl.querySelector('[data-rs-agent-mark-end]');
    const markNoNoBtn = hudEl.querySelector('[data-rs-agent-mark-nono]');
    const clearMarksBtn = hudEl.querySelector('[data-rs-agent-clear]');
    const try100Btn = hudEl.querySelector('[data-rs-agent-try100]');
    const onlyFailedBtn = hudEl.querySelector('[data-rs-agent-only-failed]');
    const startValEl = hudEl.querySelector('[data-rs-agent-start-val]');
    const currentWrapEl = hudEl.querySelector('[data-rs-agent-current-wrap]');
    const currentValEl = hudEl.querySelector('[data-rs-agent-current-val]');
    const endValEl = hudEl.querySelector('[data-rs-agent-end-val]');
    const noNoValEl = hudEl.querySelector('[data-rs-agent-nono-val]');

    const wantCollapsed = Boolean(state.hudCollapsed);
    const prevCollapsed = hudEl.getAttribute('data-rs-collapsed') === '1';
    hudEl.setAttribute('data-rs-collapsed', wantCollapsed ? '1' : '0');

    if (expandedView && collapsedView) {
      if (wantCollapsed) {
        expandedView.style.display = 'none';
        collapsedView.style.display = 'flex';
        hudEl.style.width = '46px';
        hudEl.style.height = '46px';
        hudEl.style.padding = '0';
        hudEl.style.borderRadius = '12px';
        hudEl.style.overflow = 'hidden';
        hudEl.style.boxShadow = '0 8px 20px rgba(15,23,42,0.18)';
        collapsedView.title = state.powerOff
          ? 'Fair Rosetta v${FAIR_ROSETTA_VERSION} (Shut Down) — Click to expand, drag to move'
          : 'Fair Rosetta v${FAIR_ROSETTA_VERSION} — Click to expand, drag to move';
      } else {
        expandedView.style.display = 'block';
        collapsedView.style.display = 'none';
        hudEl.style.width = '318px';
        hudEl.style.height = 'auto';
        hudEl.style.padding = '12px';
        hudEl.style.borderRadius = '10px';
        hudEl.style.overflow = 'visible';
        hudEl.style.boxShadow = '0 10px 25px rgba(15,23,42,0.12)';
      }
    }
    if (collapsedImg) {
      collapsedImg.style.filter = state.powerOff ? 'grayscale(0.75)' : 'none';
      collapsedImg.style.opacity = state.powerOff ? '0.65' : '1';
    }

    if (mainControls) {
      mainControls.style.opacity = state.powerOff ? '0.42' : '1';
      mainControls.style.pointerEvents = state.powerOff ? 'none' : 'auto';
      mainControls.querySelectorAll('button').forEach((btn) => {
        btn.disabled = Boolean(state.powerOff);
      });
    }

    if (powerBtn) {
      powerBtn.innerHTML = state.powerOff
        ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;pointer-events:none;"><path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.77.04"/></svg><span>Extension Shut Down — Turn Back On</span>'
        : '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;pointer-events:none;"><path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.77.04"/></svg><span>Shut Down Extension</span>';
      powerBtn.style.background = state.powerOff ? '#fef2f2' : '#f8fafc';
      powerBtn.style.borderColor = state.powerOff ? '#fca5a5' : '#cbd5e1';
      powerBtn.style.color = state.powerOff ? '#b91c1c' : '#475569';
    }

    if (toggleBtn) {
      toggleBtn.textContent = state.enabled ? 'Pause Auto' : 'Start Auto';
      toggleBtn.style.background = state.enabled ? '#0f172a' : '#2563eb';
    }
    if (selectBtn) {
      selectBtn.textContent = state.autoSelect ? 'Auto Select: On' : 'Auto Select: Off';
      selectBtn.style.background = state.autoSelect ? '#eff6ff' : '#f8fafc';
      selectBtn.style.borderColor = state.autoSelect ? '#93c5fd' : '#cbd5e1';
      selectBtn.style.color = state.autoSelect ? '#1d4ed8' : '#475569';
    }
    if (typeBtn) {
      typeBtn.textContent = state.autoType ? 'Auto Type: On' : 'Auto Type: Off';
      typeBtn.style.background = state.autoType ? '#eff6ff' : '#f8fafc';
      typeBtn.style.borderColor = state.autoType ? '#93c5fd' : '#cbd5e1';
      typeBtn.style.color = state.autoType ? '#1d4ed8' : '#475569';
    }
    if (pausesBtn) {
      pausesBtn.textContent = state.rosettaPauses
        ? 'Rosetta Pauses: On'
        : 'Rosetta Pauses: Off';
      pausesBtn.style.background = state.rosettaPauses ? '#f8fafc' : '#ecfdf5';
      pausesBtn.style.borderColor = state.rosettaPauses ? '#cbd5e1' : '#a7f3d0';
      pausesBtn.style.color = state.rosettaPauses ? '#475569' : '#065f46';
    }
    if (alertsBtn) {
      alertsBtn.textContent = state.soundAndNotify ? 'Alerts: On' : 'Alerts: Off';
      alertsBtn.style.background = state.soundAndNotify ? '#ecfdf5' : '#f8fafc';
      alertsBtn.style.borderColor = state.soundAndNotify ? '#a7f3d0' : '#cbd5e1';
      alertsBtn.style.color = state.soundAndNotify ? '#065f46' : '#475569';
    }
    if (statusEl) {
      const displayStatus = state.powerOff
        ? 'Extension Shut Down — Rosetta Stone unaffected'
        : state.statusText;
      statusEl.textContent = displayStatus;
      statusEl.title = displayStatus;
    }
    if (micEl) {
      if (state.powerOff) {
        micEl.textContent = 'Shut Down';
        micEl.style.color = '#b91c1c';
      } else {
        micEl.style.color = '#475569';
        if (!state.enabled) {
          micEl.textContent =
            state.realMicStatus === 'live'
              ? 'Real Mic: Active'
              : state.realMicStatus === 'requesting'
                ? 'Real Mic: Connecting...'
                : state.realMicStatus === 'denied'
                  ? 'Real Mic: Blocked'
                  : 'Real Mic: Standby';
        } else {
          micEl.textContent =
            state.liveMicCount > 0
              ? 'Virtual Mic: Live'
              : state.micRequested
                ? 'Virtual Mic: Connected'
                : state.streamHooked
                  ? 'Virtual Mic: Hooked'
                  : 'Virtual Mic: Standby';
        }
      }
    }

    if (agentToggleBtn) {
      agentToggleBtn.textContent = state.agent.enabled ? 'Agent Mode: Running' : 'Agent Mode: Off';
      agentToggleBtn.style.background = state.agent.enabled ? '#059669' : '#f8fafc';
      agentToggleBtn.style.borderColor = state.agent.enabled ? '#047857' : '#cbd5e1';
      agentToggleBtn.style.color = state.agent.enabled ? '#ffffff' : '#334155';
    }
    if (agentExpandBtn) {
      const isOpen = !state.powerOff && (state.agent.expanded || state.agentPickMode !== 'idle');
      agentExpandBtn.textContent = isOpen ? 'Setup ▴' : 'Setup ▾';
      agentExpandBtn.style.background = isOpen ? '#eef2ff' : '#f8fafc';
      agentExpandBtn.style.borderColor = isOpen ? '#a5b4fc' : '#cbd5e1';
      agentExpandBtn.style.color = isOpen ? '#3730a3' : '#475569';
    }
    if (agentDrawer) {
      const wantDisplay =
        !state.powerOff && (state.agent.expanded || state.agentPickMode !== 'idle')
          ? 'block'
          : 'none';
      if (agentDrawer.style.display !== wantDisplay) {
        agentDrawer.style.display = wantDisplay;
      }
      if (!state.hudDragging && (prevCollapsed !== wantCollapsed || agentDrawer.style.display === wantDisplay)) {
        applyHudPosition();
      }
    } else if (!state.hudDragging && prevCollapsed !== wantCollapsed) {
      applyHudPosition();
    }
    if (startValEl) {
      startValEl.textContent = formatMarkLabel(state.agent.startMark);
    }
    if (currentValEl) {
      const doing = getAgentDoingInfo();
      state.lastDoingKey =
        (doing.shortCode || '') + '|' + (doing.suffix || '') + '|' + (doing.active ? '1' : '0');
      currentValEl.textContent = '';
      const codeSpan = document.createElement('span');
      codeSpan.textContent = doing.shortCode;
      codeSpan.style.fontWeight = doing.active ? '700' : '500';
      codeSpan.style.color = doing.active ? '#047857' : '#64748b';
      currentValEl.appendChild(codeSpan);
      if (doing.suffix) {
        const sufSpan = document.createElement('span');
        sufSpan.textContent = ' ' + doing.suffix;
        sufSpan.style.color = '#475569';
        currentValEl.appendChild(sufSpan);
      }
      if (currentWrapEl) {
        currentWrapEl.title = doing.title || doing.shortCode;
      }
    }
    if (endValEl) {
      endValEl.textContent = formatMarkLabel(state.agent.endMark);
    }
    if (noNoValEl) {
      const noCount = Object.keys(state.agent.noNoMarks || {}).length;
      noNoValEl.textContent = noCount + ' marked';
    }
    if (markStartBtn) {
      const active = state.agentPickMode === 'start';
      markStartBtn.textContent = active ? 'Click Card...' : 'Mark Start';
      markStartBtn.style.background = active ? '#10b981' : '#ffffff';
      markStartBtn.style.borderColor = active ? '#059669' : '#cbd5e1';
      markStartBtn.style.color = active ? '#ffffff' : '#0f172a';
    }
    if (markEndBtn) {
      const active = state.agentPickMode === 'end';
      markEndBtn.textContent = active ? 'Click Card...' : 'Mark End';
      markEndBtn.style.background = active ? '#2563eb' : '#ffffff';
      markEndBtn.style.borderColor = active ? '#1d4ed8' : '#cbd5e1';
      markEndBtn.style.color = active ? '#ffffff' : '#0f172a';
    }
    if (markNoNoBtn) {
      const active = state.agentPickMode === 'nono';
      markNoNoBtn.textContent = active ? 'Done No-No' : '+ No-No';
      markNoNoBtn.style.background = active ? '#ef4444' : '#ffffff';
      markNoNoBtn.style.borderColor = active ? '#dc2626' : '#b91c1c';
      markNoNoBtn.style.color = active ? '#ffffff' : '#b91c1c';
    }
    if (clearMarksBtn) {
      const hasAny =
        Boolean(state.agent.startMark || state.agent.endMark) ||
        Object.keys(state.agent.noNoMarks || {}).length > 0;
      clearMarksBtn.style.opacity = hasAny ? '1' : '0.5';
    }
    if (try100Btn) {
      try100Btn.textContent = state.agent.redoTryFor100 ? 'Try 100%: Redo' : 'Try 100%: Ignore';
      try100Btn.style.background = state.agent.redoTryFor100 ? '#eff6ff' : '#f8fafc';
      try100Btn.style.borderColor = state.agent.redoTryFor100 ? '#93c5fd' : '#cbd5e1';
      try100Btn.style.color = state.agent.redoTryFor100 ? '#1d4ed8' : '#475569';
    }
    if (onlyFailedBtn) {
      onlyFailedBtn.textContent = state.agent.onlyFailed ? 'Only Failed: On' : 'Only Failed: Off';
      onlyFailedBtn.style.background = state.agent.onlyFailed ? '#fff7ed' : '#f8fafc';
      onlyFailedBtn.style.borderColor = state.agent.onlyFailed ? '#fdba74' : '#cbd5e1';
      onlyFailedBtn.style.color = state.agent.onlyFailed ? '#c2410c' : '#475569';
    }
  }

  function mountHud() {
    if (hudEl || !document.body) return;
    hudEl = document.createElement('div');
    hudEl.id = 'rs-voice-automator-hud';
    hudEl.style.cssText =
      'position:fixed;right:16px;bottom:76px;z-index:2147483640;width:318px;' +
      'background:#ffffff;border:1px solid #cbd5e1;border-radius:10px;' +
      'box-shadow:0 10px 25px rgba(15,23,42,0.12);padding:12px;font-family:system-ui,sans-serif;font-size:12px;color:#0f172a;' +
      'user-select:none;-webkit-user-select:none;-webkit-user-drag:none;';
    hudEl.innerHTML =
      '<div data-rs-hud-collapsed-view title="Fair Rosetta v${FAIR_ROSETTA_VERSION} — Click to expand, drag to move" style="display:none;width:46px;height:46px;align-items:center;justify-content:center;cursor:grab;user-select:none;-webkit-user-select:none;-webkit-user-drag:none;">' +
      '<img data-rs-hud-collapsed-img src="data:image/png;base64,${FAIR_ROSETTA_ICON_48_BASE64}" width="38" height="38" alt="Fair Rosetta" draggable="false" style="width:38px;height:38px;border-radius:10px;display:block;pointer-events:none;user-select:none;-webkit-user-select:none;-webkit-user-drag:none;" />' +
      '</div>' +
      '<div data-rs-hud-expanded-view>' +
      '<div data-rs-hud-drag-handle title="Drag to move (double-click to reset)" style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;cursor:grab;user-select:none;-webkit-user-select:none;-webkit-user-drag:none;">' +
      '<div style="display:flex;align-items:center;gap:5px;min-width:0;">' +
      '<span style="color:#94a3b8;font-size:12px;letter-spacing:-1px;pointer-events:none;user-select:none;">⋮⋮</span>' +
      '<img src="data:image/png;base64,${FAIR_ROSETTA_ICON_16_BASE64}" width="16" height="16" alt="" draggable="false" style="width:16px;height:16px;border-radius:50%;display:block;flex-shrink:0;pointer-events:none;user-select:none;-webkit-user-select:none;-webkit-user-drag:none;" />' +
      '<strong style="font-size:13px;white-space:nowrap;pointer-events:none;user-select:none;">Fair Rosetta</strong>' +
      '<span style="font-size:10px;font-weight:600;color:#64748b;white-space:nowrap;pointer-events:none;user-select:none;">v${FAIR_ROSETTA_VERSION}</span>' +
      '<button data-rs-hud-reset-pos type="button" title="Reset HUD to default corner" style="display:none;align-items:center;justify-content:center;width:18px;height:18px;padding:0;border:1px solid #cbd5e1;border-radius:4px;background:#f8fafc;color:#475569;cursor:pointer;font-size:11px;line-height:1;flex-shrink:0;">↺</button>' +
      '</div>' +
      '<div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">' +
      '<span data-rs-auto-mic style="font-size:10.5px;color:#475569;white-space:nowrap;pointer-events:none;user-select:none;">Standby</span>' +
      '<button data-rs-hud-collapse type="button" title="Collapse Fair Rosetta to logo icon" style="display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;padding:0;border:1px solid #cbd5e1;border-radius:5px;background:#f8fafc;color:#334155;cursor:pointer;font-size:13px;font-weight:700;line-height:1;flex-shrink:0;">−</button>' +
      '</div>' +
      '</div>' +
      '<div data-rs-auto-status style="margin-bottom:8px;color:#334155;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Waiting for voice prompt</div>' +
      '<div data-rs-hud-main-controls>' +
      '<div style="display:flex;gap:6px;margin-bottom:6px;">' +
      '<button data-rs-auto-toggle style="flex:1;padding:6px 10px;border:none;border-radius:6px;color:#fff;cursor:pointer;font-weight:600;font-size:12px;">Start Auto</button>' +
      '<button data-rs-auto-speak style="padding:6px 10px;border:1px solid #cbd5e1;border-radius:6px;background:#f8fafc;color:#0f172a;cursor:pointer;font-weight:600;font-size:12px;">Speak Now</button>' +
      '</div>' +
      '<div style="display:flex;gap:6px;margin-bottom:6px;">' +
      '<button data-rs-auto-select title="When On, automatically selects the right answer on choice, matching, and tile exercises." style="flex:1;padding:5px 6px;border:1px solid #cbd5e1;border-radius:6px;cursor:pointer;font-weight:600;font-size:11px;white-space:nowrap;">Auto Select: Off</button>' +
      '<button data-rs-auto-type title="When On, automatically types and submits the answer on typing exercises at high speed." style="flex:1;padding:5px 6px;border:1px solid #cbd5e1;border-radius:6px;cursor:pointer;font-weight:600;font-size:11px;white-space:nowrap;">Auto Type: On</button>' +
      '</div>' +
      '<div style="display:flex;gap:6px;margin-bottom:6px;">' +
      '<button data-rs-rosetta-pauses title="When Off, Rosetta Stone stays active even when you click another window or tab." style="flex:1;padding:5px 6px;border:1px solid #cbd5e1;border-radius:6px;cursor:pointer;font-weight:600;font-size:11px;white-space:nowrap;">Rosetta Pauses: Off</button>' +
      '<button data-rs-section-alerts title="When On, plays a chime and sends a desktop notification whenever a section finishes." style="flex:1;padding:5px 6px;border:1px solid #cbd5e1;border-radius:6px;cursor:pointer;font-weight:600;font-size:11px;white-space:nowrap;">Alerts: On</button>' +
      '</div>' +
      '<div style="display:flex;gap:6px;">' +
      '<button data-rs-agent-toggle title="Automatically runs marked Start to End sections across lessons and units, redoing failed circles and avoiding 100% and No-No marks." style="flex:1;padding:5px 8px;border:1px solid #cbd5e1;border-radius:6px;cursor:pointer;font-weight:700;font-size:11px;white-space:nowrap;">Agent Mode: Off</button>' +
      '<button data-rs-agent-expand title="Configure Start, End, No-No marks, and Agent Mode filters." style="padding:5px 8px;border:1px solid #cbd5e1;border-radius:6px;cursor:pointer;font-weight:600;font-size:11px;white-space:nowrap;">Setup ▾</button>' +
      '</div>' +
      '<div data-rs-agent-drawer style="display:none;margin-top:8px;padding-top:8px;border-top:1px solid #e2e8f0;font-size:11px;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">' +
      '<span style="color:#475569;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"><strong>Start:</strong> <span data-rs-agent-start-val>Not set</span></span>' +
      '<button data-rs-agent-mark-start style="padding:2px 7px;border:1px solid #cbd5e1;border-radius:4px;cursor:pointer;font-weight:600;font-size:10px;white-space:nowrap;">Mark Start</button>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">' +
      '<span data-rs-agent-current-wrap style="color:#475569;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"><strong>Doing:</strong> <span data-rs-agent-current-val>Idle</span></span>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">' +
      '<span style="color:#475569;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"><strong>End:</strong> <span data-rs-agent-end-val>Not set</span></span>' +
      '<button data-rs-agent-mark-end style="padding:2px 7px;border:1px solid #cbd5e1;border-radius:4px;cursor:pointer;font-weight:600;font-size:10px;white-space:nowrap;">Mark End</button>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;">' +
      '<span style="color:#475569;"><strong>No-No:</strong> <span data-rs-agent-nono-val>0 marked</span></span>' +
      '<div style="display:flex;gap:4px;">' +
      '<button data-rs-agent-mark-nono style="padding:2px 7px;border:1px solid #b91c1c;border-radius:4px;cursor:pointer;font-weight:600;font-size:10px;white-space:nowrap;">+ No-No</button>' +
      '<button data-rs-agent-clear style="padding:2px 6px;border:1px solid #cbd5e1;border-radius:4px;background:#f8fafc;color:#475569;cursor:pointer;font-weight:600;font-size:10px;">Clear</button>' +
      '</div>' +
      '</div>' +
      '<div style="display:flex;gap:6px;margin-bottom:4px;">' +
      '<button data-rs-agent-try100 title="Ignore Try for 100% sections by default, or switch to Redo to reach 100%." style="flex:1;padding:4px 5px;border:1px solid #cbd5e1;border-radius:5px;cursor:pointer;font-weight:600;font-size:10px;white-space:nowrap;">Try 100%: Ignore</button>' +
      '<button data-rs-agent-only-failed title="When On, skips unfinished/passed sections and only redoes Failed sections in range." style="flex:1;padding:4px 5px;border:1px solid #cbd5e1;border-radius:5px;cursor:pointer;font-weight:600;font-size:10px;white-space:nowrap;">Only Failed: Off</button>' +
      '</div>' +
      '<div style="font-size:10px;color:#64748b;line-height:1.3;">100% &amp; completed Review sections are skipped. Use S / E / ✕ badges directly on cards.</div>' +
      '</div>' +
      '</div>' +
      '<div style="margin-top:6px;">' +
      '<button data-rs-power-toggle type="button" title="Completely shut down all extension code on Rosetta Stone while keeping this panel visible, or click again to turn it back on." style="width:100%;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:5px 8px;border:1px solid #cbd5e1;border-radius:6px;background:#f8fafc;color:#475569;cursor:pointer;font-weight:600;font-size:11px;white-space:nowrap;">Shut Down Extension</button>' +
      '</div>' +
      '</div>';

    hudEl.addEventListener('dragstart', (ev) => {
      ev.preventDefault();
    });

    const dragHandle = hudEl.querySelector('[data-rs-hud-drag-handle]');
    const resetPosBtn = hudEl.querySelector('[data-rs-hud-reset-pos]');
    const collapseBtn = hudEl.querySelector('[data-rs-hud-collapse]');
    const collapsedView = hudEl.querySelector('[data-rs-hud-collapsed-view]');
    const powerBtn = hudEl.querySelector('[data-rs-power-toggle]');

    if (dragHandle) {
      let dragging = false;
      let moved = false;
      let startX = 0;
      let startY = 0;
      let baseLeft = 0;
      let baseTop = 0;

      const onMove = (clientX, clientY) => {
        if (!dragging) return;
        const dx = clientX - startX;
        const dy = clientY - startY;
        if (!moved && Math.abs(dx) + Math.abs(dy) < 3) return;
        moved = true;
        const clamped = clampHudPosition(baseLeft + dx, baseTop + dy);
        hudEl.style.right = 'auto';
        hudEl.style.bottom = 'auto';
        hudEl.style.left = clamped.left + 'px';
        hudEl.style.top = clamped.top + 'px';
      };

      const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        state.hudDragging = false;
        dragHandle.style.cursor = 'grab';
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', endDrag);
        window.removeEventListener('touchmove', onTouchMove);
        window.removeEventListener('touchend', endDrag);
        if (moved) {
          const r = hudEl.getBoundingClientRect();
          saveHudPosition({
            left: Math.round(r.left),
            bottom: Math.round(Math.max(8, window.innerHeight - r.bottom)),
          });
          applyHudPosition();
        }
      };

      const onMouseMove = (ev) => onMove(ev.clientX, ev.clientY);
      const onTouchMove = (ev) => {
        if (ev.touches && ev.touches[0]) {
          onMove(ev.touches[0].clientX, ev.touches[0].clientY);
        }
      };

      dragHandle.addEventListener('mousedown', (ev) => {
        if (ev.button !== 0) return;
        if (ev.target && ev.target.closest && ev.target.closest('button')) return;
        ev.preventDefault();
        const r = hudEl.getBoundingClientRect();
        dragging = true;
        state.hudDragging = true;
        moved = false;
        startX = ev.clientX;
        startY = ev.clientY;
        baseLeft = r.left;
        baseTop = r.top;
        dragHandle.style.cursor = 'grabbing';
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', endDrag);
      });

      dragHandle.addEventListener(
        'touchstart',
        (ev) => {
          if (ev.target && ev.target.closest && ev.target.closest('button')) return;
          if (!ev.touches || !ev.touches[0]) return;
          const r = hudEl.getBoundingClientRect();
          dragging = true;
          state.hudDragging = true;
          moved = false;
          startX = ev.touches[0].clientX;
          startY = ev.touches[0].clientY;
          baseLeft = r.left;
          baseTop = r.top;
          window.addEventListener('touchmove', onTouchMove, { passive: true });
          window.addEventListener('touchend', endDrag);
        },
        { passive: true }
      );

      dragHandle.addEventListener('dblclick', (ev) => {
        if (ev.target && ev.target.closest && ev.target.closest('button')) return;
        saveHudPosition(null);
        applyHudPosition();
        if (!state.powerOff) {
          state.statusText = 'HUD position reset to default';
        }
        updateHud();
      });
    }

    if (collapsedView) {
      let dragging = false;
      let moved = false;
      let startX = 0;
      let startY = 0;
      let baseLeft = 0;
      let baseTop = 0;

      const onMove = (clientX, clientY) => {
        if (!dragging) return;
        const dx = clientX - startX;
        const dy = clientY - startY;
        if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return;
        moved = true;
        const clamped = clampHudPosition(baseLeft + dx, baseTop + dy);
        hudEl.style.right = 'auto';
        hudEl.style.bottom = 'auto';
        hudEl.style.left = clamped.left + 'px';
        hudEl.style.top = clamped.top + 'px';
      };

      const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        state.hudDragging = false;
        collapsedView.style.cursor = 'grab';
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', endDrag);
        window.removeEventListener('touchmove', onTouchMove);
        window.removeEventListener('touchend', endDrag);
        if (moved) {
          const r = hudEl.getBoundingClientRect();
          saveHudPosition({
            left: Math.round(r.left),
            bottom: Math.round(Math.max(8, window.innerHeight - r.bottom)),
          });
          applyHudPosition();
        } else {
          setHudCollapsed(false);
        }
      };

      const onMouseMove = (ev) => onMove(ev.clientX, ev.clientY);
      const onTouchMove = (ev) => {
        if (ev.touches && ev.touches[0]) {
          onMove(ev.touches[0].clientX, ev.touches[0].clientY);
        }
      };

      collapsedView.addEventListener('mousedown', (ev) => {
        if (ev.button !== 0) return;
        ev.preventDefault();
        const r = hudEl.getBoundingClientRect();
        dragging = true;
        state.hudDragging = true;
        moved = false;
        startX = ev.clientX;
        startY = ev.clientY;
        baseLeft = r.left;
        baseTop = r.top;
        collapsedView.style.cursor = 'grabbing';
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', endDrag);
      });

      collapsedView.addEventListener(
        'touchstart',
        (ev) => {
          if (!ev.touches || !ev.touches[0]) return;
          const r = hudEl.getBoundingClientRect();
          dragging = true;
          state.hudDragging = true;
          moved = false;
          startX = ev.touches[0].clientX;
          startY = ev.touches[0].clientY;
          baseLeft = r.left;
          baseTop = r.top;
          window.addEventListener('touchmove', onTouchMove, { passive: true });
          window.addEventListener('touchend', endDrag);
        },
        { passive: true }
      );
    }

    if (collapseBtn) {
      collapseBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        setHudCollapsed(true);
      });
    }

    if (powerBtn) {
      powerBtn.addEventListener('click', () => {
        setExtensionPowerOff(!state.powerOff);
      });
    }

    if (resetPosBtn) {
      resetPosBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        saveHudPosition(null);
        applyHudPosition();
        if (!state.powerOff) {
          state.statusText = 'HUD position reset to default';
        }
        updateHud();
      });
    }

    hudEl.querySelector('[data-rs-auto-toggle]').addEventListener('click', () => {
      if (state.powerOff) return;
      state.enabled = !state.enabled;
      state.lastErrorKey = '';
      state.lastErrorAt = 0;
      state.retryCountForKey = 0;
      ensureAudioPipeline();
      ensureSpeakerAudioCtx();
      requestWebNotificationPermission();
      syncMicRouting();
      if (state.enabled) {
        state.statusText = 'Waiting for voice prompt';
        updateHud();
        scanAndRun();
      } else {
        stopActiveSpeech();
        if (state.agent.enabled) {
          state.agent.enabled = false;
          saveAgentState();
        }
        state.statusText = 'Paused — real mic passing through';
        updateHud();
        ensureRealMicConnected().catch(() => {});
      }
    });

    hudEl.querySelector('[data-rs-auto-select]').addEventListener('click', () => {
      if (state.powerOff) return;
      state.autoSelect = !state.autoSelect;
      state.lastSelectedKey = '';
      state.lastSelectedAt = 0;
      ensureSpeakerAudioCtx();
      requestWebNotificationPermission();
      try {
        localStorage.setItem('rs_automator_auto_select', String(state.autoSelect));
      } catch {}
      state.statusText = state.autoSelect ? 'Auto Select: On' : 'Auto Select: Off';
      updateHud();
      if (state.autoSelect) {
        scanAndRun();
      }
    });

    hudEl.querySelector('[data-rs-auto-type]').addEventListener('click', () => {
      if (state.powerOff) return;
      state.autoType = !state.autoType;
      state.lastTypedKey = '';
      state.lastTypedAt = 0;
      ensureSpeakerAudioCtx();
      requestWebNotificationPermission();
      try {
        localStorage.setItem('rs_automator_auto_type', String(state.autoType));
      } catch {}
      state.statusText = state.autoType ? 'Auto Type: On' : 'Auto Type: Off';
      updateHud();
      if (state.autoType) {
        scanAndRun();
      }
    });

    hudEl.querySelector('[data-rs-rosetta-pauses]').addEventListener('click', () => {
      if (state.powerOff) return;
      state.rosettaPauses = !state.rosettaPauses;
      try {
        localStorage.setItem('rs_automator_rosetta_pauses', String(state.rosettaPauses));
      } catch {}
      state.statusText = state.rosettaPauses
        ? 'Rosetta auto-pause: On (normal)'
        : 'Rosetta auto-pause: Off (background active)';
      updateHud();
    });

    hudEl.querySelector('[data-rs-section-alerts]').addEventListener('click', () => {
      if (state.powerOff) return;
      state.soundAndNotify = !state.soundAndNotify;
      try {
        localStorage.setItem('rs_automator_alerts', String(state.soundAndNotify));
      } catch {}
      if (state.soundAndNotify) {
        ensureSpeakerAudioCtx();
        requestWebNotificationPermission();
        playCompletionChime();
      }
      state.statusText = state.soundAndNotify
        ? 'Section completion alerts: On'
        : 'Section completion alerts: Off';
      updateHud();
    });

    hudEl.querySelector('[data-rs-auto-speak]').addEventListener('click', () => {
      if (state.powerOff) return;
      state.lastErrorKey = '';
      state.lastErrorAt = 0;
      state.retryCountForKey = 0;
      ensureAudioPipeline();
      ensureSpeakerAudioCtx();
      const task = findActiveVoiceTask();
      if (task) injectSpeech(task, true);
      else {
        state.statusText = 'No active ActComponent mic found';
        updateHud();
      }
    });

    hudEl.querySelector('[data-rs-agent-toggle]').addEventListener('click', () => {
      if (state.powerOff) return;
      if (!state.agent.enabled) {
        const range = getNormalizedAgentRange();
        if (!range) {
          state.agent.expanded = true;
          state.agentPickMode = 'start';
          saveAgentState();
          state.statusText = 'Click a Start section card in the lesson menu';
          refreshCourseMenuAgentOverlay();
          updateHud();
          return;
        }
        state.agent.enabled = true;
        state.agent.cursor = { unit: range.start.unit, lesson: range.start.lesson };
        state.agent.currentSection = null;
        state.agent.completedPaths = {};
        state.agent.attemptedPaths = {};
        state.agent.failedPathsCount = {};
        state.agent.activePathId = '';
        state.agent.activePathKind = '';
        state.agentPickMode = 'idle';
        state.agentRetryingStep = null;
        state.agentActiveWorkStep = null;
        state.agentRetryEntered = false;
        state.agentRetryIdleSince = 0;
        state.agentLastCurStep = null;
        state.agentNeedsForwardResume = false;
        state.agentReturnStep = 0;
        state.agentCircleRetryCounts = {};
        state.agentRetriedPendingSteps = {};
        state.agentUnfinishedSteps = {};
        state.agentKnownCorrectSteps = {};
        state.agentSkippedGreenStep = null;
        state.agentLastModalDismissAt = 0;
        state.agentModalDismissAttempts = 0;
        state.enabled = true;
        state.autoSelect = true;
        state.autoType = true;
        try {
          localStorage.setItem('rs_automator_auto_select', 'true');
          localStorage.setItem('rs_automator_auto_type', 'true');
        } catch {}
        saveAgentState();
        ensureAudioPipeline();
        ensureSpeakerAudioCtx();
        requestWebNotificationPermission();
        syncMicRouting();
        state.statusText =
          'Agent started: ' +
          formatMarkLabel(range.start) +
          ' -> ' +
          formatMarkLabel(range.end);
        refreshCourseMenuAgentOverlay();
        updateHud();
        scanAndRun();
      } else {
        state.agent.enabled = false;
        state.agent.cursor = null;
        state.agentPickMode = 'idle';
        saveAgentState();
        state.statusText = 'Agent Mode paused';
        refreshCourseMenuAgentOverlay();
        updateHud();
      }
    });

    hudEl.querySelector('[data-rs-agent-expand]').addEventListener('click', () => {
      if (state.powerOff) return;
      state.agent.expanded = !state.agent.expanded;
      if (!state.agent.expanded) {
        state.agentPickMode = 'idle';
      }
      saveAgentState();
      refreshCourseMenuAgentOverlay();
      updateHud();
    });

    hudEl.querySelector('[data-rs-agent-mark-start]').addEventListener('click', () => {
      if (state.powerOff) return;
      state.agentPickMode = state.agentPickMode === 'start' ? 'idle' : 'start';
      state.statusText =
        state.agentPickMode === 'start'
          ? 'Click any section card to mark START'
          : 'Pick mode cancelled';
      refreshCourseMenuAgentOverlay();
      updateHud();
    });

    hudEl.querySelector('[data-rs-agent-mark-end]').addEventListener('click', () => {
      if (state.powerOff) return;
      state.agentPickMode = state.agentPickMode === 'end' ? 'idle' : 'end';
      state.statusText =
        state.agentPickMode === 'end'
          ? 'Click any section card to mark END'
          : 'Pick mode cancelled';
      refreshCourseMenuAgentOverlay();
      updateHud();
    });

    hudEl.querySelector('[data-rs-agent-mark-nono]').addEventListener('click', () => {
      if (state.powerOff) return;
      state.agentPickMode = state.agentPickMode === 'nono' ? 'idle' : 'nono';
      state.statusText =
        state.agentPickMode === 'nono'
          ? 'Click sections to toggle NO-NO marks (Esc when done)'
          : 'Finished marking No-No sections';
      refreshCourseMenuAgentOverlay();
      updateHud();
    });

    hudEl.querySelector('[data-rs-agent-clear]').addEventListener('click', () => {
      if (state.powerOff) return;
      state.agent.startMark = null;
      state.agent.endMark = null;
      state.agent.noNoMarks = {};
      state.agent.cursor = null;
      state.agent.currentSection = null;
      state.agent.enabled = false;
      state.agentPickMode = 'idle';
      saveAgentState();
      state.statusText = 'Cleared all Agent marks';
      refreshCourseMenuAgentOverlay();
      updateHud();
    });

    hudEl.querySelector('[data-rs-agent-try100]').addEventListener('click', () => {
      if (state.powerOff) return;
      state.agent.redoTryFor100 = !state.agent.redoTryFor100;
      saveAgentState();
      state.statusText = state.agent.redoTryFor100
        ? 'Try for 100%: Will redo'
        : 'Try for 100%: Ignored (default)';
      updateHud();
    });

    hudEl.querySelector('[data-rs-agent-only-failed]').addEventListener('click', () => {
      if (state.powerOff) return;
      state.agent.onlyFailed = !state.agent.onlyFailed;
      saveAgentState();
      state.statusText = state.agent.onlyFailed
        ? 'Agent Scope: Failed sections only'
        : 'Agent Scope: All eligible sections';
      updateHud();
    });

    document.body.appendChild(hudEl);
    updateHud();
    applyHudPosition();
  }

  window.addEventListener('resize', () => {
    if (hudEl) {
      applyHudPosition();
    }
  });

  let scanTimer = null;
  function scanAndRun() {
    mountHud();
    if (state.powerOff) return;
    const doingNow = getAgentDoingInfo();
    const doingKey =
      (doingNow.shortCode || '') + '|' + (doingNow.suffix || '') + '|' + (doingNow.active ? '1' : '0');
    if (doingKey !== state.lastDoingKey) {
      state.lastDoingKey = doingKey;
      updateHud();
    }
    syncRosettaAudioState();
    refreshCourseMenuAgentOverlay();
    if (checkSectionCompletion()) return;
    prefetchAllVisibleCards();
    if (handleResetPathModal()) return;
    if (handleRedoPromptModal()) return;
    if (handleMicCalibrationUi()) return;

    const view = detectCourseViewContext();
    if (
      state.agent &&
      state.agent.enabled &&
      (view.screen === 'units_grid' || view.screen === 'lesson_menu')
    ) {
      if (runCourseMenuAgentNavigation(view)) return;
    }

    if (state.speaking || state.typing) return;

    const typingTask =
      state.autoType && !state.selecting && !isBlockedOverlayActive()
        ? findActiveTypingTask()
        : null;
    const choiceTask =
      !typingTask && state.autoSelect && !state.selecting && !isBlockedOverlayActive()
        ? findActiveChoiceTask()
        : null;
    const voiceTask = state.enabled ? findActiveVoiceTask() : null;
    const hasActiveTask = Boolean(typingTask || choiceTask || voiceTask);

    if (view.screen === 'player' && handlePlayerAgentRecovery(hasActiveTask)) {
      return;
    }

    const markActiveWorkStep = () => {
      state.agentLastTaskAt = Date.now();
      if (view.screen === 'player') {
        const progNow = inspectPlayerProgress();
        const stepNow = progNow.currentCircles[0] ? progNow.currentCircles[0].step : null;
        if (stepNow !== null) {
          state.agentActiveWorkStep = stepNow;
          state.agentUnfinishedSteps[stepNow] = true;
          delete state.agentKnownCorrectSteps[stepNow];
        }
      }
    };

    if (typingTask) {
      markActiveWorkStep();
      performAutoType(typingTask);
      return;
    }
    if (choiceTask) {
      markActiveWorkStep();
      selectCorrectChoice(choiceTask);
      return;
    }
    if (voiceTask) {
      markActiveWorkStep();
      injectSpeech(voiceTask, false);
    }
  }

  function startObserver() {
    mountHud();
    const root = document.getElementById('zoom-react-root') || document.body;
    if (!root) {
      setTimeout(startObserver, 250);
      return;
    }
    const observer = new MutationObserver(() => {
      if (state.powerOff) return;
      syncRosettaAudioState();
      clearTimeout(scanTimer);
      scanTimer = setTimeout(scanAndRun, 200);
    });
    observer.observe(root, { childList: true, subtree: true, attributes: true });
    setInterval(() => {
      if (!state.powerOff && (state.enabled || state.speaking || state.rosettaAudioSpeaking)) {
        syncRosettaAudioState();
      }
    }, 50);
    setInterval(scanAndRun, 1500);
    scanAndRun();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startObserver);
  } else {
    startObserver();
  }
})();
`;

  const popupHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Fair Rosetta</title>
  <style>
    body { font-family: system-ui, sans-serif; width: 290px; margin: 0; padding: 14px; color: #0f172a; background: #fff; }
    .brand { display: flex; align-items: center; gap: 8px; margin: 0 0 8px; }
    h1 { font-size: 14px; margin: 0; }
    p { font-size: 12px; color: #475569; margin: 0 0 12px; line-height: 1.4; }
    label { display: block; font-size: 11px; font-weight: 600; color: #334155; margin-bottom: 4px; }
    input { width: 100%; box-sizing: border-box; padding: 6px 8px; font-size: 12px; font-family: monospace; border: 1px solid #cbd5e1; border-radius: 6px; margin-bottom: 10px; }
    button { width: 100%; padding: 8px 10px; border: none; border-radius: 6px; background: #2563eb; color: #fff; font-weight: 600; font-size: 12px; cursor: pointer; }
    .saved { font-size: 11px; color: #15803d; margin-top: 8px; display: none; }
  </style>
</head>
<body>
  <div class="brand">
    <img src="icon48.png" width="22" height="22" alt="" />
    <h1>Fair Rosetta <span style="font-size:11px;font-weight:500;color:#64748b;">v${FAIR_ROSETTA_VERSION}</span></h1>
  </div>
  <p>Standalone speech synthesis is built directly into this extension for <strong>totale.rosettastone.com</strong> — no terminal or background server needed.</p>
  <label for="origin">Custom TTS Server Origin (optional override)</label>
  <input id="origin" type="url" placeholder="Leave blank for built-in TTS" />
  <button id="save">Save Origin</button>
  <div id="saved" class="saved">Saved! Reload Rosetta Stone tab if needed.</div>
  <script src="popup.js"></script>
</body>
</html>
`;

  const popupJs = `const input = document.getElementById('origin');
const btn = document.getElementById('save');
const saved = document.getElementById('saved');

chrome.storage.local.get(['ttsOrigin'], (res) => {
  if (res.ttsOrigin) input.value = res.ttsOrigin;
});

btn.addEventListener('click', () => {
  chrome.storage.local.set({ ttsOrigin: input.value.trim() }, () => {
    saved.style.display = 'block';
    setTimeout(() => (saved.style.display = 'none'), 2000);
  });
});
`;

  const readmeTxt = `FAIR ROSETTA v${FAIR_ROSETTA_VERSION} - 1-CLICK BUNDLE
=============================

OPTION A — YOUR DAILY CHROME / EDGE (Fastest, Zero Terminal Needed):
1. Extract (unzip) this entire folder anywhere (e.g. Desktop).
2. Open chrome://extensions in Chrome or Edge.
3. Turn on "Developer mode" (top right).
4. Click "Load unpacked" and select the "extension" folder inside this directory.
5. Open https://totale.rosettastone.com (refresh if already open) and click "Start Auto"!
   -> The extension has built-in standalone speech synthesis. You do NOT need to run any .bat or terminal window!

OPTION B — 1-CLICK LAUNCHER (Separate Browser, No chrome://extensions Setup):
1. Double-click:
   - Windows: Double_Click_Me_Windows.bat
   - macOS:   Double_Click_Me_Mac.command
   - Linux:   Double_Click_Me_Linux.sh
2. Log in to Rosetta Stone in the opened browser window and click "Start Auto" in the bottom-right panel.

Configured Voice Style: ${config.voiceName}
`;

  zip.file('Double_Click_Me_Windows.bat', windowsBat);
  zip.file('Double_Click_Me_Mac.command', macCommand, {
    unixPermissions: '755',
  });
  zip.file('Double_Click_Me_Linux.sh', linuxSh, {
    unixPermissions: '755',
  });
  zip.file('package.json', pkgJson);
  zip.file('runner.mjs', runnerMjs);
  zip.file('README.txt', readmeTxt);

  const ext = zip.folder('extension');
  if (ext) {
    ext.file('manifest.json', manifestJson);
    ext.file('background.js', backgroundJs);
    ext.file('bridge.js', bridgeJs);
    ext.file('inject.js', injectJs);
    ext.file('popup.html', popupHtml);
    ext.file('popup.js', popupJs);
    ext.file('icon16.png', FAIR_ROSETTA_ICON_16_BASE64, { base64: true });
    ext.file('icon48.png', FAIR_ROSETTA_ICON_48_BASE64, { base64: true });
    ext.file('icon128.png', FAIR_ROSETTA_ICON_128_BASE64, { base64: true });
    ext.file('icon.png', FAIR_ROSETTA_ICON_48_BASE64, { base64: true });
  }

  return await zip.generateAsync({
    type: 'uint8array',
    platform: 'UNIX',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}
