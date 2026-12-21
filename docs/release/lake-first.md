# One Lake release readiness

The candidate remains a local draft. See [the release checklist](../14_RELEASE_CHECKLIST.md) and [hardware protocol](ios-rc.md). Do not distribute this build.

## Verified locally

- Draft 19 passed structural validation, lint, formatting and type checking. All 175 tests passed in America/New_York and Pacific/Auckland, including migration, deletion and the solo boundary.
- The iOS 27.2 Release simulator opened The Other Side from Home, completed a silent pause without typing, visited Notice and Perspective, opened and backed out of the optional planner and reached Saved thoughts on The Shore. All 29 Maestro files passed syntax checks. The complete suite remains pending.
- The unpublished static site passed local asset and link checks plus Chrome checks at 320, 390 and 1366 px. The existing public privacy and support URLs resolved. They still require reviewed content before release.

## Blocking release

1. Obtain independent expert review of the exact draft 19 copy. Record the review and resolve findings before changing the review flag or version.
2. Confirm the operator, monitored support address and effective date. Complete the support data handling disclosure and review the in-app and website policies together. Recheck the live pages after authorized publication.
3. Run the full release suite. On an isolated test iPhone use only synthetic entries. Check app-switcher cover, lock and backup exclusion, export cancellation, deletion, wipe and reinstall. Verify no outbound user data. Check reminder permission denial and approval, generic lock-screen text and cancellation on edit, deletion and wipe.
4. Test VoiceOver, large text, Reduce Motion, physical flip and early lift, locked rain, interruptions, headphone removal, audio opt-out, battery and the signed widget. Confirm separation from Unrush Dev.
5. Run `npm run check:store` again. Record hardware evidence and obtain owner sign-off before any upload or external invitation.

## Proposed TestFlight pilot

Invite 8–12 consenting adults only after approval. Use “Pick up the blue notebook” for all writing. Never request a personal reflection, screenshot of private content or diagnostic export.

- Open Home with no instructions. Observe whether the tester finds the face-down lake within a minute. Do not require a full minute in the exercise.
- Try the button alternative, exit early and describe what happened to the temporary boat. Then save a synthetic boat, decline the reminder and locate it on The Shore.
- Ask what the tester expected to be saved, whether they could find silence and Exit, and when they felt free to put the phone down.
- Record only consented, anonymous usability observations outside the app. Pause the pilot for any unexpected disclosure, unwanted reminder, lost saved thought or inaccessible exit.
