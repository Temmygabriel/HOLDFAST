// HOLDFAST — Shared TypeScript Types
// v1.0 — matches holdfast_contract.py exactly

export type ClaimStatus =
  | "submitted"
  | "evidence"
  | "questioning"
  | "answering"
  | "judging"
  | "completed";

export type ClaimType =
  | "AUTO"
  | "PROPERTY"
  | "TRAVEL"
  | "DEVICE"
  | "LIABILITY"
  | "MEDICAL";

export type VerdictType = "CONSISTENT" | "REVIEW" | "CONTRADICTORY";

export type Recommendation = "APPROVE" | "REVIEW" | "DENY";

export type Screen =
  | "landing"
  | "claim_type"
  | "incident_report"
  | "evidence"
  | "questions_loading"
  | "answers"
  | "verdict_loading"
  | "results"
  | "claim_lookup";

// ----------------------------------------------------------------
// Core claim data — mirrors contract claim_data dict exactly
// ----------------------------------------------------------------

export interface VerdictData {
  verdict: VerdictType;
  credibility_score: number;       // 0–100
  reasoning: string;
  flags: string[];                 // specific inconsistencies found
  recommendation: Recommendation;
}

export interface ClaimData {
  claim_id: string;                // 6-char case reference
  claimant_address: string;        // wallet address
  claimant_name: string;
  claim_type: ClaimType;
  status: ClaimStatus;
  created_at: number;              // sequence number

  // Stage 1 — incident report
  incident_report: string;
  incident_date: string;
  incident_location: string;
  estimated_value: string;

  // Stage 2 — evidence
  evidence_description: string;
  third_party_involved: boolean;
  third_party_name: string;

  // Stage 3 — AI questions + claimant answers
  questions: string[];             // 4 AI-generated questions
  answers: Record<string, string>; // {"0": "...", "1": "...", "2": "...", "3": "..."}

  // Stage 4 — AI verdict
  verdict?: VerdictData;

  // Error field — returned by get_claim when claim not found
  error?: string;
}

// ----------------------------------------------------------------
// Claimant stats — stored per address
// ----------------------------------------------------------------

export interface ClaimantStats {
  claims_submitted: number;
  consistent_claims: number;
  review_claims: number;
  contradictory_claims: number;
  display_name: string;
}

// ----------------------------------------------------------------
// Recent claims — returned by get_recent_claims (debug only)
// ----------------------------------------------------------------

export interface RecentClaimEntry {
  claim_id: string;
  claim_type: ClaimType | string;
  claimant_name: string;
  status: ClaimStatus | string;
  verdict: VerdictType | string;
  credibility_score: number;
}

// ----------------------------------------------------------------
// App state — everything App.tsx manages
// ----------------------------------------------------------------

export interface AppState {
  screen: Screen;
  claimantAddress: string;
  claimantName: string;
  claimId: string;
  claim: ClaimData | null;
  error: string;
  loading: string;
}

// ----------------------------------------------------------------
// Claim type metadata — used in ClaimTypeScreen
// ----------------------------------------------------------------

export interface ClaimTypeInfo {
  type: ClaimType;
  icon: string;
  label: string;
  description: string;
}

export const CLAIM_TYPES: ClaimTypeInfo[] = [
  {
    type: "AUTO",
    icon: "🚗",
    label: "Auto",
    description: "Car accident, vehicle damage or theft",
  },
  {
    type: "PROPERTY",
    icon: "🏠",
    label: "Property",
    description: "Home damage, burglary, fire or flood",
  },
  {
    type: "TRAVEL",
    icon: "✈️",
    label: "Travel",
    description: "Lost luggage, flight cancellation, medical abroad",
  },
  {
    type: "DEVICE",
    icon: "💻",
    label: "Device",
    description: "Phone, laptop or electronics damage or theft",
  },
  {
    type: "LIABILITY",
    icon: "⚖️",
    label: "Liability",
    description: "Third-party injury or property damage claim",
  },
  {
    type: "MEDICAL",
    icon: "🏥",
    label: "Medical",
    description: "Medical expenses or treatment cost claim",
  },
];

// ----------------------------------------------------------------
// Status display metadata — used in ClaimLookupScreen
// ----------------------------------------------------------------

export interface StatusInfo {
  label: string;
  pillClass: string;
  action: string;
  canResume: boolean;
}

export const STATUS_INFO: Record<ClaimStatus, StatusInfo> = {
  submitted:    { label: "Stage 1 — Incident Report",  pillClass: "submitted",   action: "Continue Claim",    canResume: true  },
  evidence:     { label: "Stage 2 — Evidence",         pillClass: "evidence",    action: "Continue Claim",    canResume: true  },
  questioning:  { label: "AI Generating Questions",    pillClass: "questioning", action: "Check Progress",    canResume: true  },
  answering:    { label: "Stage 3 — Your Answers",     pillClass: "answering",   action: "Answer Questions",  canResume: true  },
  judging:      { label: "AI Rendering Verdict",       pillClass: "judging",     action: "Check Progress",    canResume: true  },
  completed:    { label: "Verdict Issued",             pillClass: "completed",   action: "View Results",      canResume: false },
};
