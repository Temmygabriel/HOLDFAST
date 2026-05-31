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

// ── PDF download — uses browser print-to-PDF, no extra dependencies
function downloadPdf(claim: ClaimData) {
  const verdict   = claim.verdict;
  if (!verdict) return;
  const claimTypeInfo = CLAIM_TYPES.find((c) => c.type === claim.claim_type);
  const claimLabel    = claimTypeInfo ? claimTypeInfo.label : claim.claim_type;

  const qaRows = (claim.questions ?? []).map((q, i) => {
    const a = claim.answers?.[String(i)] ?? "No answer recorded";
    return `<div class="qa"><div class="q">Q${i+1}: ${q}</div><div class="a">${a}</div></div>`;
  }).join("");

  const flagRows = (verdict.flags ?? []).length > 0
    ? verdict.flags.map(f => `<div class="flag">⛑ ${f}</div>`).join("")
    : "<div style='color:#888'>No inconsistencies flagged.</div>";

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>HOLDFAST — Claim ${claim.claim_id}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;700&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'DM Sans', sans-serif; font-size: 13px; color: #1a1a2e; padding: 48px 56px; line-height: 1.65; }
  .header { border-bottom: 3px solid #0F2447; padding-bottom: 20px; margin-bottom: 28px; }
  .brand { font-family: 'Syne', sans-serif; font-size: 2.2rem; font-weight: 800; color: #0F2447; letter-spacing: -0.02em; }
  .sub { font-family: 'JetBrains Mono', monospace; font-size: 10px; color: #8a97b0; letter-spacing: 0.12em; text-transform: uppercase; margin-top: 4px; }
  .claim-id { font-family: 'JetBrains Mono', monospace; font-size: 1.4rem; font-weight: 700; letter-spacing: 0.18em; color: #0F2447; }
  .verdict-block { border-radius: 10px; padding: 20px 24px; margin: 20px 0; }
  .verdict-block.consistent { background: rgba(5,150,105,0.06); border: 1.5px solid rgba(5,150,105,0.3); }
  .verdict-block.review     { background: rgba(180,83,9,0.06);  border: 1.5px solid rgba(180,83,9,0.3); }
  .verdict-block.contradictory { background: rgba(220,38,38,0.06); border: 1.5px solid rgba(220,38,38,0.3); }
  .verdict-word { font-family: 'Syne', sans-serif; font-size: 2.4rem; font-weight: 800; letter-spacing: -0.02em; }
  .consistent .verdict-word { color: #059669; }
  .review     .verdict-word { color: #B45309; }
  .contradictory .verdict-word { color: #DC2626; }
  .score { font-family: 'Syne', sans-serif; font-size: 1.8rem; font-weight: 800; margin-top: 8px; }
  .consistent .score { color: #059669; }
  .review     .score { color: #B45309; }
  .contradictory .score { color: #DC2626; }
  .rec { display: inline-block; font-family: 'JetBrains Mono', monospace; font-size: 10px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; padding: 4px 12px; border-radius: 100px; margin-top: 10px; }
  .rec-approve { background: rgba(5,150,105,0.1); color: #059669; border: 1px solid rgba(5,150,105,0.3); }
  .rec-review  { background: rgba(180,83,9,0.1);  color: #B45309; border: 1px solid rgba(180,83,9,0.3); }
  .rec-deny    { background: rgba(220,38,38,0.1); color: #DC2626; border: 1px solid rgba(220,38,38,0.3); }
  .section { margin: 24px 0 10px; font-family: 'JetBrains Mono', monospace; font-size: 9.5px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #8a97b0; border-bottom: 1px solid #e8edf6; padding-bottom: 6px; }
  .reasoning { background: #f4f6fa; border-left: 3px solid #0F2447; border-radius: 4px; padding: 14px 16px; font-size: 13px; color: #4a5568; line-height: 1.75; }
  .flag { background: rgba(220,38,38,0.06); border: 1px solid rgba(220,38,38,0.2); border-radius: 6px; padding: 8px 12px; margin-bottom: 6px; font-size: 12.5px; }
  .meta-row { display: flex; gap: 32px; flex-wrap: wrap; margin: 12px 0; }
  .meta-item { display: flex; flex-direction: column; gap: 2px; }
  .meta-label { font-family: 'JetBrains Mono', monospace; font-size: 9px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: #8a97b0; }
  .meta-val { font-size: 13px; font-weight: 600; color: #0d1b35; }
  .stage-block { background: #f4f6fa; border-radius: 8px; padding: 14px 16px; margin-bottom: 10px; }
  .stage-num { font-family: 'JetBrains Mono', monospace; font-size: 9px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: #8a97b0; margin-bottom: 6px; }
  .qa { margin-bottom: 14px; }
  .q { font-weight: 600; color: #0d1b35; margin-bottom: 4px; font-size: 12.5px; }
  .a { color: #4a5568; padding-left: 12px; border-left: 2px solid #e8edf6; font-size: 12.5px; line-height: 1.65; }
  .footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #e8edf6; font-family: 'JetBrains Mono', monospace; font-size: 9px; color: #8a97b0; letter-spacing: 0.08em; text-transform: uppercase; }
  @media print { body { padding: 24px 32px; } }
</style>
</head>
<body>
<div class="header">
  <div class="brand">HOLDFAST</div>
  <div class="sub">On-Chain Insurance Claims Verification — Official Verdict Report</div>
</div>

<div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;">
  <div>
    <div style="font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#8a97b0;margin-bottom:4px;">Claim ID</div>
    <div class="claim-id">${claim.claim_id}</div>
  </div>
  <div style="text-align:right;">
    <div style="font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#8a97b0;margin-bottom:4px;">Filed By</div>
    <div style="font-weight:600;color:#0d1b35;">  ${claim.claimant_name}</div>
  </div>
</div>

<div class="verdict-block ${verdict.verdict.toLowerCase()}">
  <div class="verdict-word">${verdict.verdict}</div>
  <div class="score">${verdict.credibility_score}<span style="font-family:'DM Sans',sans-serif;font-size:1rem;font-weight:400;color:#8a97b0;">/100 credibility score</span></div>
  <span class="rec rec-${verdict.recommendation.toLowerCase()}">${verdict.recommendation === 'APPROVE' ? 'Recommended for Approval' : verdict.recommendation === 'DENY' ? 'Recommended for Denial' : 'Referred for Human Review'}</span>
</div>

<div class="meta-row">
  <div class="meta-item"><div class="meta-label">Claim Type</div><div class="meta-val">${claimLabel}</div></div>
  <div class="meta-item"><div class="meta-label">Incident Date</div><div class="meta-val">${claim.incident_date || '—'}</div></div>
  <div class="meta-item"><div class="meta-label">Location</div><div class="meta-val">${claim.incident_location || '—'}</div></div>
  <div class="meta-item"><div class="meta-label">Estimated Value</div><div class="meta-val">${claim.estimated_value || '—'}</div></div>
</div>

<div class="section">AI Reasoning</div>
<div class="reasoning">${verdict.reasoning}</div>

<div class="section">Flags (${(verdict.flags ?? []).length})</div>
${flagRows}

<div class="section">Stage 1 — Incident Report</div>
<div class="stage-block">${claim.incident_report}</div>

<div class="section">Stage 2 — Evidence</div>
<div class="stage-block">${claim.evidence_description}${claim.third_party_involved ? '<br/><br/><strong>Third Party:</strong> ' + (claim.third_party_name || 'Involved') : ''}</div>

<div class="section">Stage 3 — AI Questions &amp; Answers</div>
${qaRows}

<div class="footer">
  HOLDFAST On-Chain Claims Verification &nbsp;·&nbsp; Claim ID: ${claim.claim_id} &nbsp;·&nbsp; This report reflects the AI verdict stored permanently on the GenLayer blockchain. It is not a final insurance decision.
</div>
</body>
</html>`;

  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => { win.print(); }, 600);
}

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
        <button
          className="btn-secondary"
          onClick={() => downloadPdf(claim)}
          style={{ background: "var(--navy)", color: "#fff", border: "none" }}
        >
          ⬇ Download Verdict Report (PDF)
        </button>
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
