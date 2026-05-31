# HOLDFAST — On-Chain Insurance Claims Verification Protocol
# v1.0.0
# { "Depends": "py-genlayer:1jb45aa8ynh2a9c9xn3b7qqh8sm5q93hwfp7jqmwsfhh8jpz09h6" }

import genlayer.gl as gl
from genlayer import TreeMap, u256
import json

# ----------------------------------------------------------------
# Claim type fallback questions — used if first AI call fails
# Specific to each claim type so fallback is still useful, not generic
# ----------------------------------------------------------------

FALLBACK_QUESTIONS = {
    "AUTO": [
        "Can you describe the exact sequence of events immediately before the collision, including your speed and the other vehicle's behaviour?",
        "Were there any traffic signals, road markings, or signage at or near the incident location?",
        "Have you obtained a police incident report number, and if so, what is it?",
        "Did you or any other party involved receive medical attention at the scene or shortly after?"
    ],
    "PROPERTY": [
        "Can you describe the exact condition of the property the day before the incident occurred?",
        "Were there any prior incidents of damage, repair, or insurance claims on this property in the last five years?",
        "Who had access to the property at the time of the incident, and can any of them verify your account?",
        "Have you made any recent modifications or renovations to the property, and if so, when were they completed?"
    ],
    "TRAVEL": [
        "Can you provide the exact booking reference and airline or carrier name for the affected journey?",
        "Did you receive any written confirmation or documentation from the carrier acknowledging the disruption?",
        "Were there other passengers on the same booking who were also affected?",
        "Had you purchased any travel insurance or protection separately through your bank or credit card provider?"
    ],
    "DEVICE": [
        "Can you provide the device's serial number, IMEI, or any other unique identifier?",
        "Where was the device purchased, and do you still have the original receipt or proof of purchase?",
        "Can you describe exactly where the device was and what you were doing when the damage or theft occurred?",
        "Have you made any previous insurance claims for this device or a similar device in the last three years?"
    ],
    "LIABILITY": [
        "Can you describe exactly how the third party sustained their injury or damage, and where you were at the time?",
        "Were there any witnesses present who can independently corroborate your account of the incident?",
        "Has the third party filed a formal complaint or initiated legal proceedings against you?",
        "Did you take any photographs or video at the scene, and if so, can you describe what they show?"
    ],
    "MEDICAL": [
        "Can you provide the name and registration number of the medical professional who diagnosed or treated you?",
        "Had you experienced any symptoms, conditions, or treatments related to this claim before the policy start date?",
        "Were the treatment costs incurred at a facility that accepts your insurance, or were they out-of-network?",
        "Do you have itemised receipts or medical invoices for every expense included in your claim amount?"
    ]
}

# ----------------------------------------------------------------
# Contract
# ----------------------------------------------------------------

