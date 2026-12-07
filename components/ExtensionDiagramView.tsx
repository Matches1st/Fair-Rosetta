'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Eye, Layers, Power } from 'lucide-react';

interface CalloutDef {
  id: string;
  num: string;
  side: 'left' | 'right';
  title: string;
  description: string;
  purpose: string;
  ax: number;
  ay: number;
  by: number;
}

// Stage coordinate space: 1220 x 820
// Center HUD: left = 451, width = 318 (right = 769), top = 148
const STAGE_W = 1220;
const STAGE_H = 820;
const LEFT_SHELF_X = 304;
const RIGHT_SHELF_X = 916;
const TAN_60 = Math.sqrt(3);

const CALLOUTS: CalloutDef[] = [
  // LEFT SIDE (8 HUD controls + 2 companion specimens, strictly ordered top-to-bottom)
  {
    id: 'header',
    num: '01',
    side: 'left',
    title: 'Drag Handle & Reset (⋮⋮ / ↺)',
    description: 'Drag the panel anywhere on Rosetta Stone. Double-click or hit ↺ to snap back.',
    purpose: 'Moves the panel out of the way of lesson photos.',
    ax: 465,
    ay: 171,
    by: 46,
  },
  {
    id: 'status',
    num: '02',
    side: 'left',
    title: 'Live Status Readout',
    description: 'Shows what Fair Rosetta is doing right now (waiting, speaking, typing, or hopping).',
    purpose: 'Lets you see active phrases and Agent steps at a glance.',
    ax: 460,
    ay: 197,
    by: 122,
  },
  {
    id: 'start-auto',
    num: '03',
    side: 'left',
    title: 'Start Auto / Pause Auto',
    description: 'Main switch that turns automated speaking, listening, and clicking on or off.',
    purpose: 'Runs speaking tasks hands-free using the virtual mic stream.',
    ax: 465,
    ay: 230,
    by: 198,
  },
  {
    id: 'auto-select',
    num: '04',
    side: 'left',
    title: 'Auto Select: Off / On',
    description: 'Picks the matching answer card on multiple-choice and picture-match screens.',
    purpose: 'Completes listening and reading cards without manual clicking.',
    ax: 465,
    ay: 266,
    by: 274,
  },
  {
    id: 'rosetta-pauses',
    num: '05',
    side: 'left',
    title: 'Rosetta Pauses: Off / On',
    description: 'When Off (green), blocks Rosetta Stone from pausing when you switch tabs or windows.',
    purpose: 'Keeps lessons running smoothly in the background while you multitask.',
    ax: 465,
    ay: 300,
    by: 350,
  },
  {
    id: 'agent-mode',
    num: '06',
    side: 'left',
    title: 'Agent Mode: Off / Running',
    description: 'Starts autonomous traversal from your Start section through your End section in order.',
    purpose: 'Handles section hopping, redoing missed red circles, and skipping 100% lessons.',
    ax: 465,
    ay: 334,
    by: 426,
  },
  {
    id: 'try-100',
    num: '07',
    side: 'left',
    title: 'Try 100%: Ignore / Redo',
    description: 'Ignore skips sections marked "Try for 100%". Redo replays them to reach a full 100%.',
    purpose: 'Controls whether partially finished lessons get re-attempted.',
    ax: 465,
    ay: 483,
    by: 502,
  },
  {
    id: 'shut-down',
    num: '08',
    side: 'left',
    title: 'Shut Down Extension',
    description: 'Disables every hook on Rosetta Stone while keeping the HUD visible to turn it back on.',
    purpose: 'Lets you use Rosetta Stone completely untouched without uninstalling.',
    ax: 465,
    ay: 546,
    by: 578,
  },
  {
    id: 'card-badges',
    num: '09',
    side: 'left',
    title: 'Card Corner Badges (S / E / ✕)',
    description: 'Hover stamps on Rosetta Stone course cards to set Start (S), End (E), or No-No (✕).',
    purpose: 'Marks your Agent Mode route directly on the lesson menu.',
    ax: 465,
    ay: 622,
    by: 656,
  },
  {
    id: 'collapsed-logo',
    num: '10',
    side: 'left',
    title: 'Collapsed Logo Square (46×46)',
    description: 'Result of pressing −: shrinks the HUD into a draggable square icon; click to reopen.',
    purpose: 'Tucks the panel out of sight while keeping Fair Rosetta one click away.',
    ax: 468,
    ay: 704,
    by: 736,
  },

  // RIGHT SIDE (10 controls strictly ordered top-to-bottom)
  {
    id: 'mic-status',
    num: '11',
    side: 'right',
    title: 'Mic Stream Indicator',
    description: 'Shows "Real Mic: Active" when paused or "Virtual Mic: Live" while Fair Rosetta speaks.',
    purpose: 'Confirms Rosetta Stone is receiving clean virtual audio instead of room noise.',
    ax: 702,
    ay: 168,
    by: 46,
  },
  {
    id: 'minimize-hud',
    num: '12',
    side: 'right',
    title: 'Minimize Button (−)',
    description: 'Collapses the entire panel into the compact rounded-square Fair Rosetta logo icon.',
    purpose: 'Frees up screen space during manual review without turning off automation.',
    ax: 752,
    ay: 171,
    by: 120,
  },
  {
    id: 'speak-now',
    num: '13',
    side: 'right',
    title: 'Speak Now',
    description: 'Immediately speaks the current prompt once on demand, even while Auto is paused.',
    purpose: 'Handy for triggering a single stubborn speaking card manually.',
    ax: 755,
    ay: 230,
    by: 194,
  },
  {
    id: 'auto-type',
    num: '14',
    side: 'right',
    title: 'Auto Type: On / Off',
    description: 'Rapidly types and submits answers on keyboard-spelling exercises.',
    purpose: 'Finishes typing screens accurately without manual keyboard input.',
    ax: 755,
    ay: 266,
    by: 268,
  },
  {
    id: 'alerts',
    num: '15',
    side: 'right',
    title: 'Alerts: On / Off',
    description: 'Plays a soft chime and sends a browser notification whenever a section finishes.',
    purpose: 'Alerts you the moment an exercise or Agent queue wraps up.',
    ax: 755,
    ay: 300,
    by: 342,
  },
  {
    id: 'setup-toggle',
    num: '16',
    side: 'right',
    title: 'Setup ▾ / ▴ Drawer',
    description: 'Opens Agent controls upward from the bottom edge so it never clips off your screen.',
    purpose: 'Reveals Start, End, No-No, Clear, and filter switches when needed.',
    ax: 755,
    ay: 334,
    by: 416,
  },
  {
    id: 'mark-start',
    num: '17',
    side: 'right',
    title: 'Mark Start (S)',
    description: 'Arms picker mode so the next lesson card you click becomes Agent Mode’s starting point.',
    purpose: 'Sets the exact unit, lesson, and section where automation begins.',
    ax: 755,
    ay: 374,
    by: 492,
  },
  {
    id: 'mark-end',
    num: '18',
    side: 'right',
    title: 'Mark End (E)',
    description: 'Arms picker mode to choose the final stopping section — even in a later unit.',
    purpose: 'Defines the finish line across lessons and units.',
    ax: 755,
    ay: 426,
    by: 568,
  },
  {
    id: 'nono-clear',
    num: '19',
    side: 'right',
    title: '+ No-No & Clear',
    description: '+ No-No lets you block specific cards with ✕; Clear wipes Start, End, and all No-No marks.',
    purpose: 'Protects sections you want Agent Mode to skip completely.',
    ax: 755,
    ay: 452,
    by: 644,
  },
  {
    id: 'only-failed',
    num: '20',
    side: 'right',
    title: 'Only Failed: Off / On',
    description: 'Skips passed and untouched cards in your range, redoing only Failed sections.',
    purpose: 'Fast cleanup pass when you only want to fix failed exercises.',
    ax: 755,
    ay: 483,
    by: 720,
  },
];

