'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Mic,
  Volume2,
  FastForward,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import {
  AutomationConfig,
  CourseSnapshot,
  SimulatorLogEntry,
  TtsClip,
} from '@/lib/types';

interface SimulatorViewProps {
  snapshot: CourseSnapshot;
  config: AutomationConfig;
  clips: Record<string, TtsClip>;
  onSynthesizePhrase: (text: string) => Promise<TtsClip | null>;
}

type CardState = 'pending' | 'listening' | 'synthesizing' | 'speaking' | 'passed' | 'skipped';

export default function SimulatorView({
  snapshot,
  config,
  clips,
  onSynthesizePhrase,
}: SimulatorViewProps) {
  const [activeCardIdx, setActiveCardIdx] = useState<number>(0);
  const [cardStates, setCardStates] = useState<Record<number, CardState>>({});
  const [running, setRunning] = useState(false);
  const [rmsDb, setRmsDb] = useState<number>(-60);
  const [logs, setLogs] = useState<SimulatorLogEntry[]>([]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const destRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const runningRef = useRef(false);
  const activeSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const appendLog = (
    level: SimulatorLogEntry['level'],
    message: string,
    detail?: string
  ) => {
    const now = new Date();
    const ts = now.toTimeString().slice(0, 8);
    setLogs((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: ts,
        level,
        message,
        detail,
      },
      ...prev.slice(0, 49),
    ]);
  };

  // Initialize virtual microphone Web Audio graph & live AnalyserNode
  const ensureVirtualMic = () => {
    if (!audioCtxRef.current) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new Ctx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      const dest = ctx.createMediaStreamDestination();
      analyser.connect(dest);

      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      destRef.current = dest;
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return {
      ctx: audioCtxRef.current,
      analyser: analyserRef.current!,
      dest: destRef.current!,
    };
  };

  // Draw live virtual-mic waveform
  useEffect(() => {
    const draw = () => {
      const canvas = canvasRef.current;
      const analyser = analyserRef.current;
      if (canvas) {
        const ctx2d = canvas.getContext('2d');
        if (ctx2d) {
          const w = canvas.width;
          const h = canvas.height;
          ctx2d.fillStyle = '#0f172a';
          ctx2d.fillRect(0, 0, w, h);

          // Subtle center grid line
          ctx2d.strokeStyle = '#1e293b';
          ctx2d.lineWidth = 1;
          ctx2d.beginPath();
          ctx2d.moveTo(0, h / 2);
          ctx2d.lineTo(w, h / 2);
          ctx2d.stroke();

          if (analyser) {
            const bufferLen = analyser.fftSize;
            const data = new Float32Array(bufferLen);
            analyser.getFloatTimeDomainData(data);

            let sumSq = 0;
            ctx2d.strokeStyle = '#3b82f6';
            ctx2d.lineWidth = 2;
            ctx2d.beginPath();

            const sliceWidth = w / bufferLen;
            let x = 0;
            for (let i = 0; i < bufferLen; i++) {
              const sample = data[i];
              sumSq += sample * sample;
              const y = ((sample + 1) / 2) * h;
              if (i === 0) ctx2d.moveTo(x, y);
              else ctx2d.lineTo(x, y);
              x += sliceWidth;
            }
            ctx2d.stroke();

            const rms = Math.sqrt(sumSq / bufferLen);
            const db = rms > 0.00001 ? Math.max(-60, 20 * Math.log10(rms)) : -60;
            setRmsDb(Math.round(db));
          }
        }
      }
      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (activeSourceRef.current) {
        try {
          activeSourceRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const base64ToArrayBuffer = (base64: string): ArrayBuffer => {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  };

  const executeCardIndex = async (idx: number): Promise<boolean> => {
    const card = snapshot.activities[idx];
    if (!card) return false;

    setActiveCardIdx(idx);
    setCardStates((prev) => ({ ...prev, [idx]: 'synthesizing' }));
    appendLog(
      'info',
      `Detected active prompt at ActComponent-${card.index}`,
      card.text
    );

    let clip = clips[card.text];
    if (!clip || clip.status !== 'ready' || !clip.audioBase64) {
      const fetched = await onSynthesizePhrase(card.text);
      if (!fetched || fetched.status !== 'ready' || !fetched.audioBase64) {
        setCardStates((prev) => ({ ...prev, [idx]: 'listening' }));
        appendLog(
          'error',
          `TTS synthesis failed for ActText-${card.index}`,
          fetched?.error || 'Check server API key'
        );
        return false;
      }
      clip = fetched;
    }

    const base64Audio = clip?.audioBase64;
    if (!base64Audio) {
      setCardStates((prev) => ({ ...prev, [idx]: 'listening' }));
      return false;
    }

    const { ctx, analyser } = ensureVirtualMic();
    const audioBuf = await ctx.decodeAudioData(
      base64ToArrayBuffer(base64Audio)
    );

    if (config.preSpeakDelayMs > 0) {
      setCardStates((prev) => ({ ...prev, [idx]: 'listening' }));
      appendLog(
        'info',
        `Pre-speak delay ${config.preSpeakDelayMs}ms`,
        `Voice: ${config.voiceName}`
      );
      await new Promise((r) => setTimeout(r, config.preSpeakDelayMs));
    }

    setCardStates((prev) => ({ ...prev, [idx]: 'speaking' }));
    appendLog(
      'info',
      `Injecting ${audioBuf.duration.toFixed(2)}s WAV into MediaStreamDestination`,
      card.text
    );

    await new Promise<void>((resolve) => {
      const source = ctx.createBufferSource();
      source.buffer = audioBuf;
      source.connect(analyser);
      if (config.monitorInSpeakers) {
        source.connect(ctx.destination);
      }
      activeSourceRef.current = source;
      source.onended = () => {
        activeSourceRef.current = null;
        resolve();
      };
      source.start();
    });

    setCardStates((prev) => ({ ...prev, [idx]: 'passed' }));
    appendLog(
      'success',
      `Sonic SRE graded ActComponent-${card.index} as passed`,
      card.text
    );
    return true;
  };

  const handleRunAutomation = async () => {
    if (running) {
      runningRef.current = false;
      setRunning(false);
      appendLog('warn', 'Automation paused by operator');
      return;
    }

    ensureVirtualMic();
    runningRef.current = true;
    setRunning(true);
    appendLog('info', 'Started automated virtual-mic sequence');

    for (let i = activeCardIdx; i < snapshot.activities.length; i++) {
      if (!runningRef.current) break;
      const currentState = cardStates[i];
      if (currentState === 'passed' || currentState === 'skipped') continue;

      const ok = await executeCardIndex(i);
      if (!ok) {
        runningRef.current = false;
        setRunning(false);
        return;
      }

      if (i + 1 < snapshot.activities.length && runningRef.current) {
        setActiveCardIdx(i + 1);
        await new Promise((r) =>
          setTimeout(r, Math.max(250, config.interStepDelayMs))
        );
      }
    }

    runningRef.current = false;
    setRunning(false);
    appendLog('success', 'All visible speaking cards completed');
  };

  const handleReset = () => {
    runningRef.current = false;
    setRunning(false);
    if (activeSourceRef.current) {
      try {
        activeSourceRef.current.stop();
      } catch {
        // ignore
      }
    }
    setActiveCardIdx(0);
    setCardStates({});
    setLogs([]);
  };

  const handleSkipCard = (idx: number) => {
    setCardStates((prev) => ({ ...prev, [idx]: 'skipped' }));
    appendLog('warn', `Skipped ActComponent-${snapshot.activities[idx].index}`);
    if (idx + 1 < snapshot.activities.length) {
      setActiveCardIdx(idx + 1);
    }
  };

  const passedCount = Object.values(cardStates).filter(
    (s) => s === 'passed'
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Live Virtual-Mic Sandbox Simulator
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tests the exact <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded text-slate-800">MediaStreamAudioDestinationNode</code> injection pipeline against your parsed Rosetta Stone cards.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Cards</span>
          </button>

          <button
            type="button"
            onClick={handleRunAutomation}
            disabled={snapshot.activities.length === 0}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-md transition-colors whitespace-nowrap shrink-0 ${
              running
                ? 'bg-slate-900 hover:bg-slate-800'
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {running ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pause Sequence</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Run Automation</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Virtual Mic Oscilloscope Instrument Panel */}
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="font-semibold text-slate-900">
              Virtual Mic Stream Output
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Signal Level:{' '}
              <code className="font-mono tabular-nums text-slate-900">
                {rmsDb} dBFS
              </code>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Speaker Monitor:{' '}
              <strong className="font-medium text-slate-800">
                {config.monitorInSpeakers ? 'On' : 'Muted'}
              </strong>
            </span>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-600">
            Progress: {passedCount} / {snapshot.activities.length} passed
          </div>
        </div>

        <canvas
          ref={canvasRef}
          width={960}
          height={88}
          className="w-full h-[88px] rounded-md bg-slate-900 block"
        />
      </div>

      {/* Simulated Rosetta Stone 2x2 ActComponent Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {snapshot.activities.map((card, idx) => {
          const state =
            cardStates[idx] || (idx === activeCardIdx ? 'listening' : 'pending');
          const isCurrent = idx === activeCardIdx;

          return (
            <div
              key={`${card.index}-${card.text}`}
              className={`bg-white rounded-lg p-5 border transition-colors ${
                state === 'speaking' || state === 'synthesizing'
                  ? 'border-blue-600 ring-1 ring-blue-600/20'
                  : state === 'passed'
                    ? 'border-emerald-300'
                    : isCurrent
                      ? 'border-slate-400'
                      : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
                  <span>ActComponent-{card.index}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {state === 'synthesizing' && (
                      <span className="text-amber-700 font-sans font-medium">
                        Synthesizing TTS
                      </span>
                    )}
                    {state === 'speaking' && (
                      <span className="text-blue-700 font-sans font-medium">
                        Injecting Audio
                      </span>
                    )}
                    {state === 'passed' && (
                      <span className="text-emerald-700 font-sans font-medium">
                        Passed
                      </span>
                    )}
                    {state === 'skipped' && (
                      <span className="text-slate-500 font-sans">Skipped</span>
                    )}
                    {state === 'listening' && (
                      <span className="text-blue-700 font-sans font-medium">
                        Active Prompt
                      </span>
                    )}
                    {state === 'pending' && (
                      <span className="text-slate-400 font-sans">Queued</span>
                    )}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleSkipCard(idx)}
                  title="Skip card"
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 px-2 py-1 rounded hover:bg-slate-100"
                >
                  <FastForward className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Skip</span>
                </button>
              </div>

              <div className="py-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => executeCardIndex(idx)}
                    title="Speak this phrase via virtual mic"
                    className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 transition-colors"
                  >
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <p className="text-lg font-medium text-slate-900 truncate">
                    {card.text}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => executeCardIndex(idx)}
                  disabled={state === 'synthesizing' || state === 'speaking'}
                  className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                    state === 'passed'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : state === 'speaking' || state === 'synthesizing'
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'bg-white border-blue-300 text-blue-600 hover:bg-blue-50'
                  }`}
                  aria-label={`Trigger virtual mic for ${card.text}`}
                >
                  {state === 'synthesizing' ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : state === 'passed' ? (
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Mic className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Execution Event Log */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h2 className="text-xs font-semibold text-slate-800">
            Simulator Event Log
          </h2>
          <span className="text-[11px] font-mono tabular-nums text-slate-500">
            {logs.length} events
          </span>
        </div>

        <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 font-mono text-xs">
          {logs.length === 0 ? (
            <div className="py-6 px-4 text-center text-slate-400 font-sans">
              Click Run Automation or click any card&apos;s microphone icon to trace real Gemini TTS synthesis and MediaStream injection.
            </div>
          ) : (
            logs.map((entry) => (
              <div
                key={entry.id}
                className="px-4 py-2 flex items-baseline gap-3 tabular-nums"
              >
                <span className="text-slate-400 shrink-0">
                  {entry.timestamp}
                </span>
                <span
                  className={`shrink-0 font-semibold ${
                    entry.level === 'success'
                      ? 'text-emerald-700'
                      : entry.level === 'warn'
                        ? 'text-amber-700'
                        : entry.level === 'error'
                          ? 'text-red-600'
                          : 'text-blue-700'
                  }`}
                >
                  [{entry.level.toUpperCase()}]
                </span>
                <span className="text-slate-800">{entry.message}</span>
                {entry.detail && (
                  <span className="text-slate-500 truncate">
                    — {entry.detail}
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
