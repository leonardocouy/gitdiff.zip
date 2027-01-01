CREATE TABLE recaps (
  slug TEXT PRIMARY KEY,
  edit_hash TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1,
  film TEXT NOT NULL CHECK (json_valid(film)),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;
