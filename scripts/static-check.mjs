#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { classifyDestructiveAxiosConfig } from '../src/utils/destructiveGatekeeper.js';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const ROOT_DIR = path.resolve(path.dirname(__filename), '..');
const SRC_DIR = path.join(ROOT_DIR, 'src');
const SERVER_DIR = path.join(ROOT_DIR, 'server');

function walkFiles(dir, exts) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out.sort();
}

/**
 * Strips comments, regex literals, and string/template-literal text segments
 * (while keeping ${...} expression bodies intact) so identifier & JSX checks
 * never trigger on embedded SQL, Terraform, Python, HTML, or regex quotes.
 */
function stripStringsCommentsAndRegex(src) {
  let out = '';
  let i = 0;
  const n = src.length;
  const modeStack = ['CODE']; // 'CODE' | 'TEMPLATE'
  const braceDepthStack = [];
  let lastNonWsChar = '';

  const REGEX_PRECEDING_CHARS = new Set([
    '(',
    ',',
    '=',
    ':',
    '[',
    '!',
    '&',
    '|',
    '?',
    '{',
    '}',
    ';',
    '\n',
    '~',
    '+',
    '-',
    '*',
    '%',
    '^',
  ]);

  while (i < n) {
    const mode = modeStack[modeStack.length - 1];
    const ch = src[i];
    const next = src[i + 1];

    if (mode === 'CODE') {
      // Line comment
      if (ch === '/' && next === '/') {
        i += 2;
        while (i < n && src[i] !== '\n') i += 1;
        continue;
      }
      // Block comment
      if (ch === '/' && next === '*') {
        i += 2;
        while (i < n && !(src[i] === '*' && src[i + 1] === '/')) {
          if (src[i] === '\n') out += '\n';
          i += 1;
        }
        i += 2;
        continue;
      }
      // Regex literal (when `/` is preceded by an operator/delimiter or `return`)
      if (
        ch === '/' &&
        next !== '/' &&
        next !== '*' &&
        (lastNonWsChar === '' ||
          REGEX_PRECEDING_CHARS.has(lastNonWsChar) ||
          /\b(?:return|case|typeof|void|delete|throw|in|of)\s*$/.test(
            out.slice(-16)
          ))
      ) {
        // Make sure it is not a closing JSX tag `</Foo>` or self-closing `/>`
        if (lastNonWsChar !== '<') {
          let j = i + 1;
          let inCharClass = false;
          let validRegex = false;
          while (j < n && src[j] !== '\n') {
            if (src[j] === '\\') {
              j += 2;
              continue;
            }
            if (src[j] === '[') inCharClass = true;
            else if (src[j] === ']') inCharClass = false;
            else if (src[j] === '/' && !inCharClass) {
              validRegex = true;
              j += 1;
              while (j < n && /[dgimsuvy]/.test(src[j])) j += 1;
              break;
            }
            j += 1;
          }
          if (validRegex) {
            out += '/re/';
            lastNonWsChar = '/';
            i = j;
            continue;
          }
        }
      }
      // Single or double quoted string
      if (ch === "'" || ch === '"') {
        const quote = ch;
        out += '""';
        lastNonWsChar = quote;
        i += 1;
        while (i < n && src[i] !== quote) {
          if (src[i] === '\\') {
            if (src[i + 1] === '\n') out += '\n';
            i += 2;
            continue;
          }
          if (src[i] === '\n') out += '\n';
          i += 1;
        }
        i += 1;
        continue;
      }
      // Template literal start
      if (ch === '`') {
        out += '`';
        lastNonWsChar = '`';
        modeStack.push('TEMPLATE');
        i += 1;
        continue;
      }
      if (ch === '{' && braceDepthStack.length > 0) {
        braceDepthStack[braceDepthStack.length - 1] += 1;
        out += ch;
        lastNonWsChar = ch;
        i += 1;
        continue;
      }
      if (ch === '}' && braceDepthStack.length > 0) {
        braceDepthStack[braceDepthStack.length - 1] -= 1;
        if (braceDepthStack[braceDepthStack.length - 1] === 0) {
          braceDepthStack.pop();
          modeStack.pop();
          out += '}';
          lastNonWsChar = '}';
          i += 1;
          continue;
        }
        out += ch;
        lastNonWsChar = ch;
        i += 1;
        continue;
      }
      out += ch;
      if (!/\s/.test(ch)) lastNonWsChar = ch;
      i += 1;
    } else if (mode === 'TEMPLATE') {
      if (ch === '\\') {
        if (next === '\n') out += '\n';
        i += 2;
        continue;
      }
      if (ch === '$' && next === '{') {
        out += '${';
        lastNonWsChar = '{';
        modeStack.push('CODE');
        braceDepthStack.push(1);
        i += 2;
        continue;
      }
      if (ch === '`') {
        out += '`';
        lastNonWsChar = '`';
        modeStack.pop();
        i += 1;
        continue;
      }
      if (ch === '\n') out += '\n';
      i += 1;
    }
  }
  return out;
}

