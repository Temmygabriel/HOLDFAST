"use client";
// HOLDFAST — Claim Lookup Screen v1.0
// Enter a Claim ID to check status, view verdict, or resume mid-flow.
// Works for any status — submitted through completed.
// Used as the "escape hatch" after closing the tab during AI calls.

import { useState } from "react";
import { ClaimData, STATUS_INFO, ClaimStatus, VerdictType } from "../types";
import { getClaim } from "../lib/contract";

interface ClaimLookupProps {
  claimantAddress: string;
  onRejoin: (claim: ClaimData) => void;
  onBack: () => void;
}

type LookupState = "idle" | "loading" | "found" | "error";

const VERDICT_COLORS: Record<VerdictType, string> = {
  CONSISTENT:    "var(--consistent)",
  REVIEW:        "var(--review)",
  CONTRADICTORY: "var(--deny)",
};

export default function ClaimLookupScreen({
  claimantAddress,
  onRejoin,
  onBack,
}: ClaimLookupProps) {
  const [code, setCode]         = useState("");
  const [state, setState]       = useState<LookupState>("idle");
  const [claim, setClaim]       = useState<ClaimData | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleLookup() {
    const trimmed = code.trim().toUpperCase();
    if (trimmed.length !== 6) {
      setErrorMsg("Claim IDs are 6 characters");
      return;
    }

    setState("loading");
    setErrorMsg("");

    try {
      const data = await getClaim(trimmed);
      if (data.error) {
        setState("error");
        setErrorMsg("Claim not found. Check the ID and try again.");
        return;
      }
      setClaim(data);
      setState("found");
    } catch {
      setState("error");
      setErrorMsg("Could not reach the contract. Check your connection.");
    }
  }

  const statusInfo = claim
    ? STATUS_INFO[claim.status as ClaimStatus]
    : null;

  const isOwner = claim?.claimant_address === claimantAddress;

  return (
    <div className="screen fadeIn">

      <button className="back-btn" onClick={onBack}>
        ← Back
      </button>

      <h2 className="screen-title">Look Up a Claim</h2>
      <p className="screen-sub">
        Enter your 6-character Claim ID to check the status of your claim,
        view your verdict, or continue where you left off.
      </p>

      {/* ── Lookup form ────────────────────────────────────── */}
      <div className="lookup-form">
        <input
          type="text"
          placeholder="Enter Claim ID — e.g. A3B7KX"
          value={code}
          onChange={(e) =>
            setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))
          }
          onKeyDown={(e) => e.key === "Enter" && handleLookup()}
          maxLength={6}
          autoCapitalize="characters"
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "1.3rem",
            fontWeight: 700,
            letterSpacing: "0.18em",
            textAlign: "center",
          }}
        />

        <button
          className="btn-primary"
          onClick={handleLookup}
          disabled={state === "loading" || code.trim().length < 6}
        >
          {state === "loading" ? (
            <span className="btn-loading">
              <span className="spinner" />
              Looking up...
            </span>
          ) : (
            "Look Up Claim →"
          )}
        </button>
      </div>

      {errorMsg && <p className="error-text">⚠ {errorMsg}</p>}

      {/* ── Result card ────────────────────────────────────── */}
      {state === "found" && claim && statusInfo && (
        <div className="lookup-result slideUp">

          {/* Header — claim ID + status pill */}
          <div className="lookup-result-header">
            <div className="lookup-result-id">{claim.claim_id}</div>
            <span
              className={`lookup-status-pill lookup-status-pill--${claim.status}`}
            >
              {statusInfo.label}
            </span>
          </div>

          {/* Claimant info */}
          <div className="lookup-meta">
            <strong style={{ color: "var(--text-primary)" }}>
              {claim.claimant_name}
            </strong>
            {" · "}
            {claim.claim_type} claim
            {isOwner && (
              <span
                style={{
                  marginLeft: "8px",
                  fontFamily: "var(--font-mono)",
                  fontSize: "10px",
                  fontWeight: 700,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  color: "var(--blue)",
                  background: "var(--blue-light)",
                  border: "1px solid var(--blue-border)",
                  padding: "2px 8px",
                  borderRadius: "var(--radius-pill)",
                }}
              >
                Your claim
              </span>
            )}
          </div>

          {/* Verdict summary — only if completed */}
          {claim.status === "completed" && claim.verdict && (
            <div
              style={{
                background: "var(--surface-2)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)",
                padding: "14px 16px",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
              }}
            >
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "10px",
                  fontWeight: 700,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  color: "var(--text-muted)",
                }}
              >
                Verdict
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <span
                  style={{
                    fontFamily: "var(--font-display)",
                    fontSize: "1.5rem",
                    fontWeight: 800,
                    color: VERDICT_COLORS[claim.verdict.verdict as VerdictType] ?? "var(--text-primary)",
                    letterSpacing: "-0.01em",
                  }}
                >
                  {claim.verdict.verdict}
                </span>

                <span
                  style={{
                    fontFamily: "var(--font-display)",
                    fontSize: "1.75rem",
                    fontWeight: 800,
                    color: VERDICT_COLORS[claim.verdict.verdict as VerdictType] ?? "var(--text-primary)",
                    marginLeft: "auto",
                  }}
                >
                  {claim.verdict.credibility_score}
                  <span
                    style={{
                      fontFamily: "var(--font-body)",
                      fontSize: "0.85rem",
                      color: "var(--text-muted)",
                      fontWeight: 400,
                    }}
                  >
                    /100
                  </span>
                </span>
              </div>

              {claim.verdict.reasoning && (
                <p
                  style={{
                    fontSize: "13px",
                    color: "var(--text-secondary)",
                    lineHeight: 1.65,
                    fontStyle: "italic",
                  }}
                >
                  {claim.verdict.reasoning.length > 180
                    ? claim.verdict.reasoning.slice(0, 180) + "…"
                    : claim.verdict.reasoning}
                </p>
              )}
            </div>
          )}

          {/* In-progress status detail */}
          {claim.status !== "completed" && (
            <div className="notice notice--neutral">
              <span className="notice-icon">
                {["questioning", "judging"].includes(claim.status) ? "✦" : "📋"}
              </span>
              <span style={{ fontSize: "13px" }}>
                {claim.status === "questioning" &&
                  "The AI is generating your questions. This takes 3–5 minutes. Resume below when ready."}
                {claim.status === "answering" &&
                  "Your questions are ready and waiting for your answers."}
                {claim.status === "judging" &&
                  "The AI is rendering your verdict. This takes 3–5 minutes."}
                {claim.status === "submitted" &&
                  "Stage 1 is incomplete. Resume to continue your incident report."}
                {claim.status === "evidence" &&
                  "Stage 2 is incomplete. Resume to submit your evidence."}
              </span>
            </div>
          )}

          {/* Action button */}
          <button
            className={
              claim.status === "completed" ? "btn-secondary" : "btn-primary"
            }
            onClick={() => onRejoin(claim)}
          >
            {statusInfo.action} →
          </button>

        </div>
      )}

      {/* ── Tip ────────────────────────────────────────────── */}
      <div className="notice notice--info">
        <span className="notice-icon">💡</span>
        <span>
          Claim records are stored on-chain permanently. You can look up
          any claim from any device at any time — no account or login
          required. Share your Claim ID with your insurer for independent
          verification.
        </span>
      </div>

    </div>
  );
}
