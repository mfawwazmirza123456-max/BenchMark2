import React, { useEffect, useState } from 'react';
import { Plus, Printer, RotateCcw, Trash2 } from 'lucide-react';
import { CURRENCIES, formatCurrency } from '../../utils/formatters';

interface LineItem {
  id: string;
  description: string;
  qty: number;
  unitPrice: number;
}

interface InvoiceState {
  docType: 'INVOICE' | 'RECEIPT';
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  currency: string;
  fromName: string;
  fromDetails: string;
  toName: string;
  toDetails: string;
  taxEnabled: boolean;
  taxLabel: string;
  taxRate: number;
  discountPct: number;
  notes: string;
  items: LineItem[];
}

const DEFAULT_INVOICE: InvoiceState = {
  docType: 'INVOICE',
  invoiceNumber: 'INV-2026-042',
  issueDate: new Date().toISOString().slice(0, 10),
  dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
  currency: 'USD',
  fromName: 'Northstar Product Studio LLC',
  fromDetails: '240 Market Street, Suite 400\nSan Francisco, CA 94105\nbilling@northstarstudio.example',
  toName: 'Meridian Logistics Ltd.',
  toDetails: '18 Bishopsgate\nLondon EC2N 4BQ, United Kingdom\nap@meridianlogistics.example',
  taxEnabled: true,
  taxLabel: 'VAT',
  taxRate: 0,
  discountPct: 0,
  notes: 'Payment due within 14 days via Wise / ACH transfer. Thank you for your business.',
  items: [
    { id: '1', description: 'Product Architecture & Design System Sprint', qty: 1, unitPrice: 3200 },
    { id: '2', description: 'Frontend Performance Optimization (hours)', qty: 14, unitPrice: 125 },
  ],
};

const STORAGE_KEY = 'benchwork_invoice_v1';

