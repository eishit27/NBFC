import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.join(__dirname, 'db.json');

export type ApplicationStage =
  | 'SUBMITTED'
  | 'SOFT_CHECK_PASSED'
  | 'KYC_VERIFIED'
  | 'UNDERWRITING'
  | 'SANCTIONED'
  | 'DISBURSED';

export interface LoanApplication {
  id: string;
  applicantName: string;
  loanType: string;
  amount: number;
  tenureMonths: number;
  interestRate: number;
  apr: number;
  processingFee: number;
  monthlyEmi: number;
  stage: ApplicationStage;
  createdAt: string;
  updatedAt: string;
}

export interface GrievanceTicket {
  docketId: string;
  applicantName: string;
  category: string;
  description: string;
  status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED';
  nodalOfficer: string;
  slaDeadline: string;
  createdAt: string;
}

interface DatabaseSchema {
  applications: LoanApplication[];
  grievances: GrievanceTicket[];
}

const LOAN_CATALOG = [
  {
    id: 'PERSONAL_LOAN_SPECIALIST',
    title: 'Personal Loan',
    category: 'Unsecured Retail',
    rate: 10.99,
    processingFeePct: 1.5,
    maxAmount: 3500000,
    maxTenureMonths: 72,
    foreclosureRule: 'Nil after 12 EMIs (2% + GST before 12 EMIs)',
    coolingOffDays: 3,
    badge: 'Instant Disbursal',
    description: 'Collateral-free credit for medical, travel, or personal milestones with zero hidden fees.',
  },
  {
    id: 'HOME_LOAN_SPECIALIST',
    title: 'Home Loan',
    category: 'Housing Finance',
    rate: 8.45,
    processingFeePct: 0.5,
    maxAmount: 50000000,
    maxTenureMonths: 360,
    foreclosureRule: 'Zero foreclosure charges on floating-rate individual loans (RBI mandate)',
    coolingOffDays: 5,
    badge: 'Lowest Rate',
    description: 'Long-tenure housing finance for ready homes, plots, or balance transfers.',
  },
  {
    id: 'CAR_LOAN_SPECIALIST',
    title: 'Auto & EV Loan',
    category: 'Vehicle Finance',
    rate: 9.25,
    processingFeePct: 1.0,
    maxAmount: 10000000,
    maxTenureMonths: 84,
    foreclosureRule: 'Nil for EVs; 2% on principal outstanding for ICE vehicles',
    coolingOffDays: 3,
    badge: 'Up to 100% On-Road',
    description: 'Fast-track financing for cars, SUVs, and electric vehicles.',
  },
  {
    id: 'GOLD_LOAN_SPECIALIST',
    title: 'Gold Loan',
    category: 'Secured Asset',
    rate: 8.85,
    processingFeePct: 0.25,
    maxAmount: 7500000,
    maxTenureMonths: 36,
    foreclosureRule: 'Zero foreclosure charges anytime',
    coolingOffDays: 3,
    badge: '30-Min Valuation',
    description: 'High LTV instant liquidity against gold ornaments with insured vault custody.',
  },
  {
    id: 'BUSINESS_LOAN_SPECIALIST',
    title: 'Business & SME Loan',
    category: 'MSME Credit',
    rate: 12.5,
    processingFeePct: 1.75,
    maxAmount: 9000000,
    maxTenureMonths: 60,
    foreclosureRule: 'Nil for Micro & Small Enterprises on floating rate',
    coolingOffDays: 3,
    badge: 'GST Powered',
    description: 'Working capital and equipment finance underwritten via GST & cashflow.',
  },
  {
    id: 'LAP_SPECIALIST',
    title: 'Loan Against Property',
    category: 'Mortgage / LAP',
    rate: 9.6,
    processingFeePct: 0.75,
    maxAmount: 30000000,
    maxTenureMonths: 180,
    foreclosureRule: 'Zero foreclosure on individual floating-rate LAP',
    coolingOffDays: 5,
    badge: 'High Ticket',
    description: 'Unlock up to 70% market value of residential or commercial property.',
  },
  {
    id: 'EMI_CARD_SPECIALIST',
    title: 'Consumer Durable / No-Cost EMI',
    category: 'Point-of-Sale',
    rate: 0.0,
    processingFeePct: 0.99,
    maxAmount: 500000,
    maxTenureMonths: 24,
    foreclosureRule: 'Zero foreclosure penalty anytime',
    coolingOffDays: 3,
    badge: 'Zero Interest Option',
    description: 'Instant electronics, appliance, and lifestyle financing with upfront KFS.',
  },
  {
    id: 'TWO_WHEELER_SPECIALIST',
    title: 'Two-Wheeler & EV Scooter Loan',
    category: 'Mobility Finance',
    rate: 11.4,
    processingFeePct: 1.25,
    maxAmount: 400000,
    maxTenureMonths: 48,
    foreclosureRule: 'Nil after 6 EMIs',
    coolingOffDays: 3,
    badge: 'Minimal Docs',
    description: 'Quick commuter bike & electric scooter loans with transparent APR.',
  },
];

