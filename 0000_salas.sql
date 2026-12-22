CREATE TABLE salas (
  code TEXT PRIMARY KEY NOT NULL,
  host_hash TEXT NOT NULL,
  guest_hash TEXT,
  version INTEGER NOT NULL,
  state TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX salas_expiry ON salas (expires_at);