export const InvoiceGenerator: React.FC = () => {
  const [inv, setInv] = useState<InvoiceState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore
    }
    return DEFAULT_INVOICE;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(inv));
    } catch {
      // Ignore
    }
  }, [inv]);

  const subtotal = inv.items.reduce((s, i) => s + i.qty * i.unitPrice, 0);
  const discountAmt = subtotal * (inv.discountPct / 100);
  const afterDiscount = Math.max(0, subtotal - discountAmt);
  const taxAmt = inv.taxEnabled ? afterDiscount * (inv.taxRate / 100) : 0;
  const grandTotal = afterDiscount + taxAmt;

  const updateItem = (id: string, patch: Partial<LineItem>) => {
    setInv((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const addItem = () => {
    setInv((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        { id: `${Date.now()}`, description: 'Consulting / Deliverable', qty: 1, unitPrice: 500 },
      ],
    }));
  };

  const removeItem = (id: string) => {
    setInv((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.id !== id),
    }));
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Invoice &amp; Receipt Generator (No Signup)
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Auto-saved locally in your browser with multi-currency formatting, tax/VAT toggles, and clean PDF print export.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setInv(DEFAULT_INVOICE)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 min-h-[40px]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap min-h-[40px]"
          >
            <Printer className="w-4 h-4" />
            Save / Print PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Editor Panel */}
        <div className="no-print xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(['INVOICE', 'RECEIPT'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setInv({ ...inv, docType: t })}
                  className={`py-1.5 text-xs font-semibold rounded-md ${
                    inv.docType === t
                      ? 'bg-white dark:bg-slate-900 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <select
              value={inv.currency}
              onChange={(e) => setInv({ ...inv, currency: e.target.value })}
              className="px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>{c.label}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Number</label>
              <input
                type="text"
                value={inv.invoiceNumber}
                onChange={(e) => setInv({ ...inv, invoiceNumber: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Issue Date</label>
              <input
                type="date"
                value={inv.issueDate}
                onChange={(e) => setInv({ ...inv, issueDate: e.target.value })}
                className="w-full px-2 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Due Date</label>
              <input
                type="date"
                value={inv.dueDate}
                onChange={(e) => setInv({ ...inv, dueDate: e.target.value })}
                className="w-full px-2 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">From (Sender)</label>
              <input
                type="text"
                value={inv.fromName}
                onChange={(e) => setInv({ ...inv, fromName: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs font-medium rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <textarea
                rows={3}
                value={inv.fromDetails}
                onChange={(e) => setInv({ ...inv, fromDetails: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">Bill To (Client)</label>
              <input
                type="text"
                value={inv.toName}
                onChange={(e) => setInv({ ...inv, toName: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs font-medium rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <textarea
                rows={3}
                value={inv.toDetails}
                onChange={(e) => setInv({ ...inv, toDetails: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          {/* Line Items Editor */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Line Items</span>
              <button
                type="button"
                onClick={addItem}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400"
              >
                <Plus className="w-3.5 h-3.5" /> Add Row
              </button>
            </div>
            {inv.items.map((item) => (
              <div key={item.id} className="grid grid-cols-12 gap-1.5 items-center">
                <input
                  type="text"
                  value={item.description}
                  onChange={(e) => updateItem(item.id, { description: e.target.value })}
                  className="col-span-6 px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <input
                  type="number"
                  min={1}
                  value={item.qty}
                  onChange={(e) => updateItem(item.id, { qty: Math.max(0, Number(e.target.value) || 0) })}
                  className="col-span-2 px-2 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <input
                  type="number"
                  min={0}
                  value={item.unitPrice}
                  onChange={(e) => updateItem(item.id, { unitPrice: Math.max(0, Number(e.target.value) || 0) })}
                  className="col-span-3 px-2 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  className="col-span-1 text-slate-400 hover:text-red-600 flex justify-end"
                  aria-label="Delete item"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-3 grid grid-cols-3 gap-2 items-end">
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 pb-1.5">
              <input
                type="checkbox"
                checked={inv.taxEnabled}
                onChange={(e) => setInv({ ...inv, taxEnabled: e.target.checked })}
                className="w-4 h-4 accent-blue-600 rounded"
              />
              Include Tax
            </label>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Tax Label / %</label>
              <div className="flex gap-1">
                <input
                  type="text"
                  value={inv.taxLabel}
                  disabled={!inv.taxEnabled}
                  onChange={(e) => setInv({ ...inv, taxLabel: e.target.value })}
                  className="w-16 px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <input
                  type="number"
                  min={0}
                  max={50}
                  step={0.5}
                  disabled={!inv.taxEnabled}
                  value={inv.taxRate}
                  onChange={(e) => setInv({ ...inv, taxRate: Math.max(0, Number(e.target.value) || 0) })}
                  className="w-16 px-2 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Discount (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={inv.discountPct}
                onChange={(e) => setInv({ ...inv, discountPct: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })}
                className="w-full px-2 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Payment Instructions / Notes
            </label>
            <textarea
              rows={2}
              value={inv.notes}
              onChange={(e) => setInv({ ...inv, notes: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
        </div>

        {/* Printable Document Preview */}
        <div className="xl:col-span-7 print-sheet bg-white text-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 sm:p-10 space-y-8 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 pb-6">
            <div>
              <div className="text-xs font-mono tracking-wider text-slate-500">{inv.docType}</div>
              <h2 className="text-2xl font-bold text-slate-900 mt-0.5">{inv.fromName}</h2>
              <p className="text-xs text-slate-600 whitespace-pre-line mt-1 leading-relaxed">
                {inv.fromDetails}
              </p>
            </div>
            <div className="sm:text-right text-xs space-y-1">
              <div className="font-mono font-bold text-base text-slate-900">{inv.invoiceNumber}</div>
              <div className="text-slate-500">
                Issued: <span className="font-mono text-slate-800">{inv.issueDate}</span>
              </div>
              <div className="text-slate-500">
                {inv.docType === 'RECEIPT' ? 'Paid:' : 'Due:'}{' '}
                <span className="font-mono text-slate-800">{inv.dueDate}</span>
              </div>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-500 mb-1">Bill To</div>
            <div className="text-sm font-semibold text-slate-900">{inv.toName}</div>
            <p className="text-xs text-slate-600 whitespace-pre-line mt-0.5 leading-relaxed">
              {inv.toDetails}
            </p>
          </div>

          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-300 text-xs text-slate-500">
                <th className="py-2 text-left font-medium">Description</th>
                <th className="py-2 text-right font-medium">Qty</th>
                <th className="py-2 text-right font-medium">Rate</th>
                <th className="py-2 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {inv.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-3 text-slate-900">{item.description}</td>
                  <td className="py-3 text-right font-mono text-slate-600">{item.qty}</td>
                  <td className="py-3 text-right font-mono text-slate-600">
                    {formatCurrency(item.unitPrice, inv.currency, 2)}
                  </td>
                  <td className="py-3 text-right font-mono font-semibold text-slate-900">
                    {formatCurrency(item.qty * item.unitPrice, inv.currency, 2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-full sm:w-64 space-y-2 text-sm border-t border-slate-200 pt-4">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono">{formatCurrency(subtotal, inv.currency, 2)}</span>
              </div>
              {inv.discountPct > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount ({inv.discountPct}%)</span>
                  <span className="font-mono">-{formatCurrency(discountAmt, inv.currency, 2)}</span>
                </div>
              )}
              {inv.taxEnabled && (
                <div className="flex justify-between text-slate-600">
                  <span>{inv.taxLabel} ({inv.taxRate}%)</span>
                  <span className="font-mono">{formatCurrency(taxAmt, inv.currency, 2)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-base text-slate-900 border-t border-slate-300 pt-2">
                <span>{inv.docType === 'RECEIPT' ? 'Amount Paid' : 'Total Due'}</span>
                <span className="font-mono">{formatCurrency(grandTotal, inv.currency, 2)}</span>
              </div>
            </div>
          </div>

          {inv.notes.trim() && (
            <div className="border-t border-slate-200 pt-5 text-xs text-slate-600">
              <div className="font-semibold text-slate-800 mb-1">Notes &amp; Payment Details</div>
              <p className="leading-relaxed">{inv.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
