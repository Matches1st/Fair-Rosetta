/**
 * Fair Rosetta Release Version — SINGLE SOURCE OF TRUTH
 *
 * VERSIONING POLICY (STRICT):
 * - MAJOR (`X.0.0`): Only increment when adding something that fundamentally
 *   changes the abilities/capabilities of the extension.
 * - MINOR (`0.X.0`): Only increment for updates that actually add features or
 *   meaningfully change the behavior of the bot. Do NOT bump MINOR for every
 *   small change.
 * - PATCH (`0.0.X`): Use for bug fixes and small additions (e.g., UI readouts,
 *   selector fixes, metadata/title fixes).
 *
 * RELEASE CHECKLIST:
 * 1. Bump FAIR_ROSETTA_VERSION below according to the MAJOR/MINOR/PATCH rules above
 *    whenever modifying the generated extension, userscript, HUD UI, or automation logic.
 * 2. Keep the Netlify CLI zip (`lib/netlifySiteExporter.ts` / `GET /api/netlify-site`)
 *    updated with all changes (it dynamically packages `app/`, `components/`, `lib/`,
 *    `hooks/`, and `FAIR_ROSETTA_VERSION` into `fair-rosetta-netlify-site-v<version>.zip`).
 */
export const FAIR_ROSETTA_VERSION = '1.7.1';