class Holdfast(gl.Contract):

    claim_count: u256
    recent_count: u256
    claims: TreeMap[str, str]
    claimant_stats: TreeMap[str, str]
    recent_claim_ids: TreeMap[u256, str]

    def __init__(self):
        self.claim_count = u256(0)
        self.recent_count = u256(0)

    # ----------------------------------------------------------------
    # Storage helpers — follow build guide exactly
    # ----------------------------------------------------------------

    def _read_claim(self, claim_id: str) -> dict:
        return json.loads(self.claims[claim_id])

    def _write_claim(self, claim_id: str, claim_data: dict) -> None:
        self.claims[claim_id] = json.dumps(claim_data)

    def _read_stats(self, address: str) -> dict:
        stats_json = self.claimant_stats.get(address)
        if stats_json is None:
            return {
                "claims_submitted": 0,
                "consistent_claims": 0,
                "review_claims": 0,
                "contradictory_claims": 0,
                "display_name": ""
            }
        return json.loads(stats_json)

    def _write_stats(self, address: str, stats: dict) -> None:
        self.claimant_stats[address] = json.dumps(stats)

    def _make_claim_id(self) -> str:
        # Deterministic 6-char ID — no random module, mirrors NYP _make_room_code exactly
        self.claim_count = u256(int(self.claim_count) + 1)
        n = int(self.claim_count) * 1009 + int(self.recent_count) * 97 + 17
        chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
        code = ""
        for _ in range(6):
            code = code + chars[n % len(chars)]
            n = n // len(chars)
        return code

    # ----------------------------------------------------------------
    # Public write methods
    # ----------------------------------------------------------------

    @gl.public.write
    def create_claim(self, claimant_address: str, claimant_name: str, claim_type: str) -> str:
        """
        Stage 0 — claimant identifies themselves and selects claim type.
        Returns the claim ID. Frontend stores this immediately.
        """
        valid_types = ["AUTO", "PROPERTY", "TRAVEL", "DEVICE", "LIABILITY", "MEDICAL"]
        if claim_type not in valid_types:
            claim_type = "AUTO"

        claim_id = self._make_claim_id()

        claim_data = {
            "claim_id": claim_id,
            "claimant_address": claimant_address,
            "claimant_name": claimant_name,
            "claim_type": claim_type,
            "status": "submitted",
            "created_at": int(self.claim_count),

            # Stage 1 — filled by submit_incident_report
            "incident_report": "",
            "incident_date": "",
            "incident_location": "",
            "estimated_value": "",

            # Stage 2 — filled by submit_evidence
            "evidence_description": "",
            "third_party_involved": False,
            "third_party_name": "",

            # Stage 3 — questions populated by generate_questions AI call
            # answers populated by submit_answers
            "questions": [],
            "answers": {},

            # Stage 4 — populated by calculate_verdict AI call
            "verdict": {}
        }

        self._write_claim(claim_id, claim_data)

        # Initialise stats entry so address is registered
        stats = self._read_stats(claimant_address)
        stats["display_name"] = claimant_name
        self._write_stats(claimant_address, stats)

        return claim_id

    @gl.public.write
    def submit_incident_report(
        self,
        claim_id: str,
        incident_report: str,
        incident_date: str,
        incident_location: str,
        estimated_value: str
    ) -> None:
        """
        Stage 1 — claimant describes what happened.
        Advances status: submitted → evidence
        """
        claim = self._read_claim(claim_id)

        # Gate: only process if at the right stage
        if claim["status"] != "submitted":
            return

        # Basic validation — all fields must have content
        if not incident_report.strip():
            return
        if not incident_date.strip():
            return
        if not incident_location.strip():
            return
        if not estimated_value.strip():
            return

        claim["incident_report"] = incident_report.strip()
        claim["incident_date"] = incident_date.strip()
        claim["incident_location"] = incident_location.strip()
        claim["estimated_value"] = estimated_value.strip()
        claim["status"] = "evidence"

        self._write_claim(claim_id, claim)

    @gl.public.write
    def submit_evidence(
        self,
        claim_id: str,
        evidence_description: str,
        third_party_involved: bool,
        third_party_name: str
    ) -> None:
        """
        Stage 2 — claimant describes their supporting evidence.
        Advances status: evidence → questioning
        Questioning triggers the first AI call from the frontend.
        """
        claim = self._read_claim(claim_id)

        if claim["status"] != "evidence":
            return

        if not evidence_description.strip():
            return

        claim["evidence_description"] = evidence_description.strip()
        claim["third_party_involved"] = third_party_involved
        claim["third_party_name"] = third_party_name.strip() if third_party_involved else ""
        claim["status"] = "questioning"

        self._write_claim(claim_id, claim)

    @gl.public.write
    def generate_questions(self, claim_id: str) -> None:
        """
        FIRST AI CALL — reads Stage 1 + Stage 2, generates 4 targeted follow-up questions.
        Called by the claimant's frontend when status === "questioning".
        Mutex on frontend prevents double-firing.
        Advances status: questioning → answering
        """
        claim = self._read_claim(claim_id)

        # Hard gate — only run if at correct stage
        if claim["status"] != "questioning":
            return

        claim_type = claim["claim_type"]
        incident_report = claim["incident_report"]
        incident_date = claim["incident_date"]
        incident_location = claim["incident_location"]
        estimated_value = claim["estimated_value"]
        evidence_description = claim["evidence_description"]
        third_party = claim["third_party_involved"]
        third_party_name = claim["third_party_name"]

        # Build third party context line
        third_party_line = ""
        if third_party and third_party_name:
            third_party_line = "\nThird party involved: Yes — " + third_party_name
        elif third_party:
            third_party_line = "\nThird party involved: Yes"
        else:
            third_party_line = "\nThird party involved: No"

        prompt = (
            "You are a senior insurance claims adjuster with 20 years of experience detecting fraud and inconsistency. "
            "A claimant has submitted a " + claim_type + " insurance claim. "
            "Read their incident report and evidence description carefully. "
            "Generate exactly 4 follow-up questions that are SPECIFIC to what this claimant actually wrote. "
            "Your questions must probe: timeline gaps, vague language, implausible details, "
            "missing evidence, or anything that a fraudulent account would struggle to answer consistently. "
            "Do NOT ask generic questions. Every question must reference something specific from their account.\n\n"
            "CLAIM TYPE: " + claim_type + "\n"
            "INCIDENT DATE: " + incident_date + "\n"
            "INCIDENT LOCATION: " + incident_location + "\n"
            "ESTIMATED VALUE: " + estimated_value + "\n"
            "THIRD PARTY: " + third_party_line + "\n\n"
            "INCIDENT REPORT (claimant's own words):\n" + incident_report + "\n\n"
            "EVIDENCE DESCRIBED:\n" + evidence_description + "\n\n"
            "Return ONLY a JSON object starting with { and ending with }. No markdown. No preamble. "
            'Format: {"questions": ["question 1 text", "question 2 text", "question 3 text", "question 4 text"]}'
        )

        def generate():
            return gl.nondet.exec_prompt(prompt)

        result_raw = gl.eq_principle.prompt_non_comparative(
            generate,
            task="generate 4 targeted follow-up questions for an insurance claim based on the claimant's specific account, probing inconsistencies and gaps",
            criteria="valid JSON object with a questions array containing exactly 4 specific follow-up questions relevant to the claimant's account"
        )

        # Defensive parse — claim never breaks regardless of AI output
        questions = []
        try:
            start = result_raw.find("{")
            end = result_raw.rfind("}") + 1
            if start >= 0 and end > start:
                result_json = json.loads(result_raw[start:end])
                parsed_questions = result_json.get("questions", [])
                # Validate we got actual strings
                if isinstance(parsed_questions, list) and len(parsed_questions) >= 1:
                    questions = [str(q) for q in parsed_questions[:4]]
        except Exception:
            questions = []

        # If AI failed or returned insufficient questions, use claim-type-specific fallbacks
        fallbacks = FALLBACK_QUESTIONS.get(claim_type, FALLBACK_QUESTIONS["AUTO"])
        while len(questions) < 4:
            questions.append(fallbacks[len(questions)])

        claim["questions"] = questions[:4]  # always exactly 4
        claim["status"] = "answering"
        self._write_claim(claim_id, claim)

    @gl.public.write
    def submit_answers(self, claim_id: str, answers_json: str) -> None:
        """
        Stage 3 — claimant answers all 4 AI-generated questions in a single transaction.
        answers_json is a stringified dict: {"0": "...", "1": "...", "2": "...", "3": "..."}
        Passing as str is required — GenLayer ABI handles str reliably.
        Advances status: answering → judging
        Judging triggers the second AI call from the frontend.
        """
        claim = self._read_claim(claim_id)

        if claim["status"] != "answering":
            return

        # Parse the answers dict — passed as JSON string per build guide pattern
        answers = {}
        try:
            parsed = json.loads(answers_json)
            if isinstance(parsed, dict):
                # Validate keys 0-3 exist and have content
                for i in range(4):
                    key = str(i)
                    val = parsed.get(key, "").strip()
                    answers[key] = val if val else "No answer provided"
            else:
                # If parsing gave something unexpected, store empty answers
                for i in range(4):
                    answers[str(i)] = "No answer provided"
        except Exception:
            # Parse failed — store empty answers rather than breaking the claim
            for i in range(4):
                answers[str(i)] = "No answer provided"

        claim["answers"] = answers
        claim["status"] = "judging"
        self._write_claim(claim_id, claim)

    @gl.public.write
    def calculate_verdict(self, claim_id: str) -> None:
        """
        SECOND AI CALL — reads the complete claim record across all 4 stages.
        Analyses for internal consistency, contradiction, and credibility.
        Produces: verdict (CONSISTENT / REVIEW / CONTRADICTORY), credibility_score,
                  reasoning, flags, recommendation (APPROVE / REVIEW / DENY).
        Advances status: judging → completed
        """
        claim = self._read_claim(claim_id)

        if claim["status"] != "judging":
            return

        claim_type = claim["claim_type"]
        incident_report = claim["incident_report"]
        incident_date = claim["incident_date"]
        incident_location = claim["incident_location"]
        estimated_value = claim["estimated_value"]
        evidence_description = claim["evidence_description"]
        third_party_involved = claim["third_party_involved"]
        third_party_name = claim["third_party_name"]
        questions = claim.get("questions", [])
        answers = claim.get("answers", {})

        # Build Q&A section
        qa_lines = []
        for i, q in enumerate(questions):
            answer = answers.get(str(i), "No answer provided")
            qa_lines.append("Q" + str(i + 1) + ": " + q)
            qa_lines.append("A" + str(i + 1) + ": " + answer)
        qa_text = "\n".join(qa_lines)

        # Third party line
        if third_party_involved and third_party_name:
            tp_line = "Yes — " + third_party_name
        elif third_party_involved:
            tp_line = "Yes (name not provided)"
        else:
            tp_line = "No"

        prompt = (
            "You are a senior insurance fraud analyst with 20 years of experience. "
            "Analyse this " + claim_type + " insurance claim for internal consistency across all stages. "
            "You are looking for: direct contradictions between stages, implausible timeline or value claims, "
            "vague or evasive answers to targeted questions, evidence that does not match the incident described, "
            "and any details that change or shift between the initial report and follow-up answers.\n\n"
            "CLAIM TYPE: " + claim_type + "\n"
            "INCIDENT DATE: " + incident_date + "\n"
            "INCIDENT LOCATION: " + incident_location + "\n"
            "ESTIMATED VALUE: " + estimated_value + "\n"
            "THIRD PARTY INVOLVED: " + tp_line + "\n\n"
            "STAGE 1 — INCIDENT REPORT:\n" + incident_report + "\n\n"
            "STAGE 2 — EVIDENCE DESCRIBED:\n" + evidence_description + "\n\n"
            "STAGE 3 — FOLLOW-UP Q&A:\n" + qa_text + "\n\n"
            "Based on your analysis, render one of these verdicts:\n"
            "CONSISTENT — account is internally coherent, evidence aligns with incident, no material contradictions\n"
            "REVIEW — some gaps or inconsistencies detected, claim warrants human adjuster review before any decision\n"
            "CONTRADICTORY — statements materially contradict each other across stages, account does not hold\n\n"
            "Assign a credibility score from 0 to 100. 100 = fully consistent, verifiable, no red flags. "
            "0 = multiple direct contradictions, implausible account.\n\n"
            "Return ONLY a JSON object starting with { and ending with }. No markdown. No preamble.\n"
            'Format: {"verdict": "CONSISTENT", "credibility_score": 85, '
            '"reasoning": "2-3 sentence explanation of your verdict referencing specific details from the claim", '
            '"flags": ["specific inconsistency or gap found", "another flag if applicable"], '
            '"recommendation": "APPROVE"}\n'
            "verdict must be one of: CONSISTENT, REVIEW, CONTRADICTORY\n"
            "recommendation must be one of: APPROVE, REVIEW, DENY\n"
            "flags should be an empty array [] if no inconsistencies found\n"
            "CONSISTENT maps to APPROVE, REVIEW maps to REVIEW, CONTRADICTORY maps to DENY"
        )

        def generate():
            return gl.nondet.exec_prompt(prompt)

        result_raw = gl.eq_principle.prompt_non_comparative(
            generate,
            task="analyse an insurance claim for internal consistency across 4 stages and render a credibility verdict with score and reasoning",
            criteria="valid JSON with verdict (CONSISTENT/REVIEW/CONTRADICTORY), credibility_score (0-100), reasoning string, flags array, and recommendation (APPROVE/REVIEW/DENY)"
        )

        # Defensive parse — always provide a valid fallback
        verdict_data = {}
        try:
            start = result_raw.find("{")
            end = result_raw.rfind("}") + 1
            if start >= 0 and end > start:
                parsed = json.loads(result_raw[start:end])

                # Validate and sanitise each field
                verdict_val = parsed.get("verdict", "REVIEW")
                if verdict_val not in ["CONSISTENT", "REVIEW", "CONTRADICTORY"]:
                    verdict_val = "REVIEW"

                rec_val = parsed.get("recommendation", "REVIEW")
                if rec_val not in ["APPROVE", "REVIEW", "DENY"]:
                    rec_val = "REVIEW"

                score = parsed.get("credibility_score", 50)
                try:
                    score = int(score)
                    if score < 0:
                        score = 0
                    if score > 100:
                        score = 100
                except Exception:
                    score = 50

                flags = parsed.get("flags", [])
                if not isinstance(flags, list):
                    flags = []
                flags = [str(f) for f in flags if f]

                reasoning = str(parsed.get("reasoning", "Analysis completed. Manual review recommended."))

                verdict_data = {
                    "verdict": verdict_val,
                    "credibility_score": score,
                    "reasoning": reasoning,
                    "flags": flags,
                    "recommendation": rec_val
                }
        except Exception:
            verdict_data = {}

        # Fallback if parsing failed entirely
        if not verdict_data:
            verdict_data = {
                "verdict": "REVIEW",
                "credibility_score": 50,
                "reasoning": "Automated analysis could not be completed at this time. This claim has been flagged for manual adjuster review.",
                "flags": [],
                "recommendation": "REVIEW"
            }

        claim["verdict"] = verdict_data
        claim["status"] = "completed"
        self._write_claim(claim_id, claim)

        # Update claimant stats
        stats = self._read_stats(claim["claimant_address"])
        stats["claims_submitted"] = stats.get("claims_submitted", 0) + 1
        stats["display_name"] = claim["claimant_name"]

        final_verdict = verdict_data.get("verdict", "REVIEW")
        if final_verdict == "CONSISTENT":
            stats["consistent_claims"] = stats.get("consistent_claims", 0) + 1
        elif final_verdict == "REVIEW":
            stats["review_claims"] = stats.get("review_claims", 0) + 1
        elif final_verdict == "CONTRADICTORY":
            stats["contradictory_claims"] = stats.get("contradictory_claims", 0) + 1

        self._write_stats(claim["claimant_address"], stats)

        # Store in recent claims index for debugging
        idx = int(self.recent_count)
        self.recent_claim_ids[u256(idx)] = claim_id
        self.recent_count = u256(idx + 1)

    @gl.public.write
    def finalize_claim(self, claim_id: str) -> None:
        # Empty pass — mirrors NYP finalize_game pattern, kept for ABI completeness
        pass

    # ----------------------------------------------------------------
    # Public view methods
    # ----------------------------------------------------------------

    @gl.public.view
    def get_claim(self, claim_id: str) -> str:
        if claim_id not in self.claims:
            return json.dumps({"error": "Claim not found"})
        return self.claims[claim_id]

    @gl.public.view
    def get_claimant_stats(self, address: str) -> str:
        stats_json = self.claimant_stats.get(address)
        if stats_json is None:
            return json.dumps({
                "claims_submitted": 0,
                "consistent_claims": 0,
                "review_claims": 0,
                "contradictory_claims": 0,
                "display_name": ""
            })
        return stats_json

    @gl.public.view
    def get_recent_claims(self) -> str:
        """
        Returns last 20 completed claims — for debugging only, not shown in UI.
        Mirrors NYP get_recent_games pattern exactly.
        """
        recent = []
        total = int(self.recent_count)
        start = max(0, total - 20)
        for i in range(start, total):
            cid = self.recent_claim_ids.get(u256(i))
            if cid is None:
                continue
            claim_json = self.claims.get(cid)
            if claim_json is None:
                continue
            claim = json.loads(claim_json)
            verdict = claim.get("verdict", {})
            recent.append({
                "claim_id": cid,
                "claim_type": claim.get("claim_type", ""),
                "claimant_name": claim.get("claimant_name", ""),
                "status": claim.get("status", ""),
                "verdict": verdict.get("verdict", "") if verdict else "",
                "credibility_score": verdict.get("credibility_score", 0) if verdict else 0
            })
        return json.dumps(recent)
