export interface TutorialChapter {
  id: string;
  index: number;
  title: string;
  startSec: number;
  endSec: number;
  narration: string;
  caption: string;
}

export const TUTORIAL_DURATION_SEC = 34.0;

export const TUTORIAL_CHAPTERS: TutorialChapter[] = [
  {
    id: 'architecture',
    index: 1,
    title: 'How Virtual-Mic Injection Works',
    startSec: 0,
    endSec: 8.0,
    narration:
      'Rosetta Stone grades speech in your browser using getUserMedia. Our userscript intercepts that microphone request and injects Gemini TTS audio directly into the stream.',
    caption:
      '1. Intercept navigator.mediaDevices.getUserMedia and feed Gemini TTS WAV audio directly into Sonic SRE.',
  },
  {
    id: 'install',
    index: 2,
    title: 'Download & Import Userscript',
    startSec: 8.0,
    endSec: 16.5,
    narration:
      'First, click Download Userscript in Fair Rosetta. Open Tampermonkey in your browser, go to Utilities, and import the dot user dot js file.',
    caption:
      '2. Download fair-rosetta.user.js and import it into Tampermonkey so @run-at document-start activates.',
  },
  {
    id: 'configure',
    index: 3,
    title: 'Configure Origin & Gemini Voice',
    startSec: 16.5,
    endSec: 24.5,
    narration:
      'Next, check that TTS Server Origin matches your studio URL and keep this app running. Pick a Gemini voice like Kore and set your pre-speak delay.',
    caption:
      '3. Verify TTS Server Origin, choose your Gemini voice (Kore), and set Pre-Speak Delay (600ms recommended).',
  },
  {
    id: 'automate',
    index: 4,
    title: 'Run Live on Rosetta Stone',
    startSec: 24.5,
    endSec: 34.0,
    narration:
      'Finally, open your Rosetta Stone lesson and click Start Auto in the floating panel. Each active card is synthesized, spoken into the virtual mic, and passed.',
    caption:
      '4. Open totale.rosettastone.com, click Start Auto in the floating HUD, and let Sonic grade each injected phrase.',
  },
];

