"use client";
// HOLDFAST — Landing Screen v1.0
// Hero: deep navy with HOLDFAST wordmark and process steps.
// Body: name input, Start Claim, Lookup Claim, How It Works.

import { useState } from "react";

interface LandingProps {
  onStartClaim: (name: string) => void;
  onLookupClaim: () => void;
  loading: string;
  error: string;
  savedName: string;
}

export default function LandingScreen({
  onStartClaim,
  onLookupClaim,
  loading,
  error,
  savedName,
}: LandingProps) {
  const [name, setName]         = useState(savedName || "");
  const [nameLocked, setNameLocked] = useState(!!savedName);

  const isLoading = !!loading;

  function lockName() {
    if (name.trim()) {
      setNameLocked(true);
    }
  }

  function handleStart() {
    if (!name.trim()) return;
    onStartClaim(name.trim());
  }

  return (
    <div className="fadeIn">

      {/* ── Hero ─────────────────────────────────────────────── */}
      <div className="hero-section">
        <div className="hero-inner">

          <div className="hero-eyebrow">
            <span className="hero-eyebrow-dot" />
            On-Chain Claims Verification
          </div>

          <h1 className="hero-wordmark">
            HOLD
            <span className="holdfast-accent">FAST</span>
          </h1>

          <p className="hero-tagline">
            Submit your claim. We hold it to the truth.<br />
            AI reads your account. The chain remembers the verdict.
          </p>

          {/* Process steps — replaces stat chips */}
          <div className="process-steps">
            <div className="process-step">📋 Incident Report</div>
            <span className="process-arrow">→</span>
            <div className="process-step">🗂️ Evidence</div>
            <span className="process-arrow">→</span>
            <div className="process-step process-step--ai">✦ AI Questions</div>
            <span className="process-arrow">→</span>
            <div className="process-step process-step--ai">⚖️ AI Verdict</div>
          </div>

        </div>
      </div>

      {/* ── Body ─────────────────────────────────────────────── */}
      <div className="landing-body">
        <div className="landing-body-inner">

          {/* Name field */}
          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              color: "var(--text-muted)",
              marginBottom: "4px",
            }}
          >
            Your Name
          </div>

          <div className="name-input-row">
            <input
              type="text"
              placeholder="Full name for claim records..."
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setNameLocked(false);
              }}
              onKeyDown={(e) => e.key === "Enter" && lockName()}
              disabled={nameLocked || isLoading}
              maxLength={40}
            />
            {nameLocked ? (
              <button
                className="set-btn set-btn--confirmed"
                onClick={() => setNameLocked(false)}
                disabled={isLoading}
              >
                ✓ Edit
              </button>
            ) : (
              <button
                className="set-btn"
                onClick={lockName}
                disabled={!name.trim() || isLoading}
              >
                Confirm →
              </button>
            )}
          </div>

          {nameLocked && (
            <div className="name-confirm">
              ✓ Filing as <strong>{name}</strong>
            </div>
          )}

          {/* Primary CTA */}
          <button
            className="btn-primary"
            onClick={handleStart}
            disabled={isLoading || !name.trim()}
            style={{ marginTop: "4px" }}
          >
            {loading === "Opening case file..." ? (
              <span className="btn-loading">
                <span className="spinner" />
                Opening case file...
              </span>
            ) : (
              "Submit a Claim →"
            )}
          </button>

          {/* Secondary — lookup */}
          <button
            className="btn-outline"
            onClick={onLookupClaim}
            disabled={isLoading}
          >
            🔍 Look Up an Existing Claim
          </button>

          {error && <p className="error-text">⚠ {error}</p>}

          {/* How it works */}
          <div className="how-it-works" style={{ marginTop: "8px" }}>
            <div className="how-it-works-title">How HOLDFAST works</div>

            {[
              ["📋", "Stage 1", "Describe what happened — date, location, estimated value."],
              ["🗂️", "Stage 2", "Describe your supporting evidence and any third parties."],
              ["✦",  "AI reads your account", "The AI adjuster generates 4 targeted questions specific to your claim."],
              ["💬", "Stage 3", "Answer the questions. Your answers are stored on-chain permanently."],
              ["⚖️", "AI renders verdict", "The AI analyses all four stages for consistency and issues a credibility score and verdict."],
              ["🔗", "On-chain forever", "Your Claim ID retrieves the full case file at any time. No account needed."],
            ].map(([icon, title, desc]) => (
              <div key={title} className="how-it-works-step">
                <span className="how-it-works-step-icon">{icon}</span>
                <div>
                  <span
                    style={{
                      fontWeight: 600,
                      color: "var(--text-primary)",
                      fontSize: "13px",
                    }}
                  >
                    {title}
                    {" — "}
                  </span>
                  <span style={{ fontSize: "13px" }}>{desc}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Why it matters — the fraud-prevention pitch */}
          <div
            className="card--inset"
            style={{
              borderLeft: "3px solid var(--navy)",
              padding: "16px 18px",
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
                marginBottom: "8px",
              }}
            >
              Why on-chain verification matters
            </div>
            <p
              style={{
                fontSize: "13px",
                color: "var(--text-secondary)",
                lineHeight: 1.7,
              }}
            >
              Insurance fraud costs the industry an estimated{" "}
              <strong style={{ color: "var(--text-primary)" }}>$80 billion annually</strong>
              {" "}in the US alone. HOLDFAST doesn't replace your insurer — it gives adjusters a
              tamper-proof, AI-analysed case file before human review even begins.
              Your account is tested for internal consistency across four stages.
              Every submission is permanent. Every verdict is on-chain.
            </p>
          </div>

          {/* Claim ID notice */}
          <div className="notice notice--info">
            <span className="notice-icon">💡</span>
            <span>
              You'll receive a <strong>6-character Claim ID</strong> the moment you
              select your claim type. Save it — you can resume or check your claim
              from any device, any time, with no login required.
            </span>
          </div>

        </div>
      </div>
    </div>
  );
}
