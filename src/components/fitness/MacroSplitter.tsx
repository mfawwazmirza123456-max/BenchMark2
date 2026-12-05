import React, { useState } from 'react';
import { EducationalNotice } from './EducationalNotice';

interface MacroPreset {
  id: string;
  label: string;
  p: number;
  c: number;
  f: number;
  note: string;
}

const MACRO_PRESETS: MacroPreset[] = [
  { id: 'balanced', label: 'Balanced', p: 30, c: 40, f: 30, note: 'General active maintenance' },
  { id: 'high-protein', label: 'High Protein', p: 35, c: 35, f: 30, note: 'Strength & fat-loss retention' },
  { id: 'endurance', label: 'Endurance', p: 20, c: 55, f: 25, note: 'Running & high-volume aerobic work' },
  { id: 'lower-carb', label: 'Lower Carb', p: 35, c: 20, f: 45, note: 'Reduced glycemic load split' },
];

export const MacroSplitter: React.FC = () => {
  const [calories, setCalories] = useState<number>(2400);
  const [bodyWeightKg, setBodyWeightKg] = useState<number>(75);
  const [meals, setMeals] = useState<number>(4);
  const [proteinPct, setProteinPct] = useState<number>(30);
  const [carbPct, setCarbPct] = useState<number>(40);
  const [fatPct, setFatPct] = useState<number>(30);
  const [activePreset, setActivePreset] = useState<string>('balanced');

  const applyPreset = (p: MacroPreset) => {
    setActivePreset(p.id);
    setProteinPct(p.p);
    setCarbPct(p.c);
    setFatPct(p.f);
  };

  // Auto-balance remaining macros so total always equals 100%
  const handleProteinChange = (val: number) => {
    setActivePreset('custom');
    const p = Math.max(10, Math.min(60, val));
    const remaining = 100 - p;
    const currentRest = carbPct + fatPct || 1;
    const c = Math.round((carbPct / currentRest) * remaining);
    const f = remaining - c;
    setProteinPct(p);
    setCarbPct(c);
    setFatPct(f);
  };

  const handleCarbChange = (val: number) => {
    setActivePreset('custom');
    const maxC = 100 - proteinPct - 10;
    const c = Math.max(5, Math.min(maxC, val));
    const f = 100 - proteinPct - c;
    setCarbPct(c);
    setFatPct(f);
  };

  const proteinKcal = Math.round((calories * proteinPct) / 100);
  const carbKcal = Math.round((calories * carbPct) / 100);
  const fatKcal = Math.max(0, calories - proteinKcal - carbKcal);

  const proteinG = Math.round(proteinKcal / 4);
  const carbG = Math.round(carbKcal / 4);
  const fatG = Math.round(fatKcal / 9);

  const proteinPerKg = bodyWeightKg > 0 ? (proteinG / bodyWeightKg).toFixed(2) : '0.00';

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Macro Splitter
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Convert daily calorie targets into exact protein, carbohydrate, and fat grams per day and per meal.
        </p>
      </div>

      <EducationalNotice formulaNote="Protein and carbohydrates provide 4 kcal/g; dietary fat provides 9 kcal/g." />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Daily Calories (kcal)
              </label>
              <input
                type="number"
                min={1000}
                max={7000}
                step={50}
                value={calories}
                onChange={(e) => setCalories(Math.max(1000, Math.min(7000, Number(e.target.value) || 1000)))}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Body Weight (kg)
              </label>
              <input
                type="number"
                min={30}
                max={250}
                value={bodyWeightKg}
                onChange={(e) => setBodyWeightKg(Math.max(30, Math.min(250, Number(e.target.value) || 30)))}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Distribution Preset
            </label>
            <div className="grid grid-cols-2 gap-2">
              {MACRO_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className={`p-2.5 rounded-lg border text-left transition-colors ${
                    activePreset === p.id
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 dark:border-blue-500'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {p.label} ({p.p}/{p.c}/{p.f})
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {p.note}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-4">
            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span className="text-slate-700 dark:text-slate-300">Protein</span>
                <span className="font-mono text-slate-900 dark:text-slate-100">{proteinPct}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={60}
                value={proteinPct}
                onChange={(e) => handleProteinChange(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span className="text-slate-700 dark:text-slate-300">Carbohydrates</span>
                <span className="font-mono text-slate-900 dark:text-slate-100">{carbPct}%</span>
              </div>
              <input
                type="range"
                min={5}
                max={Math.max(10, 90 - proteinPct)}
                value={carbPct}
                onChange={(e) => handleCarbChange(Number(e.target.value))}
                className="w-full accent-emerald-600"
              />
            </div>
            <div className="flex justify-between text-xs font-medium pt-1">
              <span className="text-slate-700 dark:text-slate-300">Dietary Fat (auto-balanced)</span>
              <span className="font-mono text-slate-900 dark:text-slate-100">{fatPct}%</span>
            </div>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Meals Per Day
            </label>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {[3, 4, 5].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMeals(m)}
                  className={`py-1.5 text-xs font-medium rounded-md ${
                    meals === m
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {m} Meals
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          {/* Proportional Split Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Energy Distribution ({calories.toLocaleString()} kcal)</span>
              <span className="font-mono">Protein density: {proteinPerKg} g/kg</span>
            </div>
            <div className="h-3 w-full rounded-full overflow-hidden flex">
              <div className="bg-blue-600" style={{ width: `${proteinPct}%` }} />
              <div className="bg-emerald-500" style={{ width: `${carbPct}%` }} />
              <div className="bg-amber-500" style={{ width: `${fatPct}%` }} />
            </div>
            <div className="grid grid-cols-3 gap-4 pt-2">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Protein ({proteinPct}%)</div>
                <div className="mt-0.5 text-2xl font-mono font-bold text-slate-900 dark:text-slate-50">
                  {proteinG}g
                </div>
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {proteinKcal} kcal/day
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Carbs ({carbPct}%)</div>
                <div className="mt-0.5 text-2xl font-mono font-bold text-slate-900 dark:text-slate-50">
                  {carbG}g
                </div>
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {carbKcal} kcal/day
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Fat ({fatPct}%)</div>
                <div className="mt-0.5 text-2xl font-mono font-bold text-slate-900 dark:text-slate-50">
                  {fatG}g
                </div>
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {fatKcal} kcal/day
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Average Per-Meal Target ({meals} meals/day)
              </h2>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                {Math.round(calories / meals)} kcal / meal
              </span>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-950 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-2.5 text-left font-medium">Macronutrient</th>
                  <th className="px-5 py-2.5 text-right font-medium">Daily Total</th>
                  <th className="px-5 py-2.5 text-right font-medium">Per Meal</th>
                  <th className="px-5 py-2.5 text-right font-medium">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                <tr>
                  <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">Protein</td>
                  <td className="px-5 py-3 text-right font-mono">{proteinG} g</td>
                  <td className="px-5 py-3 text-right font-mono font-semibold">{Math.round(proteinG / meals)} g</td>
                  <td className="px-5 py-3 text-right font-mono text-slate-500">{proteinPct}%</td>
                </tr>
                <tr>
                  <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">Carbohydrates</td>
                  <td className="px-5 py-3 text-right font-mono">{carbG} g</td>
                  <td className="px-5 py-3 text-right font-mono font-semibold">{Math.round(carbG / meals)} g</td>
                  <td className="px-5 py-3 text-right font-mono text-slate-500">{carbPct}%</td>
                </tr>
                <tr>
                  <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">Dietary Fat</td>
                  <td className="px-5 py-3 text-right font-mono">{fatG} g</td>
                  <td className="px-5 py-3 text-right font-mono font-semibold">{Math.round(fatG / meals)} g</td>
                  <td className="px-5 py-3 text-right font-mono text-slate-500">{fatPct}%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
