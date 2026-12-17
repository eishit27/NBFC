import React from 'react';
import { Link } from 'react-router-dom';

export interface LoanApplication {
  id: string;
  applicantName: string;
  loanType: string;
  amount: number;
  tenureMonths: number;
  interestRate: number;
  apr: number;
  processingFee: number;
  monthlyEmi: number;
  stage: string;
  createdAt: string;
}

const STAGES = [
  'SUBMITTED',
  'SOFT_CHECK_PASSED',
  'KYC_VERIFIED',
  'UNDERWRITING',
  'SANCTIONED',
  'DISBURSED',
];

const formatINR = (val: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(val));

export const TrackerPage: React.FC<{
  applications: LoanApplication[];
  onAdvanceStage: (id: string) => void;
}> = ({ applications, onAdvanceStage }) => {
  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 space-y-10">
      <div>
        <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
          Backend Persisted Pipeline
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white mt-1">
          Live Application & Disbursal Tracker
        </h1>
        <p className="text-sm text-slate-400 mt-2 max-w-2xl">
          Track every submitted loan application across soft-check, Video KYC, underwriting, sanction, and direct bank disbursal.
        </p>
      </div>

      <div className="space-y-10">
        {applications.length === 0 && (
          <div className="pt-8 border-t border-white/10 space-y-3">
            <p className="text-sm text-slate-400">
              No active applications in your pipeline yet.
            </p>
            <div className="flex flex-wrap gap-6 text-xs font-bold">
              <Link to="/eligibility" className="text-emerald-400 hover:text-emerald-300">
                Run Soft Eligibility & KFS &rarr;
              </Link>
              <Link to="/intelligence" className="text-white hover:text-emerald-400">
                Launch AI Risk Lab &rarr;
              </Link>
            </div>
          </div>
        )}
        {applications.map((appItem) => {
          const stageIdx = STAGES.indexOf(appItem.stage);
          return (
            <div
              key={appItem.id}
              className="pt-8 border-t border-white/10 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="font-mono-num text-xs font-bold text-emerald-400">{appItem.id}</span>
                  <h2 className="text-lg font-bold text-white">
                    {appItem.applicantName} · {appItem.loanType}
                  </h2>
                  <p className="font-mono-num text-xs text-slate-400 mt-0.5">
                    {formatINR(appItem.amount)} · {appItem.tenureMonths} mo · EMI{' '}
                    {formatINR(appItem.monthlyEmi)} · APR {appItem.apr}%
                  </p>
                </div>
                <div className="flex items-center gap-5">
                  <span className="text-emerald-400 text-xs font-bold uppercase tracking-wider">
                    {appItem.stage.replace(/_/g, ' ')}
                  </span>
                  {stageIdx < STAGES.length - 1 && (
                    <button
                      type="button"
                      onClick={() => onAdvanceStage(appItem.id)}
                      className="px-4 py-1.5 rounded-full bg-white hover:bg-emerald-400 text-[#06090F] text-xs font-bold transition-colors"
                    >
                      Advance Stage &rarr;
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-4">
                {STAGES.map((st, idx) => (
                  <div
                    key={st}
                    className={`pt-2.5 text-[10px] font-bold border-t-2 ${
                      idx <= stageIdx
                        ? 'text-emerald-400 border-emerald-400'
                        : 'text-slate-500 border-white/10'
                    }`}
                  >
                    {st.replace(/_/g, ' ')}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
