# Unrush | Engineering handoff
Version 1.0 • 2026-12-17 • Specification, not implemented production software

## Mission
Build a psychology-informed intentional-living app that helps adults feel less rushed, set down unfinished thoughts, gain perspective and experience everyday life. A successful visit ends with the user returning to life, not with more screen time.

## Instructions for the owner
1. Extract the entire folder into an empty private repository or give the folder to a coding agent. Do not send only this file.
2. Give the agent the prompt in `AGENT_PROMPT.md`; repository-level instructions are in `AGENTS.md`.
3. Review the proposed decisions in `docs/00_DECISIONS.md`. The agent can build locally with placeholders, but must not register accounts, incur charges, publish, or use live user data without permission.
4. Build iOS first; pass the iOS gates before starting the web product. A minimal public privacy/support page is permitted earlier for App Store review.

## Reading order
- `AGENTS.md` and `docs/01_CONSTITUTION.md` — non-negotiable operating rules.
- `docs/02_PRODUCT_REQUIREMENTS.md` — canonical MVP scope and requirement IDs.
- `docs/03_UX_AND_COPY.md`, `docs/04_DESIGN_SYSTEM.md`, `content/experiences.en.json` — implementation-level experience and copy.
- `docs/05_PSYCHOLOGY_RESEARCH.md` — evidence and limits; content review required.
- `docs/06_ARCHITECTURE.md`, `docs/07_DATA_AND_CONTRACTS.md`, `contracts/domain.ts` — code boundaries and data contract.
- `docs/08_PRIVACY_SAFETY.md`, `docs/09_TESTING.md`, `docs/10_RELEASE_AND_ENVIRONMENTS.md` — quality, safety, deployment.
- `plans/01_IOS_IMPLEMENTATION.md`, `plans/02_WEB_IMPLEMENTATION.md` — ordered build tasks.
- `docs/11_VALIDATION_AND_METRICS.md`, `docs/12_FUTURE_ROADMAP.md`, `docs/13_COMPETITIVE_POSITIONING.md` — future research and business.
- `docs/14_RELEASE_CHECKLIST.md`, `docs/TRACEABILITY.md` — owner approval gates and planned requirement/test mapping.
- `reference/prototype/` — original browser concept, NOT production code. Never copy its unencrypted localStorage model or simulated features into the release.

## Definition of success
A first-time adult can use the app offline, without signing up, select a feeling, receive a short optional exercise, exit anytime, and optionally report how rushed they feel. Saved iOS thoughts are encrypted, editable and deletable. No private thought leaves the device. No forced metrics, gamification or diagnoses. A separately approved web release follows with honest storage limitations.

This package makes implementation decisions for a proposed product. Clinical effectiveness, branding clearance, real-device builds, store approval and legal compliance have not been established.
