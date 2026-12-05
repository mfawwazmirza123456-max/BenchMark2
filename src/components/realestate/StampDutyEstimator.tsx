import React, { useMemo, useState } from 'react';
import { formatCurrency } from '../../utils/formatters';

type RegionId = 'uk' | 'au-nsw' | 'au-vic' | 'ca-on' | 'sg' | 'us';
type BuyerStatus = 'standard' | 'first-time' | 'additional';

interface TaxSlab {
  label: string;
  taxableAmount: number;
  ratePct: number;
  taxDue: number;
}

interface RegionConfig {
  id: RegionId;
  name: string;
  currency: string;
  defaultPrice: number;
  taxName: string;
  ancillaryNote: string;
}

const REGIONS: RegionConfig[] = [
  {
    id: 'uk',
    name: 'United Kingdom (England & NI)',
    currency: 'GBP',
    defaultPrice: 425000,
    taxName: 'Stamp Duty Land Tax (SDLT)',
    ancillaryNote: 'Conveyancing, survey & Land Registry estimate (~£2,400)',
  },
  {
    id: 'au-nsw',
    name: 'Australia (New South Wales)',
    currency: 'AUD',
    defaultPrice: 850000,
    taxName: 'NSW Transfer Duty',
    ancillaryNote: 'Conveyancing, pest/building & registration (~A$3,200)',
  },
  {
    id: 'au-vic',
    name: 'Australia (Victoria)',
    currency: 'AUD',
    defaultPrice: 780000,
    taxName: 'VIC Land Transfer Duty',
    ancillaryNote: 'Conveyancing & PEXA / title transfer (~A$3,100)',
  },
  {
    id: 'ca-on',
    name: 'Canada (Ontario)',
    currency: 'CAD',
    defaultPrice: 750000,
    taxName: 'Ontario Land Transfer Tax',
    ancillaryNote: 'Legal fees, title insurance & adjustments (~C$3,000)',
  },
  {
    id: 'sg',
    name: 'Singapore',
    currency: 'SGD',
    defaultPrice: 1600000,
    taxName: 'Buyer’s Stamp Duty (BSD + ABSD)',
    ancillaryNote: 'Conveyancing legal & caveat registration (~S$3,500)',
  },
  {
    id: 'us',
    name: 'United States (Closing Estimator)',
    currency: 'USD',
    defaultPrice: 480000,
    taxName: 'Transfer Tax & Buyer Closing Costs',
    ancillaryNote: 'Loan origination, title, appraisal & escrow prepaids',
  },
];

function computeMarginalSlabs(
  price: number,
  brackets: Array<{ upTo: number; rate: number; label: string }>
): TaxSlab[] {
  const slabs: TaxSlab[] = [];
  let prev = 0;
  for (const b of brackets) {
    if (price <= prev) break;
    const upper = Math.min(price, b.upTo);
    const taxable = Math.max(0, upper - prev);
    const tax = taxable * (b.rate / 100);
    slabs.push({
      label: b.label,
      taxableAmount: taxable,
      ratePct: b.rate,
      taxDue: tax,
    });
    prev = b.upTo;
  }
  return slabs;
}

