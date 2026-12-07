'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Video,
  Subtitles,
  Loader2,
  Sparkles,
  Square,
} from 'lucide-react';
import { AutomationConfig } from '@/lib/types';
import {
  TUTORIAL_CHAPTERS,
  TUTORIAL_DURATION_SEC,
  renderTutorialFrame,
} from '@/lib/tutorialVideoRenderer';

interface TutorialVideoViewProps {
  config: AutomationConfig;
}

export default function TutorialVideoView({ config }: TutorialVideoViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);

  const [voiceoverStatus, setVoiceoverStatus] = useState<
    'idle' | 'generating' | 'ready' | 'error'
  >('idle');
  const [voiceoverError, setVoiceoverError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);

  const narrationBuffersRef = useRef<Record<string, AudioBuffer>>({});
  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeVoiceSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const lastTriggeredChapterRef = useRef<string | null>(null);
  const timeRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const exportCancelledRef = useRef(false);

  const ensureAudioCtx = () => {
    if (!audioCtxRef.current) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      audioCtxRef.current = new Ctx();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  };

  const stopActiveVoiceSources = () => {
    activeVoiceSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // ignore
      }
    });
    activeVoiceSourcesRef.current = [];
  };

  const base64ToArrayBuffer = (base64: string): ArrayBuffer => {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  };

  const generateAllVoiceovers = async (): Promise<boolean> => {
    setVoiceoverStatus('generating');
    setVoiceoverError(null);
    const ctx = ensureAudioCtx();

    try {
      for (const chapter of TUTORIAL_CHAPTERS) {
        if (narrationBuffersRef.current[chapter.id]) continue;
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: chapter.narration,
            languageCode: 'ENG',
            voiceName: config.voiceName,
            stylePrompt:
              'Clear, friendly technical walkthrough narrator, steady moderate pace',
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.audioBase64) {
          throw new Error(data.error || `Failed on chapter ${chapter.index}`);
        }
        const decoded = await ctx.decodeAudioData(
          base64ToArrayBuffer(data.audioBase64)
        );
        narrationBuffersRef.current[chapter.id] = decoded;
      }
      setVoiceoverStatus('ready');
      return true;
    } catch (err: unknown) {
      setVoiceoverStatus('error');
      setVoiceoverError(
        err instanceof Error ? err.message : 'Failed to synthesize voiceover'
      );
      return false;
    }
  };

  const triggerChapterAudioAt = (
    tSec: number,
    destinationNode?: AudioNode
  ) => {
    const chapter = TUTORIAL_CHAPTERS.find(
      (c) => tSec >= c.startSec && tSec < c.endSec
    );
    if (!chapter) return;
    if (lastTriggeredChapterRef.current === chapter.id) return;

    lastTriggeredChapterRef.current = chapter.id;
    const buffer = narrationBuffersRef.current[chapter.id];
    if (!buffer || (!destinationNode && muted)) return;

    const ctx = ensureAudioCtx();
    const offset = Math.max(0, tSec - chapter.startSec);
    if (offset >= buffer.duration - 0.15) return;

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    if (destinationNode) {
      src.connect(destinationNode);
    }
    if (!muted) {
      src.connect(ctx.destination);
    }
    src.start(0, offset);
    activeVoiceSourcesRef.current.push(src);
  };

  // Draw current frame whenever time or config changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    renderTutorialFrame(ctx, canvas.width, canvas.height, currentTime, {
      apiBaseUrl: config.apiBaseUrl,
      voiceName: config.voiceName,
      preSpeakDelayMs: config.preSpeakDelayMs,
      showCaptions,
    });
  }, [
    currentTime,
    config.apiBaseUrl,
    config.voiceName,
    config.preSpeakDelayMs,
    showCaptions,
  ]);

  // Interactive playback loop
  useEffect(() => {
    if (!playing || exporting) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      stopActiveVoiceSources();
      return;
    }

    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      const next = timeRef.current + dt;

      if (next >= TUTORIAL_DURATION_SEC) {
        timeRef.current = TUTORIAL_DURATION_SEC;
        setCurrentTime(TUTORIAL_DURATION_SEC);
        setPlaying(false);
        stopActiveVoiceSources();
        return;
      }

      timeRef.current = next;
      setCurrentTime(next);
      triggerChapterAudioAt(next);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, exporting, muted]);

  const handleTogglePlay = async () => {
    if (exporting) return;
    if (playing) {
      setPlaying(false);
      return;
    }
    if (timeRef.current >= TUTORIAL_DURATION_SEC - 0.1) {
      timeRef.current = 0;
      setCurrentTime(0);
    }
    lastTriggeredChapterRef.current = null;
    if (voiceoverStatus === 'idle') {
      await generateAllVoiceovers();
    }
    ensureAudioCtx();
    setPlaying(true);
  };

  const handleSeek = (nextSec: number) => {
    if (exporting) return;
    stopActiveVoiceSources();
    lastTriggeredChapterRef.current = null;
    timeRef.current = nextSec;
    setCurrentTime(nextSec);
  };

  const handleExportWebm = async () => {
    const canvas = canvasRef.current;
    if (!canvas || exporting) return;

    setPlaying(false);
    stopActiveVoiceSources();
    exportCancelledRef.current = false;

    if (voiceoverStatus !== 'ready') {
      const ok = await generateAllVoiceovers();
      if (!ok) return;
    }

    const ctx = ensureAudioCtx();
    const audioDest = ctx.createMediaStreamDestination();
    const canvasStream = canvas.captureStream(30);
    const combinedStream = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...audioDest.stream.getAudioTracks(),
    ]);

    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
      ? 'video/webm;codecs=vp9,opus'
      : MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
        ? 'video/webm;codecs=vp8,opus'
        : 'video/webm';

    const recorder = new MediaRecorder(combinedStream, {
      mimeType,
      videoBitsPerSecond: 3_500_000,
    });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = () => {
      stopActiveVoiceSources();
      if (!exportCancelledRef.current && chunks.length > 0) {
        const blob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'fair-rosetta-tutorial.webm';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
      setExporting(false);
      setExportProgress(0);
    };

    setExporting(true);
    setExportProgress(0);
    lastTriggeredChapterRef.current = null;
    timeRef.current = 0;
    setCurrentTime(0);

    recorder.start(250);
    const startTs = performance.now();

    const stepExport = (now: number) => {
      if (exportCancelledRef.current) {
        recorder.stop();
        return;
      }
      const elapsed = (now - startTs) / 1000;
      const clamped = Math.min(TUTORIAL_DURATION_SEC, elapsed);

      timeRef.current = clamped;
      setCurrentTime(clamped);
      setExportProgress(Math.round((clamped / TUTORIAL_DURATION_SEC) * 100));

      const c2d = canvas.getContext('2d');
      if (c2d) {
        renderTutorialFrame(c2d, canvas.width, canvas.height, clamped, {
          apiBaseUrl: config.apiBaseUrl,
          voiceName: config.voiceName,
          preSpeakDelayMs: config.preSpeakDelayMs,
          showCaptions,
        });
      }

      triggerChapterAudioAt(clamped, audioDest);

      if (elapsed >= TUTORIAL_DURATION_SEC) {
        recorder.stop();
        return;
      }
      requestAnimationFrame(stepExport);
    };

    requestAnimationFrame(stepExport);
  };

  const activeChapter =
    TUTORIAL_CHAPTERS.find(
      (c) => currentTime >= c.startSec && currentTime < c.endSec
    ) || TUTORIAL_CHAPTERS[TUTORIAL_CHAPTERS.length - 1];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Programmatic Setup Tutorial Video
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Frame-rendered directly in TypeScript &amp; HTML5 Canvas with Gemini TTS voiceover. Watch interactively or export as a <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded text-slate-800">.webm</code> video file.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={generateAllVoiceovers}
            disabled={voiceoverStatus === 'generating' || exporting}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            {voiceoverStatus === 'generating' ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                <span>Synthesizing Narration...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {voiceoverStatus === 'ready'
                    ? 'Voiceover Ready'
                    : 'Generate Voiceover'}
                </span>
              </>
            )}
          </button>

          {exporting ? (
            <button
              type="button"
              onClick={() => {
                exportCancelledRef.current = true;
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap shrink-0 tabular-nums"
            >
              <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>Cancel Export ({exportProgress}%)</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleExportWebm}
              disabled={voiceoverStatus === 'generating'}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Video className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export .webm Video</span>
            </button>
          )}
        </div>
      </div>

      {voiceoverError && (
        <div
          role="alert"
          className="px-4 py-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg"
        >
          Voiceover narration unavailable: {voiceoverError}. Visual playback still works cleanly.
        </div>
      )}

      {/* 16:9 Coded Video Player */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="bg-slate-900 aspect-video w-full relative">
          <canvas
            ref={canvasRef}
            width={1280}
            height={720}
            onClick={handleTogglePlay}
            className="w-full h-full block cursor-pointer"
          />
        </div>

        {/* Transport & Scrubber Bar */}
        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={TUTORIAL_DURATION_SEC}
              step={0.05}
              value={currentTime}
              disabled={exporting}
              onChange={(e) => handleSeek(Number(e.target.value))}
              aria-label="Seek video timeline"
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                disabled={exporting}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {playing ? (
                  <>
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Play Video</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleSeek(0)}
                disabled={exporting}
                title="Restart video"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Restart</span>
              </button>

              <span className="ml-2 text-xs font-mono tabular-nums text-slate-600">
                {currentTime.toFixed(1)}s / {TUTORIAL_DURATION_SEC.toFixed(1)}s
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCaptions((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                  showCaptions
                    ? 'bg-slate-100 border-slate-300 text-slate-900'
                    : 'bg-white border-slate-200 text-slate-500 hover:text-slate-900'
                }`}
              >
                <Subtitles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Captions</span>
              </button>

              <button
                type="button"
                onClick={() => setMuted((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 hover:bg-slate-50"
              >
                {muted ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Muted</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Narration On</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Chapter Index */}
      <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
        {TUTORIAL_CHAPTERS.map((chap) => {
          const isCurrent = activeChapter.id === chap.id;
          return (
            <button
              key={chap.id}
              type="button"
              onClick={() => handleSeek(chap.startSec)}
              disabled={exporting}
              className={`w-full text-left px-4 py-3 flex items-center justify-between gap-4 transition-colors hover:bg-slate-50 ${
                isCurrent ? 'bg-blue-50/50' : ''
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs">
                  <span
                    className={`font-semibold ${
                      isCurrent ? 'text-blue-700' : 'text-slate-900'
                    }`}
                  >
                    0{chap.index}. {chap.title}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5 truncate">
                  {chap.narration}
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                {chap.startSec.toFixed(1)}s – {chap.endSec.toFixed(1)}s
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
