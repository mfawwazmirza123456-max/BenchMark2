import React, { useEffect, useMemo, useState } from 'react';
import { Download, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { CURRENCIES, downloadCsv, formatCurrency } from '../../utils/formatters';

interface BudgetItem {
  id: string;
  category: string;
  item: string;
  estimated: number;
  actual: number;
}

const DEFAULT_ITEMS: BudgetItem[] = [
  { id: '1', category: 'Kitchen', item: 'Cabinetry, countertops & hardware', estimated: 14500, actual: 14200 },
  { id: '2', category: 'Kitchen', item: 'Appliances & ventilation hood', estimated: 4800, actual: 5150 },
  { id: '3', category: 'Bathroom', item: 'Tile waterproofing, vanity & fixtures', estimated: 7200, actual: 6900 },
  { id: '4', category: 'Flooring', item: 'Engineered oak planks & subfloor prep', estimated: 6400, actual: 6400 },
  { id: '5', category: 'Electrical & HVAC', item: 'Panel upgrade, recessed lighting & outlets', estimated: 4200, actual: 4650 },
  { id: '6', category: 'Paint & Drywall', item: 'Skim coat, primer & low-VOC interior paint', estimated: 2900, actual: 2750 },
  { id: '7', category: 'Permits & Design', item: 'Architectural drawings & municipal permits', estimated: 2400, actual: 2400 },
];

const STORAGE_KEY = 'benchwork_reno_budget_v1';

export const RenovationBudgeter: React.FC = () => {
  const [currency, setCurrency] = useState<string>('USD');
  const [areaSize, setAreaSize] = useState<number>(1450);
  const [areaUnit, setAreaUnit] = useState<'sq ft' | 'sq m'>('sq ft');
  const [contingencyPct, setContingencyPct] = useState<number>(15);

  const [items, setItems] = useState<BudgetItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore
    }
    return DEFAULT_ITEMS;
  });

  const [newCategory, setNewCategory] = useState<string>('Exterior');
  const [newItemName, setNewItemName] = useState<string>('');
  const [newEstimated, setNewEstimated] = useState<number>(2000);
  const [newActual, setNewActual] = useState<number>(0);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore
    }
  }, [items]);

  const totals = useMemo(() => {
    const estimatedSubtotal = items.reduce((s, i) => s + i.estimated, 0);
    const actualSubtotal = items.reduce((s, i) => s + i.actual, 0);
    const contingencyReserve = estimatedSubtotal * (contingencyPct / 100);
    const totalBudgetWithContingency = estimatedSubtotal + contingencyReserve;
    const variance = estimatedSubtotal - actualSubtotal;
    const costPerArea = areaSize > 0 ? totalBudgetWithContingency / areaSize : 0;

    const byCategory = new Map<string, number>();
    for (const i of items) {
      byCategory.set(i.category, (byCategory.get(i.category) || 0) + i.estimated);
    }
    const categories = Array.from(byCategory.entries()).sort((a, b) => b[1] - a[1]);

    return {
      estimatedSubtotal,
      actualSubtotal,
      contingencyReserve,
      totalBudgetWithContingency,
      variance,
      costPerArea,
      categories,
    };
  }, [items, contingencyPct, areaSize]);

  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;
    setItems((prev) => [
      ...prev,
      {
        id: `${Date.now()}`,
        category: newCategory.trim() || 'General',
        item: newItemName.trim(),
        estimated: Math.max(0, newEstimated),
        actual: Math.max(0, newActual),
      },
    ]);
    setNewItemName('');
    setNewEstimated(1500);
    setNewActual(0);
  };

  const updateItemField = (id: string, field: 'estimated' | 'actual', val: number) => {
    setItems((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: Math.max(0, val) } : row))
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((row) => row.id !== id));
  };

  const exportCsv = () => {
    downloadCsv(
      'renovation-budget.csv',
      ['Category', 'Scope Item', 'Estimated', 'Actual', 'Variance'],
      items.map((i) => [i.category, i.item, i.estimated, i.actual, i.estimated - i.actual])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Renovation Budgeter
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Track room-by-room scope estimates, actual contractor spend, contingency reserves, and unit area costs.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            aria-label="Currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 min-h-[40px]"
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setItems(DEFAULT_ITEMS)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 whitespace-nowrap min-h-[40px]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Sample
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap min-h-[40px]"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Planned (+{contingencyPct}% Buffer)</div>
          <div className="mt-1 text-2xl font-mono font-bold text-slate-900 dark:text-slate-50">
            {formatCurrency(totals.totalBudgetWithContingency, currency)}
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Base: {formatCurrency(totals.estimatedSubtotal, currency)}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Contingency Reserve</div>
          <div className="mt-1 text-2xl font-mono font-bold text-blue-600 dark:text-blue-400">
            {formatCurrency(totals.contingencyReserve, currency)}
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {contingencyPct}% unallocated buffer
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Actual Spend Logged</div>
          <div className="mt-1 text-2xl font-mono font-bold text-slate-900 dark:text-slate-50">
            {formatCurrency(totals.actualSubtotal, currency)}
          </div>
          <div
            className={`text-xs font-mono ${
              totals.variance >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {totals.variance >= 0
              ? `${formatCurrency(totals.variance, currency)} under base`
              : `${formatCurrency(Math.abs(totals.variance), currency)} over base`}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Cost per {areaUnit}</div>
          <div className="mt-1 text-2xl font-mono font-bold text-slate-900 dark:text-slate-50">
            {formatCurrency(totals.costPerArea, currency, 1)}
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Across {areaSize.toLocaleString()} {areaUnit}
          </div>
        </div>
      </div>

      {/* Controls Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Renovated Area
              </label>
              <input
                type="number"
                min={50}
                step={50}
                value={areaSize}
                onChange={(e) => setAreaSize(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Area Unit
              </label>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {(['sq ft', 'sq m'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setAreaUnit(u)}
                    className={`py-1.5 text-xs font-medium rounded-md ${
                      areaUnit === u
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              <span>Contingency Reserve</span>
              <span className="font-mono text-slate-900 dark:text-slate-100">{contingencyPct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={30}
              step={1}
              value={contingencyPct}
              onChange={(e) => setContingencyPct(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
          </div>

          <form onSubmit={addItem} className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Add Scope Line Item
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Category (e.g. Exterior)"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
              <input
                type="number"
                min={0}
                placeholder="Estimate"
                value={newEstimated}
                onChange={(e) => setNewEstimated(Number(e.target.value) || 0)}
                className="px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <input
              type="text"
              placeholder="Work description (e.g. New double-glazed windows)"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 min-h-[38px]"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Line Item
            </button>
          </form>

          {/* Category Totals */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Allocation by Category
            </div>
            {totals.categories.map(([cat, amt]) => {
              const share = totals.estimatedSubtotal > 0 ? Math.round((amt / totals.estimatedSubtotal) * 100) : 0;
              return (
                <div key={cat} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">{cat}</span>
                    <span className="font-mono text-slate-900 dark:text-slate-100">
                      {formatCurrency(amt, currency)} ({share}%)
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full bg-blue-600" style={{ width: `${share}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Editable Scope Table */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Itemized Renovation Scope ({items.length} items)
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Edit amounts inline · Saved locally
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-950 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2.5 text-left font-medium">Category &amp; Item</th>
                  <th className="px-4 py-2.5 text-right font-medium">Estimate</th>
                  <th className="px-4 py-2.5 text-right font-medium">Actual</th>
                  <th className="px-4 py-2.5 text-right font-medium">Variance</th>
                  <th className="px-3 py-2.5 text-right font-medium"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((row) => {
                  const diff = row.estimated - row.actual;
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="px-4 py-2.5">
                        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {row.category}
                        </div>
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {row.item}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <input
                          type="number"
                          min={0}
                          value={row.estimated}
                          onChange={(e) => updateItemField(row.id, 'estimated', Number(e.target.value) || 0)}
                          className="w-24 px-2 py-1 text-right text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                        />
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <input
                          type="number"
                          min={0}
                          value={row.actual}
                          onChange={(e) => updateItemField(row.id, 'actual', Number(e.target.value) || 0)}
                          className="w-24 px-2 py-1 text-right text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                        />
                      </td>
                      <td
                        className={`px-4 py-2.5 text-right font-mono text-xs font-semibold ${
                          diff >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {diff >= 0 ? `+${formatCurrency(diff, currency)}` : formatCurrency(diff, currency)}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => removeItem(row.id)}
                          aria-label={`Remove ${row.item}`}
                          className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded"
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
