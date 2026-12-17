# ADR 0002 · Encrypted storage lifecycle

Use one new SQLCipher connection per active app lifecycle. The repository serializes reads, writes, migration, suspension and wipe on that connection. Expo SQLite's exclusive-transaction helper opens a second connection without the installed cipher key, so migrations instead use explicit transactions on the serialized keyed connection.

The database and its sidecars share a dedicated excluded and protected directory under Application Support. A separate non-sensitive marker survives deletion of that directory and prevents reopening after partial wipe. The key is in variant-specific SecureStore, available only when unlocked and bound to the device. A fresh database rotates a stale key. Existing files without a usable key remain inaccessible until explicit reset. A backing file is never replaced by a plaintext database.
