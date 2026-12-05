import React, { useMemo, useState } from 'react';
import { Check, Copy, Plus, Trash2 } from 'lucide-react';

interface CityOption {
  label: string;
  tz: string;
}

const CITIES: CityOption[] = [
  { label: 'San Francisco (PT)', tz: 'America/Los_Angeles' },
  { label: 'New York (ET)', tz: 'America/New_York' },
  { label: 'Toronto (ET)', tz: 'America/Toronto' },
  { label: 'Sao Paulo (BRT)', tz: 'America/Sao_Paulo' },
  { label: 'London (UK)', tz: 'Europe/London' },
  { label: 'Berlin (CET)', tz: 'Europe/Berlin' },
  { label: 'Dubai (GST)', tz: 'Asia/Dubai' },
  { label: 'Bengaluru (IST)', tz: 'Asia/Kolkata' },
  { label: 'Singapore (SGT)', tz: 'Asia/Singapore' },
  { label: 'Tokyo (JST)', tz: 'Asia/Tokyo' },
  { label: 'Sydney (AET)', tz: 'Australia/Sydney' },
];

function getLocalHourAndFormatted(baseUtcDate: Date, utcHourOffset: number, tz: string) {
  const target = new Date(baseUtcDate.getTime() + utcHourOffset * 3600 * 1000);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hour: 'numeric',
    minute: '2-digit',
    hour12: false,
    weekday: 'short',
  }).formatToParts(target);

  const hourVal = Number(parts.find((p) => p.type === 'hour')?.value ?? '0') % 24;
  const weekday = parts.find((p) => p.type === 'weekday')?.value ?? '';
  const clock24 = `${String(hourVal).padStart(2, '0')}:00`;
  const clock12 = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(target);

  return { hourVal, weekday, clock24, clock12 };
}

