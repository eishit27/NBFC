import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import type { Chat } from '@google/genai';
import { Header } from './components/Header';
import { ChatMessageComponent } from './components/ChatMessage';
import { ChatInput } from './components/ChatInput';
import { BotAvatar } from './components/BotAvatar';
import { startChat, continueConversation, MOCK_CUSTOMERS, MockCustomer } from './services/geminiService';
import { ChatMessage, Sender, UnderwritingStatus, ConversationResponse, BotType } from './types';
import { KYCForm } from './KYCForm';

/**
 * HELPER: Splits long text blocks into conversational bubbles
 * to make the chat feel more natural and readable.
 */
const splitMessageIntoBubbles = (text: string): string[] => {
  const blocks = text.split(/\n\n+/);
  const bubbles: string[] = [];

  blocks.forEach(block => {
    if (block.length > 200) {
      const sentences = block.match(/[^.!?]+[.!?]+(\s+|$)/g) || [block];

      let currentBubble = "";
      sentences.forEach(sentence => {
        if ((currentBubble + sentence).length < 200) {
          currentBubble += sentence;
        } else {
          if (currentBubble.trim()) bubbles.push(currentBubble.trim());
          currentBubble = sentence;
        }
      });
      if (currentBubble.trim()) bubbles.push(currentBubble.trim());
    } else {
      if (block.trim()) bubbles.push(block.trim());
    }
  });

  return bubbles.length > 0 ? bubbles : [text];
};

/**
 * UTILITY: Returns the color theme for loading dots 
 * based on which specialist is currently active.
 */
const getLoadingDotsColor = (type: BotType) => {
  switch (type) {
    case 'PERSONAL_LOAN_SPECIALIST': return 'bg-indigo-400';
    case 'GOLD_LOAN_SPECIALIST': return 'bg-amber-400';
    case 'HOME_LOAN_SPECIALIST': return 'bg-emerald-400';
    case 'CAR_LOAN_SPECIALIST': return 'bg-rose-400';
    case 'BUSINESS_LOAN_SPECIALIST': return 'bg-slate-400';
    default: return 'bg-blue-400';
  }
};

/**
 * COMPONENT: AppContent
 * Contains the main Chat Interface logic.
 */
