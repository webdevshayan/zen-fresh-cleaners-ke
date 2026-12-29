export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS zones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  same_day INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS areas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  zone_id INTEGER NOT NULL REFERENCES zones(id),
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS services (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  unit_type TEXT NOT NULL DEFAULT 'rooms',
  active INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS rate_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  service_id INTEGER NOT NULL REFERENCES services(id),
  size_band TEXT NOT NULL,
  low_kes INTEGER NOT NULL,
  high_kes INTEGER NOT NULL,
  UNIQUE(service_id, size_band)
);

CREATE TABLE IF NOT EXISTS addons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  service_id INTEGER REFERENCES services(id),
  name TEXT NOT NULL,
  price_low_kes INTEGER NOT NULL DEFAULT 0,
  price_high_kes INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS clients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  alt_phone TEXT,
  email TEXT,
  default_area_id INTEGER REFERENCES areas(id),
  address TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  whatsapp_opt_in INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS quotes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ref TEXT NOT NULL UNIQUE,
  client_id INTEGER REFERENCES clients(id),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  service_id INTEGER NOT NULL REFERENCES services(id),
  size_band TEXT NOT NULL DEFAULT '',
  addons TEXT NOT NULL DEFAULT '[]',
  est_low_kes INTEGER,
  est_high_kes INTEGER,
  final_kes INTEGER,
  area_id INTEGER REFERENCES areas(id),
  location_text TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'form',
  status TEXT NOT NULL DEFAULT 'new',
  consent INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  decided_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_quotes_status ON quotes(status);
CREATE INDEX IF NOT EXISTS idx_quotes_phone ON quotes(phone);

CREATE TABLE IF NOT EXISTS crews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  members TEXT NOT NULL DEFAULT '[]',
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quote_id INTEGER REFERENCES quotes(id),
  client_id INTEGER NOT NULL REFERENCES clients(id),
  service_id INTEGER NOT NULL REFERENCES services(id),
  address TEXT NOT NULL DEFAULT '',
  area_id INTEGER REFERENCES areas(id),
  date TEXT NOT NULL,
  window_start TEXT NOT NULL,
  window_end TEXT NOT NULL,
  crew_id INTEGER REFERENCES crews(id),
  status TEXT NOT NULL DEFAULT 'confirmed',
  price_kes INTEGER,
  notes TEXT NOT NULL DEFAULT '',
  recurring_id INTEGER REFERENCES recurring_jobs(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(date);
CREATE INDEX IF NOT EXISTS idx_bookings_crew ON bookings(crew_id);

CREATE TABLE IF NOT EXISTS recurring_jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  service_id INTEGER NOT NULL REFERENCES services(id),
  address TEXT NOT NULL DEFAULT '',
  area_id INTEGER REFERENCES areas(id),
  cadence TEXT NOT NULL DEFAULT 'weekly',
  weekdays TEXT NOT NULL DEFAULT '[1]',
  window_start TEXT NOT NULL DEFAULT '09:00',
  window_end TEXT NOT NULL DEFAULT '12:00',
  price_kes INTEGER,
  next_date TEXT,
  crew_id INTEGER REFERENCES crews(id),
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL REFERENCES bookings(id),
  client_id INTEGER NOT NULL REFERENCES clients(id),
  amount_kes INTEGER NOT NULL,
  kind TEXT NOT NULL DEFAULT 'full',
  method TEXT NOT NULL DEFAULT 'mpesa_send',
  mpesa_ref TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'paid',
  paid_at TEXT NOT NULL DEFAULT (datetime('now')),
  receipt_sent INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  channel TEXT NOT NULL DEFAULT 'wa',
  to_phone TEXT NOT NULL,
  template TEXT NOT NULL,
  related_type TEXT NOT NULL DEFAULT '',
  related_id INTEGER,
  body TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'logged',
  sent_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL DEFAULT 'Admin',
  password_hash TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS portal_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS status_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity TEXT NOT NULL,
  entity_id INTEGER NOT NULL,
  from_status TEXT,
  to_status TEXT,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;
