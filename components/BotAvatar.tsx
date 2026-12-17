import React from 'react';
import { BotType } from '../types';

interface BotAvatarProps {
  botType: BotType | 'GENERIC';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isThinking?: boolean;
  className?: string;
}

const getBotColor = (type: BotType | 'GENERIC') => {
  switch (type) {
    case 'ASHA_CONCIERGE': return 'bg-blue-600';
    case 'PERSONAL_LOAN_SPECIALIST': return 'bg-indigo-600';
    case 'GOLD_LOAN_SPECIALIST': return 'bg-amber-500';
    case 'HOME_LOAN_SPECIALIST': return 'bg-emerald-600';
    case 'CAR_LOAN_SPECIALIST': return 'bg-rose-500';
    case 'BUSINESS_LOAN_SPECIALIST': return 'bg-slate-700';
    default: return 'bg-gray-500';
  }
};

const getSizeClass = (size: string) => {
  switch (size) {
    case 'sm': return 'w-8 h-8';
    case 'md': return 'w-10 h-10';
    case 'lg': return 'w-16 h-16';
    case 'xl': return 'w-24 h-24';
    default: return 'w-10 h-10';
  }
};

export const BotAvatar: React.FC<BotAvatarProps> = ({ botType, size = 'md', isThinking = false, className = '' }) => {
  const bgColor = getBotColor(botType);
  const sizeClass = getSizeClass(size);
  
  // Calculate relative sizes for SVG parts
  const isLarge = size === 'lg' || size === 'xl';

  return (
    <div className={`${sizeClass} ${bgColor} rounded-full flex items-center justify-center shadow-lg relative ${className} transition-colors duration-500`}>
      <svg 
        viewBox="0 0 100 100" 
        className={`w-[70%] h-[70%] overflow-visible ${isThinking ? 'animate-float' : ''}`}
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Antenna */}
        <line x1="50" y1="20" x2="50" y2="5" stroke="white" strokeWidth="4" strokeLinecap="round" />
        <circle cx="50" cy="5" r="5" fill={isThinking ? '#ef4444' : 'white'} className={isThinking ? 'animate-pulse-antenna' : ''} />

        {/* Head */}
        <rect x="15" y="20" width="70" height="60" rx="12" fill="white" />
        
        {/* Face Screen */}
        <rect x="25" y="30" width="50" height="30" rx="6" fill="#1e293b" />
        
        {/* Eyes - White for better contrast */}
        <g className="animate-blink">
            <circle cx="40" cy="45" r="4" fill="white" />
            <circle cx="60" cy="45" r="4" fill="white" />
        </g>

        {/* Mouth */}
        {isThinking ? (
           <g transform="translate(42, 53)">
             <circle cx="0" cy="0" r="2" fill="white" className="animate-bounce" style={{animationDelay: '0s'}} />
             <circle cx="8" cy="0" r="2" fill="white" className="animate-bounce" style={{animationDelay: '0.1s'}} />
             <circle cx="16" cy="0" r="2" fill="white" className="animate-bounce" style={{animationDelay: '0.2s'}} />
           </g>
        ) : (
            <path d="M 40 53 Q 50 58 60 53" stroke="white" strokeWidth="3" strokeLinecap="round" />
        )}

        {/* Ears/Bolts */}
        <rect x="10" y="45" width="5" height="10" rx="1" fill="#cbd5e1" />
        <rect x="85" y="45" width="5" height="10" rx="1" fill="#cbd5e1" />
      </svg>
      
      {/* Online Status Dot */}
      <span className="absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full bg-green-400 ring-2 ring-white" />
    </div>
  );
};