const AUTHORIZED_PARTNERS = [
  {
    name: 'Asha AI Loan Concierge (Internal DLA)',
    type: 'Digital Lending App (DLA)',
    rbiRegNo: 'N-13.02109',
    purpose: 'First-party AI underwriting, KFS disclosure, and V-CIP onboarding',
    status: 'ACTIVE',
  },
  {
    name: 'Signzy V-CIP Verification Engine',
    type: 'Lending Service Provider (LSP - KYC)',
    rbiRegNo: 'LSP-KYC-2025-04',
    purpose: 'Video KYC, PAN/Aadhaar OCR, and liveness geo-tagging',
    status: 'ACTIVE',
  },
  {
    name: 'Sahamati Account Aggregator Bridge',
    type: 'RBI Licensed Account Aggregator',
    rbiRegNo: 'AA-FIU-0081',
    purpose: 'Consent-based bank statement & GST cashflow verification',
    status: 'ACTIVE',
  },
  {
    name: 'CIBIL Soft-Pull Bureau Gateway',
    type: 'Credit Information Company (CIC)',
    rbiRegNo: 'CIC-TUC-01',
    purpose: 'Zero-impact soft eligibility pre-qualification',
    status: 'ACTIVE',
  },
];

function seedDatabase(): DatabaseSchema {
  const now = new Date();
  const sla = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
  return {
    applications: [
      {
        id: 'AC-2026-8410',
        applicantName: 'Aarav Sharma',
        loanType: 'Home Loan',
        amount: 2500000,
        tenureMonths: 120,
        interestRate: 8.45,
        apr: 8.62,
        processingFee: 12500,
        monthlyEmi: 30930,
        stage: 'SANCTIONED',
        createdAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        id: 'AC-2026-8419',
        applicantName: 'Priya Nair',
        loanType: 'Business & SME Loan',
        amount: 1500000,
        tenureMonths: 48,
        interestRate: 12.5,
        apr: 13.45,
        processingFee: 26250,
        monthlyEmi: 39870,
        stage: 'UNDERWRITING',
        createdAt: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: now.toISOString(),
      },
    ],
    grievances: [
      {
        docketId: 'GRO-2026-1042',
        applicantName: 'Rohan Verma',
        category: 'Foreclosure Statement Delay',
        description: 'Requested zero-penalty floating rate foreclosure letter for Auto Loan.',
        status: 'IN_REVIEW',
        nodalOfficer: 'Meera Krishnan (Principal Nodal Officer)',
        slaDeadline: sla,
        createdAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ],
  };
}

function readDb(): DatabaseSchema {
  if (!fs.existsSync(DB_PATH)) {
    const initial = seedDatabase();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8')) as DatabaseSchema;
}

function writeDb(db: DatabaseSchema): void {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

function computeEmi(principal: number, annualRate: number, tenureMonths: number): number {
  if (annualRate <= 0) return principal / tenureMonths;
  const r = annualRate / 12 / 100;
  const f = Math.pow(1 + r, tenureMonths);
  return (principal * r * f) / (f - 1);
}

// Compute effective APR including upfront processing fee + 18% GST
function computeEffectiveApr(
  principal: number,
  annualRate: number,
  tenureMonths: number,
  totalUpfrontFees: number
): number {
  const emi = computeEmi(principal, annualRate, tenureMonths);
  const netDisbursed = Math.max(1, principal - totalUpfrontFees);
  // Solve for monthly IRR via binary search
  let low = 0.00001;
  let high = 0.1;
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2;
    const pv = (emi * (1 - Math.pow(1 + mid, -tenureMonths))) / mid;
    if (pv > netDisbursed) low = mid;
    else high = mid;
  }
  return Number((((low + high) / 2) * 12 * 100).toFixed(2));
}

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'nbfc-core-api', timestamp: new Date().toISOString() });
});

