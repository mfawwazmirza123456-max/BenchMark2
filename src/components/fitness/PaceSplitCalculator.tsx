import React, { useMemo, useState } from 'react';
import { formatDuration } from '../../utils/formatters';
import { EducationalNotice } from './EducationalNotice';

const RACE_PRESETS = [
  { label: '1 Mile', km: 1.60934 },
  { label: '5K', km: 5 },
  { label: '10K', km: 10 },
  { label: 'Half Marathon', km: 21.0975 },
  { label: 'Marathon', km: 42.195 },
];

export const PaceSplitCalculator: React.FC = () => {
  const [solveFor, setSolveFor] = useState<'time' | 'pace'>('time');
  const [distanceKm, setDistanceKm] = useState<number>(10);
  const [paceMin, setPaceMin] = useState<number>(5);
  const [paceSec, setPaceSec] = useState<number>(0);
  const [paceUnit, setPaceUnit] = useState<'km' | 'mi'>('km');

  const [targetHrs, setTargetHrs] = useState<number>(0);
  const [targetMins, setTargetMins] = useState<number>(48);
  const [targetSecs, setTargetSecs] = useState<number>(0);

  const calc = useMemo(() => {
    const distKm = Math.max(0.1, distanceKm);
    const distMi = distKm / 1.60934;

    let secPerKm: number;
    let totalSeconds: number;

    if (solveFor === 'time') {
      const inputSec = paceMin * 60 + paceSec;
      secPerKm = paceUnit === 'km' ? inputSec : inputSec / 1.60934;
      totalSeconds = secPerKm * distKm;
    } else {
      totalSeconds = Math.max(10, targetHrs * 3600 + targetMins * 60 + targetSecs);
      secPerKm = totalSeconds / distKm;
    }

    const secPerMi = secPerKm * 1.60934;
    const speedKmh = secPerKm > 0 ? 3600 / secPerKm : 0;
    const speedMph = secPerMi > 0 ? 3600 / secPerMi : 0;

    // Build split table (up to 45 checkpoints)
    const splits: Array<{ label: string; cumulative: string; mileEquiv: string }> = [];
    const wholeKms = Math.floor(distKm);
    const step = distKm > 25 ? 2 : 1;
    for (let k = step; k <= wholeKms; k += step) {
      splits.push({
        label: `${k} km`,
        cumulative: formatDuration(secPerKm * k),
        mileEquiv: `${(k / 1.60934).toFixed(2)} mi`,
      });
    }
    if (distKm - wholeKms > 0.02 || distKm % step !== 0) {
      splits.push({
        label: `Finish (${distKm.toFixed(2)} km)`,
        cumulative: formatDuration(totalSeconds),
        mileEquiv: `${distMi.toFixed(2)} mi`,
      });
    }

    return {
      totalSeconds,
      secPerKm,
      secPerMi,
      speedKmh: speedKmh.toFixed(2),
      speedMph: speedMph.toFixed(2),
      splits,
    };
  }, [solveFor, distanceKm, paceMin, paceSec, paceUnit, targetHrs, targetMins, targetSecs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Pace &amp; Split Calculator
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Convert between running pace, finish time, and speed across metric and imperial race distances.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setSolveFor('time')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
              solveFor === 'time'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Solve Finish Time
          </button>
          <button
            type="button"
            onClick={() => setSolveFor('pace')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
              solveFor === 'pace'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Solve Required Pace
          </button>
        </div>
      </div>

      <EducationalNotice formulaNote="Assumes even-effort pacing; actual race splits vary with terrain elevation, wind, and hydration." />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Race Distance Presets
            </label>
            <div className="flex flex-wrap gap-1.5">
              {RACE_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setDistanceKm(p.km)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap ${
                    Math.abs(distanceKm - p.km) < 0.01
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Custom Distance (km)
            </label>
            <input
              type="number"
              min={0.1}
              max={250}
              step={0.1}
              value={distanceKm}
              onChange={(e) => setDistanceKm(Math.max(0.1, Number(e.target.value) || 0.1))}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          {solveFor === 'time' ? (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Target Pace (min : sec)
                </label>
                <div className="flex gap-1">
                  {(['km', 'mi'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setPaceUnit(u)}
                      className={`px-2 py-0.5 text-[11px] font-mono rounded border ${
                        paceUnit === u
                          ? 'border-blue-600 text-blue-700 dark:text-blue-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500'
                      }`}
                    >
                      /{u}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={paceMin}
                  onChange={(e) => setPaceMin(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                  aria-label="Pace minutes"
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
                <input
                  type="number"
                  min={0}
                  max={59}
                  value={paceSec}
                  onChange={(e) => setPaceSec(Math.max(0, Math.min(59, Number(e.target.value) || 0)))}
                  aria-label="Pace seconds"
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Goal Finish Time (H : M : S)
              </label>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min={0}
                  max={24}
                  value={targetHrs}
                  onChange={(e) => setTargetHrs(Math.max(0, Number(e.target.value) || 0))}
                  aria-label="Target hours"
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
                <input
                  type="number"
                  min={0}
                  max={59}
                  value={targetMins}
                  onChange={(e) => setTargetMins(Math.max(0, Math.min(59, Number(e.target.value) || 0)))}
                  aria-label="Target minutes"
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
                <input
                  type="number"
                  min={0}
                  max={59}
                  value={targetSecs}
                  onChange={(e) => setTargetSecs(Math.max(0, Math.min(59, Number(e.target.value) || 0)))}
                  aria-label="Target seconds"
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          )}

          {/* Output Summary */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 grid grid-cols-2 gap-4">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Finish Time</div>
              <div className="mt-0.5 text-2xl font-mono font-bold text-slate-900 dark:text-slate-50">
                {formatDuration(calc.totalSeconds)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Speed</div>
              <div className="mt-0.5 text-lg font-mono font-semibold text-slate-900 dark:text-slate-100">
                {calc.speedKmh} km/h
              </div>
              <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {calc.speedMph} mph
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Pace / km</div>
              <div className="mt-0.5 text-lg font-mono font-semibold text-blue-600 dark:text-blue-400">
                {formatDuration(calc.secPerKm)} /km
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Pace / mile</div>
              <div className="mt-0.5 text-lg font-mono font-semibold text-blue-600 dark:text-blue-400">
                {formatDuration(calc.secPerMi)} /mi
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Checkpoint Split Schedule
            </h2>
          </div>
          <div className="max-h-[430px] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-950 text-xs text-slate-500 dark:text-slate-400 sticky top-0">
                <tr>
                  <th className="px-5 py-2.5 text-left font-medium">Checkpoint</th>
                  <th className="px-5 py-2.5 text-right font-medium">Miles</th>
                  <th className="px-5 py-2.5 text-right font-medium">Elapsed Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {calc.splits.map((s) => (
                  <tr key={s.label} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                      {s.label}
                    </td>
                    <td className="px-5 py-2.5 text-right font-mono text-slate-500 dark:text-slate-400">
                      {s.mileEquiv}
                    </td>
                    <td className="px-5 py-2.5 text-right font-mono font-semibold text-slate-900 dark:text-slate-100">
                      {s.cumulative}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
