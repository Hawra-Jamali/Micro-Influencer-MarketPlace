/* actions.js - everything that happens when a user clicks a button or submits a form.
   Each action calls the Express API, then asks the server for fresh data (refresh) and redraws the page. */

/* ---------- Navigation, search and filters ---------- */
function go(tab) {
  ui.tab = tab; ui.cid = null; ui.q = ''; ui.f = 'All'; ui.sort = 'match'; ui.bell = false; render(); window.scrollTo(0, 0);
  quietRefresh(tab);
}
function openCampaign(id) {
  if (id !== null) ui.tab = 'campaigns'; ui.cid = id; ui.bell = false; render(); window.scrollTo(0, 0);
  if (id !== null) act(async () => { await loadMatches(id); if (ui.cid === id) render(); });
  else quietRefresh(ui.tab);
}
/* fetch fresh data in the background when you open a page; redraw only if you are not typing */
async function quietRefresh(tab) {
  if (!S.me) return;
  try {
    await refresh();
    const typing = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (ui.tab === tab && !typing && !document.querySelector('.overlay')) render();
  } catch (e) {}
}
function setQ(v) { ui.q = v; refreshList(); }          /* typing in a search box: only the list is redrawn */
function setF(v) { ui.f = v; render(); }               /* filter chip */
function setSort(v) { ui.sort = v; render(); }
function refreshList() { const el = document.getElementById('list'); if (el && LISTS[ui.tab]) el.innerHTML = LISTS[ui.tab](); }

/* ---------- Notifications bell ---------- */
function redrawBell() { const w = document.querySelector('.bell-wrap'); if (w) w.outerHTML = bell(); }
function toggleBell() { ui.bell = !ui.bell; redrawBell(); }
function readNotifs() {
  S.notifs.forEach(n => n.read = true); redrawBell();
  api('POST', '/api/notifications/read').catch(() => {});
}
document.addEventListener('click', e => { if (ui.bell && !e.target.closest('.bell-wrap')) { ui.bell = false; redrawBell(); } });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') document.querySelectorAll('.overlay').forEach(o => o.remove());
  if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
    const q = document.getElementById('q'); if (q) { e.preventDefault(); q.focus(); }
  }
});
/* new notifications arrive while you are logged in: check every 30 seconds */
setInterval(async () => {
  if (!S.me || document.hidden) return;
  try { await loadNotifs(); redrawBell(); } catch (e) {}
}, 30000);

/* ---------- Pop-up boxes in the centre of the screen ---------- */
function confirmBox(msg, onYes, yesLabel) {
  const d = document.createElement('div');
  d.className = 'overlay';
  d.innerHTML = `<div class="modal"><h3>Please confirm</h3><p>${esc(msg)}</p>
    <div class="acts"><button class="btn gray" id="cNo">Cancel</button><button class="btn" id="cYes">${esc(yesLabel || 'OK')}</button></div></div>`;
  document.body.appendChild(d);
  d.querySelector('#cNo').onclick = () => d.remove();
  d.querySelector('#cYes').onclick = () => { d.remove(); onYes(); };
}
function askBox(title, placeholder, onSubmit, yesLabel) {
  const d = document.createElement('div');
  d.className = 'overlay';
  d.innerHTML = `<div class="modal"><h3>${esc(title)}</h3><textarea id="aText" rows="4" placeholder="${esc(placeholder)}"></textarea>
    <div class="acts"><button class="btn gray" id="aNo">Cancel</button><button class="btn" id="aYes">${esc(yesLabel || 'Submit')}</button></div></div>`;
  document.body.appendChild(d);
  const ta = d.querySelector('#aText'); ta.focus();
  d.querySelector('#aNo').onclick = () => d.remove();
  d.querySelector('#aYes').onclick = () => {
    const v = ta.value.trim();
    if (!v) { ta.classList.add('bad'); return; }
    d.remove(); onSubmit(v);
  };
}