const AppContent: React.FC = () => {
  const [chatSession, setChatSession] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [currentStatus, setCurrentStatus] = useState<UnderwritingStatus | 'CONTINUE'>('CONTINUE');
  const [activeBot, setActiveBot] = useState<BotType>('ASHA_CONCIERGE');
  const [transferTarget, setTransferTarget] = useState<BotType | null>(null);
  const [showDebugPanel, setShowDebugPanel] = useState(false);
  const [userContext, setUserContext] = useState({ 
    name: "Guest", 
    isLoggedIn: false, 
    hasFilledKYC: false 
  });
  const chatEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages, isLoading]);

  const getSender = (): Sender => {
    return activeBot === 'ASHA_CONCIERGE' ? Sender.Asha : Sender.Specialist;
  };

  const onIntermediateMessage = (intermediateMsg: ChatMessage) => {
    setMessages(prev => [...prev, { ...intermediateMsg, sender: Sender.Specialist }]);
  };

  // --- LISTEN FOR USER CONTEXT FROM PARENT WEBSITE ---
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === 'SET_USER_CONTEXT') {
        console.log("Context received from parent:", event.data);
        setUserContext({
          name: event.data.name || "Guest",
          isLoggedIn: !!event.data.isLoggedIn,
          hasFilledKYC: !!event.data.hasFilledKYC
        });
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // --- INITIALIZE CHAT: ASK FOR LOAN TYPE FIRST ---
  useEffect(() => {
    const initializeChat = async () => {
      setIsLoading(true);
      try {
        const session = startChat('ASHA_CONCIERGE');
        setChatSession(session);

        const initialResponse = await continueConversation(
          session,
          "Hello! Ask me which loan I want today.",
          false,
          () => { }
        );

        if (initialResponse.textResponse) {
          const bubbles = splitMessageIntoBubbles(initialResponse.textResponse);
          for (let i = 0; i < bubbles.length; i++) {
            setMessages(prev => [...prev, {
              id: crypto.randomUUID(),
              sender: Sender.Asha,
              text: bubbles[i],
              botType: 'ASHA_CONCIERGE'
            }]);
            if (i < bubbles.length - 1) await new Promise(r => setTimeout(r, 600));
          }
        }
      } catch (error) {
        console.error("Failed to initialize chat:", error);
      } finally {
        setIsLoading(false);
      }
    };
    initializeChat();
  }, []);

  const handleTransfer = async (botType: BotType) => {
    setTransferTarget(botType);
    setIsLoading(true);

    setMessages(prev => [...prev, {
      id: crypto.randomUUID(),
      sender: Sender.System,
      text: `Connecting to ${botType.replace(/_/g, ' ').toLowerCase()}...`
    }]);

    await new Promise(resolve => setTimeout(resolve, 2000));

    const newSession = startChat(botType);
    setChatSession(newSession);
    setActiveBot(botType);
    setCurrentStatus('CONTINUE');

    const specialistGreeting = await continueConversation(newSession, "The user has been transferred to me, please provide your initial greeting.", false, onIntermediateMessage);

    if (specialistGreeting.textResponse) {
      await processAgentResponse(specialistGreeting, botType, Sender.Specialist);
    } else {
      setTransferTarget(null);
      setIsLoading(false);
    }
  };

  const processAgentResponse = async (response: ConversationResponse, currentBotType: BotType, forcedSender?: Sender) => {
    if (response.transferTo) {
      await handleTransfer(response.transferTo);
      return;
    }

    if (response.textResponse) {
      const bubbles = splitMessageIntoBubbles(response.textResponse);

      for (let i = 0; i < bubbles.length; i++) {
        const isLast = i === bubbles.length - 1;
        const sender = forcedSender || (currentBotType === 'ASHA_CONCIERGE' ? Sender.Asha : Sender.Specialist);

        const newMessage: ChatMessage = {
          id: crypto.randomUUID(),
          sender: sender,
          text: bubbles[i],
          botType: currentBotType, 
          sanctionLetterUrl: isLast ? response.sanctionLetterUrl : undefined,
          loanCalculation: isLast ? response.loanCalculation : undefined
        };

        setMessages(prev => [...prev, newMessage]);

        if (!isLast) {
          await new Promise(resolve => setTimeout(resolve, 800));
        }
      }
    }

    if (response.status) {
      setCurrentStatus(response.status);
    }

    setTransferTarget(null);
    setIsLoading(false);
  };

  const handleSendMessage = async (messageText: string) => {
    if (!chatSession || isLoading) return;

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      sender: Sender.User,
      text: messageText,
      botType: activeBot
    };
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    // --- GATE: COMPLIANCE CHECK WORKFLOW ---
    
    // Check 1: Login Status
    if (!userContext.isLoggedIn) {
      setTimeout(() => {
        setMessages(prev => [...prev, {
          id: crypto.randomUUID(),
          sender: Sender.Asha,
          text: "To proceed with your application, please log in to your account using the Login button at the top of our page.",
          botType: activeBot
        }]);
        setIsLoading(false);
      }, 1000);
      return;
    }

    // Check 2: KYC Completion Status
    if (!userContext.hasFilledKYC) {
      setTimeout(() => {
        setMessages(prev => [...prev, {
          id: crypto.randomUUID(),
          sender: Sender.Asha,
          text: "I see your login is successful, but your Digital KYC is still pending. Please complete the form in the 'Digital KYC' section of the website first.",
          botType: activeBot
        }, {
          id: crypto.randomUUID(),
          sender: Sender.System,
          text: "Verification required: [Complete KYC Form Now](http://localhost:3000/kyc-form)",
          botType: activeBot
        }]);
        setIsLoading(false);
      }, 1200);
      return;
    }

    // Check 3: Process through Gemini AI if both conditions are met
    try {
      const response = await continueConversation(chatSession, messageText, false, onIntermediateMessage);
      await processAgentResponse(response, activeBot);
    } catch (error) {
      console.error("Error sending message:", error);
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        sender: getSender(),
        text: "We are currently experiencing high traffic. Please wait a minute and try again.",
        botType: activeBot
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!chatSession || isLoading) return;

    // Check Gating for File Upload as well
    if (!userContext.isLoggedIn || !userContext.hasFilledKYC) {
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        sender: Sender.Asha,
        text: "Please log in and complete your KYC before uploading documents for verification.",
      }]);
      return;
    }

    const systemMessage: ChatMessage = {
      id: crypto.randomUUID(),
      sender: Sender.System,
      text: `Document "${file.name}" uploaded successfully.`,
    };
    setMessages(prev => [...prev, systemMessage]);
    setIsLoading(true);
    setCurrentStatus('CONTINUE');

    try {
      const response = await continueConversation(
        chatSession,
        `The customer has uploaded a document: ${file.name}.`,
        true,
        onIntermediateMessage
      );
      await processAgentResponse(response, activeBot);
    } catch (error) {
      console.error("Upload error:", error);
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        sender: Sender.System,
        text: "Error processing document. Please try again.",
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const loadingDotsColor = getLoadingDotsColor(activeBot);

  return (
    <>
      {transferTarget && (
        <div className="fixed inset-0 z-[100] bg-white/90 backdrop-blur-sm flex flex-col items-center justify-center animate-fade-in">
          <div className="relative mb-8">
            <BotAvatar botType={transferTarget} size="xl" isThinking={true} className="animate-bounce" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 animate-pulse">Connecting you...</h2>
          <p className="text-gray-500 mt-2">Transferring to {transferTarget.replace(/_/g, ' ').replace('SPECIALIST', 'Expert').toLowerCase()}</p>
        </div>
      )}

      {/* Debug Panel Toggle */}
      <div className="fixed top-4 left-4 z-50">
        <button
          onClick={() => setShowDebugPanel(!showDebugPanel)}
          className="bg-gray-800 text-white px-4 py-2 rounded-lg shadow-lg text-sm font-medium hover:bg-gray-700 transition-colors opacity-50 hover:opacity-100"
        >
          {showDebugPanel ? 'Hide Data' : 'Show Data'}
        </button>
      </div>

      {showDebugPanel && (
        <div className="fixed top-16 left-4 z-50 w-80 bg-white rounded-lg shadow-xl border border-gray-200 overflow-hidden max-h-[80vh] flex flex-col">
          <div className="p-3 bg-gray-100 border-b border-gray-200 font-bold text-gray-800">
            Mock Customer Profiles
          </div>
          <div className="overflow-y-auto p-3 space-y-3">
            {Object.values(MOCK_CUSTOMERS).map((customer: MockCustomer) => (
              <div key={customer.id} className="p-3 bg-gray-50 rounded border border-gray-200 text-xs shadow-sm hover:shadow-md transition-shadow cursor-pointer">
                <div className="flex justify-between items-center mb-1">
                  <span className="font-bold text-blue-600">{customer.id}</span>
                  <span className={`px-2 py-0.5 rounded-full ${customer.creditScore >= 750 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    Score: {customer.creditScore}
                  </span>
                </div>
                <div className="mb-2 font-medium text-gray-800">{customer.name}</div>
                <div className="space-y-1 text-gray-600 border-t border-gray-100 pt-2 text-[10px]">
                  Scenario: {customer.scenario}
                </div>
              </div>
            ))}
            <div className="p-2 bg-blue-50 text-[10px] text-blue-700 font-bold">
              Current Session: {userContext.name} | LoggedIn: {String(userContext.isLoggedIn)} | KYC: {String(userContext.hasFilledKYC)}
            </div>
          </div>
        </div>
      )}

      <div className="relative flex flex-col w-full h-screen bg-gray-50 md:max-h-[800px] md:rounded-3xl shadow-2xl overflow-hidden border border-gray-200">
        <Header botType={activeBot} />
        <main className="flex-1 overflow-y-auto p-4 scroll-smooth">
          <div className="max-w-3xl mx-auto">
            {messages.map((msg) => (
              <ChatMessageComponent key={msg.id} message={msg} botType={activeBot} />
            ))}

            {isLoading && !transferTarget && (
              <div className="flex items-end w-full my-3 justify-start animate-slide-up">
                <div className="mr-3 mb-1">
                  <BotAvatar botType={activeBot} size="sm" isThinking={true} />
                </div>
                <div className="bg-white text-gray-800 shadow-sm rounded-2xl rounded-bl-none border border-gray-100 px-5 py-4">
                  <div className="flex items-center space-x-1.5 h-3">
                    <span className={`h-2 w-2 rounded-full animate-bounce [animation-delay:-0.3s] ${loadingDotsColor}`}></span>
                    <span className={`h-2 w-2 rounded-full animate-bounce [animation-delay:-0.15s] ${loadingDotsColor}`}></span>
                    <span className={`h-2 w-2 rounded-full animate-bounce ${loadingDotsColor}`}></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={chatEndRef} className="h-2" />
          </div>
        </main>
        <ChatInput
          onSendMessage={handleSendMessage}
          onFileUpload={handleFileUpload}
          isLoading={isLoading || !!transferTarget}
          currentStatus={currentStatus}
          botType={activeBot}
        />
      </div>
    </>
  );
};

/**
 * MAIN ROUTER: 
 * Handles path distribution between the Chatbot UI 
 * and the full-page Digital KYC Form.
 */
const App: React.FC = () => (
  <Router>
    <Routes>
      <Route path="/" element={<AppContent />} />
      <Route path="/kyc-form" element={<KYCForm />} />
    </Routes>
  </Router>
);

export default App;