function computeLeaderPath(c: CalloutDef): {
  bx: number;
  sx: number;
  points: string;
} {
  const dy = c.by - c.ay;
  const dx = Math.abs(dy) / TAN_60;
  const bx = c.side === 'left' ? c.ax - dx : c.ax + dx;
  const sx = c.side === 'left' ? LEFT_SHELF_X : RIGHT_SHELF_X;
  const points = `${c.ax},${c.ay} ${bx.toFixed(1)},${c.by} ${sx},${c.by}`;
  return { bx, sx, points };
}

export default function ExtensionDiagramView() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showAllLines, setShowAllLines] = useState(true);

  const leftCallouts = CALLOUTS.filter((c) => c.side === 'left');
  const rightCallouts = CALLOUTS.filter((c) => c.side === 'right');

  const btnRing = (id: string) =>
    activeId === id
      ? 'ring-2 ring-blue-600 ring-offset-1 shadow-xs'
      : 'hover:ring-1 hover:ring-blue-400';

  return (
    <div className="space-y-6">
      {/* Textbook Figure Header */}
      <div className="bg-white border border-slate-200 rounded-xl px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-slate-500">
            Figure 1.1 · Extension Interface Anatomy
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 mt-0.5">
            Fair Rosetta HUD Reference Diagram
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Every control from the Fair Rosetta floating panel shown at actual layout proportions. Hover or click any button or label to highlight its pointer line.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowAllLines((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <Eye className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            <span>{showAllLines ? 'All Lines Visible' : 'Highlight Only'}</span>
          </button>
        </div>
      </div>

      {/* Desktop Textbook Plate (Scrollable horizontally on <1100px, exact scale on desktop) */}
      <div className="bg-white border border-slate-300 rounded-xl overflow-x-auto">
        <div
          className="relative mx-auto select-none bg-[#fdfdfb]"
          style={{ width: `${STAGE_W}px`, height: `${STAGE_H}px` }}
        >
          {/* Subtle textbook plate border + grid corner ticks */}
          <div
            aria-hidden="true"
            className="absolute inset-3 border border-slate-200 pointer-events-none"
          />
          <div className="absolute top-5 left-6 text-[11px] font-mono text-slate-400 tracking-wide">
            PLATE A — FLOATING CONTROL PANEL (EXPANDED)
          </div>
          <div className="absolute top-5 right-6 text-[11px] font-mono text-slate-400">
            SCALE 1:1 · 60° CALLOUT LEADERS
          </div>

          {/* EXACT FAIR ROSETTA HUD REPLICA (Centered at left: 451, top: 148, width: 318) */}
          <div
            style={{
              position: 'absolute',
              left: '451px',
              top: '148px',
              width: '318px',
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: '10px',
              boxShadow: '0 10px 25px rgba(15,23,42,0.12)',
              padding: '12px',
              fontFamily: 'system-ui, sans-serif',
              fontSize: '12px',
              color: '#0f172a',
              zIndex: 10,
            }}
          >
            {/* Header Row (y ~ 160..182, center 171) */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                height: '22px',
                marginBottom: '6px',
              }}
            >
              <button
                type="button"
                onMouseEnter={() => setActiveId('header')}
                onClick={() => setActiveId(activeId === 'header' ? null : 'header')}
                className={`inline-flex items-center gap-[5px] rounded px-1 -ml-1 transition-all cursor-pointer ${btnRing('header')}`}
              >
                <span style={{ color: '#94a3b8', fontSize: '12px', letterSpacing: '-1px' }}>
                  ⋮⋮
                </span>
                <Image
                  src="/assets/aistudio/Fair_Rosetta_Logo_116e3662.png"
                  alt="Fair Rosetta icon"
                  width={16}
                  height={16}
                  referrerPolicy="no-referrer"
                  className="w-4 h-4 rounded-full object-cover shrink-0"
                />
                <strong style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                  Fair Rosetta
                </strong>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '18px',
                    height: '18px',
                    border: '1px solid #cbd5e1',
                    borderRadius: '4px',
                    background: '#f8fafc',
                    color: '#475569',
                    fontSize: '11px',
                    lineHeight: 1,
                  }}
                >
                  ↺
                </span>
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0 }}>
                <button
                  type="button"
                  onMouseEnter={() => setActiveId('mic-status')}
                  onClick={() =>
                    setActiveId(activeId === 'mic-status' ? null : 'mic-status')
                  }
                  className={`rounded px-1 text-[10.5px] text-slate-600 transition-all cursor-pointer whitespace-nowrap ${btnRing('mic-status')}`}
                >
                  Real Mic: Active
                </button>
                <button
                  type="button"
                  onMouseEnter={() => setActiveId('minimize-hud')}
                  onClick={() =>
                    setActiveId(activeId === 'minimize-hud' ? null : 'minimize-hud')
                  }
                  title="Collapse Fair Rosetta to logo icon"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '20px',
                    height: '20px',
                    padding: 0,
                    border: '1px solid #cbd5e1',
                    borderRadius: '5px',
                    background: '#f8fafc',
                    color: '#334155',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: 700,
                    lineHeight: 1,
                    flexShrink: 0,
                  }}
                  className={`transition-all ${btnRing('minimize-hud')}`}
                >
                  −
                </button>
              </div>
            </div>

            {/* Status Readout (y ~ 188..206, center 197) */}
            <button
              type="button"
              onMouseEnter={() => setActiveId('status')}
              onClick={() => setActiveId(activeId === 'status' ? null : 'status')}
              style={{
                display: 'block',
                width: '100%',
                textAlign: 'left',
                height: '18px',
                marginBottom: '8px',
                color: '#334155',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
              className={`rounded px-1 -mx-1 transition-all cursor-pointer ${btnRing('status')}`}
            >
              Waiting for voice prompt
            </button>

            {/* Primary Row: Start Auto + Speak Now (y ~ 214..246, center 230) */}
            <div style={{ display: 'flex', gap: '6px', marginBottom: '6px', height: '30px' }}>
              <button
                type="button"
                onMouseEnter={() => setActiveId('start-auto')}
                onClick={() =>
                  setActiveId(activeId === 'start-auto' ? null : 'start-auto')
                }
                style={{
                  flex: 1,
                  padding: '6px 10px',
                  border: 'none',
                  borderRadius: '6px',
                  background: '#2563eb',
                  color: '#ffffff',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '12px',
                }}
                className={`transition-all ${btnRing('start-auto')}`}
              >
                Start Auto
              </button>
              <button
                type="button"
                onMouseEnter={() => setActiveId('speak-now')}
                onClick={() =>
                  setActiveId(activeId === 'speak-now' ? null : 'speak-now')
                }
                style={{
                  padding: '6px 10px',
                  border: '1px solid #cbd5e1',
                  borderRadius: '6px',
                  background: '#f8fafc',
                  color: '#0f172a',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '12px',
                }}
                className={`transition-all ${btnRing('speak-now')}`}
              >
                Speak Now
              </button>
            </div>

            {/* Toggle Row 1: Auto Select + Auto Type (y ~ 252..280, center 266) */}
            <div style={{ display: 'flex', gap: '6px', marginBottom: '6px', height: '28px' }}>
              <button
                type="button"
                onMouseEnter={() => setActiveId('auto-select')}
                onClick={() =>
                  setActiveId(activeId === 'auto-select' ? null : 'auto-select')
                }
                style={{
                  flex: 1,
                  padding: '5px 6px',
                  border: '1px solid #cbd5e1',
                  borderRadius: '6px',
                  background: '#f8fafc',
                  color: '#475569',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '11px',
                  whiteSpace: 'nowrap',
                }}
                className={`transition-all ${btnRing('auto-select')}`}
              >
                Auto Select: Off
              </button>
              <button
                type="button"
                onMouseEnter={() => setActiveId('auto-type')}
                onClick={() =>
                  setActiveId(activeId === 'auto-type' ? null : 'auto-type')
                }
                style={{
                  flex: 1,
                  padding: '5px 6px',
                  border: '1px solid #93c5fd',
                  borderRadius: '6px',
                  background: '#eff6ff',
                  color: '#1d4ed8',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '11px',
                  whiteSpace: 'nowrap',
                }}
                className={`transition-all ${btnRing('auto-type')}`}
              >
                Auto Type: On
              </button>
            </div>

            {/* Toggle Row 2: Rosetta Pauses + Alerts (y ~ 286..314, center 300) */}
            <div style={{ display: 'flex', gap: '6px', marginBottom: '6px', height: '28px' }}>
              <button
                type="button"
                onMouseEnter={() => setActiveId('rosetta-pauses')}
                onClick={() =>
                  setActiveId(
                    activeId === 'rosetta-pauses' ? null : 'rosetta-pauses'
                  )
                }
                style={{
                  flex: 1,
                  padding: '5px 6px',
                  border: '1px solid #a7f3d0',
                  borderRadius: '6px',
                  background: '#ecfdf5',
                  color: '#065f46',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '11px',
                  whiteSpace: 'nowrap',
                }}
                className={`transition-all ${btnRing('rosetta-pauses')}`}
              >
                Rosetta Pauses: Off
              </button>
              <button
                type="button"
                onMouseEnter={() => setActiveId('alerts')}
                onClick={() => setActiveId(activeId === 'alerts' ? null : 'alerts')}
                style={{
                  flex: 1,
                  padding: '5px 6px',
                  border: '1px solid #a7f3d0',
                  borderRadius: '6px',
                  background: '#ecfdf5',
                  color: '#065f46',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '11px',
                  whiteSpace: 'nowrap',
                }}
                className={`transition-all ${btnRing('alerts')}`}
              >
                Alerts: On
              </button>
            </div>

            {/* Agent Mode + Setup Row (y ~ 320..348, center 334) */}
            <div style={{ display: 'flex', gap: '6px', height: '28px' }}>
              <button
                type="button"
                onMouseEnter={() => setActiveId('agent-mode')}
                onClick={() =>
                  setActiveId(activeId === 'agent-mode' ? null : 'agent-mode')
                }
                style={{
                  flex: 1,
                  padding: '5px 8px',
                  border: '1px solid #cbd5e1',
                  borderRadius: '6px',
                  background: '#f8fafc',
                  color: '#334155',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: '11px',
                  whiteSpace: 'nowrap',
                }}
                className={`transition-all ${btnRing('agent-mode')}`}
              >
                Agent Mode: Off
              </button>
              <button
                type="button"
                onMouseEnter={() => setActiveId('setup-toggle')}
                onClick={() =>
                  setActiveId(activeId === 'setup-toggle' ? null : 'setup-toggle')
                }
                style={{
                  padding: '5px 8px',
                  border: '1px solid #a5b4fc',
                  borderRadius: '6px',
                  background: '#eef2ff',
                  color: '#3730a3',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '11px',
                  whiteSpace: 'nowrap',
                }}
                className={`transition-all ${btnRing('setup-toggle')}`}
              >
                Setup ▴
              </button>
            </div>

            {/* Expanded Agent Drawer */}
            <div
              style={{
                marginTop: '8px',
                paddingTop: '8px',
                borderTop: '1px solid #e2e8f0',
                fontSize: '11px',
              }}
            >
              {/* Start Row (y ~ 369..390) */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '6px',
                  height: '22px',
                  marginBottom: '4px',
                }}
              >
                <span style={{ color: '#475569', whiteSpace: 'nowrap' }}>
                  <strong>Start:</strong> Not set
                </span>
                <button
                  type="button"
                  onMouseEnter={() => setActiveId('mark-start')}
                  onClick={() =>
                    setActiveId(activeId === 'mark-start' ? null : 'mark-start')
                  }
                  style={{
                    padding: '2px 7px',
                    border: '1px solid #cbd5e1',
                    borderRadius: '4px',
                    background: '#ffffff',
                    color: '#0f172a',
                    cursor: 'pointer',
                    fontWeight: 600,
                    fontSize: '10px',
                    whiteSpace: 'nowrap',
                  }}
                  className={`transition-all ${btnRing('mark-start')}`}
                >
                  Mark Start
                </button>
              </div>

              {/* Doing Row (y ~ 395..416) */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '6px',
                  height: '22px',
                  marginBottom: '4px',
                }}
              >
                <span style={{ color: '#475569', whiteSpace: 'nowrap' }}>
                  <strong>Doing:</strong>{' '}
                  <span style={{ color: '#64748b', fontWeight: 500 }}>Idle</span>
                </span>
              </div>

              {/* End Row (y ~ 421..442) */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '6px',
                  height: '22px',
                  marginBottom: '4px',
                }}
              >
                <span style={{ color: '#475569', whiteSpace: 'nowrap' }}>
                  <strong>End:</strong> Not set
                </span>
                <button
                  type="button"
                  onMouseEnter={() => setActiveId('mark-end')}
                  onClick={() =>
                    setActiveId(activeId === 'mark-end' ? null : 'mark-end')
                  }
                  style={{
                    padding: '2px 7px',
                    border: '1px solid #cbd5e1',
                    borderRadius: '4px',
                    background: '#ffffff',
                    color: '#0f172a',
                    cursor: 'pointer',
                    fontWeight: 600,
                    fontSize: '10px',
                    whiteSpace: 'nowrap',
                  }}
                  className={`transition-all ${btnRing('mark-end')}`}
                >
                  Mark End
                </button>
              </div>

              {/* No-No + Clear Row (y ~ 421..442) */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '6px',
                  height: '22px',
                  marginBottom: '6px',
                }}
              >
                <span style={{ color: '#475569', whiteSpace: 'nowrap' }}>
                  <strong>No-No:</strong> 0 marked
                </span>
                <div
                  onMouseEnter={() => setActiveId('nono-clear')}
                  onClick={() =>
                    setActiveId(activeId === 'nono-clear' ? null : 'nono-clear')
                  }
                  style={{ display: 'flex', gap: '4px' }}
                  className={`rounded transition-all cursor-pointer ${btnRing('nono-clear')}`}
                >
                  <span
                    style={{
                      padding: '2px 7px',
                      border: '1px solid #b91c1c',
                      borderRadius: '4px',
                      background: '#ffffff',
                      color: '#b91c1c',
                      fontWeight: 600,
                      fontSize: '10px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    + No-No
                  </span>
                  <span
                    style={{
                      padding: '2px 6px',
                      border: '1px solid #cbd5e1',
                      borderRadius: '4px',
                      background: '#f8fafc',
                      color: '#475569',
                      fontWeight: 600,
                      fontSize: '10px',
                      opacity: 0.7,
                    }}
                  >
                    Clear
                  </span>
                </div>
              </div>

              {/* Filter Switches Row (y ~ 449..475) */}
              <div
                style={{
                  display: 'flex',
                  gap: '6px',
                  height: '26px',
                  marginBottom: '5px',
                }}
              >
                <button
                  type="button"
                  onMouseEnter={() => setActiveId('try-100')}
                  onClick={() =>
                    setActiveId(activeId === 'try-100' ? null : 'try-100')
                  }
                  style={{
                    flex: 1,
                    padding: '4px 5px',
                    border: '1px solid #cbd5e1',
                    borderRadius: '5px',
                    background: '#f8fafc',
                    color: '#475569',
                    cursor: 'pointer',
                    fontWeight: 600,
                    fontSize: '10px',
                    whiteSpace: 'nowrap',
                  }}
                  className={`transition-all ${btnRing('try-100')}`}
                >
                  Try 100%: Ignore
                </button>
                <button
                  type="button"
                  onMouseEnter={() => setActiveId('only-failed')}
                  onClick={() =>
                    setActiveId(activeId === 'only-failed' ? null : 'only-failed')
                  }
                  style={{
                    flex: 1,
                    padding: '4px 5px',
                    border: '1px solid #cbd5e1',
                    borderRadius: '5px',
                    background: '#f8fafc',
                    color: '#475569',
                    cursor: 'pointer',
                    fontWeight: 600,
                    fontSize: '10px',
                    whiteSpace: 'nowrap',
                  }}
                  className={`transition-all ${btnRing('only-failed')}`}
                >
                  Only Failed: Off
                </button>
              </div>

              <div
                style={{
                  fontSize: '10px',
                  color: '#64748b',
                  lineHeight: 1.3,
                }}
              >
                100% &amp; completed Review sections are skipped. Use S / E / ✕ badges directly on cards.
              </div>
            </div>

            {/* Shut Down Extension Row (y ~ 506..534, center 520) */}
            <div style={{ marginTop: '6px' }}>
              <button
                type="button"
                onMouseEnter={() => setActiveId('shut-down')}
                onClick={() =>
                  setActiveId(activeId === 'shut-down' ? null : 'shut-down')
                }
                style={{
                  width: '100%',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '5px 8px',
                  border: '1px solid #cbd5e1',
                  borderRadius: '6px',
                  background: '#f8fafc',
                  color: '#475569',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '11px',
                  whiteSpace: 'nowrap',
                  height: '28px',
                }}
                className={`transition-all ${btnRing('shut-down')}`}
              >
                <Power className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>Shut Down Extension</span>
              </button>
            </div>
          </div>

          {/* MINI LESSON CARD SPECIMEN FOR S / E / X BADGES (top: 590, left: 451, width: 318) */}
          <div
            onMouseEnter={() => setActiveId('card-badges')}
            onClick={() =>
              setActiveId(activeId === 'card-badges' ? null : 'card-badges')
            }
            style={{
              position: 'absolute',
              left: '451px',
              top: '590px',
              width: '318px',
              zIndex: 10,
            }}
            className={`bg-white border border-slate-300 rounded-lg p-3 cursor-pointer transition-all ${btnRing('card-badges')}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] font-mono text-slate-400">
                  COURSE CARD OVERLAY
                </div>
                <div className="text-xs font-semibold text-slate-900 mt-0.5">
                  Unit 1 · Lesson 2 · Pronunciation
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <span className="w-6 h-6 rounded bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center justify-center">
                  S
                </span>
                <span className="w-6 h-6 rounded bg-blue-600 text-white text-[11px] font-bold inline-flex items-center justify-center">
                  E
                </span>
                <span className="w-6 h-6 rounded bg-red-600 text-white text-[11px] font-bold inline-flex items-center justify-center">
                  ✕
                </span>
              </div>
            </div>
          </div>

          {/* COLLAPSED SQUARE LOGO SPECIMEN (Result of clicking −, top: 670, left: 451, width: 318) */}
          <div
            onMouseEnter={() => setActiveId('collapsed-logo')}
            onClick={() =>
              setActiveId(activeId === 'collapsed-logo' ? null : 'collapsed-logo')
            }
            style={{
              position: 'absolute',
              left: '451px',
              top: '670px',
              width: '318px',
              zIndex: 10,
            }}
            className="flex items-center gap-3.5 rounded-lg border border-dashed border-slate-300 bg-white/80 px-4 py-2.5 cursor-pointer"
          >
            <div
              style={{
                width: '46px',
                height: '46px',
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: '12px',
                boxShadow: '0 8px 20px rgba(15,23,42,0.18)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
              className={`transition-all ${btnRing('collapsed-logo')}`}
            >
              <Image
                src="/assets/aistudio/Fair_Rosetta_Logo_116e3662.png"
                alt="Fair Rosetta collapsed logo square"
                width={38}
                height={38}
                referrerPolicy="no-referrer"
                className="w-[38px] h-[38px] rounded-[10px] object-cover block"
              />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono text-slate-400">
                MINIMIZED HUD (PRESS −)
              </div>
              <div className="text-xs font-semibold text-slate-900 mt-0.5">
                Collapsed Logo Square · 46×46
              </div>
              <div className="text-[11px] text-slate-500">
                Click to expand · Drag anywhere
              </div>
            </div>
          </div>

          {/* BIOLOGY-TEXTBOOK 60-DEGREE BENT LEADER LINES SVG LAYER */}
          <svg
            aria-hidden="true"
            viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{ zIndex: 15 }}
          >
            {CALLOUTS.map((c) => {
              const { points } = computeLeaderPath(c);
              const isSelected = activeId === c.id;
              const isDimmed =
                (!showAllLines && !isSelected) ||
                (activeId !== null && !isSelected);
              const strokeColor = isSelected ? '#2563eb' : '#1e293b';
              const strokeOpacity = isSelected ? 1 : isDimmed ? 0.16 : 0.72;
              const strokeWidth = isSelected ? 2.2 : 1.35;

              return (
                <g key={c.id} opacity={strokeOpacity}>
                  {/* White halo under line for crisp textbook crossings */}
                  <polyline
                    points={points}
                    fill="none"
                    stroke="#fdfdfb"
                    strokeWidth={strokeWidth + 2.5}
                    strokeLinejoin="miter"
                    strokeLinecap="round"
                  />
                  {/* Actual 60-degree bent leader line */}
                  <polyline
                    points={points}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    strokeLinejoin="miter"
                    strokeLinecap="round"
                  />
                  {/* Target pin dot on button */}
                  <circle
                    cx={c.ax}
                    cy={c.ay}
                    r={isSelected ? 4.5 : 3.2}
                    fill={isSelected ? '#2563eb' : '#0f172a'}
                    stroke="#ffffff"
                    strokeWidth={1.5}
                  />
                  {/* End terminal tick next to textbook label */}
                  <circle
                    cx={c.side === 'left' ? LEFT_SHELF_X : RIGHT_SHELF_X}
                    cy={c.by}
                    r={2}
                    fill={strokeColor}
                  />
                </g>
              );
            })}
          </svg>

          {/* LEFT MARGIN TEXTBOOK CALLOUT LABELS */}
          {leftCallouts.map((c) => {
            const isSelected = activeId === c.id;
            const isDimmed = activeId !== null && !isSelected;
            return (
              <button
                key={c.id}
                type="button"
                onMouseEnter={() => setActiveId(c.id)}
                onMouseLeave={() => setActiveId(null)}
                onClick={() => setActiveId(isSelected ? null : c.id)}
                style={{
                  position: 'absolute',
                  left: '22px',
                  top: `${c.by - 28}px`,
                  width: `${LEFT_SHELF_X - 30}px`,
                  zIndex: 20,
                }}
                className={`text-right px-2.5 py-1.5 rounded-md transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  isSelected
                    ? 'bg-blue-50/95 ring-1 ring-blue-300'
                    : isDimmed
                      ? 'opacity-40 hover:opacity-100'
                      : 'hover:bg-slate-100/80'
                }`}
              >
                <div className="text-[11px] font-semibold text-slate-900 leading-tight">
                  <span className="font-mono text-blue-700 mr-1.5 tabular-nums">
                    {c.num}.
                  </span>
                  {c.title}
                </div>
                <p className="text-[10.5px] text-slate-600 leading-snug mt-0.5">
                  {c.description}
                </p>
              </button>
            );
          })}

          {/* RIGHT MARGIN TEXTBOOK CALLOUT LABELS */}
          {rightCallouts.map((c) => {
            const isSelected = activeId === c.id;
            const isDimmed = activeId !== null && !isSelected;
            return (
              <button
                key={c.id}
                type="button"
                onMouseEnter={() => setActiveId(c.id)}
                onMouseLeave={() => setActiveId(null)}
                onClick={() => setActiveId(isSelected ? null : c.id)}
                style={{
                  position: 'absolute',
                  left: `${RIGHT_SHELF_X + 8}px`,
                  top: `${c.by - 26}px`,
                  width: `${STAGE_W - RIGHT_SHELF_X - 28}px`,
                  zIndex: 20,
                }}
                className={`text-left px-2.5 py-1.5 rounded-md transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  isSelected
                    ? 'bg-blue-50/95 ring-1 ring-blue-300'
                    : isDimmed
                      ? 'opacity-40 hover:opacity-100'
                      : 'hover:bg-slate-100/80'
                }`}
              >
                <div className="text-[11px] font-semibold text-slate-900 leading-tight">
                  <span className="font-mono text-blue-700 mr-1.5 tabular-nums">
                    {c.num}.
                  </span>
                  {c.title}
                </div>
                <p className="text-[10.5px] text-slate-600 leading-snug mt-0.5">
                  {c.description}
                </p>
              </button>
            );
          })}

          {/* Textbook Plate Caption Footer */}
          <div className="absolute bottom-4 left-6 right-6 flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-200 pt-2">
            <span>
              <strong>Note:</strong> Clicking Setup ▾ anchors the bottom edge and expands upward so controls never disappear off the bottom of the screen.
            </span>
            <span className="font-mono tabular-nums shrink-0">
              20 CONTROLS ANNOTATED
            </span>
          </div>
        </div>
      </div>

      {/* Complete Anatomical Index Table (Readable summary of Purpose & Function) */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Layers className="w-4 h-4 text-slate-500" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-900">
            Complete Control Key (What Every Button Does &amp; What It&apos;s For)
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {CALLOUTS.map((c) => {
            const isSelected = activeId === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveId(isSelected ? null : c.id)}
                className={`text-left p-3.5 rounded-lg border transition-colors ${
                  isSelected
                    ? 'bg-blue-50/60 border-blue-300'
                    : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100/70'
                }`}
              >
                <div className="text-xs font-semibold text-slate-900">
                  <span className="font-mono text-blue-600 mr-1.5 tabular-nums">
                    {c.num}.
                  </span>
                  {c.title}
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {c.description}
                </p>
                <p className="text-[11px] text-slate-500 mt-1.5 leading-snug">
                  <strong className="font-medium text-slate-700">For:</strong>{' '}
                  {c.purpose}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
