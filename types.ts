export enum Sender {
  User = 'user',
  Asha = 'asha', // The concierge AI agent
  Specialist = 'specialist', // The specialist AI agent
  System = 'system',
}

export type BotType = 
  | 'ASHA_CONCIERGE' 
  | 'PERSONAL_LOAN_SPECIALIST'
  | 'GOLD_LOAN_SPECIALIST'
  | 'HOME_LOAN_SPECIALIST'
  | 'CAR_LOAN_SPECIALIST'
  | 'BUSINESS_LOAN_SPECIALIST';

export interface LoanCalculationResult {
  loanAmount: number;
  interestRate: number;
  tenureMonths: number;
  monthlyEMI: string;
  totalInterestPayable: string;
  totalAmountPayable: string;
}

export interface ChatMessage {
  id: string;
  sender: Sender;
  text: string;
  sanctionLetterUrl?: string;
  loanCalculation?: LoanCalculationResult;
  botType?: BotType; // Added to persist the bot identity
}

export enum UnderwritingStatus {
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  NEEDS_SALARY_SLIP = 'NEEDS_SALARY_SLIP',
  NEEDS_PROPERTY_PAPERS = 'NEEDS_PROPERTY_PAPERS',
  NEEDS_VEHICLE_INVOICE = 'NEEDS_VEHICLE_INVOICE',
  NEEDS_GST_RETURNS = 'NEEDS_GST_RETURNS',
}

export interface ConversationResponse {
  textResponse: string;
  status: 'CONTINUE' | UnderwritingStatus;
  sanctionLetterUrl?: string;
  loanCalculation?: LoanCalculationResult;
  transferTo?: BotType; // New field to signal a transfer
  error?: string;
}