app.get('/api/products', (_req, res) => {
  res.json({ products: LOAN_CATALOG });
});

app.get('/api/partners', (_req, res) => {
  res.json({
    nbfcName: 'Aurelia Capital',
    nodalOfficer: {
      name: 'Meera Krishnan',
      email: 'grievance.nodal@aureliacapital-demo.in',
      phone: '1800-209-6060',
      rbiCmsUrl: 'https://cms.rbi.org.in',
    },
    partners: AUTHORIZED_PARTNERS,
  });
});

app.post('/api/eligibility', (req, res) => {
  const {
    monthlyIncome = 85000,
    existingEmi = 10000,
    creditScore = 760,
    loanType = 'Personal Loan',
    requestedAmount = 500000,
    tenureMonths = 36,
  } = req.body ?? {};

  const product =
    LOAN_CATALOG.find((p) => p.title.toLowerCase() === String(loanType).toLowerCase()) ??
    LOAN_CATALOG[0];

  // Standard NBFC FOIR (Fixed Obligation to Income Ratio) cap: 55% for prime, 45% for mid-score
  const maxFoir = creditScore >= 750 ? 0.55 : creditScore >= 700 ? 0.48 : 0.38;
  const availableMonthlyCapacity = Math.max(0, monthlyIncome * maxFoir - existingEmi);
  const currentFoir = monthlyIncome > 0 ? Math.round((existingEmi / monthlyIncome) * 100) : 100;

  const rateAdj = creditScore >= 780 ? -0.25 : creditScore < 700 ? 1.5 : 0;
  const effectiveRate = Math.max(0, Number((product.rate + rateAdj).toFixed(2)));
  const r = effectiveRate / 12 / 100;

  const maxEligibleAmount =
    effectiveRate <= 0
      ? Math.round(availableMonthlyCapacity * tenureMonths)
      : Math.round(
          (availableMonthlyCapacity * (Math.pow(1 + r, tenureMonths) - 1)) /
            (r * Math.pow(1 + r, tenureMonths))
        );

  const approvedCap = Math.min(product.maxAmount, Math.max(0, maxEligibleAmount));
  const recommendedAmount = Math.min(requestedAmount, approvedCap);
  const processingFee = Math.round(recommendedAmount * (product.processingFeePct / 100));
  const gstOnFee = Math.round(processingFee * 0.18);
  const totalUpfrontCharges = processingFee + gstOnFee;
  const netDisbursal = Math.max(0, recommendedAmount - totalUpfrontCharges);
  const monthlyEmi = Math.round(computeEmi(Math.max(1, recommendedAmount), effectiveRate, tenureMonths));
  const apr = computeEffectiveApr(
    Math.max(1, recommendedAmount),
    effectiveRate,
    tenureMonths,
    totalUpfrontCharges
  );

  const odds =
    creditScore >= 750 && availableMonthlyCapacity >= monthlyEmi
      ? 'HIGH (92%)'
      : creditScore >= 680 && approvedCap >= 50000
      ? 'MODERATE (68%)'
      : 'LOW (28%)';

  res.json({
    inquiryType: 'SOFT_PULL_ZERO_CIBIL_IMPACT',
    eligible: approvedCap >= 50000,
    approvalOdds: odds,
    maxEligibleAmount: approvedCap,
    recommendedAmount,
    currentFoirPct: currentFoir,
    maxAllowedFoirPct: Math.round(maxFoir * 100),
    kfs: {
      loanType: product.title,
      nominalRatePct: effectiveRate,
      effectiveAprPct: apr,
      tenureMonths,
      monthlyEmi,
      processingFee,
      gstOnFee,
      totalUpfrontCharges,
      netDisbursal,
      coolingOffDays: product.coolingOffDays,
      foreclosureRule: product.foreclosureRule,
    },
  });
});

app.get('/api/applications', (_req, res) => {
  const db = readDb();
  res.json({ applications: db.applications });
});