/* ---------- Password fields ---------- */
function togglePw(btn) {
  const input = btn.parentElement.querySelector('input');
  const show = input.type === 'password';
  input.type = show ? 'text' : 'password';
  btn.classList.toggle('on', show);
  btn.title = show ? 'Hide password' : 'Show password';
}
function checkMatch(el) {
  const form = el.closest('form');
  const p = form.querySelector('[name=password]'), c = form.querySelector('[name=confirm]');
  const bad = c.value !== '' && p.value !== c.value;
  form.querySelector('.pw-err').textContent = bad ? 'Password did not match' : '';
  c.classList.toggle('bad', bad);
}

/* ---------- Account ---------- */
async function startSession(u) {
  S.session = u.id;
  S.me = { id: u.id, name: u.name, role: u.role, gender: u.gender || '', email: '' };
  S.users = []; S.campaigns = []; S.applications = []; S.disputes = []; S.audit = []; S.notifs = []; S.scores = {}; S.stats = null;
  rememberUser(S.me);
  ui = freshUi();
  try { S.me.email = (await api('GET', '/api/account')).account.email; } catch (e) {}
  await refresh();
  S.booting = false;
  render();
}
function doLogin(e) {
  const f = fd(e);
  return act(async () => {
    const u = await api('POST', '/api/login', { email: f.email.trim(), password: f.password });
    await startSession(u);
    say('Welcome back, ' + u.name + '!');
  });
}
function doRegister(e) {
  const f = fd(e);
  if (f.password.length < 8) return say('Password must be at least 8 characters.', 'error');
  if (f.password !== f.confirm) { checkMatch(e.target.confirm); e.target.confirm.focus(); return; }
  return act(async () => {
    await api('POST', '/api/register', { name: f.name.trim(), email: f.email.trim(), password: f.password, role: f.role, gender: f.gender });
    const u = await api('POST', '/api/login', { email: f.email.trim(), password: f.password });
    await startSession(u);
    if (f.role === 'creator') { ui.tab = 'profile'; render(); }
    say(f.role === 'creator' ? 'Account created. Complete your profile so an admin can approve it.' : 'Account created. You can create your first campaign now.');
  });
}
async function logout() {
  try { await api('POST', '/api/logout'); } catch (e) {}
  S.session = null; S.me = null; ui = freshUi(); render();
}

/* Forgot password: there is no email service yet, so the server prints the code in its terminal window */
function sendResetCode(e) {
  const f = fd(e);
  return act(async () => {
    await api('POST', '/api/forgot-password', { email: f.email.trim() });
    ui.resetEmail = f.email.trim(); render();
    say('If this email has an account, a reset code was created.');
  });
}
function resetPassword(e) {
  const f = fd(e);
  if (f.password.length < 8) return say('Password must be at least 8 characters.', 'error');
  if (f.password !== f.confirm) { checkMatch(e.target.confirm); e.target.confirm.focus(); return; }
  return act(async () => {
    await api('POST', '/api/reset-password', { email: ui.resetEmail, code: f.code.trim(), password: f.password });
    ui.resetEmail = ''; ui.tab = 'login'; render();
    say('Password changed. Please login with your new password.');
  });
}

/* ---------- Brand ---------- */
function createCampaign(e) {
  const publish = e.submitter && e.submitter.value === 'publish';
  const f = fd(e);
  if (+f.minF > +f.maxF) return say('Min followers cannot be more than max followers.', 'error');
  if (publish) confirmBox('Do you want to directly publish this campaign?', () => addCampaign(f, true), 'Publish');
  else addCampaign(f, false);
}
function addCampaign(f, publish) {
  return act(async () => {
    const { campaign } = await api('POST', '/api/campaigns', {
      title: f.title, deliverables: f.content, niche: f.niche, budget: +f.budget,
      min_followers: +f.minF, max_followers: +f.maxF, deadline: f.deadline
    });
    if (publish) {
      try { await api('POST', '/api/campaigns/' + campaign.id + '/publish'); }
      catch (err) { await refresh(); render(); return say('Saved as Draft, but it could not be published: ' + err.message, 'error'); }
    }
    await refresh(); render();
    say(publish ? 'Campaign published. Creators can see it now.' : 'Campaign saved as Draft. Publish it when you are ready.');
  });
}
function publishDraft(id) {
  confirmBox('Do you want to directly publish this campaign?', () => act(async () => {
    await api('POST', '/api/campaigns/' + id + '/publish');
    await refresh(); render(); say('Campaign is now Open.');
  }), 'Publish');
}
function cancelCampaign(id) {
  confirmBox('Cancel this campaign? Creators will no longer see it.', () => act(async () => {
    await api('POST', '/api/campaigns/' + id + '/cancel');
    await refresh(); render(); say('Campaign is now Cancelled.');
  }), 'Yes, cancel');
}

