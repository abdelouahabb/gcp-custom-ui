import React, { useMemo, useState } from 'react';
import { Code2, SlidersHorizontal, RotateCcw, AlertTriangle } from 'lucide-react';

const GCP_REGIONS = [
  'us-central1',
  'us-east1',
  'us-east4',
  'us-east5',
  'us-south1',
  'us-west1',
  'us-west2',
  'us-west3',
  'us-west4',
  'northamerica-northeast1',
  'northamerica-northeast2',
  'southamerica-east1',
  'southamerica-west1',
  'europe-west1',
  'europe-west2',
  'europe-west3',
  'europe-west4',
  'europe-west6',
  'europe-west8',
  'europe-west9',
  'europe-west10',
  'europe-west12',
  'europe-north1',
  'europe-central2',
  'europe-southwest1',
  'me-central1',
  'me-central2',
  'me-west1',
  'africa-south1',
  'asia-east1',
  'asia-east2',
  'asia-northeast1',
  'asia-northeast2',
  'asia-northeast3',
  'asia-south1',
  'asia-south2',
  'asia-southeast1',
  'asia-southeast2',
  'australia-southeast1',
  'australia-southeast2',
];

const GCP_ZONES_BY_REGION = {
  'us-central1': ['us-central1-a', 'us-central1-b', 'us-central1-c', 'us-central1-f'],
  'us-east1': ['us-east1-b', 'us-east1-c', 'us-east1-d'],
  'us-east4': ['us-east4-a', 'us-east4-b', 'us-east4-c'],
  'us-east5': ['us-east5-a', 'us-east5-b', 'us-east5-c'],
  'us-west1': ['us-west1-a', 'us-west1-b', 'us-west1-c'],
  'us-west2': ['us-west2-a', 'us-west2-b', 'us-west2-c'],
  'us-west4': ['us-west4-a', 'us-west4-b', 'us-west4-c'],
  'europe-west1': ['europe-west1-b', 'europe-west1-c', 'europe-west1-d'],
  'europe-west2': ['europe-west2-a', 'europe-west2-b', 'europe-west2-c'],
  'europe-west3': ['europe-west3-a', 'europe-west3-b', 'europe-west3-c'],
  'europe-west4': ['europe-west4-a', 'europe-west4-b', 'europe-west4-c'],
  'europe-west6': ['europe-west6-a', 'europe-west6-b', 'europe-west6-c'],
  'europe-west9': ['europe-west9-a', 'europe-west9-b', 'europe-west9-c'],
  'europe-north1': ['europe-north1-a', 'europe-north1-b', 'europe-north1-c'],
  'europe-central2': ['europe-central2-a', 'europe-central2-b', 'europe-central2-c'],
  'asia-east1': ['asia-east1-a', 'asia-east1-b', 'asia-east1-c'],
  'asia-northeast1': ['asia-northeast1-a', 'asia-northeast1-b', 'asia-northeast1-c'],
  'asia-southeast1': ['asia-southeast1-a', 'asia-southeast1-b', 'asia-southeast1-c'],
  'asia-south1': ['asia-south1-a', 'asia-south1-b', 'asia-south1-c'],
  'australia-southeast1': ['australia-southeast1-a', 'australia-southeast1-b', 'australia-southeast1-c'],
  'northamerica-northeast1': ['northamerica-northeast1-a', 'northamerica-northeast1-b', 'northamerica-northeast1-c'],
  'southamerica-east1': ['southamerica-east1-a', 'southamerica-east1-b', 'southamerica-east1-c'],
};

const ALL_GCP_ZONES = Object.values(GCP_ZONES_BY_REGION).flat();

function classifyGcpGeoField(fieldName, fieldType) {
  if (fieldType !== 'string') return null;
  const n = String(fieldName || '').toLowerCase();
  if (n === 'zone' || n === 'zoneid' || n === 'zone_id') return 'ZONE';
  if (n === 'region' || n === 'regionid' || n === 'region_id') return 'REGION';
  if (n === 'location' || n === 'locationid' || n === 'location_id') return 'LOCATION';
  return null;
}