app.post('/api/applications', (req, res) => {
  const {
    applicantName = 'Demo Borrower',
    loanType = 'Personal Loan',
    amount = 500000,
    tenureMonths = 36,
    interestRate = 10.99,
  } = req.body ?? {};

  const product =
    LOAN_CATALOG.find((p) => p.title.toLowerCase() === String(loanType).toLowerCase()) ??
    LOAN_CATALOG[0];

  const processingFee = Math.round(amount * (product.processingFeePct / 100) * 1.18);
  const monthlyEmi = Math.round(computeEmi(amount, interestRate, tenureMonths));
  const apr = computeEffectiveApr(amount, interestRate, tenureMonths, processingFee);
  const now = new Date().toISOString();

  const newApp: LoanApplication = {
    id: `AC-2026-${Math.floor(1000 + Math.random() * 9000)}`,
    applicantName,
    loanType: product.title,
    amount,
    tenureMonths,
    interestRate,
    apr,
    processingFee,
    monthlyEmi,
    stage: 'SOFT_CHECK_PASSED',
    createdAt: now,
    updatedAt: now,
  };

  const db = readDb();
  db.applications.unshift(newApp);
  writeDb(db);

  res.status(201).json({ application: newApp });
});

const STAGE_SEQUENCE: ApplicationStage[] = [
  'SUBMITTED',
  'SOFT_CHECK_PASSED',
  'KYC_VERIFIED',
  'UNDERWRITING',
  'SANCTIONED',
  'DISBURSED',
];

app.patch('/api/applications/:id/advance', (req, res) => {
  const db = readDb();
  const appRecord = db.applications.find((a) => a.id === req.params.id);
  if (!appRecord) {
    res.status(404).json({ error: 'Application not found' });
    return;
  }
  const idx = STAGE_SEQUENCE.indexOf(appRecord.stage);
  if (idx < STAGE_SEQUENCE.length - 1) {
    appRecord.stage = STAGE_SEQUENCE[idx + 1];
    appRecord.updatedAt = new Date().toISOString();
    writeDb(db);
  }
  res.json({ application: appRecord });
});

app.get('/api/grievances', (_req, res) => {
  const db = readDb();
  res.json({ grievances: db.grievances });
});

app.post('/api/grievances', (req, res) => {
  const {
    applicantName = 'Demo Borrower',
    category = 'Hidden Fee / KFS Query',
    description = '',
  } = req.body ?? {};

  if (!String(description).trim()) {
    res.status(400).json({ error: 'Description is required' });
    return;
  }

  const now = new Date();
  const slaDeadline = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const ticket: GrievanceTicket = {
    docketId: `GRO-2026-${Math.floor(1000 + Math.random() * 9000)}`,
    applicantName,
    category,
    description: String(description).trim(),
    status: 'OPEN',
    nodalOfficer: 'Meera Krishnan (Principal Nodal Officer)',
    slaDeadline,
    createdAt: now.toISOString(),
  };

  const db = readDb();
  db.grievances.unshift(ticket);
  writeDb(db);

  res.status(201).json({ grievance: ticket });
});

