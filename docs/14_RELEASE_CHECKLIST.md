# Owner and agent release checklist

## Owner prerequisites (not required for local code)
- [ ] Final name, trademark/domain availability and bundle IDs checked.
- [ ] Legal operator, contact, privacy/support URLs and launch jurisdiction selected.
- [ ] Psychology reviewer approves content version; record actual review.
- [ ] Apple Developer and Expo accounts authorized; signing, export compliance and budget approved.
- [ ] Device/tester access and research consent approved as applicable.

## iOS candidate
- [ ] All R01–R14 and R16–R20 traced to verified tests (R15 reserved web).
- [ ] Actual iPhone verification: SQLCipher, backup exclusion, app-switcher cover, wipe/reinstall, lock, no outbound user data.
- [ ] VoiceOver/Dynamic Type, contrast and Reduce Motion manually checked.
- [ ] The other side on each supported iPhone ([ADR 0013](adr/0013-the-other-side.md)): face-down detection on a table, bed and cushion; display off with the app active; rain, haptics and ending signal with the screen off; lock, call and Control Center restore auto-lock; 5-minute power use.
- [ ] Content review and actual privacy policy complete; Apple guidelines current.
- [ ] No P0/P1; stage and prod identities tested; candidate evidence recorded.
- [ ] Owner accepts iOS RC and authorizes next phase; distribution/public submission separately approved.

## Web candidate
- [ ] iOS RC accepted; web implementation approved.
- [ ] No data in browser storage or outbound traffic; reload/back cache behavior verified.
- [ ] Responsive, keyboard, screen-reader and browser tests passed; iOS regression passed.
- [ ] HTTPS, headers, routing, policy and separated origins verified; rollback documented.
- [ ] Owner approves public web deployment.

## Handoff report template
Commit SHA / version / actual toolchain / tested devices and browsers / build commands / actual outputs / passed tests and evidence / blocked checks / known issues / decisions and ADRs / provider cost and accounts (no secrets) / remaining owner actions / rollback procedure. Mark each item verified, failed, not run or not applicable. Do not mark a planned test as passed.
