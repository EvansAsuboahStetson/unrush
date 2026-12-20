# 0013 · User-directed thought export

R05, R12, R16. The owner requested export. The original data inventory described only encrypted local records. Keep the database local and make a separate file only through a deliberate user action. This exception covers copies the user saves through Files. There is no automatic transmission, backup, import, account or app-operated sync.

Offer one saved thought or one consistent snapshot of all open and handled thoughts. Use a versioned UTF-8 JSON document with drawing coordinates, status, origin and dates. Omit internal identifiers, settings, drafts, session data and ratings. Require confirmation after explaining that the copy is unencrypted, that a chosen provider can sync it, and that wiping Unrush cannot delete it.

Use the iOS folder picker and write only after a destination is chosen. Do not stage plaintext in the app, log file contents or paths, or retain a folder bookmark. Cancelling must leave the database unchanged. Test only with synthetic records.
