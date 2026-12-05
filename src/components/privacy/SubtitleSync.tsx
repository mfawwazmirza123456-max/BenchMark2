import React, { useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Upload } from 'lucide-react';

interface Cue {
  startMs: number;
  endMs: number;
  text: string;
}

const SAMPLE_SRT = `1
00:00:01,200 --> 00:00:04,100
[Music] Welcome back to our engineering walkthrough.

2
00:00:04,350 --> 00:00:08,500
Today we are removing server round-trips by running media processing locally.

3
00:00:08,800 --> 00:00:12,400
Notice how shifting timestamps by 500 milliseconds aligns the spoken intro.

4
00:00:12,700 --> 00:00:16,250
[Applause] You can also convert captions into a clean paragraph transcript.`;

function parseTimestampMs(raw: string): number {
  const clean = raw.trim().replace(',', '.');
  const parts = clean.split(':');
  if (parts.length === 3) {
    const h = Number(parts[0]) || 0;
    const m = Number(parts[1]) || 0;
    const s = Number(parts[2]) || 0;
    return Math.round((h * 3600 + m * 60 + s) * 1000);
  }
  if (parts.length === 2) {
    const m = Number(parts[0]) || 0;
    const s = Number(parts[1]) || 0;
    return Math.round((m * 60 + s) * 1000);
  }
  return 0;
}

function formatTs(ms: number, separator: ',' | '.'): string {
  const safe = Math.max(0, Math.round(ms));
  const hrs = Math.floor(safe / 3600000);
  const mins = Math.floor((safe % 3600000) / 60000);
  const secs = Math.floor((safe % 60000) / 1000);
  const rem = safe % 1000;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}${separator}${String(rem).padStart(3, '0')}`;
}

function parseSubtitles(raw: string): Cue[] {
  const normalized = raw.replace(/\r\n/g, '\n').replace(/^WEBVTT[^\n]*\n+/, '');
  const blocks = normalized.split(/\n{2,}/);
  const cues: Cue[] = [];

  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trimEnd());
    const arrowIdx = lines.findIndex((l) => l.includes('-->'));
    if (arrowIdx === -1) continue;
    const [startStr, endStr] = lines[arrowIdx].split('-->');
    const startMs = parseTimestampMs(startStr);
    const endMs = parseTimestampMs((endStr || '').split(' ')[0]);
    const text = lines.slice(arrowIdx + 1).join('\n').trim();
    if (text) cues.push({ startMs, endMs, text });
  }
  return cues;
}

export const SubtitleSync: React.FC = () => {
  const [rawInput, setRawInput] = useState<string>(SAMPLE_SRT);
  const [offsetMs, setOffsetMs] = useState<number>(0);
  const [outputMode, setOutputMode] = useState<'srt' | 'vtt' | 'article'>('srt');
  const [stripAnnotations, setStripAnnotations] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const parsed = useMemo(() => parseSubtitles(rawInput), [rawInput]);

  const formattedOutput = useMemo(() => {
    const shifted = parsed.map((c) => {
      const text = stripAnnotations
        ? c.text
            .replace(/<[^>]+>/g, '')
            .replace(/\[(?:Music|Applause|Laughter|Silence|Sound)\]/gi, '')
            .replace(/\s{2,}/g, ' ')
            .trim()
        : c.text;
      return {
        startMs: Math.max(0, c.startMs + offsetMs),
        endMs: Math.max(100, c.endMs + offsetMs),
        text,
      };
    }).filter((c) => c.text.length > 0);

    if (outputMode === 'article') {
      const joined = shifted.map((c) => c.text.replace(/\n+/g, ' ')).join(' ');
      // Split into clean ~3-sentence paragraphs
      const sentences = joined.match(/[^.!?]+[.!?]+(\s|$)/g) || [joined];
      const paragraphs: string[] = [];
      for (let i = 0; i < sentences.length; i += 3) {
        paragraphs.push(sentences.slice(i, i + 3).join('').trim());
      }
      return paragraphs.join('\n\n');
    }

    if (outputMode === 'vtt') {
      return (
        'WEBVTT\n\n' +
        shifted
          .map((c) => `${formatTs(c.startMs, '.')} --> ${formatTs(c.endMs, '.')}\n${c.text}`)
          .join('\n\n')
      );
    }

    return shifted
      .map((c, idx) => `${idx + 1}\n${formatTs(c.startMs, ',')} --> ${formatTs(c.endMs, ',')}\n${c.text}`)
      .join('\n\n');
  }, [parsed, offsetMs, outputMode, stripAnnotations]);

  const copyOut = async () => {
    try {
      await navigator.clipboard.writeText(formattedOutput);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore
    }
  };

  const downloadOut = () => {
    const ext = outputMode === 'article' ? 'txt' : outputMode;
    const blob = new Blob([formattedOutput], { type: 'text/plain;charset=utf-8' });
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u;
    a.download = `subtitles.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(u);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Subtitle (.srt / .vtt) Sync &amp; Translator Formatter
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Shift cue timestamps by milliseconds, convert between SRT and WebVTT, or extract clean prose transcripts.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 whitespace-nowrap min-h-[40px]"
          >
            <Upload className="w-4 h-4" />
            Load .srt / .vtt
          </button>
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
            Download .{outputMode === 'article' ? 'txt' : outputMode}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".srt,.vtt,.txt"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) setRawInput(await f.text());
            }}
          />
        </div>
      </div>

      {/* Sync Controls */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 items-center">
        <div className="md:col-span-5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Time Shift (ms):
          </span>
          <input
            type="number"
            step={100}
            value={offsetMs}
            onChange={(e) => setOffsetMs(Number(e.target.value) || 0)}
            className="w-28 px-2.5 py-1.5 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          {[-1000, -500, 500, 1000].map((delta) => (
            <button
              key={delta}
              type="button"
              onClick={() => setOffsetMs((prev) => prev + delta)}
              className="px-2.5 py-1 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {delta > 0 ? `+${delta}` : delta}
            </button>
          ))}
        </div>

        <div className="md:col-span-4 flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          {(
            [
              { id: 'srt', label: 'SRT' },
              { id: 'vtt', label: 'WebVTT' },
              { id: 'article', label: 'Clean Article' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setOutputMode(tab.id)}
              className={`flex-1 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                outputMode === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <label className="md:col-span-3 flex items-center justify-end gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={stripAnnotations}
            onChange={(e) => setStripAnnotations(e.target.checked)}
            className="w-4 h-4 accent-blue-600 rounded"
          />
          Strip [Music] &amp; HTML tags
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <div className="flex justify-between text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Source Subtitles ({parsed.length} cues detected)
            </span>
            <button type="button" onClick={() => setOffsetMs(0)} className="text-slate-500 hover:text-slate-900">
              Reset Offset
            </button>
          </div>
          <textarea
            rows={14}
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            className="w-full p-3.5 text-xs font-mono leading-relaxed rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <div className="flex justify-between text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Synced Output ({outputMode.toUpperCase()})
            </span>
            <span className="font-mono text-slate-500">Offset: {offsetMs >= 0 ? `+${offsetMs}` : offsetMs} ms</span>
          </div>
          <textarea
            rows={14}
            readOnly
            value={formattedOutput}
            className="w-full p-3.5 text-xs font-mono leading-relaxed rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200"
          />
        </div>
      </div>
    </div>
  );
};
