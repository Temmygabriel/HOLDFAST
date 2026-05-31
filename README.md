# HOLDFAST

**On-Chain Insurance Claims Verification Protocol**

> Submit your claim. We hold it to the truth.

HOLDFAST is a GenLayer-powered dApp that runs insurance claims through a structured 4-stage AI verification process. Every submission is permanent. Every verdict is on-chain.

---

## How it works

| Stage | What happens |
|-------|-------------|
| 1 — Incident Report | Claimant describes the incident: date, location, value, full account |
| 2 — Evidence | Claimant describes supporting evidence and any third parties |
| ✦ AI Call 1 | GenLayer AI reads Stages 1+2 and generates 4 targeted follow-up questions specific to the claim |
| 3 — Answers | Claimant answers all 4 questions — submitted as a single on-chain transaction |
| ✦ AI Call 2 | GenLayer AI reads all 4 stages and renders: verdict, credibility score (0–100), reasoning, flags |
| Results | CONSISTENT / REVIEW / CONTRADICTORY + APPROVE / REVIEW / DENY recommendation |

---

## Supported claim types

AUTO · PROPERTY · TRAVEL · DEVICE · LIABILITY · MEDICAL

---

## Tech stack

- **Frontend:** Next.js 15, React 19, TypeScript
- **Blockchain:** GenLayer (studionet)
- **AI:** GenLayer `gl.eq_principle.prompt_non_comparative` — two sequential AI calls
- **Design:** Syne + DM Sans + JetBrains Mono, light clinical theme with deep navy hero

---

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Deploy the contract
Open **GenLayer Studio** → New Project → paste `Contracts/holdfast_contract.py` → Deploy to studionet.

Copy the deployed contract address.

### 3. Set environment variable
```bash
# .env.local
NEXT_PUBLIC_CONTRACT_ADDRESS=0x_your_contract_address_here
```

### 4. Run locally
```bash
npm run dev
```

### 5. Deploy to Vercel
Push to GitHub, import repo in Vercel, add `NEXT_PUBLIC_CONTRACT_ADDRESS` as an environment variable, deploy.

---

## Project structure

```
holdfast/
├── Contracts/
│   └── holdfast_contract.py     # GenLayer intelligent contract
├── app/
│   ├── App.tsx                  # Main orchestrator — polling, handlers, dual AI mutex
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── LandingScreen.tsx
│   ├── ClaimTypeScreen.tsx
│   ├── IncidentScreen.tsx       # Stage 1
│   ├── EvidenceScreen.tsx       # Stage 2
│   ├── QuestionsLoading.tsx     # AI Call 1 waiting screen
│   ├── AnswersScreen.tsx        # Stage 3 — AI questions + claimant answers
│   ├── VerdictLoading.tsx       # AI Call 2 waiting screen
│   ├── ResultsScreen.tsx        # Final verdict display
│   └── ClaimLookupScreen.tsx    # Resume or check any claim by ID
├── lib/
│   └── contract.ts              # GenLayer interaction layer
├── globals.css                  # Full design system
├── types.ts                     # TypeScript interfaces
├── next.config.js
├── tsconfig.json
└── package.json
```

---

## Why HOLDFAST matters

Insurance fraud costs the industry an estimated **$80 billion annually** in the US alone. HOLDFAST doesn't replace adjusters — it gives them a tamper-proof, AI-analysed case file before human review begins. Every claim is tested for internal consistency across four stages. Every answer is permanent. The chain remembers.
