'use client';

import Image from 'next/image';
import { CloudUpload, Download, Loader2 } from 'lucide-react';
import { FAIR_ROSETTA_VERSION } from '@/lib/version';

export type WorkspaceTab = 'install' | 'diagram' | 'manual';

interface TopBarProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onDownloadBundle: () => void;
  bundleDownloading: boolean;
  onDownloadNetlifySite?: () => void;
  netlifyDownloading?: boolean;
}

const NAV_ITEMS: { id: WorkspaceTab; label: string }[] = [
  { id: 'install', label: 'Install' },
  { id: 'diagram', label: 'HUD Diagram' },
  { id: 'manual', label: 'Agent Manual' },
];

export default function TopBar({
  activeTab,
  onSelectTab,
  onDownloadBundle,
  bundleDownloading,
  onDownloadNetlifySite,
  netlifyDownloading = false,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('install')}
          className="inline-flex items-center gap-2.5 text-lg font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          <Image
            src="/assets/aistudio/Fair_Rosetta_Logo_116e3662.png"
            alt="Fair Rosetta logo"
            width={28}
            height={28}
            referrerPolicy="no-referrer"
            className="w-7 h-7 rounded-full object-cover shrink-0"
          />
          <span>Fair Rosetta</span>
          <span className="text-xs font-mono font-medium text-slate-400">
            v{FAIR_ROSETTA_VERSION}
          </span>
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary workspace navigation"
          className="flex items-center gap-8 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-5 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded ${
                  isActive
                    ? 'text-slate-900'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-600"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary action + preview-only Netlify CLI website export */}
        <div className="flex items-center gap-2.5 shrink-0">
          {onDownloadNetlifySite && (
            <button
              type="button"
              onClick={onDownloadNetlifySite}
              disabled={netlifyDownloading}
              title="Preview-only: download a clean Netlify CLI deploy copy of this website (hidden on live Netlify site)"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-md hover:bg-slate-200/80 hover:text-slate-900 active:bg-slate-200 disabled:opacity-60 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2"
            >
              {netlifyDownloading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>Packing Site...</span>
                </>
              ) : (
                <>
                  <CloudUpload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Netlify CLI Zip</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onDownloadBundle}
            disabled={bundleDownloading}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 active:bg-blue-800 disabled:opacity-60 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            {bundleDownloading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                <span>Building Zip...</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download Zip</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
