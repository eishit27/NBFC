import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { runLocalMlUnderwrite, runLocalStatementAnalysis } from '../services/localEngine';
import { UserSessionContext } from '../components/SiteLayout';

interface ShapItem {
  feature: string;
  valueLabel: string;
  logOdds: number;
  impactPct: number;
  direction: 'favorable' | 'risk';
}

interface FanPoint {
  month: number;
  p10: number;
  p50: number;
  p90: number;
}

interface CounterfactualItem {
  id: string;
  title: string;
  actionLabel: string;
  patch: Partial<{
    requestedAmount: number;
    tenureMonths: number;
    creditScore: number;
    kycVerified: boolean;
  }>;
  newPdPct: number;
  pdDropPct: number;
  aprDropBps: number;
}

interface SensitivityRow {
  amount: number;
  cells: Array<{
    tenureMonths: number;
    pdPct: number;
    emi: number;
  }>;
}

interface MlResult {
  model: string;
  pdPct: number;
  approvalProbabilityPct: number;
  riskTier: string;
  dynamicAprPct: number;
  proposedEmi: number;
  foirPct: number;
  expectedLoss: number;
  survivalRatePct: number;
  var95Buffer: number;
  shapAttributions: ShapItem[];
  fanSeries: FanPoint[];
  counterfactuals: CounterfactualItem[];
  sensitivityGrid?: SensitivityRow[];
}

const SAMPLE_STATEMENT_CSV = `Date,Narration,Amount
2026-06-01,NEFT IN SALARY ACME CORP,148000
2026-06-05,NACH HDFC AUTO LOAN EMI,14500
2026-07-01,NEFT IN SALARY ACME CORP,152000
2026-07-05,NACH HDFC AUTO LOAN EMI,14500
2026-08-01,NEFT IN SALARY ACME CORP,149500
2026-08-05,NACH HDFC AUTO LOAN EMI,14500`;

const PERSONAS = [
  {
    label: 'Salaried Tech Lead',
    monthlyIncome: 185000,
    existingEmi: 18000,
    creditScore: 795,
    requestedAmount: 1200000,
    tenureMonths: 36,
    employmentYears: 6,
    incomeVolatilityPct: 5,
    kycVerified: true,
  },
  {
    label: 'Freelance / Gig Founder',
    monthlyIncome: 110000,
    existingEmi: 22000,
    creditScore: 720,
    requestedAmount: 1000000,
    tenureMonths: 36,
    employmentYears: 2,
    incomeVolatilityPct: 26,
    kycVerified: false,
  },
  {
    label: 'Leveraged SME Borrower',
    monthlyIncome: 95000,
    existingEmi: 34000,
    creditScore: 675,
    requestedAmount: 1400000,
    tenureMonths: 24,
    employmentYears: 3,
    incomeVolatilityPct: 20,
    kycVerified: false,
  },
];

const formatINR = (val: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(val));

