import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseRosettaSnapshot } from './rosettaParser';
import { CourseSnapshot } from './types';

export const DEFAULT_SNAPSHOT_FILENAME =
  'Welcome_to_Rosetta_Stone__ce6744f1.html';

export const FALLBACK_COURSE_SNAPSHOT: CourseSnapshot = {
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

export async function loadDefaultCourseSnapshot(
  origin?: string
): Promise<CourseSnapshot> {
  const filePath = path.join(
    process.cwd(),
    'public',
    'assets',
    'aistudio',
    DEFAULT_SNAPSHOT_FILENAME
  );
  try {
    const html = await readFile(filePath, 'utf-8');
    const parsed = parseRosettaSnapshot(html, DEFAULT_SNAPSHOT_FILENAME);
    if (parsed.activities.length > 0) return parsed;
  } catch {
    // On Cloudflare Workers/Pages, public/ files live in static ASSETS rather than local fs
  }

  if (origin && /^https?:\/\//i.test(origin)) {
    try {
      const assetUrl = new URL(
        `/assets/aistudio/${DEFAULT_SNAPSHOT_FILENAME}`,
        origin
      ).toString();
      const res = await fetch(assetUrl, { cache: 'force-cache' });
      if (res.ok) {
        const html = await res.text();
        const parsed = parseRosettaSnapshot(html, DEFAULT_SNAPSHOT_FILENAME);
        if (parsed.activities.length > 0) return parsed;
      }
    } catch {
      // Fall back to embedded preset below
    }
  }

  return FALLBACK_COURSE_SNAPSHOT;
}
