import React from 'react';
import { ChatMessage, Sender, BotType } from '../types';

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
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return <strong key={partIdx} className="font-bold text-white">{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2 && !part.startsWith('**')) {
        return <em key={partIdx} className="italic text-slate-200">{part.slice(1, -1)}</em>;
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
              <span className="px-3 py-1 bg-slate-800 border border-slate-700 rounded-full text-xs font-medium text-slate-300">
                {message.text}
              </span>
          </div>
      )
  }

  const avatarType: BotType = message.botType || (botType as BotType);
  const displayBotType = message.sender === Sender.Asha ? 'ASHA_CONCIERGE' : avatarType;

  const bubbleClasses = isUser
    ? `bg-gradient-to-br ${getUserBubbleGradient(displayBotType)} text-white rounded-br-none shadow-md`
    : 'bg-[#06090F] text-slate-200 rounded-bl-none border border-slate-800';
    
  const wrapperClasses = isUser ? 'justify-end' : 'justify-start';

  return (
    <div className={`flex flex-col w-full my-3 ${isUser ? 'items-end' : 'items-start'} animate-slide-up`}>
      {isBot && (
        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 mb-1 px-1">
          {displayBotType === 'ASHA_CONCIERGE' ? 'Asha' : 'Specialist'}
        </span>
      )}
      <div className={`flex w-full ${wrapperClasses}`}>
      <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${bubbleClasses}`}>
        <div className="text-sm md:text-[15px]">
            {formatText(message.text)}
        </div>
        
        {message.loanCalculation && (
          <div className="mt-3 p-4 border rounded-xl bg-[#0D131F] text-slate-200 border-slate-700">
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-700">
                  <h4 className="font-bold text-white text-xs uppercase tracking-wide">Loan Estimate</h4>
                  <div className="text-[10px] font-mono bg-emerald-500/15 text-emerald-300 px-2 py-0.5 rounded">EMI CALC</div>
              </div>
              
              <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-xs">
                  <div>
                      <p className="text-[10px] text-slate-400 uppercase font-semibold">Principal</p>
                      <p className="font-bold text-white text-sm">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(message.loanCalculation.loanAmount)}</p>
                  </div>
                  <div>
                      <p className="text-[10px] text-slate-400 uppercase font-semibold">Interest</p>
                      <p className="font-bold text-white text-sm">{message.loanCalculation.interestRate}%</p>
                  </div>
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase font-semibold">Tenure</p>
                      <p className="font-bold text-white text-sm">{message.loanCalculation.tenureMonths} Mo</p>
                  </div>
                   <div>
                      <p className="text-[10px] text-slate-400 uppercase font-semibold">Total Pay</p>
                      <p className="font-bold text-white text-sm">{message.loanCalculation.totalAmountPayable}</p>
                  </div>
              </div>
              <div className="mt-3 pt-3 border-t border-slate-700 flex justify-between items-center">
                  <p className="text-xs font-semibold text-slate-400">Monthly EMI</p>
                  <p className="text-lg font-bold text-emerald-400">{message.loanCalculation.monthlyEMI}</p>
              </div>
          </div>
        )}
        
        {message.sanctionLetterUrl && (
            <a 
                href={message.sanctionLetterUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 flex items-center justify-center w-full bg-emerald-600 text-white font-bold py-2.5 px-4 rounded-xl hover:bg-emerald-500 transition-all text-xs"
            >
                Download Sanction Letter
            </a>
        )}
      </div>
      </div>
    </div>
  );
};