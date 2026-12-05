import React, { useMemo, useState } from 'react';
import { Check, Copy, Eraser } from 'lucide-react';

interface PlatformLimit {
  name: string;
  limit: number;
  foldAt?: number;
  note: string;
}

const PLATFORMS: PlatformLimit[] = [
  { name: 'X (Twitter) Post', limit: 280, note: 'Standard post limit' },
  { name: 'Instagram Caption', limit: 2200, foldAt: 125, note: 'Truncates "more" around 125 chars' },
  { name: 'LinkedIn Post', limit: 3000, foldAt: 210, note: '"See more" fold around 210 chars' },
  { name: 'TikTok Description', limit: 2200, foldAt: 150, note: 'Visible preview ~150 chars' },
  { name: 'YouTube Title', limit: 100, foldAt: 70, note: 'Truncates on mobile near 70 chars' },
  { name: 'YouTube Description', limit: 5000, foldAt: 150, note: 'Above-the-fold snippet ~150 chars' },
  { name: 'Google SEO Title', limit: 60, note: 'Recommended ~50–60 chars' },
  { name: 'Meta Description', limit: 160, note: 'Recommended ~145–160 chars' },
];

const SAMPLE_COPY = `Launching our autumn coastal studio collection next Tuesday. Every piece was photographed on 35mm film in natural twilight.\n\nSave this post for our full color palette breakdown and print sizing guide.\n\n#EditorialDesign #Architecture #PrintStudio`;

export const SocialCounters: React.FC = () => {
  const [text, setText] = useState<string>(SAMPLE_COPY);
  const [copied, setCopied] = useState<boolean>(false);

  const metrics = useMemo(() => {
    const chars = text.length;
    const charsNoSpaces = text.replace(/\s/g, '').length;
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const lines = text ? text.split(/\r?\n/).length : 0;
    const hashtags = (text.match(/#[\p{L}\p{N}_]+/gu) || []).length;
    const mentions = (text.match(/@[\p{L}\p{N}_.]+/gu) || []).length;
    const readSec = Math.max(1, Math.round((words / 220) * 60));
    return { chars, charsNoSpaces, words, lines, hashtags, mentions, readSec };
  }, [text]);

  const cleanWhitespace = () => {
    setText((prev) =>
      prev
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
    );
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Social Caption &amp; Character Counters
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Check character limits, fold cutoffs, hashtags, and SEO meta lengths in real time.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={cleanWhitespace}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap min-h-[40px]"
          >
            <Eraser className="w-4 h-4" />
            Clean Spacing
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap min-h-[40px]"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied' : 'Copy Text'}
          </button>
        </div>
      </div>

      {/* Quick Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Characters</div>
          <div className="mt-0.5 text-xl font-mono font-semibold text-slate-900 dark:text-slate-100">
            {metrics.chars}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">No Spaces</div>
          <div className="mt-0.5 text-xl font-mono font-semibold text-slate-900 dark:text-slate-100">
            {metrics.charsNoSpaces}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Words</div>
          <div className="mt-0.5 text-xl font-mono font-semibold text-slate-900 dark:text-slate-100">
            {metrics.words}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Lines</div>
          <div className="mt-0.5 text-xl font-mono font-semibold text-slate-900 dark:text-slate-100">
            {metrics.lines}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Hashtags / @</div>
          <div className="mt-0.5 text-xl font-mono font-semibold text-slate-900 dark:text-slate-100">
            {metrics.hashtags} / {metrics.mentions}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Read Time</div>
          <div className="mt-0.5 text-xl font-mono font-semibold text-slate-900 dark:text-slate-100">
            {metrics.readSec}s
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <label htmlFor="social-textarea" className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Caption or Copy Draft
            </label>
            <button
              type="button"
              onClick={() => setText('')}
              className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
            >
              Clear
            </button>
          </div>
          <textarea
            id="social-textarea"
            rows={11}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste or compose your caption, headline, or meta description..."
            className="w-full p-3.5 text-sm leading-relaxed rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Instagram / LinkedIn Fold Preview (first 125 characters)
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
              {text.length > 125 ? (
                <>
                  {text.slice(0, 125)}
                  <span className="text-slate-400">... more</span>
                </>
              ) : (
                text || 'Start typing to preview feed truncation.'
              )}
            </p>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Platform Character Budgets
            </h2>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {PLATFORMS.map((p) => {
              const pct = Math.min(100, Math.round((metrics.chars / p.limit) * 100));
              const over = metrics.chars > p.limit;
              const pastFold = p.foldAt ? metrics.chars > p.foldAt : false;
              return (
                <div key={p.name} className="px-5 py-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <div>
                      <span className="font-medium text-slate-900 dark:text-slate-100">{p.name}</span>
                      <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">{p.note}</span>
                    </div>
                    <span
                      className={`font-mono text-xs font-semibold whitespace-nowrap ${
                        over
                          ? 'text-red-600 dark:text-red-400'
                          : pastFold
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {metrics.chars} / {p.limit} {over ? '(Over limit)' : pastFold ? '(Past fold)' : '(Fits)'}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        over ? 'bg-red-500' : pastFold ? 'bg-amber-500' : 'bg-blue-600'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
