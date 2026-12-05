import React, { useMemo, useState } from 'react';
import { CURRENCIES, formatCurrency } from '../../utils/formatters';

export const RentalYieldCalculator: React.FC = () => {
  const [currency, setCurrency] = useState<string>('USD');
  const [purchasePrice, setPurchasePrice] = useState<number>(420000);
  const [closingAndRehab, setClosingAndRehab] = useState<number>(18000);
  const [monthlyRent, setMonthlyRent] = useState<number>(2850);
  const [vacancyPct, setVacancyPct] = useState<number>(5);

  // Annual operating expenses
  const [propertyTaxYr, setPropertyTaxYr] = useState<number>(4200);
  const [insuranceYr, setInsuranceYr] = useState<number>(1450);
  const [maintenanceYr, setMaintenanceYr] = useState<number>(2200);
  const [hoaYr, setHoaYr] = useState<number>(0);
  const [managementPct, setManagementPct] = useState<number>(8);

  // Optional financing
  const [useFinancing, setUseFinancing] = useState<boolean>(true);
  const [downPaymentPct, setDownPaymentPct] = useState<number>(25);
  const [interestRate, setInterestRate] = useState<number>(6.25);
  const [loanTermYrs, setLoanTermYrs] = useState<number>(30);

  const metrics = useMemo(() => {
    const price = Math.max(1, purchasePrice);
    const allInCost = price + Math.max(0, closingAndRehab);
    const grossAnnualRent = Math.max(0, monthlyRent) * 12;
    const vacancyLoss = grossAnnualRent * (vacancyPct / 100);
    const effectiveGrossIncome = grossAnnualRent - vacancyLoss;

    const managementFee = effectiveGrossIncome * (managementPct / 100);
    const totalOpEx = propertyTaxYr + insuranceYr + maintenanceYr + hoaYr + managementFee;
    const noi = effectiveGrossIncome - totalOpEx;

    const grossYield = (grossAnnualRent / price) * 100;
    const netYield = (noi / price) * 100;
    const capRate = (noi / allInCost) * 100;
    const grm = grossAnnualRent > 0 ? price / grossAnnualRent : 0;

    // Mortgage calculation
    const downPaymentAmt = price * (downPaymentPct / 100);
    const loanAmount = useFinancing ? Math.max(0, price - downPaymentAmt) : 0;
    const monthlyRate = interestRate / 100 / 12;
    const nPayments = loanTermYrs * 12;
    let monthlyDebtService = 0;
    if (useFinancing && loanAmount > 0) {
      if (monthlyRate === 0) {
        monthlyDebtService = loanAmount / nPayments;
      } else {
        monthlyDebtService =
          (loanAmount * (monthlyRate * Math.pow(1 + monthlyRate, nPayments))) /
          (Math.pow(1 + monthlyRate, nPayments) - 1);
      }
    }
    const annualDebtService = monthlyDebtService * 12;
    const annualCashFlow = noi - annualDebtService;
    const monthlyCashFlow = annualCashFlow / 12;
    const totalCashInvested = useFinancing
      ? downPaymentAmt + closingAndRehab
      : allInCost;
    const cashOnCash = totalCashInvested > 0 ? (annualCashFlow / totalCashInvested) * 100 : 0;

    return {
      allInCost,
      grossAnnualRent,
      vacancyLoss,
      effectiveGrossIncome,
      managementFee,
      totalOpEx,
      noi,
      grossYield,
      netYield,
      capRate,
      grm,
      monthlyDebtService,
      annualDebtService,
      annualCashFlow,
      monthlyCashFlow,
      totalCashInvested,
      cashOnCash,
    };
  }, [
    purchasePrice,
    closingAndRehab,
    monthlyRent,
    vacancyPct,
    propertyTaxYr,
    insuranceYr,
    maintenanceYr,
    hoaYr,
    managementPct,
    useFinancing,
    downPaymentPct,
    interestRate,
    loanTermYrs,
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Rental Yield &amp; Cap-Rate Calculator
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Evaluate gross yield, net operating income (NOI), cap rate, and leveraged cash-on-cash return.
          </p>
        </div>

        <div className="shrink-0">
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
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Gross Rental Yield</div>
          <div className="mt-1 text-2xl font-mono font-bold text-slate-900 dark:text-slate-50">
            {metrics.grossYield.toFixed(2)}%
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            GRM: {metrics.grm.toFixed(1)}×
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Cap Rate (All-In Cost)</div>
          <div className="mt-1 text-2xl font-mono font-bold text-blue-600 dark:text-blue-400">
            {metrics.capRate.toFixed(2)}%
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Net Yield: {metrics.netYield.toFixed(2)}%
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Annual NOI</div>
          <div className="mt-1 text-2xl font-mono font-bold text-slate-900 dark:text-slate-50">
            {formatCurrency(metrics.noi, currency)}
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {formatCurrency(metrics.noi / 12, currency)} / mo
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {useFinancing ? 'Cash-on-Cash Return' : 'Unlevered Cash Flow'}
          </div>
          <div
            className={`mt-1 text-2xl font-mono font-bold ${
              metrics.annualCashFlow >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {metrics.cashOnCash.toFixed(2)}%
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {formatCurrency(metrics.monthlyCashFlow, currency)} / mo net
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Inputs */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Purchase Price
              </label>
              <input
                type="number"
                min={10000}
                step={5000}
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(Math.max(1000, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Closing &amp; Initial Rehab
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                value={closingAndRehab}
                onChange={(e) => setClosingAndRehab(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Gross Monthly Rent
              </label>
              <input
                type="number"
                min={0}
                step={50}
                value={monthlyRent}
                onChange={(e) => setMonthlyRent(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Vacancy Allowance (%)
              </label>
              <input
                type="number"
                min={0}
                max={50}
                step={0.5}
                value={vacancyPct}
                onChange={(e) => setVacancyPct(Math.max(0, Math.min(50, Number(e.target.value) || 0)))}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">
              Annual Operating Expenses
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Property Tax / yr
                </label>
                <input
                  type="number"
                  min={0}
                  value={propertyTaxYr}
                  onChange={(e) => setPropertyTaxYr(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Insurance / yr
                </label>
                <input
                  type="number"
                  min={0}
                  value={insuranceYr}
                  onChange={(e) => setInsuranceYr(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Maintenance / yr
                </label>
                <input
                  type="number"
                  min={0}
                  value={maintenanceYr}
                  onChange={(e) => setMaintenanceYr(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  HOA / Strata / yr
                </label>
                <input
                  type="number"
                  min={0}
                  value={hoaYr}
                  onChange={(e) => setHoaYr(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Management (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  step={0.5}
                  value={managementPct}
                  onChange={(e) => setManagementPct(Math.max(0, Math.min(30, Number(e.target.value) || 0)))}
                  className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Include Mortgage Financing
              </span>
              <input
                type="checkbox"
                checked={useFinancing}
                onChange={(e) => setUseFinancing(e.target.checked)}
                className="w-4 h-4 accent-blue-600 rounded"
              />
            </label>
            {useFinancing && (
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    Down Payment %
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={99}
                    value={downPaymentPct}
                    onChange={(e) => setDownPaymentPct(Math.max(0, Math.min(99, Number(e.target.value) || 0)))}
                    className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    Interest Rate %
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    step={0.125}
                    value={interestRate}
                    onChange={(e) => setInterestRate(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    Term (yrs)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={40}
                    value={loanTermYrs}
                    onChange={(e) => setLoanTermYrs(Math.max(5, Math.min(40, Number(e.target.value) || 30)))}
                    className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Annual Ledger Breakdown */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Annual Operating Statement
            </h2>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            <div className="px-5 py-3 flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">Gross Scheduled Rent</span>
              <span className="font-mono font-medium">{formatCurrency(metrics.grossAnnualRent, currency)}</span>
            </div>
            <div className="px-5 py-3 flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">Less Vacancy ({vacancyPct}%)</span>
              <span className="font-mono text-red-600 dark:text-red-400">
                -{formatCurrency(metrics.vacancyLoss, currency)}
              </span>
            </div>
            <div className="px-5 py-3 flex justify-between bg-slate-50/70 dark:bg-slate-950/50 font-medium">
              <span className="text-slate-900 dark:text-slate-100">Effective Gross Income</span>
              <span className="font-mono">{formatCurrency(metrics.effectiveGrossIncome, currency)}</span>
            </div>
            <div className="px-5 py-3 flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">Property Taxes &amp; Insurance</span>
              <span className="font-mono">-{formatCurrency(propertyTaxYr + insuranceYr, currency)}</span>
            </div>
            <div className="px-5 py-3 flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">Maintenance &amp; HOA/Strata</span>
              <span className="font-mono">-{formatCurrency(maintenanceYr + hoaYr, currency)}</span>
            </div>
            <div className="px-5 py-3 flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">Property Management ({managementPct}%)</span>
              <span className="font-mono">-{formatCurrency(metrics.managementFee, currency)}</span>
            </div>
            <div className="px-5 py-3.5 flex justify-between bg-slate-50 dark:bg-slate-950 font-semibold">
              <span className="text-slate-900 dark:text-slate-100">Net Operating Income (NOI)</span>
              <span className="font-mono text-blue-600 dark:text-blue-400">
                {formatCurrency(metrics.noi, currency)}
              </span>
            </div>
            {useFinancing && (
              <div className="px-5 py-3 flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">
                  Annual Debt Service ({formatCurrency(metrics.monthlyDebtService, currency)}/mo)
                </span>
                <span className="font-mono text-red-600 dark:text-red-400">
                  -{formatCurrency(metrics.annualDebtService, currency)}
                </span>
              </div>
            )}
            <div className="px-5 py-3.5 flex justify-between font-bold text-base">
              <span className="text-slate-900 dark:text-slate-100">Annual Net Cash Flow</span>
              <span
                className={`font-mono ${
                  metrics.annualCashFlow >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {formatCurrency(metrics.annualCashFlow, currency)}
              </span>
            </div>
            <div className="px-5 py-3 flex justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Total Cash Required Upfront</span>
              <span className="font-mono">{formatCurrency(metrics.totalCashInvested, currency)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
