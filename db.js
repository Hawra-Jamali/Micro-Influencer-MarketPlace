const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const bcrypt = require('bcryptjs');

// The database is one file, created automatically next to this code.
const db = new DatabaseSync(path.join(__dirname, 'marketplace.db'));

// Users table: everyone who can log in.
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('brand', 'creator', 'admin')),
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);

// Profiles table: one row per creator (FR-06, FR-07).
// status starts as 'pending' until an admin approves the profile.
db.exec(`
  CREATE TABLE IF NOT EXISTS profiles (
    user_id INTEGER PRIMARY KEY REFERENCES users(id),
    niche TEXT NOT NULL,
    followers INTEGER NOT NULL,
    engagement_rate REAL NOT NULL,
    sample_link TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending'
      CHECK (status IN ('pending', 'approved', 'rejected')),
    rejection_reason TEXT,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);

// Campaigns table: one row per campaign a brand posts (FR-10, FR-12).
db.exec(`
  CREATE TABLE IF NOT EXISTS campaigns (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    brand_id INTEGER NOT NULL REFERENCES users(id),
    title TEXT NOT NULL,
    deliverables TEXT NOT NULL,
    niche TEXT NOT NULL,
    budget REAL NOT NULL,
    min_followers INTEGER NOT NULL,
    max_followers INTEGER NOT NULL,
    deadline TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Draft'
      CHECK (status IN ('Draft', 'Open', 'In Progress', 'Under Review', 'Completed', 'Cancelled')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);

// Applications table: a creator's request to join one campaign (FR-21, FR-25).
// UNIQUE (campaign_id, creator_id) stops a creator applying twice to the same campaign.
db.exec(`
  CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    campaign_id INTEGER NOT NULL REFERENCES campaigns(id),
    creator_id INTEGER NOT NULL REFERENCES users(id),
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Pending'
      CHECK (status IN ('Pending', 'Accepted', 'Rejected', 'Withdrawn',
                        'Content Submitted', 'Revision Requested', 'Approved')),
    rejection_reason TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (campaign_id, creator_id)
  )
`);

// Settings table: values the admin can change, such as the matching weights (FR-20).
db.exec(`
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )
`);

// Default matching weights. INSERT OR IGNORE keeps any value the admin already changed.
const defaultWeights = [
  ['weight_niche', '0.4'],
  ['weight_follower', '0.25'],
  ['weight_engagement', '0.25'],
  ['weight_rating', '0.1'],
];
for (const pair of defaultWeights) {
  db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').run(pair[0], pair[1]);
}

// Submission columns for applications (FR-26 to FR-28).
// The applications table already exists, so we add the new columns only if they are missing.
const applicationColumns = db.prepare('PRAGMA table_info(applications)').all().map(function (c) {
  return c.name;
});
const newApplicationColumns = [
  ['content_link', 'TEXT'],
  ['content_note', 'TEXT'],
  ['review_comment', 'TEXT'],
  ['revision_count', 'INTEGER NOT NULL DEFAULT 0'],
];
for (const column of newApplicationColumns) {
  if (!applicationColumns.includes(column[0])) {
    db.exec('ALTER TABLE applications ADD COLUMN ' + column[0] + ' ' + column[1]);
  }
}

// Gender, used by the website only to pick a profile picture.
const userColumns = db.prepare('PRAGMA table_info(users)').all().map(function (c) {
  return c.name;
});
if (!userColumns.includes('gender')) {
  db.exec("ALTER TABLE users ADD COLUMN gender TEXT NOT NULL DEFAULT ''");
}

// Notifications: the bell in the top bar reads these.
db.exec(`
  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    text TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);

// Audit log: one row for every important admin action (FR-34).
db.exec(`
  CREATE TABLE IF NOT EXISTS audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    admin_id INTEGER NOT NULL REFERENCES users(id),
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id INTEGER,
    details TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);

// Brand profile: one row per brand (FR-08).
db.exec(`
  CREATE TABLE IF NOT EXISTS brand_profiles (
    user_id INTEGER PRIMARY KEY REFERENCES users(id),
    business_name TEXT NOT NULL,
    industry TEXT NOT NULL,
    description TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);

// Disputes: a brand or creator asks an admin to settle a disagreement (FR-32).
db.exec(`
  CREATE TABLE IF NOT EXISTS disputes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    application_id INTEGER NOT NULL REFERENCES applications(id),
    opened_by INTEGER NOT NULL REFERENCES users(id),
    opened_by_role TEXT NOT NULL CHECK (opened_by_role IN ('brand', 'creator')),
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Resolved')),
    decision TEXT,
    decided_by INTEGER REFERENCES users(id),
    decided_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);

// The database itself stops an application having two open disputes at once.
db.exec(
  "CREATE UNIQUE INDEX IF NOT EXISTS one_open_dispute_per_application ON disputes (application_id) WHERE status = 'Open'"
);

// Create one admin account if none exists yet.
const adminExists = db.prepare("SELECT id FROM users WHERE role = 'admin'").get();
if (!adminExists) {
  db.prepare(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
  ).run('Site Admin', 'admin@demo.com', bcrypt.hashSync('admin1234', 10), 'admin');
}

module.exports = db;