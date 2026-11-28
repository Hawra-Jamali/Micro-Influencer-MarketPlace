const path = require('path');
const crypto = require('crypto');
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const db = require('./db');
const { scoreCreator, validateWeights } = require('./matching');

const app = express();
const PORT = 3000;

// Middleware: code that runs on every request before your routes.
app.use(express.json()); // lets routes read JSON sent by the browser
app.use(
  session({
    secret: 'change-this-secret-later',
    resave: false,
    saveUninitialized: false,
  })
);
app.use(express.static(path.join(__dirname, 'public'))); // serves your HTML pages

// ---------- Helpers that protect routes ----------

// Checks that the account has not been suspended since it logged in (FR-31).
function sessionIsActive(req) {
  const row = db.prepare('SELECT is_active FROM users WHERE id = ?').get(req.session.user.id);
  return Boolean(row && row.is_active === 1);
}

function requireLogin(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Please log in first.' });
  }
  if (!sessionIsActive(req)) {
    return req.session.destroy(() => res.status(403).json({ error: 'This account is suspended.' }));
  }
  next();
}

function requireRole(role) {
  return function (req, res, next) {
    if (!req.session.user) {
      return res.status(401).json({ error: 'Please log in first.' });
    }
    if (!sessionIsActive(req)) {
      return req.session.destroy(() => res.status(403).json({ error: 'This account is suspended.' }));
    }
    if (req.session.user.role !== role) {
      return res.status(403).json({ error: 'You do not have access to this.' });
    }
    next();
  };
}

// ---------- Notifications ----------

// Saves one line for the bell icon. Call it whenever something happens that a person should know about.
function notify(userId, text) {
  db.prepare('INSERT INTO notifications (user_id, text) VALUES (?, ?)').run(userId, text);
}

function notifyAdmins(text) {
  const admins = db.prepare("SELECT id FROM users WHERE role = 'admin' AND is_active = 1").all();
  for (const a of admins) notify(a.id, text);
}

// ---------- Routes ----------

app.get('/api/hello', (req, res) => {
  res.json({ message: 'Backend is working' });
});

// Register (FR-01, FR-02)
app.post('/api/register', (req, res) => {
  const { name, email, password, role } = req.body;
  const gender = req.body.gender === 'female' ? 'female' : req.body.gender === 'male' ? 'male' : '';

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email and password are required.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  }
  if (role !== 'brand' && role !== 'creator') {
    return res.status(400).json({ error: 'Choose whether you are a brand or a creator.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    return res.status(400).json({ error: 'An account with this email already exists.' });
  }

  const hash = bcrypt.hashSync(password, 10); // never store the plain password
  const result = db
    .prepare('INSERT INTO users (name, email, password_hash, role, gender) VALUES (?, ?, ?, ?, ?)')
    .run(name.trim(), cleanEmail, hash, role, gender);

  notify(Number(result.lastInsertRowid), 'Welcome to Micro-Influencer Marketplace!');
  res.json({ id: Number(result.lastInsertRowid), name: name.trim(), role: role });
});

// Log in (FR-03)
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Enter your email and password.' });
  }

  const user = db
    .prepare('SELECT * FROM users WHERE email = ?')
    .get(email.trim().toLowerCase());

  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Email or password is incorrect.' });
  }
  if (!user.is_active) {
    return res.status(403).json({ error: 'This account is suspended.' });
  }

  req.session.user = { id: user.id, name: user.name, role: user.role, gender: user.gender };
  res.json(req.session.user);
});

// Log out
app.post('/api/logout', (req, res) => {
  req.session.destroy(() => res.json({}));
});

// Forgot password. There is no email service yet, so the 6-digit code is printed in THIS terminal.
const resetCodes = new Map(); // email -> { code, expires, tries }

app.post('/api/forgot-password', (req, res) => {
  const email = ((req.body && req.body.email) || '').trim().toLowerCase();
  const user = db.prepare('SELECT id, is_active FROM users WHERE email = ?').get(email);
  if (user && user.is_active) {
    const code = String(crypto.randomInt(100000, 1000000));
    resetCodes.set(email, { code: code, expires: Date.now() + 15 * 60 * 1000, tries: 0 });
    console.log('Password reset code for ' + email + ': ' + code + ' (valid for 15 minutes)');
  }
  // Same answer whether or not the email exists, so nobody can probe for accounts.
  res.json({ ok: true });
});

