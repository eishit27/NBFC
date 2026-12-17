import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { MOCK_CUSTOMERS } from '../services/geminiService';

export interface UserSessionContext {
  name: string;
  isLoggedIn: boolean;
  hasFilledKYC: boolean;
}

interface SiteLayoutProps {
  userContext: UserSessionContext;
  onUpdateUser: (next: UserSessionContext) => void;
  apiOnline: boolean;
  children: React.ReactNode;
}

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/products', label: 'Loans' },
  { to: '/eligibility', label: 'Eligibility & KFS' },
  { to: '/intelligence', label: 'AI Risk Lab' },
  { to: '/calculator', label: 'Calculator' },
  { to: '/tracker', label: 'Tracker' },
  { to: '/grievance', label: 'RBI & Support' },
];

export const SiteLayout: React.FC<SiteLayoutProps> = ({
  userContext,
  onUpdateUser,
  apiOnline,
  children,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loginName, setLoginName] = useState(
    userContext.name === 'Guest' ? 'Aarav Sharma' : userContext.name
  );

  useEffect(() => {
    window.scrollTo(0, 0);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateUser({
      ...userContext,
      name: loginName.trim() || 'Aarav Sharma',
      isLoggedIn: true,
    });
    setLoginModalOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#06090F] text-slate-100">
      {/* TOP NAVIGATION */}
      <header className="sticky top-0 z-30 bg-[#06090F]/85 backdrop-blur-xl border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 shrink-0">
            <span className="font-extrabold tracking-[0.14em] uppercase text-base text-white">
              Aurelia Capital
            </span>
            <span className="hidden xl:inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400">
              <span className={`w-1.5 h-1.5 rounded-full ${apiOnline ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              {apiOnline ? 'Live' : 'Offline'}
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-[13px] font-semibold">
            {NAV_LINKS.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`transition-colors whitespace-nowrap ${
                    active ? 'text-emerald-400' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-5 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/kyc-form')}
              className={`hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold transition-colors ${
                userContext.hasFilledKYC
                  ? 'text-emerald-300 hover:text-emerald-200'
                  : 'text-amber-300 hover:text-amber-200'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${userContext.hasFilledKYC ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              {userContext.hasFilledKYC ? 'KYC Verified' : 'Digital KYC'}
            </button>

            <button
              type="button"
              onClick={() => setLoginModalOpen(true)}
              className="text-xs font-bold text-white hover:text-emerald-400 transition-colors"
            >
              {userContext.isLoggedIn ? userContext.name : 'Sign In'}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden text-xs font-bold uppercase tracking-wider text-slate-300 hover:text-white pl-2"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? 'Close' : 'Menu'}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="lg:hidden border-t border-white/10 bg-[#06090F]/95 px-5 py-4 flex flex-col gap-3 text-sm font-semibold">
            {NAV_LINKS.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`py-1 transition-colors ${
                    active ? 'text-emerald-400' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link to="/kyc-form" className="py-1 text-amber-300 hover:text-amber-200">
              {userContext.hasFilledKYC ? 'KYC Verified' : 'Complete Digital KYC'}
            </Link>
          </nav>
        )}
      </header>

      {/* PAGE CONTENT */}
      <main className="flex-1 pb-20">
        <div key={location.pathname} className="animate-page-fade">
          {children}
        </div>
      </main>

      {/* FOOTER */}
      <footer className="bg-[#04060A] text-slate-400 border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-8 text-xs">
          <div className="space-y-3">
            <span className="font-extrabold tracking-[0.14em] uppercase text-white text-sm block">
              Aurelia Capital
            </span>
            <p className="text-slate-400 leading-relaxed">
              RBI-standardized Key Fact Statements, zero-impact soft CIBIL checks, and AI-guided underwriting.
            </p>
          </div>

          <div className="space-y-2">
            <p className="font-bold text-white uppercase tracking-wider text-[11px]">Lending</p>
            <div className="flex flex-col gap-1.5 text-slate-400">
              <Link to="/products" className="hover:text-white">Loan Products & Compare</Link>
              <Link to="/eligibility" className="hover:text-white">Soft Eligibility & KFS</Link>
              <Link to="/intelligence" className="hover:text-white">AI Risk Lab</Link>
              <Link to="/calculator" className="hover:text-white">Prepayment Simulator</Link>
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-bold text-white uppercase tracking-wider text-[11px]">Account & Compliance</p>
            <div className="flex flex-col gap-1.5 text-slate-400">
              <Link to="/tracker" className="hover:text-white">Application Tracker</Link>
              <Link to="/kyc-form" className="hover:text-white">RBI V-CIP Digital KYC</Link>
              <Link to="/grievance" className="hover:text-white">Grievance & DLA Registry</Link>
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-bold text-white uppercase tracking-wider text-[11px]">Nodal Officer</p>
            <p className="text-slate-400">Meera Krishnan • 1800-209-6060</p>
            <p className="text-slate-400">30-Day RBI Ombudsman SLA</p>
          </div>
        </div>
      </footer>

      {/* LOGIN MODAL */}
      {loginModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLoginModalOpen(false)}
        >
          <div
            className="bg-[#0D131F] rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-800 space-y-5 text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold text-white">Borrower Session</h3>
              <button
                type="button"
                onClick={() => setLoginModalOpen(false)}
                className="text-slate-400 hover:text-white font-bold text-lg"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-3">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Borrower Name
              </label>
              <input
                type="text"
                value={loginName}
                onChange={(e) => setLoginName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-700 text-sm bg-[#06090F] text-white outline-none focus:border-emerald-500"
                placeholder="Enter your name"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors"
              >
                Sign In as Borrower
              </button>
            </form>

            <div className="pt-3 border-t border-slate-800 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                One-Click Verified Demo Profiles
              </p>
              {Object.values(MOCK_CUSTOMERS).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    onUpdateUser({ name: c.name, isLoggedIn: true, hasFilledKYC: true });
                    setLoginModalOpen(false);
                  }}
                  className="w-full text-left p-3 rounded-xl border border-slate-800 bg-[#06090F] hover:border-emerald-500/60 transition-colors"
                >
                  <div className="flex justify-between items-center text-xs font-bold">
                    <span className="text-white">{c.name}</span>
                    <span className="font-mono-num text-emerald-400">Score: {c.creditScore}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">{c.scenario}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