export interface VideoRenderContext {
  apiBaseUrl: string;
  voiceName: string;
  preSpeakDelayMs: number;
  showCaptions: boolean;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function fillRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke?: string,
  lineWidth = 1.5
) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawCursor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  clickProgress = 0
) {
  if (clickProgress > 0 && clickProgress < 1) {
    const rippleR = 8 + clickProgress * 24;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, rippleR, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(59, 130, 246, ${(1 - clickProgress) * 0.85})`;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 22);
  ctx.lineTo(6, 17);
  ctx.lineTo(11, 26);
  ctx.lineTo(14.5, 24.5);
  ctx.lineTo(9.5, 15.5);
  ctx.lineTo(17, 15.5);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawGridBackground(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  const step = 48;
  for (let x = step; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = step; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
}

function drawTopSceneHeader(
  ctx: CanvasRenderingContext2D,
  w: number,
  chapter: TutorialChapter,
  timeSec: number
) {
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText(`STEP 0${chapter.index} / 04`, 64, 58);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(chapter.title, 64, 98);

  // Subtle progress bar at very top
  const totalProg = clamp01(timeSec / TUTORIAL_DURATION_SEC);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, w, 4);
  ctx.fillStyle = '#3b82f6';
  ctx.fillRect(0, 0, w * totalProg, 4);
}

function drawCaptions(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  text: string
) {
  ctx.font = '500 18px "DM Sans", system-ui, sans-serif';
  const metrics = ctx.measureText(text);
  const padX = 24;
  const boxW = Math.min(w - 96, metrics.width + padX * 2);
  const boxH = 44;
  const boxX = (w - boxW) / 2;
  const boxY = h - 66;

  fillRoundRect(
    ctx,
    boxX,
    boxY,
    boxW,
    boxH,
    8,
    'rgba(15, 23, 42, 0.92)',
    'rgba(148, 163, 184, 0.35)',
    1
  );
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.fillText(text, w / 2, boxY + 28, boxW - 24);
  ctx.textAlign = 'left';
}

function renderScene1Architecture(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  localT: number,
  duration: number
) {
  const p = localT / duration;
  const nodes = [
    {
      title: '1. Rosetta Stone DOM',
      sub: '[data-qa="ActText-0"]',
      detail: '"La música es buena."',
      x: 74,
      y: 230,
      accent: '#38bdf8',
      enterAt: 0.05,
    },
    {
      title: '2. getUserMedia Hook',
      sub: 'MediaStreamAudioDestination',
      detail: 'Intercepts mic request',
      x: 478,
      y: 230,
      accent: '#3b82f6',
      enterAt: 0.25,
    },
    {
      title: '3. Sonic SRE Engine',
      sub: 'sre-4.0.19/sonic.js',
      detail: 'Grades injected speech',
      x: 882,
      y: 230,
      accent: '#22c55e',
      enterAt: 0.45,
    },
  ];

  // Connectors
  if (p > 0.2) {
    const conn1 = easeOutCubic((p - 0.2) / 0.2);
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(394, 305);
    ctx.lineTo(394 + 84 * conn1, 305);
    ctx.stroke();
  }
  if (p > 0.4) {
    const conn2 = easeOutCubic((p - 0.4) / 0.2);
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(798, 305);
    ctx.lineTo(798 + 84 * conn2, 305);
    ctx.stroke();
  }

  for (const node of nodes) {
    const alpha = easeOutCubic((p - node.enterAt) / 0.16);
    if (alpha <= 0) continue;
    ctx.save();
    ctx.globalAlpha = alpha;
    const yOffset = (1 - alpha) * 18;
    fillRoundRect(
      ctx,
      node.x,
      node.y + yOffset,
      320,
      150,
      12,
      '#1e293b',
      node.accent,
      2
    );
    ctx.fillStyle = node.accent;
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText(node.sub, node.x + 22, node.y + yOffset + 38);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(node.title, node.x + 22, node.y + yOffset + 74);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 16px "DM Sans", system-ui, sans-serif';
    ctx.fillText(node.detail, node.x + 22, node.y + yOffset + 112);
    ctx.restore();
  }

  // Gemini TTS Server node below node 2
  const ttsAlpha = easeOutCubic((p - 0.55) / 0.18);
  if (ttsAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = ttsAlpha;
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(638, 380);
    ctx.lineTo(638, 456);
    ctx.stroke();
    ctx.setLineDash([]);

    fillRoundRect(ctx, 418, 456, 440, 120, 12, '#1e293b', '#f59e0b', 2);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText('POST /api/tts  (CORS Enabled)', 442, 492);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Gemini 3.8 Flash Lite TTS', 442, 524);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '400 15px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Returns 24kHz mono 16-bit WAV audio buffer', 442, 554);
    ctx.restore();

    // Animated pulse dot along vertical dashed line
    const pulse = (localT * 1.4) % 1;
    const dotY = 456 - pulse * 76;
    ctx.beginPath();
    ctx.arc(638, dotY, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#fbbf24';
    ctx.fill();
  }
}

function renderScene2Install(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  localT: number,
  duration: number
) {
  const p = localT / duration;

  // Browser Window Frame
  fillRoundRect(ctx, 84, 150, w - 168, 460, 14, '#ffffff', '#334155', 2);
  fillRoundRect(ctx, 84, 150, w - 168, 52, 14, '#f1f5f9');
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(84, 198, w - 168, 2);

  // URL bar
  fillRoundRect(ctx, 210, 164, 520, 26, 6, '#ffffff', '#cbd5e1', 1);
  ctx.fillStyle = '#475569';
  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.fillText(
    p < 0.45 ? 'Fair Rosetta — Top Bar' : 'chrome-extension://tampermonkey/utilities',
    224,
    182
  );

  if (p < 0.48) {
    // Sub-scene A: Clicking "Download Userscript"
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Fair Rosetta', 130, 268);

    // Download Userscript CTA button
    const btnX = 910;
    const btnY = 238;
    const btnClicked = p > 0.26;
    fillRoundRect(
      ctx,
      btnX,
      btnY,
      220,
      44,
      8,
      btnClicked ? '#1d4ed8' : '#2563eb'
    );
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 15px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Download Userscript', btnX + 34, btnY + 27);

    // Code preview snippet card
    fillRoundRect(ctx, 130, 315, 1000, 240, 10, '#0f172a');
    ctx.fillStyle = '#94a3b8';
    ctx.font = '400 15px "JetBrains Mono", monospace';
    ctx.fillText('// ==UserScript==', 158, 355);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('// @name     Fair Rosetta', 158, 385);
    ctx.fillText('// @match    https://totale.rosettastone.com/*', 158, 415);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('// @run-at   document-start   <-- Hooks getUserMedia early', 158, 445);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('// @grant    GM_xmlhttpRequest <-- Bypasses page CSP', 158, 475);

    if (btnClicked) {
      const slide = easeOutCubic((p - 0.26) / 0.16);
      fillRoundRect(
        ctx,
        130,
        525 - slide * 12,
        360,
        38,
        8,
        '#ecfdf5',
        '#10b981',
        1.5
      );
      ctx.fillStyle = '#047857';
      ctx.font = '600 13px "DM Sans", system-ui, sans-serif';
      ctx.fillText('Saved: fair-rosetta.user.js', 148, 549 - slide * 12);
    }

    // Cursor moving to button
    const move = easeInOutCubic(p / 0.25);
    const cx = 500 + (btnX + 110 - 500) * move;
    const cy = 440 + (btnY + 22 - 440) * move;
    const ripple = p > 0.25 ? clamp01((p - 0.25) / 0.12) : 0;
    drawCursor(ctx, cx, cy, ripple);
  } else {
    // Sub-scene B: Tampermonkey Import
    const subP = (p - 0.48) / 0.52;
    fillRoundRect(ctx, 130, 232, 1000, 330, 10, '#f8fafc', '#e2e8f0', 1.5);
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Tampermonkey Dashboard  ·  Utilities  ·  Import from file', 162, 278);

    // Dropzone box
    const imported = subP > 0.45;
    fillRoundRect(
      ctx,
      162,
      306,
      936,
      150,
      10,
      imported ? '#eff6ff' : '#ffffff',
      imported ? '#2563eb' : '#94a3b8',
      2
    );
    ctx.fillStyle = imported ? '#1d4ed8' : '#334155';
    ctx.font = '600 18px "DM Sans", system-ui, sans-serif';
    ctx.fillText(
      imported
        ? 'Imported: fair-rosetta.user.js (Enabled)'
        : 'Choose File: fair-rosetta.user.js',
      200,
      376
    );
    ctx.fillStyle = '#64748b';
    ctx.font = '400 14px "JetBrains Mono", monospace';
    ctx.fillText(
      'Active on: https://totale.rosettastone.com/*',
      200,
      412
    );

    // Install button
    fillRoundRect(
      ctx,
      162,
      482,
      180,
      46,
      8,
      imported ? '#16a34a' : '#0f172a'
    );
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 15px "DM Sans", system-ui, sans-serif';
    ctx.fillText(imported ? 'Installed & Active' : 'Install Script', 194, 510);

    const move = easeInOutCubic(subP / 0.42);
    const cx = 760 + (250 - 760) * move;
    const cy = 360 + (505 - 360) * move;
    const ripple = subP > 0.42 ? clamp01((subP - 0.42) / 0.16) : 0;
    drawCursor(ctx, cx, cy, ripple);
  }
}

function renderScene3Configure(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  localT: number,
  duration: number,
  vc: VideoRenderContext
) {
  const p = localT / duration;

  // Sidebar Card on Left + Preview on Right
  fillRoundRect(ctx, 90, 154, 430, 460, 12, '#ffffff', '#cbd5e1', 1.5);
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Automation Settings', 120, 198);

  // Field 1: TTS Server Origin
  ctx.fillStyle = '#475569';
  ctx.font = '600 13px "DM Sans", system-ui, sans-serif';
  ctx.fillText('TTS Server Origin', 120, 240);
  fillRoundRect(
    ctx,
    120,
    252,
    370,
    42,
    6,
    '#f8fafc',
    p < 0.35 ? '#2563eb' : '#cbd5e1',
    p < 0.35 ? 2 : 1
  );
  ctx.fillStyle = '#0f172a';
  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.fillText(vc.apiBaseUrl, 134, 278, 342);

  // Field 2: Gemini Voice
  ctx.fillStyle = '#475569';
  ctx.font = '600 13px "DM Sans", system-ui, sans-serif';
  ctx.fillText('Gemini TTS Voice', 120, 330);
  fillRoundRect(
    ctx,
    120,
    342,
    370,
    42,
    6,
    '#f8fafc',
    p >= 0.35 && p < 0.65 ? '#2563eb' : '#cbd5e1',
    p >= 0.35 && p < 0.65 ? 2 : 1
  );
  ctx.fillStyle = '#0f172a';
  ctx.font = '500 14px "DM Sans", system-ui, sans-serif';
  ctx.fillText(`${vc.voiceName} — Clear, balanced`, 134, 368);

  // Field 3: Pre-Speak Delay slider
  const targetDelay = vc.preSpeakDelayMs;
  const shownDelay =
    p < 0.65
      ? 300
      : Math.round(300 + (targetDelay - 300) * easeOutCubic((p - 0.65) / 0.25));
  ctx.fillStyle = '#475569';
  ctx.font = '600 13px "DM Sans", system-ui, sans-serif';
  ctx.fillText('Pre-Speak Delay', 120, 422);
  ctx.fillStyle = '#0f172a';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText(`${shownDelay} ms`, 430, 422);

  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(120, 442, 370, 6);
  const ratio = clamp01(shownDelay / 2000);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(120, 442, 370 * ratio, 6);
  ctx.beginPath();
  ctx.arc(120 + 370 * ratio, 445, 9, 0, Math.PI * 2);
  ctx.fillStyle = '#2563eb';
  ctx.fill();

  // Checkboxes
  const checks = [
    'Pre-fetch TTS for all visible cards',
    'Auto-trigger mic icon on prompt',
    'Maintain subtle idle mic floor',
  ];
  checks.forEach((label, idx) => {
    const cy = 492 + idx * 34;
    fillRoundRect(ctx, 120, cy, 18, 18, 4, '#2563eb');
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(124, cy + 9);
    ctx.lineTo(128, cy + 13);
    ctx.lineTo(134, cy + 5);
    ctx.stroke();

    ctx.fillStyle = '#334155';
    ctx.font = '500 14px "DM Sans", system-ui, sans-serif';
    ctx.fillText(label, 148, cy + 14);
  });

  // Right Side Live Script Config Sync Preview
  fillRoundRect(ctx, 556, 154, 634, 460, 12, '#1e293b', '#334155', 1.5);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText('LIVE GENERATED CONFIG IN .USER.JS', 590, 198);

  fillRoundRect(ctx, 590, 224, 566, 260, 8, '#0f172a');
  ctx.font = '400 16px "JetBrains Mono", monospace';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('const CONFIG = {', 614, 268);
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(`  ttsEndpoint: '${vc.apiBaseUrl}/api/tts',`, 614, 304, 520);
  ctx.fillStyle = '#a7f3d0';
  ctx.fillText(`  voiceName: '${vc.voiceName}',`, 614, 340);
  ctx.fillStyle = '#fde68a';
  ctx.fillText(`  preSpeakDelayMs: ${shownDelay},`, 614, 376);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('  preFetchAllVisible: true,', 614, 412);
  ctx.fillText('};', 614, 448);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 15px "DM Sans", system-ui, sans-serif';
  ctx.fillText(
    'Keep this studio open or deployed so the script can call /api/tts.',
    590,
    540
  );

  // Cursor smoothly points across Origin -> Voice -> Slider
  const curX =
    p < 0.35
      ? 320
      : p < 0.65
        ? 300
        : 120 + 370 * ratio;
  const curY = p < 0.35 ? 276 : p < 0.65 ? 366 : 445;
  drawCursor(ctx, curX, curY);
}

function renderScene4Automate(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  localT: number,
  duration: number
) {
  const p = localT / duration;

  // Simulated Rosetta Stone Course Canvas
  fillRoundRect(ctx, 84, 150, w - 168, 464, 14, '#f1f5f9', '#cbd5e1', 1.5);

  const cards = [
    { text: 'La música es buena.', x: 132, y: 184 },
    { text: 'La música es mala.', x: 650, y: 184 },
    { text: 'La obra es buena.', x: 132, y: 364 },
    { text: 'La obra es mala.', x: 650, y: 364 },
  ];

  // Timeline inside Scene 4:
  // 0.00 - 0.18: Cursor clicks "Start Auto"
  // 0.18 - 0.56: Card 0 active -> injecting waveform -> Passed
  // 0.56 - 0.92: Card 1 active -> injecting waveform -> Passed
  const autoStarted = p >= 0.18;
  const card0Passed = p >= 0.54;
  const card1Active = p >= 0.56;
  const card1Passed = p >= 0.9;

  cards.forEach((c, idx) => {
    const isSpeaking =
      (idx === 0 && autoStarted && !card0Passed) ||
      (idx === 1 && card1Active && !card1Passed);
    const isPassed =
      (idx === 0 && card0Passed) || (idx === 1 && card1Passed);

    const border = isPassed
      ? '#16a34a'
      : isSpeaking
        ? '#2563eb'
        : '#cbd5e1';

    fillRoundRect(ctx, c.x, c.y, 494, 152, 10, '#ffffff', border, isSpeaking || isPassed ? 2.5 : 1.5);

    ctx.fillStyle = '#0f172a';
    ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(c.text, c.x + 24, c.y + 48);

    ctx.fillStyle = '#64748b';
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillText(`[data-qa="ActText-${idx}"]`, c.x + 24, c.y + 78);

    // Status line inside card
    if (isSpeaking) {
      ctx.fillStyle = '#2563eb';
      ctx.font = '600 14px "DM Sans", system-ui, sans-serif';
      ctx.fillText('Injecting 24kHz Gemini TTS audio...', c.x + 24, c.y + 122);

      // Animated waveform bars
      for (let b = 0; b < 14; b++) {
        const bh =
          6 + Math.abs(Math.sin(localT * 11 + b * 0.9)) * 22;
        ctx.fillStyle = '#3b82f6';
        ctx.fillRect(c.x + 320 + b * 10, c.y + 124 - bh, 6, bh);
      }
    } else if (isPassed) {
      ctx.fillStyle = '#15803d';
      ctx.font = '600 15px "DM Sans", system-ui, sans-serif';
      ctx.fillText('Passed — Sonic SRE accepted speech', c.x + 24, c.y + 122);
    } else {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 14px "DM Sans", system-ui, sans-serif';
      ctx.fillText('Standby', c.x + 24, c.y + 122);
    }
  });

  // Floating HUD overlay in bottom-right of Rosetta Stone window
  const hudX = 830;
  const hudY = 472;
  fillRoundRect(ctx, hudX, hudY, 330, 122, 10, '#ffffff', '#94a3b8', 1.5);
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 14px "DM Sans", system-ui, sans-serif';
  ctx.fillText('Fair Rosetta', hudX + 16, hudY + 28);

  ctx.fillStyle = autoStarted ? '#15803d' : '#64748b';
  ctx.font = '500 12px "DM Sans", system-ui, sans-serif';
  ctx.fillText(
    autoStarted ? 'Virtual Mic: Connected' : 'Virtual Mic: Hooked',
    hudX + 190,
    hudY + 28
  );

  ctx.fillStyle = '#334155';
  ctx.font = '400 12px "DM Sans", system-ui, sans-serif';
  ctx.fillText(
    card1Passed
      ? 'Completed: "La música es mala."'
      : card1Active
        ? 'Injecting: "La música es mala."'
        : autoStarted
          ? 'Injecting: "La música es buena."'
          : 'Waiting for Start Auto',
    hudX + 16,
    hudY + 56
  );

  // Start / Pause Auto button inside HUD
  const btnX = hudX + 16;
  const btnY = hudY + 72;
  fillRoundRect(
    ctx,
    btnX,
    btnY,
    180,
    34,
    6,
    autoStarted ? '#0f172a' : '#2563eb'
  );
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 13px "DM Sans", system-ui, sans-serif';
  ctx.fillText(autoStarted ? 'Pause Auto' : 'Start Auto', btnX + 54, btnY + 22);

  fillRoundRect(ctx, hudX + 204, btnY, 110, 34, 6, '#f8fafc', '#cbd5e1', 1);
  ctx.fillStyle = '#0f172a';
  ctx.fillText('Speak Now', hudX + 224, btnY + 22);

  if (p < 0.3) {
    const move = easeInOutCubic(p / 0.16);
    const cx = 640 + (btnX + 90 - 640) * move;
    const cy = 320 + (btnY + 17 - 320) * move;
    const ripple = p >= 0.16 ? clamp01((p - 0.16) / 0.12) : 0;
    drawCursor(ctx, cx, cy, ripple);
  }
}

export function renderTutorialFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  vc: VideoRenderContext
) {
  const clamped = Math.max(0, Math.min(TUTORIAL_DURATION_SEC, timeSec));
  const chapter =
    TUTORIAL_CHAPTERS.find(
      (c) => clamped >= c.startSec && clamped < c.endSec
    ) || TUTORIAL_CHAPTERS[TUTORIAL_CHAPTERS.length - 1];

  const localT = clamped - chapter.startSec;
  const duration = chapter.endSec - chapter.startSec;

  drawGridBackground(ctx, width, height);
  drawTopSceneHeader(ctx, width, chapter, clamped);

  if (chapter.index === 1) {
    renderScene1Architecture(ctx, width, height, localT, duration);
  } else if (chapter.index === 2) {
    renderScene2Install(ctx, width, height, localT, duration);
  } else if (chapter.index === 3) {
    renderScene3Configure(ctx, width, height, localT, duration, vc);
  } else {
    renderScene4Automate(ctx, width, height, localT, duration);
  }

  if (vc.showCaptions) {
    drawCaptions(ctx, width, height, chapter.caption);
  }
}
