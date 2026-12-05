import React, { useMemo, useState } from 'react';
import { Check, Copy, Sparkles } from 'lucide-react';

const DIRTY_SAMPLE = `# Project\u200B Roadmap\u00A0Overview\n\nHere\u2019s the updated rollout plan:\n\u2022   \u200C**Phase 1:** Infrastructure audit \u2014 complete by Friday\n\u25E6   Verify database backups\u00AD\n\u2022   **Phase 2:**\u00A0Migration & rollout\n\n| Service | Status | Owner |\n| :--- | :---: | ---: |\n| Auth API | Ready | Maya |\n| Billing  | Review | Sam |\n\nNote:\u200D Always verify checksums before deployment.\uFEFF`;

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function inlineMdToHtml(line: string): string {
  let out = escapeHtml(line);
  out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*(.+?)\*/g, '<em>$1</em>');
  out = out.replace(/`([^`]+)`/g, '<code style="background:#f1f5f9;padding:1px 4px;border-radius:3px;">$1</code>');
  return out;
}

function markdownToCleanHtml(md: string): string {
  const lines = md.split('\n');
  const htmlParts: string[] = [];
  let inList = false;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trimEnd();

    // Markdown table block
    if (line.startsWith('|') && i + 1 < lines.length && /^\|[\s:-]+\|/.test(lines[i + 1].trim())) {
      if (inList) {
        htmlParts.push('</ul>');
        inList = false;
      }
      const headerCells = line
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim());
      i += 2; // skip separator row
      const bodyRows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        bodyRows.push(
          lines[i]
            .trim()
            .slice(1, -1)
            .split('|')
            .map((c) => c.trim())
        );
        i++;
      }
      htmlParts.push(
        `<table style="border-collapse:collapse;width:100%;margin:12px 0;"><thead><tr>${headerCells
          .map((c) => `<th style="border:1px solid #cbd5e1;padding:6px 10px;text-align:left;background:#f8fafc;">${inlineMdToHtml(c)}</th>`)
          .join('')}</tr></thead><tbody>${bodyRows
          .map(
            (r) =>
              `<tr>${r
                .map((c) => `<td style="border:1px solid #cbd5e1;padding:6px 10px;">${inlineMdToHtml(c)}</td>`)
                .join('')}</tr>`
          )
          .join('')}</tbody></table>`
      );
      continue;
    }

    if (/^###\s+/.test(line)) {
      if (inList) {
        htmlParts.push('</ul>');
        inList = false;
      }
      htmlParts.push(`<h3>${inlineMdToHtml(line.replace(/^###\s+/, ''))}</h3>`);
    } else if (/^##\s+/.test(line)) {
      if (inList) {
        htmlParts.push('</ul>');
        inList = false;
      }
      htmlParts.push(`<h2>${inlineMdToHtml(line.replace(/^##\s+/, ''))}</h2>`);
    } else if (/^#\s+/.test(line)) {
      if (inList) {
        htmlParts.push('</ul>');
        inList = false;
      }
      htmlParts.push(`<h1>${inlineMdToHtml(line.replace(/^#\s+/, ''))}</h1>`);
    } else if (/^[-*]\s+/.test(line)) {
      if (!inList) {
        htmlParts.push('<ul>');
        inList = true;
      }
      htmlParts.push(`<li>${inlineMdToHtml(line.replace(/^[-*]\s+/, ''))}</li>`);
    } else if (line.trim() === '') {
      if (inList) {
        htmlParts.push('</ul>');
        inList = false;
      }
    } else {
      if (inList) {
        htmlParts.push('</ul>');
        inList = false;
      }
      htmlParts.push(`<p>${inlineMdToHtml(line)}</p>`);
    }
    i++;
  }
  if (inList) htmlParts.push('</ul>');
  return htmlParts.join('\n');
}

