# Privacy, security and safety requirements

## Data inventory
| Data | iOS | Web | Transmission |
|---|---|---|---|
| Waiting thoughts, next step, revisit and status | encrypted device DB until deleted | tab memory only | none |
| Explicitly saved paired ratings, experience and time | encrypted device DB until wipe | tab memory only | none |
| Settings / 18+ attestation | encrypted device DB | tab memory | none |
| Mood, perspective drafts, unsaved rating | volatile memory only | volatile memory only | none |
| Logs/crashes | sanitized local dev logs; no SDK | none beyond host standard access logs | no app data |

External links are user-initiated; public static website hosting may process standard request metadata (IP/user agent). No claim that the internet is anonymous. Audit SDK/network behavior, host logs/retention, App Store disclosures against actual binary. Never call app storage end-to-end encrypted: there is no sync. Device compromise, unlocked access and screenshots are outside encryption-at-rest guarantees. No user text in analytics, log, crash report, URL, clipboard (unless OS user explicitly copies), notification or screenshot in test fixtures. No AI/remote analysis. No third-party fonts or tracking pixels.

## Threat model and controls
- Lost/locked device: SQLCipher, random key in device-only Keychain, file protection and backup exclusion for database/sidecars; verify actual binary. No hardcoded keys or fallback. No cross-device restoration guarantee.
- Stale key, DB corruption or locked keychain: fail closed; retry after unlock or confirmed reset; never overwrite existing encrypted DB automatically. Key creation and DB initialization serialized. Close connection on background if supported without corrupting transaction; at least obscure content and clear drafts. Reopen with validated key on foreground. Ensure no plaintext database ever exists.
- App switcher: cover private UI before snapshot via native lifecycle or verified plugin; test on physical device. OS screenshots/user screen recordings not guaranteed preventable; disclose.
- SQL injection/XSS: bound parameters, plain text rendering, input length limits; web CSP and no inline/eval-dependent scripts beyond framework requirements (use hashed/nonced assets or documented narrowly scoped exceptions); no external scripts; no secrets in frontend.
- Wipe: pause operations, clear drafts and in-memory caches, close DB, delete DB + WAL/SHM/journal + key using supported native APIs, verify absence, initialize new key/db only after success or on next startup. Maintain non-sensitive wipe-pending marker outside DB if needed, finish on relaunch before opening data. If deletion partially fails, block access and show retry. Individual deletion removes logical row; do not promise forensic erasure of backups/flash; consider SQLCipher secure_delete after testing. Device-only key may survive uninstall; when no DB exists rotate stale key. Verify uninstall/reinstall behavior. No auto-backup of private DB.
- Web: memory only, no persistent form data/autofill where practical (autocomplete off is advisory), no sensitive query string, no service worker of private data. Clear tab state on reload; no cross-tab synchronization. Do not promise protection from browser extensions or OS memory. Check back/forward cache behavior: clear private state on pagehide and persisted pageshow; ordinary in-tab navigation may retain saved thoughts.
- Supply chain: pin lockfile, review dependencies/licensing, run vulnerability audit, secrets scan and verify builds. Protected main; no production key in CI forks. Review Apple SDK privacy manifests and required-reason APIs.

## Safety copy (US launch)
Welcome/help: “Unrush is a general wellness app, not medical care or a crisis service. It cannot diagnose, monitor, or respond to emergencies. If an activity doesn't feel right, stop or choose another.”
Help: “If you are in immediate danger or experiencing a medical emergency in the U.S., call 911. If you are experiencing a mental health or suicide crisis, call or text 988 or visit 988lifeline.org. You can also reach out to someone you trust or a qualified professional.” Outside US: local emergency number or local crisis service. Do not infer country via GPS. Support email is for technical issues, not monitored for crisis support; do not invite users to submit private reflections. In-app Help is always accessible offline; links require network. Verify current official numbers and links at launch: https://988lifeline.org/ and https://www.911.gov/. No automated risk detection or false sense of monitoring. Don't use crisis text as a reason to block deletion or trap user in exercise. No breathing retention or driving instructions; real-world invitations say only when safe.

## Privacy policy skeleton (owner/legal review required)
Identify operator/contact and effective date. Explain purpose, local data, lack of account/sync, data retention/deletion, on-device encryption limits, site host metadata if applicable, external links, 18+ audience, changes/contact and applicable rights. Do not publish placeholder contact or assert compliance without review. Bundle policy in app and host public HTTPS copy. App Store privacy label must reflect all actual collection by app and SDKs; do not automatically select “Data Not Collected” until verified. Review jurisdictional consumer-health data laws, general privacy laws and any research consent requirements; do not assume HIPAA applies or claim HIPAA/GDPR compliance. No production release until reviewed.
