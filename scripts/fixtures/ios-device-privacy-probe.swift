// Append to the generated UnrushDev AppDelegate only for a local diagnostic build.
// Never include in a distributed build. Reports fixed labels and does not return key values.
import Security
import SQLite3

private enum UnrushDevicePrivacyProbe {
  static func run() {
    guard Bundle.main.bundleIdentifier == "com.unrush.app.dev" else { return }
    report("started", "yes")

    let keychain = keychainStatus()
    report("keychain", keychain)

    let files = FileManager.default
    guard let support = try? files.url(for: .applicationSupportDirectory, in: .userDomainMask,
                                       appropriateFor: nil, create: false) else {
      report("directory", "absent-or-unavailable")
      report("complete", "yes")
      return
    }

    let root = support.appendingPathComponent("UnrushPrivate", isDirectory: true)
    let directory = root.appendingPathComponent("Database", isDirectory: true)
    let db = directory.appendingPathComponent("unrush.db")
    report("wipe-marker-present", yesNo(files.fileExists(atPath: root.appendingPathComponent("wipe-pending").path)))

    if let entries = try? files.contentsOfDirectory(at: directory, includingPropertiesForKeys: nil) {
      report("directory", "present")
      report("database-present", yesNo(entries.contains { $0.lastPathComponent == "unrush.db" }))
      report("sidecars-present", yesNo(entries.contains { ["unrush.db-journal", "unrush.db-wal", "unrush.db-shm"].contains($0.lastPathComponent) }))
      report("complete-file-protection", yesNo(([root, directory] + entries).allSatisfy { url in
        let attributes = try? files.attributesOfItem(atPath: url.path)
        return attributes?[.protectionKey] as? String == FileProtectionType.complete.rawValue ||
          attributes?[.protectionKey] as? FileProtectionType == .complete
      }))
      report("backup-exclusion-attribute", yesNo(([root, directory] + entries).allSatisfy { url in
        (try? url.resourceValues(forKeys: [.isExcludedFromBackupKey]))?.isExcludedFromBackup == true
      }))
      if files.fileExists(atPath: db.path) {
        report("unkeyed-schema", unkeyedSchemaStatus(db))
      }
    } else {
      report("directory", files.fileExists(atPath: directory.path) ? "unavailable" : "absent")
    }
    report("complete", "yes")
  }

  private static func keychainStatus() -> String {
    let account = Data("database-key".utf8)
    let query: [String: Any] = [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrService as String: "com.unrush.app.dev.unrush.database:no-auth",
      kSecAttrGeneric as String: account,
      kSecAttrAccount as String: account,
      kSecReturnAttributes as String: true,
      kSecMatchLimit as String: kSecMatchLimitOne,
    ]
    var result: CFTypeRef?
    let status = SecItemCopyMatching(query as CFDictionary, &result)
    if status == errSecItemNotFound { return "absent" }
    if status != errSecSuccess { return "unavailable" }
    let accessibility = (result as? [String: Any])?[kSecAttrAccessible as String] as? String
    return accessibility == kSecAttrAccessibleWhenUnlockedThisDeviceOnly as String
      ? "when-unlocked-this-device-only" : "unexpected-accessibility"
  }

  private static func unkeyedSchemaStatus(_ file: URL) -> String {
    var database: OpaquePointer?
    let open = sqlite3_open_v2(file.absoluteString + "?immutable=1", &database,
                              SQLITE_OPEN_READONLY | SQLITE_OPEN_URI, nil)
    defer { sqlite3_close(database) }
    guard open == SQLITE_OK else { return "open-unavailable" }
    var statement: OpaquePointer?
    let prepare = sqlite3_prepare_v2(database, "PRAGMA schema_version", -1, &statement, nil)
    defer { sqlite3_finalize(statement) }
    let result = prepare == SQLITE_OK ? sqlite3_step(statement) : prepare
    return result == SQLITE_NOTADB ? "rejected" : result == SQLITE_ROW ? "readable" : "inconclusive"
  }

  private static func yesNo(_ value: Bool) -> String { value ? "yes" : "no" }

  private static func report(_ key: String, _ result: String) {
    FileHandle.standardOutput.write(Data("UNRUSH-PRIVACY \(key)=\(result)\n".utf8))
  }
}
