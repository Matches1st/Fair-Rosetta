'use client';

import { useRef, useState } from 'react';
import {
  Upload,
  RotateCw,
  Volume2,
  Square,
  Download,
  Plus,
  Mic,
  AlertCircle,
  Loader2,
  FileText,
} from 'lucide-react';
import { ActivityCard, CourseSnapshot, TtsClip } from '@/lib/types';

interface SnapshotStudioViewProps {
  snapshot: CourseSnapshot;
  clips: Record<string, TtsClip>;
  playingKey: string | null;
  batchRunning: boolean;
  onSynthesizePhrase: (text: string) => Promise<void>;
  onBatchSynthesize: () => Promise<void>;
  onPlayClip: (text: string) => Promise<void>;
  onStopPlayback: () => void;
  onDownloadWav: (text: string) => void;
  onAddCustomActivity: (text: string) => void;
  onParseHtml: (html: string, sourceName: string) => Promise<string | null>;
  onReloadDefaultSnapshot: () => Promise<void>;
}

export default function SnapshotStudioView({
  snapshot,
  clips,
  playingKey,
  batchRunning,
  onSynthesizePhrase,
  onBatchSynthesize,
  onPlayClip,
  onStopPlayback,
  onDownloadWav,
  onAddCustomActivity,
  onParseHtml,
  onReloadDefaultSnapshot,
}: SnapshotStudioViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'active' | 'standby'>(
    'all'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [customPhrase, setCustomPhrase] = useState('');
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pastedHtml, setPastedHtml] = useState('');
  const [parseError, setParseError] = useState<string | null>(null);
  const [parsing, setParsing] = useState(false);

  const filteredActivities = snapshot.activities.filter((act) => {
    if (filterMode === 'active' && !act.hasMicActive) return false;
    if (filterMode === 'standby' && act.hasMicActive) return false;
    if (
      searchQuery.trim() &&
      !act.text.toLowerCase().includes(searchQuery.trim().toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsing(true);
    setParseError(null);
    try {
      const text = await file.text();
      const err = await onParseHtml(text, file.name);
      if (err) setParseError(err);
    } finally {
      setParsing(false);
      e.target.value = '';
    }
  };

  const handlePasteSubmit = async () => {
    if (!pastedHtml.trim()) {
      setParseError('Paste Rosetta Stone HTML markup before parsing.');
      return;
    }
    setParsing(true);
    setParseError(null);
    try {
      const err = await onParseHtml(pastedHtml, 'Pasted HTML Snapshot');
      if (err) {
        setParseError(err);
      } else {
        setShowPasteBox(false);
        setPastedHtml('');
      }
    } finally {
      setParsing(false);
    }
  };

  const handleAddPhrase = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customPhrase.trim();
    if (!trimmed) return;
    onAddCustomActivity(trimmed);
    setCustomPhrase('');
  };

  const getClipForActivity = (act: ActivityCard): TtsClip | undefined => {
    return clips[act.text];
  };

  return (
    <div className="space-y-6">
      {/* Page Header & Unboxed Metadata Strip */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Snapshot Parser &amp; Batch TTS Studio
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Extracts speaking prompts from saved Rosetta Stone DOM snapshots and synthesizes 24kHz WAV clips via Gemini TTS.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".html,.htm,text/html"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={parsing}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Upload HTML</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPasteBox((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{showPasteBox ? 'Close Paste' : 'Paste HTML'}</span>
            </button>

            <button
              type="button"
              onClick={onReloadDefaultSnapshot}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Default Snapshot</span>
            </button>

            <button
              type="button"
              onClick={onBatchSynthesize}
              disabled={batchRunning || snapshot.activities.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              {batchRunning ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>Synthesizing...</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Batch Synthesize All</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Clean Unboxed Metadata Strip (Zero Pills) */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 tabular-nums pt-1 border-t border-slate-200">
          <span>
            Source: <strong className="font-medium text-slate-800">{snapshot.sourceName}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Course: <code className="font-mono text-slate-700">{snapshot.courseId}</code>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Path: <code className="font-mono text-slate-700">{snapshot.pathId}</code>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Language: <strong className="font-medium text-slate-800">{snapshot.languageName}</strong> ({snapshot.languageCode})
          </span>
          <span aria-hidden="true">·</span>
          <span>SRE: {snapshot.sonicVersion}</span>
          {snapshot.scorePercent !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                Score: {snapshot.scorePercent}% ({snapshot.correctCount ?? 0} correct, {snapshot.skippedCount ?? 0} skipped)
              </span>
            </>
          )}
        </div>
      </div>

      {/* Paste HTML Drawer */}
      {showPasteBox && (
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <label
              htmlFor="paste-html-input"
              className="text-xs font-semibold text-slate-900"
            >
              Paste Saved Rosetta Stone Page HTML
            </label>
            <span className="text-[11px] text-slate-500">
              Extracts zoom_course_vars and [data-qa=&quot;ActText-*&quot;]
            </span>
          </div>
          <textarea
            id="paste-html-input"
            rows={5}
            value={pastedHtml}
            onChange={(e) => setPastedHtml(e.target.value)}
            placeholder="<!DOCTYPE html>..."
            className="w-full p-3 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:bg-white focus:border-blue-600"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowPasteBox(false)}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handlePasteSubmit}
              disabled={parsing}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800"
            >
              {parsing ? 'Parsing...' : 'Parse HTML'}
            </button>
          </div>
        </div>
      )}

      {parseError && (
        <div
          role="alert"
          className="flex items-center gap-2 px-4 py-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{parseError}</span>
        </div>
      )}

      {/* Filter & Custom Phrase Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            {(
              [
                { id: 'all', label: `All (${snapshot.activities.length})` },
                {
                  id: 'active',
                  label: `Mic Active (${snapshot.activities.filter((a) => a.hasMicActive).length})`,
                },
                {
                  id: 'standby',
                  label: `Standby (${snapshot.activities.filter((a) => !a.hasMicActive).length})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  filterMode === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter phrases..."
            className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 w-44"
          />
        </div>

        <form onSubmit={handleAddPhrase} className="flex items-center gap-2">
          <input
            type="text"
            value={customPhrase}
            onChange={(e) => setCustomPhrase(e.target.value)}
            placeholder="Add test phrase (e.g. El libro es rojo.)"
            className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 w-64"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Phrase</span>
          </button>
        </form>
      </div>

      {/* High-Density Activity Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500">
                <th className="py-2.5 px-4">Selector</th>
                <th className="py-2.5 px-4">Prompt Text</th>
                <th className="py-2.5 px-4">DOM State</th>
                <th className="py-2.5 px-4 text-right">Duration</th>
                <th className="py-2.5 px-4">Audio Status</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredActivities.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 px-4 text-center text-slate-500"
                  >
                    No voice tasks match your current filter. Clear the search or upload a Rosetta Stone HTML snapshot.
                  </td>
                </tr>
              ) : (
                filteredActivities.map((act) => {
                  const clip = getClipForActivity(act);
                  const isPlaying = playingKey === act.text;
                  const isGenerating = clip?.status === 'generating';
                  const isReady = clip?.status === 'ready';
                  const isError = clip?.status === 'error';

                  return (
                    <tr
                      key={`${act.index}-${act.text}`}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        ActText-{act.index}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {act.text}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {act.hasMicActive ? (
                          <span className="inline-flex items-center gap-1.5 text-blue-700 font-medium">
                            <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Mic Active</span>
                          </span>
                        ) : (
                          <span className="text-slate-500">Standby</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {clip?.durationSec
                          ? `${clip.durationSec.toFixed(2)}s`
                          : '—'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {isGenerating && (
                          <span className="inline-flex items-center gap-1.5 text-amber-700">
                            <Loader2
                              className="w-3.5 h-3.5 animate-spin"
                              aria-hidden="true"
                            />
                            <span>Synthesizing</span>
                          </span>
                        )}
                        {isReady && (
                          <span className="text-emerald-700 font-medium">
                            WAV Ready (24kHz)
                          </span>
                        )}
                        {isError && (
                          <span
                            className="text-red-600 font-medium"
                            title={clip?.error}
                          >
                            Failed: {clip?.error?.slice(0, 36)}
                          </span>
                        )}
                        {(!clip || clip.status === 'idle') && (
                          <span className="text-slate-400">Not generated</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {isReady ? (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  isPlaying
                                    ? onStopPlayback()
                                    : onPlayClip(act.text)
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-50"
                              >
                                {isPlaying ? (
                                  <>
                                    <Square
                                      className="w-3 h-3 fill-current"
                                      aria-hidden="true"
                                    />
                                    <span>Stop</span>
                                  </>
                                ) : (
                                  <>
                                    <Volume2
                                      className="w-3.5 h-3.5"
                                      aria-hidden="true"
                                    />
                                    <span>Play</span>
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => onDownloadWav(act.text)}
                                title="Download 24kHz WAV"
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded hover:bg-slate-50"
                              >
                                <Download
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() => onSynthesizePhrase(act.text)}
                                title="Regenerate with current settings"
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded hover:bg-slate-50"
                              >
                                <RotateCw
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onSynthesizePhrase(act.text)}
                              disabled={isGenerating}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 disabled:opacity-50"
                            >
                              <Volume2
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              <span>
                                {isGenerating ? 'Working...' : 'Synthesize'}
                              </span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
