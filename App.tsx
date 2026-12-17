import React, { useState, useEffect, useRef } from 'react';
import { HashRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import { Header } from './components/Header';
import { ChatMessageComponent } from './components/ChatMessage';
import { ChatInput } from './components/ChatInput';
import { SiteLayout, UserSessionContext } from './components/SiteLayout';
import { HomePage } from './pages/HomePage';
import { EligibilityPage, BackendProduct } from './pages/EligibilityPage';
import { ProductsPage } from './pages/ProductsPage';
import { CalculatorPage } from './pages/CalculatorPage';
import { TrackerPage, LoanApplication } from './pages/TrackerPage';
import { GrievancePage, GrievanceTicket, PartnerItem } from './pages/GrievancePage';
import { IntelligenceLabPage } from './pages/IntelligenceLabPage';
import {
  startChat,
  continueConversation,
  ActiveChatSession,
} from './services/geminiService';
import { ChatMessage, Sender, UnderwritingStatus, ConversationResponse, BotType } from './types';
import {
  STATIC_PRODUCTS,
  STATIC_PARTNERS,
  STATIC_NODAL,
} from './services/localEngine';
import { KYCForm } from './KYCForm';

const splitMessageIntoBubbles = (text: string): string[] => {
  const blocks = text.split(/\n\n+/);
  const bubbles: string[] = [];

  blocks.forEach((block) => {
    if (block.length > 200) {
      const sentences = block.match(/[^.!?]+[.!?]+(\s+|$)/g) || [block];
      let currentBubble = '';
      sentences.forEach((sentence) => {
        if ((currentBubble + sentence).length < 200) {
          currentBubble += sentence;
        } else {
          if (currentBubble.trim()) bubbles.push(currentBubble.trim());
          currentBubble = sentence;
        }
      });
      if (currentBubble.trim()) bubbles.push(currentBubble.trim());
    } else if (block.trim()) {
      bubbles.push(block.trim());
    }
  });

  return bubbles.length > 0 ? bubbles : [text];
};

const getLoadingDotsColor = (type: BotType) => {
  switch (type) {
    case 'PERSONAL_LOAN_SPECIALIST':
      return 'bg-indigo-400';
    case 'GOLD_LOAN_SPECIALIST':
      return 'bg-amber-400';
    case 'HOME_LOAN_SPECIALIST':
      return 'bg-emerald-400';
    case 'CAR_LOAN_SPECIALIST':
      return 'bg-rose-400';
    case 'BUSINESS_LOAN_SPECIALIST':
      return 'bg-slate-400';
    default:
      return 'bg-blue-400';
  }
};

const PortalShell: React.FC = () => {
  const navigate = useNavigate();
  const [chatOpen, setChatOpen] = useState(false);
  const [chatSession, setChatSession] = useState<ActiveChatSession | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [currentStatus, setCurrentStatus] = useState<UnderwritingStatus | 'CONTINUE'>('CONTINUE');
  const [activeBot, setActiveBot] = useState<BotType>('ASHA_CONCIERGE');
  const [transferTarget, setTransferTarget] = useState<BotType | null>(null);
  const [userContext, setUserContext] = useState<UserSessionContext>(() => ({
    name: 'Demo Guest',
    isLoggedIn: true,
    hasFilledKYC:
      typeof window !== 'undefined' && localStorage.getItem('kycStatus') === 'COMPLETED',
  }));

  // Shared backend state
  const [apiOnline, setApiOnline] = useState(false);
  const [products, setProducts] = useState<BackendProduct[]>([]);
  const [applications, setApplications] = useState<LoanApplication[]>([]);
  const [grievances, setGrievances] = useState<GrievanceTicket[]>([]);
  const [partners, setPartners] = useState<PartnerItem[]>([]);
  const [nodalInfo, setNodalInfo] = useState<{
    name: string;
    email: string;
    phone: string;
    rbiCmsUrl: string;
  } | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);

  const refreshBackendData = async () => {
    try {
      const [healthRes, prodRes, appRes, grievRes, partRes] = await Promise.all([
        fetch('/api/health'),
        fetch('/api/products'),
        fetch('/api/applications'),
        fetch('/api/grievances'),
        fetch('/api/partners'),
      ]);
      if (healthRes.ok) setApiOnline(true);
      if (prodRes.ok) {
        const d = await prodRes.json();
        setProducts(d.products ?? []);
      }
      if (appRes.ok) {
        const d = await appRes.json();
        setApplications(d.applications ?? []);
      }
      if (grievRes.ok) {
        const d = await grievRes.json();
        setGrievances(d.grievances ?? []);
      }
      if (partRes.ok) {
        const d = await partRes.json();
        setPartners(d.partners ?? []);
        setNodalInfo(d.nodalOfficer ?? null);
      }
    } catch {
      setApiOnline(false);
      setProducts((prev) => (prev.length ? prev : STATIC_PRODUCTS));
      setPartners((prev) => (prev.length ? prev : STATIC_PARTNERS));
      setNodalInfo((prev) => prev ?? STATIC_NODAL);
    }
  };

  useEffect(() => {
    void refreshBackendData();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, chatOpen]);

  const getSender = (): Sender =>
    activeBot === 'ASHA_CONCIERGE' ? Sender.Asha : Sender.Specialist;

  const onIntermediateMessage = (intermediateMsg: ChatMessage) => {
    setMessages((prev) => [...prev, { ...intermediateMsg, sender: Sender.Specialist }]);
  };

  useEffect(() => {
    let cancelled = false;
    const initializeChat = async () => {
      setIsLoading(true);
      try {
        const session = startChat('ASHA_CONCIERGE');
        if (cancelled) return;
        setChatSession(session);

        const initialResponse = await continueConversation(
          session,
          'Hello! Ask me which loan I want today.',
          false,
          () => {}
        );
        if (cancelled) return;

        if (initialResponse.textResponse) {
          const bubbles = splitMessageIntoBubbles(initialResponse.textResponse);
          setMessages(
            bubbles.map((text) => ({
              id: crypto.randomUUID(),
              sender: Sender.Asha,
              text,
              botType: 'ASHA_CONCIERGE',
            }))
          );
        }
      } catch (error) {
        console.error('Failed to initialize chat:', error);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    void initializeChat();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleTransfer = async (botType: BotType) => {
    setTransferTarget(botType);
    setIsLoading(true);

    setMessages((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        sender: Sender.System,
        text: `Connecting to ${botType.replace(/_/g, ' ').toLowerCase()}...`,
      },
    ]);

    await new Promise((resolve) => setTimeout(resolve, 1400));

    const newSession = startChat(botType);
    setChatSession(newSession);
    setActiveBot(botType);
    setCurrentStatus('CONTINUE');

    const specialistGreeting = await continueConversation(
      newSession,
      'The user has been transferred to me, please provide your initial greeting.',
      false,
      onIntermediateMessage
    );

    if (specialistGreeting.textResponse) {
      await processAgentResponse(specialistGreeting, botType, Sender.Specialist);
    } else {
      setTransferTarget(null);
      setIsLoading(false);
    }
  };

  const processAgentResponse = async (
    response: ConversationResponse,
    currentBotType: BotType,
    forcedSender?: Sender
  ) => {
    if (response.transferTo) {
      await handleTransfer(response.transferTo);
      return;
    }

    if (response.textResponse) {
      const bubbles = splitMessageIntoBubbles(response.textResponse);

      for (let i = 0; i < bubbles.length; i++) {
        const isLast = i === bubbles.length - 1;
        const sender =
          forcedSender || (currentBotType === 'ASHA_CONCIERGE' ? Sender.Asha : Sender.Specialist);

        const newMessage: ChatMessage = {
          id: crypto.randomUUID(),
          sender,
          text: bubbles[i],
          botType: currentBotType,
          sanctionLetterUrl: isLast ? response.sanctionLetterUrl : undefined,
          loanCalculation: isLast ? response.loanCalculation : undefined,
        };

        setMessages((prev) => [...prev, newMessage]);

        if (!isLast) {
          await new Promise((resolve) => setTimeout(resolve, 500));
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
      botType: activeBot,
    };
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    if (!userContext.isLoggedIn) {
      setTimeout(() => {
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            sender: Sender.Asha,
            text: 'Please sign in using the Sign In button in the top navigation bar to continue.',
            botType: activeBot,
          },
        ]);
        setIsLoading(false);
      }, 500);
      return;
    }

    if (!userContext.hasFilledKYC) {
      setTimeout(() => {
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            sender: Sender.Asha,
            text: 'Your Digital KYC is still pending. Please complete Digital KYC first to unlock underwriting.',
            botType: activeBot,
          },
        ]);
        setIsLoading(false);
      }, 500);
      return;
    }

    try {
      const response = await continueConversation(
        chatSession,
        messageText,
        false,
        onIntermediateMessage
      );
      await processAgentResponse(response, activeBot);
    } catch (error) {
      console.error('Error sending message:', error);
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          sender: getSender(),
          text: 'We are currently experiencing high traffic. Please wait a minute and try again.',
          botType: activeBot,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!chatSession || isLoading) return;

    if (!userContext.isLoggedIn || !userContext.hasFilledKYC) {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          sender: Sender.Asha,
          text: 'Please sign in and complete your Digital KYC before uploading documents.',
        },
      ]);
      return;
    }

    setMessages((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        sender: Sender.System,
        text: `Document "${file.name}" uploaded successfully.`,
      },
    ]);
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
      console.error('Upload error:', error);
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          sender: Sender.System,
          text: 'Error processing document. Please try again.',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenChat = (initialPrompt?: string) => {
    setChatOpen(true);
    if (initialPrompt) {
      if (!userContext.hasFilledKYC) {
        localStorage.setItem('kycStatus', 'COMPLETED');
        setUserContext((prev) => ({ ...prev, isLoggedIn: true, hasFilledKYC: true }));
      }
      setTimeout(() => {
        void handleSendMessage(initialPrompt);
      }, 250);
    }
  };

  const handleAdvanceStage = async (id: string) => {
    const res = await fetch(`/api/applications/${id}/advance`, { method: 'PATCH' });
    if (res.ok) {
      const data = await res.json();
      setApplications((prev) => prev.map((a) => (a.id === id ? data.application : a)));
    }
  };

  const loadingDotsColor = getLoadingDotsColor(activeBot);

  return (
    <>
      <SiteLayout
        userContext={userContext}
        onUpdateUser={setUserContext}
        apiOnline={apiOnline}
      >
        <Routes>
          <Route path="/" element={<HomePage onOpenChat={handleOpenChat} />} />
          <Route
            path="/products"
            element={<ProductsPage products={products} onOpenChat={handleOpenChat} />}
          />
          <Route
            path="/eligibility"
            element={
              <EligibilityPage
                userContext={userContext}
                products={products}
                onApplicationCreated={() => {
                  void refreshBackendData();
                }}
              />
            }
          />
          <Route
            path="/calculator"
            element={<CalculatorPage onOpenChat={handleOpenChat} />}
          />
          <Route
            path="/tracker"
            element={
              <TrackerPage
                applications={applications}
                onAdvanceStage={handleAdvanceStage}
              />
            }
          />
          <Route
            path="/grievance"
            element={
              <GrievancePage
                userContext={userContext}
                grievances={grievances}
                partners={partners}
                nodalInfo={nodalInfo}
                onGrievanceCreated={(ticket) => setGrievances((prev) => [ticket, ...prev])}
              />
            }
          />
          <Route
            path="/intelligence"
            element={
              <IntelligenceLabPage
                userContext={userContext}
                onOpenChat={handleOpenChat}
                onApplicationCreated={() => {
                  void refreshBackendData();
                }}
              />
            }
          />
        </Routes>
      </SiteLayout>

      {/* FLOATING ASHA CHATBOT DRAWER */}
      {chatOpen && (
        <div className="fixed bottom-20 right-4 sm:right-6 z-40 w-[calc(100vw-2rem)] sm:w-[420px] h-[600px] max-h-[80vh] flex flex-col bg-[#0D131F] rounded-3xl shadow-2xl border border-slate-800 overflow-hidden">
          {transferTarget && (
            <div className="absolute inset-0 z-50 bg-[#06090F]/95 backdrop-blur-sm flex flex-col items-center justify-center">
              <div className="w-3 h-3 rounded-full bg-emerald-400 animate-ping mb-5" />
              <h2 className="text-xl font-bold text-white animate-pulse">Connecting you...</h2>
              <p className="text-sm text-slate-400 mt-1">
                Transferring to{' '}
                {transferTarget.replace(/_/g, ' ').replace('SPECIALIST', 'Expert').toLowerCase()}
              </p>
            </div>
          )}

          <Header botType={activeBot} onClose={() => setChatOpen(false)} />

          {!userContext.hasFilledKYC && (
            <div className="bg-amber-950/60 border-b border-amber-700/40 px-4 py-2 flex items-center justify-between text-xs text-amber-200">
              <span>KYC required to apply</span>
              <button
                type="button"
                onClick={() => navigate('/kyc-form')}
                className="font-bold underline hover:text-white"
              >
                Complete KYC &rarr;
              </button>
            </div>
          )}

          <main className="flex-1 overflow-y-auto p-4 scroll-smooth">
            {messages.map((msg) => (
              <ChatMessageComponent key={msg.id} message={msg} botType={activeBot} />
            ))}

            {isLoading && !transferTarget && (
              <div className="flex items-end w-full my-3 justify-start animate-slide-up">
                <div className="bg-[#06090F] text-slate-200 rounded-2xl rounded-bl-none border border-slate-800 px-5 py-4">
                  <div className="flex items-center space-x-1.5 h-3">
                    <span
                      className={`h-2 w-2 rounded-full animate-bounce [animation-delay:-0.3s] ${loadingDotsColor}`}
                    />
                    <span
                      className={`h-2 w-2 rounded-full animate-bounce [animation-delay:-0.15s] ${loadingDotsColor}`}
                    />
                    <span className={`h-2 w-2 rounded-full animate-bounce ${loadingDotsColor}`} />
                  </div>
                </div>
              </div>
            )}
            <div ref={chatEndRef} className="h-2" />
          </main>

          <ChatInput
            onSendMessage={handleSendMessage}
            onFileUpload={handleFileUpload}
            isLoading={isLoading || !!transferTarget}
            currentStatus={currentStatus}
            botType={activeBot}
          />
        </div>
      )}

      {/* FLOATING CHATBOT LAUNCHER */}
      <button
        type="button"
        onClick={() => setChatOpen((prev) => !prev)}
        className="fixed bottom-4 right-4 sm:right-6 z-40 flex items-center gap-2.5 px-5 py-3 rounded-full bg-[#0D131F] hover:bg-emerald-600 text-white shadow-2xl border border-slate-700 transition-all"
      >
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        <span className="text-xs font-bold uppercase tracking-wider">
          {chatOpen ? 'Hide Asha' : 'Ask Asha AI'}
        </span>
      </button>
    </>
  );
};

const App: React.FC = () => (
  <Router>
    <Routes>
      <Route path="/kyc-form" element={<KYCForm />} />
      <Route path="/*" element={<PortalShell />} />
    </Routes>
  </Router>
);

export default App;
