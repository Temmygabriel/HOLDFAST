// HOLDFAST — GenLayer Contract Utils
// v1.0
// Core writeContract / writeContractWithReturn / readContract copied exactly
// from build guide — never change these three functions.
// HOLDFAST-specific wrappers below the divider.

import { createClient, createAccount } from "genlayer-js";
import { studionet } from "genlayer-js/chains";
import { TransactionStatus } from "genlayer-js/types";
import { ClaimData, ClaimantStats, RecentClaimEntry } from "../types";

const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS as `0x${string}`;
const MAX_ATTEMPTS = 3;

function makeClient(account: ReturnType<typeof createAccount>) {
  return createClient({ chain: studionet, account });
}

export function makeAccount(privateKey?: `0x${string}`) {
  return createAccount(privateKey);
}

// ----------------------------------------------------------------
// Core write — no return value. Copy exactly, never change.
// ----------------------------------------------------------------
export async function writeContract(
  account: ReturnType<typeof createAccount>,
  method: string,
  args: unknown[]
): Promise<void> {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const client = makeClient(account);
      console.log(`writeContract attempt ${attempt}/${MAX_ATTEMPTS}: ${method}`);
      const hash = await client.writeContract({
        address: CONTRACT_ADDRESS,
        functionName: method,
        args,
        account,
        leaderOnly: false,
      } as any);
      await client.waitForTransactionReceipt({
        hash,
        status: TransactionStatus.ACCEPTED,
        retries: 120,
        interval: 4000,
      });
      console.log(`writeContract success: ${method}`);
      return;
    } catch (err: any) {
      console.error(`writeContract ${method} attempt ${attempt} failed:`, err?.message, err);
      if (attempt < MAX_ATTEMPTS) {
        await new Promise((r) => setTimeout(r, attempt * 3000));
        continue;
      }
      throw err;
    }
  }
}

// ----------------------------------------------------------------
// Write with return value — only for create_claim which returns claim ID.
// simulateWriteContract gets the return value, then real tx commits it.
// Copy exactly, never change.
// ----------------------------------------------------------------
export async function writeContractWithReturn(
  account: ReturnType<typeof createAccount>,
  method: string,
  args: unknown[]
): Promise<string> {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const client = makeClient(account);
      console.log(`writeContractWithReturn attempt ${attempt}/${MAX_ATTEMPTS}: ${method}`);
      const returnValue = await client.simulateWriteContract({
        address: CONTRACT_ADDRESS,
        functionName: method,
        args,
      });
      const hash = await client.writeContract({
        address: CONTRACT_ADDRESS,
        functionName: method,
        args,
        account,
        leaderOnly: false,
      } as any);
      await client.waitForTransactionReceipt({
        hash,
        status: TransactionStatus.ACCEPTED,
        retries: 120,
        interval: 4000,
      });
      console.log(`writeContractWithReturn success: ${method}, returned:`, returnValue);
      return returnValue as string;
    } catch (err: any) {
      console.error(`writeContractWithReturn ${method} attempt ${attempt} failed:`, err?.message, err);
      if (attempt < MAX_ATTEMPTS) {
        await new Promise((r) => setTimeout(r, attempt * 3000));
        continue;
      }
      throw err;
    }
  }
  throw new Error("All attempts failed");
}

// ----------------------------------------------------------------
// Core read — instant, free, no signing. Copy exactly, never change.
// ----------------------------------------------------------------
export async function readContract(method: string, args: unknown[]): Promise<string> {
  const account = createAccount();
  const client = makeClient(account);
  const result = await client.readContract({
    address: CONTRACT_ADDRESS,
    functionName: method,
    args,
  });
  return result as string;
}

// ================================================================
// HOLDFAST-SPECIFIC WRAPPERS
// All game logic below. Core functions above are untouched.
// ================================================================

// ----------------------------------------------------------------
// create_claim — returns the 6-char claim ID
// This is the only HOLDFAST method that returns a value.
// ----------------------------------------------------------------
export async function createClaim(
  account: ReturnType<typeof createAccount>,
  claimantName: string,
  claimType: string
): Promise<string> {
  return writeContractWithReturn(account, "create_claim", [
    account.address,
    claimantName,
    claimType,
  ]);
}

// ----------------------------------------------------------------
// submit_incident_report — Stage 1
// All params are strings — safe for GenLayer ABI.
// ----------------------------------------------------------------
export async function submitIncidentReport(
  account: ReturnType<typeof createAccount>,
  claimId: string,
  incidentReport: string,
  incidentDate: string,
  incidentLocation: string,
  estimatedValue: string
): Promise<void> {
  return writeContract(account, "submit_incident_report", [
    claimId,
    incidentReport,
    incidentDate,
    incidentLocation,
    estimatedValue,
  ]);
}

// ----------------------------------------------------------------
// submit_evidence — Stage 2
// third_party_involved is bool — GenLayer ABI handles bool reliably.
// ----------------------------------------------------------------
export async function submitEvidence(
  account: ReturnType<typeof createAccount>,
  claimId: string,
  evidenceDescription: string,
  thirdPartyInvolved: boolean,
  thirdPartyName: string
): Promise<void> {
  return writeContract(account, "submit_evidence", [
    claimId,
    evidenceDescription,
    thirdPartyInvolved,
    thirdPartyName,
  ]);
}

// ----------------------------------------------------------------
// generate_questions — FIRST AI CALL
// Triggered by claimant's frontend when status === "questioning".
// The generatingQuestionsRef mutex in App.tsx prevents double-fire.
// ----------------------------------------------------------------
export async function generateQuestions(
  account: ReturnType<typeof createAccount>,
  claimId: string
): Promise<void> {
  return writeContract(account, "generate_questions", [claimId]);
}

// ----------------------------------------------------------------
// submit_answers — Stage 3, single transaction with all 4 answers.
// answers passed as JSON string — contract does json.loads() internally.
// Per build guide: pass as str when value is used as dict key or parsed.
// ----------------------------------------------------------------
export async function submitAnswers(
  account: ReturnType<typeof createAccount>,
  claimId: string,
  answers: Record<string, string>
): Promise<void> {
  return writeContract(account, "submit_answers", [
    claimId,
    JSON.stringify(answers), // stringified dict — contract parses this
  ]);
}

// ----------------------------------------------------------------
// calculate_verdict — SECOND AI CALL
// Triggered by claimant's frontend when status === "judging".
// The calculatingVerdictRef mutex in App.tsx prevents double-fire.
// ----------------------------------------------------------------
export async function calculateVerdict(
  account: ReturnType<typeof createAccount>,
  claimId: string
): Promise<void> {
  return writeContract(account, "calculate_verdict", [claimId]);
}

// ----------------------------------------------------------------
// Read wrappers
// ----------------------------------------------------------------
export async function getClaim(claimId: string): Promise<ClaimData> {
  const raw = await readContract("get_claim", [claimId]);
  return JSON.parse(raw) as ClaimData;
}

export async function getClaimantStats(address: string): Promise<ClaimantStats> {
  const raw = await readContract("get_claimant_stats", [address]);
  return JSON.parse(raw) as ClaimantStats;
}

export async function getRecentClaims(): Promise<RecentClaimEntry[]> {
  const raw = await readContract("get_recent_claims", []);
  return JSON.parse(raw) as RecentClaimEntry[];
}
