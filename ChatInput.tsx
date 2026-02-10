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
    <div className="bg-white border-t border-gray-200 p-4">
      <div className="relative">
        {needsUpload && (
            <div className="absolute bottom-full left-0 w-full p-2 bg-yellow-100 border border-yellow-300 rounded-t-lg">
                <p className="text-sm text-yellow-800 text-center">The specialist needs documents to proceed.</p>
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
                        className="flex items-center justify-center bg-blue-100 text-blue-700 font-semibold px-4 py-2 rounded-lg hover:bg-blue-200 transition-colors whitespace-nowrap"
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
              className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              rows={1}
              disabled={isLoading || needsUpload}
              style={{maxHeight: '100px'}}
            />
            <button
              onClick={handleSend}
              disabled={isLoading || !input.trim() || needsUpload}
              className="bg-blue-600 text-white p-3 rounded-full hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
            >
              <SendIcon />
            </button>
        </div>
      </div>
    </div>
  );
};