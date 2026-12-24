/**
 * Dynamic Google Cloud CLI Release-Notes Parser, Host Env Deprecation Auditor,
 * and SDK 596.0.0+ Breaking-Change Migration Scanner.
 */

const DEPRECATED_PYTHON_ENV_VARS = [
  'CLOUDSDK_PYTHON',
  'CLOUDSDK_BQ_PYTHON',
  'CLOUDSDK_GSUTIL_PYTHON',
];

const THIRTY_TWO_BIT_ARCHES = new Set([
  'ia32',
  'arm',
  'mips',
  'mipsel',
  'x32',
  'x86',
]);

/**
 * Parses Google Cloud CLI RELEASE_NOTES markdown into structured release records.
 * Separates `### Breaking Changes` into `breakingChanges[]` and preserves all
 * other `### <Category>` sections, cleanly joining multi-line wrapped bullets.
 *
 * @param {string} markdownText
 * @param {{ maxReleases?: number }} [options]
 * @returns {{ releases: Array<{ version: string, date: string, breakingChanges: string[], sections: Array<{ category: string, items: string[] }> }> }}
 */
export function parseGcloudReleaseNotes(markdownText, { maxReleases = 5 } = {}) {
  if (typeof markdownText !== 'string' || !markdownText.trim()) {
    return { releases: [] };
  }

  const parsedLimit = Number(maxReleases);
  if (Number.isFinite(parsedLimit) && parsedLimit <= 0) {
    return { releases: [] };
  }
  const limit = Number.isFinite(parsedLimit) ? Math.floor(parsedLimit) : 5;

  const lines = markdownText.replace(/\r\n?/g, '\n').split('\n');
  const releases = [];

  let currentRelease = null;
  let currentSection = null;
  let currentBullet = null;
  let inBreakingChanges = false;

  const flushBullet = () => {
    if (currentBullet === null) return;
    const cleaned = currentBullet.replace(/\s+/g, ' ').trim();
    if (cleaned && currentRelease) {
      if (inBreakingChanges) {
        currentRelease.breakingChanges.push(cleaned);
      } else if (currentSection) {
        currentSection.items.push(cleaned);
      }
    }
    currentBullet = null;
  };

  const flushSection = () => {
    flushBullet();
    if (currentSection && currentRelease && currentSection.items.length > 0) {
      currentRelease.sections.push(currentSection);
    }
    currentSection = null;
  };

  const flushRelease = () => {
    flushSection();
    if (currentRelease) {
      releases.push(currentRelease);
    }
    currentRelease = null;
    inBreakingChanges = false;
  };

  for (const rawLine of lines) {
    const releaseMatch = rawLine.match(/^##\s+([^\s(]+)\s*\(([^)]+)\)\s*$/);
    if (releaseMatch) {
      flushRelease();
      if (releases.length >= limit) {
        break;
      }
      currentRelease = {
        version: releaseMatch[1].trim(),
        date: releaseMatch[2].trim(),
        breakingChanges: [],
        sections: [],
      };
      inBreakingChanges = false;
      currentSection = null;
      currentBullet = null;
      continue;
    }

    if (!currentRelease) {
      continue;
    }

    const sectionMatch = rawLine.match(/^###\s+(.+?)\s*$/);
    if (sectionMatch) {
      flushSection();
      const category = sectionMatch[1].trim();
      if (/^breaking\s+changes$/i.test(category)) {
        inBreakingChanges = true;
        currentSection = null;
      } else {
        inBreakingChanges = false;
        currentSection = { category, items: [] };
      }
      continue;
    }

    // Top-level bullet (e.g. `*   Updated ...` or `- Updated ...`)
    const bulletMatch = rawLine.match(/^[*+-]\s+(.*)$/);
    if (bulletMatch) {
      flushBullet();
      currentBullet = bulletMatch[1].trim();
      continue;
    }

    // Blank line terminates the current bullet so boilerplate paragraphs are not merged
    if (/^\s*$/.test(rawLine)) {
      flushBullet();
      continue;
    }

    // Indented continuation line of an active wrapped bullet
    if (currentBullet !== null && /^\s+/.test(rawLine)) {
      const cont = rawLine.trim();
      if (cont) {
        currentBullet += ` ${cont}`;
      }
      continue;
    }

    // Unindented prose (e.g. "Subscribe to these release notes...") ends any active bullet
    flushBullet();
  }

  flushRelease();

  return { releases };
}

/**
 * Audits host environment variables and CPU architecture for SDK 596.0.0+
 * deprecations:
 * - `CLOUDSDK_PYTHON`, `CLOUDSDK_BQ_PYTHON`, `CLOUDSDK_GSUTIL_PYTHON`
 *   (ignored starting February 2027)
 * - 32-bit architectures (support dropped end of January 2027)
 *
 * @param {Record<string, string | undefined>} [env]
 * @param {string} [arch]
 * @returns {{ status: 'CLEAN' | 'WARNING', arch: string, findings: Array<object> }}
 */
export function detectHostSdkEnvDeprecation(
  env = process.env,
  arch = process.arch
) {
  const safeEnv = env && typeof env === 'object' ? env : {};
  const normalizedArch = String(arch || process.arch || '')
    .trim()
    .toLowerCase();
  const findings = [];

  for (const varName of DEPRECATED_PYTHON_ENV_VARS) {
    const rawVal = safeEnv[varName];
    if (typeof rawVal === 'string' && rawVal.trim().length > 0) {
      findings.push({
        id: `ENV_${varName}_DEPRECATED`,
        severity: 'WARNING',
        variable: varName,
        value: rawVal.trim(),
        sdkVersion: '596.0.0',
        cutoffDate: '2027-02',
        title: `${varName} will be ignored starting February 2027`,
        detail: `Google Cloud CLI (SDK 596.0.0+) will exclusively use its managed Python interpreter starting February 2027, regardless of ${varName}. Unset it to verify compatibility now.`,
        remediation: `unset ${varName}`,
      });
    }
  }

  if (THIRTY_TWO_BIT_ARCHES.has(normalizedArch)) {
    findings.push({
      id: 'HOST_ARCH_32BIT_DEPRECATED',
      severity: 'WARNING',
      arch: normalizedArch,
      sdkVersion: '596.0.0',
      cutoffDate: '2027-01',
      title: `32-bit architecture (${normalizedArch}) loses Google Cloud CLI support in January 2027`,
      detail: `Google Cloud CLI (SDK 596.0.0+) drops support for 32-bit platforms by the end of January 2027. Migrate to a 64-bit platform (x64 or arm64) to continue receiving updates.`,
      remediation:
        'Migrate this host or container image to a 64-bit (x64 or arm64) OS and reinstall Google Cloud CLI.',
    });
  }

  return {
    status: findings.length > 0 ? 'WARNING' : 'CLEAN',
    arch: normalizedArch,
    findings,
  };
}

const LEGACY_596_RULES = [
  {
    id: 'DATACATALOG_SEARCH_REMOVED',
    severity: 'BREAKING',
    sdkVersion: '596.0.0',
    title: 'Removed: gcloud data-catalog search',
    detail:
      'gcloud data-catalog search was removed in SDK 596.0.0. Migrate to gcloud dataplex entries search.',
    regex: /\bgcloud(?:\s+(?:alpha|beta))?\s+data-catalog\s+search\b/g,
    replaceWith: 'gcloud dataplex entries search',
    replacementHint: 'gcloud dataplex entries search',
  },
  {
    id: 'DATACATALOG_ENTRIES_STAR_REMOVED',
    severity: 'BREAKING',
    sdkVersion: '596.0.0',
    title: 'Removed: gcloud data-catalog entries star/unstar',
    detail:
      'gcloud data-catalog entries star and unstar were removed in SDK 596.0.0 with no direct CLI replacement.',
    regex: /\bgcloud(?:\s+(?:alpha|beta))?\s+data-catalog\s+entries\s+(star|unstar)\b/g,
    replaceWith: '# [REMOVED IN SDK 596.0.0] gcloud data-catalog entries $1',
    replacementHint: '# [REMOVED IN SDK 596.0.0]',
  },
  {
    id: 'DATACATALOG_ENTRIES_SUBCOMMAND_REMOVED',
    severity: 'BREAKING',
    sdkVersion: '596.0.0',
    title: 'Removed: gcloud data-catalog entries <subcommand>',
    detail:
      'gcloud data-catalog entries (search, describe, list, lookup, create, update, delete) were removed in SDK 596.0.0. Migrate to gcloud dataplex entries.',
    regex:
      /\bgcloud(?:\s+(?:alpha|beta))?\s+data-catalog\s+entries\s+(search|describe|list|lookup|create|update|delete)\b/g,
    replaceWith: 'gcloud dataplex entries $1',
    replacementHint: 'gcloud dataplex entries <subcommand>',
  },
  {
    id: 'DATACATALOG_ENTRIES_GROUP_REMOVED',
    severity: 'BREAKING',
    sdkVersion: '596.0.0',
    title: 'Removed: gcloud data-catalog entries',
    detail:
      'gcloud data-catalog entries command group was removed in SDK 596.0.0. Migrate to gcloud dataplex entries.',
    regex: /\bgcloud(?:\s+(?:alpha|beta))?\s+data-catalog\s+entries\b(?!\s+(?:star|unstar)\b)/g,
    replaceWith: 'gcloud dataplex entries',
    replacementHint: 'gcloud dataplex entries',
  },
  {
    id: 'DATACATALOG_ENTRY_GROUPS_REMOVED',
    severity: 'BREAKING',
    sdkVersion: '596.0.0',
    title: 'Removed: gcloud data-catalog entry-groups',
    detail:
      'gcloud data-catalog entry-groups command group was removed in SDK 596.0.0. Migrate to gcloud dataplex entry-groups.',
    regex: /\bgcloud(?:\s+(?:alpha|beta))?\s+data-catalog\s+entry-groups\b/g,
    replaceWith: 'gcloud dataplex entry-groups',
    replacementHint: 'gcloud dataplex entry-groups',
  },
  {
    id: 'DATACATALOG_TAG_TEMPLATES_REMOVED',
    severity: 'BREAKING',
    sdkVersion: '596.0.0',
    title: 'Removed: gcloud data-catalog tag-templates',
    detail:
      'gcloud data-catalog tag-templates command group was removed in SDK 596.0.0. Migrate to gcloud dataplex aspect-types.',
    regex: /\bgcloud(?:\s+(?:alpha|beta))?\s+data-catalog\s+tag-templates\b/g,
    replaceWith: 'gcloud dataplex aspect-types',
    replacementHint: 'gcloud dataplex aspect-types',
  },
  {
    id: 'DATACATALOG_TAGS_REMOVED',
    severity: 'BREAKING',
    sdkVersion: '596.0.0',
    title: 'Removed: gcloud data-catalog tags',
    detail:
      'gcloud data-catalog tags command group was removed in SDK 596.0.0. Migrate to gcloud dataplex entries.',
    regex: /\bgcloud(?:\s+(?:alpha|beta))?\s+data-catalog\s+tags\b/g,
    replaceWith: 'gcloud dataplex entries',
    replacementHint: 'gcloud dataplex entries',
  },
  {
    id: 'BQ_S3_SERVICE_DIR_REMOVED',
    severity: 'BREAKING',
    sdkVersion: '596.0.0',
    title: 'Removed: bq --s3_service_directory_service',
    detail:
      'The deprecated --s3_service_directory_service flag was removed from bq mk --connection and bq update --connection in SDK 596.0.0. Use --service_directory_service instead.',
    regex: /--s3_service_directory_service\b/g,
    replaceWith: '--service_directory_service',
    replacementHint: '--service_directory_service',
  },
];

/**
 * Scans CLI commands, shell scripts, or CI configs for SDK 596.0.0+ removed
 * `gcloud data-catalog` commands and `bq --s3_service_directory_service` flags,
 * returning structured findings and an auto-rewritten output string.
 *
 * @param {string} text
 * @returns {{
 *   hasIssues: boolean,
 *   totalMatches: number,
 *   findings: Array<{
 *     id: string,
 *     severity: string,
 *     sdkVersion: string,
 *     title: string,
 *     detail: string,
 *     matchCount: number,
 *     matches: string[],
 *     replacement: string
 *   }>,
 *   rewrittenText: string
 * }}
 */
export function scanLegacy596Patterns(text) {
  const input = typeof text === 'string' ? text : String(text || '');
  if (!input.trim()) {
    return {
      hasIssues: false,
      totalMatches: 0,
      findings: [],
      rewrittenText: input,
    };
  }

  let rewrittenText = input;
  const findings = [];
  let totalMatches = 0;

  for (const rule of LEGACY_596_RULES) {
    const matcher = new RegExp(rule.regex.source, rule.regex.flags);
    const matches = rewrittenText.match(matcher);
    if (matches && matches.length > 0) {
      totalMatches += matches.length;
      findings.push({
        id: rule.id,
        severity: rule.severity,
        sdkVersion: rule.sdkVersion,
        title: rule.title,
        detail: rule.detail,
        matchCount: matches.length,
        matches: [...new Set(matches)],
        replacement: rule.replacementHint,
      });
      rewrittenText = rewrittenText.replace(matcher, rule.replaceWith);
    }
  }

  return {
    hasIssues: findings.length > 0,
    totalMatches,
    findings,
    rewrittenText,
  };
}
