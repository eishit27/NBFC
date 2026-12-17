import React from 'react';
import { BotType } from '../types';

interface HeaderProps {
  botType: BotType;
  onClose?: () => void;
}

const getBotInfo = (botType: BotType) => {
  switch (botType) {
    case 'ASHA_CONCIERGE':
      return { name: 'Asha', title: 'Private Credit Concierge' };
    case 'PERSONAL_LOAN_SPECIALIST':
      return { name: 'Personal Loan Desk', title: 'Guiding your application' };
    case 'GOLD_LOAN_SPECIALIST':
      return { name: 'Gold Loan Desk', title: 'Instant Valuation & Approval' };
    case 'HOME_LOAN_SPECIALIST':
      return { name: 'Home Loan Desk', title: 'Property Finance Desk' };
    case 'CAR_LOAN_SPECIALIST':
      return { name: 'Vehicle Finance Desk', title: 'Auto & EV Processing' };
    case 'BUSINESS_LOAN_SPECIALIST':
      return { name: 'Business Finance Desk', title: 'SME Lending Desk' };
    default:
      return { name: 'Aurelia Assistant', title: 'Online' };
  }
};

export const Header: React.FC<HeaderProps> = ({ botType, onClose }) => {
  const { name, title } = getBotInfo(botType);

  return (
    <header className="bg-[#06090F]/95 backdrop-blur-md border-b border-slate-800 flex-shrink-0 z-10 sticky top-0">
      <div className="max-w-3xl mx-auto px-4">
        <div className="flex items-center justify-between h-14">
          <div>
            <h1 className="text-sm font-bold text-white leading-tight">{name}</h1>
            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">{title}</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/25">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 animate-pulse" />
              <span className="text-[10px] font-bold text-emerald-300">LIVE</span>
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Minimize Asha chat"
                className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-base font-bold transition-colors"
              >
                &times;
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
