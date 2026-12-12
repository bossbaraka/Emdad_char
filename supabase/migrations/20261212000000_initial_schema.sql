CREATE TABLE IF NOT EXISTS organizations (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL, name_ar TEXT NOT NULL,
  mission_en TEXT NOT NULL, mission_ar TEXT NOT NULL,
  vision_en TEXT NOT NULL, vision_ar TEXT NOT NULL,
  email TEXT NOT NULL, phone TEXT NOT NULL,
  address_en TEXT NOT NULL, address_ar TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sectors (
  id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL, name_ar TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS programs (
  id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE,
  title_en TEXT NOT NULL, title_ar TEXT NOT NULL,
  desc_en TEXT NOT NULL DEFAULT '', desc_ar TEXT NOT NULL DEFAULT '',
  objectives_en TEXT NOT NULL DEFAULT '', objectives_ar TEXT NOT NULL DEFAULT '',
  sector_id TEXT REFERENCES sectors(id),
  status TEXT NOT NULL DEFAULT 'DRAFT',
  published INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE,
  title_en TEXT NOT NULL, title_ar TEXT NOT NULL,
  desc_en TEXT NOT NULL DEFAULT '', desc_ar TEXT NOT NULL DEFAULT '',
  sector_id TEXT REFERENCES sectors(id),
  program_id TEXT REFERENCES programs(id),
  location TEXT NOT NULL DEFAULT 'Gaza',
  start_date TEXT, end_date TEXT,
  status TEXT NOT NULL DEFAULT 'PLANNED',
  target_beneficiaries INTEGER NOT NULL DEFAULT 0,
  budget INTEGER NOT NULL DEFAULT 0,
  raised INTEGER NOT NULL DEFAULT 0,
  spent INTEGER NOT NULL DEFAULT 0,
  verified_spent INTEGER NOT NULL DEFAULT 0,
  progress INTEGER NOT NULL DEFAULT 0,
  image_url TEXT,
  published INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS activities (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title_en TEXT NOT NULL, title_ar TEXT NOT NULL,
  desc_en TEXT NOT NULL DEFAULT '', desc_ar TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'PLANNED'
);

CREATE TABLE IF NOT EXISTS campaigns (
  id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE,
  title_en TEXT NOT NULL, title_ar TEXT NOT NULL,
  desc_en TEXT NOT NULL DEFAULT '', desc_ar TEXT NOT NULL DEFAULT '',
  target INTEGER NOT NULL DEFAULT 0,
  deadline TEXT, status TEXT NOT NULL DEFAULT 'ACTIVE',
  image_url TEXT,
  project_id TEXT REFERENCES projects(id),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS donors (
  id TEXT PRIMARY KEY, name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  stripe_id TEXT NOT NULL UNIQUE,
  amount INTEGER NOT NULL, currency TEXT NOT NULL,
  status TEXT NOT NULL, type TEXT NOT NULL DEFAULT 'PAYMENT_INTENT',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS donations (
  id TEXT PRIMARY KEY,
  amount INTEGER NOT NULL CHECK (amount > 0), currency TEXT NOT NULL DEFAULT 'USD',
  type TEXT NOT NULL DEFAULT 'GENERAL',
  status TEXT NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING','SUCCEEDED','FAILED','PARTIALLY_REFUNDED','REFUNDED')),
  donor_id TEXT REFERENCES donors(id),
  donor_name TEXT, donor_email TEXT,
  project_id TEXT REFERENCES projects(id),
  campaign_id TEXT REFERENCES campaigns(id),
  payment_id TEXT REFERENCES payments(id),
  checkout_session_id TEXT,
  idempotency_key TEXT,
  refunded_amount INTEGER NOT NULL DEFAULT 0 CHECK (refunded_amount >= 0),
  receipt_sent INTEGER NOT NULL DEFAULT 0,
  receipt_attempted_at TEXT,
  receipt_sent_at TEXT,
  reference TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_donations_status ON donations(status);
CREATE INDEX IF NOT EXISTS idx_donations_project ON donations(project_id);
CREATE INDEX IF NOT EXISTS idx_donations_payment ON donations(payment_id);
CREATE INDEX IF NOT EXISTS idx_donations_checkout ON donations(checkout_session_id);

CREATE TABLE IF NOT EXISTS refunds (
  id TEXT PRIMARY KEY,
  donation_id TEXT NOT NULL REFERENCES donations(id),
  payment_id TEXT NOT NULL REFERENCES payments(id),
  stripe_event_id TEXT NOT NULL UNIQUE,
  amount INTEGER NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_refunds_donation ON refunds(donation_id);

CREATE TABLE IF NOT EXISTS beneficiaries (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  national_id TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL,
  family_size INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'REGISTERED',
  notes TEXT,
  project_id TEXT REFERENCES projects(id),
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_beneficiaries_project ON beneficiaries(project_id);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  title_en TEXT NOT NULL, title_ar TEXT NOT NULL,
  type TEXT NOT NULL,
  project_id TEXT REFERENCES projects(id),
  file_url TEXT, published INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS volunteers (
  id TEXT PRIMARY KEY, name TEXT NOT NULL,
  email TEXT NOT NULL, phone TEXT NOT NULL,
  interests TEXT NOT NULL, skills TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS partners (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL, name_ar TEXT NOT NULL,
  desc_en TEXT NOT NULL DEFAULT '', desc_ar TEXT NOT NULL DEFAULT '',
  logo_url TEXT, category TEXT NOT NULL, website TEXT
);

CREATE TABLE IF NOT EXISTS articles (
  id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE,
  title_en TEXT NOT NULL, title_ar TEXT NOT NULL,
  excerpt_en TEXT NOT NULL DEFAULT '', excerpt_ar TEXT NOT NULL DEFAULT '',
  body_en TEXT NOT NULL DEFAULT '', body_ar TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL, tags TEXT NOT NULL DEFAULT '',
  image_url TEXT,
  status TEXT NOT NULL DEFAULT 'DRAFT',
  author_id TEXT,
  published_at TEXT,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS media_assets (
  id TEXT PRIMARY KEY, filename TEXT NOT NULL,
  url TEXT NOT NULL, mime TEXT NOT NULL,
  alt_text TEXT, size INTEGER NOT NULL DEFAULT 0,
  project_id TEXT, article_id TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS inquiries (
  id TEXT PRIMARY KEY, type TEXT NOT NULL,
  name TEXT NOT NULL, email TEXT NOT NULL,
  subject TEXT NOT NULL, message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'NEW',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE,
  label_en TEXT NOT NULL, label_ar TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS permissions (
  id TEXT PRIMARY KEY, key TEXT NOT NULL UNIQUE,
  label_en TEXT NOT NULL, label_ar TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id TEXT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role_id TEXT NOT NULL REFERENCES roles(id),
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT, user_email TEXT,
  action TEXT NOT NULL, entity TEXT NOT NULL, entity_id TEXT,
  details TEXT, ip TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS webhook_events (
  id TEXT PRIMARY KEY,
  stripe_event_id TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL,
  processed INTEGER NOT NULL DEFAULT 0,
  payload TEXT,
  created_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_donations_idempotency ON donations(idempotency_key);

-- All access is server-side through the application's trusted database layer.
-- Keep Supabase's browser-facing Data API closed until explicit policies exist.
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE sectors ENABLE ROW LEVEL SECURITY;
ALTER TABLE programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE donors ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE beneficiaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE volunteers ENABLE ROW LEVEL SECURITY;
ALTER TABLE partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE webhook_events ENABLE ROW LEVEL SECURITY;
