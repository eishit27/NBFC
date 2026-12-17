import React, { useState } from 'react';
import { UserSessionContext } from '../components/SiteLayout';

export interface GrievanceTicket {
  docketId: string;
  applicantName: string;
  category: string;
  description: string;
  status: string;
  nodalOfficer: string;
  slaDeadline: string;
  createdAt: string;
}

export interface PartnerItem {
  name: string;
  type: string;
  rbiRegNo: string;
  purpose: string;
  status: string;
}

export const GrievancePage: React.FC<{
  userContext: UserSessionContext;
  grievances: GrievanceTicket[];
  partners: PartnerItem[];
  nodalInfo: { name: string; email: string; phone: string; rbiCmsUrl: string } | null;
  onGrievanceCreated: (ticket: GrievanceTicket) => void;
}> = ({ userContext, grievances, partners, nodalInfo, onGrievanceCreated }) => {
  const [grievCategory, setGrievCategory] = useState('Hidden Fee / KFS Query');
  const [grievDesc, setGrievDesc] = useState('');
  const [grievSubmitting, setGrievSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grievDesc.trim()) return;
    setGrievSubmitting(true);
    try {
      const res = await fetch('/api/grievances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicantName: userContext.name,
          category: grievCategory,
          description: grievDesc,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        onGrievanceCreated(data.grievance);
        setGrievDesc('');
      }
    } finally {
      setGrievSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 space-y-10">
      <div>
        <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
          RBI Digital Lending Accountability
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white mt-1">
          Grievance Redressal & Authorized Partner Registry
        </h1>
        <p className="text-sm text-slate-400 mt-2 max-w-2xl">
          Raise tracked grievance dockets with a 30-day RBI Ombudsman escalation SLA and verify every authorized DLA and Lending Service Provider.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-12">
        <div className="lg:col-span-6 pt-6 border-t border-white/10 space-y-6">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-400">
              30-Day RBI Ombudsman SLA
            </span>
            <h2 className="text-xl font-bold text-white mt-1">Grievance Redressal Desk</h2>
            {nodalInfo && (
              <p className="text-xs text-slate-400 mt-1">
                Nodal Officer: <strong className="text-white">{nodalInfo.name}</strong> ({nodalInfo.email})
              </p>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <select
              value={grievCategory}
              onChange={(e) => setGrievCategory(e.target.value)}
              className="w-full px-0 py-2.5 border-b border-slate-800 focus:border-emerald-400 text-xs font-semibold bg-transparent text-white outline-none"
            >
              <option className="bg-[#06090F]">Hidden Fee / KFS Query</option>
              <option className="bg-[#06090F]">Foreclosure Statement Delay</option>
              <option className="bg-[#06090F]">KYC / Disbursal Hold</option>
              <option className="bg-[#06090F]">Collection Conduct Report</option>
            </select>
            <textarea
              rows={2}
              value={grievDesc}
              onChange={(e) => setGrievDesc(e.target.value)}
              placeholder="Describe your issue to generate a tracked Grievance Docket ID..."
              className="w-full px-0 py-2.5 border-b border-slate-800 focus:border-emerald-400 text-xs resize-none bg-transparent text-white outline-none"
            />
            <button
              type="submit"
              disabled={grievSubmitting || !grievDesc.trim()}
              className="px-6 py-2.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition-colors disabled:opacity-50"
            >
              {grievSubmitting ? 'Filing...' : 'Raise Grievance Docket'}
            </button>
          </form>

          <div className="space-y-5 pt-4 border-t border-white/10 max-h-72 overflow-y-auto">
            {grievances.map((g) => (
              <div key={g.docketId} className="pb-4 border-b border-white/5 text-xs">
                <div className="flex justify-between font-bold">
                  <span className="font-mono-num text-rose-400">{g.docketId}</span>
                  <span className="text-slate-400">{g.status}</span>
                </div>
                <p className="font-semibold text-white mt-1">{g.category}</p>
                <p className="text-slate-400 mt-0.5">{g.description}</p>
                <p className="text-[10px] text-slate-500 mt-1 font-mono-num">
                  RBI Escalation Deadline: {new Date(g.slaDeadline).toLocaleDateString('en-IN')}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 pt-6 border-t border-white/10 space-y-6">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              RBI Digital Lending Transparency
            </span>
            <h2 className="text-xl font-bold text-white mt-1">Authorized DLAs & LSP Registry</h2>
            <p className="text-xs text-slate-400 mt-1">
              All disbursements flow directly from the NBFC account to your verified bank account.
            </p>
          </div>

          <div className="space-y-5">
            {partners.map((pt) => (
              <div key={pt.rbiRegNo} className="pb-4 border-b border-white/5 text-xs">
                <div className="flex justify-between items-center font-bold">
                  <span className="text-white">{pt.name}</span>
                  <span className="text-emerald-400 uppercase tracking-wider text-[10px]">
                    {pt.status}
                  </span>
                </div>
                <p className="text-slate-300 font-semibold mt-1 font-mono-num">
                  {pt.type} · {pt.rbiRegNo}
                </p>
                <p className="text-slate-400 mt-1">{pt.purpose}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
