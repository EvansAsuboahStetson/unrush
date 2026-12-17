#!/bin/sh
set -eu

if [ "$#" -ne 1 ]; then
  printf '%s\n' 'Pass one local simulator UDID with Unrush Dev and a saved synthetic thought.' >&2
  exit 2
fi

container=$(xcrun simctl get_app_container "$1" com.unrush.app.dev data)
database="$container/Library/Application Support/UnrushPrivate/Database/unrush.db"

python3 - "$database" <<'PY'
import pathlib
import sqlite3
import sys

path = pathlib.Path(sys.argv[1])
if not path.is_file() or path.stat().st_size < 4096:
    raise SystemExit("Expected an initialized, nonempty database.")
with path.open("rb") as file:
    if file.read(16) == b"SQLite format 3\x00":
        raise SystemExit("Unexpected plaintext SQLite header.")
try:
    with sqlite3.connect(path.as_uri() + "?mode=ro", uri=True) as db:
        db.execute("SELECT count(*) FROM sqlite_master").fetchone()
except sqlite3.DatabaseError as error:
    if str(error) != "file is not a database":
        raise SystemExit("The unkeyed reader failed for a reason other than SQLITE_NOTADB.") from error
else:
    raise SystemExit("Unexpected readable schema without a key.")
print("Initialized database has an encrypted header and SQLite rejects an unkeyed schema read.")
PY
