/* store.js - what the screen knows (a copy of what the server told us), helpers, toasts, and the API caller.
   All real data now lives in the Express backend + SQLite. Nothing is saved in the browser except the theme. */

const NICHES = ['Food', 'Fashion', 'Tech', 'Beauty', 'Fitness', 'Travel', 'Gaming', 'Education', 'Lifestyle', 'Other'];

/* S = the copy of server data used to draw the screen. refresh() fills it. */
let S = {
  booting: true,
  session: null,      /* id of the logged-in user, or null */
  me: null,           /* the logged-in user: { id, name, email, role, gender, + creator profile fields } */
  users: [],          /* people we have heard about (creators / brands), so we can show their names */
  genders: { 'Sara Khan': 'female' }, /* name -> gender, used only for the avatar picture */
  campaigns: [], applications: [], disputes: [], audit: [], notifs: [],
  scores: {},         /* 'campaignId:creatorId' -> { total, why }   (brand side, from the server) */
  weights: { niche: 0.4, followers: 0.25, engagement: 0.25, rating: 0.1 },
  stats: null         /* admin only: platform counts */
};

/* ui = what the screen is showing right now (not saved) */
const freshUi = () => ({ tab: 'home', cid: null, q: '', f: 'All', sort: 'match', bell: false, resetEmail: '' });
let ui = freshUi();