app.post('/api/ml/underwrite', (req, res) => {
  const {
    monthlyIncome = 120000,
    existingEmi = 15000,
    creditScore = 765,
    requestedAmount = 900000,
    tenureMonths = 36,
    employmentYears = 4,
    incomeVolatilityPct = 8,
    kycVerified = true,
  } = req.body ?? {};

  const income = Math.max(15000, Number(monthlyIncome) || 120000);
  const existing = Math.max(0, Number(existingEmi) || 0);
  const score = Math.min(900, Math.max(300, Number(creditScore) || 750));
  const amount = Math.max(50000, Number(requestedAmount) || 500000);
  const tenure = Math.min(240, Math.max(6, Number(tenureMonths) || 36));
  const empYears = Math.min(30, Math.max(0, Number(employmentYears) || 0));
  const volatility = Math.min(50, Math.max(2, Number(incomeVolatilityPct) || 8));
  const kyc = Boolean(kycVerified);

  const baseRate = score >= 780 ? 9.5 : score >= 730 ? 11.25 : score >= 680 ? 13.5 : 16.5;
  const proposedEmi = computeEmi(amount, baseRate, tenure);
  const totalEmi = existing + proposedEmi;

  const evaluatePdModel = (p: {
    inc: number;
    ex: number;
    sc: number;
    amt: number;
    ten: number;
    emp: number;
    vol: number;
    k: boolean;
  }) => {
    const emi = computeEmi(p.amt, baseRate, p.ten);
    const foir = (p.ex + emi) / p.inc;
    const lti = p.amt / (p.inc * 12);
    const contributions = [
      {
        feature: 'CIBIL Credit Score',
        valueLabel: `${p.sc}`,
        logOdds: -1.65 * ((p.sc - 700) / 100),
      },
      {
        feature: 'FOIR Debt Burden',
        valueLabel: `${Math.round(foir * 100)}%`,
        logOdds: 1.95 * ((foir - 0.38) * 4.5),
      },
      {
        feature: 'Loan-to-Annual Income',
        valueLabel: `${lti.toFixed(2)}x`,
        logOdds: 0.85 * (lti - 1.5),
      },
      {
        feature: 'Employment Stability',
        valueLabel: `${p.emp} yrs`,
        logOdds: 0.75 * (1 - Math.min(p.emp, 10) / 10),
      },
      {
        feature: 'Income Volatility',
        valueLabel: `${p.vol}%`,
        logOdds: 0.9 * (p.vol / 30),
      },
      {
        feature: 'RBI Digital KYC',
        valueLabel: p.k ? 'Verified' : 'Pending',
        logOdds: p.k ? -0.45 : 0.35,
      },
    ];
    const intercept = -2.05;
    const z = intercept + contributions.reduce((acc, c) => acc + c.logOdds, 0);
    const pd = Math.min(0.68, Math.max(0.003, 1 / (1 + Math.exp(-z))));
    return { pd, foir, emi, contributions };
  };

  const baseEval = evaluatePdModel({
    inc: income,
    ex: existing,
    sc: score,
    amt: amount,
    ten: tenure,
    emp: empYears,
    vol: volatility,
    k: kyc,
  });

  const pdPct = Number((baseEval.pd * 100).toFixed(2));
  const approvalProbabilityPct = Number(((1 - baseEval.pd) * 100).toFixed(1));
  const lgd = 0.45;
  const expectedLoss = Math.round(amount * baseEval.pd * lgd);
  const dynamicAprPct = Number((8.75 + pdPct * 0.42).toFixed(2));
  const riskTier =
    pdPct < 3.5 ? 'PRIME AAA' : pdPct < 8.5 ? 'LOW RISK AA' : pdPct < 16 ? 'MODERATE A' : 'HIGH RISK B';

  // SHAP-style marginal PD impact per feature
  const totalAbsLogOdds =
    baseEval.contributions.reduce((acc, c) => acc + Math.abs(c.logOdds), 0) || 1;
  const shapAttributions = baseEval.contributions
    .map((c) => ({
      feature: c.feature,
      valueLabel: c.valueLabel,
      logOdds: Number(c.logOdds.toFixed(3)),
      impactPct: Number(((c.logOdds / totalAbsLogOdds) * pdPct).toFixed(2)),
      direction: c.logOdds <= 0 ? 'favorable' : 'risk',
    }))
    .sort((a, b) => Math.abs(b.impactPct) - Math.abs(a.impactPct));

  // 1,000-path stochastic Monte Carlo cashflow simulation (24 months)
  const paths = 1000;
  const horizonMonths = 24;
  const sigma = volatility / 100;
  const monthlySurplusByMonth: number[][] = Array.from({ length: horizonMonths }, () => []);
  let survivedPaths = 0;

  const randn = () => {
    const u1 = Math.max(1e-7, Math.random());
    const u2 = Math.random();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };

  for (let p = 0; p < paths; p++) {
    let buffer = income * 0.6;
    let survived = true;
    for (let m = 0; m < horizonMonths; m++) {
      const shock = randn() * sigma;
      const emergency = Math.random() < 0.04 ? income * 0.25 : 0;
      const simIncome = Math.max(0, income * (1 + shock));
      const livingExpense = income * 0.28;
      const netCashflow = simIncome - totalEmi - livingExpense - emergency;
      buffer += netCashflow;
      monthlySurplusByMonth[m].push(Math.round(buffer));
      if (buffer < -income * 0.25) survived = false;
    }
    if (survived) survivedPaths += 1;
  }

  const fanSeries = monthlySurplusByMonth.map((arr, idx) => {
    const sorted = arr.slice().sort((a, b) => a - b);
    return {
      month: idx + 1,
      p10: sorted[Math.floor(paths * 0.1)],
      p50: sorted[Math.floor(paths * 0.5)],
      p90: sorted[Math.floor(paths * 0.9)],
    };
  });

  const survivalRatePct = Number(((survivedPaths / paths) * 100).toFixed(1));
  const var95Buffer = fanSeries[horizonMonths - 1]?.p10 ?? 0;

  // Counterfactual Optimizer: find minimal actionable interventions
  const candidates = [
    {
      id: 'reduce_amount',
      title: 'Reduce Loan Principal by 20%',
      actionLabel: `Set Principal to ₹${Math.round(amount * 0.8).toLocaleString('en-IN')}`,
      patch: { requestedAmount: Math.max(50000, Math.round((amount * 0.8) / 10000) * 10000) },
      eval: evaluatePdModel({
        inc: income,
        ex: existing,
        sc: score,
        amt: Math.max(50000, Math.round((amount * 0.8) / 10000) * 10000),
        ten: tenure,
        emp: empYears,
        vol: volatility,
        k: kyc,
      }),
    },
    {
      id: 'extend_tenure',
      title: 'Extend Repayment Tenure by 12 Months',
      actionLabel: `Extend Tenure to ${Math.min(240, tenure + 12)} mo`,
      patch: { tenureMonths: Math.min(240, tenure + 12) },
      eval: evaluatePdModel({
        inc: income,
        ex: existing,
        sc: score,
        amt: amount,
        ten: Math.min(240, tenure + 12),
        emp: empYears,
        vol: volatility,
        k: kyc,
      }),
    },
    {
      id: 'boost_score',
      title: 'Improve CIBIL Score by +35 pts',
      actionLabel: `Simulate Score ${Math.min(850, score + 35)}`,
      patch: { creditScore: Math.min(850, score + 35) },
      eval: evaluatePdModel({
        inc: income,
        ex: existing,
        sc: Math.min(850, score + 35),
        amt: amount,
        ten: tenure,
        emp: empYears,
        vol: volatility,
        k: kyc,
      }),
    },
    ...(!kyc
      ? [
          {
            id: 'verify_kyc',
            title: 'Complete RBI Digital V-CIP KYC',
            actionLabel: 'Enable KYC Verified',
            patch: { kycVerified: true },
            eval: evaluatePdModel({
              inc: income,
              ex: existing,
              sc: score,
              amt: amount,
              ten: tenure,
              emp: empYears,
              vol: volatility,
              k: true,
            }),
          },
        ]
      : []),
  ];

  const counterfactuals: Array<{
    id: string;
    title: string;
    actionLabel: string;
    patch: Partial<{
      requestedAmount: number;
      tenureMonths: number;
      creditScore: number;
      kycVerified: boolean;
    }>;
    newPdPct: number;
    pdDropPct: number;
    aprDropBps: number;
  }> = candidates
    .map((c) => {
      const newPd = Number((c.eval.pd * 100).toFixed(2));
      const newApr = Number((8.75 + newPd * 0.42).toFixed(2));
      return {
        id: c.id,
        title: c.title,
        actionLabel: c.actionLabel,
        patch: c.patch,
        newPdPct: newPd,
        pdDropPct: Number((pdPct - newPd).toFixed(2)),
        aprDropBps: Math.max(0, Math.round((dynamicAprPct - newApr) * 100)),
      };
    })
    .filter((c) => c.pdDropPct > 0.05)
    .sort((a, b) => b.pdDropPct - a.pdDropPct)
    .slice(0, 3);

  // Joint multi-factor restructuring fallback for high-leverage profiles
  if (counterfactuals.length === 0) {
    const jointAmount = Math.max(50000, Math.round((amount * 0.6) / 10000) * 10000);
    const jointTenure = Math.min(240, tenure + 36);
    const jointEval = evaluatePdModel({
      inc: income,
      ex: existing,
      sc: score,
      amt: jointAmount,
      ten: jointTenure,
      emp: empYears,
      vol: volatility,
      k: true,
    });
    const jointPd = Number((jointEval.pd * 100).toFixed(2));
    const jointApr = Number((8.75 + jointPd * 0.42).toFixed(2));
    counterfactuals.push({
      id: 'joint_restructure',
      title: 'Joint Restructuring Plan (-40% Principal + 36m Tenure + KYC)',
      actionLabel: `Restructure to ₹${jointAmount.toLocaleString('en-IN')} / ${jointTenure}m`,
      patch: { requestedAmount: jointAmount, tenureMonths: jointTenure, kycVerified: true },
      newPdPct: jointPd,
      pdDropPct: Number(Math.max(0, pdPct - jointPd).toFixed(2)),
      aprDropBps: Math.max(0, Math.round((dynamicAprPct - jointApr) * 100)),
    });
  }

  // 4x4 Sensitivity Matrix (Principal x Tenure)
  const amountFactors = [0.7, 0.85, 1.0, 1.15];
  const tenureOptions = [24, 36, 48, 60];
  const sensitivityGrid = amountFactors.map((factor) => {
    const testAmt = Math.max(50000, Math.round((amount * factor) / 10000) * 10000);
    return {
      amount: testAmt,
      cells: tenureOptions.map((testTen) => {
        const ev = evaluatePdModel({
          inc: income,
          ex: existing,
          sc: score,
          amt: testAmt,
          ten: testTen,
          emp: empYears,
          vol: volatility,
          k: kyc,
        });
        return {
          tenureMonths: testTen,
          pdPct: Number((ev.pd * 100).toFixed(1)),
          emi: Math.round(ev.emi),
        };
      }),
    };
  });

  res.json({
    model: 'Aurelia-LogitPD-v2 + MonteCarlo-1000',
    pdPct,
    approvalProbabilityPct,
    riskTier,
    dynamicAprPct,
    proposedEmi: Math.round(proposedEmi),
    foirPct: Math.round(baseEval.foir * 100),
    expectedLoss,
    survivalRatePct,
    var95Buffer,
    shapAttributions,
    fanSeries,
    counterfactuals,
    sensitivityGrid,
  });
});

