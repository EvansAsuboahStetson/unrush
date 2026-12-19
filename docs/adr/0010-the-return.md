# 0010 · The Return

[ADR 0011](0011-return-eligibility.md) supersedes the rating deletion, prompt and return eligibility decisions below.

The owner chose The Return as Unrush's signature feature on December 19, 2026: let people put something down and trust that they can find it again when they're ready. The app remembers what you gave it permission to hold. It never demands your attention.

Only paper boats return. Schema 3 adds `thoughts.origin` (`note` or `boat`), set when the paper boat's explicit save runs and never changed by later edits. Existing rows become notes. Keeping a boat preselects Tomorrow, and every date choice, including No date, remains available. Undated and handled boats stay in My waiting room and never appear on the lake.

Return is voluntary. ADR 0008 and R16 still hold: no notifications, badges, counts, background tasks or urgency colors. When the user opens Home, the lake shows at most one returned boat, the earliest due, as a labelled button. While dated boats are still out and none has returned, a faint light is shown, hidden from assistive technology. Home never shows a boat's words, drawing or time. After one boat is answered, the next returned boat waits until the app has been backgrounded and opened again.

Opening the boat unfolds its contents and asks “How does this feel now?” Each answer maps to existing state, and no feeling label is stored:

- *I'm ready to handle it*: the thought stays open, its date is cleared and an optional next step can be edited. The boat docks.
- *I need more time*: a new future time (Later today, Tomorrow or Pick date/time). The boat sails out again.
- *It doesn't feel as heavy anymore*: marked handled and still reopenable. The paper lifts away.
- *Let it go*: deleted only after a separate “Let it go / Keep it” confirmation. The boat sinks.

Leaving without a choice changes nothing. Reduce Motion removes the voyage animation, and VoiceOver announces the result. The first implementation animates in React Native, and native PassageView variants can replace it later.

Ratings are session-only. The check-in pre-rating and the optional post-rating remain as in-the-moment reflection, but schema 3 drops `rating_pairs` inside the migration transaction with `secure_delete` on, and there is no save action. This supersedes the rating persistence in R09, R11 and ADR 0006.
