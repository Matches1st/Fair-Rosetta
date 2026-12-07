import { ActivityCard, CourseSnapshot } from './types';

const RS_LANGUAGE_NAMES: Record<string, string> = {
  ESP: 'Spanish (Latin America)',
  ESC: 'Spanish (Spain)',
  FRA: 'French',
  DEU: 'German',
  ITA: 'Italian',
  POR: 'Portuguese (Brazil)',
  JPN: 'Japanese',
  KOR: 'Korean',
  ZHO: 'Chinese (Mandarin)',
  RUS: 'Russian',
  ARA: 'Arabic',
  ENG: 'English (US)',
  EBR: 'English (UK)',
  NLD: 'Dutch',
  SWE: 'Swedish',
  TUR: 'Turkish',
  POL: 'Polish',
  HIN: 'Hindi',
  VIE: 'Vietnamese',
};

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
}

function extractZoomVars(html: string): Record<string, string> {
  const match = html.match(/window\.zoom_course_vars\s*=\s*(\{[\s\S]*?\});/);
  if (!match) return {};
  try {
    const parsed = JSON.parse(match[1]);
    if (parsed && typeof parsed === 'object') {
      return parsed as Record<string, string>;
    }
  } catch {
    // Fallback regex extraction if JSON contains non-standard escapes
  }
  const vars: Record<string, string> = {};
  const pairs = match[1].matchAll(/"([^"]+)"\s*:\s*"([^"]*)"/g);
  for (const p of pairs) {
    vars[p[1]] = p[2];
  }
  return vars;
}

export function parseRosettaSnapshot(
  html: string,
  sourceName = 'Uploaded Snapshot'
): CourseSnapshot {
  const vars = extractZoomVars(html);

  const courseId =
    vars.course_id ||
    html.match(/course\/([A-Z0-9-]+)/)?.[1] ||
    'SK-ESP-L2-NA-PE-NA-NA-Y-3';
  const pathId =
    vars.path_id || html.match(/(PATH_[0-9]+)/)?.[1] || 'PATH_81441908';
  const languageCode = (vars.target_language_rs_code || 'ESP').toUpperCase();
  const languageName =
    RS_LANGUAGE_NAMES[languageCode] ||
    html.match(/class="css-lfz2ul-Lower">([^<]+)</)?.[1]?.trim() ||
    languageCode;
  const strictSpeechGrading = vars.strict_speech_grading === 'true';

  const sonicMatch = html.match(/(sre-[0-9.]+)\/sonic\.js/);
  const sonicVersion = sonicMatch ? sonicMatch[1] : 'sre-4.0.19';

  const scoreMatch = html.match(/class="css-k9y7xa">([0-9]+)%</);
  const scorePercent = scoreMatch ? Number(scoreMatch[1]) : null;

  const correctMatch = html.match(
    /data-qa="zoom_score_popup_correct"[^>]*>[^<]*<\/td>\s*<td[^>]*>([0-9]+)</
  );
  const incorrectMatch = html.match(
    /data-qa="zoom_score_popup_incorrect"[^>]*>[^<]*<\/td>\s*<td[^>]*>([0-9]+)</
  );
  const skippedMatch = html.match(
    /data-qa="zoom_score_popup_skipped"[^>]*>[^<]*<\/td>\s*<td[^>]*>([0-9]+)</
  );
  const totalMatch = html.match(
    /class="css-1iaydzr">([0-9]+)<\/div>\s*<span data-qa="zoom_score_popup_total"/
  );
  const currentStepMatch = html.match(
    /data-qa="RSIcon-PathstepCurrent-([0-9]+)"/
  );

  // Extract ActComponent blocks cleanly by splitting on data-qa="ActComponent-N"
  const activities: ActivityCard[] = [];
  const componentStarts = [
    ...html.matchAll(/data-qa="ActComponent-([0-9]+)"/g),
  ];

  for (let i = 0; i < componentStarts.length; i++) {
    const startMatch = componentStarts[i];
    const index = Number(startMatch[1]);
    const startIdx = startMatch.index ?? 0;
    const endIdx =
      i + 1 < componentStarts.length
        ? (componentStarts[i + 1].index ?? html.length)
        : Math.min(html.length, startIdx + 16000);

    const slice = html.slice(startIdx, endIdx);

    const textRegex = new RegExp(
      `data-qa="ActText-${index}"[^>]*>([\\s\\S]*?)<\\/span>`,
      'i'
    );
    const textMatch = slice.match(textRegex);
    const text = textMatch ? stripTags(textMatch[1]) : '';

    const hasMicActive =
      slice.includes('data-qa="SREEchoBox"') ||
      /data-qa="RSIcon-mic-[0-9]+"/.test(slice);

    const canSkip = slice.includes('data-qa="SkipActButton-true"');

    if (text) {
      activities.push({
        index,
        text,
        hasMicActive,
        canSkip,
        cardSelector: `[data-qa="ActComponent-${index}"]`,
        textSelector: `[data-qa="ActText-${index}"]`,
        micIconSelector: `[data-qa="RSIcon-mic-${index}"]`,
        audioIconSelector: `[data-qa="RSIcon-audio-0"]`,
      });
    }
  }

  // Fallback: match ActText-N directly if ActComponent wrapper wasn't present
  if (activities.length === 0) {
    const textMatches = [
      ...html.matchAll(/data-qa="ActText-([0-9]+)"[^>]*>([\s\S]*?)<\/span>/g),
    ];
    for (const m of textMatches) {
      const index = Number(m[1]);
      const text = stripTags(m[2]);
      if (text) {
        activities.push({
          index,
          text,
          hasMicActive: index === 0,
          canSkip: index === 0,
          cardSelector: `[data-qa="ActComponent-${index}"]`,
          textSelector: `[data-qa="ActText-${index}"]`,
          micIconSelector: `[data-qa="RSIcon-mic-${index}"]`,
          audioIconSelector: `[data-qa="RSIcon-audio-0"]`,
        });
      }
    }
  }

  return {
    sourceName,
    courseId,
    pathId,
    languageCode,
    languageName,
    strictSpeechGrading,
    sonicVersion,
    scorePercent,
    correctCount: correctMatch ? Number(correctMatch[1]) : null,
    incorrectCount: incorrectMatch ? Number(incorrectMatch[1]) : null,
    skippedCount: skippedMatch ? Number(skippedMatch[1]) : null,
    totalCount: totalMatch ? Number(totalMatch[1]) : null,
    currentStep: currentStepMatch ? Number(currentStepMatch[1]) : null,
    activities,
  };
}
