import React, { useEffect, useMemo, useState } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { CURRENCIES, formatCurrency } from '../../utils/formatters';

interface SubscriptionItem {
  id: string;
  name: string;
  category: string;
  amount: number;
  cadence: 'monthly' | 'annual';
  active: boolean;
}

const DEFAULT_SUBS: SubscriptionItem[] = [
  { id: '1', name: 'Cloud Hosting & Postgres', category: 'Infrastructure', amount: 42, cadence: 'monthly', active: true },
  { id: '2', name: 'Workspace Email & Drive', category: 'Operations', amount: 14, cadence: 'monthly', active: true },
  { id: '3', name: 'Design & Prototyping Suite', category: 'Design', amount: 180, cadence: 'annual', active: true },
  { id: '4', name: 'Error Tracking & Analytics', category: 'Monitoring', amount: 29, cadence: 'monthly', active: true },
  { id: '5', name: 'Domains & DNS Registrar', category: 'Infrastructure', amount: 96, cadence: 'annual', active: true },
  { id: '6', name: 'Unused Stock Media Plan', category: 'Media', amount: 19, cadence: 'monthly', active: false },
];

const STORAGE_KEY = 'benchwork_saas_audit_v1';

export const SaasBurnAudit: React.FC = () => {
  const [currency, setCurrency] = useState<string>('USD');
  const [subs, setSubs] = useState<SubscriptionItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore
    }
    return DEFAULT_SUBS;
  });

  const [newName, setNewName] = useState<string>('');
  const [newCategory, setNewCategory] = useState<string>('Software');
  const [newAmount, setNewAmount] = useState<number>(20);
  const [newCadence, setNewCadence] = useState<'monthly' | 'annual'>('monthly');

  // Break-even model
  const [productPriceMonthly, setProductPriceMonthly] = useState<number>(19);
  const [paymentFeePct, setPaymentFeePct] = useState<number>(3.5);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(subs));
    } catch {
      // Ignore
    }
  }, [subs]);

  const audit = useMemo(() => {
    let monthlyActive = 0;
    let monthlyPaused = 0;
    const byCategory = new Map<string, number>();

    for (const s of subs) {
      const equivMonthly = s.cadence === 'monthly' ? s.amount : s.amount / 12;
      if (s.active) {
        monthlyActive += equivMonthly;
        byCategory.set(s.category, (byCategory.get(s.category) || 0) + equivMonthly);
      } else {
        monthlyPaused += equivMonthly;
      }
    }

    const annualActive = monthlyActive * 12;
    const annualPausedSavings = monthlyPaused * 12;
    const netPerSubscriber = Math.max(0.5, productPriceMonthly * (1 - paymentFeePct / 100));
    const breakEvenSubscribers = Math.ceil(monthlyActive / netPerSubscriber);

    return {
      monthlyActive,
      annualActive,
      monthlyPaused,
      annualPausedSavings,
      breakEvenSubscribers,
      categories: Array.from(byCategory.entries()).sort((a, b) => b[1] - a[1]),
    };
  }, [subs, productPriceMonthly, paymentFeePct]);

  const addSub = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setSubs((prev) => [
      ...prev,
      {
        id: `${Date.now()}`,
        name: newName.trim(),
        category: newCategory.trim() || 'General',
        amount: Math.max(0, newAmount),
        cadence: newCadence,
        active: true,
      },
    ]);
    setNewName('');
    setNewAmount(15);
  };

  const toggleSub = (id: string) => {
    setSubs((prev) => prev.map((s) => (s.id === id ? { ...s, active: !s.active } : s)));
  };

  const removeSub = (id: string) => {
    setSubs((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            SaaS Subscription &amp; Burn-Rate Audit
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Combine monthly and annual subscriptions into true annualized spend and calculate break-even customer targets.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            aria-label="Currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 min-h-[40px]"
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>{c.label}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setSubs(DEFAULT_SUBS)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 min-h-[40px]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Sample
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">True Monthly Burn</div>
          <div className="mt-1 text-2xl font-mono font-bold text-slate-900 dark:text-slate-50">
            {formatCurrency(audit.monthlyActive, currency, 2)}
          </div>
          <div className="text-xs font-mono text-slate-500">
            {subs.filter((s) => s.active).length} active plans
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Annualized Spend</div>
          <div className="mt-1 text-2xl font-mono font-bold text-blue-600 dark:text-blue-400">
            {formatCurrency(audit.annualActive, currency)}
          </div>
          <div className="text-xs font-mono text-slate-500">12-month total run rate</div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Break-Even Customers</div>
          <div className="mt-1 text-2xl font-mono font-bold text-slate-900 dark:text-slate-50">
            {audit.breakEvenSubscribers} <span className="text-sm font-normal text-slate-500">users</span>
          </div>
          <div className="text-xs font-mono text-slate-500">
            At {formatCurrency(productPriceMonthly, currency)}/mo ARPU
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Paused / Cut Savings</div>
          <div className="mt-1 text-2xl font-mono font-bold text-emerald-600 dark:text-emerald-400">
            {formatCurrency(audit.annualPausedSavings, currency)}
          </div>
          <div className="text-xs font-mono text-slate-500">Saved per year</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <form onSubmit={addSub} className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Add Subscription
            </h2>
            <input
              type="text"
              placeholder="Service name (e.g. Figma, Vercel)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Category"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <select
                value={newCadence}
                onChange={(e) => setNewCadence(e.target.value as 'monthly' | 'annual')}
                className="px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="monthly">Monthly</option>
                <option value="annual">Annual</option>
              </select>
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                min={0}
                step={1}
                value={newAmount}
                onChange={(e) => setNewAmount(Number(e.target.value) || 0)}
                className="flex-1 px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
          </form>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Break-Even Pricing Assumptions
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">
                  Your Plan Price ({currency}/mo)
                </label>
                <input
                  type="number"
                  min={1}
                  value={productPriceMonthly}
                  onChange={(e) => setProductPriceMonthly(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">
                  Processing Fee (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  step={0.5}
                  value={paymentFeePct}
                  onChange={(e) => setPaymentFeePct(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Subscription Ledger (toggle active to simulate cuts)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-950 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2.5 text-left font-medium">Keep</th>
                  <th className="px-4 py-2.5 text-left font-medium">Service</th>
                  <th className="px-4 py-2.5 text-right font-medium">Billed</th>
                  <th className="px-4 py-2.5 text-right font-medium">Monthly Eq.</th>
                  <th className="px-4 py-2.5 text-right font-medium">Annual Eq.</th>
                  <th className="px-3 py-2.5"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {subs.map((s) => {
                  const monthlyEq = s.cadence === 'monthly' ? s.amount : s.amount / 12;
                  const annualEq = monthlyEq * 12;
                  return (
                    <tr key={s.id} className={!s.active ? 'opacity-50' : ''}>
                      <td className="px-4 py-2.5">
                        <input
                          type="checkbox"
                          checked={s.active}
                          onChange={() => toggleSub(s.id)}
                          aria-label={`Toggle ${s.name}`}
                          className="w-4 h-4 accent-blue-600 rounded"
                        />
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="font-medium text-slate-900 dark:text-slate-100">{s.name}</div>
                        <div className="text-xs text-slate-500">{s.category} · {s.cadence}</div>
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs text-slate-600 dark:text-slate-400">
                        {formatCurrency(s.amount, currency)}/{s.cadence === 'monthly' ? 'mo' : 'yr'}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-medium">
                        {formatCurrency(monthlyEq, currency, 2)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold">
                        {formatCurrency(annualEq, currency)}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => removeSub(s.id)}
                          aria-label={`Remove ${s.name}`}
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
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
