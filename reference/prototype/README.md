# Unrush — MVP concept prototype

Open `index.html` in a modern browser; no dependencies or network requests. For consistent local storage, run `python3 -m http.server 8000` in this folder and visit `http://localhost:8000`.

## Implemented
- Mood-driven recommendation with optional pre/post felt-rush rating
- Mental waiting room: add and remove local thoughts with a planned revisit window
- Perspective prompts (typed reflections are deliberately not persisted)
- Real-world savoring invitations with a start/pause timer
- End-of-day closure, optionally moving a thought into tomorrow's waiting room
- Local session counts, clear-data control, reduced-motion styling

## Boundaries
This is a mobile-first browser prototype, not a native or production app. No notifications, synchronization, authentication, social rooms, AI, analytics, payments, or encrypted storage. Local storage may be unavailable or cleared. The timer is best-effort and may be throttled in the background. Do not store sensitive information. It is a wellness experience, not treatment or emergency support. Psychology-informed content requires expert review before release; no efficacy claims are established for this app.

## Proposed production direction
Expo / React Native / TypeScript, local-first persistence with encryption and explicit deletion, optional account and cloud sync only after demand is validated. Separate staging and production application identifiers and infrastructure. Test with users before adding social features or AI.
