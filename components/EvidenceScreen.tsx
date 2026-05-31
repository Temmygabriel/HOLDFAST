"use client";
// HOLDFAST — Evidence Screen v1.0
// Stage 2 of 4. Collects: evidence_description, third_party_involved,
// third_party_name (conditional).
// Submitting advances status → questioning, which triggers the first AI call.
// The "close and come back" UX message is shown here — user should know
// what's about to happen before they submit.

import { useState } from "react";
import { ClaimType } from "../types";

interface EvidenceProps {
  claimId: string;
  claimType: ClaimType;
  onSubmit: (
    evidenceDescription: string,
    thirdPartyInvolved: boolean,
    thirdPartyName: string
  ) => void;
  onBack: () => void;
  loading: string;
  error: string;
}

const EVIDENCE_PLACEHOLDERS: Record<ClaimType, string> = {
  AUTO:      "Describe all evidence you have: police report number, photos of the scene and vehicles, dashcam footage, witness contact details, repair estimates received so far...",
  PROPERTY:  "Describe your evidence: photos of the damage, receipts or valuations for affected items, any previous inspection reports, CCTV or witness accounts, police report number if applicable...",
  TRAVEL:    "Describe your evidence: booking confirmation, boarding passes, carrier's written acknowledgement of the disruption, receipts for additional expenses incurred, travel insurance policy details...",
  DEVICE:    "Describe your evidence: original receipt or proof of purchase, photos of the damage, serial number or IMEI, any repair quotes obtained, police report number if stolen...",
  LIABILITY: "Describe your evidence: photos of the scene, witness contact details, any written communications from the third party or their representatives, police report if applicable, your own insurance details...",
  MEDICAL:   "Describe your evidence: medical invoices and receipts, doctor's letters or referral notes, prescription receipts, any pre-authorisation from your insurer, diagnostic reports...",
};

export default function EvidenceScreen({
  claimId,
  claimType,
  onSubmit,
  onBack,
  loading,
  error,
}: EvidenceProps) {
  const [evidence, setEvidence]         = useState("");
  const [thirdParty, setThirdParty]     = useState<boolean | null>(null);
  const [thirdPartyName, setThirdPartyName] = useState("");
  const [copied, setCopied]             = useState(false);

  const isLoading = !!loading;

  const canSubmit =
    evidence.trim().length >= 30 &&
    thirdParty !== null &&
    (thirdParty === false || thirdPartyName.trim().length > 0);

  function copyClaimId() {
    navigator.clipboard.writeText(claimId).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function handleSubmit() {
    if (!canSubmit) return;
    onSubmit(
      evidence.trim(),
      thirdParty === true,
      thirdPartyName.trim()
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

      {/* ── Stage progress ────────────────────────────────── */}
      <div className="stage-progress">
        {["Incident", "Evidence", "Questions", "Answers", "Verdict"].map((name, i) => (
          <div
            key={name}
            className={`stage-step ${
              i < 1 ? "stage-step--complete" :
              i === 1 ? "stage-step--active" : ""
            }`}
          >
            <div
              className={`stage-dot ${
                i < 1 ? "stage-dot--complete" :
                i === 1 ? "stage-dot--active" : ""
              }`}
            >
              {i < 1 ? "✓" : i + 1}
            </div>
            <div
              className={`stage-name ${
                i === 1 ? "stage-name--active" : ""
              }`}
            >
              {name}
            </div>
          </div>
        ))}
      </div>

      <h2 className="screen-title">Supporting Evidence</h2>
      <p className="screen-sub">
        Stage 2 of 4. Describe the evidence you hold that supports your
        claim. You do not upload files here — describe what exists and where.
      </p>

      {/* ── Evidence description ──────────────────────────── */}
      <div className="field-group">
        <label className="field-label">
          Evidence Description <span className="field-label-required">*</span>
        </label>
        <textarea
          placeholder={EVIDENCE_PLACEHOLDERS[claimType]}
          value={evidence}
          onChange={(e) => setEvidence(e.target.value)}
          disabled={isLoading}
          maxLength={1500}
          style={{ minHeight: "140px" }}
        />
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span className="field-hint">
            Be specific. "I have photos" is less useful than "I have 12 photos of
            both vehicles taken at the scene immediately after."
          </span>
          <span
            className="field-char-count"
            style={{
              color:
                evidence.length < 30 ? "var(--deny)" : "var(--text-muted)",
            }}
          >
            {evidence.length}/1500
          </span>
        </div>
      </div>

      {/* ── Third party toggle ────────────────────────────── */}
      <div className="field-group">
        <label className="field-label">
          Third Party Involved? <span className="field-label-required">*</span>
        </label>
        <div className="toggle-group">
          <button
            className={`toggle-btn ${thirdParty === true ? "toggle-btn--active" : ""}`}
            onClick={() => setThirdParty(true)}
            disabled={isLoading}
          >
            Yes
          </button>
          <button
            className={`toggle-btn ${thirdParty === false ? "toggle-btn--active" : ""}`}
            onClick={() => {
              setThirdParty(false);
              setThirdPartyName("");
            }}
            disabled={isLoading}
          >
            No
          </button>
        </div>
        <span className="field-hint">
          A third party is any other person whose actions contributed to or
          were affected by this incident.
        </span>
      </div>

      {/* ── Third party name — conditional ───────────────── */}
      {thirdParty === true && (
        <div className="field-group fadeIn">
          <label className="field-label">
            Third Party Name <span className="field-label-required">*</span>
          </label>
          <input
            type="text"
            placeholder="Full name of the other party..."
            value={thirdPartyName}
            onChange={(e) => setThirdPartyName(e.target.value)}
            disabled={isLoading}
            maxLength={80}
          />
          <span className="field-hint">
            Use the name as it appears on any official documents or correspondence.
          </span>
        </div>
      )}

      {/* ── What happens next — the "close and come back" message */}
      <div className="notice notice--violet">
        <span className="notice-icon">✦</span>
        <div>
          <strong>After you submit:</strong> The AI adjuster will read your
          full account and generate 4 targeted follow-up questions. This
          takes <strong>3–5 minutes</strong>.
          <br />
          <span style={{ marginTop: "6px", display: "block", opacity: 0.85 }}>
            You can close this tab and return later. Use your Claim ID{" "}
            <strong
              style={{
                fontFamily: "var(--font-mono)",
                letterSpacing: "0.08em",
              }}
            >
              {claimId}
            </strong>{" "}
            to resume.
          </span>
        </div>
      </div>

      {error && <p className="error-text">⚠ {error}</p>}

      <button
        className="btn-primary"
        onClick={handleSubmit}
        disabled={!canSubmit || isLoading}
      >
        {isLoading ? (
          <span className="btn-loading">
            <span className="spinner" />
            {loading}
          </span>
        ) : (
          "Submit Evidence & Get Questions →"
        )}
      </button>

      {!canSubmit && !isLoading && (
        <p className="hint-text">
          {evidence.trim().length < 30
            ? "Evidence description needs at least 30 characters"
            : thirdParty === null
            ? "Select whether a third party was involved"
            : "Enter the third party's name to continue"}
        </p>
      )}

      <button className="back-btn" onClick={onBack} disabled={isLoading}>
        ← Back to Incident Report
      </button>

    </div>
  );
}