export const IntelligenceLabPage: React.FC<{
  userContext: UserSessionContext;
  onOpenChat: (prompt?: string) => void;
  onApplicationCreated: () => void;
}> = ({ userContext, onOpenChat, onApplicationCreated }) => {
  const navigate = useNavigate();
  const [params, setParams] = useState(PERSONAS[0]);
  const [result, setResult] = useState<MlResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [statementInsights, setStatementInsights] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const runModel = async (nextParams = params) => {
    setLoading(true);
    try {
      const res = await fetch('/api/ml/underwrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextParams),
      });
      if (res.ok) {
        setResult(await res.json());
      } else {
        setResult(runLocalMlUnderwrite(nextParams));
      }
    } catch {
      setResult(runLocalMlUnderwrite(nextParams));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void runModel(params);
    }, 120);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const applyCounterfactual = (patch: CounterfactualItem['patch']) => {
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const analyzeStatement = async (csvText: string) => {
    try {
      const res = await fetch('/api/ml/analyze-statement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csvText }),
      });
      const data = res.ok ? await res.json() : runLocalStatementAnalysis(csvText);
      setStatementInsights(data.insights ?? []);
      if (data.extracted) {
        setParams((prev) => ({
          ...prev,
          monthlyIncome: data.extracted.monthlyIncome,
          existingEmi: data.extracted.existingEmi,
          incomeVolatilityPct: data.extracted.incomeVolatilityPct,
        }));
      }
    } catch {
      const data = runLocalStatementAnalysis(csvText);
      setStatementInsights(data.insights ?? []);
      if (data.extracted) {
        setParams((prev) => ({
          ...prev,
          monthlyIncome: data.extracted.monthlyIncome,
          existingEmi: data.extracted.existingEmi,
          incomeVolatilityPct: data.extracted.incomeVolatilityPct,
        }));
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        void analyzeStatement(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleSubmitToTracker = async () => {
    if (!result) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicantName: userContext.name,
          loanType: 'Personal Loan',
          amount: params.requestedAmount,
          tenureMonths: params.tenureMonths,
          interestRate: result.dynamicAprPct,
        }),
      });
      if (res.ok) {
        onApplicationCreated();
        navigate('/tracker');
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Build SVG coordinates for the 1,000-Path Monte Carlo Cashflow Fan
  const svgW = 640;
  const svgH = 220;
  const padX = 12;
  const padY = 18;
  const fan = result?.fanSeries ?? [];
  const allVals = fan.flatMap((d) => [d.p10, d.p50, d.p90, 0]);
  const minVal = allVals.length ? Math.min(...allVals) : -100000;
  const maxVal = allVals.length ? Math.max(...allVals) : 500000;
  const span = Math.max(1, maxVal - minVal);

  const toX = (idx: number) =>
    padX + (idx / Math.max(1, fan.length - 1)) * (svgW - padX * 2);
  const toY = (val: number) =>
    svgH - padY - ((val - minVal) / span) * (svgH - padY * 2);

  const p50Path = fan
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(d.p50).toFixed(1)}`)
    .join(' ');
  const p90Area =
    fan.length > 0
      ? [
          ...fan.map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(d.p90).toFixed(1)}`),
          ...fan
            .slice()
            .reverse()
            .map((d, i) => `L ${toX(fan.length - 1 - i).toFixed(1)} ${toY(d.p10).toFixed(1)}`),
          'Z',
        ].join(' ')
      : '';
  const zeroY = toY(0);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 space-y-12">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">
            Logistic Regression PD • SHAP Attribution • 1,000-Path Monte Carlo
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white mt-2 tracking-tight">
            Neural Risk & Cashflow Stress Lab
          </h1>
          <p className="text-sm text-slate-400 mt-2 max-w-2xl leading-relaxed">
            Real-time machine learning credit underwriting. Inspect exact SHAP feature log-odds attributions, simulate 1,000 stochastic 24-month income shock trajectories, and apply 1-click AI counterfactuals.
          </p>
        </div>

        <div className="flex flex-wrap gap-6 text-xs font-bold">
          {PERSONAS.map((persona) => {
            const active = params.label === persona.label;
            return (
              <button
                key={persona.label}
                type="button"
                onClick={() => setParams(persona)}
                className={`pb-1.5 border-b-2 transition-colors ${
                  active
                    ? 'text-emerald-400 border-emerald-400'
                    : 'text-slate-400 border-transparent hover:text-white'
                }`}
              >
                {persona.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-12 items-start">
        {/* LEFT COLUMN: LIVE BORROWER FEATURE VECTORS */}
        <div className="lg:col-span-4 pt-6 border-t border-white/10 space-y-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">
              Feature Vector Inputs
            </span>
            {loading && <span className="text-[11px] font-mono-num text-emerald-400">Computing...</span>}
          </div>

          <div className="space-y-5">
            <div>
              <div className="flex justify-between text-xs text-slate-400 mb-1">
                <span>Monthly Net Income</span>
                <span className="font-mono-num text-white font-bold">{formatINR(params.monthlyIncome)}</span>
              </div>
              <input
                type="range"
                min={25000}
                max={400000}
                step={5000}
                value={params.monthlyIncome}
                onChange={(e) => setParams({ ...params, monthlyIncome: Number(e.target.value) })}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-400 mb-1">
                <span>Existing Monthly EMIs</span>
                <span className="font-mono-num text-white font-bold">{formatINR(params.existingEmi)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={150000}
                step={2000}
                value={params.existingEmi}
                onChange={(e) => setParams({ ...params, existingEmi: Number(e.target.value) })}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-400 mb-1">
                <span>CIBIL Credit Score</span>
                <span className="font-mono-num text-emerald-400 font-bold">{params.creditScore}</span>
              </div>
              <input
                type="range"
                min={550}
                max={850}
                step={5}
                value={params.creditScore}
                onChange={(e) => setParams({ ...params, creditScore: Number(e.target.value) })}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-400 mb-1">
                <span>Requested Principal</span>
                <span className="font-mono-num text-white font-bold">{formatINR(params.requestedAmount)}</span>
              </div>
              <input
                type="range"
                min={100000}
                max={4000000}
                step={50000}
                value={params.requestedAmount}
                onChange={(e) => setParams({ ...params, requestedAmount: Number(e.target.value) })}
                className="w-full"
              />
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <div className="flex justify-between text-xs text-slate-400 mb-1">
                  <span>Tenure</span>
                  <span className="font-mono-num text-white font-bold">{params.tenureMonths}m</span>
                </div>
                <input
                  type="range"
                  min={12}
                  max={120}
                  step={6}
                  value={params.tenureMonths}
                  onChange={(e) => setParams({ ...params, tenureMonths: Number(e.target.value) })}
                  className="w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-400 mb-1">
                  <span>Volatility (σ)</span>
                  <span className="font-mono-num text-amber-400 font-bold">{params.incomeVolatilityPct}%</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={40}
                  step={1}
                  value={params.incomeVolatilityPct}
                  onChange={(e) =>
                    setParams({ ...params, incomeVolatilityPct: Number(e.target.value) })
                  }
                  className="w-full"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <span className="text-xs text-slate-300 font-semibold">RBI Digital V-CIP KYC</span>
              <button
                type="button"
                onClick={() => setParams({ ...params, kycVerified: !params.kycVerified })}
                className={`text-xs font-bold uppercase tracking-wider transition-colors ${
                  params.kycVerified ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {params.kycVerified ? 'Verified (Active)' : 'Pending — Click to Simulate'}
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              disabled={submitting || !result}
              onClick={handleSubmitToTracker}
              className="w-full py-3.5 rounded-full bg-emerald-600 text-white hover:bg-emerald-500 font-bold text-xs uppercase tracking-wider transition-colors disabled:opacity-50"
            >
              {submitting ? 'Submitting Offer...' : 'Submit ML Offer to Tracker →'}
            </button>
            <button
              type="button"
              onClick={() =>
                onOpenChat(
                  `I ran the Neural Risk Lab: income ₹${params.monthlyIncome}, score ${params.creditScore}, loan ₹${params.requestedAmount} for ${params.tenureMonths} months.`
                )
              }
              className="w-full py-2.5 text-slate-300 hover:text-emerald-400 font-bold text-xs uppercase tracking-wider transition-colors"
            >
              Discuss Terms with Asha AI &rarr;
            </button>
          </div>

          {/* AUTOMATED BANK STATEMENT CASHFLOW EXTRACTOR */}
          <div className="pt-5 border-t border-white/10 space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-400 block">
              Bank Statement Ingestion
            </span>
            <p className="text-xs text-slate-400 leading-relaxed">
              Parse CSV/TXT bank statements to auto-extract salary inflows, NACH EMIs, and income volatility (σ).
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs font-bold">
              <button
                type="button"
                onClick={() => void analyzeStatement(SAMPLE_STATEMENT_CSV)}
                className="text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                Simulate 6-Mo Statement &rarr;
              </button>
              <label className="cursor-pointer text-slate-300 hover:text-white transition-colors">
                Upload CSV/TXT
                <input type="file" accept=".csv,.txt" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>
            {statementInsights.length > 0 && (
              <ul className="space-y-1.5 pt-2 text-[11px] text-slate-300 font-mono-num">
                {statementInsights.map((ins) => (
                  <li key={ins} className="border-l-2 border-emerald-400 pl-2.5">
                    {ins}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: TELEMETRY, MONTE CARLO FAN, SHAP & COUNTERFACTUALS */}
        <div className="lg:col-span-8 space-y-12">
          {result && (
            <>
              {/* TOP ML KPI STRIP */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 pt-6 border-t border-white/10">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">Default Prob (PD)</p>
                  <p
                    className={`font-mono-num text-3xl font-extrabold mt-1 ${
                      result.pdPct < 5
                        ? 'text-emerald-400'
                        : result.pdPct < 14
                        ? 'text-amber-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {result.pdPct}%
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{result.riskTier}</p>
                </div>

                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">Dynamic APR</p>
                  <p className="font-mono-num text-3xl font-extrabold text-white mt-1">
                    {result.dynamicAprPct}%
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    EMI {formatINR(result.proposedEmi)}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">24-Mo Survival</p>
                  <p className="font-mono-num text-3xl font-extrabold text-emerald-400 mt-1">
                    {result.survivalRatePct}%
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">1,000 Shock Paths</p>
                </div>

                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">Expected Loss</p>
                  <p className="font-mono-num text-3xl font-extrabold text-white mt-1">
                    {formatINR(result.expectedLoss)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">FOIR {result.foirPct}%</p>
                </div>
              </div>

              {/* 1,000-PATH MONTE CARLO CASHFLOW FAN */}
              <div className="pt-6 border-t border-white/10 space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-400">
                      Stochastic Cashflow Stress Test
                    </span>
                    <h2 className="text-xl font-bold text-white mt-0.5">
                      24-Month Liquidity Fan (P10 / Median / P90)
                    </h2>
                  </div>
                  <p className="text-xs font-mono-num text-slate-400">
                    95% Tail Cushion (M24):{' '}
                    <span className={result.var95Buffer >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                      {formatINR(result.var95Buffer)}
                    </span>
                  </p>
                </div>

                <div className="w-full overflow-hidden">
                  <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-56 overflow-visible">
                    <defs>
                      <linearGradient id="mcRibbon" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#10b981" stopOpacity="0.03" />
                      </linearGradient>
                    </defs>

                    {/* Zero Distress Threshold */}
                    <line
                      x1={padX}
                      x2={svgW - padX}
                      y1={zeroY}
                      y2={zeroY}
                      stroke="#f43f5e"
                      strokeOpacity="0.45"
                      strokeDasharray="4 4"
                    />
                    <text x={padX} y={zeroY - 6} fill="#fb7185" fontSize="10" fontFamily="monospace">
                      ZERO BUFFER THRESHOLD
                    </text>

                    {/* P10-P90 Confidence Band */}
                    {p90Area && <path d={p90Area} fill="url(#mcRibbon)" />}

                    {/* Median P50 Trajectory */}
                    {p50Path && (
                      <path
                        d={p50Path}
                        fill="none"
                        stroke="#34d399"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    )}
                  </svg>
                </div>
              </div>

              {/* SHAP FEATURE ATTRIBUTION WATERFALL */}
              <div className="pt-6 border-t border-white/10 space-y-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-400">
                    Explainable AI (XAI)
                  </span>
                  <h2 className="text-xl font-bold text-white mt-0.5">
                    SHAP-Style Log-Odds Feature Attribution
                  </h2>
                </div>

                <div className="space-y-3">
                  {result.shapAttributions.map((item) => {
                    const widthPct = Math.min(100, Math.max(8, Math.abs(item.logOdds) * 42));
                    const favorable = item.direction === 'favorable';
                    return (
                      <div key={item.feature} className="grid grid-cols-12 items-center gap-4 text-xs">
                        <div className="col-span-5 sm:col-span-4 flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-200">{item.feature}</span>
                          <span className="font-mono-num text-slate-400">{item.valueLabel}</span>
                        </div>
                        <div className="col-span-5 sm:col-span-6 h-1.5 bg-white/5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              favorable ? 'bg-emerald-400' : 'bg-rose-400'
                            }`}
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                        <div
                          className={`col-span-2 text-right font-mono-num font-bold ${
                            favorable ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {item.impactPct > 0 ? `+${item.impactPct}%` : `${item.impactPct}%`}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 2D SENSITIVITY MATRIX (PRINCIPAL x TENURE) */}
              {result.sensitivityGrid && result.sensitivityGrid.length > 0 && (
                <div className="pt-6 border-t border-white/10 space-y-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-400">
                      Interactive Underwriting Surface
                    </span>
                    <h2 className="text-xl font-bold text-white mt-0.5">
                      Principal × Tenure Risk & EMI Matrix (Click Any Cell to Apply)
                    </h2>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-white/10 text-slate-400 uppercase font-mono-num">
                        <tr>
                          <th className="py-2.5 pr-4">Principal</th>
                          {result.sensitivityGrid[0].cells.map((c) => (
                            <th key={c.tenureMonths} className="py-2.5 px-3">
                              {c.tenureMonths} Months
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 font-mono-num">
                        {result.sensitivityGrid.map((row) => (
                          <tr key={row.amount}>
                            <td className="py-3 pr-4 font-bold text-white">
                              {formatINR(row.amount)}
                            </td>
                            {row.cells.map((cell) => {
                              const selected =
                                Math.abs(row.amount - params.requestedAmount) < 5000 &&
                                cell.tenureMonths === params.tenureMonths;
                              const colorClass =
                                cell.pdPct < 5
                                  ? 'text-emerald-400'
                                  : cell.pdPct < 15
                                  ? 'text-amber-300'
                                  : 'text-rose-400';
                              return (
                                <td key={cell.tenureMonths} className="py-2 px-3">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setParams((prev) => ({
                                        ...prev,
                                        requestedAmount: row.amount,
                                        tenureMonths: cell.tenureMonths,
                                      }))
                                    }
                                    className={`text-left transition-opacity hover:opacity-100 ${
                                      selected ? 'underline decoration-emerald-400 underline-offset-4' : 'opacity-80'
                                    }`}
                                  >
                                    <span className={`font-bold block ${colorClass}`}>
                                      {cell.pdPct}% PD
                                    </span>
                                    <span className="text-[11px] text-slate-400">
                                      {formatINR(cell.emi)}/mo
                                    </span>
                                  </button>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* AI COUNTERFACTUAL OPTIMIZER */}
              {result.counterfactuals.length > 0 && (
                <div className="pt-6 border-t border-white/10 space-y-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-300">
                      Counterfactual Optimization Engine
                    </span>
                    <h2 className="text-xl font-bold text-white mt-0.5">
                      Minimal Changes to Lower Risk & APR
                    </h2>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-8">
                    {result.counterfactuals.map((cf) => (
                      <div key={cf.id} className="pt-4 border-t border-white/10 space-y-2">
                        <p className="font-mono-num text-xs font-bold text-emerald-400">
                          -{cf.pdDropPct}% PD • -{cf.aprDropBps} bps APR
                        </p>
                        <h3 className="text-sm font-bold text-white">{cf.title}</h3>
                        <p className="text-xs text-slate-400">
                          New Default Prob: <strong className="text-white">{cf.newPdPct}%</strong>
                        </p>
                        <button
                          type="button"
                          onClick={() => applyCounterfactual(cf.patch)}
                          className="text-xs font-bold text-emerald-400 hover:text-emerald-300 pt-1 transition-colors"
                        >
                          {cf.actionLabel} &rarr;
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