function classifyLiveResourceField(fieldName, fieldType, liveResources) {
  if (fieldType !== 'string' || !liveResources || typeof liveResources !== 'object') return null;
  const n = String(fieldName || '').toLowerCase();
  if (['bucket', 'bucketname', 'bucket_name', 'bucketid', 'bucket_id'].includes(n) && (liveResources.buckets || []).length > 0) {
    return { label: 'Live Buckets', items: liveResources.buckets };
  }
  if (['object', 'objectname', 'object_name'].includes(n) && (liveResources.objects || []).length > 0) {
    return { label: 'Live Objects', items: liveResources.objects };
  }
  if (['dataset', 'datasetid', 'dataset_id'].includes(n) && (liveResources.datasets || []).length > 0) {
    return { label: 'Live Datasets', items: liveResources.datasets };
  }
  if (['table', 'tableid', 'table_id'].includes(n) && (liveResources.tables || []).length > 0) {
    return { label: 'Live Tables', items: liveResources.tables };
  }
  if (['instance', 'instancename', 'instance_name', 'instanceid', 'instance_id'].includes(n)) {
    const merged = Array.from(new Set([...(liveResources.instances || []), ...(liveResources.sqlInstances || [])]));
    if (merged.length > 0) return { label: 'Live Instances', items: merged };
  }
  if (['service', 'servicename', 'service_name'].includes(n) && (liveResources.runServices || []).length > 0) {
    return { label: 'Live Cloud Run Services', items: liveResources.runServices };
  }
  if (['cluster', 'clustername', 'cluster_name', 'clusterid', 'cluster_id'].includes(n)) {
    const merged = Array.from(new Set([...(liveResources.gkeClusters || []), ...(liveResources.alloydbClusters || [])]));
    if (merged.length > 0) return { label: 'Live Clusters', items: merged };
  }
  return null;
}

/**
 * Schema-Driven Form Builder for MCP `inputSchema`
 * Auto-generates typed form controls from the server's advertised JSON Schema
 * (including GCP Region / Zone / Location & Live Project Resource <select> pickers)
 * and stays 2-way synced with raw JSON.
 */