app.post('/api/reset-password', (req, res) => {
  const body = req.body || {};
  const email = (body.email || '').trim().toLowerCase();
  const code = String(body.code || '').trim();
  const password = body.password || '';

  const entry = resetCodes.get(email);
  if (!entry || entry.expires < Date.now()) {
    return res.status(400).json({ error: 'That reset code is wrong or has expired.' });
  }
  entry.tries += 1;
  if (entry.tries > 5) {
    resetCodes.delete(email);
    return res.status(400).json({ error: 'Too many wrong attempts. Ask for a new code.' });
  }
  if (entry.code !== code) {
    return res.status(400).json({ error: 'That reset code is wrong or has expired.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  }

  db.prepare('UPDATE users SET password_hash = ? WHERE email = ?').run(bcrypt.hashSync(password, 10), email);
  resetCodes.delete(email);
  res.json({ ok: true });
});

// Notifications for the bell (newest first)
app.get('/api/notifications', requireLogin, (req, res) => {
  const rows = db
    .prepare('SELECT id, text, is_read, created_at FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 30')
    .all(req.session.user.id);
  res.json({ notifications: rows });
});

app.post('/api/notifications/read', requireLogin, (req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.session.user.id);
  res.json({ ok: true });
});

// Who is logged in right now?
app.get('/api/me', requireLogin, (req, res) => {
  res.json(req.session.user);
});

// Test route: only admins get in (FR-04). Delete it later.
app.get('/api/admin/ping', requireRole('admin'), (req, res) => {
  res.json({ message: 'Hello admin' });
});

// ---------- Creator profile (FR-06, FR-07) ----------

const NICHES = ['Food', 'Fashion', 'Tech', 'Beauty', 'Fitness', 'Travel', 'Gaming', 'Education', 'Lifestyle', 'Other'];

// Read my own profile
app.get('/api/profile', requireRole('creator'), (req, res) => {
  const profile = db
    .prepare('SELECT * FROM profiles WHERE user_id = ?')
    .get(req.session.user.id);
  res.json({ profile: profile || null });
});

// Create or update my profile
app.put('/api/profile', requireRole('creator'), (req, res) => {
  const niche = req.body.niche;
  const followers = Number(req.body.followers);
  const engagement = Number(req.body.engagement_rate);
  const link = (req.body.sample_link || '').trim();

  if (!NICHES.includes(niche)) {
    return res.status(400).json({ error: 'Choose a niche from the list: ' + NICHES.join(', ') + '.' });
  }
  if (!Number.isInteger(followers) || followers < 1) {
    return res.status(400).json({ error: 'Followers must be a whole number of 1 or more.' });
  }
  if (!(engagement >= 0 && engagement <= 100)) {
    return res.status(400).json({ error: 'Engagement rate must be a number from 0 to 100.' });
  }
  if (!/^https?:\/\/\S+$/.test(link)) {
    return res.status(400).json({ error: 'Sample link must start with http:// or https://.' });
  }

  const userId = req.session.user.id;
  const existing = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(userId);

  if (!existing) {
    db.prepare(
      'INSERT INTO profiles (user_id, niche, followers, engagement_rate, sample_link) VALUES (?, ?, ?, ?, ?)'
    ).run(userId, niche, followers, engagement, link);
  } else {
    // Changing niche, followers or engagement sends the profile back for review.
    // Changing only the link keeps the current status.
    const material =
      existing.niche !== niche ||
      existing.followers !== followers ||
      existing.engagement_rate !== engagement;
    const newStatus = material ? 'pending' : existing.status;
    const newReason = material ? null : existing.rejection_reason;

    db.prepare(
      `UPDATE profiles
       SET niche = ?, followers = ?, engagement_rate = ?, sample_link = ?,
           status = ?, rejection_reason = ?, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = ?`
    ).run(niche, followers, engagement, link, newStatus, newReason, userId);
  }

  const saved = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(userId);
  if (saved.status === 'pending' && (!existing || existing.status !== 'pending')) {
    notifyAdmins('Creator "' + req.session.user.name + '" submitted their profile and needs approval');
  }
  res.json({ profile: saved });
});

// ---------- Admin: review profiles (FR-30) ----------

// List profiles waiting for review
app.get('/api/admin/profiles', requireRole('admin'), (req, res) => {
  const rows = db
    .prepare(
      `SELECT profiles.*, users.name, users.email
       FROM profiles JOIN users ON users.id = profiles.user_id
       WHERE profiles.status = 'pending'
       ORDER BY profiles.updated_at`
    )
    .all();
  res.json({ profiles: rows });
});

// Admin: every creator, with or without a profile (the Creators page)
app.get('/api/admin/creators', requireRole('admin'), (req, res) => {
  const rows = db
    .prepare(
      `SELECT users.id AS user_id, users.name, users.email, users.gender, users.is_active, users.created_at,
              profiles.niche, profiles.followers, profiles.engagement_rate, profiles.sample_link,
              profiles.status AS profile_status, profiles.rejection_reason
       FROM users LEFT JOIN profiles ON profiles.user_id = users.id
       WHERE users.role = 'creator'
       ORDER BY users.id`
    )
    .all();
  res.json({ creators: rows });
});

// Approve or reject one profile
app.post('/api/admin/profiles/:userId/review', requireRole('admin'), (req, res) => {
  const userId = Number(req.params.userId);
  const decision = req.body.decision;
  const reason = (req.body.reason || '').trim();

  if (decision !== 'approved' && decision !== 'rejected') {
    return res.status(400).json({ error: 'Decision must be approved or rejected.' });
  }
  if (decision === 'rejected' && !reason) {
    return res.status(400).json({ error: 'Give a reason when rejecting a profile.' });
  }

  const profile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(userId);
  if (!profile) {
    return res.status(404).json({ error: 'No profile found for that user.' });
  }

  db.prepare('UPDATE profiles SET status = ?, rejection_reason = ? WHERE user_id = ?').run(
    decision,
    decision === 'rejected' ? reason : null,
    userId
  );
    logAdminAction(req, 'profile_' + decision, 'profile', userId, reason || null);
  notify(userId, 'Your profile was ' + decision + ' by the admin' + (decision === 'rejected' ? ': ' + reason : ''));
  res.json({ user_id: userId, status: decision });
});

// ---------- Campaigns (FR-10 to FR-16) ----------

// Checks the campaign form fields (FR-11). Returns {error} or {values}.
function readCampaignFields(body) {
  const title = (body.title || '').trim();
  const deliverables = (body.deliverables || '').trim();
  const niche = body.niche;
  const budget = Number(body.budget);
  const minFollowers = Number(body.min_followers);
  const maxFollowers = Number(body.max_followers);
  const deadline = (body.deadline || '').trim();

  if (!title) return { error: 'Give the campaign a title.' };
  if (!deliverables) return { error: 'Describe what the creator must deliver.' };
  if (!NICHES.includes(niche)) return { error: 'Choose a niche from the list: ' + NICHES.join(', ') + '.' };
  if (!(budget > 0)) return { error: 'Budget must be greater than zero.' };
  if (!Number.isInteger(minFollowers) || minFollowers < 0) {
    return { error: 'Minimum followers must be a whole number, 0 or more.' };
  }
  if (!Number.isInteger(maxFollowers) || maxFollowers < 0) {
    return { error: 'Maximum followers must be a whole number, 0 or more.' };
  }
  if (minFollowers > maxFollowers) {
    return { error: 'Minimum followers cannot be higher than maximum followers.' };
  }

  // The deadline must be a real date written as YYYY-MM-DD, after today.
  const parsed = new Date(deadline + 'T00:00:00Z');
  const isRealDate = !isNaN(parsed) && parsed.toISOString().slice(0, 10) === deadline;
  if (!isRealDate) return { error: 'Deadline must be a date like 2026-12-31.' };
  const today = new Date().toISOString().slice(0, 10);
  if (deadline <= today) return { error: 'Deadline must be in the future.' };

  return { values: { title, deliverables, niche, budget, minFollowers, maxFollowers, deadline } };
}

// Finds a campaign that belongs to the logged-in brand.
// Returns the campaign, or sends a 404 and returns null.
function findMyCampaign(req, res) {
  const campaign = db
    .prepare('SELECT * FROM campaigns WHERE id = ? AND brand_id = ?')
    .get(Number(req.params.id), req.session.user.id);
  if (!campaign) {
    res.status(404).json({ error: 'Campaign not found.' });
    return null;
  }
  return campaign;
}

// Brand: create a campaign. It starts as a Draft.
app.post('/api/campaigns', requireRole('brand'), (req, res) => {
  const checked = readCampaignFields(req.body);
  if (checked.error) return res.status(400).json({ error: checked.error });
  const v = checked.values;

  const result = db
    .prepare(
      `INSERT INTO campaigns
       (brand_id, title, deliverables, niche, budget, min_followers, max_followers, deadline)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(req.session.user.id, v.title, v.deliverables, v.niche, v.budget, v.minFollowers, v.maxFollowers, v.deadline);

  const created = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(Number(result.lastInsertRowid));
  res.json({ campaign: created });
});

// Brand: list my campaigns, with application counts (FR-35)
app.get('/api/campaigns/mine', requireRole('brand'), (req, res) => {
  const rows = db
    .prepare(
      `SELECT campaigns.*,
              (SELECT COUNT(*) FROM applications
               WHERE applications.campaign_id = campaigns.id) AS application_count,
              (SELECT COUNT(*) FROM applications
               WHERE applications.campaign_id = campaigns.id AND applications.status = 'Pending') AS pending_count
       FROM campaigns
       WHERE campaigns.brand_id = ?
       ORDER BY campaigns.id DESC`
    )
    .all(req.session.user.id);
  res.json({ campaigns: rows });
});

// Brand: edit a campaign (FR-13, only while it is a Draft)
app.put('/api/campaigns/:id', requireRole('brand'), (req, res) => {
  const campaign = findMyCampaign(req, res);
  if (!campaign) return;
  if (campaign.status !== 'Draft') {
    return res.status(400).json({ error: 'Only Draft campaigns can be edited.' });
  }

  const checked = readCampaignFields(req.body);
  if (checked.error) return res.status(400).json({ error: checked.error });
  const v = checked.values;

  db.prepare(
    `UPDATE campaigns
     SET title = ?, deliverables = ?, niche = ?, budget = ?,
         min_followers = ?, max_followers = ?, deadline = ?
     WHERE id = ?`
  ).run(v.title, v.deliverables, v.niche, v.budget, v.minFollowers, v.maxFollowers, v.deadline, campaign.id);

  res.json({ campaign: db.prepare('SELECT * FROM campaigns WHERE id = ?').get(campaign.id) });
});

// Brand: publish a Draft, which makes it Open (FR-14)
app.post('/api/campaigns/:id/publish', requireRole('brand'), (req, res) => {
  const campaign = findMyCampaign(req, res);
  if (!campaign) return;
  if (campaign.status !== 'Draft') {
    return res.status(400).json({ error: 'Only Draft campaigns can be published.' });
  }
  db.prepare("UPDATE campaigns SET status = 'Open' WHERE id = ?").run(campaign.id);
  const interested = db
    .prepare(
      `SELECT profiles.user_id FROM profiles JOIN users ON users.id = profiles.user_id
       WHERE profiles.status = 'approved' AND users.is_active = 1 AND profiles.niche = ?`
    )
    .all(campaign.niche);
  for (const person of interested) {
    notify(person.user_id, 'New campaign in your niche: "' + campaign.title + '"');
  }
  res.json({ id: campaign.id, status: 'Open' });
});

// Brand: cancel a campaign (FR-15). The page asks "are you sure?" before calling this.
app.post('/api/campaigns/:id/cancel', requireRole('brand'), (req, res) => {
  const campaign = findMyCampaign(req, res);
  if (!campaign) return;
  if (campaign.status === 'Completed' || campaign.status === 'Cancelled') {
    return res.status(400).json({ error: 'This campaign is already ' + campaign.status + '.' });
  }
  db.prepare("UPDATE campaigns SET status = 'Cancelled' WHERE id = ?").run(campaign.id);
  const applicants = db
    .prepare("SELECT creator_id FROM applications WHERE campaign_id = ? AND status NOT IN ('Rejected', 'Withdrawn')")
    .all(campaign.id);
  for (const a of applicants) {
    notify(a.creator_id, 'Campaign "' + campaign.title + '" was cancelled');
  }
  res.json({ id: campaign.id, status: 'Cancelled' });
});

// Creator: browse Open campaigns, with optional filters (FR-16)
// Campaigns of suspended brands are hidden, and each campaign carries its brand profile (FR-08).
// Example: /api/campaigns?niche=Food&minBudget=200
app.get('/api/campaigns', requireRole('creator'), (req, res) => {
  let sql =
    `SELECT campaigns.*, users.name AS brand_name, users.gender AS brand_gender,
            brand_profiles.business_name, brand_profiles.industry,
            brand_profiles.description AS brand_description
     FROM campaigns
     JOIN users ON users.id = campaigns.brand_id
     LEFT JOIN brand_profiles ON brand_profiles.user_id = campaigns.brand_id
     WHERE campaigns.status = 'Open' AND users.is_active = 1`;
  const params = [];

  if (req.query.niche) {
    sql += ' AND campaigns.niche = ?';
    params.push(req.query.niche);
  }
  if (req.query.minBudget) {
    sql += ' AND campaigns.budget >= ?';
    params.push(Number(req.query.minBudget));
  }
  sql += ' ORDER BY campaigns.deadline';

  const rows = db.prepare(sql).all(...params);

  // Approved creators also get their own match score for every campaign (FR-19).
  const myProfile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(req.session.user.id);
  if (myProfile && myProfile.status === 'approved') {
    const weights = getWeights();
    for (const row of rows) {
      const result = scoreCreator(row, myProfile, weights, null);
      row.score = result.score;
      row.explanation = result.explanation;
    }
  }

  res.json({ campaigns: rows });
});

// ---------- Applications (FR-21 to FR-25, FR-36) ----------

// Creator: apply to an Open campaign (FR-21, FR-09)
app.post('/api/campaigns/:id/apply', requireRole('creator'), (req, res) => {
  const message = (req.body.message || '').trim();
  if (!message) {
    return res.status(400).json({ error: 'Write a short message to the brand.' });
  }

  const profile = db
    .prepare('SELECT status FROM profiles WHERE user_id = ?')
    .get(req.session.user.id);
  if (!profile || profile.status !== 'approved') {
    return res.status(403).json({ error: 'Your profile must be approved before you can apply.' });
  }

  const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(Number(req.params.id));
  if (!campaign) {
    return res.status(404).json({ error: 'Campaign not found.' });
  }
  if (campaign.status !== 'Open') {
    return res.status(400).json({ error: 'This campaign is not open for applications.' });
  }

  const already = db
    .prepare('SELECT id FROM applications WHERE campaign_id = ? AND creator_id = ?')
    .get(campaign.id, req.session.user.id);
  if (already) {
    return res.status(400).json({ error: 'You have already applied to this campaign.' });
  }

  const result = db
    .prepare('INSERT INTO applications (campaign_id, creator_id, message) VALUES (?, ?, ?)')
    .run(campaign.id, req.session.user.id, message);

  const created = db.prepare('SELECT * FROM applications WHERE id = ?').get(Number(result.lastInsertRowid));
  notify(campaign.brand_id, req.session.user.name + ' applied to "' + campaign.title + '"');
  res.json({ application: created });
});

// Brand: see the applications to one of my campaigns (FR-22)
// Optional filter: /api/campaigns/1/applications?status=Pending
app.get('/api/campaigns/:id/applications', requireRole('brand'), (req, res) => {
  const campaign = findMyCampaign(req, res);
  if (!campaign) return;

  let sql =
    `SELECT applications.*, users.name AS creator_name, users.gender AS creator_gender,
            profiles.niche, profiles.followers, profiles.engagement_rate, profiles.sample_link
     FROM applications
     JOIN users ON users.id = applications.creator_id
     LEFT JOIN profiles ON profiles.user_id = applications.creator_id
     WHERE applications.campaign_id = ?`;
  const params = [campaign.id];

  if (req.query.status) {
    sql += ' AND applications.status = ?';
    params.push(req.query.status);
  }
  sql += ' ORDER BY applications.id';

  res.json({ applications: db.prepare(sql).all(...params) });
});

// Brand: accept or reject an application (FR-23)
app.post('/api/applications/:id/decision', requireRole('brand'), (req, res) => {
  const decision = req.body.decision;
  const reason = (req.body.reason || '').trim();
  if (decision !== 'accepted' && decision !== 'rejected') {
    return res.status(400).json({ error: 'Decision must be accepted or rejected.' });
  }

  // Only the brand that owns the campaign may decide.
  const application = db
    .prepare(
      `SELECT applications.*, campaigns.status AS campaign_status, campaigns.title AS campaign_title
       FROM applications JOIN campaigns ON campaigns.id = applications.campaign_id
       WHERE applications.id = ? AND campaigns.brand_id = ?`
    )
    .get(Number(req.params.id), req.session.user.id);
  if (!application) {
    return res.status(404).json({ error: 'Application not found.' });
  }
  if (application.status !== 'Pending') {
    return res.status(400).json({ error: 'Only Pending applications can be decided.' });
  }
  if (application.campaign_status !== 'Open' && application.campaign_status !== 'In Progress') {
    return res.status(400).json({ error: 'This campaign is no longer taking decisions.' });
  }

  if (decision === 'accepted') {
    db.prepare("UPDATE applications SET status = 'Accepted' WHERE id = ?").run(application.id);
    // The first accepted creator moves the campaign from Open to In Progress.
    db.prepare("UPDATE campaigns SET status = 'In Progress' WHERE id = ? AND status = 'Open'").run(
      application.campaign_id
    );
  } else {
    db.prepare("UPDATE applications SET status = 'Rejected', rejection_reason = ? WHERE id = ?").run(
      reason || null,
      application.id
    );
  }

  notify(
    application.creator_id,
    decision === 'accepted'
      ? 'Your application for "' + application.campaign_title + '" was accepted'
      : 'Your application for "' + application.campaign_title + '" was not selected'
  );
  res.json({ id: application.id, status: decision === 'accepted' ? 'Accepted' : 'Rejected' });
});

// Creator: withdraw an application that is Pending or Accepted (FR-24)
app.post('/api/applications/:id/withdraw', requireRole('creator'), (req, res) => {
  const application = db
    .prepare('SELECT * FROM applications WHERE id = ? AND creator_id = ?')
    .get(Number(req.params.id), req.session.user.id);
  if (!application) {
    return res.status(404).json({ error: 'Application not found.' });
  }
  if (application.status !== 'Pending' && application.status !== 'Accepted') {
    return res.status(400).json({ error: 'Only Pending or Accepted applications can be withdrawn.' });
  }
  db.prepare("UPDATE applications SET status = 'Withdrawn' WHERE id = ?").run(application.id);
    refreshCampaignStatus(application.campaign_id);
  const withdrawnFrom = db.prepare('SELECT brand_id, title FROM campaigns WHERE id = ?').get(application.campaign_id);
  notify(withdrawnFrom.brand_id, req.session.user.name + ' withdrew from "' + withdrawnFrom.title + '"');
  res.json({ id: application.id, status: 'Withdrawn' });
});

// Creator: all my applications with their status (FR-36)
app.get('/api/applications/mine', requireRole('creator'), (req, res) => {
  const rows = db
    .prepare(
      `SELECT applications.*, campaigns.title AS campaign_title, campaigns.deadline,
              campaigns.brand_id, campaigns.status AS campaign_status, campaigns.niche AS campaign_niche,
              campaigns.budget AS campaign_budget, users.gender AS brand_gender,
              users.name AS brand_name
       FROM applications
       JOIN campaigns ON campaigns.id = applications.campaign_id
       JOIN users ON users.id = campaigns.brand_id
       WHERE applications.creator_id = ?
       ORDER BY applications.id DESC`
    )
    .all(req.session.user.id);
  res.json({ applications: rows });
});

// ---------- Matching (FR-17 to FR-20) ----------

// Reads the four weights from the settings table.
function getWeights() {
  const rows = db.prepare("SELECT key, value FROM settings WHERE key LIKE 'weight_%'").all();
  const weights = {};
  for (const row of rows) {
    weights[row.key.replace('weight_', '')] = Number(row.value);
  }
  return weights; // {niche, follower, engagement, rating}
}

// Brand: approved creators ranked by match score for my campaign (FR-18)
app.get('/api/campaigns/:id/matches', requireRole('brand'), (req, res) => {
  const campaign = findMyCampaign(req, res);
  if (!campaign) return;

  const weights = getWeights();
  const creators = db
    .prepare(
      `SELECT profiles.*, users.name, users.gender
       FROM profiles JOIN users ON users.id = profiles.user_id
       WHERE profiles.status = 'approved' AND users.is_active = 1`
    )
    .all();

  const matches = creators.map(function (creator) {
    // Ratings do not exist yet, so every creator gets the neutral rating (null).
    const result = scoreCreator(campaign, creator, weights, null);
    return {
      creator_id: creator.user_id,
      name: creator.name,
      gender: creator.gender,
      niche: creator.niche,
      followers: creator.followers,
      engagement_rate: creator.engagement_rate,
      sample_link: creator.sample_link,
      score: result.score,
      breakdown: result.breakdown,
      explanation: result.explanation,
    };
  });

  // Highest score first. If scores tie, higher engagement comes first.
  matches.sort(function (a, b) {
    return b.score - a.score || b.engagement_rate - a.engagement_rate;
  });

  res.json({ campaign_id: campaign.id, matches: matches });
});

// Creator: my own match score for an Open campaign (FR-19)
app.get('/api/campaigns/:id/score', requireRole('creator'), (req, res) => {
  const profile = db
    .prepare('SELECT * FROM profiles WHERE user_id = ?')
    .get(req.session.user.id);
  if (!profile || profile.status !== 'approved') {
    return res.status(403).json({ error: 'Your profile must be approved to see a match score.' });
  }

  const campaign = db
    .prepare("SELECT * FROM campaigns WHERE id = ? AND status = 'Open'")
    .get(Number(req.params.id));
  if (!campaign) {
    return res.status(404).json({ error: 'Open campaign not found.' });
  }

  const result = scoreCreator(campaign, profile, getWeights(), null);
  res.json({
    campaign_id: campaign.id,
    score: result.score,
    breakdown: result.breakdown,
    explanation: result.explanation,
  });
});

// Admin: read the matching weights (FR-20)
app.get('/api/admin/weights', requireRole('admin'), (req, res) => {
  res.json({ weights: getWeights() });
});

// Admin: change the matching weights (FR-20). They must add up to 1.
app.put('/api/admin/weights', requireRole('admin'), (req, res) => {
  const problem = validateWeights(req.body);
  if (problem) {
    return res.status(400).json({ error: problem });
  }
    logAdminAction(req, 'weights_changed', 'settings', null, JSON.stringify(req.body));
  const save = db.prepare('UPDATE settings SET value = ? WHERE key = ?');
  for (const name of ['niche', 'follower', 'engagement', 'rating']) {
    save.run(String(Number(req.body[name])), 'weight_' + name);
  }
  res.json({ weights: getWeights() });
});

// ---------- Content submissions and reviews (FR-26 to FR-29) ----------

const MAX_REVISIONS = 3;

// Recalculates a campaign's status from its applications (FR-12, FR-29).
//   Completed    = at least one Approved application and nobody still working
//   Under Review = at least one creator is waiting for the brand to review
//   In Progress  = otherwise
function refreshCampaignStatus(campaignId) {
  const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(campaignId);
  if (!campaign || (campaign.status !== 'In Progress' && campaign.status !== 'Under Review')) {
    return; // Draft, Open, Completed and Cancelled campaigns are not changed here
  }

  const counts = db
    .prepare('SELECT status, COUNT(*) AS n FROM applications WHERE campaign_id = ? GROUP BY status')
    .all(campaignId);
  const n = {};
  for (const row of counts) n[row.status] = row.n;

  const stillWorking = (n['Accepted'] || 0) + (n['Content Submitted'] || 0) + (n['Revision Requested'] || 0);
  const approved = n['Approved'] || 0;

  let newStatus = 'In Progress';
  if (approved > 0 && stillWorking === 0) newStatus = 'Completed';
  else if ((n['Content Submitted'] || 0) > 0) newStatus = 'Under Review';

  if (newStatus !== campaign.status) {
    db.prepare('UPDATE campaigns SET status = ? WHERE id = ?').run(newStatus, campaignId);
  }
  if (newStatus === 'Completed') {
    // Anyone still waiting for an answer is told the campaign has finished.
    db.prepare(
      "UPDATE applications SET status = 'Rejected', rejection_reason = 'Campaign completed' WHERE campaign_id = ? AND status = 'Pending'"
    ).run(campaignId);
  }
}

// Creator: submit content for an Accepted application (FR-26).
// Also used to resubmit after a revision request (FR-28).
app.post('/api/applications/:id/submit', requireRole('creator'), (req, res) => {
  const link = (req.body.link || '').trim();
  const note = (req.body.note || '').trim();
  if (!/^https?:\/\/\S+$/.test(link)) {
    return res.status(400).json({ error: 'Content link must start with http:// or https://.' });
  }

  const application = db
    .prepare(
      `SELECT applications.*, campaigns.status AS campaign_status, campaigns.deadline,
              campaigns.brand_id, campaigns.title AS campaign_title
       FROM applications JOIN campaigns ON campaigns.id = applications.campaign_id
       WHERE applications.id = ? AND applications.creator_id = ?`
    )
    .get(Number(req.params.id), req.session.user.id);
  if (!application) {
    return res.status(404).json({ error: 'Application not found.' });
  }
  if (application.status !== 'Accepted' && application.status !== 'Revision Requested') {
    return res.status(400).json({ error: 'You can only submit content for an Accepted application, or after changes were requested.' });
  }
  if (application.campaign_status !== 'In Progress' && application.campaign_status !== 'Under Review') {
    return res.status(400).json({ error: 'This campaign is ' + application.campaign_status + ', so content cannot be submitted.' });
  }
  const today = new Date().toISOString().slice(0, 10);
  if (today > application.deadline) {
    return res.status(400).json({ error: 'The campaign deadline has passed.' });
  }

  db.prepare(
    `UPDATE applications
     SET status = 'Content Submitted', content_link = ?, content_note = ?, review_comment = NULL
     WHERE id = ?`
  ).run(link, note || null, application.id);
  refreshCampaignStatus(application.campaign_id);
  notify(application.brand_id, req.session.user.name + ' submitted content for "' + application.campaign_title + '"');

  res.json({ application: db.prepare('SELECT * FROM applications WHERE id = ?').get(application.id) });
});

// Brand: approve submitted content, or ask for changes (FR-27, FR-28).
// body: {decision: 'approved' or 'revision', comment: '...'}
app.post('/api/applications/:id/review', requireRole('brand'), (req, res) => {
  const decision = req.body.decision;
  const comment = (req.body.comment || '').trim();
  if (decision !== 'approved' && decision !== 'revision') {
    return res.status(400).json({ error: 'Decision must be approved or revision.' });
  }

  // Only the brand that owns the campaign may review.
  const application = db
    .prepare(
      `SELECT applications.*, campaigns.title AS campaign_title
       FROM applications JOIN campaigns ON campaigns.id = applications.campaign_id
       WHERE applications.id = ? AND campaigns.brand_id = ?`
    )
    .get(Number(req.params.id), req.session.user.id);
  if (!application) {
    return res.status(404).json({ error: 'Application not found.' });
  }
  if (application.status !== 'Content Submitted') {
    return res.status(400).json({ error: 'There is no submitted content waiting for review.' });
  }

  if (decision === 'revision') {
    if (!comment) {
      return res.status(400).json({ error: 'Explain what should change.' });
    }
    if (application.revision_count >= MAX_REVISIONS) {
      return res.status(400).json({
        error: 'The limit of ' + MAX_REVISIONS + ' revision rounds is reached. Approve the content or raise a dispute.',
      });
    }
    db.prepare(
      "UPDATE applications SET status = 'Revision Requested', revision_count = revision_count + 1, review_comment = ? WHERE id = ?"
    ).run(comment, application.id);
  } else {
    db.prepare("UPDATE applications SET status = 'Approved', review_comment = ? WHERE id = ?").run(
      comment || null,
      application.id
    );
  }
  refreshCampaignStatus(application.campaign_id);
  notify(
    application.creator_id,
    decision === 'approved'
      ? 'Your content for "' + application.campaign_title + '" was approved'
      : 'Revision requested on "' + application.campaign_title + '": ' + comment
  );

  const updated = db.prepare('SELECT * FROM applications WHERE id = ?').get(application.id);
  const campaign = db.prepare('SELECT status FROM campaigns WHERE id = ?').get(application.campaign_id);
  res.json({
    id: updated.id,
    status: updated.status,
    revision_count: updated.revision_count,
    campaign_status: campaign.status,
  });
});

// ---------- Admin: users, statistics, audit log (FR-31, FR-33, FR-34) ----------

// Writes one line in the audit log (FR-34). Call it after every admin action.
function logAdminAction(req, action, targetType, targetId, details) {
  db.prepare(
    'INSERT INTO audit_log (admin_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)'
  ).run(req.session.user.id, action, targetType, targetId, details || null);
}

// Admin: list users. Optional filters: ?role=creator  ?q=part of a name or email
app.get('/api/admin/users', requireRole('admin'), (req, res) => {
  let sql = 'SELECT id, name, email, role, is_active, created_at FROM users WHERE 1 = 1';
  const params = [];

  if (req.query.role) {
    sql += ' AND role = ?';
    params.push(req.query.role);
  }
  if (req.query.q) {
    sql += ' AND (name LIKE ? OR email LIKE ?)';
    params.push('%' + req.query.q + '%', '%' + req.query.q + '%');
  }
  sql += ' ORDER BY id';

  res.json({ users: db.prepare(sql).all(...params) });
});

// Admin: suspend an account (FR-31). Suspended users cannot log in and are signed out.
app.post('/api/admin/users/:id/suspend', requireRole('admin'), (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(req.params.id));
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }
  if (user.role === 'admin') {
    return res.status(400).json({ error: 'Admin accounts cannot be suspended.' });
  }
  if (!user.is_active) {
    return res.status(400).json({ error: 'This account is already suspended.' });
  }

  // req.body is empty when the request has no body, so check it exists first.
  const reason = ((req.body && req.body.reason) || '').trim();

  db.prepare('UPDATE users SET is_active = 0 WHERE id = ?').run(user.id);
  logAdminAction(req, 'user_suspended', 'user', user.id, reason || null);
  res.json({ id: user.id, is_active: 0 });
});

// Admin: reactivate a suspended account (FR-31)
app.post('/api/admin/users/:id/reactivate', requireRole('admin'), (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(req.params.id));
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }
  if (user.is_active) {
    return res.status(400).json({ error: 'This account is not suspended.' });
  }

  db.prepare('UPDATE users SET is_active = 1 WHERE id = ?').run(user.id);
  logAdminAction(req, 'user_reactivated', 'user', user.id, null);
  res.json({ id: user.id, is_active: 1 });
});

// Admin: platform statistics (FR-33)
app.get('/api/admin/stats', requireRole('admin'), (req, res) => {
  const users = { brand: 0, creator: 0, admin: 0, suspended: 0 };
  for (const row of db.prepare('SELECT role, COUNT(*) AS n FROM users GROUP BY role').all()) {
    users[row.role] = row.n;
  }
  users.suspended = db.prepare('SELECT COUNT(*) AS n FROM users WHERE is_active = 0').get().n;

  // Start every status at 0 so the page always receives the full list.
  const campaigns = { 'Draft': 0, 'Open': 0, 'In Progress': 0, 'Under Review': 0, 'Completed': 0, 'Cancelled': 0 };
  for (const row of db.prepare('SELECT status, COUNT(*) AS n FROM campaigns GROUP BY status').all()) {
    campaigns[row.status] = row.n;
  }

  const applications = {
    'Pending': 0, 'Accepted': 0, 'Rejected': 0, 'Withdrawn': 0,
    'Content Submitted': 0, 'Revision Requested': 0, 'Approved': 0,
  };
  for (const row of db.prepare('SELECT status, COUNT(*) AS n FROM applications GROUP BY status').all()) {
    applications[row.status] = row.n;
  }

  const pendingProfiles = db.prepare("SELECT COUNT(*) AS n FROM profiles WHERE status = 'pending'").get().n;

  res.json({ users: users, campaigns: campaigns, applications: applications, pending_profiles: pendingProfiles });
});

// Admin: read the audit log, newest first (FR-34). Optional: ?limit=20 (default 50, maximum 200)
app.get('/api/admin/audit', requireRole('admin'), (req, res) => {
  let limit = Number(req.query.limit) || 50;
  if (limit > 200) limit = 200;
  if (limit < 1) limit = 1;

  const rows = db
    .prepare(
      `SELECT audit_log.*, users.name AS admin_name
       FROM audit_log JOIN users ON users.id = audit_log.admin_id
       ORDER BY audit_log.id DESC
       LIMIT ?`
    )
    .all(limit);
  res.json({ entries: rows });
});

// ---------- Account details (FR-05) ----------

// Read my own account details
app.get('/api/account', requireLogin, (req, res) => {
  const account = db
    .prepare('SELECT id, name, email, role FROM users WHERE id = ?')
    .get(req.session.user.id);
  res.json({ account: account });
});

// Change my name and email
app.put('/api/account', requireLogin, (req, res) => {
  const name = ((req.body && req.body.name) || '').trim();
  const email = ((req.body && req.body.email) || '').trim().toLowerCase();

  if (!name) {
    return res.status(400).json({ error: 'Enter your name.' });
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ error: 'Enter an email address like name@example.com.' });
  }
  const taken = db
    .prepare('SELECT id FROM users WHERE email = ? AND id <> ?')
    .get(email, req.session.user.id);
  if (taken) {
    return res.status(400).json({ error: 'An account with this email already exists.' });
  }

  db.prepare('UPDATE users SET name = ?, email = ? WHERE id = ?').run(name, email, req.session.user.id);
  req.session.user.name = name; // the navigation bar shows the new name straight away

  res.json({ account: { id: req.session.user.id, name: name, email: email, role: req.session.user.role } });
});

// Change my password. The current password must be correct.
app.put('/api/account/password', requireLogin, (req, res) => {
  const currentPassword = (req.body && req.body.current_password) || '';
  const newPassword = (req.body && req.body.new_password) || '';

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.user.id);
  // Status 400, not 401: the page treats 401 as "you were logged out".
  if (!bcrypt.compareSync(currentPassword, user.password_hash)) {
    return res.status(400).json({ error: 'Your current password is incorrect.' });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ error: 'The new password must be at least 8 characters.' });
  }

  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(
    bcrypt.hashSync(newPassword, 10),
    user.id
  );
  res.json({ ok: true });
});

// ---------- Brand profile (FR-08) ----------

// Read my brand profile
app.get('/api/brand-profile', requireRole('brand'), (req, res) => {
  const profile = db
    .prepare('SELECT * FROM brand_profiles WHERE user_id = ?')
    .get(req.session.user.id);
  res.json({ profile: profile || null });
});

// Create or update my brand profile
app.put('/api/brand-profile', requireRole('brand'), (req, res) => {
  const body = req.body || {};
  const businessName = (body.business_name || '').trim();
  const industry = (body.industry || '').trim();
  const description = (body.description || '').trim();

  if (!businessName) return res.status(400).json({ error: 'Enter your business name.' });
  if (businessName.length > 100) return res.status(400).json({ error: 'The business name can be at most 100 characters.' });
  if (!industry) return res.status(400).json({ error: 'Enter your industry.' });
  if (industry.length > 100) return res.status(400).json({ error: 'The industry can be at most 100 characters.' });
  if (!description) return res.status(400).json({ error: 'Write a short description of your business.' });
  if (description.length > 500) return res.status(400).json({ error: 'The description can be at most 500 characters.' });

  db.prepare(
    `INSERT INTO brand_profiles (user_id, business_name, industry, description)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       business_name = excluded.business_name,
       industry = excluded.industry,
       description = excluded.description,
       updated_at = CURRENT_TIMESTAMP`
  ).run(req.session.user.id, businessName, industry, description);

  const saved = db.prepare('SELECT * FROM brand_profiles WHERE user_id = ?').get(req.session.user.id);
  res.json({ profile: saved });
});

// ---------- Disputes (FR-32) ----------

const DISPUTE_STATUSES = ['Accepted', 'Content Submitted', 'Revision Requested'];

// Brand or creator: open a dispute on my own application
app.post('/api/applications/:id/dispute', requireLogin, (req, res) => {
  const role = req.session.user.role;
  if (role !== 'brand' && role !== 'creator') {
    return res.status(403).json({ error: 'Only brands and creators can open a dispute.' });
  }

  const reason = ((req.body && req.body.reason) || '').trim();
  if (!reason) {
    return res.status(400).json({ error: 'Explain what the dispute is about.' });
  }
  if (reason.length > 1000) {
    return res.status(400).json({ error: 'The reason can be at most 1000 characters.' });
  }

  const application = db
    .prepare(
      `SELECT applications.*, campaigns.brand_id, campaigns.title AS campaign_title
       FROM applications JOIN campaigns ON campaigns.id = applications.campaign_id
       WHERE applications.id = ?`
    )
    .get(Number(req.params.id));

  // Only the creator who applied, or the brand that owns the campaign, may open it.
  const userId = req.session.user.id;
  const isMine =
    application && (role === 'creator' ? application.creator_id === userId : application.brand_id === userId);
  if (!isMine) {
    return res.status(404).json({ error: 'Application not found.' });
  }
  if (!DISPUTE_STATUSES.includes(application.status)) {
    return res.status(400).json({
      error: 'A dispute can only be opened while the application is Accepted, Content Submitted or Revision Requested.',
    });
  }
  const alreadyOpen = db
    .prepare("SELECT id FROM disputes WHERE application_id = ? AND status = 'Open'")
    .get(application.id);
  if (alreadyOpen) {
    return res.status(400).json({ error: 'This application already has an open dispute.' });
  }

  const result = db
    .prepare('INSERT INTO disputes (application_id, opened_by, opened_by_role, reason) VALUES (?, ?, ?, ?)')
    .run(application.id, userId, role, reason);

  notify(
    role === 'creator' ? application.brand_id : application.creator_id,
    req.session.user.name + ' raised a dispute on "' + application.campaign_title + '"'
  );
  notifyAdmins('New dispute on "' + application.campaign_title + '" by ' + req.session.user.name);

  res.json({ dispute: db.prepare('SELECT * FROM disputes WHERE id = ?').get(Number(result.lastInsertRowid)) });
});

// Brand or creator: disputes on my own applications, with the admin's decision once resolved
app.get('/api/disputes/mine', requireLogin, (req, res) => {
  const role = req.session.user.role;
  if (role !== 'brand' && role !== 'creator') {
    return res.status(403).json({ error: 'Only brands and creators have disputes.' });
  }

  const filter = role === 'creator' ? 'applications.creator_id = ?' : 'campaigns.brand_id = ?';
  const rows = db
    .prepare(
      `SELECT disputes.id, disputes.application_id, disputes.opened_by_role, disputes.reason,
              disputes.status, disputes.decision, disputes.decided_at, disputes.created_at,
              campaigns.title AS campaign_title
       FROM disputes
       JOIN applications ON applications.id = disputes.application_id
       JOIN campaigns ON campaigns.id = applications.campaign_id
       WHERE ${filter}
       ORDER BY disputes.id DESC`
    )
    .all(req.session.user.id);
  res.json({ disputes: rows });
});

// Admin: list disputes. Optional filter: ?status=Open or ?status=Resolved
app.get('/api/admin/disputes', requireRole('admin'), (req, res) => {
  let sql =
    `SELECT disputes.id, disputes.application_id, disputes.opened_by_role, disputes.reason,
            disputes.status, disputes.decision, disputes.created_at,
            campaigns.title AS campaign_title,
            creator.name AS creator_name, brand.name AS brand_name
     FROM disputes
     JOIN applications ON applications.id = disputes.application_id
     JOIN campaigns ON campaigns.id = applications.campaign_id
     JOIN users AS creator ON creator.id = applications.creator_id
     JOIN users AS brand ON brand.id = campaigns.brand_id`;
  const params = [];

  if (req.query.status) {
    sql += ' WHERE disputes.status = ?';
    params.push(req.query.status);
  }
  sql += ' ORDER BY disputes.id';

  res.json({ disputes: db.prepare(sql).all(...params) });
});

// Admin: one dispute with both sides of the story
app.get('/api/admin/disputes/:id', requireRole('admin'), (req, res) => {
  const dispute = db.prepare('SELECT * FROM disputes WHERE id = ?').get(Number(req.params.id));
  if (!dispute) {
    return res.status(404).json({ error: 'Dispute not found.' });
  }

  const application = db.prepare('SELECT * FROM applications WHERE id = ?').get(dispute.application_id);
  const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(application.campaign_id);
  const creator = db
    .prepare(
      `SELECT users.id, users.name, users.email,
              profiles.niche, profiles.followers, profiles.engagement_rate, profiles.sample_link
       FROM users LEFT JOIN profiles ON profiles.user_id = users.id
       WHERE users.id = ?`
    )
    .get(application.creator_id);
  const brand = db
    .prepare(
      `SELECT users.id, users.name, users.email,
              brand_profiles.business_name, brand_profiles.industry, brand_profiles.description
       FROM users LEFT JOIN brand_profiles ON brand_profiles.user_id = users.id
       WHERE users.id = ?`
    )
    .get(campaign.brand_id);

  res.json({ dispute: dispute, application: application, campaign: campaign, creator: creator, brand: brand });
});

// Admin: record the decision, which closes the dispute
app.post('/api/admin/disputes/:id/resolve', requireRole('admin'), (req, res) => {
  const decision = ((req.body && req.body.decision) || '').trim();
  if (!decision) {
    return res.status(400).json({ error: 'Write the decision for both parties.' });
  }
  if (decision.length > 2000) {
    return res.status(400).json({ error: 'The decision can be at most 2000 characters.' });
  }

  const dispute = db.prepare('SELECT * FROM disputes WHERE id = ?').get(Number(req.params.id));
  if (!dispute) {
    return res.status(404).json({ error: 'Dispute not found.' });
  }
  if (dispute.status !== 'Open') {
    return res.status(400).json({ error: 'This dispute is already resolved.' });
  }

  db.prepare(
    "UPDATE disputes SET status = 'Resolved', decision = ?, decided_by = ?, decided_at = CURRENT_TIMESTAMP WHERE id = ?"
  ).run(decision, req.session.user.id, dispute.id);
  logAdminAction(req, 'dispute_resolved', 'dispute', dispute.id, decision);
  const parties = db
    .prepare(
      `SELECT applications.creator_id, campaigns.brand_id, campaigns.title
       FROM applications JOIN campaigns ON campaigns.id = applications.campaign_id
       WHERE applications.id = ?`
    )
    .get(dispute.application_id);
  notify(parties.creator_id, 'Dispute on "' + parties.title + '" was resolved');
  notify(parties.brand_id, 'Dispute on "' + parties.title + '" was resolved');

  res.json({ id: dispute.id, status: 'Resolved' });
});

app.listen(PORT, () => {
  console.log('Server running at http://localhost:' + PORT);
});