const BUILTIN_PASCAL_GLOBALS = new Set([
  'React',
  'Fragment',
  'Suspense',
  'StrictMode',
  'Component',
  'PureComponent',
  'Object',
  'Array',
  'String',
  'Number',
  'Boolean',
  'Promise',
  'Set',
  'Map',
  'WeakMap',
  'WeakSet',
  'Date',
  'RegExp',
  'Error',
  'TypeError',
  'RangeError',
  'SyntaxError',
  'URL',
  'URLSearchParams',
  'FormData',
  'Blob',
  'File',
  'FileReader',
  'Headers',
  'Request',
  'Response',
  'AbortController',
  'WebSocket',
  'EventSource',
  'CustomEvent',
  'Event',
  'MouseEvent',
  'KeyboardEvent',
  'MutationObserver',
  'ResizeObserver',
  'IntersectionObserver',
  'Intl',
  'JSON',
  'Math',
  'Window',
  'Document',
  'HTMLElement',
  'SVGElement',
  'AudioContext',
  'Notification',
  'BroadcastChannel',
  'TextEncoder',
  'TextDecoder',
  'Uint8Array',
  'ArrayBuffer',
  'DataView',
  'PerformanceObserver',
]);

function collectDeclaredIdentifiers(rawSrc, strippedCode) {
  const declared = new Set(BUILTIN_PASCAL_GLOBALS);

  // 1. ES module imports
  const importRegex = /import\s+([\s\S]*?)\s+from\s+['"][^'"]+['"]/g;
  let m;
  while ((m = importRegex.exec(rawSrc)) !== null) {
    const clause = m[1].replace(/\/\/.*$/gm, '');
    const tokens = clause.match(/\b[A-Za-z_$][A-Za-z0-9_$]*\b/g) || [];
    for (const tok of tokens) {
      if (tok !== 'as' && tok !== 'type') declared.add(tok);
    }
  }

  // 2. Local declarations
  const declPatterns = [
    /\bfunction\s+([A-Za-z_$][A-Za-z0-9_$]*)/g,
    /\bclass\s+([A-Za-z_$][A-Za-z0-9_$]*)/g,
    /\b(?:const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)/g,
    /\b(?:const|let|var)\s*\{([^}]+)\}/g,
    /\b(?:const|let|var)\s*\[([^\]]+)\]/g,
  ];
  for (const re of declPatterns) {
    let dm;
    while ((dm = re.exec(strippedCode)) !== null) {
      const idents = dm[1].match(/\b[A-Za-z_$][A-Za-z0-9_$]*\b/g) || [];
      for (const id of idents) declared.add(id);
    }
  }

  // 3. Function & destructured parameters (e.g. ({ icon: Icon, McpFormattedMarkdown }) =>)
  const paramIdentRegex =
    /(?:[:(,{]\s*)([A-Z][A-Za-z0-9_$]*)\s*(?=[=,})\]:])/g;
  while ((m = paramIdentRegex.exec(strippedCode)) !== null) {
    declared.add(m[1]);
  }

  return declared;
}

const startMs = Date.now();
const errors = [];

// ---------------------------------------------------------------------------
// 1. Backend Syntax Check in Parallel (node --check server/*.js)
// ---------------------------------------------------------------------------
const serverFiles = walkFiles(SERVER_DIR, ['.js', '.mjs']);
await Promise.all(
  serverFiles.map(async (file) => {
    try {
      await execFileAsync(process.execPath, ['--check', file]);
    } catch (err) {
      errors.push(
        `[SERVER_SYNTAX] ${path.relative(ROOT_DIR, file)}:\n${String(
          err.stderr || err.message
        ).trim()}`
      );
    }
  })
);

// ---------------------------------------------------------------------------
// 2. Frontend Checks across src/**/*.{js,jsx,css}
// ---------------------------------------------------------------------------
const srcCodeFiles = walkFiles(SRC_DIR, ['.js', '.jsx']);
const srcAllFiles = walkFiles(SRC_DIR, ['.js', '.jsx', '.css']);

