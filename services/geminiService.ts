import { GoogleGenAI, type Chat } from '@google/genai';
import {
  BotType,
  ChatMessage,
  ConversationResponse,
  LoanCalculationResult,
  Sender,
  UnderwritingStatus,
} from '../types';

export interface MockCustomer {
  id: string;
  name: string;
  creditScore: number;
  monthlyIncome: number;
  scenario: string;
}

export const MOCK_CUSTOMERS: Record<string, MockCustomer> = {
  CUST_001: {
    id: 'CUST_001',
    name: 'Aarav Sharma',
    creditScore: 792,
    monthlyIncome: 145000,
    scenario: 'Prime salaried borrower seeking ₹12L Home or Personal Loan.',
  },
  CUST_002: {
    id: 'CUST_002',
    name: 'Priya Nair',
    creditScore: 765,
    monthlyIncome: 210000,
    scenario: 'SME founder looking for ₹25L Business expansion loan (GST verified).',
  },
  CUST_003: {
    id: 'CUST_003',
    name: 'Rohan Verma',
    creditScore: 685,
    monthlyIncome: 62000,
    scenario: 'Borderline credit score; eligible for secured Gold or Car Loan.',
  },
};

export interface DemoChatSession {
  mode: 'demo';
  botType: BotType;
  step: number;
  lastLoanAmount: number;
  lastTenureMonths: number;
}

export type ActiveChatSession = Chat | DemoChatSession;

const RATE_BY_BOT: Record<BotType, number> = {
  ASHA_CONCIERGE: 11.2,
  PERSONAL_LOAN_SPECIALIST: 10.99,
  GOLD_LOAN_SPECIALIST: 8.85,
  HOME_LOAN_SPECIALIST: 8.45,
  CAR_LOAN_SPECIALIST: 9.25,
  BUSINESS_LOAN_SPECIALIST: 12.5,
};

const DOC_REQUIREMENT_BY_BOT: Record<BotType, UnderwritingStatus> = {
  ASHA_CONCIERGE: UnderwritingStatus.NEEDS_SALARY_SLIP,
  PERSONAL_LOAN_SPECIALIST: UnderwritingStatus.NEEDS_SALARY_SLIP,
  GOLD_LOAN_SPECIALIST: UnderwritingStatus.NEEDS_SALARY_SLIP,
  HOME_LOAN_SPECIALIST: UnderwritingStatus.NEEDS_PROPERTY_PAPERS,
  CAR_LOAN_SPECIALIST: UnderwritingStatus.NEEDS_VEHICLE_INVOICE,
  BUSINESS_LOAN_SPECIALIST: UnderwritingStatus.NEEDS_GST_RETURNS,
};

function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function calculateLoanEMI(
  loanAmount: number,
  annualRate: number,
  tenureMonths: number
): LoanCalculationResult {
  const monthlyRate = annualRate / 12 / 100;
  const factor = Math.pow(1 + monthlyRate, tenureMonths);
  const emi = (loanAmount * monthlyRate * factor) / (factor - 1);
  const totalAmount = emi * tenureMonths;
  const totalInterest = totalAmount - loanAmount;

  return {
    loanAmount,
    interestRate: annualRate,
    tenureMonths,
    monthlyEMI: formatINR(emi),
    totalInterestPayable: formatINR(totalInterest),
    totalAmountPayable: formatINR(totalAmount),
  };
}

function createSanctionLetterUrl(botType: BotType, calc: LoanCalculationResult): string {
  const content = [
    'AURELIA CAPITAL — PROVISIONAL SANCTION LETTER',
    '================================================',
    `Date: ${new Date().toLocaleDateString('en-IN')}`,
    `Issuing Desk: ${botType.replace(/_/g, ' ')}`,
    `Sanctioned Principal: ${formatINR(calc.loanAmount)}`,
    `Interest Rate (p.a.): ${calc.interestRate}%`,
    `Tenure: ${calc.tenureMonths} months`,
    `Monthly EMI: ${calc.monthlyEMI}`,
    `Total Payable: ${calc.totalAmountPayable}`,
    '',
    'Status: CONDITIONALLY APPROVED (Digital Demo Sanction)',
  ].join('\n');

  return `data:text/plain;charset=utf-8,${encodeURIComponent(content)}`;
}

