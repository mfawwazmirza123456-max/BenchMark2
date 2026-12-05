import React, { useMemo, useState } from 'react';
import { EducationalNotice } from './EducationalNotice';

const PERCENTAGES = [
  { pct: 100, reps: '1 rep', zone: 'Maximal Neural Effort' },
  { pct: 95, reps: '2 reps', zone: 'Peak Strength' },
  { pct: 90, reps: '3–4 reps', zone: 'Heavy Strength' },
  { pct: 85, reps: '5–6 reps', zone: 'Strength / Myofibrillar' },
  { pct: 80, reps: '7–8 reps', zone: 'Strength-Hypertrophy' },
  { pct: 75, reps: '9–10 reps', zone: 'Hypertrophy' },
  { pct: 70, reps: '11–12 reps', zone: 'Hypertrophy / Volume' },
  { pct: 65, reps: '13–15 reps', zone: 'Volume / Conditioning' },
  { pct: 60, reps: '16–18 reps', zone: 'Muscular Endurance' },
  { pct: 50, reps: '20+ reps', zone: 'Warm-up / Technique' },
];

export const OneRepMaxEstimator: React.FC = () => {
  const [unit, setUnit] = useState<'kg' | 'lb'>('kg');
  const [weight, setWeight] = useState<number>(100);
  const [reps, setReps] = useState<number>(5);

  const estimates = useMemo(() => {
    const w = Math.max(1, weight);
    const r = Math.max(1, Math.min(15, reps));
    if (r === 1) {
      return { epley: w, brzycki: w, lombardi: w, average: w };
    }
    const epley = w * (1 + r / 30);
    const brzycki = w * (36 / (37 - r));
    const lombardi = w * Math.pow(r, 0.1);
    const average = (epley + brzycki + lombardi) / 3;
    return {
      epley: Math.round(epley * 10) / 10,
      brzycki: Math.round(brzycki * 10) / 10,
      lombardi: Math.round(lombardi * 10) / 10,
      average: Math.round(average * 10) / 10,
    };
  }, [weight, reps]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            One-Rep Max (1RM) Estimator
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Estimate maximal single-repetition capacity and percentage training zones from submaximal sets.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0">
          {(['kg', 'lb'] as const).map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => setUnit(u)}
              className={`px-3.5 py-1.5 text-xs font-mono font-medium uppercase rounded-md ${
                unit === u
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {u}
            </button>
          ))}
        </div>
      </div>

      <EducationalNotice formulaNote="Combines Epley, Brzycki, and Lombardi submaximal strength models. Accuracy is highest between 2 and 10 repetitions." />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Weight Lifted ({unit})
            </label>
            <input
              type="number"
              min={1}
              max={1000}
              step={2.5}
              value={weight}
              onChange={(e) => setWeight(Math.max(1, Number(e.target.value) || 1))}
              className="w-full px-3 py-2.5 text-base font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              <span>Repetitions Completed</span>
              <span className="font-mono text-slate-900 dark:text-slate-100">{reps} reps</span>
            </div>
            <input
              type="range"
              min={1}
              max={15}
              step={1}
              value={reps}
              onChange={(e) => setReps(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
            <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
              <span>1</span>
              <span>5</span>
              <span>10</span>
              <span>15</span>
            </div>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2.5">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Consensus Average 1RM</div>
              <div className="text-3xl font-mono font-bold text-slate-900 dark:text-slate-50 mt-0.5">
                {estimates.average} <span className="text-base font-normal text-slate-500">{unit}</span>
              </div>
            </div>
            <div className="pt-2 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Epley Formula</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">{estimates.epley} {unit}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Brzycki Formula</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">{estimates.brzycki} {unit}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Lombardi Formula</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">{estimates.lombardi} {unit}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Training Percentage &amp; Rep Chart
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-950 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-2.5 text-left font-medium">% of 1RM</th>
                  <th className="px-5 py-2.5 text-right font-medium">Target Load</th>
                  <th className="px-5 py-2.5 text-right font-medium">Est. Reps</th>
                  <th className="px-5 py-2.5 text-left font-medium">Primary Training Adaptation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {PERCENTAGES.map((row) => {
                  const load = Math.round(((estimates.average * row.pct) / 100) * 2) / 2;
                  return (
                    <tr key={row.pct} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-2.5 font-mono font-semibold text-slate-900 dark:text-slate-100">
                        {row.pct}%
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono font-semibold text-blue-600 dark:text-blue-400">
                        {load} {unit}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono text-slate-600 dark:text-slate-300">
                        {row.reps}
                      </td>
                      <td className="px-5 py-2.5 text-slate-600 dark:text-slate-400">{row.zone}</td>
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