/* one function for every application change; each status maps to one API call */
function setApp(id, status, note) {
  const calls = {
    'Accepted': () => api('POST', '/api/applications/' + id + '/decision', { decision: 'accepted' }),
    'Rejected': () => api('POST', '/api/applications/' + id + '/decision', { decision: 'rejected', reason: note }),
    'Approved': () => api('POST', '/api/applications/' + id + '/review', { decision: 'approved', comment: note }),
    'Revision Requested': () => api('POST', '/api/applications/' + id + '/review', { decision: 'revision', comment: note }),
    'Withdrawn': () => api('POST', '/api/applications/' + id + '/withdraw')
  };
  return act(async () => { await calls[status](); await refresh(); render(); say('Application: ' + status); });
}
function requestRevision(id) {
  const a = S.applications.find(x => x.id === id);
  if (a.revisions >= 3) return say('Maximum 3 revision rounds reached. Approve the content or raise a dispute.', 'error');
  askBox('Request a revision', 'What should the creator change?', note => setApp(id, 'Revision Requested', note), 'Send request');
}

/* ---------- Creator ---------- */
function saveProfile(e) {
  const f = fd(e), u = me();
  return act(async () => {
    await api('PUT', '/api/profile', { niche: f.niche, followers: +f.followers, engagement_rate: +f.engagement, sample_link: f.link.trim() });
    if (f.name.trim() && f.name.trim() !== u.name) {
      const { account } = await api('PUT', '/api/account', { name: f.name.trim(), email: u.email });
      u.name = account.name; rememberUser(u);
    }
    await refresh(); render();
    say(me().status === 'Pending' ? 'Profile saved. It stays Pending until an admin approves it.' : 'Profile saved.');
  });
}
function apply(cid) {
  const u = me();
  if (u.status !== 'Approved') return say('Only approved creators can apply.', 'error');
  askBox('Apply to this campaign', 'Write a short message to the brand...', msg => act(async () => {
    await api('POST', '/api/campaigns/' + cid + '/apply', { message: msg });
    await refresh(); render(); say('Application sent.');
  }), 'Send application');
}
function submitContent(id) {
  const d = document.createElement('div');
  d.className = 'overlay';
  d.innerHTML = `<div class="modal"><h3>Submit your content</h3>
    <label>Content link</label><input id="sLink" placeholder="https://instagram.com/p/...">
    <label>Note (optional)</label><textarea id="sNote" rows="3" placeholder="Anything the brand should know..."></textarea>
    <div class="acts"><button class="btn gray" id="sNo">Cancel</button><button class="btn" id="sYes">Submit</button></div></div>`;
  document.body.appendChild(d);
  const link = d.querySelector('#sLink'); link.focus();
  d.querySelector('#sNo').onclick = () => d.remove();
  d.querySelector('#sYes').onclick = () => {
    if (!/^https?:\/\/\S+$/.test(link.value.trim())) { link.classList.add('bad'); return say('The link must start with http:// or https://', 'error'); }
    act(async () => {
      await api('POST', '/api/applications/' + id + '/submit', { link: link.value.trim(), note: d.querySelector('#sNote').value.trim() });
      d.remove(); await refresh(); render(); say('Application: Content Submitted');
    });
  };
}

