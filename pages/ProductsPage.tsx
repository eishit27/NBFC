import React, { useState } from 'react';
import { BackendProduct } from './EligibilityPage';

const formatINR = (val: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(val));

export const ProductsPage: React.FC<{
  products: BackendProduct[];
  onOpenChat: (prompt?: string) => void;
}> = ({ products, onOpenChat }) => {
  const [compareIds, setCompareIds] = useState<string[]>([
    'HOME_LOAN_SPECIALIST',
    'PERSONAL_LOAN_SPECIALIST',
  ]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= 3
        ? [...prev.slice(1), id]
        : [...prev, id]
    );
  };

  const comparedProducts = products.filter((p) => compareIds.includes(p.id));

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 space-y-12">
      <div>
        <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
          Full NBFC Catalog
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white mt-1">
          Loan Products & Side-by-Side Comparison
        </h1>
        <p className="text-sm text-slate-400 mt-2 max-w-2xl">
          Compare up to 3 credit products on interest rate, processing fee, tenure, and foreclosure rules—or launch Asha AI directly for any product.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-12">
        {products.map((prod) => {
          const isCompared = compareIds.includes(prod.id);
          return (
            <div
              key={prod.id}
              className="pt-5 border-t border-white/10 hover:border-emerald-400/60 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                    {prod.badge}
                  </span>
                  <span className="font-mono-num text-sm font-bold text-emerald-400">{prod.rate}%</span>
                </div>
                <h2 className="text-lg font-bold text-white">{prod.title}</h2>
                <p className="text-xs text-slate-400 font-medium mb-2">{prod.category}</p>
                <p className="text-xs text-slate-400 leading-relaxed mb-5">{prod.description}</p>
              </div>

              <div className="space-y-3 pt-3 border-t border-white/5">
                <div className="flex justify-between text-[11px] text-slate-400 font-mono-num">
                  <span>Max {formatINR(prod.maxAmount)}</span>
                  <span>Fee {prod.processingFeePct}%</span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenChat(`I want a ${prod.title}`)}
                    className="text-xs font-bold text-white hover:text-emerald-400 transition-colors"
                  >
                    Apply &rarr;
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleCompare(prod.id)}
                    className={`text-xs font-semibold transition-colors ${
                      isCompared
                        ? 'text-emerald-400'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {isCompared ? 'Selected' : '+ Compare'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {comparedProducts.length > 0 && (
        <div className="overflow-x-auto border-t border-white/10 pt-8">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="p-4">Comparison Metric</th>
                {comparedProducts.map((p) => (
                  <th key={p.id} className="p-4 text-white font-bold">
                    {p.title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              <tr>
                <td className="p-4 font-semibold text-slate-400">Interest Rate</td>
                {comparedProducts.map((p) => (
                  <td key={p.id} className="p-4 font-mono-num font-bold text-emerald-400">
                    {p.rate}% p.a.
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-400">Processing Fee</td>
                {comparedProducts.map((p) => (
                  <td key={p.id} className="p-4 font-mono-num text-slate-200">
                    {p.processingFeePct}% + 18% GST
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-400">Max Tenure</td>
                {comparedProducts.map((p) => (
                  <td key={p.id} className="p-4 font-mono-num text-slate-200">
                    {p.maxTenureMonths} Months
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-400">Foreclosure Policy</td>
                {comparedProducts.map((p) => (
                  <td key={p.id} className="p-4 text-slate-300">
                    {p.foreclosureRule}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
