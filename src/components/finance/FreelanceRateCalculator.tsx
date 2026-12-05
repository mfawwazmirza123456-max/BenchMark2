import React, { useMemo, useState } from 'react';
import { CURRENCIES, formatCurrency } from '../../utils/formatters';

const PLATFORM_PRESETS = [
  { id: 'direct', label: 'Direct Wire / ACH (0%)', pct: 0, flatPerTx: 0 },
  { id: 'stripe', label: 'Stripe Card (2.9% + $0.30)', pct: 2.9, flatPerTx: 0.3 },
  { id: 'paypal', label: 'PayPal Cross-Border (4.4%)', pct: 4.4, flatPerTx: 0.3 },
  { id: 'upwork', label: 'Upwork Freelancer (10%)', pct: 10, flatPerTx: 0 },
  { id: 'fiverr', label: 'Marketplace 20% Fee', pct: 20, flatPerTx: 0 },
];

export const FreelanceRateCalculator: React.FC = () => {
  const [billingMode, setBillingMode] = useState<'hourly' | 'project'>('hourly');
  const [clientCurrency, setClientCurrency] = useState<string>('USD');
  const [homeCurrency, setHomeCurrency] = useState<string>('EUR');
  const [fxRate, setFxRate] = useState<number>(0.92); // 1 client = 0.92 home

  const [hourlyRate, setHourlyRate] = useState<number>(95);
  const [hoursPerWeek, setHoursPerWeek] = useState<number>(32);
  const [billableWeeks, setBillableWeeks] = useState<number>(46);
  const [projectAmount, setProjectAmount] = useState<number>(12000);
  const [invoicesPerYear, setInvoicesPerYear] = useState<number>(12);

  const [platformId, setPlatformId] = useState<string>('stripe');
  const [fxSpreadPct, setFxSpreadPct] = useState<number>(0.5);
  const [annualExpensesHome, setAnnualExpensesHome] = useState<number>(4200);
  const [effectiveTaxPct, setEffectiveTaxPct] = useState<number>(26);

  const handleCurrencyPair = (client: string, home: string) => {
    setClientCurrency(client);
    setHomeCurrency(home);
    if (client === home) setFxRate(1.0);
    else if (client === 'USD' && home === 'EUR') setFxRate(0.92);
    else if (client === 'USD' && home === 'GBP') setFxRate(0.79);
    else if (client === 'USD' && home === 'CAD') setFxRate(1.38);
    else if (client === 'USD' && home === 'AUD') setFxRate(1.53);
    else if (client === 'GBP' && home === 'USD') setFxRate(1.27);
    else if (client === 'EUR' && home === 'USD') setFxRate(1.09);
  };

  const calc = useMemo(() => {
    const platform = PLATFORM_PRESETS.find((p) => p.id === platformId) || PLATFORM_PRESETS[0];
    const totalHoursYr = hoursPerWeek * billableWeeks;
    const grossClient =
      billingMode === 'hourly' ? hourlyRate * totalHoursYr : projectAmount * invoicesPerYear;

    const platformFeesClient =
      grossClient * (platform.pct / 100) + platform.flatPerTx * invoicesPerYear;
    const afterPlatformClient = Math.max(0, grossClient - platformFeesClient);

    const grossHomeBeforeSpread = afterPlatformClient * fxRate;
    const fxSpreadLossHome = grossHomeBeforeSpread * (fxSpreadPct / 100);
    const netReceivedHome = Math.max(0, grossHomeBeforeSpread - fxSpreadLossHome);

    const taxableHome = Math.max(0, netReceivedHome - annualExpensesHome);
    const taxesHome = taxableHome * (effectiveTaxPct / 100);
    const takeHomeAnnual = Math.max(0, netReceivedHome - annualExpensesHome - taxesHome);
    const takeHomeMonthly = takeHomeAnnual / 12;
    const trueHourlyHome =
      billingMode === 'hourly' && totalHoursYr > 0 ? takeHomeAnnual / totalHoursYr : null;

    const grossHomeEquiv = grossClient * fxRate;
    const keptPct = grossHomeEquiv > 0 ? (takeHomeAnnual / grossHomeEquiv) * 100 : 0;

    return {
      grossClient,
      platformFeesClient,
      platformFeesHome: platformFeesClient * fxRate,
      fxSpreadLossHome,
      netReceivedHome,
      taxableHome,
      taxesHome,
      takeHomeAnnual,
      takeHomeMonthly,
      trueHourlyHome,
      keptPct,
      totalHoursYr,
    };
  }, [
    billingMode,
    hourlyRate,
    hoursPerWeek,
    billableWeeks,
    projectAmount,
    invoicesPerYear,
    platformId,
    fxRate,
    fxSpreadPct,
    annualExpensesHome,
    effectiveTaxPct,
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Cross-Border Freelance Rate &amp; Tax Take-Home Calculator
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Convert client billing into real net take-home after platform fees, FX spreads, expenses, and local taxes.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setBillingMode('hourly')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${
              billingMode === 'hourly'
                ? 'bg-white dark:bg-slate-900 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Hourly Rate
          </button>
          <button
            type="button"
            onClick={() => setBillingMode('project')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${
              billingMode === 'project'
                ? 'bg-white dark:bg-slate-900 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Retainer / Project
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Annual Net Take-Home</div>
          <div className="mt-1 text-2xl font-mono font-bold text-emerald-600 dark:text-emerald-400">
            {formatCurrency(calc.takeHomeAnnual, homeCurrency)}
          </div>
          <div className="text-xs font-mono text-slate-500">
            {calc.keptPct.toFixed(1)}% of gross retained
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Monthly Take-Home</div>
          <div className="mt-1 text-2xl font-mono font-bold text-slate-900 dark:text-slate-50">
            {formatCurrency(calc.takeHomeMonthly, homeCurrency)}
          </div>
          <div className="text-xs font-mono text-slate-500">12-month smoothed</div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {calc.trueHourlyHome !== null ? 'True Net Hourly Rate' : 'Annual Gross Billed'}
          </div>
          <div className="mt-1 text-2xl font-mono font-bold text-blue-600 dark:text-blue-400">
            {calc.trueHourlyHome !== null
              ? formatCurrency(calc.trueHourlyHome, homeCurrency, 2)
              : formatCurrency(calc.grossClient, clientCurrency)}
          </div>
          <div className="text-xs font-mono text-slate-500">
            {calc.trueHourlyHome !== null
              ? `Across ${calc.totalHoursYr.toLocaleString()} billable hrs`
              : `${invoicesPerYear} invoices/yr`}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Platform + FX Fee Drag</div>
          <div className="mt-1 text-2xl font-mono font-bold text-amber-600 dark:text-amber-400">
            {formatCurrency(calc.platformFeesHome + calc.fxSpreadLossHome, homeCurrency)}
          </div>
          <div className="text-xs font-mono text-slate-500">
            Lost before local tax
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Client Currency
              </label>
              <select
                value={clientCurrency}
                onChange={(e) => handleCurrencyPair(e.target.value, homeCurrency)}
                className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>{c.code}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Home Currency
              </label>
              <select
                value={homeCurrency}
                onChange={(e) => handleCurrencyPair(clientCurrency, e.target.value)}
                className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>{c.code}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                FX Rate (1 {clientCurrency})
              </label>
              <input
                type="number"
                min={0.01}
                step={0.01}
                value={fxRate}
                onChange={(e) => setFxRate(Math.max(0.01, Number(e.target.value) || 1))}
                className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          {billingMode === 'hourly' ? (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Rate ({clientCurrency}/hr)
                </label>
                <input
                  type="number"
                  min={1}
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Billable Hrs / Wk
                </label>
                <input
                  type="number"
                  min={1}
                  max={80}
                  value={hoursPerWeek}
                  onChange={(e) => setHoursPerWeek(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Weeks / Year
                </label>
                <input
                  type="number"
                  min={1}
                  max={52}
                  value={billableWeeks}
                  onChange={(e) => setBillableWeeks(Math.max(1, Math.min(52, Number(e.target.value) || 46)))}
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Project / Retainer ({clientCurrency})
                </label>
                <input
                  type="number"
                  min={100}
                  step={250}
                  value={projectAmount}
                  onChange={(e) => setProjectAmount(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Invoices Per Year
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={invoicesPerYear}
                  onChange={(e) => setInvoicesPerYear(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Payment / Platform Fee
            </label>
            <select
              value={platformId}
              onChange={(e) => setPlatformId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {PLATFORM_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                FX Spread (%)
              </label>
              <input
                type="number"
                min={0}
                max={10}
                step={0.1}
                value={fxSpreadPct}
                onChange={(e) => setFxSpreadPct(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-2.5 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Expenses ({homeCurrency}/yr)
              </label>
              <input
                type="number"
                min={0}
                step={250}
                value={annualExpensesHome}
                onChange={(e) => setAnnualExpensesHome(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-2.5 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Eff. Tax Rate (%)
              </label>
              <input
                type="number"
                min={0}
                max={60}
                step={1}
                value={effectiveTaxPct}
                onChange={(e) => setEffectiveTaxPct(Math.max(0, Math.min(60, Number(e.target.value) || 0)))}
                className="w-full px-2.5 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Annual Income Waterfall
            </h2>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            <div className="px-5 py-3 flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">Gross Billed ({clientCurrency})</span>
              <span className="font-mono font-medium">{formatCurrency(calc.grossClient, clientCurrency)}</span>
            </div>
            <div className="px-5 py-3 flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">Platform / Payment Fees</span>
              <span className="font-mono text-red-600 dark:text-red-400">
                -{formatCurrency(calc.platformFeesHome, homeCurrency)}
              </span>
            </div>
            <div className="px-5 py-3 flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">FX Conversion Spread ({fxSpreadPct}%)</span>
              <span className="font-mono text-red-600 dark:text-red-400">
                -{formatCurrency(calc.fxSpreadLossHome, homeCurrency)}
              </span>
            </div>
            <div className="px-5 py-3 flex justify-between bg-slate-50/70 dark:bg-slate-950/50 font-medium">
              <span>Net Cash Landed ({homeCurrency})</span>
              <span className="font-mono">{formatCurrency(calc.netReceivedHome, homeCurrency)}</span>
            </div>
            <div className="px-5 py-3 flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">Deductible Business Expenses</span>
              <span className="font-mono">-{formatCurrency(annualExpensesHome, homeCurrency)}</span>
            </div>
            <div className="px-5 py-3 flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">Income &amp; Self-Employment Tax ({effectiveTaxPct}%)</span>
              <span className="font-mono text-red-600 dark:text-red-400">
                -{formatCurrency(calc.taxesHome, homeCurrency)}
              </span>
            </div>
            <div className="px-5 py-3.5 flex justify-between font-bold text-base">
              <span>True Net Take-Home ({homeCurrency})</span>
              <span className="font-mono text-emerald-600 dark:text-emerald-400">
                {formatCurrency(calc.takeHomeAnnual, homeCurrency)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
