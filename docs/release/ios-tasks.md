# iOS implementation checklist

Follow [the iOS plan](../../plans/01_IOS_IMPLEMENTATION.md) in this order. Checked items have a local implementation and host tests. Platform evidence and acceptance are tracked separately in the [release report](ios-rc.md).

1. [x] Foundation, isolated configuration and CI
2. [x] Pure domain and bundled content validation
3. [x] SQLCipher repository, device-only key and recoverable wipe
4. [x] Accessible shell, adult attestation, Home and Help
5. [x] The Shore saved thought editor, list and detail
6. [x] Optional check-in and Perspective
7. [x] Life in Slow Motion and timer lifecycle
8. [x] Enough and optional in-moment ratings (no longer saved; see [ADR 0010](../adr/0010-the-return.md))
9. [x] Settings and native privacy controls
10. [ ] Verify physical-device privacy and accessibility, obtain review and owner acceptance, then authorize phase 2

The web plan remains gated on the final item.

### Living shore release blockers

- [ ] Review draft 19 and privacy disclosures for local optional reminders, the shoreline, generic postcard and widget marker before release.
- [ ] On hardware test auto-lock through long playback, muted and interrupted sessions, VoiceOver, large type, reduced motion, haptics and battery.
- [ ] Verify denied and granted notifications, cancellation on edit, deletion and wipe. Verify that only selected postcard fields leave the app and the private lake draft stays out.
- [ ] Verify signed widget embedding and App Group access, marker cleanup, tap routing, Action Button and Back Tap.

### Postcard release checks

- [ ] Review draft 19 copy, timing disclosures, temporary files and privacy policy. Check metadata in representative received images and clips.
- [ ] On iPhone check both ratios, both sides, Reduce Motion, VoiceOver, large text, signature, background clearing, cancellation, interrupted encoding and share-sheet destinations with synthetic cards only.
