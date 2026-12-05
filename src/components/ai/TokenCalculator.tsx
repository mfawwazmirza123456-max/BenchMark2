import React, { useMemo, useRef, useState } from 'react';
import { Upload } from 'lucide-react';

interface ModelSpec {
  provider: string;
  name: string;
  contextWindow: number;
  inputPer1M: number;
  outputPer1M: number;
  multiplier: number; // tokenization density factor relative to GPT cl100k/o200k
}

const MODELS: ModelSpec[] = [
  { provider: 'OpenAI', name: 'GPT-4o', contextWindow: 128000, inputPer1M: 2.5, outputPer1M: 10.0, multiplier: 1.0 },
  { provider: 'OpenAI', name: 'GPT-4o mini', contextWindow: 128000, inputPer1M: 0.15, outputPer1M: 0.6, multiplier: 1.0 },
  { provider: 'OpenAI', name: 'o3-mini', contextWindow: 200000, inputPer1M: 1.1, outputPer1M: 4.4, multiplier: 1.0 },
  { provider: 'Anthropic', name: 'Claude 3.7 Sonnet', contextWindow: 200000, inputPer1M: 3.0, outputPer1M: 15.0, multiplier: 1.04 },
  { provider: 'Anthropic', name: 'Claude 3.5 Haiku', contextWindow: 200000, inputPer1M: 0.8, outputPer1M: 4.0, multiplier: 1.04 },
  { provider: 'Google', name: 'Gemini 2.5 Pro', contextWindow: 1000000, inputPer1M: 1.25, outputPer1M: 10.0, multiplier: 0.98 },
  { provider: 'Google', name: 'Gemini 2.5 Flash', contextWindow: 1000000, inputPer1M: 0.15, outputPer1M: 0.6, multiplier: 0.98 },
  { provider: 'Meta (Hosted)', name: 'Llama 3.3 70B', contextWindow: 128000, inputPer1M: 0.59, outputPer1M: 0.79, multiplier: 1.06 },
];

const SAMPLE_PROMPT = `System: You are a technical documentation analyst. Summarize the attached architecture specification into a 5-point risk register with owner, likelihood, and mitigation strategy.\n\nUser Context:\nThe checkout service processes 4,200 requests/sec across three availability zones. Recent load tests revealed connection pool exhaustion on the primary PostgreSQL cluster during webhook bursts.`;

/**
 * BPE-calibrated client-side token estimator:
 * splits words, numbers, punctuation clusters, whitespace runs, and non-Latin characters.
 */
