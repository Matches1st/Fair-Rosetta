'use client';

import { useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import TopBar, { WorkspaceTab } from './TopBar';
import InstallGuideView from './InstallGuideView';
import ExtensionDiagramView from './ExtensionDiagramView';
import AgentManualView from './AgentManualView';
import { AutomationConfig, CourseSnapshot } from '@/lib/types';

interface AutomatorWorkspaceProps {
  initialSnapshot: CourseSnapshot;
  initialApiBaseUrl: string;
  canDownloadNetlifySite?: boolean;
}

const emptySubscribe = () => () => {};

function isClientPreviewHostname(hostname: string): boolean {
  const h = hostname.trim().toLowerCase();
  return h === 'localhost' || h === '127.0.0.1' || h.endsWith('.run.app');
}

const DEFAULT_CONFIG: AutomationConfig = {
  apiBaseUrl: 'http://localhost:3000',
  voiceName: 'Kore',
  stylePrompt:
    'Native Latin American Spanish speaker, clear articulation, natural moderate pace',
  preSpeakDelayMs: 600,
  interStepDelayMs: 900,
  autoClickMic: true,
  preFetchAllVisible: true,
  monitorInSpeakers: true,
  injectIdleFloor: true,
  autoAdvance: true,
  autoType: true,
};

export default function AutomatorWorkspace({
  initialSnapshot,
  initialApiBaseUrl,
  canDownloadNetlifySite = false,
}: AutomatorWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('install');
  const [config, setConfig] = useState<AutomationConfig>(() => ({
    ...DEFAULT_CONFIG,
    apiBaseUrl: initialApiBaseUrl || DEFAULT_CONFIG.apiBaseUrl,
  }));
  const [bundleDownloading, setBundleDownloading] = useState(false);
  const [netlifyDownloading, setNetlifyDownloading] = useState(false);

  const isClientPreview = useSyncExternalStore(
    emptySubscribe,
    () =>
      typeof window !== 'undefined' &&
      isClientPreviewHostname(window.location.hostname),
    () => false
  );
  const showNetlifyExport = Boolean(canDownloadNetlifySite && isClientPreview);

  const handleResetConfig = () => {
    setConfig({
      ...DEFAULT_CONFIG,
      apiBaseUrl:
        typeof window !== 'undefined'
          ? window.location.origin
          : DEFAULT_CONFIG.apiBaseUrl,
    });
  };

  const handleDownloadBundle = async () => {
    if (bundleDownloading) return;
    setBundleDownloading(true);
    try {
      const res = await fetch('/api/bundle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'fair-rosetta-bundle.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setBundleDownloading(false);
    }
  };

  const handleDownloadNetlifySite = async () => {
    if (!showNetlifyExport || netlifyDownloading) return;
    setNetlifyDownloading(true);
    try {
      const res = await fetch('/api/netlify-site', { method: 'GET' });
      if (!res.ok) return;
      const disp = res.headers.get('content-disposition') || '';
      const nameMatch = disp.match(/filename="?([^";]+)"?/i);
      const filename =
        (nameMatch && nameMatch[1]) || 'fair-rosetta-netlify-site.zip';
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setNetlifyDownloading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onDownloadBundle={handleDownloadBundle}
        bundleDownloading={bundleDownloading}
        onDownloadNetlifySite={
          showNetlifyExport ? handleDownloadNetlifySite : undefined
        }
        netlifyDownloading={netlifyDownloading}
      />

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === 'install' && (
              <InstallGuideView
                config={config}
                languageName={initialSnapshot.languageName}
                onChangeConfig={setConfig}
                onResetConfig={handleResetConfig}
                onDownloadBundle={handleDownloadBundle}
                bundleDownloading={bundleDownloading}
                onOpenDiagram={() => setActiveTab('diagram')}
                onOpenManual={() => setActiveTab('manual')}
              />
            )}
            {activeTab === 'diagram' && <ExtensionDiagramView />}
            {activeTab === 'manual' && <AgentManualView />}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