export const TimezoneOverlapFinder: React.FC = () => {
  const [selectedTzs, setSelectedTzs] = useState<string[]>([
    'America/Los_Angeles',
    'America/New_York',
    'Europe/London',
    'Asia/Singapore',
  ]);
  const [workStart, setWorkStart] = useState<number>(9);
  const [workEnd, setWorkEnd] = useState<number>(18);
  const [selectedUtcHour, setSelectedUtcHour] = useState<number>(14);
  const [copied, setCopied] = useState<boolean>(false);

  const baseMidnightUtc = useMemo(() => {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0));
  }, []);

  const hoursGrid = useMemo(() => {
    return Array.from({ length: 24 }, (_, utcH) => {
      const cityStates = selectedTzs.map((tz) => {
        const info = getLocalHourAndFormatted(baseMidnightUtc, utcH, tz);
        const inCore = info.hourVal >= workStart && info.hourVal < workEnd;
        const inStretch = info.hourVal >= Math.max(7, workStart - 2) && info.hourVal <= Math.min(21, workEnd + 2);
        return { tz, ...info, inCore, inStretch };
      });
      const allCore = cityStates.every((c) => c.inCore);
      const allHumane = cityStates.every((c) => c.inStretch);
      return { utcH, cityStates, allCore, allHumane };
    });
  }, [selectedTzs, baseMidnightUtc, workStart, workEnd]);

  const activeSlot = hoursGrid[selectedUtcHour] || hoursGrid[0];

  const addCity = (tz: string) => {
    if (selectedTzs.includes(tz) || selectedTzs.length >= 5) return;
    setSelectedTzs((prev) => [...prev, tz]);
  };

  const removeCity = (tz: string) => {
    if (selectedTzs.length <= 2) return;
    setSelectedTzs((prev) => prev.filter((x) => x !== tz));
  };

  const copySummary = async () => {
    const lines = activeSlot.cityStates.map((c) => {
      const cityLabel = CITIES.find((x) => x.tz === c.tz)?.label || c.tz;
      return `${cityLabel}: ${c.clock12} (${c.weekday})`;
    });
    const text = `Proposed Meeting Time (${String(selectedUtcHour).padStart(2, '0')}:00 UTC):\n` + lines.join('\n');
    try {
      await navigator.clipboard.writeText(text);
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
            Meeting Timezone Overlap Finder
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Compare up to 5 global cities side by side with DST-aware timezones to spot humane overlap windows.
          </p>
        </div>

        <button
          type="button"
          onClick={copySummary}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap shrink-0 min-h-[40px]"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copied ? 'Copied Meeting Times' : 'Copy Selected Slot'}
        </button>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 items-center">
        <div className="md:col-span-5 flex items-center gap-2">
          <select
            aria-label="Add city timezone"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                addCity(e.target.value);
                e.target.value = '';
              }
            }}
            disabled={selectedTzs.length >= 5}
            className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:opacity-50"
          >
            <option value="">+ Add city (max 5)...</option>
            {CITIES.filter((c) => !selectedTzs.includes(c.tz)).map((c) => (
              <option key={c.tz} value={c.tz}>
                {c.label}
              </option>
            ))}
          </select>
          <span className="inline-flex items-center gap-1 text-xs text-slate-500 whitespace-nowrap">
            <Plus className="w-3.5 h-3.5" />
            {selectedTzs.length}/5
          </span>
        </div>

        <div className="md:col-span-7 flex flex-wrap items-center justify-end gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-600 dark:text-slate-400">Core Hours:</span>
            <select
              value={workStart}
              onChange={(e) => setWorkStart(Number(e.target.value))}
              className="px-2 py-1 font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {[7, 8, 9, 10].map((h) => (
                <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
              ))}
            </select>
            <span>to</span>
            <select
              value={workEnd}
              onChange={(e) => setWorkEnd(Number(e.target.value))}
              className="px-2 py-1 font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {[16, 17, 18, 19, 20].map((h) => (
                <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-emerald-500/80 inline-block" /> Core work
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-amber-400/70 inline-block" /> Stretch
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-slate-200 dark:bg-slate-800 inline-block" /> Off-hours
            </span>
          </div>
        </div>
      </div>

      {/* Selected Time Readout Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {activeSlot.cityStates.map((c) => {
          const cityMeta = CITIES.find((x) => x.tz === c.tz);
          return (
            <div
              key={c.tz}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">
                  {cityMeta?.label || c.tz}
                </div>
                {selectedTzs.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeCity(c.tz)}
                    aria-label={`Remove ${c.tz}`}
                    className="text-slate-400 hover:text-red-600 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div className="text-xl font-mono font-bold text-slate-900 dark:text-slate-50">
                {c.clock12}
              </div>
              <div
                className={`text-[11px] font-medium ${
                  c.inCore
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : c.inStretch
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-slate-400'
                }`}
              >
                {c.weekday} · {c.inCore ? 'Core hours' : c.inStretch ? 'Stretch hour' : 'Sleep / off'}
              </div>
            </div>
          );
        })}
      </div>

      {/* 24-Hour Interactive Scrub Grid */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            Click any column or scrub slider ({String(selectedUtcHour).padStart(2, '0')}:00 UTC selected)
          </span>
          <span className="font-mono text-slate-500">
            {activeSlot.allCore
              ? 'All cities in core hours'
              : activeSlot.allHumane
                ? 'Humane stretch overlap'
                : 'Off-hours for at least 1 city'}
          </span>
        </div>

        <input
          type="range"
          min={0}
          max={23}
          value={selectedUtcHour}
          onChange={(e) => setSelectedUtcHour(Number(e.target.value))}
          className="w-full accent-blue-600"
        />

        <div className="overflow-x-auto">
          <div className="min-w-[760px] space-y-1.5">
            {selectedTzs.map((tz, rowIdx) => {
              const cityLabel = CITIES.find((x) => x.tz === tz)?.label || tz;
              return (
                <div key={tz} className="grid grid-cols-[150px_repeat(24,minmax(0,1fr))] gap-1 items-center">
                  <div className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate pr-2">
                    {cityLabel}
                  </div>
                  {hoursGrid.map((slot) => {
                    const cell = slot.cityStates[rowIdx];
                    const isSelected = slot.utcH === selectedUtcHour;
                    return (
                      <button
                        key={slot.utcH}
                        type="button"
                        onClick={() => setSelectedUtcHour(slot.utcH)}
                        title={`${cityLabel}: ${cell.clock24}`}
                        className={`h-8 rounded text-[10px] font-mono transition-colors ${
                          cell.inCore
                            ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-200'
                            : cell.inStretch
                              ? 'bg-amber-400/25 text-amber-800 dark:text-amber-200'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                        } ${isSelected ? 'ring-2 ring-blue-600 font-bold' : ''}`}
                      >
                        {cell.hourVal}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
