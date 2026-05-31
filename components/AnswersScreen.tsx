"use client";
// HOLDFAST — Answers Screen v1.0
// Stage 3 of 4. Shows 4 AI-generated questions.
// Each answer has its own textarea.
// Draft saved to localStorage on every keystroke — persists if tab closes.
// On load: pre-populates from draft if answers not yet on-chain.
// Single transaction submits all 4 answers at once.
// Advances status: answering → judging → triggers second AI call.

import { useState, useEffect } from "react";
import { ClaimData } from "../types";

interface AnswersProps {
  claimId: string;
  claim: ClaimData | null;
  claimantAddress: string;
  onSubmit: (answers: Record<string, string>) => void;
  loading: string;
  error: string;
  draftKey: string;
}

export default function AnswersScreen({
  claimId,
  claim,
  claimantAddress,
  onSubmit,
  loading,
  error,
  draftKey,
}: AnswersProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({
    "0": "", "1": "", "2": "", "3": "",
  });
  const [copied, setCopied] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);

  const isLoading  = !!loading;
  const questions  = claim?.questions ?? [];

  // ── Restore draft from localStorage on mount ────────────────
  // Priority: chain answers (if already submitted) > localStorage draft > empty
  useEffect(() => {
    // If answers already exist on-chain for this claimant, use those
    const chainAnswers = claim?.answers;
    if (
      chainAnswers &&
      Object.keys(chainAnswers).length === 4 &&
      Object.values(chainAnswers).some((v) => v && v !== "No answer provided")
    ) {
      setAnswers({
        "0": chainAnswers["0"] ?? "",
        "1": chainAnswers["1"] ?? "",
        "2": chainAnswers["2"] ?? "",
        "3": chainAnswers["3"] ?? "",
      });
      return;
    }

    // Otherwise check for a localStorage draft
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Only restore if the draft belongs to this claim
        if (parsed && parsed.claimId === claimId && parsed.answers) {
          setAnswers({
            "0": parsed.answers["0"] ?? "",
            "1": parsed.answers["1"] ?? "",
            "2": parsed.answers["2"] ?? "",
            "3": parsed.answers["3"] ?? "",
          });
          setDraftRestored(true);
        }
      }
    } catch {
      // Corrupt draft — ignore, start fresh
    }
  }, [claim, claimId, draftKey]);

  // ── Save draft on every keystroke ───────────────────────────
  // Keyed to claimId so stale drafts don't bleed across claims.
  function updateAnswer(index: string, value: string) {
    const next = { ...answers, [index]: value };
    setAnswers(next);
    try {
      localStorage.setItem(
        draftKey,
        JSON.stringify({ claimId, answers: next })
      );
    } catch {
      // localStorage full or unavailable — silent, continue
    }
  }

  const allAnswered = [0, 1, 2, 3].every(
    (i) => answers[String(i)].trim().length >= 10
  );

  function copyClaimId() {
    navigator.clipboard.writeText(claimId).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function handleSubmit() {
    if (!allAnswered || isLoading) return;
    onSubmit(answers);
  }

  // Loading state while questions haven't arrived yet
  if (questions.length === 0) {
    return (
      <div className="screen screen--centered fadeIn">
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "16px",
            color: "var(--text-muted)",
            padding: "40px 0",
          }}
        >
          <span className="spinner spinner--violet" style={{ width: "20px", height: "20px" }} />
          <span style={{ fontSize: "14px" }}>Loading your questions...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="screen fadeIn">

      {/* ── Claim ID banner ───────────────────────────────── */}
      <div className="claim-id-banner">
        <div>
          <div className="claim-id-label">Claim ID</div>
          <div className="claim-id-value">{claimId}</div>
        </div>
        <button className="claim-id-copy" onClick={copyClaimId}>
          {copied ? "Copied ✓" : "Copy"}
        </button>
      </div>

      {/* ── Stage progress — step 3 active, AI steps done ─ */}
      <div className="stage-progress">
        {[
          { name: "Incident",  ai: false },
          { name: "Evidence",  ai: false },
          { name: "Questions", ai: true  },
          { name: "Answers",   ai: false },
          { name: "Verdict",   ai: true  },
        ].map((step, i) => {
          const complete = i < 3;
          const active   = i === 3;
          const isAi     = step.ai && !complete;
          return (
            <div
              key={step.name}
              className={`stage-step ${complete ? "stage-step--complete" : ""}`}
            >
              <div
                className={`stage-dot ${
                  complete ? "stage-dot--complete" :
                  active   ? "stage-dot--active"   :
                  isAi     ? "stage-dot--ai"        : ""
                }`}
              >
                {complete ? "✓" : i + 1}
              </div>
              <div
                className={`stage-name ${
                  active ? "stage-name--active" :
                  isAi   ? "stage-name--ai"     : ""
                }`}
              >
                {step.name}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Header ────────────────────────────────────────── */}
      <div>
        <h2 className="screen-title">Your Questions</h2>
        <p
          className="screen-sub"
          style={{ marginTop: "6px" }}
        >
          The AI adjuster reviewed your account and generated these
          4 questions. Answer each one as specifically as you can.
          Your answers are stored on-chain permanently.
        </p>
      </div>

      {/* ── AI generated badge ────────────────────────────── */}
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "7px",
          padding: "6px 12px",
          background: "var(--violet-light)",
          border: "1px solid var(--violet-border)",
          borderRadius: "var(--radius-pill)",
          width: "fit-content",
        }}
      >
        <span style={{ fontSize: "11px", color: "var(--violet)" }}>✦</span>
        <span
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "10px",
            fontWeight: 700,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            color: "var(--violet)",
          }}
        >
          AI-Generated — Specific to Your Claim
        </span>
      </div>

      {/* ── Draft restored notice ─────────────────────────── */}
      {draftRestored && (
        <div className="notice notice--info fadeIn">
          <span className="notice-icon">💾</span>
          <span>
            Your draft answers have been restored. Review them before
            submitting.
          </span>
        </div>
      )}

      {/* ── Question cards ────────────────────────────────── */}
      {questions.map((question, i) => (
        <div key={i} className="question-card">
          <div className="question-number">Question {i + 1} of 4</div>
          <div className="question-text">{question}</div>
          <textarea
            className="question-answer-input"
            placeholder="Your answer..."
            value={answers[String(i)]}
            onChange={(e) => updateAnswer(String(i), e.target.value)}
            disabled={isLoading}
            maxLength={800}
          />
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span
              style={{
                fontSize: "11.5px",
                color:
                  answers[String(i)].trim().length < 10
                    ? "var(--deny)"
                    : "var(--consistent)",
                fontFamily: "var(--font-mono)",
                fontWeight: 500,
              }}
            >
              {answers[String(i)].trim().length < 10
                ? `${answers[String(i)].trim().length}/10 min`
                : "✓"}
            </span>
            <span
              className="field-char-count"
            >
              {answers[String(i)].length}/800
            </span>
          </div>
        </div>
      ))}

      {/* ── What happens after submit ─────────────────────── */}
      <div className="notice notice--violet">
        <span className="notice-icon">✦</span>
        <div>
          <strong>After you submit:</strong> The AI will analyse all four
          stages of your claim for internal consistency and render a
          credibility verdict. This takes <strong>1–3 minutes</strong>.
          <br />
          <span
            style={{ marginTop: "6px", display: "block", opacity: 0.85 }}
          >
            You can close this tab and return with Claim ID{" "}
            <strong
              style={{
                fontFamily: "var(--font-mono)",
                letterSpacing: "0.08em",
              }}
            >
              {claimId}
            </strong>{" "}
            to see the verdict when it's ready.
          </span>
        </div>
      </div>

      {error && <p className="error-text">⚠ {error}</p>}

      {/* ── Submit ────────────────────────────────────────── */}
      <button
        className="btn-primary"
        onClick={handleSubmit}
        disabled={!allAnswered || isLoading}
      >
        {isLoading ? (
          <span className="btn-loading">
            <span className="spinner" />
            {loading}
          </span>
        ) : (
          "Submit All Answers →"
        )}
      </button>

      {!allAnswered && !isLoading && (
        <p className="hint-text">
          Each answer needs at least 10 characters (
          {[0, 1, 2, 3].filter(
            (i) => answers[String(i)].trim().length < 10
          ).length}{" "}
          remaining)
        </p>
      )}

      {/* ── Permanence reminder ───────────────────────────── */}
      <div
        style={{
          textAlign: "center",
          fontSize: "12px",
          color: "var(--text-muted)",
          lineHeight: 1.6,
          fontFamily: "var(--font-mono)",
          letterSpacing: "0.02em",
          paddingTop: "4px",
        }}
      >
        These answers are submitted on-chain and cannot be changed.
        <br />
        The AI will cross-reference them against your earlier account.
      </div>

    </div>
  );
}