function parseAmount(text: string, fallback: number): number {
  const lakhMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:l|lac|lakh|lakhs)\b/i);
  if (lakhMatch) {
    return Math.round( parseFloat(lakhMatch[1]) * 100000 );
  }
  const croreMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:cr|crore|crores)\b/i);
  if (croreMatch) {
    return Math.round( parseFloat(croreMatch[1]) * 10000000 );
  }
  const numMatch = text.replace(/,/g, '').match(/\b(\d{4,9})\b/);
  if (numMatch) {
    return parseInt(numMatch[1], 10);
  }
  return fallback;
}

function parseTenureMonths(text: string, fallback: number): number {
  const yearMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:y|yr|yrs|year|years)\b/i);
  if (yearMatch) {
    return Math.max(6, Math.round(parseFloat(yearMatch[1]) * 12));
  }
  const monthMatch = text.match(/(\d+)\s*(?:m|mo|mos|month|months)\b/i);
  if (monthMatch) {
    return Math.max(6, parseInt(monthMatch[1], 10));
  }
  return fallback;
}

function detectTransferTarget(text: string): BotType | undefined {
  const lower = text.toLowerCase();
  if (/\b(home|house|property|mortgage|flat)\b/.test(lower)) return 'HOME_LOAN_SPECIALIST';
  if (/\b(gold|jewel|ornament)\b/.test(lower)) return 'GOLD_LOAN_SPECIALIST';
  if (/\b(car|auto|vehicle|bike|ev)\b/.test(lower)) return 'CAR_LOAN_SPECIALIST';
  if (/\b(business|sme|working capital|gst|startup|company)\b/.test(lower)) return 'BUSINESS_LOAN_SPECIALIST';
  if (/\b(personal|wedding|travel|medical|instant)\b/.test(lower)) return 'PERSONAL_LOAN_SPECIALIST';
  return undefined;
}

function isDemoSession(session: ActiveChatSession): session is DemoChatSession {
  return 'mode' in session && session.mode === 'demo';
}

function getSystemInstruction(botType: BotType): string {
  return `You are ${botType.replace(/_/g, ' ')} at Aurelia Capital. Be concise, helpful, and guide the borrower through loan selection, EMI estimation, and document underwriting.`;
}

export function startChat(botType: BotType): ActiveChatSession {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
  if (apiKey && apiKey !== 'your_gemini_api_key_here') {
    try {
      const ai = new GoogleGenAI({ apiKey });
      return ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
          systemInstruction: getSystemInstruction(botType),
        },
      });
    } catch {
      // Fall back to deterministic demo session if client init fails
    }
  }

  return {
    mode: 'demo',
    botType,
    step: 0,
    lastLoanAmount: botType === 'HOME_LOAN_SPECIALIST' ? 2500000 : 500000,
    lastTenureMonths: botType === 'HOME_LOAN_SPECIALIST' ? 120 : 36,
  };
}