export default function McpSchemaFormBuilder({
  inputSchema,
  toolArgsJson,
  onChangeJson,
  defaultArguments,
  liveResources = null,
}) {
  const [editorMode, setEditorMode] = useState('FORM'); // 'FORM' | 'JSON'

  const properties = useMemo(() => {
    const props = inputSchema?.properties;
    if (!props || typeof props !== 'object') return [];
    const reqSet = new Set(Array.isArray(inputSchema?.required) ? inputSchema.required : []);
    return Object.entries(props)
      .map(([name, def]) => ({
        name,
        required: reqSet.has(name),
        type: Array.isArray(def?.type) ? def.type[0] : def?.type || 'string',
        description: def?.description || '',
        enumValues: Array.isArray(def?.enum) ? def.enum : null,
        itemsType: def?.items?.type || 'string',
        defaultVal: def?.default,
      }))
      .sort((a, b) => Number(b.required) - Number(a.required));
  }, [inputSchema]);

  const { parsedObj, parseError } = useMemo(() => {
    try {
      const obj = JSON.parse(toolArgsJson || '{}');
      return {
        parsedObj: obj && typeof obj === 'object' && !Array.isArray(obj) ? obj : {},
        parseError: null,
      };
    } catch (err) {
      return { parsedObj: {}, parseError: err.message };
    }
  }, [toolArgsJson]);

  const updateField = (fieldName, rawValue, fieldType) => {
    const next = { ...parsedObj };
    if (rawValue === '' || rawValue === undefined) {
      delete next[fieldName];
    } else if (fieldType === 'integer' || fieldType === 'number') {
      const n = Number(rawValue);
      next[fieldName] = Number.isNaN(n) ? rawValue : n;
    } else if (fieldType === 'boolean') {
      next[fieldName] = Boolean(rawValue);
    } else if (fieldType === 'array') {
      const arr = String(rawValue)
        .split(/\n|,/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (arr.length === 0) delete next[fieldName];
      else next[fieldName] = arr;
    } else if (fieldType === 'object') {
      try {
        next[fieldName] = JSON.parse(rawValue);
      } catch {
        next[fieldName] = rawValue;
      }
    } else {
      next[fieldName] = rawValue;
    }
    onChangeJson(JSON.stringify(next, null, 2));
  };

  const effectiveMode = properties.length === 0 ? 'JSON' : editorMode;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono font-bold text-zinc-600 dark:text-zinc-400">
            JSON-RPC <code className="font-mono">arguments</code>
          </span>
          {properties.length > 0 && (
            <span className="px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 text-[10px] font-mono font-bold text-zinc-600 dark:text-zinc-300">
              {properties.length} schema field{properties.length === 1 ? '' : 's'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5" data-action-toolbar="true">
          {properties.length > 0 && (
            <div className="inline-flex rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-0.5 text-[10.5px] font-mono font-bold">
              <button
                type="button"
                data-feature-id="MCP_SCHEMA_FORM_MODE"
                onClick={() => setEditorMode('FORM')}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded cursor-pointer transition-colors ${
                  effectiveMode === 'FORM'
                    ? 'bg-amber-500 text-zinc-950'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                <SlidersHorizontal className="w-3 h-3" />
                <span>Schema Form</span>
              </button>
              <button
                type="button"
                data-feature-id="MCP_SCHEMA_JSON_MODE"
                onClick={() => setEditorMode('JSON')}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded cursor-pointer transition-colors ${
                  effectiveMode === 'JSON'
                    ? 'bg-amber-500 text-zinc-950'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                <Code2 className="w-3 h-3" />
                <span>Raw JSON</span>
              </button>
            </div>
          )}
          {defaultArguments && (
            <button
              type="button"
              onClick={() => onChangeJson(JSON.stringify(defaultArguments, null, 2))}
              title="Reset arguments to auto-discovered live defaults"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 text-[10.5px] font-mono font-bold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {parseError && (
        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400 text-[11px] font-mono">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>Invalid JSON syntax: {parseError}</span>
        </div>
      )}

      {effectiveMode === 'FORM' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/80 max-h-72 overflow-y-auto">
          {properties.map((prop) => {
            const val = parsedObj[prop.name];
            const isFullWidth =
              prop.type === 'object' ||
              prop.type === 'array' ||
              prop.name.toLowerCase().includes('query') ||
              prop.name.toLowerCase().includes('filter') ||
              prop.name.toLowerCase().includes('sql');

            return (
              <div
                key={prop.name}
                className={`space-y-1 ${isFullWidth ? 'sm:col-span-2' : ''}`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <label className="text-[11px] font-mono font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                    <span>{prop.name}</span>
                    {prop.required && (
                      <span className="px-1 py-0.2 rounded bg-amber-500/15 border border-amber-500/35 text-amber-700 dark:text-amber-300 text-[9px] font-extrabold">
                        REQUIRED
                      </span>
                    )}
                  </label>
                  <span className="text-[9.5px] font-mono text-zinc-500">
                    {prop.type}
                  </span>
                </div>

                {prop.enumValues ? (
                  <select
                    value={val ?? ''}
                    onChange={(e) => updateField(prop.name, e.target.value, prop.type)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-xs font-mono text-zinc-900 dark:text-zinc-100 cursor-pointer"
                  >
                    <option value="">-- omit ({prop.name}) --</option>
                    {prop.enumValues.map((opt) => (
                      <option key={String(opt)} value={String(opt)}>
                        {String(opt)}
                      </option>
                    ))}
                  </select>
                ) : (() => {
                  const resMeta = classifyLiveResourceField(prop.name, prop.type, liveResources);
                  if (resMeta) {
                    const currentStr = val ? String(val) : '';
                    const hasCustomCurrent = currentStr && !resMeta.items.includes(currentStr);
                    return (
                      <select
                        value={currentStr}
                        onChange={(e) => updateField(prop.name, e.target.value, 'string')}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-500/45 bg-zinc-50 dark:bg-zinc-900 text-xs font-mono text-zinc-900 dark:text-zinc-100 cursor-pointer"
                      >
                        <option value="">-- select {prop.name} ({resMeta.items.length} live) --</option>
                        {hasCustomCurrent && (
                          <option value={currentStr}>{currentStr} (current)</option>
                        )}
                        <optgroup label={resMeta.label}>
                          {resMeta.items.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </optgroup>
                      </select>
                    );
                  }
                  const geoKind = classifyGcpGeoField(prop.name, prop.type);
                  if (!geoKind) return null;
                  const currentStr = val ? String(val) : '';
                  const detectedList =
                    geoKind === 'ZONE'
                      ? liveResources?.detectedZones || []
                      : liveResources?.detectedRegions || [];
                  const baseList =
                    geoKind === 'ZONE'
                      ? ALL_GCP_ZONES
                      : geoKind === 'REGION'
                        ? GCP_REGIONS
                        : ['global', '-', 'US', 'EU', ...GCP_REGIONS];
                  const hasCustomCurrent =
                    currentStr && !baseList.includes(currentStr) && !detectedList.includes(currentStr);
                  return (
                    <select
                      value={currentStr}
                      onChange={(e) => updateField(prop.name, e.target.value, 'string')}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-xs font-mono text-zinc-900 dark:text-zinc-100 cursor-pointer"
                    >
                      <option value="">-- select {geoKind.toLowerCase()} --</option>
                      {hasCustomCurrent && (
                        <option value={currentStr}>{currentStr} (current)</option>
                      )}
                      {detectedList.length > 0 && (
                        <optgroup label="Detected in Project (Live)">
                          {detectedList.map((d) => (
                            <option key={`det-${d}`} value={d}>
                              {d} (live)
                            </option>
                          ))}
                        </optgroup>
                      )}
                      {geoKind === 'ZONE' ? (
                        Object.entries(GCP_ZONES_BY_REGION).map(([reg, zones]) => (
                          <optgroup key={reg} label={reg}>
                            {zones.map((z) => (
                              <option key={z} value={z}>
                                {z}
                              </option>
                            ))}
                          </optgroup>
                        ))
                      ) : geoKind === 'LOCATION' ? (
                        <>
                          <optgroup label="Multi-Region / Wildcard">
                            <option value="global">global</option>
                            <option value="-">- (all locations)</option>
                            <option value="US">US (multi-region)</option>
                            <option value="EU">EU (multi-region)</option>
                          </optgroup>
                          <optgroup label="Google Cloud Regions">
                            {GCP_REGIONS.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </optgroup>
                        </>
                      ) : (
                        GCP_REGIONS.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))
                      )}
                    </select>
                  );
                })() || (prop.type === 'boolean' ? (
                  <label className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-xs font-mono cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(val)}
                      onChange={(e) => updateField(prop.name, e.target.checked, 'boolean')}
                      className="rounded border-zinc-400"
                    />
                    <span className="text-zinc-700 dark:text-zinc-300">
                      {val ? 'true' : 'false'}
                    </span>
                  </label>
                ) : prop.type === 'array' ? (
                  <textarea
                    rows={2}
                    value={Array.isArray(val) ? val.join('\n') : val ?? ''}
                    onChange={(e) => updateField(prop.name, e.target.value, 'array')}
                    placeholder="One item per line or comma-separated..."
                    className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-xs font-mono text-zinc-900 dark:text-zinc-100"
                  />
                ) : prop.type === 'object' ? (
                  <textarea
                    rows={2}
                    value={
                      val && typeof val === 'object'
                        ? JSON.stringify(val, null, 2)
                        : val ?? ''
                    }
                    onChange={(e) => updateField(prop.name, e.target.value, 'object')}
                    placeholder="{ }"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-xs font-mono text-zinc-900 dark:text-zinc-100"
                  />
                ) : isFullWidth ? (
                  <textarea
                    rows={2}
                    value={val ?? ''}
                    onChange={(e) => updateField(prop.name, e.target.value, prop.type)}
                    placeholder={prop.description ? prop.description.slice(0, 90) : `Enter ${prop.name}...`}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-xs font-mono text-zinc-900 dark:text-zinc-100"
                  />
                ) : (
                  <input
                    type={prop.type === 'integer' || prop.type === 'number' ? 'number' : 'text'}
                    value={val ?? ''}
                    onChange={(e) => updateField(prop.name, e.target.value, prop.type)}
                    placeholder={prop.defaultVal !== undefined ? String(prop.defaultVal) : `Enter ${prop.name}...`}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-xs font-mono text-zinc-900 dark:text-zinc-100"
                  />
                ))}

                {prop.description && (
                  <p className="text-[10px] text-zinc-500 dark:text-zinc-400 leading-snug line-clamp-2">
                    {prop.description}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <textarea
          rows={5}
          value={toolArgsJson}
          onChange={(e) => onChangeJson(e.target.value)}
          className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-2.5 text-xs font-mono text-zinc-900 dark:text-zinc-100"
        />
      )}
    </div>
  );
}
