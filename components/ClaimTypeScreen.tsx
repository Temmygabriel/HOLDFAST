"use client";
// HOLDFAST — Claim Type Screen v1.0
// 2×3 grid of claim type cards. Selecting one calls create_claim
// immediately so the Claim ID is available from Stage 1 onwards.

import { useState } from "react";
import { ClaimType, CLAIM_TYPES } from "../types";

interface ClaimTypeProps {
  onSelectType: (type: ClaimType) => void;
  onBack: () => void;
  loading: string;
  error: string;
}

export default function ClaimTypeScreen({
  onSelectType,
  onBack,
  loading,
  error,
}: ClaimTypeProps) {
  const [hovered, setHovered] = useState<ClaimType | null>(null);
  const isLoading = !!loading;

  return (
    <div className="screen fadeIn">

      <button className="back-btn" onClick={onBack} disabled={isLoading}>
        ← Back
      </button>

      <h2 className="screen-title">What type of claim?</h2>
      <p className="screen-sub">
        Select the category that best fits your incident. This determines
        which questions the AI adjuster will ask.
      </p>

      <div className="claim-type-grid">
        {CLAIM_TYPES.map((ct) => {
          const isHovered = hovered === ct.type;
          return (
            <button
              key={ct.type}
              className={`claim-type-card ${isHovered ? "claim-type-card--selected" : ""}`}
              onClick={() => !isLoading && onSelectType(ct.type)}
              onMouseEnter={() => setHovered(ct.type)}
              onMouseLeave={() => setHovered(null)}
              disabled={isLoading}
              style={{
                opacity: isLoading ? 0.5 : 1,
                cursor: isLoading ? "not-allowed" : "pointer",
              }}
            >
              <span className="claim-type-icon">{ct.icon}</span>
              <div className="claim-type-name">{ct.label}</div>
              <div className="claim-type-desc">{ct.description}</div>
            </button>
          );
        })}
      </div>

      {loading && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            fontSize: "14px",
            color: "var(--text-muted)",
            justifyContent: "center",
            padding: "8px 0",
          }}
        >
          <span className="spinner spinner--dark" />
          {loading}
        </div>
      )}

      {error && <p className="error-text">⚠ {error}</p>}

      <div className="notice notice--neutral">
        <span className="notice-icon">🔒</span>
        <span>
          Your <strong>Claim ID is generated the moment you select a category</strong>.
          It is stored on-chain immediately. You can close this tab at any point
          after this screen and resume with your Claim ID.
        </span>
      </div>

    </div>
  );
}