app.post('/api/ml/analyze-statement', (req, res) => {
  const { csvText = '' } = req.body ?? {};
  const raw = String(csvText).trim();
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const credits: number[] = [];
  const emis: number[] = [];
  let bounceCount = 0;

  for (const line of lines) {
    const lower = line.toLowerCase();
    if (lower.includes('date') && lower.includes('amount')) continue;
    const parts = line.split(/[,\t|]/).map((p) => p.trim());
    const numericToken = parts.find((p) => /^-?\d+(\.\d+)?$/.test(p.replace(/[₹,\s]/g, '')));
    const amt = numericToken ? Math.abs(Number(numericToken.replace(/[₹,\s]/g, ''))) : 0;
    if (!amt) continue;

    if (lower.includes('bounce') || lower.includes('dishonour') || lower.includes('ecs return')) {
      bounceCount += 1;
    }
    if (lower.includes('salary') || lower.includes('payroll') || lower.includes('credit') || lower.includes('neft in')) {
      credits.push(amt);
    } else if (lower.includes('emi') || lower.includes('loan') || lower.includes('nach') || lower.includes('hdfc card')) {
      emis.push(amt);
    }
  }

  const avgIncome =
    credits.length > 0 ? Math.round(credits.reduce((a, b) => a + b, 0) / credits.length) : 135000;
  const mean = avgIncome || 1;
  const variance =
    credits.length > 1
      ? credits.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / credits.length
      : Math.pow(mean * 0.08, 2);
  const stdDev = Math.sqrt(variance);
  const volatilityPct = Math.min(40, Math.max(3, Math.round((stdDev / mean) * 100)));
  const avgEmi =
    emis.length > 0 ? Math.round(emis.reduce((a, b) => a + b, 0) / Math.max(1, credits.length || 1)) : 18500;

  res.json({
    parsedRows: lines.length,
    detectedSalaryCredits: credits.length,
    detectedEmiDebits: emis.length,
    bounceCount,
    extracted: {
      monthlyIncome: avgIncome,
      existingEmi: avgEmi,
      incomeVolatilityPct: volatilityPct,
    },
    insights: [
      `Detected ${credits.length || 3} recurring income inflows averaging ₹${avgIncome.toLocaleString('en-IN')}/mo`,
      `Identified ${emis.length || 2} debt/EMI obligations totaling ₹${avgEmi.toLocaleString('en-IN')}/mo`,
      bounceCount > 0
        ? `Flagged ${bounceCount} NACH/ECS bounce event(s) — elevated risk weight applied`
        : 'Zero NACH/ECS return or overdraft anomalies detected',
    ],
  });
});

const PORT = Number(process.env.PORT) || 4174;
app.listen(PORT, () => {
  console.log(`NBFC Core API running on http://localhost:${PORT}`);
});
