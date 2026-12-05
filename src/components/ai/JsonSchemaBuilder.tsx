import React, { useMemo, useState } from 'react';
import { Check, Copy, Plus, Trash2 } from 'lucide-react';

type PropType = 'string' | 'number' | 'integer' | 'boolean' | 'array' | 'enum';

interface SchemaProperty {
  id: string;
  name: string;
  type: PropType;
  description: string;
  required: boolean;
  enumValues: string;
  arrayItemType: 'string' | 'number' | 'object';
}

const DEFAULT_PROPS: SchemaProperty[] = [
  { id: '1', name: 'summary', type: 'string', description: 'Concise 1-sentence executive summary', required: true, enumValues: '', arrayItemType: 'string' },
  { id: '2', name: 'sentiment', type: 'enum', description: 'Overall tone classification', required: true, enumValues: 'positive, neutral, negative', arrayItemType: 'string' },
  { id: '3', name: 'confidence', type: 'number', description: 'Model confidence score between 0 and 1', required: true, enumValues: '', arrayItemType: 'string' },
  { id: '4', name: 'action_items', type: 'array', description: 'List of follow-up tasks extracted', required: false, enumValues: '', arrayItemType: 'string' },
];

export const JsonSchemaBuilder: React.FC = () => {
  const [schemaTitle, setSchemaTitle] = useState<string>('TicketAnalysis');
  const [schemaDesc, setSchemaDesc] = useState<string>('Structured extraction payload for support tickets');
  const [strictMode, setStrictMode] = useState<boolean>(true);
  const [propsList, setPropsList] = useState<SchemaProperty[]>(DEFAULT_PROPS);
  const [activeTab, setActiveTab] = useState<'schema' | 'sample'>('schema');
  const [copied, setCopied] = useState<boolean>(false);

  const generated = useMemo(() => {
    const properties: Record<string, Record<string, unknown>> = {};
    const required: string[] = [];
    const samplePayload: Record<string, unknown> = {};

    for (const p of propsList) {
      const key = p.name.trim().replace(/\s+/g, '_');
      if (!key) continue;

      if (p.required) required.push(key);

      if (p.type === 'enum') {
        const vals = p.enumValues
          .split(',')
          .map((v) => v.trim())
          .filter(Boolean);
        properties[key] = {
          type: 'string',
          enum: vals.length > 0 ? vals : ['option_a', 'option_b'],
          ...(p.description ? { description: p.description } : {}),
        };
        samplePayload[key] = vals[0] || 'option_a';
      } else if (p.type === 'array') {
        properties[key] = {
          type: 'array',
          items: { type: p.arrayItemType },
          ...(p.description ? { description: p.description } : {}),
        };
        samplePayload[key] =
          p.arrayItemType === 'number' ? [1, 2] : p.arrayItemType === 'object' ? [{}] : ['item_1'];
      } else {
        properties[key] = {
          type: p.type,
          ...(p.description ? { description: p.description } : {}),
        };
        samplePayload[key] =
          p.type === 'boolean'
            ? true
            : p.type === 'integer'
              ? 42
              : p.type === 'number'
                ? 0.92
                : `example_${key}`;
      }
    }

    const schemaObj = {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      title: schemaTitle.trim() || 'StructuredResponse',
      description: schemaDesc.trim() || undefined,
      type: 'object',
      properties,
      required,
      ...(strictMode ? { additionalProperties: false } : {}),
    };

    return {
      schemaJson: JSON.stringify(schemaObj, null, 2),
      sampleJson: JSON.stringify(samplePayload, null, 2),
    };
  }, [schemaTitle, schemaDesc, strictMode, propsList]);

  const addProperty = () => {
    setPropsList((prev) => [
      ...prev,
      {
        id: `${Date.now()}`,
        name: `field_${prev.length + 1}`,
        type: 'string',
        description: '',
        required: true,
        enumValues: 'low, medium, high',
        arrayItemType: 'string',
      },
    ]);
  };

  const updateProp = (id: string, patch: Partial<SchemaProperty>) => {
    setPropsList((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const removeProp = (id: string) => {
    setPropsList((prev) => prev.filter((p) => p.id !== id));
  };

  const copyOutput = async () => {
    try {
      await navigator.clipboard.writeText(activeTab === 'schema' ? generated.schemaJson : generated.sampleJson);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            JSON Schema &amp; Structured Output Builder
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Visually compose Draft 2020-12 JSON schemas for AI function calling and strict structured output APIs.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={addProperty}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap min-h-[40px]"
          >
            <Plus className="w-4 h-4" />
            Add Field
          </button>
          <button
            type="button"
            onClick={copyOutput}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap min-h-[40px]"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied' : activeTab === 'schema' ? 'Copy Schema' : 'Copy Sample JSON'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Field Designer */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Schema Name
              </label>
              <input
                type="text"
                value={schemaTitle}
                onChange={(e) => setSchemaTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Description
              </label>
              <input
                type="text"
                value={schemaDesc}
                onChange={(e) => setSchemaDesc(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <label className="sm:col-span-2 flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={strictMode}
                onChange={(e) => setStrictMode(e.target.checked)}
                className="w-4 h-4 accent-blue-600 rounded"
              />
              Strict mode (set additionalProperties: false)
            </label>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
            {propsList.map((prop) => (
              <div key={prop.id} className="p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                  <div className="sm:col-span-5">
                    <input
                      type="text"
                      value={prop.name}
                      onChange={(e) => updateProp(prop.id, { name: e.target.value })}
                      placeholder="property_name"
                      className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <select
                      value={prop.type}
                      onChange={(e) => updateProp(prop.id, { type: e.target.value as PropType })}
                      className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      <option value="string">string</option>
                      <option value="number">number (float)</option>
                      <option value="integer">integer</option>
                      <option value="boolean">boolean</option>
                      <option value="enum">enum (choices)</option>
                      <option value="array">array</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2 flex items-center gap-1.5">
                    <input
                      id={`req-${prop.id}`}
                      type="checkbox"
                      checked={prop.required}
                      onChange={(e) => updateProp(prop.id, { required: e.target.checked })}
                      className="w-4 h-4 accent-blue-600 rounded"
                    />
                    <label htmlFor={`req-${prop.id}`} className="text-xs text-slate-600 dark:text-slate-400">
                      Req
                    </label>
                  </div>
                  <div className="sm:col-span-1 text-right">
                    <button
                      type="button"
                      onClick={() => removeProp(prop.id)}
                      aria-label={`Remove ${prop.name}`}
                      className="p-1.5 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={prop.description}
                    onChange={(e) => updateProp(prop.id, { description: e.target.value })}
                    placeholder="Field description for LLM guidance..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300"
                  />
                  {prop.type === 'enum' && (
                    <input
                      type="text"
                      value={prop.enumValues}
                      onChange={(e) => updateProp(prop.id, { enumValues: e.target.value })}
                      placeholder="Comma-separated values (a, b, c)"
                      className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300"
                    />
                  )}
                  {prop.type === 'array' && (
                    <select
                      value={prop.arrayItemType}
                      onChange={(e) =>
                        updateProp(prop.id, {
                          arrayItemType: e.target.value as 'string' | 'number' | 'object',
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300"
                    >
                      <option value="string">items: string[]</option>
                      <option value="number">items: number[]</option>
                      <option value="object">items: object[]</option>
                    </select>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Output Viewer */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setActiveTab('schema')}
                className={`px-3 py-1 text-xs font-medium rounded-md ${
                  activeTab === 'schema'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                JSON Schema
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('sample')}
                className={`px-3 py-1 text-xs font-medium rounded-md ${
                  activeTab === 'sample'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Sample Payload
              </button>
            </div>
          </div>
          <pre className="p-4 text-xs font-mono text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-950 overflow-x-auto max-h-[540px] leading-relaxed">
            {activeTab === 'schema' ? generated.schemaJson : generated.sampleJson}
          </pre>
        </div>
      </div>
    </div>
  );
};
