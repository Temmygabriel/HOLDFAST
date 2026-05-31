"use client";
// HOLDFAST — Incident Report Screen v1.0
// Stage 1 of 4. Collects: incident_report, incident_date,
// incident_location, estimated_value.
// Claim ID is shown from this screen onwards — user should save it.
// localStorage draft: form state is NOT persisted here (not needed —
// this is Stage 1 and has not hit the chain yet). If user closes,
// they resume from the same stage via Claim ID lookup.

import { useState } from "react";
import { ClaimType } from "../types";

interface IncidentProps {
  claimId: string;
  claimType: ClaimType;
  onSubmit: (
    incidentReport: string,
    incidentDate: string,
    incidentLocation: string,
    estimatedValue: string
  ) => void;
  onBack: () => void;
  loading: string;
  error: string;
}

const CLAIM_TYPE_LABELS: Record<ClaimType, string> = {
  AUTO:       "Auto Claim",
  PROPERTY:   "Property Claim",
  TRAVEL:     "Travel Claim",
  DEVICE:     "Device Claim",
  LIABILITY:  "Liability Claim",
  MEDICAL:    "Medical Claim",
};

const REPORT_PLACEHOLDERS: Record<ClaimType, string> = {
  AUTO:      "Describe the accident in detail: what happened, the sequence of events, the other vehicle(s) involved, road and weather conditions, and what you did immediately after...",
  PROPERTY:  "Describe the incident in detail: what happened to the property, when you discovered the damage or loss, the extent of the damage, and what caused it...",
  TRAVEL:    "Describe the travel disruption in detail: what happened, which leg of the journey was affected, what the carrier told you, and what expenses you incurred as a result...",
  DEVICE:    "Describe what happened to the device: how the damage or theft occurred, where you were, what you were doing, and when you first noticed the device was missing or damaged...",
  LIABILITY: "Describe the incident in detail: how the third party was injured or their property was damaged, what your role was, where it happened, and what happened immediately after...",
  MEDICAL:   "Describe your medical situation: what condition required treatment, when symptoms first appeared, what treatment you received, and which providers were involved...",
};

const STAGE_NAMES = ["Incident", "Evidence", "AI Questions", "Answers", "Verdict"];

export default function IncidentScreen({
  claimId,
  claimType,
  onSubmit,
  onBack,
  loading,
  error,
}: IncidentProps) {
  const [report, setReport]     = useState("");
  const [date, setDate]         = useState("");
  const [location, setLocation] = useState("");
  const [value, setValue]       = useState("");
  const [currency, setCurrency]  = useState("USD");
  const [copied, setCopied]     = useState(false);

  const isLoading = !!loading;
  const canSubmit =
    report.trim().length >= 50 &&
    date.trim() &&
    location.trim() &&
    value.trim();

  function copyClaimId() {
    navigator.clipboard.writeText(claimId).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function handleSubmit() {
    if (!canSubmit) return;
    onSubmit(report.trim(), date.trim(), location.trim(), currency + " " + value.trim());
  }

  return (
    <div className="screen fadeIn">

      {/* ── Claim ID banner — shown from Stage 1 onwards ─── */}
      <div className="claim-id-banner">
        <div>
          <div className="claim-id-label">Claim ID — Save This</div>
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
              i === 0
                ? "stage-step--active"
                : ""
            }`}
          >
            <div
              className={`stage-dot ${
                i === 0 ? "stage-dot--active" : ""
              }`}
            >
              {i + 1}
            </div>
            <div
              className={`stage-name ${
                i === 0 ? "stage-name--active" : ""
              }`}
            >
              {name}
            </div>
          </div>
        ))}
      </div>

      <h2 className="screen-title">Incident Report</h2>
      <p className="screen-sub">
        {CLAIM_TYPE_LABELS[claimType]} · Stage 1 of 4. Describe exactly
        what happened. Be specific — the AI adjuster will read this verbatim.
      </p>

      {/* ── Incident date + location ──────────────────────── */}
      <div className="fields-row">
        <div className="field-group">
          <label className="field-label">
            Incident Date <span className="field-label-required">*</span>
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            disabled={isLoading}
            max={new Date().toISOString().split("T")[0]}
          />
        </div>

        <div className="field-group">
          <label className="field-label">
            Location <span className="field-label-required">*</span>
          </label>
          <input
            type="text"
            placeholder="City, address, or description..."
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            disabled={isLoading}
            maxLength={120}
          />
        </div>
      </div>

      {/* ── Estimated value ───────────────────────────────── */}
      <div className="field-group">
        <label className="field-label">
          Estimated Claim Value <span className="field-label-required">*</span>
        </label>
        <div style={{ display: "flex", gap: "8px", alignItems: "stretch" }}>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            disabled={isLoading}
            style={{
              width: "auto",
              flexShrink: 0,
              fontFamily: "var(--font-mono)",
              fontWeight: 700,
              fontSize: "14px",
              letterSpacing: "0.04em",
              background: "var(--surface-2)",
              border: "1.5px solid var(--border-mid)",
              borderRadius: "var(--radius-md)",
              padding: "10px 12px",
              color: "var(--text-primary)",
              cursor: "pointer",
              appearance: "auto",
            }}
          >
            <option value="USD">$ USD</option>
            <option value="GBP">£ GBP</option>
            <option value="EUR">€ EUR</option>
            <option value="NGN">₦ NGN</option>
          </select>
          <input
            type="number"
            placeholder="0.00"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            disabled={isLoading}
            min="0"
            style={{ flex: 1, margin: 0 }}
          />
        </div>
        <span className="field-hint">
          Select your currency and enter the amount. This figure will be tested for plausibility by the AI.
        </span>
      </div>

      {/* ── Incident report textarea ──────────────────────── */}
      <div className="field-group">
        <label className="field-label">
          Incident Description <span className="field-label-required">*</span>
        </label>
        <textarea
          placeholder={REPORT_PLACEHOLDERS[claimType]}
          value={report}
          onChange={(e) => setReport(e.target.value)}
          disabled={isLoading}
          maxLength={2000}
          style={{ minHeight: "160px" }}
        />
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span className="field-hint">
            Minimum 50 characters. More detail helps the AI generate better questions.
          </span>
          <span
            className="field-char-count"
            style={{
              color: report.length < 50 ? "var(--deny)" : "var(--text-muted)",
            }}
          >
            {report.length}/2000
          </span>
        </div>
      </div>

      {/* ── Honesty notice ────────────────────────────────── */}
      <div className="notice notice--warning">
        <span className="notice-icon">⚠️</span>
        <span>
          This account is submitted under attestation. The AI will cross-reference
          your description against your evidence and follow-up answers.
          Inconsistencies will be flagged.
        </span>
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
          "Save Incident Report →"
        )}
      </button>

      {!canSubmit && !isLoading && (
        <p className="hint-text">
          {report.trim().length < 50
            ? `Incident description needs at least 50 characters (${report.trim().length} so far)`
            : "Complete all fields to continue"}
        </p>
      )}

    </div>
  );
}
