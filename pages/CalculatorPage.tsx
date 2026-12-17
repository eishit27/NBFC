import React, { useMemo, useState } from 'react';
import { calculateLoanEMI } from '../services/geminiService';

const formatINR = (val: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(val));

export const CalculatorPage: React.FC<{ onOpenChat: (prompt?: string) => void }> = ({
  onOpenChat,
}) => {
  const [calcAmount, setCalcAmount] = useState(1500000);
  const [calcRate, setCalcRate] = useState(9.25);
  const [calcTenure, setCalcTenure] = useState(60);
  const [extraMonthlyPrepay, setExtraMonthlyPrepay] = useState(5000);

  const emiResult = calculateLoanEMI(calcAmount, calcRate, calcTenure);

  const prepaymentAnalysis = useMemo(() => {
    const r = calcRate / 12 / 100;
    const baseEmi =
      r <= 0
        ? calcAmount / calcTenure
        : (calcAmount * r * Math.pow(1 + r, calcTenure)) / (Math.pow(1 + r, calcTenure) - 1);
    const baseTotalInterest = baseEmi * calcTenure - calcAmount;

    let balance = calcAmount;
    let totalInterestPaid = 0;
    let months = 0;
    const yearlyRows: Array<{
      year: number;
      principalPaid: number;
      interestPaid: number;
      endingBalance: number;
    }> = [];

    let yearPrincipal = 0;
    let yearInterest = 0;

    while (balance > 0.5 && months < calcTenure) {
      months += 1;
      const interest = balance * r;
      const scheduledPrincipal = Math.min(balance, baseEmi - interest + extraMonthlyPrepay);
      balance = Math.max(0, balance - scheduledPrincipal);
      totalInterestPaid += interest;
      yearPrincipal += scheduledPrincipal;
      yearInterest += interest;

      if (months % 12 === 0 || balance <= 0.5) {
        yearlyRows.push({
          year: Math.ceil(months / 12),
          principalPaid: Math.round(yearPrincipal),
          interestPaid: Math.round(yearInterest),
          endingBalance: Math.round(balance),
        });
        yearPrincipal = 0;
        yearInterest = 0;
      }
    }

    return {
      baseTotalInterest: Math.round(baseTotalInterest),
      interestSaved: Math.max(0, Math.round(baseTotalInterest - totalInterestPaid)),
      monthsSaved: Math.max(0, calcTenure - months),
      newTenureMonths: months,
      yearlyRows,
    };
  }, [calcAmount, calcRate, calcTenure, extraMonthlyPrepay]);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 space-y-10">
      <div>
        <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
          Repayment Intelligence
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white mt-1">
          EMI, Prepayment & Amortization Simulator
        </h1>
        <p className="text-sm text-slate-400 mt-2 max-w-2xl">
          Model extra monthly part-prepayments to see exactly how much interest you save and how many months early you close your loan.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-6 pt-6 border-t border-white/10 space-y-6">
          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-400 mb-1.5">
              <span>Principal Amount</span>
              <span className="font-mono-num text-white font-bold">{formatINR(calcAmount)}</span>
            </div>
            <input
              type="range"
              min={100000}
              max={10000000}
              step={50000}
              value={calcAmount}
              onChange={(e) => setCalcAmount(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-400 mb-1.5">
              <span>Interest Rate</span>
              <span className="font-mono-num text-white font-bold">{calcRate.toFixed(2)}% p.a.</span>
            </div>
            <input
              type="range"
              min={7}
              max={18}
              step={0.05}
              value={calcRate}
              onChange={(e) => setCalcRate(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-400 mb-1.5">
              <span>Base Tenure</span>
              <span className="font-mono-num text-white font-bold">{calcTenure} Months</span>
            </div>
            <input
              type="range"
              min={6}
              max={240}
              step={6}
              value={calcTenure}
              onChange={(e) => setCalcTenure(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="pt-4 border-t border-white/10">
            <div className="flex justify-between text-xs font-semibold text-emerald-400 mb-1.5">
              <span>Extra Monthly Prepayment</span>
              <span className="font-mono-num font-bold">{formatINR(extraMonthlyPrepay)}/mo</span>
            </div>
            <input
              type="range"
              min={0}
              max={50000}
              step={1000}
              value={extraMonthlyPrepay}
              onChange={(e) => setExtraMonthlyPrepay(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        <div className="lg:col-span-6 pt-6 border-t border-white/10 text-white space-y-6">
          <div className="flex items-end justify-between border-b border-white/10 pb-5">
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-400">Base Monthly EMI</p>
              <p className="font-mono-num text-3xl sm:text-4xl font-bold mt-1">{emiResult.monthlyEMI}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-400">Base Interest</p>
              <p className="font-mono-num text-base font-semibold text-slate-200">
                {formatINR(prepaymentAnalysis.baseTotalInterest)}
              </p>
            </div>
          </div>

          <div className="border-l-2 border-emerald-400 pl-4 space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Early Closure Savings
            </p>
            <p className="font-mono-num text-3xl font-bold text-emerald-400">
              Save {formatINR(prepaymentAnalysis.interestSaved)}
            </p>
            <p className="text-xs text-slate-300">
              Finish <strong>{prepaymentAnalysis.monthsSaved} months early</strong> ({prepaymentAnalysis.newTenureMonths} months total)
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenChat(`I need a personal loan of ${calcAmount} for ${calcTenure} months`)}
            className="w-full py-3.5 rounded-full bg-white text-[#06090F] hover:bg-emerald-400 font-bold text-sm transition-colors"
          >
            Apply with This Estimate &rarr;
          </button>
        </div>
      </div>

      <div className="overflow-x-auto border-t border-white/10 pt-8">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 text-slate-400 uppercase font-bold">
            <tr>
              <th className="p-4">Schedule Year</th>
              <th className="p-4">Principal Repaid</th>
              <th className="p-4">Interest Paid</th>
              <th className="p-4">Closing Balance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {prepaymentAnalysis.yearlyRows.map((row) => (
              <tr key={row.year}>
                <td className="p-4 font-bold text-white">Year {row.year}</td>
                <td className="p-4 font-mono-num text-emerald-400 font-semibold">
                  {formatINR(row.principalPaid)}
                </td>
                <td className="p-4 font-mono-num text-amber-400 font-semibold">
                  {formatINR(row.interestPaid)}
                </td>
                <td className="p-4 font-mono-num text-slate-300">{formatINR(row.endingBalance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
