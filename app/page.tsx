import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { headers } from 'next/headers';
import AutomatorWorkspace from '@/components/AutomatorWorkspace';
import { parseRosettaSnapshot } from '@/lib/rosettaParser';
import { CourseSnapshot } from '@/lib/types';

async function loadInitialSnapshot(): Promise<CourseSnapshot> {
  const filePath = path.join(
    process.cwd(),
    'public',
    'assets',
    'aistudio',
    'Welcome_to_Rosetta_Stone__ce6744f1.html'
  );
  try {
    const html = await readFile(filePath, 'utf-8');
    return parseRosettaSnapshot(
      html,
      'Welcome_to_Rosetta_Stone__ce6744f1.html'
    );
  } catch {
    return {
      sourceName: 'Fallback Preset',
      courseId: 'SK-ESP-L2-NA-PE-NA-NA-Y-3',
      pathId: 'PATH_81441908',
      languageCode: 'ESP',
      languageName: 'Spanish (Latin America)',
      strictSpeechGrading: true,
      sonicVersion: 'sre-4.0.19',
      scorePercent: 51,
      correctCount: 50,
      incorrectCount: 0,
      skippedCount: 38,
      totalCount: 98,
      currentStep: 5,
      activities: [
        {
          index: 0,
          text: 'La música es buena.',
          hasMicActive: true,
          canSkip: true,
          cardSelector: '[data-qa="ActComponent-0"]',
          textSelector: '[data-qa="ActText-0"]',
          micIconSelector: '[data-qa="RSIcon-mic-0"]',
          audioIconSelector: '[data-qa="RSIcon-audio-0"]',
        },
        {
          index: 1,
          text: 'La música es mala.',
          hasMicActive: false,
          canSkip: false,
          cardSelector: '[data-qa="ActComponent-1"]',
          textSelector: '[data-qa="ActText-1"]',
          micIconSelector: '[data-qa="RSIcon-mic-1"]',
          audioIconSelector: '[data-qa="RSIcon-audio-0"]',
        },
        {
          index: 2,
          text: 'La obra es buena.',
          hasMicActive: false,
          canSkip: false,
          cardSelector: '[data-qa="ActComponent-2"]',
          textSelector: '[data-qa="ActText-2"]',
          micIconSelector: '[data-qa="RSIcon-mic-2"]',
          audioIconSelector: '[data-qa="RSIcon-audio-0"]',
        },
        {
          index: 3,
          text: 'La obra es mala.',
          hasMicActive: false,
          canSkip: false,
          cardSelector: '[data-qa="ActComponent-3"]',
          textSelector: '[data-qa="ActText-3"]',
          micIconSelector: '[data-qa="RSIcon-mic-3"]',
          audioIconSelector: '[data-qa="RSIcon-audio-0"]',
        },
      ],
    };
  }
}

async function resolveInitialApiBaseUrl(): Promise<string> {
  if (process.env.APP_URL) return process.env.APP_URL;
  if (process.env.URL) return process.env.URL;
  try {
    const h = await headers();
    const host = h.get('x-forwarded-host') || h.get('host');
    if (host) {
      const proto =
        h.get('x-forwarded-proto') ||
        (host.includes('localhost') || host.startsWith('127.0.0.1')
          ? 'http'
          : 'https');
      return `${proto}://${host}`;
    }
  } catch {
    // fallback below
  }
  return 'http://localhost:3000';
}

export default async function HomePage() {
  const initialSnapshot = await loadInitialSnapshot();
  const initialApiBaseUrl = await resolveInitialApiBaseUrl();
  const allowNetlifyExport = false;
  return (
    <AutomatorWorkspace
      initialSnapshot={initialSnapshot}
      initialApiBaseUrl={initialApiBaseUrl}
      canDownloadNetlifySite={allowNetlifyExport}
    />
  );
}
