# 0015 · A single rain gesture

Extend ADR 0014 with selected elements of the Cursor experiment. Keep the native gesture and the finite playback path across screen lock. The timer uses elapsed time, including screen lock, and defaults to 90 seconds. Offer one, three and five minutes behind optional controls. Avoid an indefinite background loop or keeping the phone awake. Restore a pending lift on the first clearly upright sample after unlock. Never infer a lift from elapsed time alone.

Use in-memory drafts only. Choosing a paper boat here releases the thought without saving or scheduling a return. Discard text at release, dismissal, loss of focus or inactivity. Haptics require opt-in and run only in foreground. A brief water and birdsong ending is part of opt-in sound. Show wet glass only with motion enabled. Keep Help, Exit and the button path.

### Haptics during interruptions

The screen inherits Gentle haptics on entry. A local change lasts for this visit, including a trip to Help. Help ends the current rain and returns to a fresh lake. Exit discards the local choice. The app-wide background reset in ADR 0005 still applies to future visits.

When iOS makes Unrush inactive, including at screen lock, cancel pending taps while preserving the choice. Never play haptics while locked or replay missed taps. If rain is still running on return, resume manual rain taps immediately. For a gesture start, wait for a face-down reading so lifting while locked can clear the lake without an extra tap. Sound and draft rules remain unchanged.