export const AiTextCleaner: React.FC = () => {
  const [rawInput, setRawInput] = useState<string>(DIRTY_SAMPLE);
  const [stripMarkdownSyntax, setStripMarkdownSyntax] = useState<boolean>(false);
  const [normalizeQuotes, setNormalizeQuotes] = useState<boolean>(true);
  const [copiedMode, setCopiedMode] = useState<'plain' | 'rich' | null>(null);

  const cleaned = useMemo(() => {
    const zeroWidthMatches = rawInput.match(/[\u200B-\u200D\uFEFF\u00AD\u2060]/g) || [];
    const nbspMatches = rawInput.match(/\u00A0/g) || [];
    const bulletMatches = rawInput.match(/^\s*[\u2022\u25E6\u25AA\u2023\u2043]/gm) || [];

    let out = rawInput
      // Remove invisible zero-width / watermark / soft-hyphen characters
      .replace(/[\u200B-\u200D\uFEFF\u00AD\u2060]/g, '')
      // Convert non-breaking spaces to regular spaces
      .replace(/\u00A0/g, ' ')
      // Normalize Unicode bullets at start of lines to clean markdown '- '
      .replace(/^\s*[\u2022\u25E6\u25AA\u2023\u2043]\s+/gm, '- ')
      // Collapse excess spaces around list items
      .replace(/^-\s{2,}/gm, '- ')
      // Collapse >2 blank lines
      .replace(/\n{3,}/g, '\n\n');

    if (normalizeQuotes) {
      out = out
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/\u2014/g, '--')
        .replace(/\u2013/g, '-');
    }

    if (stripMarkdownSyntax) {
      out = out
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .replace(/\*(.+?)\*/g, '$1')
        .replace(/`([^`]+)`/g, '$1');
    }

    const cleanHtml = markdownToCleanHtml(out);

    return {
      text: out.trim(),
      cleanHtml,
      removedInvisible: zeroWidthMatches.length,
      removedNbsp: nbspMatches.length,
      fixedBullets: bulletMatches.length,
    };
  }, [rawInput, stripMarkdownSyntax, normalizeQuotes]);

  const copyPlain = async () => {
    try {
      await navigator.clipboard.writeText(cleaned.text);
      setCopiedMode('plain');
      setTimeout(() => setCopiedMode(null), 1500);
    } catch {
      // Ignore
    }
  };

  const copyRichHtml = async () => {
    try {
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard.write) {
        const htmlBlob = new Blob([cleaned.cleanHtml], { type: 'text/html' });
        const textBlob = new Blob([cleaned.text], { type: 'text/plain' });
        await navigator.clipboard.write([
          new ClipboardItem({ 'text/html': htmlBlob, 'text/plain': textBlob }),
        ]);
      } else {
        await navigator.clipboard.writeText(cleaned.text);
      }
      setCopiedMode('rich');
      setTimeout(() => setCopiedMode(null), 1500);
    } catch {
      await copyPlain();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            AI Text Cleaner &amp; Markdown-to-Docs Formatter
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Strip hidden Unicode characters, watermark spaces, and broken bullets before pasting into Word, Notion, or email.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={copyPlain}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap min-h-[40px]"
          >
            {copiedMode === 'plain' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            {copiedMode === 'plain' ? 'Copied Text' : 'Copy Clean Text'}
          </button>
          <button
            type="button"
            onClick={copyRichHtml}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap min-h-[40px]"
          >
            {copiedMode === 'rich' ? <Check className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
            {copiedMode === 'rich' ? 'Copied Rich Docs' : 'Copy for Word / Notion'}
          </button>
        </div>
      </div>

      {/* Scrubbing Audit Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 items-center">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Zero-Width / Hidden</div>
          <div className="text-lg font-mono font-bold text-emerald-600 dark:text-emerald-400">
            {cleaned.removedInvisible} stripped
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Non-Breaking Spaces</div>
          <div className="text-lg font-mono font-bold text-slate-900 dark:text-slate-100">
            {cleaned.removedNbsp} fixed
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Unicode Bullets</div>
          <div className="text-lg font-mono font-bold text-slate-900 dark:text-slate-100">
            {cleaned.fixedBullets} normalized
          </div>
        </div>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={normalizeQuotes}
            onChange={(e) => setNormalizeQuotes(e.target.checked)}
            className="w-4 h-4 accent-blue-600 rounded"
          />
          Straighten curly quotes
        </label>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={stripMarkdownSyntax}
            onChange={(e) => setStripMarkdownSyntax(e.target.checked)}
            className="w-4 h-4 accent-blue-600 rounded"
          />
          Strip ** / ## syntax
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Raw AI Output
            </span>
            <button
              type="button"
              onClick={() => setRawInput('')}
              className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
            >
              Clear
            </button>
          </div>
          <textarea
            rows={14}
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            placeholder="Paste text copied from ChatGPT, Claude, or Gemini..."
            className="w-full p-3.5 text-sm font-mono leading-relaxed rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Cleaned Markdown &amp; Docs Output
            </span>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              {cleaned.text.length} chars
            </span>
          </div>
          <textarea
            rows={14}
            readOnly
            value={cleaned.text}
            className="w-full p-3.5 text-sm font-mono leading-relaxed rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200"
          />
        </div>
      </div>
    </div>
  );
};
