"use client";
// HOLDFAST — Results Screen v1.0
// The final screen. Shows the full AI verdict across all sections:
// - Verdict banner (CONSISTENT / REVIEW / CONTRADICTORY)
// - Credibility score with animated bar
// - Recommendation chip (APPROVE / REVIEW / DENY)
// - AI reasoning block
// - Flags list (if any)
// - Stage-by-stage summary of what was submitted
// - Q&A review
// - Actions: New Claim, Home

import { ClaimData, VerdictType, Recommendation, CLAIM_TYPES } from "../types";

interface ResultsProps {
  claim: ClaimData;
  claimantAddress: string;
  onNewClaim: () => void;
  onHome: () => void;
}

// ── Helpers ──────────────────────────────────────────────────────

const VERDICT_TAGLINES: Record<VerdictType, string> = {
  CONSISTENT:    "Your account held fast.",
  REVIEW:        "Your account requires a closer look.",
  CONTRADICTORY: "Your account did not hold.",
};

const RECOMMENDATION_LABELS: Record<Recommendation, string> = {
  APPROVE: "Recommended for Approval",
  REVIEW:  "Referred for Human Review",
  DENY:    "Recommended for Denial",
};

const RECOMMENDATION_ICONS: Record<Recommendation, string> = {
  APPROVE: "✓",
  REVIEW:  "⚑",
  DENY:    "✕",
};

const CLAIM_TYPE_LABELS: Record<string, string> = {
  AUTO:      "Auto Claim",
  PROPERTY:  "Property Claim",
  TRAVEL:    "Travel Claim",
  DEVICE:    "Device Claim",
  LIABILITY: "Liability Claim",
  MEDICAL:   "Medical Claim",
};

function verdictVariant(v: VerdictType) {
  if (v === "CONSISTENT")    return "consistent";
  if (v === "CONTRADICTORY") return "contradictory";
  return "review";
}

function scoreColor(score: number): string {
  if (score >= 70) return "var(--consistent)";
  if (score >= 40) return "var(--review)";
  return "var(--deny)";
}

function CopiedId({ claimId }: { claimId: string }) {
  function copy() { navigator.clipboard.writeText(claimId); }
  return (
    <div className="claim-id-banner">
      <div>
        <div className="claim-id-label">Claim ID — Permanent Record</div>
        <div className="claim-id-value">{claimId}</div>
      </div>
      <button className="claim-id-copy" onClick={copy}>Copy</button>
    </div>
  );
}

