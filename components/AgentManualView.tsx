'use client';

import Image from 'next/image';
import { ArrowRight, ArrowUp } from 'lucide-react';

function RealCardControls({
  activeMode,
  badge,
}: {
  activeMode?: 'start' | 'end' | 'nono' | 'range';
  badge?: { text: string; bg: string; fg: string; border: string };
}) {
  const sActive = activeMode === 'start';
  const eActive = activeMode === 'end';
  const xActive = activeMode === 'nono';

  return (
    <div className="flex items-center gap-1 shrink-0 font-sans">
      {badge && (
        <span
          style={{
            fontSize: '9px',
            fontWeight: 700,
            padding: '1px 5px',
            borderRadius: '4px',
            border: `1px solid ${badge.border}`,
            background: badge.bg,
            color: badge.fg,
            lineHeight: 1.25,
          }}
        >
          {badge.text}
        </span>
      )}
      <span
        style={{
          fontSize: '10px',
          fontWeight: 700,
          padding: '1px 5px',
          borderRadius: '4px',
          border: `1px solid ${sActive ? '#15803d' : '#cbd5e1'}`,
          background: sActive ? '#dcfce7' : '#ffffff',
          color: sActive ? '#15803d' : '#475569',
          lineHeight: 1.25,
        }}
      >
        S
      </span>
      <span
        style={{
          fontSize: '10px',
          fontWeight: 700,
          padding: '1px 5px',
          borderRadius: '4px',
          border: `1px solid ${eActive ? '#1d4ed8' : '#cbd5e1'}`,
          background: eActive ? '#dbeafe' : '#ffffff',
          color: eActive ? '#1d4ed8' : '#475569',
          lineHeight: 1.25,
        }}
      >
        E
      </span>
      <span
        style={{
          fontSize: '10px',
          fontWeight: 700,
          padding: '1px 5px',
          borderRadius: '4px',
          border: `1px solid ${xActive ? '#b91c1c' : '#cbd5e1'}`,
          background: xActive ? '#fee2e2' : '#ffffff',
          color: xActive ? '#b91c1c' : '#475569',
          lineHeight: 1.25,
        }}
      >
        ✕
      </span>
    </div>
  );
}