export const StampDutyEstimator: React.FC = () => {
  const [regionId, setRegionId] = useState<RegionId>('uk');
  const [price, setPrice] = useState<number>(425000);
  const [buyerStatus, setBuyerStatus] = useState<BuyerStatus>('standard');
  const [torontoMunicipal, setTorontoMunicipal] = useState<boolean>(false);
  const [usState, setUsState] = useState<'CA' | 'TX' | 'NY' | 'FL'>('CA');
  const [sgStatus, setSgStatus] = useState<'citizen-1' | 'citizen-2' | 'pr-1' | 'foreigner'>('citizen-1');

  const region = REGIONS.find((r) => r.id === regionId) || REGIONS[0];

  const handleRegionChange = (id: RegionId) => {
    setRegionId(id);
    const next = REGIONS.find((r) => r.id === id);
    if (next) setPrice(next.defaultPrice);
  };

  const calculation = useMemo(() => {
    const p = Math.max(0, price);
    let slabs: TaxSlab[] = [];
    let ancillary = 0;
    let rebate = 0;
    let ruleNote = '';

    if (regionId === 'uk') {
      ancillary = 2400;
      const surcharge = buyerStatus === 'additional' ? 5 : 0;
      if (buyerStatus === 'first-time' && p <= 500000) {
        slabs = computeMarginalSlabs(p, [
          { upTo: 300000, rate: 0, label: 'Up to £300,000 (FTB Relief)' },
          { upTo: 500000, rate: 5, label: '£300,001 – £500,000' },
        ]);
        ruleNote = 'England & NI First-Time Buyer relief applies on properties up to £500,000.';
      } else {
        slabs = computeMarginalSlabs(p, [
          { upTo: 125000, rate: 0 + surcharge, label: 'Up to £125,000' },
          { upTo: 250000, rate: 2 + surcharge, label: '£125,001 – £250,000' },
          { upTo: 925000, rate: 5 + surcharge, label: '£250,001 – £925,000' },
          { upTo: 1500000, rate: 10 + surcharge, label: '£925,001 – £1,500,000' },
          { upTo: Infinity, rate: 12 + surcharge, label: 'Over £1,500,000' },
        ]);
        ruleNote =
          buyerStatus === 'additional'
            ? 'Includes +5% higher rates surcharge for additional residential properties.'
            : 'Standard England & Northern Ireland progressive SDLT thresholds.';
      }
    } else if (regionId === 'au-nsw') {
      ancillary = 3200;
      if (buyerStatus === 'first-time' && p <= 800000) {
        slabs = [{ label: 'First Home Buyer Full Exemption (≤ A$800k)', taxableAmount: p, ratePct: 0, taxDue: 0 }];
        ruleNote = 'NSW First Home Buyers Assistance scheme full exemption up to A$800,000.';
      } else {
        slabs = computeMarginalSlabs(p, [
          { upTo: 17000, rate: 1.25, label: 'Up to A$17,000' },
          { upTo: 36000, rate: 1.5, label: 'A$17,001 – A$36,000' },
          { upTo: 97000, rate: 1.75, label: 'A$36,001 – A$97,000' },
          { upTo: 364000, rate: 3.5, label: 'A$97,001 – A$364,000' },
          { upTo: 1212000, rate: 4.5, label: 'A$364,001 – A$1,212,000' },
          { upTo: Infinity, rate: 5.5, label: 'Over A$1,212,000' },
        ]);
        if (buyerStatus === 'first-time' && p > 800000 && p < 1000000) {
          const fullTax = slabs.reduce((s, x) => s + x.taxDue, 0);
          rebate = Math.round(fullTax * ((1000000 - p) / 200000));
          ruleNote = 'Sliding-scale NSW First Home Buyer concession applied (A$800k–A$1M).';
        } else {
          ruleNote = 'NSW general transfer duty progressive brackets.';
        }
      }
    } else if (regionId === 'au-vic') {
      ancillary = 3100;
      if (buyerStatus === 'first-time' && p <= 600000) {
        slabs = [{ label: 'VIC First Home Buyer Exemption (≤ A$600k)', taxableAmount: p, ratePct: 0, taxDue: 0 }];
        ruleNote = 'Victoria First Home Buyer exemption applies up to A$600,000.';
      } else {
        slabs = computeMarginalSlabs(p, [
          { upTo: 25000, rate: 1.4, label: 'Up to A$25,000' },
          { upTo: 130000, rate: 2.4, label: 'A$25,001 – A$130,000' },
          { upTo: 960000, rate: 6.0, label: 'A$130,001 – A$960,000 (approx marginal)' },
          { upTo: 2000000, rate: 5.5, label: 'A$960,001 – A$2,000,000' },
          { upTo: Infinity, rate: 6.5, label: 'Over A$2,000,000' },
        ]);
        ruleNote = 'Victoria residential land transfer duty progressive schedule.';
      }
    } else if (regionId === 'ca-on') {
      ancillary = 3000;
      slabs = computeMarginalSlabs(p, [
        { upTo: 55000, rate: 0.5, label: 'Ontario: First C$55,000' },
        { upTo: 250000, rate: 1.0, label: 'Ontario: C$55,001 – C$250,000' },
        { upTo: 400000, rate: 1.5, label: 'Ontario: C$250,001 – C$400,000' },
        { upTo: 2000000, rate: 2.0, label: 'Ontario: C$400,001 – C$2,000,000' },
        { upTo: Infinity, rate: 2.5, label: 'Ontario: Over C$2,000,000' },
      ]);
      if (torontoMunicipal) {
        const torontoSlabs = computeMarginalSlabs(p, [
          { upTo: 55000, rate: 0.5, label: 'Toronto Municipal: First C$55,000' },
          { upTo: 250000, rate: 1.0, label: 'Toronto Municipal: C$55,001 – C$250,000' },
          { upTo: 400000, rate: 1.5, label: 'Toronto Municipal: C$250,001 – C$400,000' },
          { upTo: 2000000, rate: 2.0, label: 'Toronto Municipal: C$400,001 – C$2,000,000' },
          { upTo: Infinity, rate: 2.5, label: 'Toronto Municipal: Over C$2,000,000' },
        ]);
        slabs = [...slabs, ...torontoSlabs];
      }
      if (buyerStatus === 'first-time') {
        const provTax = slabs
          .filter((s) => s.label.startsWith('Ontario'))
          .reduce((a, b) => a + b.taxDue, 0);
        rebate += Math.min(4000, provTax);
        if (torontoMunicipal) {
          const muniTax = slabs
            .filter((s) => s.label.startsWith('Toronto'))
            .reduce((a, b) => a + b.taxDue, 0);
          rebate += Math.min(4475, muniTax);
        }
        ruleNote = 'Includes Ontario FTHB rebate (up to C$4,000) and Toronto FTHB rebate (up to C$4,475 if toggled).';
      } else {
        ruleNote = torontoMunicipal
          ? 'Combines Ontario Provincial and Toronto Municipal Land Transfer Taxes.'
          : 'Ontario Provincial Land Transfer Tax tiers.';
      }
    } else if (regionId === 'sg') {
      ancillary = 3500;
      slabs = computeMarginalSlabs(p, [
        { upTo: 180000, rate: 1, label: 'BSD: First S$180,000' },
        { upTo: 360000, rate: 2, label: 'BSD: Next S$180,000' },
        { upTo: 1000000, rate: 3, label: 'BSD: S$360,001 – S$1,000,000' },
        { upTo: 1500000, rate: 4, label: 'BSD: S$1,000,001 – S$1,500,000' },
        { upTo: 3000000, rate: 5, label: 'BSD: S$1,500,001 – S$3,000,000' },
        { upTo: Infinity, rate: 6, label: 'BSD: Above S$3,000,000' },
      ]);
      const absdRates: Record<typeof sgStatus, number> = {
        'citizen-1': 0,
        'citizen-2': 20,
        'pr-1': 5,
        foreigner: 60,
      };
      const absdRate = absdRates[sgStatus];
      if (absdRate > 0) {
        slabs.push({
          label: `ABSD (${sgStatus.replace('-', ' ').toUpperCase()})`,
          taxableAmount: p,
          ratePct: absdRate,
          taxDue: p * (absdRate / 100),
        });
      }
      ruleNote = 'Singapore IRAS Buyer’s Stamp Duty (BSD) plus Additional Buyer’s Stamp Duty (ABSD) by residency status.';
    } else if (regionId === 'us') {
      const transferRates: Record<typeof usState, number> = {
        CA: 0.11,
        TX: 0,
        NY: 0.4,
        FL: 0.7,
      };
      const tRate = transferRates[usState];
      const titleAndEscrow = Math.round(p * 0.0085);
      const lenderAndAppraisal = 2950;
      const prepaidTaxIns = Math.round(p * 0.006);
      slabs = [
        {
          label: `${usState} Documentary / Transfer Tax`,
          taxableAmount: p,
          ratePct: tRate,
          taxDue: p * (tRate / 100),
        },
        {
          label: 'Title Insurance, Settlement & Recording (~0.85%)',
          taxableAmount: p,
          ratePct: 0.85,
          taxDue: titleAndEscrow,
        },
        {
          label: 'Prepaid Property Tax & Insurance Escrow (~0.60%)',
          taxableAmount: p,
          ratePct: 0.6,
          taxDue: prepaidTaxIns,
        },
      ];
      ancillary = lenderAndAppraisal;
      ruleNote = `Representative US buyer closing breakdown for ${usState} (excludes down payment; local county transfer taxes may vary).`;
    }

    const grossTax = slabs.reduce((s, item) => s + item.taxDue, 0);
    const netDuty = Math.max(0, grossTax - rebate);
    const totalClosingCosts = netDuty + ancillary;
    const effectiveRate = p > 0 ? (netDuty / p) * 100 : 0;

    return {
      slabs,
      grossTax,
      rebate,
      netDuty,
      ancillary,
      totalClosingCosts,
      effectiveRate,
      ruleNote,
    };
  }, [regionId, price, buyerStatus, torontoMunicipal, usState, sgStatus]);

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Stamp Duty &amp; Closing Cost Estimator
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Calculate region-specific progressive transfer taxes, buyer reliefs, and upfront closing fees.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Jurisdiction &amp; Tax Rules
            </label>
            <select
              value={regionId}
              onChange={(e) => handleRegionChange(e.target.value as RegionId)}
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            >
              {REGIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.currency})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Property Purchase Price ({region.currency})
            </label>
            <input
              type="number"
              min={10000}
              step={5000}
              value={price}
              onChange={(e) => setPrice(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2.5 text-base font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          {regionId !== 'sg' && regionId !== 'us' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Buyer Profile
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {(
                  [
                    { id: 'standard', label: 'Standard' },
                    { id: 'first-time', label: 'First-Time' },
                    { id: 'additional', label: '2nd Home' },
                  ] as const
                ).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBuyerStatus(b.id)}
                    className={`py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                      buyerStatus === b.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {regionId === 'ca-on' && (
            <label className="flex items-center justify-between cursor-pointer text-sm text-slate-700 dark:text-slate-300">
              <span>Located in City of Toronto (Municipal LTT)</span>
              <input
                type="checkbox"
                checked={torontoMunicipal}
                onChange={(e) => setTorontoMunicipal(e.target.checked)}
                className="w-4 h-4 accent-blue-600 rounded"
              />
            </label>
          )}

          {regionId === 'sg' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Residency &amp; Property Count (ABSD)
              </label>
              <select
                value={sgStatus}
                onChange={(e) => setSgStatus(e.target.value as typeof sgStatus)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                <option value="citizen-1">Singapore Citizen — 1st Property (0% ABSD)</option>
                <option value="citizen-2">Singapore Citizen — 2nd Property (20% ABSD)</option>
                <option value="pr-1">Permanent Resident — 1st Property (5% ABSD)</option>
                <option value="foreigner">Foreigner Buyer (60% ABSD)</option>
              </select>
            </div>
          )}

          {regionId === 'us' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                State Preset
              </label>
              <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {(['CA', 'TX', 'NY', 'FL'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setUsState(st)}
                    className={`py-1.5 text-xs font-mono font-medium rounded-md ${
                      usState === st
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed border-t border-slate-100 dark:border-slate-800 pt-3">
            {calculation.ruleNote}
          </p>
        </div>

        {/* Breakdown Results */}
        <div className="lg:col-span-7 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{region.taxName}</div>
              <div className="mt-1 text-2xl font-mono font-bold text-blue-600 dark:text-blue-400">
                {formatCurrency(calculation.netDuty, region.currency)}
              </div>
              <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Effective rate: {calculation.effectiveRate.toFixed(2)}%
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Legal / Ancillary Fees</div>
              <div className="mt-1 text-2xl font-mono font-bold text-slate-900 dark:text-slate-50">
                {formatCurrency(calculation.ancillary, region.currency)}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {region.ancillaryNote}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Total Closing Cash</div>
              <div className="mt-1 text-2xl font-mono font-bold text-slate-900 dark:text-slate-50">
                {formatCurrency(calculation.totalClosingCosts, region.currency)}
              </div>
              <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Excludes down payment
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Bracket-by-Bracket Calculation
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-950 text-xs text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-2.5 text-left font-medium">Bracket / Fee Component</th>
                    <th className="px-5 py-2.5 text-right font-medium">Taxable Slice</th>
                    <th className="px-5 py-2.5 text-right font-medium">Rate</th>
                    <th className="px-5 py-2.5 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {calculation.slabs.map((slab) => (
                    <tr key={slab.label}>
                      <td className="px-5 py-2.5 text-slate-800 dark:text-slate-200">{slab.label}</td>
                      <td className="px-5 py-2.5 text-right font-mono text-slate-500 dark:text-slate-400">
                        {formatCurrency(slab.taxableAmount, region.currency)}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono text-slate-600 dark:text-slate-300">
                        {slab.ratePct}%
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono font-semibold text-slate-900 dark:text-slate-100">
                        {formatCurrency(slab.taxDue, region.currency)}
                      </td>
                    </tr>
                  ))}
                  {calculation.rebate > 0 && (
                    <tr className="bg-emerald-50/50 dark:bg-emerald-950/20">
                      <td colSpan={3} className="px-5 py-2.5 font-medium text-emerald-700 dark:text-emerald-400">
                        First-Time Buyer Rebate / Concession
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                        -{formatCurrency(calculation.rebate, region.currency)}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
