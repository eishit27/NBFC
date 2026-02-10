import React from 'react';
import { ChatMessage, Sender, BotType } from '../types';
import { BotAvatar } from './BotAvatar';

interface ChatMessageProps {
  message: ChatMessage;
  botType?: BotType; // Optional: Pass active bot type for fallback
}

const formatText = (text: string) => {
  if (!text) return null;

  return text.split('\n').map((line, lineIdx) => {
    // Detect bullet points (starting with * or - followed by space)
    const bulletMatch = line.match(/^(\*|-)\s+(.*)/);
    const isBullet = !!bulletMatch;
    let content = bulletMatch ? bulletMatch[2] : line;

    // Regex explanation: Match **bold** OR *italics*
    const parts = content.split(/(\*\*.*?\*\*)|(\*.*?\*)/g).filter(p => p !== undefined);
    
    const renderedParts = parts.map((part, partIdx) => {
      // Handle Bold
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return <strong key={partIdx} className="font-bold text-gray-900">{part.slice(2, -2)}</strong>;
      }
      // Handle Italics
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2 && !part.startsWith('**')) {
        return <em key={partIdx} className="italic text-gray-800">{part.slice(1, -1)}</em>;
      }
      return part;
    });

    return (
      <div key={lineIdx} className={`${isBullet ? 'flex items-start pl-2' : 'min-h-[1.2em]'}`}>
        {isBullet && <span className="mr-2 text-current opacity-70 flex-shrink-0">•</span>}
        <span className="break-words leading-relaxed">{renderedParts}</span>
      </div>
    );
  });
};

const getUserBubbleGradient = (type: BotType) => {
  switch (type) {
    case 'ASHA_CONCIERGE': return 'from-blue-600 to-blue-700';
    case 'PERSONAL_LOAN_SPECIALIST': return 'from-indigo-600 to-indigo-700';
    case 'GOLD_LOAN_SPECIALIST': return 'from-amber-500 to-amber-600'; 
    case 'HOME_LOAN_SPECIALIST': return 'from-emerald-600 to-emerald-700';
    case 'CAR_LOAN_SPECIALIST': return 'from-rose-500 to-rose-600';
    case 'BUSINESS_LOAN_SPECIALIST': return 'from-slate-600 to-slate-700';
    default: return 'from-blue-600 to-blue-700';
  }
};

export const ChatMessageComponent: React.FC<ChatMessageProps> = ({ message, botType = 'ASHA_CONCIERGE' }) => {
  const isUser = message.sender === Sender.User;
  const isBot = message.sender === Sender.Asha || message.sender === Sender.Specialist;
  const isSystem = message.sender === Sender.System;

  if (isSystem) {
      return (
          <div className="text-center my-4 mx-2 animate-slide-up">
              <span className="px-3 py-1 bg-gray-200 rounded-full text-xs font-medium text-gray-600 shadow-sm">
                {message.text}
              </span>
          </div>
      )
  }

  // Determine which bot type to show for the avatar
  // Priority: 1. Stored botType in message (for history) 2. Current active botType (fallback)
  const avatarType: BotType = message.botType || (botType as BotType);

  // If the sender is Asha specifically, force Asha type
  const displayBotType = message.sender === Sender.Asha ? 'ASHA_CONCIERGE' : avatarType;

  const bubbleClasses = isUser
    ? `bg-gradient-to-br ${getUserBubbleGradient(displayBotType)} text-white rounded-br-none shadow-md`
    : 'bg-white text-gray-800 shadow-md rounded-bl-none border border-gray-100';
    
  const wrapperClasses = isUser ? 'justify-end' : 'justify-start';

  return (
    <div className={`flex items-end w-full my-3 ${wrapperClasses} animate-slide-up group`}>
        {isBot && (
             <div className="mr-3 mb-1 flex-shrink-0 transition-transform duration-200 group-hover:scale-110">
                <BotAvatar botType={displayBotType} size="sm" />
             </div>
        )}
      <div className={`max-w-[80%] rounded-2xl px-5 py-3.5 text-[15px] leading-relaxed ${bubbleClasses}`}>
        <div className="text-sm md:text-[15px]">
            {formatText(message.text)}
        </div>
        
        {message.loanCalculation && (
          <div className="mt-3 p-4 border rounded-xl bg-gray-50 text-gray-700 border-gray-200 shadow-inner">
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-200">
                  <h4 className="font-bold text-gray-800 text-sm uppercase tracking-wide">Loan Estimate</h4>
                  <div className="text-xs font-mono bg-blue-100 text-blue-800 px-2 py-0.5 rounded">EMI CALC</div>
              </div>
              
              <div className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
                  <div>
                      <p className="text-xs text-gray-500 uppercase font-semibold">Principal</p>
                      <p className="font-bold text-gray-900 text-base">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(message.loanCalculation.loanAmount)}</p>
                  </div>
                  <div>
                      <p className="text-xs text-gray-500 uppercase font-semibold">Interest</p>
                      <p className="font-bold text-gray-900 text-base">{message.loanCalculation.interestRate}%</p>
                  </div>
                    <div>
                      <p className="text-xs text-gray-500 uppercase font-semibold">Tenure</p>
                      <p className="font-bold text-gray-900 text-base">{message.loanCalculation.tenureMonths} Mo</p>
                  </div>
                   <div>
                      <p className="text-xs text-gray-500 uppercase font-semibold">Total Pay</p>
                      <p className="font-bold text-gray-900 text-base">{message.loanCalculation.totalAmountPayable}</p>
                  </div>
              </div>
              <div className="mt-4 pt-3 border-t border-gray-200 flex justify-between items-center">
                  <p className="text-sm font-semibold text-gray-600">Monthly EMI</p>
                  <p className="text-2xl font-bold text-blue-600">{message.loanCalculation.monthlyEMI}</p>
              </div>
          </div>
        )}
        
        {message.sanctionLetterUrl && (
            <a 
                href={message.sanctionLetterUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 flex items-center justify-center w-full bg-emerald-500 text-white font-bold py-3 px-4 rounded-xl hover:bg-emerald-600 hover:shadow-lg transition-all transform hover:-translate-y-0.5"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 animate-bounce" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
                Download Sanction Letter
            </a>
        )}
      </div>
    </div>
  );
};