import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import { SUITE_LABELS, SUITE_ORDER, SuiteId, TOOLS_CATALOG, ToolId } from '../types/tools';

interface DirectoryOverviewProps {
  activeSuiteFilter: SuiteId | 'all';
  onSelectSuiteFilter: (suite: SuiteId | 'all') => void;
  onSelectTool: (tool: ToolId) => void;
}

export const DirectoryOverview: React.FC<DirectoryOverviewProps> = ({
  activeSuiteFilter,
  onSelectSuiteFilter,
  onSelectTool,
}) => {
  const [query, setQuery] = useState<string>('');

  const filteredSuites = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SUITE_ORDER.filter((s) => activeSuiteFilter === 'all' || activeSuiteFilter === s)
      .map((suiteId) => {
        const tools = TOOLS_CATALOG.filter((t) => {
          if (t.suite !== suiteId) return false;
          if (!q) return true;
          return (
            t.name.toLowerCase().includes(q) ||
            t.shortDesc.toLowerCase().includes(q) ||
            t.capabilitySummary.toLowerCase().includes(q)
          );
        });
        return { suiteId, meta: SUITE_LABELS[suiteId], tools };
      })
      .filter((group) => group.tools.length > 0);
  }, [activeSuiteFilter, query]);

  return (
    <div className="space-y-8">
      {/* Header & Filter Bar */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-6 space-y-5">
        <div className="max-w-2xl">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
            Browser-native tools for AI workflows, local privacy, design, and finance
          </h1>
          <p className="mt-2.5 text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            Thirty focused utilities executing locally in your browser with zero server uploads. Filter by workflow suite or launch any tool directly.
          </p>
        </div>

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto">
            <button
              type="button"
              onClick={() => onSelectSuiteFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeSuiteFilter === 'all'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              All ({TOOLS_CATALOG.length})
            </button>
            {SUITE_ORDER.map((suiteId) => (
              <button
                key={suiteId}
                type="button"
                onClick={() => onSelectSuiteFilter(suiteId)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeSuiteFilter === suiteId
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {SUITE_LABELS[suiteId].navLabel}
              </button>
            ))}
          </div>

          <div className="relative w-full xl:w-72 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${TOOLS_CATALOG.length} utilities...`}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Suite Groups */}
      {filteredSuites.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No utilities match &ldquo;{query}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              onSelectSuiteFilter('all');
            }}
            className="px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {filteredSuites.map((group, groupIdx) => (
            <section key={group.suiteId} className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    {String(groupIdx + 1).padStart(2, '0')}. {group.meta.title}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                    {group.meta.subtitle}
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400 shrink-0">
                  {group.tools.length} tools
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {group.tools.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => onSelectTool(tool.id)}
                    className="group text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-blue-500 rounded-xl p-5 transition-colors flex flex-col justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          {tool.name}
                        </h3>
                        <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        {tool.shortDesc}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                      {tool.capabilitySummary}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
