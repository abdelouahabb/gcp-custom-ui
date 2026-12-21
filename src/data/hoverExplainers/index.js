/**
 * Lazy-sharded Hover Explainer registry.
 * Individual part*.js shards are dynamically imported on demand so the initial
 * core-hover-explainers chunk stays lean instead of bundling all ~650 KB upfront.
 */
export const INNOVATION_FEATURE_GUIDE = {};

const PART_LOADERS = {
  part1Core: () => import('./part1Core.js').then((m) => m.part1Core),
  part2Studios: () => import('./part2Studios.js').then((m) => m.part2Studios),
  part3Frontier: () => import('./part3Frontier.js').then((m) => m.part3Frontier),
};

const PART_NAMES = Object.keys(PART_LOADERS);
const loadedParts = new Set();
const inFlightParts = new Map();

const PART1_PREFIXES = new Set([
  'RAIL',
  'STUDIO',
  'PROJECT',
  'BURN',
  'MOBILE',
  'ALIBABA',
  'LOCAL',
  'ALLOYDB',
  'EMU',
  'STREAMING',
  'WAVE8',
  'WAVE5',
  'W26',
  'WAVE9',
  'MANAGED',
  'PAM',
  'NEXUS',
  'BQ',
]);

const PART3_PREFIXES = new Set([
  'GROUNDED',
  'ESTATE',
  'KILL',
  'CLOUDRUN',
  'CLOUDBUILD',
  'SUPPLY',
  'CLOUDSQL',
  'SPANNER',
  'PARITY',
  'WORKBENCH',
  'SM',
  'MOONSHOT',
  'RANSOMWARE',
  'SDK596',
  'HORIZON',
  'H2027',
  'FOPS',
  'INNOV',
  'MCP',
  'SRE',
  'FUNCTIONS',
  'VM',
  'OVERVIEW',
]);

function getPreferredPartOrder(featureId) {
  if (!featureId || typeof featureId !== 'string') return PART_NAMES;
  const prefix = featureId.split('_')[0];
  if (PART1_PREFIXES.has(prefix)) {
    return ['part1Core', 'part3Frontier', 'part2Studios'];
  }
  if (PART3_PREFIXES.has(prefix)) {
    return ['part3Frontier', 'part2Studios', 'part1Core'];
  }
  return ['part2Studios', 'part1Core', 'part3Frontier'];
}

async function ensurePartLoaded(partName) {
  if (loadedParts.has(partName)) return;
  let pending = inFlightParts.get(partName);
  if (!pending) {
    pending = PART_LOADERS[partName]()
      .then((shard) => {
        if (shard && typeof shard === 'object') {
          Object.assign(INNOVATION_FEATURE_GUIDE, shard);
        }
        loadedParts.add(partName);
      })
      .finally(() => {
        inFlightParts.delete(partName);
      });
    inFlightParts.set(partName, pending);
  }
  await pending;
}

function hasGuideEntry(featureId) {
  return (
    typeof featureId === 'string' &&
    featureId.length > 0 &&
    Object.prototype.hasOwnProperty.call(INNOVATION_FEATURE_GUIDE, featureId)
  );
}

/**
 * Synchronous cache lookup (returns entry if its shard is already loaded).
 */
export function getCachedHoverExplainer(featureId) {
  if (!hasGuideEntry(featureId)) return null;
  return INNOVATION_FEATURE_GUIDE[featureId] || null;
}

/**
 * Async lazy loader for a specific hover explainer featureId.
 * Checks the in-memory cache first, then loads the most likely shard before
 * falling back to any remaining unloaded shards.
 */
export async function loadHoverExplainer(featureId) {
  if (!featureId || typeof featureId !== 'string') return null;
  if (hasGuideEntry(featureId)) {
    return INNOVATION_FEATURE_GUIDE[featureId];
  }
  for (const partName of getPreferredPartOrder(featureId)) {
    if (loadedParts.has(partName)) continue;
    await ensurePartLoaded(partName);
    if (hasGuideEntry(featureId)) {
      return INNOVATION_FEATURE_GUIDE[featureId];
    }
  }
  return hasGuideEntry(featureId) ? INNOVATION_FEATURE_GUIDE[featureId] : null;
}

/**
 * Preloads all hover explainer shards into INNOVATION_FEATURE_GUIDE.
 */
export async function preloadAllHoverExplainers() {
  await Promise.all(PART_NAMES.map((partName) => ensurePartLoaded(partName)));
  return INNOVATION_FEATURE_GUIDE;
}