// 2a. Zero Astral Emojis (codePoint > 0xFFFF)
for (const file of srcAllFiles) {
  const raw = fs.readFileSync(file, 'utf8');
  const lines = raw.split('\n');
  for (let idx = 0; idx < lines.length; idx += 1) {
    const line = lines[idx];
    for (const ch of line) {
      const cp = ch.codePointAt(0);
      if (cp > 0xffff) {
        errors.push(
          `[ASTRAL_EMOJI] ${path.relative(ROOT_DIR, file)}:${
            idx + 1
          } contains astral character U+${cp
            .toString(16)
            .toUpperCase()} ("${ch}")`
        );
        break;
      }
    }
  }
}

const REACT_HOOKS_TO_CHECK = [
  'useState',
  'useEffect',
  'useMemo',
  'useCallback',
  'useRef',
  'useContext',
];

let checkedMutatingCalls = 0;

for (const file of srcCodeFiles) {
  const rel = path.relative(ROOT_DIR, file);
  const raw = fs.readFileSync(file, 'utf8');
  const stripped = stripStringsCommentsAndRegex(raw);
  const declared = collectDeclaredIdentifiers(raw, stripped);

  // 2b. Missing JSX <PascalCase /> or icon: PascalCase imports
  const jsxTagRegex = /<([A-Z][A-Za-z0-9_$]*)\b/g;
  let m;
  const seenMissingInFile = new Set();
  while ((m = jsxTagRegex.exec(stripped)) !== null) {
    const tag = m[1];
    const prevChar = m.index > 0 ? stripped[m.index - 1] : ' ';
    if (/[A-Za-z0-9_$]/.test(prevChar)) continue;
    if (!declared.has(tag) && !seenMissingInFile.has(`jsx:${tag}`)) {
      seenMissingInFile.add(`jsx:${tag}`);
      errors.push(
        `[MISSING_JSX_IMPORT] ${rel}: <${tag}> is used in JSX without being imported or declared`
      );
    }
  }

  const iconPropRegex = /\b[Ii]con\s*:\s*([A-Z][A-Za-z0-9_$]*)\b/g;
  while ((m = iconPropRegex.exec(stripped)) !== null) {
    const iconName = m[1];
    if (!declared.has(iconName) && !seenMissingInFile.has(`icon:${iconName}`)) {
      seenMissingInFile.add(`icon:${iconName}`);
      errors.push(
        `[MISSING_ICON_IMPORT] ${rel}: icon: ${iconName} is referenced without being imported or declared`
      );
    }
  }

  // 2c. Missing React hooks or axios import
  for (const hook of REACT_HOOKS_TO_CHECK) {
    const hookRe = new RegExp(`(?<!\\.)\\b${hook}\\s*\\(`, 'g');
    if (hookRe.test(stripped) && !declared.has(hook)) {
      errors.push(
        `[MISSING_HOOK_IMPORT] ${rel}: ${hook}() called without importing ${hook} (or qualifying React.${hook})`
      );
    }
  }

  if (/(?<!\.)\baxios\s*\./.test(stripped) && !declared.has('axios')) {
    errors.push(
      `[MISSING_AXIOS_IMPORT] ${rel}: axios.* called without importing axios`
    );
  }

  // 2d. Mermaid single-line node label check (no \n inside ["..."] or [("...")])
  const lines = raw.split('\n');
  for (let idx = 0; idx < lines.length; idx += 1) {
    const line = lines[idx];
    if (
      /[A-Za-z0-9_]+\s*\[\(?["'][^"'\]\n]*\\n[^"'\]\n]*["']\)?\]/.test(line)
    ) {
      errors.push(
        `[MERMAID_NEWLINE_LABEL] ${rel}:${
          idx + 1
        } contains "\\n" inside a Mermaid node label: ${line.trim()}`
      );
    }
  }

  // 2e. Mermaid collapsed-by-default invariant (no defaultExpanded={true})
  const mermaidTagRe = /<MermaidArchitectureDiagram[\s\S]*?\/>/g;
  while ((m = mermaidTagRe.exec(raw)) !== null) {
    if (
      /defaultExpanded\s*=\s*\{\s*true\s*\}/.test(m[0]) ||
      /\bdefaultExpanded(?=\s|\/|>)/.test(m[0])
    ) {
      const lineNo = raw.slice(0, m.index).split('\n').length;
      errors.push(
        `[MERMAID_EXPANDED] ${rel}:${lineNo} sets defaultExpanded={true} (all Mermaid graphs must default to collapsed)`
      );
    }
  }

  // 2f. Destructive Gatekeeper coverage for every axios.delete / axios.patch / axios.put + cloud-mutating POSTs
  if (
    rel !== path.join('src', 'utils', 'destructiveGatekeeper.js') &&
    rel !== path.join('src', 'components', 'InteractiveDocsGuide.jsx')
  ) {
    const mutatingRegex =
      /\baxios\.(delete|patch|put)\s*\(\s*(`[^`]+`|'[^']+'|"[^"]+")/g;
    while ((m = mutatingRegex.exec(raw)) !== null) {
      const method = m[1].toLowerCase();
      const rawUrlLiteral = m[2].slice(1, -1);
      const sampleUrl = rawUrlLiteral.replace(
        /\$\{[^}]+\}/g,
        'sample-resource-id'
      );
      if (!sampleUrl.startsWith('/api/')) continue;
      checkedMutatingCalls += 1;
      const descriptor = classifyDestructiveAxiosConfig({
        method,
        url: sampleUrl,
        data: {},
      });
      if (!descriptor || !descriptor.title) {
        errors.push(
          `[GATEKEEPER_UNCOVERED] ${rel}: axios.${method}("${rawUrlLiteral}") is not classified by classifyDestructiveAxiosConfig`
        );
      }
    }

    const mutatingPostVerbRe =
      /\/(create|deploy|delete|destroy|purge|reap|terminate|kill|reboot|cve-patch|remediate|grant|revoke|apply|provision|restore|lock|harden|disable|toggle|scale|rollback|drop|truncate|wipe|quarantine|isolate|block|sink-exclusion|pam-grant|clone-vm|public-access)(?:\/|$|\?)/i;
    const postRegex = /\baxios\.post\s*\(\s*(`[^`]+`|'[^']+'|"[^"]+")/g;
    while ((m = postRegex.exec(raw)) !== null) {
      const rawUrlLiteral = m[1].slice(1, -1);
      const sampleUrl = rawUrlLiteral
        .replace(/\$\{[^}]+\}/g, 'sample-resource-id')
        .split('?')[0];
      if (!sampleUrl.startsWith('/api/project/')) continue;
      if (sampleUrl.endsWith('/preflight') || sampleUrl.endsWith('/dry-run')) continue;
      if (!mutatingPostVerbRe.test(sampleUrl)) continue;
      checkedMutatingCalls += 1;
      const descriptor = classifyDestructiveAxiosConfig({
        method: 'post',
        url: sampleUrl,
        data: { action: 'EXECUTE' },
      });
      if (!descriptor || !descriptor.title) {
        errors.push(
          `[GATEKEEPER_UNCOVERED_POST] ${rel}: axios.post("${rawUrlLiteral}") mutates cloud state without a Gatekeeper descriptor`
        );
      }
    }
  }
}

// 3. Zero personal username hardcoding across src/ & server/
const currentOsUser = (process.env.USER || process.env.USERNAME || '').trim();
if (currentOsUser && currentOsUser.length >= 4 && currentOsUser !== 'root' && currentOsUser !== 'node') {
  const userRe = new RegExp(currentOsUser, 'i');
  for (const file of [...srcCodeFiles, ...serverFiles]) {
    const raw = fs.readFileSync(file, 'utf8');
    const lines = raw.split('\n');
    lines.forEach((line, idx) => {
      if (userRe.test(line)) {
        errors.push(
          `[HARDCODED_USER] ${path.relative(ROOT_DIR, file)}:${
            idx + 1
          } contains hardcoded OS username "${currentOsUser}"`
        );
      }
    });
  }
}

// 4. 100% Static Hover Explainer Coverage (Zero unmapped static data-feature-id / featureId)
const explainerPath = path.join(SRC_DIR, 'components', 'InnovationHoverExplainer.jsx');
const explainerShardsDir = path.join(SRC_DIR, 'data', 'hoverExplainers');
let verifiedHoverIds = 0;
if (fs.existsSync(explainerPath)) {
  const guideKeys = new Set();
  const explainerSources = [explainerPath];
  if (fs.existsSync(explainerShardsDir)) {
    for (const f of fs.readdirSync(explainerShardsDir)) {
      if (f.endsWith('.js')) explainerSources.push(path.join(explainerShardsDir, f));
    }
  }
  for (const srcFile of explainerSources) {
    const explainerRaw = fs.readFileSync(srcFile, 'utf8');
    for (const m of explainerRaw.matchAll(/^\s{2}([A-Z0-9_a-z-]+):\s*\{/gm)) {
      guideKeys.add(m[1]);
    }
  }
  for (const file of srcCodeFiles) {
    if (explainerSources.includes(file)) continue;
    const raw = fs.readFileSync(file, 'utf8');
    const rel = path.relative(ROOT_DIR, file);
    for (const m of raw.matchAll(/(?:data-feature-id|featureId)="([^"$]+)"/g)) {
      const fid = m[1].trim();
      if (!fid) continue;
      verifiedHoverIds += 1;
      if (!guideKeys.has(fid)) {
        errors.push(
          `[UNMAPPED_HOVER_FEATURE_ID] ${rel} references data-feature-id="${fid}" with no curated entry in InnovationHoverExplainer catalog`
        );
      }
    }
  }
}

// 5. 100% Canonical Studio Deep-Link Parity (InteractiveDocsGuide, GcloudAlphaBetaStudio, gcloudCliLabRoutes)
const appPath = path.join(SRC_DIR, 'App.jsx');
let verifiedNavTargets = 0;
if (fs.existsSync(appPath)) {
  const appRaw = fs.readFileSync(appPath, 'utf8');
  const mValid = appRaw.match(/const VALID_TOP_LEVEL_TABS = new Set\(\[([\s\S]*?)\]\);/);
  if (mValid) {
    const validTabs = new Set([...mValid[1].matchAll(/'([A-Z0-9_]+)'/g)].map((m) => m[1]));
    const navChecks = [
      { file: path.join(SRC_DIR, 'components', 'InteractiveDocsGuide.jsx'), re: /targetTab:\s*'([A-Z0-9_]+)'/g },
      { file: path.join(SRC_DIR, 'components', 'GcloudAlphaBetaStudio.jsx'), re: /(?:ownerTab|ownerStudioTab):\s*'([A-Z0-9_]+)'/g },
      { file: path.join(SERVER_DIR, 'gcloudCliLabRoutes.js'), re: /studio:\s*'([^']+)'/g },
    ];
    for (const chk of navChecks) {
      if (!fs.existsSync(chk.file)) continue;
      const raw = fs.readFileSync(chk.file, 'utf8');
      const rel = path.relative(ROOT_DIR, chk.file);
      for (const m of raw.matchAll(chk.re)) {
        const target = m[1];
        verifiedNavTargets += 1;
        if (!validTabs.has(target)) {
          errors.push(
            `[INVALID_STUDIO_NAV_TARGET] ${rel} references unknown studio tab "${target}" (not in VALID_TOP_LEVEL_TABS)`
          );
        }
      }
    }
  }
}

// 6. Typography Legibility Floor (Zero banned text-[1..9.x px] micro-font classes in src/**/*.jsx)
const srcJsxFiles = walkFiles(SRC_DIR, ['.jsx']);
const bannedMicroFontRe = /\btext-\[(?:[1-9](?:\.\d+)?)px\]/g;
for (const file of srcJsxFiles) {
  const rel = path.relative(ROOT_DIR, file);
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  for (let idx = 0; idx < lines.length; idx += 1) {
    const matches = lines[idx].match(bannedMicroFontRe);
    if (matches) {
      for (const cls of matches) {
        errors.push(
          `[BANNED_MICRO_FONT] ${rel}:${idx + 1} uses banned microscopic font class "${cls}" (minimum allowed floor is text-[11px] / text-xs per docs/UI_UX_DESIGN_STANDARD.md)`
        );
      }
    }
  }
}

const elapsedMs = Date.now() - startMs;

if (errors.length > 0) {
  console.error(
    `\nStatic guardrail check FAILED with ${errors.length} issue(s) (${elapsedMs}ms):\n`
  );
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `Static guardrail check PASSED in ${elapsedMs}ms (${serverFiles.length} server files, ${srcCodeFiles.length} frontend modules, ${checkedMutatingCalls} mutating DELETE/PATCH/PUT/POST calls verified, ${verifiedHoverIds} hover feature IDs verified, ${verifiedNavTargets} studio deep-link targets verified, 0 hardcoded usernames, 0 astral emojis, 0 banned micro-fonts, 0 Mermaid \\n/expanded violations, 0 missing imports).`
);
