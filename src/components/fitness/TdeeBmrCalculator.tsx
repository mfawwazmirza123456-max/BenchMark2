import React, { useMemo, useState } from 'react';
import { EducationalNotice } from './EducationalNotice';

const ACTIVITY_LEVELS = [
  { id: 'sedentary', factor: 1.2, label: 'Sedentary', desc: 'Desk work, minimal structured exercise' },
  { id: 'light', factor: 1.375, label: 'Lightly Active', desc: 'Light exercise or sports 1–3 days/week' },
  { id: 'moderate', factor: 1.55, label: 'Moderately Active', desc: 'Moderate training 3–5 days/week' },
  { id: 'very', factor: 1.725, label: 'Very Active', desc: 'Hard exercise 6–7 days/week' },
  { id: 'athlete', factor: 1.9, label: 'Physical / Endurance', desc: 'Twice-daily training or physical labor' },
];

export const TdeeBmrCalculator: React.FC = () => {
  const [unit, setUnit] = useState<'metric' | 'imperial'>('metric');
  const [sex, setSex] = useState<'male' | 'female'>('male');
  const [age, setAge] = useState<number>(30);
  const [weightKg, setWeightKg] = useState<number>(75);
  const [heightCm, setHeightCm] = useState<number>(178);
  const [bodyFatPct, setBodyFatPct] = useState<string>('');
  const [activityFactor, setActivityFactor] = useState<number>(1.55);

  const weightLbs = Math.round(weightKg * 2.20462);
  const totalInches = Math.round(heightCm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;

  const updateImperialWeight = (lbs: number) => {
    setWeightKg(Math.max(30, Math.min(250, lbs / 2.20462)));
  };

  const updateImperialHeight = (ft: number, inch: number) => {
    const cm = (Math.max(3, ft) * 12 + Math.max(0, Math.min(11, inch))) * 2.54;
    setHeightCm(Math.max(100, Math.min(240, cm)));
  };

  const results = useMemo(() => {
    const mifflin =
      10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161);

    const bf = parseFloat(bodyFatPct);
    const hasBf = Number.isFinite(bf) && bf >= 4 && bf <= 60;
    const leanMassKg = hasBf ? weightKg * (1 - bf / 100) : null;
    const katch = leanMassKg !== null ? 370 + 21.6 * leanMassKg : null;

    const primaryBmr = katch !== null ? katch : mifflin;
    const tdee = primaryBmr * activityFactor;

    const targets = [
      { label: 'Moderate Fat Loss (-500 kcal)', kcal: Math.max(1200, Math.round(tdee - 500)), rate: '~0.45 kg / 1 lb per week loss' },
      { label: 'Mild Deficit (-250 kcal)', kcal: Math.max(1200, Math.round(tdee - 250)), rate: '~0.23 kg / 0.5 lb per week loss' },
      { label: 'Maintenance (TDEE)', kcal: Math.round(tdee), rate: 'Weight stability baseline' },
      { label: 'Lean Surplus (+250 kcal)', kcal: Math.round(tdee + 250), rate: 'Gradual muscle gain focus' },
      { label: 'Standard Surplus (+500 kcal)', kcal: Math.round(tdee + 500), rate: 'Higher energy surplus' },
    ];

    return {
      mifflin: Math.round(mifflin),
      katch: katch !== null ? Math.round(katch) : null,
      primaryBmr: Math.round(primaryBmr),
      tdee: Math.round(tdee),
      formulaUsed: katch !== null ? 'Katch-McArdle (lean mass)' : 'Mifflin-St Jeor',
      targets,
    };
  }, [weightKg, heightCm, age, sex, bodyFatPct, activityFactor]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            TDEE &amp; BMR Calorie Calculator
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Estimate resting Basal Metabolic Rate and Total Daily Energy Expenditure using Mifflin-St Jeor or Katch-McArdle.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setUnit('metric')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
              unit === 'metric'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Metric (kg / cm)
          </button>
          <button
            type="button"
            onClick={() => setUnit('imperial')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
              unit === 'imperial'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Imperial (lb / ft)
          </button>
        </div>
      </div>

      <EducationalNotice formulaNote="Uses the Mifflin-St Jeor (1990) equation, or Katch-McArdle when body fat percentage is supplied." />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Sex (Equation Constant)
              </label>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {(['male', 'female'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSex(s)}
                    className={`py-1.5 text-xs font-medium capitalize rounded-md ${
                      sex === s
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Age (years)
              </label>
              <input
                type="number"
                min={14}
                max={99}
                value={age}
                onChange={(e) => setAge(Math.max(14, Math.min(99, Number(e.target.value) || 18)))}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {unit === 'metric' ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Weight (kg)
                </label>
                <input
                  type="number"
                  min={30}
                  max={250}
                  step={0.5}
                  value={Math.round(weightKg * 10) / 10}
                  onChange={(e) => setWeightKg(Math.max(30, Math.min(250, Number(e.target.value) || 30)))}
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Height (cm)
                </label>
                <input
                  type="number"
                  min={100}
                  max={240}
                  value={Math.round(heightCm)}
                  onChange={(e) => setHeightCm(Math.max(100, Math.min(240, Number(e.target.value) || 100)))}
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Weight (lb)
                </label>
                <input
                  type="number"
                  min={70}
                  max={550}
                  value={weightLbs}
                  onChange={(e) => updateImperialWeight(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Height (ft)
                </label>
                <input
                  type="number"
                  min={3}
                  max={7}
                  value={feet}
                  onChange={(e) => updateImperialHeight(Number(e.target.value), inches)}
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Height (in)
                </label>
                <input
                  type="number"
                  min={0}
                  max={11}
                  value={inches}
                  onChange={(e) => updateImperialHeight(feet, Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Body Fat % (optional — enables Katch-McArdle)
            </label>
            <input
              type="number"
              min={4}
              max={60}
              step={0.5}
              value={bodyFatPct}
              onChange={(e) => setBodyFatPct(e.target.value)}
              placeholder="Leave blank for Mifflin-St Jeor"
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Weekly Activity Level
            </label>
            <div className="space-y-1.5">
              {ACTIVITY_LEVELS.map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => setActivityFactor(lvl.factor)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-left transition-colors ${
                    activityFactor === lvl.factor
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 dark:border-blue-500'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {lvl.label}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {lvl.desc}
                    </div>
                  </div>
                  <span className="font-mono text-xs font-medium text-slate-700 dark:text-slate-300 ml-2">
                    ×{lvl.factor}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Results Column */}
        <div className="lg:col-span-7 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Maintenance TDEE
              </div>
              <div className="mt-1 text-3xl font-mono font-bold text-slate-900 dark:text-slate-50">
                {results.tdee.toLocaleString()} <span className="text-base font-normal text-slate-500">kcal/day</span>
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Active equation: {results.formulaUsed}
              </div>
            </div>
            <div className="sm:border-l sm:border-slate-100 sm:dark:border-slate-800 sm:pl-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Basal Metabolic Rate (BMR)
              </div>
              <div className="mt-1 text-3xl font-mono font-bold text-slate-900 dark:text-slate-50">
                {results.primaryBmr.toLocaleString()} <span className="text-base font-normal text-slate-500">kcal/day</span>
              </div>
              <div className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400">
                Mifflin: {results.mifflin} kcal{results.katch ? ` · Katch: ${results.katch} kcal` : ''}
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Goal-Based Daily Energy Targets
              </h2>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {results.targets.map((row) => (
                <div
                  key={row.label}
                  className="px-5 py-3.5 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {row.label}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {row.rate}
                    </div>
                  </div>
                  <div className="text-right font-mono text-base font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {row.kcal.toLocaleString()} kcal
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
