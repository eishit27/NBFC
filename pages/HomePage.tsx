import React from 'react';
import { Link, useNavigate } from 'react-router-dom';

interface HomePageProps {
  onOpenChat: (initialPrompt?: string) => void;
}

const FEATURED_SOLUTIONS = [
  {
    title: 'Home Loans',
    rate: 'From 8.45% p.a.',
    tag: 'Housing Finance',
    image:
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80',
    desc: 'Zero foreclosure charges on floating-rate individual housing loans.',
    prompt: 'I want a Home loan',
  },
  {
    title: 'Personal Credit',
    rate: 'From 10.99% p.a.',
    tag: 'Instant Disbursal',
    image:
      'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=900&q=80',
    desc: 'Collateral-free financing with upfront Key Fact Statement disclosures.',
    prompt: 'I want a Personal loan',
  },
  {
    title: 'Business & SME',
    rate: 'From 12.50% p.a.',
    tag: 'GST Powered',
    image:
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=80',
    desc: 'Working capital and machinery credit underwritten via cashflow.',
    prompt: 'I want a Business loan',
  },
  {
    title: 'Auto & EV Loans',
    rate: 'From 9.25% p.a.',
    tag: 'Up to 100% On-Road',
    image:
      'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=900&q=80',
    desc: 'Zero foreclosure fees on electric vehicles with rapid approval.',
    prompt: 'I want a Car loan',
  },
];

