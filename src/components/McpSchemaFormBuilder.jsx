import React, { useMemo, useState } from 'react';
import { Code2, SlidersHorizontal, RotateCcw, AlertTriangle } from 'lucide-react';

/**
 * Schema-Driven Form Builder for MCP `inputSchema`
 * Auto-generates typed form controls from the server's advertised JSON Schema
 * and stays 2-way synced with the raw JSON arguments string.
 */
export default function McpSchemaFormBuilder({
  inputSchema,
  toolArgsJson,
  onChangeJson,
  defaultArguments,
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
                    className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-xs font-mono text-zinc-900 dark:text-zinc-100"
                  >
                    <option value="">-- omit ({prop.name}) --</option>
                    {prop.enumValues.map((opt) => (
                      <option key={String(opt)} value={String(opt)}>
                        {String(opt)}
                      </option>
                    ))}
                  </select>
                ) : prop.type === 'boolean' ? (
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
                )}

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
