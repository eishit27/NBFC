# NBFC AI Loan Concierge & Digital KYC Portal

An interactive multi-agent NBFC (Non-Banking Financial Company) loan concierge and RBI V-CIP inspired Digital KYC portal built with **React 19**, **TypeScript**, **Vite**, and **Google Gemini (`@google/genai`)**.

## Key Features
- **Multi-Agent Loan Routing (`Asha` → Specialists)**: Starts with `Asha` (Digital Concierge) and seamlessly hands off to dedicated specialists (`Personal`, `Home`, `Car`, `Gold`, and `Business` loan desks).
- **Live EMI Calculator & Underwriting Gates**: Parses loan amount and tenure, computes reducing-balance monthly EMI in INR, and enforces document verification gates (Salary Slip, Property Papers, Vehicle Invoice, GST Returns) before generating a downloadable provisional **Sanction Letter**.
- **Digital KYC Portal (`/kyc-form`)**: Multi-section KYC workflow with live webcam selfie capture (`react-webcam`), browser GPS geo-tagging, PAN validation, and certified summary export.
- **Zero-Key Demo Mode**: Runs out of the box with a deterministic underwriting engine when no `GEMINI_API_KEY` is provided, and upgrades automatically when a key is configured.

## Quick Start
```bash
npm install
cp .env.example .env.local   # optional: add your GEMINI_API_KEY
npm run dev
```

## Build
```bash
npm run build
```
