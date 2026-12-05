import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { CURRENCIES, downloadCsv, formatCurrency } from '../../utils/formatters';

interface YearlyRow {
  year: number;
  principalPaid: number;
  interestPaid: number;
  extraPaid: number;
  endingBalance: number;
}

export const MortgageAmortization: React.FC = () => {
  const [currency, setCurrency] = useState<string>('USD');
  const [homePrice, setHomePrice] = useState<number>(450000);
  const [downPaymentPct, setDownPaymentPct] = useState<number>(20);
  const [interestRate, setInterestRate] = useState<number>(6.15);
  const [termYears, setTermYears] = useState<number>(30);
  const [extraMonthly, setExtraMonthly] = useState<number>(200);
  const [annualTaxIns, setAnnualTaxIns] = useState<number>(5400);

  const schedule = useMemo(() => {
    const downPayment = homePrice * (downPaymentPct / 100);
    const principal = Math.max(0, homePrice - downPayment);
    const r = interestRate / 100 / 12;
    const totalMonths = termYears * 12;

    const baseMonthlyPI =
      principal === 0
        ? 0
        : r === 0
          ? principal / totalMonths
          : (principal * (r * Math.pow(1 + r, totalMonths))) /
            (Math.pow(1 + r, totalMonths) - 1);

    // Baseline interest without extra payments
    const baselineTotalInterest = Math.max(0, baseMonthlyPI * totalMonths - principal);

    // Simulate month-by-month with extraMonthly
    let bal = principal;
    let totalInterestWithExtra = 0;
    let actualMonths = 0;
    const yearlyRows: YearlyRow[] = [];

    let yrPrincipal = 0;
    let yrInterest = 0;
    let yrExtra = 0;

    for (let m = 1; m <= totalMonths && bal > 0.01; m++) {
      const interest = bal * r;
      const scheduledPrincipal = Math.min(bal, baseMonthlyPI - interest);
      const remainingAfterScheduled = bal - scheduledPrincipal;
      const actualExtra = Math.min(remainingAfterScheduled, Math.max(0, extraMonthly));

      bal = remainingAfterScheduled - actualExtra;
      totalInterestWithExtra += interest;
      yrPrincipal += scheduledPrincipal;
      yrInterest += interest;
      yrExtra += actualExtra;
      actualMonths = m;

      if (m % 12 === 0 || bal <= 0.01) {
        yearlyRows.push({
          year: Math.ceil(m / 12),
          principalPaid: yrPrincipal,
          interestPaid: yrInterest,
          extraPaid: yrExtra,
          endingBalance: Math.max(0, bal),
        });
        yrPrincipal = 0;
        yrInterest = 0;
        yrExtra = 0;
      }
    }

    const monthsSaved = Math.max(0, totalMonths - actualMonths);
    const interestSaved = Math.max(0, baselineTotalInterest - totalInterestWithExtra);
    const monthlyEscrow = annualTaxIns / 12;

    return {
      principal,
      downPayment,
      baseMonthlyPI,
      monthlyEscrow,
      totalMonthlyHousing: baseMonthlyPI + extraMonthly + monthlyEscrow,
      totalInterestWithExtra,
      interestSaved,
      monthsSaved,
      yearlyRows,
    };
  }, [homePrice, downPaymentPct, interestRate, termYears, extraMonthly, annualTaxIns]);

  const handleExportCsv = () => {
    downloadCsv(
      'mortgage-amortization-schedule.csv',
      ['Year', 'Principal Paid', 'Interest Paid', 'Extra Principal', 'Ending Balance'],
      schedule.yearlyRows.map((row) => [
        row.year,
        row.principalPaid.toFixed(2),
        row.interestPaid.toFixed(2),
        row.extraPaid.toFixed(2),
        row.endingBalance.toFixed(2),
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Mortgage Amortization Schedule
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Model monthly principal &amp; interest payments, extra principal payoff savings, and full annual schedules.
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
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap min-h-[40px]"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Base Monthly P&amp;I</div>
          <div className="mt-1 text-2xl font-mono font-bold text-slate-900 dark:text-slate-50">
            {formatCurrency(schedule.baseMonthlyPI, currency)}
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Loan: {formatCurrency(schedule.principal, currency)}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Monthly Outlay</div>
          <div className="mt-1 text-2xl font-mono font-bold text-blue-600 dark:text-blue-400">
            {formatCurrency(schedule.totalMonthlyHousing, currency)}
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Includes tax/ins &amp; extra
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Interest Paid</div>
          <div className="mt-1 text-2xl font-mono font-bold text-slate-900 dark:text-slate-50">
            {formatCurrency(schedule.totalInterestWithExtra, currency)}
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Over {(termYears - schedule.monthsSaved / 12).toFixed(1)} years
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Extra Payment Savings</div>
          <div className="mt-1 text-2xl font-mono font-bold text-emerald-600 dark:text-emerald-400">
            {formatCurrency(schedule.interestSaved, currency)}
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {Math.floor(schedule.monthsSaved / 12)} yrs {schedule.monthsSaved % 12} mos faster
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Home Price ({currency})
            </label>
            <input
              type="number"
              min={10000}
              step={5000}
              value={homePrice}
              onChange={(e) => setHomePrice(Math.max(10000, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Down Payment (%)
              </label>
              <input
                type="number"
                min={0}
                max={95}
                value={downPaymentPct}
                onChange={(e) => setDownPaymentPct(Math.max(0, Math.min(95, Number(e.target.value) || 0)))}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Interest Rate (%)
              </label>
              <input
                type="number"
                min={0}
                max={20}
                step={0.05}
                value={interestRate}
                onChange={(e) => setInterestRate(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Amortization Term
            </label>
            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {[15, 20, 25, 30].map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setTermYears(yr)}
                  className={`py-1.5 text-xs font-mono font-medium rounded-md ${
                    termYears === yr
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {yr} yr
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Extra Monthly Principal ({currency})
            </label>
            <input
              type="number"
              min={0}
              step={50}
              value={extraMonthly}
              onChange={(e) => setExtraMonthly(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Annual Property Tax &amp; Insurance
            </label>
            <input
              type="number"
              min={0}
              step={200}
              value={annualTaxIns}
              onChange={(e) => setAnnualTaxIns(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Annual Amortization Ledger
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Principal vs. Interest breakdown
            </span>
          </div>
          <div className="max-h-[480px] overflow-y-auto overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-950 text-xs text-slate-500 dark:text-slate-400 sticky top-0">
                <tr>
                  <th className="px-4 py-2.5 text-left font-medium">Year</th>
                  <th className="px-4 py-2.5 text-right font-medium">Principal</th>
                  <th className="px-4 py-2.5 text-right font-medium">Interest</th>
                  <th className="px-4 py-2.5 text-right font-medium">Extra</th>
                  <th className="px-4 py-2.5 text-right font-medium">Ending Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {schedule.yearlyRows.map((row) => (
                  <tr key={row.year} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-2.5 font-mono font-medium text-slate-900 dark:text-slate-100">
                      Year {row.year}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-blue-600 dark:text-blue-400">
                      {formatCurrency(row.principalPaid, currency)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-600 dark:text-slate-400">
                      {formatCurrency(row.interestPaid, currency)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(row.extraPaid, currency)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold text-slate-900 dark:text-slate-100">
                      {formatCurrency(row.endingBalance, currency)}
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