/* ---------- Dispute (brand or creator) ---------- */
function raiseDispute(appId) {
  askBox('Raise a dispute', 'Describe the problem...', r => fileDispute(appId, r), 'Send to admin');
}
function fileDispute(appId, reason) {
  return act(async () => {
    await api('POST', '/api/applications/' + appId + '/dispute', { reason });
    await refresh(); render(); say('Dispute sent to the admin.');
  });
}
function reportProblem() {
  const u = me();
  const apps = S.applications.filter(a => ['Accepted', 'Content Submitted', 'Revision Requested'].includes(a.status));
  if (!apps.length) return say('You have no active collaboration to report a problem about.', 'error');
  const d = document.createElement('div');
  d.className = 'overlay';
  d.innerHTML = `<div class="modal"><h3>Report a problem</h3>
    <label>Which collaboration?</label>
    <select id="rpApp">${apps.map(a => `<option value="${a.id}">${esc(camp(a.campaignId).title)} - ${esc(user(u.role === 'creator' ? camp(a.campaignId).brandId : a.creatorId).name)}</option>`).join('')}</select>
    <label>What went wrong?</label><textarea id="rpText" rows="4" placeholder="Describe the problem..."></textarea>
    <div class="acts"><button class="btn gray" id="rpNo">Cancel</button><button class="btn" id="rpYes">Send to admin</button></div></div>`;
  document.body.appendChild(d);
  d.querySelector('#rpNo').onclick = () => d.remove();
  d.querySelector('#rpYes').onclick = () => {
    const t = d.querySelector('#rpText');
    if (!t.value.trim()) { t.classList.add('bad'); return; }
    const id = +d.querySelector('#rpApp').value; d.remove(); fileDispute(id, t.value.trim());
  };
}

/* ---------- Admin ---------- */
function setCreator(id, status) {
  const u = user(id);
  if (status === 'Rejected') {
    return askBox('Reject this profile', 'Reason shown to the creator...', reason => act(async () => {
      await api('POST', '/api/admin/profiles/' + id + '/review', { decision: 'rejected', reason });
      await refresh(); render(); say('Creator Rejected.');
    }), 'Reject');
  }
  if (status === 'Suspended') {
    return confirmBox('Suspend ' + u.name + '? They will be signed out and cannot log in.', () => act(async () => {
      await api('POST', '/api/admin/users/' + id + '/suspend', {});
      await refresh(); render(); say('Creator Suspended.');
    }), 'Suspend');
  }
  /* Approved: a suspended account is reactivated, otherwise the profile is approved */
  return act(async () => {
    if (u.status === 'Suspended') await api('POST', '/api/admin/users/' + id + '/reactivate', {});
    else await api('POST', '/api/admin/profiles/' + id + '/review', { decision: 'approved' });
    await refresh(); render(); say(u.status === 'Suspended' ? 'Creator reactivated.' : 'Creator Approved.');
  });
}
function resolveDispute(id) {
  askBox('Resolve dispute', 'Write the decision for both sides...', r => act(async () => {
    await api('POST', '/api/admin/disputes/' + id + '/resolve', { decision: r });
    await refresh(); render(); say('Dispute resolved.');
  }), 'Resolve');
}
const WKEYS = ['niche', 'followers', 'engagement', 'rating'];
function weightsChanged() { /* sliders: show each value and the total, allow save only at 100% */
  let sum = 0;
  WKEYS.forEach(k => { const v = +document.querySelector('[name=' + k + ']').value; sum += v; document.getElementById('v_' + k).textContent = v + '%'; });
  const t = document.getElementById('wsum');
  t.textContent = 'Total: ' + sum + '%'; t.className = 'wsum ' + (sum === 100 ? 'okk' : 'bad');
  document.getElementById('wsave').disabled = sum !== 100;
}
function saveWeights(e) {
  const f = fd(e);
  return act(async () => {
    await api('PUT', '/api/admin/weights', { niche: +f.niche / 100, follower: +f.followers / 100, engagement: +f.engagement / 100, rating: +f.rating / 100 });
    await refresh(); render(); say('Weights saved.');
  });
}

/* ---------- Start: if the browser still has a valid login, go straight in ---------- */
async function boot() {
  try { await startSession(await api('GET', '/api/me')); }
  catch (e) { S.booting = false; render(); }
}
