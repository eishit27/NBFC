import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { runLocalEligibility } from '../services/localEngine';
import { UserSessionContext } from '../components/SiteLayout';

export interface BackendProduct {
  id: string;
  title: string;
  category: string;
  rate: number;
  processingFeePct: number;
  maxAmount: number;
  maxTenureMonths: number;
  foreclosureRule: string;
  coolingOffDays: number;
  badge: string;
  description: string;
}

interface EligibilityResult {
  inquiryType: string;
  eligible: boolean;
  approvalOdds: string;
  maxEligibleAmount: number;
  recommendedAmount: number;
  currentFoirPct: number;
  maxAllowedFoirPct: number;
  kfs: {
    loanType: string;
    nominalRatePct: number;
    effectiveAprPct: number;
    tenureMonths: number;
    monthlyEmi: number;
    processingFee: number;
    gstOnFee: number;
    totalUpfrontCharges: number;
    netDisbursal: number;
    coolingOffDays: number;
    foreclosureRule: string;
  };
}

const formatINR = (val: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(val));

export const EligibilityPage: React.FC<{
  userContext: UserSessionContext;
  products: BackendProduct[];
  onApplicationCreated: () => void;
}> = ({ userContext, products, onApplicationCreated }) => {
  const navigate = useNavigate();
  const [eligIncome, setEligIncome] = useState(120000);
  const [eligExistingEmi, setEligExistingEmi] = useState(15000);
  const [eligScore, setEligScore] = useState(775);
  const [eligLoanType, setEligLoanType] = useState('Personal Loan');
  const [eligAmount, setEligAmount] = useState(800000);
  const [eligTenure, setEligTenure] = useState(36);
  const [eligResult, setEligResult] = useState<EligibilityResult | null>(null);
  const [eligLoading, setEligLoading] = useState(false);
  const [submittingApp, setSubmittingApp] = useState(false);

  const runCheck = async () => {
    setEligLoading(true);
    try {
      const res = await fetch('/api/eligibility', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          monthlyIncome: eligIncome,
          existingEmi: eligExistingEmi,
          creditScore: eligScore,
          loanType: eligLoanType,
          requestedAmount: eligAmount,
          tenureMonths: eligTenure,
        }),
      });
      if (res.ok) {
        setEligResult(await res.json());
      } else {
        setEligResult(
          runLocalEligibility({
            monthlyIncome: eligIncome,
            existingEmi: eligExistingEmi,
            creditScore: eligScore,
            loanType: eligLoanType,
            requestedAmount: eligAmount,
            tenureMonths: eligTenure,
          })
        );
      }
    } catch {
      setEligResult(
        runLocalEligibility({
          monthlyIncome: eligIncome,
          existingEmi: eligExistingEmi,
          creditScore: eligScore,
          loanType: eligLoanType,
          requestedAmount: eligAmount,
          tenureMonths: eligTenure,
        })
      );
    } finally {
      setEligLoading(false);
    }
  };

  useEffect(() => {
    void runCheck();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmitApp = async () => {
    if (!eligResult) return;
    setSubmittingApp(true);
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicantName: userContext.name,
          loanType: eligResult.kfs.loanType,
          amount: eligResult.recommendedAmount,
          tenureMonths: eligResult.kfs.tenureMonths,
          interestRate: eligResult.kfs.nominalRatePct,
        }),
      });
      if (res.ok) {
        onApplicationCreated();
        navigate('/tracker');
      }
    } finally {
      setSubmittingApp(false);
    }
  };

  const downloadKfs = () => {
    if (!eligResult) return;
    const k = eligResult.kfs;
    const text = [
      'RBI STANDARDIZED KEY FACT STATEMENT (KFS)',
      '==========================================',
      `Applicant: ${userContext.name}`,
      `Loan Type: ${k.loanType}`,
      `Sanctionable Principal: ${formatINR(eligResult.recommendedAmount)}`,
      `Nominal Interest Rate: ${k.nominalRatePct}% p.a.`,
      `Effective All-Inclusive APR: ${k.effectiveAprPct}% p.a.`,
      `Tenure: ${k.tenureMonths} months`,
      `Monthly EMI: ${formatINR(k.monthlyEmi)}`,
      `Processing Fee: ${formatINR(k.processingFee)} (+ GST ${formatINR(k.gstOnFee)})`,
      `Net Disbursed to Bank Account: ${formatINR(k.netDisbursal)}`,
      `Cooling-Off Exit Window: ${k.coolingOffDays} days (zero penalty)`,
      `Foreclosure Policy: ${k.foreclosureRule}`,
    ].join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `KFS_${k.loanType.replace(/\s+/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 space-y-10">
      <div>
        <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
          Zero CIBIL Hard-Pull • RBI Mandated KFS
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white mt-1">
          Soft Eligibility & Key Fact Statement
        </h1>
        <p className="text-sm text-slate-400 mt-2 max-w-2xl">
          Inspect your true effective APR, net bank disbursal after processing fees + GST, and cooling-off exit window before submitting an application.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5 pt-6 border-t border-white/10 space-y-6">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Loan Product
            </label>
            <select
              value={eligLoanType}
              onChange={(e) => setEligLoanType(e.target.value)}
              className="w-full px-0 py-2.5 border-b border-slate-800 focus:border-emerald-400 text-sm font-medium bg-transparent text-white outline-none"
            >
              {(products.length
                ? products
                : [{ title: 'Personal Loan' }, { title: 'Home Loan' }, { title: 'Auto & EV Loan' }, { title: 'Gold Loan' }, { title: 'Business & SME Loan' }]
              ).map((p) => (
                <option key={p.title} value={p.title} className="bg-[#06090F]">
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                Monthly Income (₹)
              </label>
              <input
                type="number"
                value={eligIncome}
                onChange={(e) => setEligIncome(Number(e.target.value))}
                className="font-mono-num w-full px-0 py-2 border-b border-slate-800 focus:border-emerald-400 text-sm font-semibold bg-transparent text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                Existing EMIs (₹)
              </label>
              <input
                type="number"
                value={eligExistingEmi}
                onChange={(e) => setEligExistingEmi(Number(e.target.value))}
                className="font-mono-num w-full px-0 py-2 border-b border-slate-800 focus:border-emerald-400 text-sm font-semibold bg-transparent text-white outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              <span>Credit Score Band</span>
              <span className="font-mono-num text-emerald-400">{eligScore}</span>
            </div>
            <input
              type="range"
              min={600}
              max={850}
              step={5}
              value={eligScore}
              onChange={(e) => setEligScore(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                Requested (₹)
              </label>
              <input
                type="number"
                value={eligAmount}
                onChange={(e) => setEligAmount(Number(e.target.value))}
                className="font-mono-num w-full px-0 py-2 border-b border-slate-800 focus:border-emerald-400 text-sm font-semibold bg-transparent text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                Tenure (Mo)
              </label>
              <input
                type="number"
                min={6}
                max={360}
                value={eligTenure}
                onChange={(e) => setEligTenure(Number(e.target.value))}
                className="font-mono-num w-full px-0 py-2 border-b border-slate-800 focus:border-emerald-400 text-sm font-semibold bg-transparent text-white outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={eligLoading}
            onClick={runCheck}
            className="w-full py-3.5 rounded-full bg-white hover:bg-emerald-400 text-[#06090F] font-bold text-sm transition-colors disabled:opacity-50"
          >
            {eligLoading ? 'Evaluating FOIR...' : 'Recalculate KFS & Eligibility'}
          </button>
        </div>

        <div className="lg:col-span-7 pt-6 border-t border-white/10">
          {eligResult ? (
            <div className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/10">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-400">
                    Soft Pull • Approval Odds: {eligResult.approvalOdds}
                  </span>
                  <h2 className="text-2xl font-bold text-white mt-1">
                    RBI Key Fact Statement (KFS)
                  </h2>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-400">Max Eligible Limit</p>
                  <p className="font-mono-num text-2xl font-bold text-white">
                    {formatINR(eligResult.maxEligibleAmount)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-6">
                <div className="pt-3 border-t border-white/10">
                  <p className="text-xs text-slate-400">Nominal → Effective APR</p>
                  <p className="font-mono-num text-lg font-bold text-white mt-1">
                    {eligResult.kfs.nominalRatePct}% →{' '}
                    <span className="text-emerald-400">{eligResult.kfs.effectiveAprPct}%</span>
                  </p>
                </div>
                <div className="pt-3 border-t border-white/10">
                  <p className="text-xs text-slate-400">Monthly EMI</p>
                  <p className="font-mono-num text-lg font-bold text-white mt-1">
                    {formatINR(eligResult.kfs.monthlyEmi)}
                  </p>
                </div>
                <div className="pt-3 border-t border-emerald-500/40">
                  <p className="text-xs text-emerald-400 font-semibold">Net Bank Disbursal</p>
                  <p className="font-mono-num text-lg font-bold text-emerald-300 mt-1">
                    {formatINR(eligResult.kfs.netDisbursal)}
                  </p>
                </div>
                <div className="pt-3 border-t border-white/10">
                  <p className="text-xs text-slate-400">Proc. Fee + 18% GST</p>
                  <p className="font-mono-num text-base font-bold text-white mt-1">
                    {formatINR(eligResult.kfs.totalUpfrontCharges)}
                  </p>
                </div>
                <div className="pt-3 border-t border-white/10">
                  <p className="text-xs text-slate-400">FOIR Utilization</p>
                  <p className="font-mono-num text-base font-bold text-white mt-1">
                    {eligResult.currentFoirPct}% / {eligResult.maxAllowedFoirPct}%
                  </p>
                </div>
                <div className="pt-3 border-t border-white/10">
                  <p className="text-xs text-slate-400">Cooling-Off Exit</p>
                  <p className="font-mono-num text-base font-bold text-white mt-1">
                    {eligResult.kfs.coolingOffDays} Days (0 Fee)
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 text-xs text-slate-400">
                <strong className="text-white">Foreclosure Disclosure:</strong>{' '}
                {eligResult.kfs.foreclosureRule}
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <button
                  type="button"
                  disabled={submittingApp || !eligResult.eligible}
                  onClick={handleSubmitApp}
                  className="py-3.5 px-7 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-colors disabled:opacity-50"
                >
                  {submittingApp ? 'Submitting...' : 'Submit Application to Tracker →'}
                </button>
                <button
                  type="button"
                  onClick={downloadKfs}
                  className="text-slate-300 hover:text-emerald-400 font-semibold text-sm transition-colors"
                >
                  Download KFS &rarr;
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-400">Loading Key Fact Statement...</p>
          )}
        </div>
      </div>
    </div>
  );
};