export const HomePage: React.FC<HomePageProps> = ({ onOpenChat }) => {
  const navigate = useNavigate();

  return (
    <div className="bg-[#06090F] text-slate-100">
      {/* SECTION 1: CINEMATIC FULL-BLEED HERO WITH BACKGROUND PHOTOGRAPHY */}
      <section className="relative min-h-[600px] flex items-center overflow-hidden bg-[#06090F] text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-35"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1800&q=80')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#06090F] via-[#06090F]/85 to-[#06090F]/35" />

        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 py-20 md:py-28 w-full">
          <div className="max-w-2xl space-y-6">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">
              RBI Compliant Digital NBFC • Zero Hidden Charges
            </p>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.06]">
              Financing that respects <span className="text-emerald-400">your clarity.</span>
            </h1>

            <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
              Experience transparent lending with upfront Key Fact Statements, zero-impact soft CIBIL checks, and instant conversational underwriting with Asha AI.
            </p>

            <div className="flex flex-wrap items-center gap-6 pt-2">
              <Link
                to="/eligibility"
                className="px-7 py-3.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm shadow-lg transition-all"
              >
                Check Soft Eligibility & KFS
              </Link>
              <button
                type="button"
                onClick={() => onOpenChat()}
                className="text-white hover:text-emerald-400 font-semibold text-sm transition-colors"
              >
                Talk to Asha AI &rarr;
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: TRUST & METRICS STRIP */}
      <section className="border-y border-white/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <p className="font-mono-num text-2xl font-bold text-white">8.45% p.a.</p>
            <p className="text-xs text-slate-400 mt-0.5">Home & Secured Rates</p>
          </div>
          <div>
            <p className="font-mono-num text-2xl font-bold text-white">0 Impact</p>
            <p className="text-xs text-slate-400 mt-0.5">Soft CIBIL Pre-Check</p>
          </div>
          <div>
            <p className="font-mono-num text-2xl font-bold text-white">100% APR</p>
            <p className="text-xs text-slate-400 mt-0.5">Upfront KFS Disclosure</p>
          </div>
          <div>
            <p className="font-mono-num text-2xl font-bold text-white">30 Days</p>
            <p className="text-xs text-slate-400 mt-0.5">RBI Ombudsman SLA</p>
          </div>
        </div>
      </section>

      {/* SECTION 3: VISUAL LENDING SOLUTIONS */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              Tailored Credit
            </span>
            <h2 className="text-3xl font-extrabold text-white mt-1">
              Solutions for Every Milestone
            </h2>
          </div>
          <Link
            to="/products"
            className="text-sm font-semibold text-emerald-400 hover:underline"
          >
            View all 8 products & compare &rarr;
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {FEATURED_SOLUTIONS.map((item) => (
            <div
              key={item.title}
              className="group flex flex-col justify-between"
            >
              <div>
                <div className="relative h-48 overflow-hidden rounded-2xl bg-[#06090F]">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-85"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#06090F] via-[#06090F]/25 to-transparent" />
                </div>
                <div className="pt-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                      {item.tag}
                    </span>
                    <span className="font-mono-num text-xs font-bold text-emerald-400">
                      {item.rate}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white">{item.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              </div>

              <div className="pt-4">
                <button
                  type="button"
                  onClick={() => onOpenChat(item.prompt)}
                  className="text-xs font-bold text-white hover:text-emerald-400 transition-colors"
                >
                  Apply with Asha &rarr;
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 4: DEDICATED TOOLS NAVIGATION */}
      <section className="border-t border-white/10 py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="max-w-2xl mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              Self-Serve Banking Suite
            </span>
            <h2 className="text-3xl font-extrabold text-white mt-1">
              Everything You Need, Organized Clearly
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-10">
            <Link
              to="/intelligence"
              className="group pt-6 border-t border-emerald-400/50 hover:border-emerald-400 transition-colors space-y-3"
            >
              <span className="font-mono-num text-xs font-bold text-emerald-400">01 / NEURAL RISK LAB</span>
              <h3 className="text-xl font-bold text-white group-hover:text-emerald-300 transition-colors">ML Underwriting & Stress Test</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Live Logistic Regression PD, SHAP attributions, 1,000-path Monte Carlo cashflow fan, and 1-click counterfactuals.
              </p>
              <span className="inline-block text-xs font-bold text-emerald-400 pt-1 transition-colors">
                Launch Risk Lab &rarr;
              </span>
            </Link>

            <Link
              to="/calculator"
              className="group pt-6 border-t border-white/10 hover:border-emerald-400/60 transition-colors space-y-3"
            >
              <span className="font-mono-num text-xs font-bold text-emerald-400">02 / SIMULATOR</span>
              <h3 className="text-xl font-bold text-white group-hover:text-emerald-300 transition-colors">Prepayment & Amortization</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Calculate exact interest saved and months shaved off your tenure with part-prepayments.
              </p>
              <span className="inline-block text-xs font-bold text-white pt-1 group-hover:text-emerald-400 transition-colors">
                Open Simulator &rarr;
              </span>
            </Link>

            <Link
              to="/tracker"
              className="group pt-6 border-t border-white/10 hover:border-emerald-400/60 transition-colors space-y-3"
            >
              <span className="font-mono-num text-xs font-bold text-emerald-400">03 / PIPELINE</span>
              <h3 className="text-xl font-bold text-white group-hover:text-emerald-300 transition-colors">Live Application Tracker</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Follow every stage from soft check and Video KYC to underwriting and bank disbursal.
              </p>
              <span className="inline-block text-xs font-bold text-white pt-1 group-hover:text-emerald-400 transition-colors">
                Track Applications &rarr;
              </span>
            </Link>

            <Link
              to="/grievance"
              className="group pt-6 border-t border-white/10 hover:border-emerald-400/60 transition-colors space-y-3"
            >
              <span className="font-mono-num text-xs font-bold text-emerald-400">04 / TRANSPARENCY</span>
              <h3 className="text-xl font-bold text-white group-hover:text-emerald-300 transition-colors">Grievance & RBI Registry</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                File tracked grievance dockets with 30-day SLA and inspect authorized DLAs/LSPs.
              </p>
              <span className="inline-block text-xs font-bold text-white pt-1 group-hover:text-emerald-400 transition-colors">
                Open Compliance Desk &rarr;
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 5: DIGITAL KYC EDITORIAL BANNER WITH FULL-BLEED BACKGROUND */}
      <section className="relative overflow-hidden py-24 text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-25"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1563013544-824ae1b704d3?auto=format&fit=crop&w=1600&q=80')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#06090F] via-[#06090F]/85 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#06090F] via-transparent to-[#06090F]" />

        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8">
          <div className="max-w-xl space-y-4">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-300">
              RBI V-CIP Paperless Onboarding
            </span>
            <h2 className="text-3xl font-extrabold">Complete Digital KYC in 2 Minutes</h2>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              Verify PAN/Aadhaar, capture a live selfie, and lock GPS coordinates directly in the browser to unlock instant sanctioning.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate('/kyc-form')}
                className="px-7 py-3.5 rounded-full bg-white text-[#06090F] hover:bg-emerald-400 font-bold text-sm transition-colors"
              >
                Launch Digital KYC Portal &rarr;
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