/* ---------- Theme (dark / light) ---------- */
function setTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  try { localStorage.setItem('mim_theme', t); } catch (e) {}
}
function toggleTheme() { setTheme(document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light'); render(); }
(function () { let t = 'dark'; try { t = localStorage.getItem('mim_theme') || 'dark'; } catch (e) {} setTheme(t); })();

/* ---------- Helpers ---------- */
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const me = () => S.me;
const user = id => S.users.find(u => u.id === id) || { id, name: 'Unknown user', role: '', niche: '', followers: 0, engagement: 0 };
const camp = id => S.campaigns.find(c => c.id === id) || { id, title: 'Unknown campaign', niche: '', budget: 0, minF: 0, maxF: 0, content: '', deadline: '', status: '' };
const badge = s => `<span class="badge ${esc(s.split(' ')[0])}">${esc(s)}</span>`;
const fd = e => { e.preventDefault(); return Object.fromEntries(new FormData(e.target)); };
const sumObj = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

function timeAgo(ts) {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return m + ' min ago';
  const h = Math.floor(m / 60);
  return h < 24 ? h + ' h ago' : Math.floor(h / 24) + ' d ago';
}
function daysLeft(d) {
  const n = Math.ceil((new Date(d) - new Date()) / 86400000);
  return n < 0 ? 'Deadline passed' : n === 0 ? 'Due today' : n + ' days left';
}
/* SQLite writes times as "2026-11-28 10:15:00" in UTC */
const dbTime = s => new Date(String(s).replace(' ', 'T') + 'Z').getTime();

/* ---------- Toast messages (small popups) ---------- */
function say(msg, type) {
  let box = document.getElementById('toasts');
  if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
  const t = document.createElement('div');
  t.className = 'toast ' + (type || 'ok');
  t.innerHTML = `<span class="ti">${type === 'error' ? '!' : '✓'}</span><div>${esc(msg)}</div>`;
  box.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 3400);
}

/* ---------- Talking to the server ---------- */
async function api(method, url, body) {
  const opt = { method, credentials: 'same-origin', headers: {} };
  if (body !== undefined) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
  let res;
  try { res = await fetch(url, opt); } catch (e) { throw new Error('Cannot reach the server. Is it running?'); }
  let data = {};
  try { data = await res.json(); } catch (e) {}
  if (!res.ok) {
    /* 401 = not logged in (any more). 403 "suspended" = an admin suspended this account. */
    if (S.session && (res.status === 401 || /suspended/i.test(data.error || ''))) sessionLost(data.error);
    const err = new Error(data.error || 'Something went wrong.');
    err.status = res.status;
    throw err;
  }
  return data;
}
function sessionLost(msg) {
  S.session = null; S.me = null; ui = freshUi(); ui.tab = 'login';
  render(); say(msg || 'Please log in again.', 'error');
}
/* run an action; show any server error as a red toast */
async function act(fn) {
  try { await fn(); } catch (e) { if (e && e.message) say(e.message, 'error'); }
}

/* ---------- Turning server rows into the shapes the pages use ---------- */
function rememberUser(u) {
  const i = S.users.findIndex(x => x.id === u.id);
  if (i >= 0) Object.assign(S.users[i], u); else S.users.push(u);
  if (u.gender) S.genders[u.name] = u.gender;
}
const toCampaign = r => ({
  id: r.id, brandId: r.brand_id, title: r.title, niche: r.niche, budget: r.budget,
  minF: r.min_followers, maxF: r.max_followers, content: r.deliverables, deadline: r.deadline, status: r.status
});
const toApp = a => ({
  id: a.id, campaignId: a.campaign_id, creatorId: a.creator_id, status: a.status,
  message: a.message || '', link: a.content_link || '', linkNote: a.content_note || '',
  note: a.review_comment || a.rejection_reason || '', revisions: a.revision_count || 0
});
const toDispute = d => ({
  id: d.id, appId: d.application_id, status: d.status, reason: d.reason,
  resolution: d.decision || '', title: d.campaign_title || '',
  by: d.by || cap(d.opened_by_role || '')
});

/* ---------- Loading everything for the logged-in person ---------- */
async function loadNotifs() {
  const { notifications } = await api('GET', '/api/notifications');
  S.notifs = notifications.map(n => ({ id: n.id, text: n.text, read: !!n.is_read, time: dbTime(n.created_at) }));
}
async function loadMatches(cid) { /* brand: server-made scores for one campaign */
  const { matches } = await api('GET', '/api/campaigns/' + cid + '/matches');
  matches.forEach(m => {
    S.scores[cid + ':' + m.creator_id] = { total: Math.round(m.score), why: m.explanation };
    rememberUser({ id: m.creator_id, name: m.name, role: 'creator', gender: m.gender, niche: m.niche, followers: m.followers, engagement: m.engagement_rate });
  });
}
async function loadBrand() {
  const [mine, disp] = await Promise.all([api('GET', '/api/campaigns/mine'), api('GET', '/api/disputes/mine')]);
  S.campaigns = mine.campaigns.map(toCampaign);
  const lists = await Promise.all(mine.campaigns.map(c => api('GET', '/api/campaigns/' + c.id + '/applications')));
  S.applications = [];
  lists.forEach(l => l.applications.forEach(a => {
    S.applications.push(toApp(a));
    rememberUser({ id: a.creator_id, name: a.creator_name, role: 'creator', gender: a.creator_gender, niche: a.niche || '', followers: a.followers || 0, engagement: a.engagement_rate || 0, link: a.sample_link || '' });
  }));
  S.disputes = disp.disputes.map(toDispute);
  if (ui.cid) await loadMatches(ui.cid).catch(() => {});
}
async function loadCreator() {
  const [prof, camps, mine, disp] = await Promise.all([
    api('GET', '/api/profile'), api('GET', '/api/campaigns'), api('GET', '/api/applications/mine'), api('GET', '/api/disputes/mine')
  ]);
  const p = prof.profile;
  Object.assign(S.me, {
    hasProfile: !!p, status: p ? cap(p.status) : 'Pending',
    niche: p ? p.niche : '', followers: p ? p.followers : 0, engagement: p ? p.engagement_rate : 0,
    link: p ? p.sample_link : '', rejection: p && p.rejection_reason ? p.rejection_reason : ''
  });
  rememberUser(S.me);
  /* open campaigns, with my own match score from the server */
  S.campaigns = camps.campaigns.map(r => {
    rememberUser({ id: r.brand_id, name: r.business_name || r.brand_name, role: 'brand', gender: r.brand_gender });
    return Object.assign(toCampaign(r), { score: r.score, why: r.explanation });
  });
  /* my applications (the campaign may no longer be Open, so keep a small copy of it) */
  S.applications = mine.applications.map(a => {
    rememberUser({ id: a.brand_id, name: a.brand_name, role: 'brand', gender: a.brand_gender });
    if (!S.campaigns.some(c => c.id === a.campaign_id)) {
      S.campaigns.push({ id: a.campaign_id, brandId: a.brand_id, title: a.campaign_title, niche: a.campaign_niche, budget: a.campaign_budget, minF: 0, maxF: 0, content: '', deadline: a.deadline, status: a.campaign_status });
    }
    return toApp(a);
  });
  S.disputes = disp.disputes.map(toDispute);
}
async function loadAdmin() {
  const [cr, di, w, st, au] = await Promise.all([
    api('GET', '/api/admin/creators'), api('GET', '/api/admin/disputes'), api('GET', '/api/admin/weights'),
    api('GET', '/api/admin/stats'), api('GET', '/api/admin/audit?limit=100')
  ]);
  S.users = cr.creators.map(r => {
    const u = {
      id: r.user_id, name: r.name, email: r.email, role: 'creator', gender: r.gender, hasProfile: !!r.profile_status,
      status: !r.is_active ? 'Suspended' : r.profile_status ? cap(r.profile_status) : 'Pending',
      niche: r.niche || '', followers: r.followers || 0, engagement: r.engagement_rate || 0, link: r.sample_link || '', rejection: r.rejection_reason || ''
    };
    if (u.gender) S.genders[u.name] = u.gender;
    return u;
  });
  S.disputes = di.disputes.map(d => toDispute(Object.assign(d, { by: d.opened_by_role === 'creator' ? d.creator_name : d.brand_name })));
  const x = w.weights;
  S.weights = { niche: x.niche, followers: x.follower, engagement: x.engagement, rating: x.rating };
  S.stats = st;
  S.audit = au.entries.map(e => ({
    time: new Date(dbTime(e.created_at)).toLocaleString(), admin: e.admin_name,
    action: e.action.replace(/_/g, ' ') + (e.target_id ? ' #' + e.target_id : '') + (e.details ? ' - ' + e.details : '')
  }));
}
async function refresh() {
  if (!S.me) return;
  if (S.me.role === 'brand') await loadBrand();
  else if (S.me.role === 'creator') await loadCreator();
  else await loadAdmin();
  await loadNotifs();
}

/* ---------- Notifications ---------- */
const myNotifs = () => S.notifs;

/* ---------- Match score ----------
   The score is worked out by the SERVER (matching.js), using the admin's weights.
   Creators get it with each campaign; brands get it from /api/campaigns/:id/matches. */
function matchScore(c, u) {
  if (c.score !== undefined) return { total: Math.round(c.score), why: c.why };
  const s = S.scores[c.id + ':' + u.id];
  if (s) return s;
  return { total: 0, why: u.role === 'creator' && me().role === 'creator' ? 'Get approved to see your match score' : 'No score yet' };
}
