import React, { useEffect, useState } from 'react';
import { Plus, RotateCcw, Undo2 } from 'lucide-react';
import { EducationalNotice } from './EducationalNotice';

interface DrinkEntry {
  id: string;
  ml: number;
  time: string;
}

const STORAGE_KEY = 'benchwork_hydration_v1';

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export const HydrationTracker: React.FC = () => {
  const [weightKg, setWeightKg] = useState<number>(72);
  const [exerciseMins, setExerciseMins] = useState<number>(45);
  const [warmClimate, setWarmClimate] = useState<boolean>(false);
  const [customMl, setCustomMl] = useState<number>(300);

  const [historyByDay, setHistoryByDay] = useState<Record<string, DrinkEntry[]>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore storage error
    }
    return {};
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(historyByDay));
    } catch {
      // Ignore storage error
    }
  }, [historyByDay]);

  const today = todayKey();
  const entries = historyByDay[today] || [];
  const consumedMl = entries.reduce((sum, e) => sum + e.ml, 0);

  // Evidence-informed baseline: ~33 ml/kg body weight + ~500 ml per 60 min exercise + 10% warm weather
  const baseMl = weightKg * 33;
  const exerciseAddMl = (exerciseMins / 60) * 500;
  const rawTarget = baseMl + exerciseAddMl;
  const targetMl = Math.round((warmClimate ? rawTarget * 1.1 : rawTarget) / 50) * 50;

  const pct = Math.min(100, Math.round((consumedMl / Math.max(1, targetMl)) * 100));
  const remainingMl = Math.max(0, targetMl - consumedMl);

  const logDrink = (ml: number) => {
    if (ml <= 0) return;
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setHistoryByDay((prev) => ({
      ...prev,
      [today]: [...(prev[today] || []), { id: `${Date.now()}-${Math.random()}`, ml, time: timeStr }],
    }));
  };

  const undoLast = () => {
    setHistoryByDay((prev) => {
      const list = prev[today] || [];
      if (list.length === 0) return prev;
      return { ...prev, [today]: list.slice(0, -1) };
    });
  };

  const resetToday = () => {
    setHistoryByDay((prev) => ({ ...prev, [today]: [] }));
  };

  // Last 7 days summary
  const last7Days = Array.from({ length: 7 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - idx));
    const key = d.toISOString().slice(0, 10);
    const total = (historyByDay[key] || []).reduce((s, e) => s + e.ml, 0);
    return {
      key,
      label: d.toLocaleDateString([], { weekday: 'short' }),
      total,
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Hydration Tracker
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Estimate daily fluid needs from body weight and training duration, and log intake locally in your browser.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={undoLast}
            disabled={entries.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 disabled:opacity-40 whitespace-nowrap min-h-[40px]"
          >
            <Undo2 className="w-3.5 h-3.5" />
            Undo Last
          </button>
          <button
            type="button"
            onClick={resetToday}
            disabled={entries.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 disabled:opacity-40 whitespace-nowrap min-h-[40px]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Today
          </button>
        </div>
      </div>

      <EducationalNotice formulaNote="Estimates ~33 ml/kg baseline plus ~500 ml/hour of exercise. Individual fluid needs vary by sweat rate, humidity, and health conditions." />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Body Weight (kg)
              </label>
              <input
                type="number"
                min={35}
                max={220}
                value={weightKg}
                onChange={(e) => setWeightKg(Math.max(35, Math.min(220, Number(e.target.value) || 35)))}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Exercise (min/day)
              </label>
              <input
                type="number"
                min={0}
                max={300}
                step={5}
                value={exerciseMins}
                onChange={(e) => setExerciseMins(Math.max(0, Math.min(300, Number(e.target.value) || 0)))}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <label className="flex items-center justify-between cursor-pointer py-1">
            <span className="text-sm text-slate-700 dark:text-slate-300">
              Warm / humid environment (+10%)
            </span>
            <input
              type="checkbox"
              checked={warmClimate}
              onChange={(e) => setWarmClimate(e.target.checked)}
              className="w-4 h-4 accent-blue-600 rounded"
            />
          </label>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Quick Log Fluid Intake
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Glass', ml: 250 },
                { label: 'Bottle', ml: 500 },
                { label: 'Flask', ml: 750 },
              ].map((preset) => (
                <button
                  key={preset.ml}
                  type="button"
                  onClick={() => logDrink(preset.ml)}
                  className="py-2.5 px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-center transition-colors"
                >
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    +{preset.ml} ml
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {preset.label}
                  </div>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="number"
                min={50}
                max={2000}
                step={50}
                value={customMl}
                onChange={(e) => setCustomMl(Math.max(50, Number(e.target.value) || 50))}
                className="flex-1 px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => logDrink(customMl)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap min-h-[40px]"
              >
                <Plus className="w-4 h-4" />
                Add ml
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          {/* Today Progress */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Today&apos;s Intake ({today})
                </div>
                <div className="mt-1 text-3xl font-mono font-bold text-slate-900 dark:text-slate-50">
                  {consumedMl.toLocaleString()} <span className="text-base font-normal text-slate-500">/ {targetMl.toLocaleString()} ml</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-mono font-semibold text-blue-600 dark:text-blue-400">
                  {pct}%
                </div>
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {remainingMl > 0 ? `${remainingMl} ml left` : 'Target reached'}
                </div>
              </div>
            </div>

            <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
              Target equals {(targetMl / 1000).toFixed(2)} L ({Math.round(targetMl * 0.033814)} fl oz)
            </div>
          </div>

          {/* 7-Day Rolling Bar Chart + Today Entries */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
                7-Day Intake Log
              </h2>
              <div className="grid grid-cols-7 gap-2 items-end h-36 pt-4">
                {last7Days.map((day) => {
                  const barPct = Math.min(100, Math.round((day.total / Math.max(1, targetMl)) * 100));
                  return (
                    <div key={day.key} className="flex flex-col items-center gap-1.5 h-full justify-end">
                      <div className="w-full flex-1 flex items-end bg-slate-100 dark:bg-slate-800 rounded overflow-hidden">
                        <div
                          className="w-full bg-blue-600 rounded-t transition-all"
                          style={{ height: `${barPct}%` }}
                          title={`${day.total} ml`}
                        />
                      </div>
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {day.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Today&apos;s Entries ({entries.length})
                </h2>
              </div>
              {entries.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  No fluid entries logged yet today. Use the quick presets to start tracking.
                </div>
              ) : (
                <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {[...entries].reverse().map((entry) => (
                    <div key={entry.id} className="px-5 py-2.5 flex items-center justify-between text-xs">
                      <span className="font-mono text-slate-500 dark:text-slate-400">{entry.time}</span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                        +{entry.ml} ml
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