export default function AgentManualView() {
  return (
    <div className="max-w-[1040px] mx-auto bg-white border border-slate-900 text-slate-950 px-6 py-7 sm:px-10 sm:py-9">
      {/* Document Header — crisp black & white instruction sheet */}
      <header className="border-b-2 border-slate-950 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-slate-500">Fair Rosetta Extension</p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 mt-0.5">
            Agent Mode — Setup &amp; Operating Manual
          </h1>
        </div>
        <div className="text-xs text-slate-600 sm:text-right leading-relaxed">
          <div>
            Color key:{' '}
            <span className="font-semibold text-emerald-700">S = Start</span>
            {' · '}
            <span className="font-semibold text-blue-700">E = End</span>
            {' · '}
            <span className="font-semibold text-red-700">✕ = Ignore</span>
          </div>
          <div className="text-slate-500">
            100% &amp; Review sections are always skipped automatically
          </div>
        </div>
      </header>

      {/* Straight top-to-bottom vertical flow with subtle left-to-right alternation */}
      <div className="divide-y divide-slate-300">
        {/* STEP 1 — Text Left, Actual HUD + Card Specimen Right */}
        <section className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
          <div className="lg:col-span-5 space-y-2.5">
            <div className="flex items-center gap-3">
              <span className="w-7 h-7 bg-slate-950 text-white font-mono font-bold text-sm flex items-center justify-center shrink-0 tabular-nums">
                1
              </span>
              <h2 className="text-base font-bold text-slate-950">
                Open the Setup Drawer
              </h2>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed pl-10">
              Open any Rosetta Stone lesson menu and click{' '}
              <strong className="font-semibold text-slate-950">Setup ▾</strong>{' '}
              on the Fair Rosetta HUD.
            </p>
            <ul className="text-xs text-slate-600 space-y-1.5 pl-10 list-disc list-outside ml-4">
              <li>
                The drawer expands <strong>upward</strong> inside the HUD so
                controls stay visible even near the bottom of your screen.
              </li>
              <li>
                Opening Setup also reveals the{' '}
                <span className="font-semibold text-emerald-700">S</span>,{' '}
                <span className="font-semibold text-blue-700">E</span>, and{' '}
                <span className="font-semibold text-red-700">✕</span> corner
                buttons on every lesson card.
              </li>
            </ul>
          </div>

          <div className="lg:col-span-7 border border-slate-300 bg-white p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row items-center sm:items-end justify-between gap-5">
              {/* Left side: Actual lesson card corner overlay + upward cue */}
              <div className="w-full sm:w-[230px] space-y-3 shrink-0">
                <div className="text-[10px] font-mono text-slate-500">
                  REVEALED ON LESSON CARDS
                </div>
                <div
                  style={{
                    position: 'relative',
                    background: '#ffffff',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    padding: '10px 12px',
                    fontFamily: 'system-ui, sans-serif',
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-slate-900">
                        Pronunciation
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        5 min · In Progress
                      </div>
                    </div>
                    <RealCardControls />
                  </div>
                  <div className="mt-2.5 inline-block border border-slate-300 rounded px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-50">
                    Continue
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-500 pt-2 border-t border-dashed border-slate-300">
                  <ArrowUp className="w-3.5 h-3.5 text-slate-900" aria-hidden="true" />
                  <span>Drawer expands upward from bottom edge</span>
                </div>
              </div>

              {/* Right side: Actual Fair Rosetta HUD with Setup ▴ open */}
              <div
                style={{
                  width: '300px',
                  maxWidth: '100%',
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '10px',
                  boxShadow: '0 10px 25px rgba(15,23,42,0.10)',
                  padding: '11px',
                  fontFamily: 'system-ui, sans-serif',
                  fontSize: '11.5px',
                  color: '#0f172a',
                }}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span style={{ color: '#94a3b8', fontSize: '11px', letterSpacing: '-1px' }}>
                      ⋮⋮
                    </span>
                    <Image
                      src="/assets/aistudio/Fair_Rosetta_Logo_116e3662.png"
                      alt="Fair Rosetta"
                      width={15}
                      height={15}
                      referrerPolicy="no-referrer"
                      className="w-[15px] h-[15px] rounded-full object-cover shrink-0"
                    />
                    <strong className="text-[12.5px] text-slate-900">
                      Fair Rosetta
                    </strong>
                  </div>
                  <span className="text-[10.5px] text-slate-500">
                    Real Mic: Active
                  </span>
                </div>

                <div className="text-[11px] text-slate-700 mb-2 truncate">
                  Waiting for voice prompt
                </div>

                <div className="flex gap-1.5 mb-1.5">
                  <div
                    style={{
                      flex: 1,
                      padding: '5px 8px',
                      borderRadius: '6px',
                      background: '#2563eb',
                      color: '#ffffff',
                      fontWeight: 600,
                      fontSize: '11.5px',
                      textAlign: 'center',
                    }}
                  >
                    Start Auto
                  </div>
                  <div
                    style={{
                      padding: '5px 8px',
                      border: '1px solid #cbd5e1',
                      borderRadius: '6px',
                      background: '#f8fafc',
                      color: '#0f172a',
                      fontWeight: 600,
                      fontSize: '11.5px',
                    }}
                  >
                    Speak Now
                  </div>
                </div>

                <div className="flex gap-1.5">
                  <div
                    style={{
                      flex: 1,
                      padding: '5px 8px',
                      border: '1px solid #cbd5e1',
                      borderRadius: '6px',
                      background: '#f8fafc',
                      color: '#334155',
                      fontWeight: 700,
                      fontSize: '11px',
                      textAlign: 'center',
                    }}
                  >
                    Agent Mode: Off
                  </div>
                  <div
                    style={{
                      padding: '5px 8px',
                      border: '1.5px solid #0f172a',
                      borderRadius: '6px',
                      background: '#eef2ff',
                      color: '#3730a3',
                      fontWeight: 700,
                      fontSize: '11px',
                    }}
                  >
                    Setup ▴
                  </div>
                </div>

                {/* Actual Expanded Drawer */}
                <div
                  style={{
                    marginTop: '8px',
                    paddingTop: '8px',
                    borderTop: '1px solid #e2e8f0',
                    fontSize: '10.5px',
                  }}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-slate-600">
                      <strong>Start:</strong> Not set
                    </span>
                    <span className="px-1.5 py-0.5 border border-slate-300 rounded bg-white text-slate-900 font-semibold text-[10px]">
                      Mark Start
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-slate-600">
                      <strong>Doing:</strong>{' '}
                      <span className="text-slate-500 font-medium">Idle</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-slate-600">
                      <strong>End:</strong> Not set
                    </span>
                    <span className="px-1.5 py-0.5 border border-slate-300 rounded bg-white text-slate-900 font-semibold text-[10px]">
                      Mark End
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-slate-600">
                      <strong>No-No:</strong> 0 marked
                    </span>
                    <div className="flex gap-1">
                      <span className="px-1.5 py-0.5 border border-red-700 rounded bg-white text-red-700 font-semibold text-[10px]">
                        + No-No
                      </span>
                      <span className="px-1.5 py-0.5 border border-slate-300 rounded bg-slate-50 text-slate-500 font-semibold text-[10px]">
                        Clear
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <div className="flex-1 text-center py-1 border border-slate-300 rounded bg-slate-50 text-slate-600 font-semibold text-[10px]">
                      Try 100%: Ignore
                    </div>
                    <div className="flex-1 text-center py-1 border border-slate-300 rounded bg-slate-50 text-slate-600 font-semibold text-[10px]">
                      Only Failed: Off
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* STEP 2 — Actual Start Selection Left, Text Right */}
        <section className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
          <div className="lg:col-span-7 lg:order-1 order-2 border border-slate-300 bg-white p-4 sm:p-5 space-y-4">
            {/* Actual Drawer Start Row in active pick state */}
            <div className="border border-slate-200 rounded-lg px-3 py-2 flex items-center justify-between gap-3 font-sans text-[11px] bg-white">
              <span className="text-slate-600">
                <strong className="text-slate-900">Start:</strong>{' '}
                <span className="font-mono text-slate-800">U1 L2 #2 · Pronunciation</span>
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[10px] font-mono text-slate-400">
                  pick mode →
                </span>
                <span
                  style={{
                    padding: '2px 8px',
                    border: '1px solid #059669',
                    borderRadius: '4px',
                    background: '#10b981',
                    color: '#ffffff',
                    fontWeight: 600,
                    fontSize: '10px',
                  }}
                >
                  Click Card...
                </span>
              </div>
            </div>

            {/* Actual Lesson Cards Stack showing Start applied (matches Rosetta Stone vertical menu) */}
            <div className="space-y-2.5 font-sans">
              {/* Sec 1: Already 100% */}
              <div className="border border-slate-200 rounded-lg px-3.5 py-2.5 bg-white opacity-75 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-slate-700">
                    Core Lesson
                  </div>
                  <div className="text-[10px] text-slate-500">100% · Review</div>
                </div>
                <RealCardControls />
              </div>

              {/* Sec 2: Actual Start Marked Card */}
              <div
                className="flex items-center justify-between gap-3"
                style={{
                  borderRadius: '8px',
                  padding: '10px 14px',
                  background: '#ffffff',
                  outline: '2px solid #10b981',
                  outlineOffset: '-2px',
                  boxShadow: 'inset 4px 0 0 #10b981',
                }}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-slate-950">
                    Pronunciation
                  </div>
                  <div className="text-[10px] text-slate-600">In Progress</div>
                </div>
                <RealCardControls
                  activeMode="start"
                  badge={{
                    text: 'START',
                    bg: '#ecfdf5',
                    fg: '#047857',
                    border: '#6ee7b7',
                  }}
                />
              </div>

              {/* Sec 3: Next in range */}
              <div
                className="flex items-center justify-between gap-3"
                style={{
                  borderRadius: '8px',
                  padding: '10px 14px',
                  background: '#ffffff',
                  outline: '2px solid rgba(59,130,246,0.45)',
                  outlineOffset: '-2px',
                }}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-slate-900">
                    Vocabulary
                  </div>
                  <div className="text-[10px] text-slate-600">Start</div>
                </div>
                <RealCardControls
                  badge={{
                    text: 'IN RANGE',
                    bg: '#f0f9ff',
                    fg: '#0369a1',
                    border: '#bae6fd',
                  }}
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 lg:order-2 order-1 space-y-2.5">
            <div className="flex items-center gap-3">
              <span className="w-7 h-7 bg-slate-950 text-white font-mono font-bold text-sm flex items-center justify-center shrink-0 tabular-nums">
                2
              </span>
              <h2 className="text-base font-bold text-slate-950">
                Place the Start Point (<span className="text-emerald-700">S</span>)
              </h2>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed pl-10">
              Choose the first lesson card where the agent should begin. You can set it two ways:
            </p>
            <ul className="text-xs text-slate-600 space-y-1.5 pl-10 list-disc list-outside ml-4">
              <li>
                <strong>From the drawer:</strong> Click <strong>Mark Start</strong>{' '}
                (it switches to <strong>Click Card...</strong>), then click the
                lesson card on the page. Press{' '}
                <kbd className="border border-slate-300 px-1 font-mono text-[11px]">
                  Esc
                </kbd>{' '}
                to cancel pick mode.
              </li>
              <li>
                <strong>Directly on the card:</strong> Click the{' '}
                <strong className="text-emerald-700">S</strong> button in the
                card&apos;s top-right corner. The card gets a green border and{' '}
                <strong>START</strong> tag.
              </li>
            </ul>
          </div>
        </section>

        {/* STEP 3 — Text Left, Actual Cross-Unit End Placement Right */}
        <section className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
          <div className="lg:col-span-5 space-y-2.5">
            <div className="flex items-center gap-3">
              <span className="w-7 h-7 bg-slate-950 text-white font-mono font-bold text-sm flex items-center justify-center shrink-0 tabular-nums">
                3
              </span>
              <h2 className="text-base font-bold text-slate-950">
                Place the End Point (<span className="text-blue-700">E</span>)
              </h2>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed pl-10">
              Stay in the same lesson or browse to any later lesson or Unit, then mark your stopping point.
            </p>
            <ul className="text-xs text-slate-600 space-y-1.5 pl-10 list-disc list-outside ml-4">
              <li>
                Click <strong>Mark End</strong> (turns blue as{' '}
                <strong>Click Card...</strong>) and select your final card, or
                click <strong className="text-blue-700">E</strong> directly on
                that card.
              </li>
              <li>
                The card gets a blue border and <strong>END</strong> tag. The
                agent automatically walks through every lesson and unit from{' '}
                <strong className="text-emerald-700">S</strong> through{' '}
                <strong className="text-blue-700">E</strong> in order, then stops.
              </li>
            </ul>
          </div>

          <div className="lg:col-span-7 border border-slate-300 bg-white p-4 sm:p-5 space-y-4">
            {/* Actual Drawer End Row */}
            <div className="border border-slate-200 rounded-lg px-3 py-2 flex items-center justify-between gap-3 font-sans text-[11px] bg-white">
              <span className="text-slate-600">
                <strong className="text-slate-900">End:</strong>{' '}
                <span className="font-mono text-slate-800">U3 L1 #2 · Grammar</span>
              </span>
              <span
                style={{
                  padding: '2px 8px',
                  border: '1px solid #cbd5e1',
                  borderRadius: '4px',
                  background: '#ffffff',
                  color: '#0f172a',
                  fontWeight: 600,
                  fontSize: '10px',
                }}
              >
                Mark End
              </span>
            </div>

            {/* Cross-unit actual card flow */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 font-sans">
              {/* Unit 1 Start */}
              <div className="flex-1 min-w-0 border border-slate-300 rounded-lg p-3 space-y-2">
                <div className="text-[10px] font-mono font-semibold text-slate-500">
                  UNIT 1 · LESSON 2
                </div>
                <div
                  style={{
                    borderRadius: '6px',
                    padding: '8px 10px',
                    background: '#ffffff',
                    outline: '2px solid #10b981',
                    outlineOffset: '-2px',
                    boxShadow: 'inset 4px 0 0 #10b981',
                  }}
                >
                  <div className="flex justify-end mb-1.5">
                    <RealCardControls
                      activeMode="start"
                      badge={{
                        text: 'START',
                        bg: '#ecfdf5',
                        fg: '#047857',
                        border: '#6ee7b7',
                      }}
                    />
                  </div>
                  <div className="text-[11px] font-bold text-slate-950">
                    Pronunciation
                  </div>
                </div>
              </div>

              <div className="flex sm:flex-col items-center justify-center gap-1 shrink-0 py-1">
                <ArrowRight className="w-4 h-4 text-slate-900 rotate-90 sm:rotate-0" aria-hidden="true" />
                <span className="text-[9px] font-mono text-slate-500">IN ORDER</span>
              </div>

              {/* Unit 3 End */}
              <div className="flex-1 min-w-0 border border-slate-300 rounded-lg p-3 space-y-2">
                <div className="text-[10px] font-mono font-semibold text-slate-500">
                  UNIT 3 · LESSON 1
                </div>
                <div
                  style={{
                    borderRadius: '6px',
                    padding: '8px 10px',
                    background: '#ffffff',
                    outline: '2px solid #2563eb',
                    outlineOffset: '-2px',
                    boxShadow: 'inset -4px 0 0 #2563eb',
                  }}
                >
                  <div className="flex justify-end mb-1.5">
                    <RealCardControls
                      activeMode="end"
                      badge={{
                        text: 'END',
                        bg: '#eff6ff',
                        fg: '#1d4ed8',
                        border: '#93c5fd',
                      }}
                    />
                  </div>
                  <div className="text-[11px] font-bold text-slate-950">
                    Grammar
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* STEP 4 — Actual No-No Cards + Drawer Filters Left, Text Right */}
        <section className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
          <div className="lg:col-span-7 lg:order-1 order-2 border border-slate-300 bg-white p-4 sm:p-5 space-y-4">
            {/* Card hop over actual No-No card */}
            <div>
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 mb-2">
                <span>CARDS IN RANGE</span>
                <span>AGENT SKIPS ✕ CARD</span>
              </div>
              <div className="space-y-2.5 font-sans">
                <div
                  className="flex items-center justify-between gap-3"
                  style={{
                    borderRadius: '8px',
                    padding: '9px 12px',
                    background: '#ffffff',
                    outline: '2px solid rgba(59,130,246,0.45)',
                    outlineOffset: '-2px',
                  }}
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-slate-900">
                      Section 1 · Vocabulary
                    </div>
                    <div className="text-[10px] text-slate-500">Runs normally</div>
                  </div>
                  <RealCardControls
                    badge={{
                      text: 'IN RANGE',
                      bg: '#f0f9ff',
                      fg: '#0369a1',
                      border: '#bae6fd',
                    }}
                  />
                </div>

                {/* Actual No-No red-outlined card */}
                <div
                  className="flex items-center justify-between gap-3"
                  style={{
                    borderRadius: '8px',
                    padding: '9px 12px',
                    background: 'rgba(254,226,226,0.35)',
                    outline: '2px solid #ef4444',
                    outlineOffset: '-2px',
                  }}
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-red-900">
                      Section 2 · Listening
                    </div>
                    <div className="text-[10px] text-red-700">Ignored by agent</div>
                  </div>
                  <RealCardControls
                    activeMode="nono"
                    badge={{
                      text: 'NO-NO',
                      bg: '#fef2f2',
                      fg: '#b91c1c',
                      border: '#fca5a5',
                    }}
                  />
                </div>

                <div
                  className="flex items-center justify-between gap-3"
                  style={{
                    borderRadius: '8px',
                    padding: '9px 12px',
                    background: '#ffffff',
                    outline: '2px solid rgba(59,130,246,0.45)',
                    outlineOffset: '-2px',
                  }}
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-slate-900">
                      Section 3 · Speaking
                    </div>
                    <div className="text-[10px] text-slate-500">Resumes here</div>
                  </div>
                  <RealCardControls
                    badge={{
                      text: 'IN RANGE',
                      bg: '#f0f9ff',
                      fg: '#0369a1',
                      border: '#bae6fd',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Actual Drawer Ignore + Filter buttons */}
            <div className="border-t border-slate-200 pt-3 font-sans text-[11px] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">
                  <strong>No-No:</strong> 1 marked
                </span>
                <div className="flex gap-1.5">
                  <span
                    style={{
                      padding: '2px 8px',
                      border: '1px solid #b91c1c',
                      borderRadius: '4px',
                      background: '#ffffff',
                      color: '#b91c1c',
                      fontWeight: 600,
                      fontSize: '10px',
                    }}
                  >
                    + No-No
                  </span>
                  <span
                    style={{
                      padding: '2px 8px',
                      border: '1px solid #dc2626',
                      borderRadius: '4px',
                      background: '#ef4444',
                      color: '#ffffff',
                      fontWeight: 600,
                      fontSize: '10px',
                    }}
                  >
                    Done No-No
                  </span>
                  <span
                    style={{
                      padding: '2px 7px',
                      border: '1px solid #cbd5e1',
                      borderRadius: '4px',
                      background: '#f8fafc',
                      color: '#475569',
                      fontWeight: 600,
                      fontSize: '10px',
                    }}
                  >
                    Clear
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="border border-slate-300 rounded px-2 py-1 text-center bg-slate-50 text-slate-700 font-semibold text-[10px]">
                  Try 100%: Ignore <span className="text-slate-400">↔ Redo</span>
                </div>
                <div className="border border-slate-300 rounded px-2 py-1 text-center bg-slate-50 text-slate-700 font-semibold text-[10px]">
                  Only Failed: Off <span className="text-slate-400">↔ On</span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 lg:order-2 order-1 space-y-2.5">
            <div className="flex items-center gap-3">
              <span className="w-7 h-7 bg-slate-950 text-white font-mono font-bold text-sm flex items-center justify-center shrink-0 tabular-nums">
                4
              </span>
              <h2 className="text-base font-bold text-slate-950">
                Ignore Buttons &amp; Filter Toggles (Optional)
              </h2>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed pl-10">
              Skip individual cards or narrow which sections the agent enters before starting:
            </p>
            <ul className="text-xs text-slate-600 space-y-1.5 pl-10 list-disc list-outside ml-4">
              <li>
                <strong className="text-red-700">+ No-No / ✕</strong>: Click{' '}
                <strong>+ No-No</strong> to click multiple cards to skip (click{' '}
                <strong>Done No-No</strong> when finished), or toggle{' '}
                <strong className="text-red-700">✕</strong> directly on any card.
                Click again to un-ignore it.
              </li>
              <li>
                <strong>Try 100%: Ignore / Redo</strong>: Defaults to{' '}
                <strong>Ignore</strong> (skips passed cards that say{' '}
                <em>Try for 100%</em>). Switch to <strong>Redo</strong> to replay
                them up to 100%.
              </li>
              <li>
                <strong>Only Failed: Off / On</strong>: Turn <strong>On</strong>{' '}
                to skip everything except <em>Failed / Try Again</em> cards in
                your <span className="font-semibold text-emerald-700">S</span>–
                <span className="font-semibold text-blue-700">E</span> range.
              </li>
              <li>
                <strong>Clear</strong>: Wipes Start, End, and all No-No ignore
                marks at once. (<strong>100%</strong> and <strong>Review</strong>{' '}
                cards are always skipped.)
              </li>
            </ul>
          </div>
        </section>

        {/* STEP 5 — Text Left, Actual Agent Running Controls Right */}
        <section className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
          <div className="lg:col-span-5 space-y-2.5">
            <div className="flex items-center gap-3">
              <span className="w-7 h-7 bg-slate-950 text-white font-mono font-bold text-sm flex items-center justify-center shrink-0 tabular-nums">
                5
              </span>
              <h2 className="text-base font-bold text-slate-950">
                Start (or Pause) the Agent
              </h2>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed pl-10">
              Click <strong className="font-semibold text-slate-950">Agent Mode: Off</strong> on
              the HUD. It turns green as{' '}
              <strong className="text-emerald-700">Agent Mode: Running</strong>{' '}
              and starts working through your range.
            </p>
            <ul className="text-xs text-slate-600 space-y-1.5 pl-10 list-disc list-outside ml-4">
              <li>
                <strong>Inside each section:</strong> Retries failed red circles
                (<span className="font-semibold text-red-700">×</span>) first,
                finishes remaining steps, and skips past already-green circles (
                <span className="font-semibold text-emerald-700">✓</span>).
              </li>
              <li>
                <strong>Between sections:</strong> Automatically clicks{' '}
                <strong>Home</strong>, <strong>Show Menu</strong>,{' '}
                <strong>Unit</strong>, and <strong>Lesson</strong> until{' '}
                <strong className="text-blue-700">E</strong> completes.
              </li>
              <li>
                <strong>Pause anytime:</strong> Click{' '}
                <strong>Agent Mode: Running</strong> again to stop right away.
                Your Start, End, and No-No marks remain saved.
              </li>
            </ul>
          </div>

          <div className="lg:col-span-7 border border-slate-300 bg-white p-4 sm:p-5 space-y-4">
            {/* Actual Agent Mode Off -> Running switch */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 font-sans">
              <div
                style={{
                  flex: 1,
                  padding: '7px 10px',
                  border: '1px solid #cbd5e1',
                  borderRadius: '6px',
                  background: '#f8fafc',
                  color: '#334155',
                  fontWeight: 700,
                  fontSize: '11.5px',
                  textAlign: 'center',
                }}
              >
                Agent Mode: Off
              </div>
              <ArrowRight
                className="w-4 h-4 text-slate-900 shrink-0 self-center rotate-90 sm:rotate-0"
                aria-hidden="true"
              />
              <div
                style={{
                  flex: 1,
                  padding: '7px 10px',
                  border: '1px solid #047857',
                  borderRadius: '6px',
                  background: '#059669',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '11.5px',
                  textAlign: 'center',
                }}
              >
                Agent Mode: Running
              </div>
            </div>

            {/* Live HUD readout + circle sequence */}
            <div className="border border-slate-200 rounded-lg p-3 space-y-3 font-sans">
              <div className="text-[11px] text-slate-700 font-mono truncate">
                Agent: Entering U1 L2 #2 (Pronunciation)
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <span className="text-[10px] font-mono font-bold text-slate-600">
                  CIRCLE ORDER:
                </span>
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center justify-center">
                    ✓
                  </span>
                  <span className="w-6 h-6 rounded-full bg-red-600 text-white text-[11px] font-bold inline-flex items-center justify-center">
                    ×
                  </span>
                  <span className="w-6 h-6 rounded-full border border-slate-900 text-slate-900 text-[10px] font-bold inline-flex items-center justify-center">
                    3
                  </span>
                  <span className="w-6 h-6 rounded-full border border-slate-300 text-slate-500 text-[10px] inline-flex items-center justify-center">
                    4
                  </span>
                  <span className="text-[11px] text-slate-600">
                    Fixes × first, then remaining circles
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 text-[10px] font-semibold text-slate-700">
                <span className="font-mono font-bold text-slate-500 mr-1">
                  ON FINISH:
                </span>
                <span className="border border-slate-300 rounded px-2 py-0.5 bg-slate-50">
                  Home
                </span>
                <span className="text-slate-400">→</span>
                <span className="border border-slate-300 rounded px-2 py-0.5 bg-slate-50">
                  Show Menu
                </span>
                <span className="text-slate-400">→</span>
                <span className="border border-slate-300 rounded px-2 py-0.5 bg-slate-50">
                  Unit / Lesson
                </span>
                <span className="text-slate-400">→</span>
                <span className="border border-slate-900 rounded px-2 py-0.5 bg-slate-950 text-white">
                  Stops after E
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Quick Reference */}
      <footer className="border-t-2 border-slate-950 pt-4 mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
        <div>
          <strong className="text-slate-950">Quick Reset:</strong> Open{' '}
          <strong>Setup ▾</strong> → click <strong>Clear</strong> to wipe Start,
          End, and all No-No marks before starting a new range.
        </div>
        <div className="font-mono text-slate-500 shrink-0">
          Press Esc to exit card pick mode
        </div>
      </footer>
    </div>
  );
}
