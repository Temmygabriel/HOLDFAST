"use client";
// HOLDFAST — Main Orchestrator v1.0
// Two AI call windows: generate_questions (questioning→answering)
//                      calculate_verdict  (judging→completed)
// Each has its own mutex ref to prevent double-firing.
// "Close and come back" UX: polling continues if user stays,
// but loading screens actively encourage closing + returning via Claim ID.
// localStorage draft: answers preserved on reload until confirmed on-chain.

import { useState, useEffect, useRef, useCallback } from "react";
import { Screen, ClaimData, ClaimType } from "../types";
import {
  makeAccount,
  writeContract,
  createClaim,
  submitIncidentReport,
  submitEvidence,
  generateQuestions,
  submitAnswers,
  calculateVerdict,
  getClaim,
} from "../lib/contract";

// ----------------------------------------------------------------
// Screen components — imported as they are built session by session.
// Stubs replaced each session.
// ----------------------------------------------------------------
import LandingScreen      from "../components/LandingScreen";
import ClaimTypeScreen    from "../components/ClaimTypeScreen";
import IncidentScreen     from "../components/IncidentScreen";
import EvidenceScreen     from "../components/EvidenceScreen";
import QuestionsLoading   from "../components/QuestionsLoading";
import AnswersScreen      from "../components/AnswersScreen";
import VerdictLoading     from "../components/VerdictLoading";
import ResultsScreen      from "../components/ResultsScreen";
import ClaimLookupScreen  from "../components/ClaimLookupScreen";

// ----------------------------------------------------------------
// Constants — mirror build guide values exactly
// ----------------------------------------------------------------
const POLL_INTERVAL       = 3_000;   // ms between chain reads
const AI_CALL_FALLBACK    = 60_000;  // ms before fallback client triggers AI call
const LS_DRAFT_KEY        = "holdfast_answer_draft"; // localStorage key for answer draft
const LS_NAME_KEY         = "holdfast_name";
const LS_KEY_KEY          = "holdfast_private_key";
const LS_ADDR_KEY         = "holdfast_address";
const LS_CLAIM_KEY        = "holdfast_claim_id";