function runDemoTurn(
  session: DemoChatSession,
  userMessage: string,
  isFileUpload: boolean,
  onIntermediateMessage: (msg: ChatMessage) => void
): ConversationResponse {
  const { botType } = session;

  if (botType === 'ASHA_CONCIERGE') {
    if (session.step === 0) {
      session.step += 1;
      return {
        textResponse:
          "Namaste! I'm **Asha**, your Aurelia Capital AI Loan Concierge.\n\nWhich loan are you exploring today — **Personal**, **Home**, **Car**, **Gold**, or **Business**?",
        status: 'CONTINUE',
      };
    }

    const target = detectTransferTarget(userMessage);
    if (target) {
      return {
        textResponse: '',
        status: 'CONTINUE',
        transferTo: target,
      };
    }

    return {
      textResponse:
        'I can connect you right away with a dedicated specialist. Just tell me if you need a **Personal**, **Home**, **Car**, **Gold**, or **Business** loan!',
      status: 'CONTINUE',
    };
  }

  // Specialist flow
  if (isFileUpload) {
    const calc = calculateLoanEMI(
      session.lastLoanAmount,
      RATE_BY_BOT[botType],
      session.lastTenureMonths
    );
    const sanctionUrl = createSanctionLetterUrl(botType, calc);
    return {
      textResponse: `Document verified! Your application for **${formatINR(calc.loanAmount)}** is **approved** at **${calc.interestRate}% p.a.**\n\nYou can download your provisional sanction letter below.`,
      status: UnderwritingStatus.APPROVED,
      loanCalculation: calc,
      sanctionLetterUrl: sanctionUrl,
    };
  }

  if (session.step === 0) {
    session.step += 1;
    const label = botType.replace(/_SPECIALIST/, '').replace(/_/g, ' ').toLowerCase();
    return {
      textResponse: `Welcome to the **${label} desk**! How much funding do you need and for what tenure? (For example: *"₹5 lakhs for 3 years"*)`,
      status: 'CONTINUE',
    };
  }

  const amount = parseAmount(userMessage, session.lastLoanAmount);
  const tenure = parseTenureMonths(userMessage, session.lastTenureMonths);
  session.lastLoanAmount = amount;
  session.lastTenureMonths = tenure;

  const calc = calculateLoanEMI(amount, RATE_BY_BOT[botType], tenure);
  const docGate = DOC_REQUIREMENT_BY_BOT[botType];

  onIntermediateMessage({
    id: crypto.randomUUID(),
    sender: Sender.Specialist,
    text: `Here is your personalized **${RATE_BY_BOT[botType]}% p.a.** estimate for **${formatINR(amount)}** over **${tenure} months**.`,
    loanCalculation: calc,
    botType,
  });

  const docNameMap: Record<UnderwritingStatus, string> = {
    [UnderwritingStatus.APPROVED]: 'verification document',
    [UnderwritingStatus.REJECTED]: 'supporting document',
    [UnderwritingStatus.NEEDS_SALARY_SLIP]: 'latest Salary Slip',
    [UnderwritingStatus.NEEDS_PROPERTY_PAPERS]: 'Property Papers',
    [UnderwritingStatus.NEEDS_VEHICLE_INVOICE]: 'Vehicle Proforma Invoice',
    [UnderwritingStatus.NEEDS_GST_RETURNS]: 'GST Returns',
  };

  return {
    textResponse: `To complete underwriting and generate your sanction letter, please upload your **${docNameMap[docGate]}** using the upload button below.`,
    status: docGate,
  };
}

export async function continueConversation(
  session: ActiveChatSession,
  userMessage: string,
  isFileUpload: boolean,
  onIntermediateMessage: (msg: ChatMessage) => void
): Promise<ConversationResponse> {
  if (isDemoSession(session)) {
    return runDemoTurn(session, userMessage, isFileUpload, onIntermediateMessage);
  }

  try {
    const transferCandidate = detectTransferTarget(userMessage);
    if (transferCandidate && /ask me which loan/i.test(userMessage) === false) {
      // Allow live Gemini response while honoring specialist routing
      const result = await session.sendMessage({ message: userMessage });
      return {
        textResponse: result.text || 'Connecting you to our specialist...',
        status: 'CONTINUE',
      };
    }
    const result = await session.sendMessage({ message: userMessage });
    return {
      textResponse: result.text || 'How else can I assist you with your loan application?',
      status: 'CONTINUE',
    };
  } catch {
    // Graceful fallback if API quota or network fails
    const fallbackSession: DemoChatSession = {
      mode: 'demo',
      botType: 'ASHA_CONCIERGE',
      step: 1,
      lastLoanAmount: 500000,
      lastTenureMonths: 36,
    };
    return runDemoTurn(fallbackSession, userMessage, isFileUpload, onIntermediateMessage);
  }
}
