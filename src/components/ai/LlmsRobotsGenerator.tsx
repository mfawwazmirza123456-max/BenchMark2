import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Plus, Trash2 } from 'lucide-react';

interface LlmsLink {
  id: string;
  section: string;
  title: string;
  url: string;
  desc: string;
}

const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Google-Extended', 'CCBot', 'PerplexityBot'];

export const LlmsRobotsGenerator: React.FC = () => {
  const [mode, setMode] = useState<'llms' | 'robots'>('llms');
  const [copied, setCopied] = useState<boolean>(false);

  // llms.txt state
  const [siteName, setSiteName] = useState<string>('Acme Cloud Docs');
  const [siteSummary, setSiteSummary] = useState<string>(
    'Developer platform for real-time webhook routing, API authentication, and event replay.'
  );
  const [siteDetails, setSiteDetails] = useState<string>(
    'All API endpoints require Bearer token authentication and return JSON payloads.'
  );
  const [links, setLinks] = useState<LlmsLink[]>([
    { id: '1', section: 'Documentation', title: 'Quickstart Guide', url: 'https://docs.example.com/quickstart', desc: 'Authenticate and send your first webhook in 5 minutes' },
    { id: '2', section: 'Documentation', title: 'REST API Reference', url: 'https://docs.example.com/api', desc: 'Complete endpoint schemas, status codes, and pagination' },
    { id: '3', section: 'Optional', title: 'Pricing & Rate Limits', url: 'https://example.com/pricing', desc: 'Monthly quotas and enterprise SLA tiers' },
  ]);

  // robots.txt state
  const [sitemapUrl, setSitemapUrl] = useState<string>('https://example.com/sitemap.xml');
  const [disallowPaths, setDisallowPaths] = useState<string>('/admin\n/internal\n/api/private');
  const [allowSearch, setAllowSearch] = useState<boolean>(true);
  const [blockedBots, setBlockedBots] = useState<string[]>(['CCBot', 'GPTBot']);

  const llmsOutput = useMemo(() => {
    const grouped = new Map<string, LlmsLink[]>();
    for (const l of links) {
      const sec = l.section.trim() || 'Resources';
      grouped.set(sec, [...(grouped.get(sec) || []), l]);
    }
    const lines: string[] = [`# ${siteName.trim() || 'Website Title'}`, ''];
    if (siteSummary.trim()) {
      lines.push(`> ${siteSummary.trim()}`, '');
    }
    if (siteDetails.trim()) {
      lines.push(siteDetails.trim(), '');
    }
    for (const [sec, items] of grouped.entries()) {
      lines.push(`## ${sec}`);
      for (const item of items) {
        const descPart = item.desc.trim() ? `: ${item.desc.trim()}` : '';
        lines.push(`- [${item.title.trim() || 'Link'}](${item.url.trim()})${descPart}`);
      }
      lines.push('');
    }
    return lines.join('\n').trim() + '\n';
  }, [siteName, siteSummary, siteDetails, links]);

  const robotsOutput = useMemo(() => {
    const disallows = disallowPaths
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const lines: string[] = ['# Standard Search Crawlers', 'User-agent: *'];
    if (allowSearch) {
      lines.push('Allow: /');
      for (const d of disallows) lines.push(`Disallow: ${d}`);
    } else {
      lines.push('Disallow: /');
    }

    if (blockedBots.length > 0) {
      lines.push('', '# AI Crawler Directives');
      for (const bot of blockedBots) {
        lines.push(`User-agent: ${bot}`, 'Disallow: /', '');
      }
    }

    if (sitemapUrl.trim()) {
      lines.push(`Sitemap: ${sitemapUrl.trim()}`);
    }
    return lines.join('\n').trim() + '\n';
  }, [sitemapUrl, disallowPaths, allowSearch, blockedBots]);

  const activeOutput = mode === 'llms' ? llmsOutput : robotsOutput;

  const toggleBot = (bot: string) => {
    setBlockedBots((prev) =>
      prev.includes(bot) ? prev.filter((b) => b !== bot) : [...prev, bot]
    );
  };

  const copyOut = async () => {
    try {
      await navigator.clipboard.writeText(activeOutput);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore
    }
  };

  const downloadOut = () => {
    const blob = new Blob([activeOutput], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = mode === 'llms' ? 'llms.txt' : 'robots.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            llms.txt &amp; Robots.txt Generator
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Generate structured llms.txt documentation indexes for AI agents and crawler-aware robots.txt files.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setMode('llms')}
              className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md whitespace-nowrap ${
                mode === 'llms'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              llms.txt
            </button>
            <button
              type="button"
              onClick={() => setMode('robots')}
              className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md whitespace-nowrap ${
                mode === 'robots'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              robots.txt
            </button>
          </div>
          <button
            type="button"
            onClick={copyOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 whitespace-nowrap min-h-[40px]"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            Copy
          </button>
          <button
            type="button"
            onClick={downloadOut}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap min-h-[40px]"
          >
            <Download className="w-4 h-4" />
            Download {mode === 'llms' ? 'llms.txt' : 'robots.txt'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          {mode === 'llms' ? (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Site / Project Name
                </label>
                <input
                  type="text"
                  value={siteName}
                  onChange={(e) => setSiteName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  One-Line Blockquote Summary
                </label>
                <input
                  type="text"
                  value={siteSummary}
                  onChange={(e) => setSiteSummary(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Usage Notes / Context
                </label>
                <textarea
                  rows={2}
                  value={siteDetails}
                  onChange={(e) => setSiteDetails(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Markdown Index Links
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setLinks((prev) => [
                        ...prev,
                        { id: `${Date.now()}`, section: 'Documentation', title: 'New Page', url: 'https://example.com/page', desc: '' },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Link
                  </button>
                </div>

                {links.map((item) => (
                  <div key={item.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <input
                        type="text"
                        value={item.section}
                        onChange={(e) =>
                          setLinks((prev) => prev.map((x) => (x.id === item.id ? { ...x, section: e.target.value } : x)))
                        }
                        placeholder="Section"
                        className="sm:col-span-4 px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) =>
                          setLinks((prev) => prev.map((x) => (x.id === item.id ? { ...x, title: e.target.value } : x)))
                        }
                        placeholder="Page title"
                        className="sm:col-span-7 px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <button
                        type="button"
                        onClick={() => setLinks((prev) => prev.filter((x) => x.id !== item.id))}
                        className="sm:col-span-1 text-slate-400 hover:text-red-600 flex items-center justify-end"
                        aria-label="Remove link"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <input
                      type="url"
                      value={item.url}
                      onChange={(e) =>
                        setLinks((prev) => prev.map((x) => (x.id === item.id ? { ...x, url: e.target.value } : x)))
                      }
                      placeholder="https://..."
                      className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                    />
                    <input
                      type="text"
                      value={item.desc}
                      onChange={(e) =>
                        setLinks((prev) => prev.map((x) => (x.id === item.id ? { ...x, desc: e.target.value } : x)))
                      }
                      placeholder="Brief description of what the page covers"
                      className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                    />
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <label className="flex items-center justify-between cursor-pointer text-sm text-slate-700 dark:text-slate-300">
                <span>Allow standard search engine indexing (User-agent: *)</span>
                <input
                  type="checkbox"
                  checked={allowSearch}
                  onChange={(e) => setAllowSearch(e.target.checked)}
                  className="w-4 h-4 accent-blue-600 rounded"
                />
              </label>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Disallowed Paths (one per line)
                </label>
                <textarea
                  rows={4}
                  value={disallowPaths}
                  onChange={(e) => setDisallowPaths(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Sitemap URL
                </label>
                <input
                  type="url"
                  value={sitemapUrl}
                  onChange={(e) => setSitemapUrl(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Block Specific AI Crawlers
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {AI_BOTS.map((bot) => {
                    const blocked = blockedBots.includes(bot);
                    return (
                      <button
                        key={bot}
                        type="button"
                        onClick={() => toggleBot(bot)}
                        className={`px-3 py-2 text-xs font-mono rounded-lg border text-left transition-colors ${
                          blocked
                            ? 'border-red-500 bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {blocked ? `Block ${bot}` : `Allow ${bot}`}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-sm font-mono font-semibold text-slate-900 dark:text-slate-100">
              {mode === 'llms' ? '/llms.txt' : '/robots.txt'}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">Preview</span>
          </div>
          <pre className="p-4 text-xs font-mono text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-950 overflow-x-auto max-h-[520px] leading-relaxed whitespace-pre-wrap">
            {activeOutput}
          </pre>
        </div>
      </div>
    </div>
  );
};