export default function App() {
  // ── Screen + claim state ─────────────────────────────────────
  const [screen, setScreen]             = useState<Screen>("landing");
  const [claim, setClaim]               = useState<ClaimData | null>(null);
  const [claimId, setClaimId]           = useState("");
  const [claimantName, setClaimantName] = useState("");
  const [selectedType, setSelectedType] = useState<ClaimType>("AUTO");
  const [error, setError]               = useState("");
  const [loading, setLoading]           = useState("");

  // ── Stable refs — polled state that must not be stale ────────
  const accountRef              = useRef<ReturnType<typeof makeAccount> | null>(null);
  const claimantAddressRef      = useRef<string>("");
  const screenRef               = useRef<Screen>("landing");
  const pollClaimIdRef          = useRef<string>("");
  const pollTimerRef            = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── AI call mutex refs ───────────────────────────────────────
  // Two separate mutexes — one per AI call window.
  // Set true before firing, reset false only on throw.
  const generatingQuestionsRef  = useRef(false);
  const calculatingVerdictRef   = useRef(false);

  // ── Timestamp refs — for 60-second fallback ─────────────────
  const questioningAtRef        = useRef<number>(0);  // when status hit "questioning"
  const judgingAtRef            = useRef<number>(0);  // when status hit "judging"

  // ── Status change tracking — reset mutexes on status advance ─
  const lastSeenStatusRef       = useRef<string>("");

  // ── Submitting ref — prevents poll overwriting optimistic UI ─
  const submittingRef           = useRef(false);

  // ─────────────────────────────────────────────────────────────
  // Init — account + persisted name on first mount
  // ─────────────────────────────────────────────────────────────
  useEffect(() => {
    const savedName = localStorage.getItem(LS_NAME_KEY);
    const savedKey  = localStorage.getItem(LS_KEY_KEY);

    let acc: ReturnType<typeof makeAccount>;
    try {
      if (
        savedKey &&
        savedKey !== "undefined" &&
        savedKey !== "null" &&
        savedKey.startsWith("0x")
      ) {
        acc = makeAccount(savedKey as `0x${string}`);
      } else {
        // Clear any corrupted entry
        if (savedKey !== null) {
          localStorage.removeItem(LS_KEY_KEY);
          localStorage.removeItem(LS_ADDR_KEY);
          localStorage.removeItem(LS_NAME_KEY);
        }
        acc = makeAccount();
        localStorage.setItem(LS_KEY_KEY, acc.privateKey);
      }
    } catch {
      // Defensive: clear and regenerate
      localStorage.removeItem(LS_KEY_KEY);
      localStorage.removeItem(LS_ADDR_KEY);
      localStorage.removeItem(LS_NAME_KEY);
      acc = makeAccount();
      localStorage.setItem(LS_KEY_KEY, acc.privateKey);
    }

    accountRef.current         = acc;
    claimantAddressRef.current = acc.address;
    localStorage.setItem(LS_ADDR_KEY, acc.address);

    if (savedName) setClaimantName(savedName);
  }, []);

  // Keep screenRef in sync
  useEffect(() => { screenRef.current = screen; }, [screen]);

  // ─────────────────────────────────────────────────────────────
  // Account helper — safe getter, regenerates if missing
  // ─────────────────────────────────────────────────────────────
  function getAccount() {
    if (!accountRef.current) {
      const savedKey = localStorage.getItem(LS_KEY_KEY);
      try {
        if (
          savedKey &&
          savedKey !== "undefined" &&
          savedKey !== "null" &&
          savedKey.startsWith("0x")
        ) {
          accountRef.current = makeAccount(savedKey as `0x${string}`);
        } else {
          accountRef.current = makeAccount();
          localStorage.setItem(LS_KEY_KEY, accountRef.current.privateKey);
        }
      } catch {
        localStorage.removeItem(LS_KEY_KEY);
        accountRef.current = makeAccount();
        localStorage.setItem(LS_KEY_KEY, accountRef.current.privateKey);
      }
      claimantAddressRef.current = accountRef.current.address;
      localStorage.setItem(LS_ADDR_KEY, claimantAddressRef.current);
    }
    return accountRef.current;
  }

  // ─────────────────────────────────────────────────────────────
  // Polling — checks chain every 3s, drives all screen transitions
  // and fires the two AI calls at the right moments.
  // ─────────────────────────────────────────────────────────────
  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const startPolling = useCallback((cid: string) => {
    stopPolling();
    pollClaimIdRef.current = cid;

    const poll = async () => {
      if (!pollClaimIdRef.current) return;

      // Only poll on active screens — bail out if user navigated away
      const activeScreens: Screen[] = [
        "questions_loading",
        "answers",
        "verdict_loading",
      ];
      if (!activeScreens.includes(screenRef.current)) return;

      try {
        const data: ClaimData = await getClaim(pollClaimIdRef.current);
        if (!data || data.error) return;

        setClaim(data);

        // ── Detect status change — reset both mutexes + timestamps ──
        if (lastSeenStatusRef.current !== data.status) {
          lastSeenStatusRef.current    = data.status;
          generatingQuestionsRef.current = false;
          calculatingVerdictRef.current  = false;
          questioningAtRef.current       = 0;
          judgingAtRef.current           = 0;
        }

        // ── Route by status ──────────────────────────────────────

        if (data.status === "questioning") {
          setScreen("questions_loading");

          if (!generatingQuestionsRef.current) {
            if (questioningAtRef.current === 0) {
              questioningAtRef.current = Date.now();
            }
            const elapsed = Date.now() - questioningAtRef.current;
            // Claimant fires immediately; 60s fallback covers any issue
            if (elapsed === 0 || elapsed > AI_CALL_FALLBACK) {
              generatingQuestionsRef.current = true;
              try {
                await generateQuestions(getAccount(), pollClaimIdRef.current);
              } catch {
                generatingQuestionsRef.current = false;
              }
            }
          }
          return;
        }

        if (data.status === "answering") {
          stopPolling(); // user needs to act — stop polling until they submit
          setScreen("answers");
          return;
        }

        if (data.status === "judging") {
          setScreen("verdict_loading");

          if (!calculatingVerdictRef.current) {
            if (judgingAtRef.current === 0) {
              judgingAtRef.current = Date.now();
            }
            const elapsed = Date.now() - judgingAtRef.current;
            if (elapsed === 0 || elapsed > AI_CALL_FALLBACK) {
              calculatingVerdictRef.current = true;
              try {
                await calculateVerdict(getAccount(), pollClaimIdRef.current);
              } catch {
                calculatingVerdictRef.current = false;
              }
            }
          }
          return;
        }

        if (data.status === "completed") {
          stopPolling();
          setScreen("results");
          return;
        }

      } catch { /* Network blip — silent, try next interval */ }
    };

    poll();
    pollTimerRef.current = setInterval(poll, POLL_INTERVAL);
  }, [stopPolling]);

  // Cleanup on unmount
  useEffect(() => { return () => stopPolling(); }, [stopPolling]);

  // ─────────────────────────────────────────────────────────────
  // Reset helpers
  // ─────────────────────────────────────────────────────────────
  function resetClaimState() {
    generatingQuestionsRef.current = false;
    calculatingVerdictRef.current  = false;
    questioningAtRef.current       = 0;
    judgingAtRef.current           = 0;
    lastSeenStatusRef.current      = "";
    submittingRef.current          = false;
  }

  // ─────────────────────────────────────────────────────────────
  // Handler: Start a new claim — LandingScreen → ClaimTypeScreen
  // ─────────────────────────────────────────────────────────────
  function handleStartClaim(name: string) {
    if (!name.trim()) return;
    localStorage.setItem(LS_NAME_KEY, name.trim());
    setClaimantName(name.trim());
    setError("");
    setScreen("claim_type");
  }

  // ─────────────────────────────────────────────────────────────
  // Handler: Claim type selected — ClaimTypeScreen → IncidentScreen
  // create_claim fires here to get the Claim ID immediately.
  // User sees the Claim ID from Stage 1 onwards.
  // ─────────────────────────────────────────────────────────────
  async function handleSelectType(type: ClaimType) {
    setSelectedType(type);
    setLoading("Opening case file...");
    setError("");
    const acc = getAccount();

    try {
      const cid = await createClaim(acc, claimantName, type);
      setClaimId(cid);
      localStorage.setItem(LS_CLAIM_KEY, cid);
      resetClaimState();
      setScreen("incident_report");
    } catch (e: any) {
      console.error(e);
      setError("Could not create claim. Please try again.");
    } finally {
      setLoading("");
    }
  }

  // ─────────────────────────────────────────────────────────────
  // Handler: Incident report submitted — Stage 1 → Stage 2
  // ─────────────────────────────────────────────────────────────
  async function handleSubmitIncident(
    incidentReport: string,
    incidentDate: string,
    incidentLocation: string,
    estimatedValue: string
  ) {
    if (!claimId) return;
    setLoading("Saving incident report...");
    setError("");
    const acc = getAccount();

    try {
      await submitIncidentReport(
        acc,
        claimId,
        incidentReport,
        incidentDate,
        incidentLocation,
        estimatedValue
      );
      setScreen("evidence");
    } catch {
      setError("Could not save incident report. Please try again.");
    } finally {
      setLoading("");
    }
  }

  // ─────────────────────────────────────────────────────────────
  // Handler: Evidence submitted — Stage 2 → questioning
  // After this the first AI call fires (via polling).
  // ─────────────────────────────────────────────────────────────
  async function handleSubmitEvidence(
    evidenceDescription: string,
    thirdPartyInvolved: boolean,
    thirdPartyName: string
  ) {
    if (!claimId) return;
    setLoading("Submitting evidence...");
    setError("");
    const acc = getAccount();

    try {
      await submitEvidence(
        acc,
        claimId,
        evidenceDescription,
        thirdPartyInvolved,
        thirdPartyName
      );
      // Start polling — it will detect "questioning" and fire generate_questions
      setScreen("questions_loading");
      startPolling(claimId);
    } catch {
      setError("Could not submit evidence. Please try again.");
    } finally {
      setLoading("");
    }
  }

  // ─────────────────────────────────────────────────────────────
  // Handler: Answers submitted — Stage 3 → judging
  // Single transaction. Clears localStorage draft on success.
  // ─────────────────────────────────────────────────────────────
  async function handleSubmitAnswers(answers: Record<string, string>) {
    if (!claimId) return;
    setLoading("Submitting answers...");
    setError("");
    submittingRef.current = true;
    const acc = getAccount();

    try {
      await submitAnswers(acc, claimId, answers);
      // Clear the draft — confirmed on-chain
      localStorage.removeItem(LS_DRAFT_KEY);
      // Start polling for verdict
      setScreen("verdict_loading");
      startPolling(claimId);
    } catch {
      setError("Could not submit answers. Please try again.");
    } finally {
      setLoading("");
      submittingRef.current = false;
    }
  }

  // ─────────────────────────────────────────────────────────────
  // Handler: Rejoin from ClaimLookupScreen
  // Restores full app state from on-chain claim data.
  // ─────────────────────────────────────────────────────────────
  function handleRejoin(rejoinedClaim: ClaimData) {
    setClaim(rejoinedClaim);
    setClaimId(rejoinedClaim.claim_id);
    localStorage.setItem(LS_CLAIM_KEY, rejoinedClaim.claim_id);
    setClaimantName(rejoinedClaim.claimant_name);
    localStorage.setItem(LS_NAME_KEY, rejoinedClaim.claimant_name);
    setSelectedType(rejoinedClaim.claim_type as ClaimType);
    resetClaimState();
    setError("");

    const status = rejoinedClaim.status;

    if (status === "completed") {
      stopPolling();
      setScreen("results");
      return;
    }

    if (status === "answering") {
      // No polling needed — user needs to act
      setScreen("answers");
      return;
    }

    if (
      status === "questioning" ||
      status === "judging"
    ) {
      // AI is working — show correct loading screen and resume polling
      setScreen(status === "questioning" ? "questions_loading" : "verdict_loading");
      startPolling(rejoinedClaim.claim_id);
      return;
    }

    if (status === "evidence") {
      setScreen("evidence");
      return;
    }

    if (status === "submitted") {
      setScreen("incident_report");
      return;
    }

    // Fallback
    setScreen("landing");
  }

  // ─────────────────────────────────────────────────────────────
  // Handler: Start fresh
  // ─────────────────────────────────────────────────────────────
  function handleStartFresh() {
    stopPolling();
    setClaim(null);
    setClaimId("");
    setError("");
    setLoading("");
    resetClaimState();
    // Keep name — user shouldn't have to retype it
    setScreen("landing");
  }

  // ─────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────
  const claimantAddress = claimantAddressRef.current;

  const renderScreen = () => {
    switch (screen) {
      case "landing":
        return (
          <LandingScreen
            onStartClaim={handleStartClaim}
            onLookupClaim={() => setScreen("claim_lookup")}
            loading={loading}
            error={error}
            savedName={claimantName}
          />
        );

      case "claim_type":
        return (
          <ClaimTypeScreen
            onSelectType={handleSelectType}
            onBack={() => setScreen("landing")}
            loading={loading}
            error={error}
          />
        );

      case "incident_report":
        return (
          <IncidentScreen
            claimId={claimId}
            claimType={selectedType}
            onSubmit={handleSubmitIncident}
            onBack={() => setScreen("claim_type")}
            loading={loading}
            error={error}
          />
        );

      case "evidence":
        return (
          <EvidenceScreen
            claimId={claimId}
            claimType={selectedType}
            onSubmit={handleSubmitEvidence}
            onBack={() => setScreen("incident_report")}
            loading={loading}
            error={error}
          />
        );

      case "questions_loading":
        return (
          <QuestionsLoading
            claimId={claimId}
          />
        );

      case "answers":
        return (
          <AnswersScreen
            claimId={claimId}
            claim={claim}
            claimantAddress={claimantAddress}
            onSubmit={handleSubmitAnswers}
            loading={loading}
            error={error}
            draftKey={LS_DRAFT_KEY}
          />
        );

      case "verdict_loading":
        return (
          <VerdictLoading
            claimId={claimId}
            onHome={handleStartFresh}
          />
        );

      case "results":
        if (!claim) return null;
        return (
          <ResultsScreen
            claim={claim}
            claimantAddress={claimantAddress}
            onNewClaim={handleStartFresh}
            onHome={handleStartFresh}
          />
        );

      case "claim_lookup":
        return (
          <ClaimLookupScreen
            claimantAddress={claimantAddress}
            onRejoin={handleRejoin}
            onBack={() => setScreen("landing")}
          />
        );

      default:
        return null;
    }
  };

  return (
    <main className="app-root">
      <div className="app-container">
        {renderScreen()}
      </div>
    </main>
  );
}