function estimateBaseTokens(text: string): number {
  if (!text) return 0;
  const segments = text.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]|[A-Za-z]+(?:'[A-Za-z]+)?|\d{1,3}|[^\sA-Za-z\d]+|\s+/gu);
  if (!segments) return 0;
  let tokens = 0;
  for (const seg of segments) {
    if (/^\s+$/.test(seg)) {
      if (seg.includes('\n')) tokens += seg.split('\n').length - 1;
      else if (seg.length > 3) tokens += Math.ceil(seg.length / 4);
    } else if (/^[A-Za-z]+(?:'[A-Za-z]+)?$/.test(seg)) {
      tokens += seg.length <= 5 ? 1 : Math.ceil(seg.length / 4.2);
    } else if (/^\d+$/.test(seg)) {
      tokens += 1;
    } else if (seg.length === 1) {
      tokens += 1;
    } else {
      tokens += Math.ceil(seg.length / 2.5);
    }
  }
  return Math.max(1, Math.round(tokens));
}

export const TokenCalculator: React.FC = () => {
  const [text, setText] = useState<string>(SAMPLE_PROMPT);
  const [expectedOutputTokens, setExpectedOutputTokens] = useState<number>(600);
  const [requestsCount, setRequestsCount] = useState<number>(1000);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stats = useMemo(() => {
    const baseTokens = estimateBaseTokens(text);
    const chars = text.length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const lines = text ? text.split(/\r?\n/).length : 0;
    return { baseTokens, chars, words, lines };
  }, [text]);

  const handleFileUpload = async (file: File) => {
    setFileName(file.name);
    const content = await file.text();
    setText(content.slice(0, 500000));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Prompt Token &amp; Context Window Calculator
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Estimate token counts, context window headroom, and per-run or batch API costs across major LLM models.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap min-h-[40px]"
          >
            <Upload className="w-4 h-4" />
            Load Text / MD / JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,.json,.csv,.ts,.tsx,.js,.py,.html,.xml"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFileUpload(f);
            }}
          />
        </div>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Estimated Prompt Tokens</div>
          <div className="mt-1 text-2xl font-mono font-bold text-blue-600 dark:text-blue-400">
            {stats.baseTokens.toLocaleString()}
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            ~{(stats.chars / Math.max(1, stats.baseTokens)).toFixed(1)} chars/token
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Characters / Words</div>
          <div className="mt-1 text-2xl font-mono font-bold text-slate-900 dark:text-slate-50">
            {stats.chars.toLocaleString()}
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {stats.words.toLocaleString()} words · {stats.lines} lines
          </div>
        </div>
        <div>
          <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
            Expected Output Tokens
          </label>
          <input
            type="number"
            min={0}
            max={100000}
            step={100}
            value={expectedOutputTokens}
            onChange={(e) => setExpectedOutputTokens(Math.max(0, Number(e.target.value) || 0))}
            className="w-full px-3 py-1.5 text-lg font-mono font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
            Volume Multiplier (Calls)
          </label>
          <input
            type="number"
            min={1}
            max={10000000}
            step={100}
            value={requestsCount}
            onChange={(e) => setRequestsCount(Math.max(1, Number(e.target.value) || 1))}
            className="w-full px-3 py-1.5 text-lg font-mono font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Prompt / Document Input {fileName ? `(${fileName})` : ''}
            </span>
            <button
              type="button"
              onClick={() => {
                setText('');
                setFileName(null);
              }}
              className="text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
            >
              Clear
            </button>
          </div>
          <textarea
            rows={14}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste system prompt, RAG context, JSON payload, or article text..."
            className="w-full p-3.5 text-sm font-mono leading-relaxed rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Model Context Fit &amp; Cost Comparison
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              USD per 1M tokens baseline
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-950 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2.5 text-left font-medium">Model</th>
                  <th className="px-4 py-2.5 text-right font-medium">Est. Tokens</th>
                  <th className="px-4 py-2.5 text-right font-medium">Context Use</th>
                  <th className="px-4 py-2.5 text-right font-medium">1 Call</th>
                  <th className="px-4 py-2.5 text-right font-medium">{requestsCount.toLocaleString()} Calls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {MODELS.map((m) => {
                  const modelTokens = Math.round(stats.baseTokens * m.multiplier);
                  const totalWithOut = modelTokens + expectedOutputTokens;
                  const ctxPct = Math.min(100, (totalWithOut / m.contextWindow) * 100);
                  const overflows = totalWithOut > m.contextWindow;
                  const singleCost =
                    (modelTokens / 1_000_000) * m.inputPer1M +
                    (expectedOutputTokens / 1_000_000) * m.outputPer1M;
                  const batchCost = singleCost * requestsCount;
                  return (
                    <tr key={m.name} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900 dark:text-slate-100">{m.name}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {m.provider} · {(m.contextWindow / 1000).toLocaleString()}k ctx
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-800 dark:text-slate-200">
                        {modelTokens.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div
                          className={`font-mono text-xs font-medium ${
                            overflows ? 'text-red-600 dark:text-red-400' : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {overflows ? 'Exceeds' : `${ctxPct.toFixed(1)}%`}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-slate-600 dark:text-slate-400">
                        ${singleCost.toFixed(5)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 dark:text-slate-100">
                        ${batchCost < 0.01 ? batchCost.toFixed(4) : batchCost.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
