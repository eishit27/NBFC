import React, { useState, useRef } from 'react';
import { SendIcon, UploadIcon } from './IconComponents';
import { UnderwritingStatus, BotType } from '../types';

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  onFileUpload: (file: File) => void;
  isLoading: boolean;
  currentStatus: UnderwritingStatus | 'CONTINUE';
  botType: BotType;
}

export const ChatInput: React.FC<ChatInputProps> = ({ onSendMessage, onFileUpload, isLoading, currentStatus, botType }) => {
  const [input, setInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSend = () => {
    if (input.trim() && !isLoading) {
      onSendMessage(input.trim());
      setInput('');
    }
  };
  
  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onFileUpload(e.target.files[0]);
    }
  };

  const triggerFileUpload = () => {
      fileInputRef.current?.click();
  }
  
  const isSpecialist = botType !== 'ASHA_CONCIERGE';
  
  let uploadLabel = '';
  let needsUpload = false;

  switch (currentStatus) {
      case UnderwritingStatus.NEEDS_SALARY_SLIP:
          needsUpload = true;
          uploadLabel = 'Upload Salary Slip';
          break;
      case UnderwritingStatus.NEEDS_PROPERTY_PAPERS:
          needsUpload = true;
          uploadLabel = 'Upload Property Papers';
          break;
      case UnderwritingStatus.NEEDS_VEHICLE_INVOICE:
          needsUpload = true;
          uploadLabel = 'Upload Vehicle Invoice';
          break;
      case UnderwritingStatus.NEEDS_GST_RETURNS:
          needsUpload = true;
          uploadLabel = 'Upload GST Returns';
          break;
      default:
          needsUpload = false;
  }
  
  const getPlaceholderText = () => {
      if (isLoading) return "Thinking...";
      if (needsUpload) return `Please ${uploadLabel.toLowerCase()} to continue.`;
      if (isSpecialist) return "Type your message...";
      return "How can I help you today?";
  }

  return (
    <div className="bg-[#06090F] border-t border-slate-800 p-4">
      <div className="relative">
        {needsUpload && (
            <div className="absolute bottom-full left-0 w-full p-2 bg-amber-950/90 border border-amber-700/50 rounded-t-lg">
                <p className="text-xs text-amber-200 text-center">The specialist needs documents to proceed.</p>
            </div>
        )}
        <div className="flex items-center space-x-3">
            {isSpecialist && needsUpload && (
                 <>
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleFileChange}
                        className="hidden"
                        accept=".pdf,.jpg,.jpeg,.png"
                    />
                    <button
                        onClick={triggerFileUpload}
                        className="flex items-center justify-center bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold px-3.5 py-2 rounded-lg hover:bg-emerald-500/25 transition-colors whitespace-nowrap text-xs"
                    >
                       <UploadIcon /> {uploadLabel}
                    </button>
                 </>
            )}
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={getPlaceholderText()}
              className="flex-1 p-3 border border-slate-700 bg-[#0D131F] text-white placeholder:text-slate-500 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none text-sm outline-none"
              rows={1}
              disabled={isLoading || needsUpload}
              style={{maxHeight: '100px'}}
            />
            <button
              onClick={handleSend}
              disabled={isLoading || !input.trim() || needsUpload}
              className="bg-emerald-600 text-white p-3 rounded-full hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-600 disabled:cursor-not-allowed transition-colors"
            >
              <SendIcon />
            </button>
        </div>
      </div>
    </div>
  );
};