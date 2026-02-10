import React from 'react';
import { BotType } from '../types';
import { BotAvatar } from './BotAvatar';

interface HeaderProps {
    botType: BotType;
}

const getBotInfo = (botType: BotType) => {
    switch (botType) {
      case 'ASHA_CONCIERGE':
        return { name: 'Asha', title: 'Your Digital Concierge' };
      case 'PERSONAL_LOAN_SPECIALIST':
        return { name: 'Personal Loan Specialist', title: 'Guiding your application' };
      case 'GOLD_LOAN_SPECIALIST':
        return { name: 'Gold Loan Expert', title: 'Instant Valuation & Approval' };
      case 'HOME_LOAN_SPECIALIST':
        return { name: 'Home Loan Advisor', title: 'Property Finance Desk' };
      case 'CAR_LOAN_SPECIALIST':
        return { name: 'Vehicle Finance Agent', title: 'Car Loan Processing' };
      case 'BUSINESS_LOAN_SPECIALIST':
        return { name: 'Business Finance Pro', title: 'SME Lending Desk' };
      default:
        return { name: 'Tata Capital Assistant', title: 'Online' };
    }
}

export const Header: React.FC<HeaderProps> = ({ botType }) => {
  const { name, title } = getBotInfo(botType);

  return (
    <header className="bg-white/80 backdrop-blur-md border-b border-white/20 shadow-sm flex-shrink-0 z-10 sticky top-0">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <div className="relative">
                <BotAvatar botType={botType} size="md" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900 leading-tight">{name}</h1>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{title}</p>
            </div>
          </div>
          <div className="flex items-center bg-green-50 px-3 py-1 rounded-full border border-green-100">
            <span className="relative flex h-2.5 w-2.5 mr-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
            </span>
            <span className="text-xs font-bold text-green-700">LIVE</span>
          </div>
        </div>
      </div>
    </header>
  );
};