export default function ResultsScreen({
  claim,
  claimantAddress,
  onNewClaim,
  onHome,
}: ResultsProps) {
  const verdict      = claim.verdict;
  const hasVerdict   = verdict && verdict.verdict;

  // Fallback if verdict is somehow missing
  if (!hasVerdict) {
    return (
      <div className="screen screen--centered fadeIn">
        <div className="ai-block">
          <div className="ai-block-icon">⚖️</div>
          <div className="ai-block-title">Verdict Pending</div>
          <p className="ai-block-sub">
            The AI is still processing your claim. Check back in a few
            minutes using your Claim ID.
          </p>
          <div className="ai-dots"><span /><span /><span /></div>
        </div>
        <CopiedId claimId={claim.claim_id} />
        <button className="btn-outline" onClick={onHome}>← Back to Home</button>
      </div>
    );
  }

  const v         = verdict.verdict as VerdictType;
  const rec       = verdict.recommendation as Recommendation;
  const score     = verdict.credibility_score ?? 0;
  const reasoning = verdict.reasoning ?? "";
  const flags     = verdict.flags ?? [];
  const variant   = verdictVariant(v);
  const claimTypeInfo = CLAIM_TYPES.find((c) => c.type === claim.claim_type);

  return (
    <div className="screen fadeIn">

      {/* ── Claim ID banner ────────────────────────────────── */}
      <CopiedId claimId={claim.claim_id} />

      {/* ── Verdict banner ─────────────────────────────────── */}
      <div className={`verdict-banner verdict-banner--${variant} slideUp`}>
        <div className={`verdict-eyebrow verdict-eyebrow--${variant}`}>
          {CLAIM_TYPE_LABELS[claim.claim_type] ?? claim.claim_type} · AI Verdict
        </div>

        <div className={`verdict-word verdict-word--${variant}`}>
          {v}
        </div>

        <p className="verdict-tagline">
          {VERDICT_TAGLINES[v]}
        </p>

        {/* Recommendation chip inside banner */}
        <div
          className={`recommendation-chip recommendation-chip--${rec.toLowerCase()}`}
        >
          <span>{RECOMMENDATION_ICONS[rec]}</span>
          {RECOMMENDATION_LABELS[rec]}
        </div>
      </div>

      {/* ── Credibility score ──────────────────────────────── */}
      <div className="score-container">
        <div className="score-label">Credibility Score</div>
        <div className="score-row">
          <div
            className="score-number"
            style={{ color: scoreColor(score) }}
          >
            {score}
            <span
              style={{
                fontFamily: "var(--font-body)",
                fontSize: "1rem",
                color: "var(--text-muted)",
                fontWeight: 400,
                marginLeft: "4px",
              }}
            >
              /100
            </span>
          </div>
          <div className="score-bar-track">
            <div
              className={`score-bar-fill score-bar-fill--${variant}`}
              style={{ width: `${score}%` }}
            />
          </div>
        </div>
        <div
          style={{
            fontSize: "12px",
            color: "var(--text-muted)",
            fontFamily: "var(--font-mono)",
            letterSpacing: "0.04em",
          }}
        >
          {score >= 70
            ? "High consistency across all stages"
            : score >= 40
            ? "Moderate consistency — some gaps identified"
            : "Low consistency — material contradictions found"}
        </div>
      </div>

      {/* ── AI Reasoning ───────────────────────────────────── */}
      <div>
        <div className="section-label" style={{ marginBottom: "8px" }}>
          AI Reasoning
        </div>
        <div className="reasoning-block">
          {reasoning}
        </div>
      </div>

      {/* ── Flags — only shown if any exist ────────────────── */}
      {flags.length > 0 && (
        <div>
          <div className="section-label" style={{ marginBottom: "8px" }}>
            Inconsistencies Flagged ({flags.length})
          </div>
          <div className="flags-list">
            {flags.map((flag, i) => (
              <div key={i} className="flag-item">
                <span className="flag-icon">⚑</span>
                <span>{flag}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Stage summary — full case record ───────────────── */}
      <div>
        <div className="section-label" style={{ marginBottom: "8px" }}>
          Full Case Record
        </div>
        <div className="stage-summary">

          {/* Stage 1 — Incident */}
          <div className="stage-summary-row">
            <div className="stage-summary-header">
              <span className="stage-summary-num">Stage 1</span>
              <span className="stage-summary-title">Incident Report</span>
            </div>
            <div className="stage-summary-content">
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "6px 16px",
                  marginBottom: "8px",
                  fontSize: "12px",
                }}
              >
                <div>
                  <span style={{ color: "var(--text-muted)", fontFamily: "var(--font-mono)", fontSize: "10px", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                    Date
                  </span>
                  <div style={{ color: "var(--text-primary)", fontWeight: 500, marginTop: "2px" }}>
                    {claim.incident_date || "—"}
                  </div>
                </div>
                <div>
                  <span style={{ color: "var(--text-muted)", fontFamily: "var(--font-mono)", fontSize: "10px", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                    Location
                  </span>
                  <div style={{ color: "var(--text-primary)", fontWeight: 500, marginTop: "2px" }}>
                    {claim.incident_location || "—"}
                  </div>
                </div>
                <div>
                  <span style={{ color: "var(--text-muted)", fontFamily: "var(--font-mono)", fontSize: "10px", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                    Claim Type
                  </span>
                  <div style={{ color: "var(--text-primary)", fontWeight: 500, marginTop: "2px" }}>
                    {claimTypeInfo ? `${claimTypeInfo.icon} ${claimTypeInfo.label}` : claim.claim_type}
                  </div>
                </div>
                <div>
                  <span style={{ color: "var(--text-muted)", fontFamily: "var(--font-mono)", fontSize: "10px", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                    Estimated Value
                  </span>
                  <div style={{ color: "var(--text-primary)", fontWeight: 500, marginTop: "2px" }}>
                    {claim.estimated_value || "—"}
                  </div>
                </div>
              </div>
              <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: 1.65 }}>
                {claim.incident_report}
              </p>
            </div>
          </div>

          {/* Stage 2 — Evidence */}
          <div className="stage-summary-row">
            <div className="stage-summary-header">
              <span className="stage-summary-num">Stage 2</span>
              <span className="stage-summary-title">Evidence</span>
            </div>
            <div className="stage-summary-content">
              <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: 1.65 }}>
                {claim.evidence_description}
              </p>
              {claim.third_party_involved && (
                <div
                  style={{
                    marginTop: "8px",
                    fontSize: "12.5px",
                    color: "var(--text-secondary)",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "10px",
                      fontWeight: 700,
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                      color: "var(--text-muted)",
                    }}
                  >
                    Third Party:
                  </span>
                  <span style={{ fontWeight: 500, color: "var(--text-primary)" }}>
                    {claim.third_party_name || "Involved (name not provided)"}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Stage 3 — Q&A */}
          {claim.questions && claim.questions.length > 0 && (
            <div className="stage-summary-row">
              <div className="stage-summary-header">
                <span className="stage-summary-num">Stage 3</span>
                <span className="stage-summary-title">
                  AI Questions &amp; Your Answers
                </span>
              </div>
              <div
                className="stage-summary-content"
                style={{ display: "flex", flexDirection: "column", gap: "12px" }}
              >
                {claim.questions.map((q, i) => {
                  const ans = claim.answers?.[String(i)] ?? "No answer recorded";
                  return (
                    <div key={i}>
                      <div
                        style={{
                          fontSize: "12px",
                          fontWeight: 600,
                          color: "var(--violet)",
                          fontFamily: "var(--font-mono)",
                          letterSpacing: "0.08em",
                          textTransform: "uppercase",
                          marginBottom: "4px",
                        }}
                      >
                        Q{i + 1}
                      </div>
                      <div
                        style={{
                          fontSize: "13px",
                          color: "var(--text-primary)",
                          fontWeight: 500,
                          lineHeight: 1.6,
                          marginBottom: "6px",
                        }}
                      >
                        {q}
                      </div>
                      <div
                        style={{
                          fontSize: "13px",
                          color: "var(--text-secondary)",
                          lineHeight: 1.65,
                          paddingLeft: "10px",
                          borderLeft: "2px solid var(--border-mid)", // border-left answer indent
                        }}
                      >
                        {ans}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── On-chain note ──────────────────────────────────── */}
      <div className="notice notice--neutral">
        <span className="notice-icon">🔗</span>
        <span>
          This verdict is stored on-chain permanently under Claim ID{" "}
          <strong
            style={{
              fontFamily: "var(--font-mono)",
              letterSpacing: "0.08em",
            }}
          >
            {claim.claim_id}
          </strong>
          . It can be retrieved at any time with no login required.
          Use <strong>Look Up Claim</strong> from the home screen.
        </span>
      </div>

      {/* ── Actions ────────────────────────────────────────── */}
      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        <button className="btn-primary" onClick={onNewClaim}>
          Submit Another Claim →
        </button>
        <button className="btn-outline" onClick={onHome}>
          ← Back to Home
        </button>
      </div>

      {/* ── Claimant footer ────────────────────────────────── */}
      <div
        style={{
          textAlign: "center",
          fontSize: "12px",
          color: "var(--text-muted)",
          fontFamily: "var(--font-mono)",
          letterSpacing: "0.04em",
          paddingBottom: "8px",
        }}
      >
        Filed by {claim.claimant_name} · HOLDFAST On-Chain Claims Verification
      </div>

    </div>
  );
}
