/* views.js - builds the HTML for every page, then render() puts it on the screen */

/* ---------- Icons (simple line icons) ---------- */
const ICONS = {
  home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  clipboard: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
  chart: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
  bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  money: '<line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>',
  inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>'
};
const ico = (n, s) => `<svg width="${s || 18}" height="${s || 18}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</svg>`;

/* ---------- Small building blocks ---------- */
const AV = {
  male: '<rect width="100" height="100" fill="#5f8a7c"/><path d="M16 100V80Q16 69 30 66H70Q84 69 84 80V100Z" fill="#fafafa"/><rect x="43" y="50" width="14" height="20" fill="#f3d5b5"/><circle cx="31" cy="43" r="4.5" fill="#f3d5b5"/><circle cx="69" cy="43" r="4.5" fill="#f3d5b5"/><ellipse cx="50" cy="42" rx="19" ry="22" fill="#f3d5b5"/><path d="M30 41Q27 17 50 16Q73 17 70 41Q66 31 58 29Q46 34 34 32Q31 35 30 41Z" fill="#333"/>',
  female: '<rect width="100" height="100" fill="#bdbdbd"/><path d="M25 82Q21 50 28 30Q36 11 50 11Q64 11 72 30Q79 50 75 82Q66 76 66 66H34Q34 76 25 82Z" fill="#000"/><rect x="44" y="50" width="12" height="18" fill="#f6c9bc"/><path d="M12 100Q14 76 34 68L50 86L66 68Q86 76 88 100Z" fill="#3d5278"/><path d="M38 68L50 86L62 68L56 62H44Z" fill="#fff"/><ellipse cx="50" cy="42" rx="17" ry="22" fill="#f8cfc4"/><path d="M33 40Q36 20 50 21Q64 20 67 40Q58 28 50 30Q42 28 33 40Z" fill="#000"/>'
};
function face(name, size) {
  let h = 0;
  for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const g = S.genders[name] || (h % 2 ? 'female' : 'male');
  return `<div class="face ${size || ''}"><svg viewBox="0 0 100 100" width="100%" height="100%">${AV[g]}</svg></div>`;
}
const ring = (n, size) => `<span class="ring ${size || ''}" style="--p:${n}" title="Match score"><b>${n}</b></span>`;
const tag = (icon, text) => `<span class="tag">${ico(icon, 14)}${esc(text)}</span>`;
const empty = (icon, title, sub) => `<div class="empty">${ico(icon, 34)}<b>${title}</b><span class="muted">${sub}</span></div>`;
const kpi = (n, label, icon, color) => `<div class="kpi"><div class="kic" style="--c:${color}">${ico(icon, 20)}</div><div><b data-count="${n}">${n}</b><span>${label}</span></div></div>`;
const searchBox = ph => `<div class="search">${ico('search', 18)}<input id="q" value="${esc(ui.q)}" placeholder="${ph}   ( press / )" oninput="setQ(this.value)"></div>`;
const chips = opts => `<div class="chips">${opts.map(o => `<button class="chip ${o === ui.f ? 'on' : ''}" data-f="${esc(o)}" onclick="setF(this.dataset.f)">${esc(o)}</button>`).join('')}</div>`;

function donut(items, label) {
  const total = items.reduce((s, i) => s + i.v, 0);
  let off = 25;
  const segs = total ? items.map(i => {
    const p = i.v / total * 100;
    const s = `<circle r="15.9155" cx="21" cy="21" fill="none" stroke="${i.c}" stroke-width="5" stroke-dasharray="${p} ${100 - p}" stroke-dashoffset="${off}"/>`;
    off -= p; return s;
  }).join('') : '';
  return `<div class="donut-box"><div class="donut"><svg viewBox="0 0 42 42"><circle r="15.9155" cx="21" cy="21" fill="none" stroke="var(--line)" stroke-width="5"/>${segs}</svg>
    <div class="dc"><b>${total}</b><span>${label}</span></div></div>
    <div class="legend">${items.map(i => `<div><i style="background:${i.c}"></i>${i.l}<b>${i.v}</b></div>`).join('')}</div></div>`;
}
function bars(items) {
  const max = Math.max(1, ...items.map(i => i.v));
  return `<div class="bars">${items.map(i => `<div class="bar"><b>${i.v}</b><i style="--h:${Math.round(i.v / max * 100)};background:${i.c}"></i><span>${i.l}</span></div>`).join('')}</div>`;
}
function stepper(a) { /* Applied > Accepted > Submitted > Approved */
  const idx = { 'Pending': 0, 'Accepted': 1, 'Revision Requested': 1, 'Content Submitted': 2, 'Approved': 3 }[a.status];
  const dead = idx === undefined, doneN = a.status === 'Approved' ? 4 : idx;
  return `<div class="stepper ${dead ? 'dead' : ''}">${['Applied', 'Accepted', 'Submitted', 'Approved'].map((s, i) => {
    const cls = dead ? '' : (i < doneN ? 'done' : i === idx ? 'cur' : '');
    return `<div class="stp ${cls}"><i>${cls === 'done' ? ico('check', 14) : i + 1}</i><span>${s}</span></div>`;
  }).join('')}</div>`;
}

/* ---------- Public pages ---------- */
function publicHome() {
  return `
  <section class="hero">
    <div>
      <span class="pill">For small brands and micro-influencers</span>
      <h1>Find the right creator.<br><span class="grad">Grow your small brand.</span></h1>
      <p>Micro-Influencer Marketplace connects small brands with micro-influencers, matches them with a clear score, and tracks every collaboration until the content is approved.</p>
      <button class="btn big" onclick="go('register')">Join now</button>
      <button class="btn outline big" onclick="go('login')">Login</button>
    </div>
    <div class="hero-r">
      <div class="card glow float1">
        <div class="row" style="align-items:center">
          <div class="rowflex">${face('Sara Khan')}<div><b>Sara Khan</b><div class="muted">Beauty creator, 5,200 followers</div></div></div>
          ${ring(92)}
        </div>
        <p class="muted">Why this match: same niche, followers within range, engagement 4.5%, rating 4.6/5</p>
        <span class="badge Approved">Verified by admin</span>
      </div>
      <div class="card float2"><div class="rowflex"><span class="ti">✓</span><div><b>Application accepted</b><div class="muted">Winter Skincare Reel</div></div></div></div>
    </div>
  </section>

  <section class="strip">
    <div><b>0%</b><span>Transaction fees</span></div>
    <div><b>0-100</b><span>Clear match score</span></div>
    <div><b>3</b><span>Revision rounds</span></div>
    <div><b>3</b><span>Roles: Brand, Creator, Admin</span></div>
  </section>

  <section class="bento">
    <div class="card b1"><div class="bic">${ico('chart', 22)}</div><h3>Transparent matching</h3><p class="muted">Every creator gets a score from 0 to 100 with a short reason. Admins decide how much each factor counts.</p>
      <div class="rowflex" style="margin-top:12px">${ring(92, 'sm')}${ring(74, 'sm')}${ring(58, 'sm')}${ring(31, 'sm')}</div></div>
    <div class="card b2"><div class="bic">${ico('clipboard', 22)}</div><h3>Track every stage</h3><p class="muted">Applied, accepted, submitted, approved. Everyone sees the same progress.</p>
      ${stepper({ status: 'Content Submitted' })}</div>
    <div class="card b3"><div class="bic">${ico('bell', 22)}</div><h3>Instant notifications</h3><p class="muted">Know when someone applies, content arrives, or a revision is requested.</p></div>
    <div class="card b4"><div class="bic">${ico('shield', 22)}</div><h3>Trusted by design</h3><p class="muted">Admins verify creators, resolve disputes and keep an audit log of every action.</p></div>
  </section>

  <section class="card cta"><div><h2>Ready to start?</h2><p class="muted">Create a free account in a minute.</p></div><button class="btn big" onclick="go('register')">Join now</button></section>`;
}

/* Password box with a show/hide eye. check=true also checks "password did not match" while typing */
function pwInput(name, check) {
  return `<div class="pw"><input name="${name}" type="password" required${check ? ' oninput="checkMatch(this)"' : ''}>
    <button type="button" class="eye" title="Show password" onclick="togglePw(this)">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/><line class="slash" x1="3" y1="21" x2="21" y2="3"/></svg>
    </button></div>`;
}
function authWrap(inner) {
  return `<div class="auth2">
    <div class="auth-art"><div>
      <span class="pill">Micro-Influencer Marketplace</span>
      <h2>Match. Collaborate. <span class="grad">Approve.</span></h2>
      <p>One simple place for small brands and micro-creators to find each other and finish great work.</p>
      <div class="card" style="margin:0"><div class="rowflex">${face('Sara Khan')}<div class="grow"><b>Sara Khan</b><div class="muted">Beauty creator</div></div>${ring(92, 'sm')}</div></div>
    </div></div>
    <div class="auth-form">${inner}</div>
  </div>`;
}
function loginView() {
  return authWrap(`<h2>Welcome back</h2><p class="muted">Login to your account</p>
    <form onsubmit="doLogin(event)">
      <label>Email</label><input name="email" type="email" required>
      <label>Password</label>${pwInput('password')}
      <p><span class="link" onclick="go('forgot')">Forgot password?</span></p>
      <button class="btn" style="width:100%">Login</button>
    </form>
    <p>New here? <span class="link" onclick="go('register')">Join now</span></p>`);
}
function registerView() {
  return authWrap(`<h2>Join the marketplace</h2><p class="muted">Create your free account</p>
    <form onsubmit="doRegister(event)">
      <label>Name</label><input name="name" required>
      <label>Email</label><input name="email" type="email" required>
      <label>Password</label>${pwInput('password', true)}
      <div class="hint">At least 8 characters.</div>
      <label>Confirm password</label>${pwInput('confirm', true)}
      <div class="field-err pw-err"></div>
      <label>I am a</label><select name="role"><option value="brand">Brand</option><option value="creator">Creator</option></select>
      <label>Gender</label><select name="gender"><option value="male">Male</option><option value="female">Female</option></select>
      <div class="btnrow"><button class="btn" style="width:100%">Register</button></div>
    </form>
    <p>Already have an account? <span class="link" onclick="go('login')">Login</span></p>`);
}
function forgotView() {
  if (!ui.resetEmail) {
    return authWrap(`<h2>Forgot password</h2><p class="muted">Enter your account email and we will create a reset code.</p>
      <form onsubmit="sendResetCode(event)">
        <label>Email</label><input name="email" type="email" required>
        <div class="btnrow"><button class="btn" style="width:100%">Send reset code</button></div>
      </form>
      <p><span class="link" onclick="go('login')">Back to login</span></p>`);
  }
  return authWrap(`<h2>Reset password</h2>
    <div class="codebox">A reset code was created for <b>${esc(ui.resetEmail)}</b>. There is no email service yet, so the code is printed in the <b>server terminal</b> window. Enter it below.</div>
    <form onsubmit="resetPassword(event)">
      <label>Reset code</label><input name="code" required>
      <label>New password</label>${pwInput('password', true)}
      <label>Confirm new password</label>${pwInput('confirm', true)}
      <div class="field-err pw-err"></div>
      <div class="btnrow"><button class="btn" style="width:100%">Change password</button></div>
    </form>
    <p><span class="link" onclick="ui.resetEmail='';go('login')">Cancel</span></p>`);
}

/* ---------- Help (everyone) ---------- */
function helpList() {
  const q = ui.q.toLowerCase();
  const groups = FAQ.filter(g => ui.f === 'All' || g.group === ui.f)
    .map(g => ({ g: g.group, items: g.items.filter(i => (i.q + ' ' + i.a).toLowerCase().includes(q)) })).filter(x => x.items.length);
  return groups.map(x => `<div class="card"><h3>${esc(x.g)}</h3>
    ${x.items.map(i => `<details><summary>${esc(i.q)}</summary><p>${esc(i.a)}</p></details>`).join('')}</div>`).join('')
    || empty('search', 'No answers found', 'Try a different word.');
}
function helpView() {
  return `<div class="toolbar">${searchBox('Search questions')}</div>
    ${chips(['All', ...FAQ.map(g => g.group)])}
    <div id="list">${helpList()}</div>`;
}

/* ---------- Dashboards (Home after login) ---------- */
function hello(u, text, buttons) {
  return `<div class="card hello"><div class="rowflex">${face(u.name, 'big')}<div class="grow"><h2>Welcome back, ${esc(u.name)}</h2><p class="muted" style="margin:0">${text}</p></div><div>${buttons}</div></div></div>`;
}
function brandHome(u) {
  const mine = S.campaigns.filter(c => c.brandId === u.id);
  const apps = S.applications.filter(a => mine.some(c => c.id === a.campaignId));
  const n = st => apps.filter(a => a.status === st).length;
  const review = apps.filter(a => a.status === 'Content Submitted');
  const row = a => { const c = camp(a.campaignId), cr = user(a.creatorId); return `<div class="lrow">${face(cr.name)}<div class="grow"><b>${esc(cr.name)}</b><div class="muted">${esc(c.title)}</div></div>${badge(a.status)}<button class="btn gray sm" onclick="openCampaign(${c.id})">View</button></div>`; };
  return hello(u, 'Here is how your campaigns are doing.', `<button class="btn" onclick="go('campaigns')">${ico('plus', 16)} New campaign</button>`) + `
  <div class="kpis">${kpi(mine.length, 'Campaigns', 'send', '#8b5cf6')}${kpi(mine.filter(c => c.status === 'Open').length, 'Open now', 'check', '#10b981')}
    ${kpi(apps.length, 'Applications', 'inbox', '#06b6d4')}${kpi(review.length, 'To review', 'clock', '#f59e0b')}</div>
  <div class="two">
    <div class="card"><h3>Applications by stage</h3>${bars([
      { l: 'Pending', v: n('Pending'), c: '#f59e0b' }, { l: 'Accepted', v: n('Accepted'), c: '#06b6d4' }, { l: 'In review', v: n('Content Submitted'), c: '#8b5cf6' },
      { l: 'Revision', v: n('Revision Requested'), c: '#ec4899' }, { l: 'Approved', v: n('Approved'), c: '#10b981' }])}</div>
    <div class="card"><h3>Needs your attention</h3>${review.map(row).join('') || empty('check', 'All caught up', 'No content is waiting for your review.')}</div>
  </div>
  <div class="card"><h3>Recent applicants</h3>${apps.slice(-4).reverse().map(row).join('') || empty('inbox', 'No applicants yet', 'Publish a campaign and creators will start applying.')}</div>`;
}
function completeness(u) { const c = [u.name, u.niche, u.followers > 0, u.engagement > 0, u.link]; return Math.round(c.filter(Boolean).length / c.length * 100); }
function creatorHome(u) {
  const apps = S.applications.filter(a => a.creatorId === u.id);
  const n = st => apps.filter(a => a.status === st).length;
  const top = S.campaigns.filter(c => c.status === 'Open').map(c => ({ c, m: matchScore(c, u) })).sort((x, y) => y.m.total - x.m.total).slice(0, 3);
  return hello(u, 'Find campaigns that fit you best.', `<button class="btn" onclick="go('browse')">${ico('search', 16)} Discover</button>`) + `
  <div class="kpis">${kpi(S.campaigns.filter(c => c.status === 'Open').length, 'Open campaigns', 'send', '#8b5cf6')}${kpi(apps.length, 'My applications', 'clipboard', '#06b6d4')}
    ${kpi(n('Approved'), 'Approved work', 'check', '#10b981')}${kpi(n('Revision Requested'), 'Revisions asked', 'clock', '#f59e0b')}</div>
  <div class="two">
    <div class="card"><h3>Profile strength</h3><div class="rowflex">${ring(completeness(u), 'lg')}<div><div>${badge(u.status)}</div>
      <p class="muted">${u.status === 'Approved' ? 'You are approved and can apply to campaigns.' : 'Complete your profile. An admin must approve it before you can apply.'}</p>
      <button class="btn outline sm" onclick="go('profile')">Edit profile</button></div></div></div>
    <div class="card"><h3>My applications</h3>${donut([
      { l: 'Pending', v: n('Pending'), c: '#f59e0b' }, { l: 'Accepted', v: n('Accepted') + n('Revision Requested'), c: '#06b6d4' },
      { l: 'In review', v: n('Content Submitted'), c: '#8b5cf6' }, { l: 'Approved', v: n('Approved'), c: '#10b981' }], 'total')}</div>
  </div>
  <div class="card"><h3>Top matches for you</h3>${top.map(({ c, m }) => `<div class="lrow">${face(user(c.brandId).name)}<div class="grow"><b>${esc(c.title)}</b><div class="muted">${esc(user(c.brandId).name)} · ${esc(c.niche)} · Rs ${c.budget}</div></div>${ring(m.total, 'sm')}<button class="btn gray sm" onclick="go('browse')">View</button></div>`).join('') || empty('search', 'No open campaigns', 'Check again soon.')}</div>`;
}
function adminHome(u) {
  const cr = S.users.filter(x => x.role === 'creator'), n = st => cr.filter(x => x.status === st).length;
  const pend = cr.filter(x => x.status === 'Pending' && x.hasProfile), disp = S.disputes.filter(d => d.status === 'Open');
  return hello(u, 'Keep the marketplace safe and fair.', `<button class="btn" onclick="go('creators')">${ico('users', 16)} Review creators</button>`) + `
  <div class="kpis">${kpi(pend.length, 'Creators to approve', 'users', '#f59e0b')}${kpi(disp.length, 'Open disputes', 'shield', '#f43f5e')}
    ${kpi(sumObj(S.stats.campaigns), 'Campaigns', 'send', '#8b5cf6')}${kpi(sumObj(S.stats.applications), 'Applications', 'inbox', '#06b6d4')}</div>
  <div class="two">
    <div class="card"><h3>Pending approvals</h3>${pend.map(x => `<div class="lrow">${face(x.name)}<div class="grow"><b>${esc(x.name)}</b><div class="muted">${esc(x.niche || 'No niche yet')} · ${x.followers} followers</div></div>
      <button class="btn green sm" onclick="setCreator(${x.id},'Approved')">Approve</button><button class="btn red sm" onclick="setCreator(${x.id},'Rejected')">Reject</button></div>`).join('') || empty('check', 'Nothing to approve', 'All creator profiles are reviewed.')}</div>
    <div class="card"><h3>Creators by status</h3>${donut([
      { l: 'Approved', v: n('Approved'), c: '#10b981' }, { l: 'Pending', v: n('Pending'), c: '#f59e0b' },
      { l: 'Rejected', v: n('Rejected'), c: '#f43f5e' }, { l: 'Suspended', v: n('Suspended'), c: '#8b5cf6' }], 'creators')}</div>
  </div>
  <div class="card"><h3>Open disputes</h3>${disp.map(d => `<div class="lrow"><div class="grow"><b>#${d.id}</b> ${esc(d.reason)}<div class="muted">by ${esc(d.by)}</div></div><button class="btn green sm" onclick="resolveDispute(${d.id})">Resolve</button></div>`).join('') || empty('shield', 'No open disputes', 'Everything is running smoothly.')}</div>`;
}
const loggedHome = u => ({ brand: brandHome, creator: creatorHome, admin: adminHome }[u.role])(u);

/* ---------- Brand ---------- */
function brandCampaignList() {
  const q = ui.q.toLowerCase();
  const list = S.campaigns.filter(c => c.brandId === me().id && (ui.f === 'All' || c.status === ui.f) && (c.title + ' ' + c.niche).toLowerCase().includes(q));
  return list.map(c => {
    const n = S.applications.filter(a => a.campaignId === c.id).length;
    return `<div class="card camp"><div class="row"><div><b class="ct">${esc(c.title)}</b> ${badge(c.status)}</div><span class="muted">${n} applicant${n === 1 ? '' : 's'}</span></div>
      <div class="tags">${tag('tag', c.niche)}${tag('money', 'Rs ' + c.budget)}${tag('users', c.minF + '-' + c.maxF)}${tag('clock', daysLeft(c.deadline))}</div>
      <div>${'<button class="btn outline sm" onclick="openCampaign(' + c.id + ')">Applicants board</button>'}
      ${c.status === 'Draft' ? `<button class="btn green sm" onclick="publishDraft(${c.id})">Publish</button>` : ''}
      ${['Draft', 'Open', 'In Progress'].includes(c.status) ? `<button class="btn red sm" onclick="cancelCampaign(${c.id})">Cancel</button>` : ''}</div></div>`;
  }).join('') || empty('send', 'No campaigns found', 'Change the search or create a new campaign.');
}
function brandCampaigns() {
  return `<div class="split">
    <section>
      <div class="toolbar">${searchBox('Search campaigns')}</div>
      ${chips(['All', 'Draft', 'Open', 'In Progress', 'Under Review', 'Completed', 'Cancelled'])}
      <div id="list">${brandCampaignList()}</div>
    </section>
    <aside><div class="card sticky"><h3>Create campaign</h3>
      <form onsubmit="createCampaign(event)">
        <label>Title</label><input name="title" placeholder="e.g. Winter Skincare Reel" required>
        <label>Niche</label><select name="niche">${NICHES.map(n => `<option>${n}</option>`).join('')}</select>
        <div class="grid2"><div><label>Budget (Rs)</label><input name="budget" type="number" min="0" required></div>
        <div><label>Deadline</label><input name="deadline" type="date" required></div>
        <div><label>Min followers</label><input name="minF" type="number" min="0" value="1000" required></div>
        <div><label>Max followers</label><input name="maxF" type="number" min="0" value="10000" required></div></div>
        <label>Required content</label>
        <textarea name="content" rows="3" placeholder="e.g. 1 Instagram reel (30 sec) showing the product, tag @ourbrand and use #WinterGlow in the caption." required></textarea>
        <div class="hint">Tell the creator exactly what to deliver: type of content, length, platform, tags or hashtags.</div>
        <div class="btnrow"><button class="btn outline" name="action" value="draft">Save as Draft</button><button class="btn" name="action" value="publish">Publish Now</button></div>
      </form></div></aside></div>`;
}
function kcard({ a, u, m }) {
  return `<div class="kcard"><div class="rowflex">${face(u.name)}<div class="grow"><b>${esc(u.name)}</b><div class="muted">${esc(u.niche || '-')} · ${u.followers} followers</div></div>${ring(m.total, 'sm')}</div>
    <p class="muted why">${esc(m.why)}</p>
    ${a.message ? `<div class="note">Message: ${esc(a.message)}</div>` : ''}${a.link ? `<div class="note">Content: <a href="${esc(a.link)}" target="_blank" rel="noopener">${esc(a.link)}</a>${a.linkNote ? ' - ' + esc(a.linkNote) : ''}</div>` : ''}${a.note ? `<div class="note">Note: ${esc(a.note)}</div>` : ''}
    <div class="muted">Revisions used: ${a.revisions}/3</div>
    <div>${a.status === 'Pending' ? `<button class="btn green sm" onclick="setApp(${a.id},'Accepted')">Accept</button><button class="btn red sm" onclick="setApp(${a.id},'Rejected')">Reject</button>` : ''}
    ${a.status === 'Content Submitted' ? `<button class="btn green sm" onclick="setApp(${a.id},'Approved')">Approve</button><button class="btn outline sm" onclick="requestRevision(${a.id})">Revision</button>` : ''}
    ${['Accepted', 'Content Submitted', 'Revision Requested'].includes(a.status) ? `<button class="btn gray sm" onclick="raiseDispute(${a.id})">Dispute</button>` : ''}</div></div>`;
}
function campaignDetail() {
  const c = camp(ui.cid);
  const items = S.applications.filter(a => a.campaignId === c.id).map(a => ({ a, u: user(a.creatorId), m: matchScore(c, user(a.creatorId)) })).sort((x, y) => y.m.total - x.m.total);
  const col = (st, label) => { const l = items.filter(i => i.a.status === st); return `<div class="col"><div class="col-h"><span>${label}</span><b>${l.length}</b></div>${l.map(kcard).join('') || '<div class="col-empty">Nothing here</div>'}</div>`; };
  const closed = items.filter(i => ['Rejected', 'Withdrawn'].includes(i.a.status));
  return `<div class="rowflex" style="margin-bottom:14px"><button class="btn back" onclick="openCampaign(null)">${ico('back', 16)} Back</button>${badge(c.status)}
      <div class="tags" style="margin:0">${tag('tag', c.niche)}${tag('money', 'Rs ' + c.budget)}${tag('clock', daysLeft(c.deadline))}</div></div>
    <div class="board">${col('Pending', 'Pending')}${col('Accepted', 'Accepted')}${col('Content Submitted', 'In review')}${col('Revision Requested', 'Revision')}${col('Approved', 'Approved')}</div>
    ${closed.length ? `<div class="card" style="margin-top:14px"><h3>Closed</h3>${closed.map(i => `<div class="lrow">${face(i.u.name)}<div class="grow"><b>${esc(i.u.name)}</b></div>${badge(i.a.status)}</div>`).join('')}</div>` : ''}`;
}

/* ---------- Creator ---------- */
function browseList() {
  const u = me(), q = ui.q.toLowerCase();
  const sorters = { match: (x, y) => y.m.total - x.m.total, budget: (x, y) => y.c.budget - x.c.budget, deadline: (x, y) => new Date(x.c.deadline) - new Date(y.c.deadline) };
  const list = S.campaigns.filter(c => c.status === 'Open' && (ui.f === 'All' || c.niche === ui.f) && (c.title + ' ' + c.niche + ' ' + c.content + ' ' + user(c.brandId).name).toLowerCase().includes(q))
    .map(c => ({ c, m: matchScore(c, u) })).sort(sorters[ui.sort]);
  return `<div class="cards">${list.map(({ c, m }) => {
    const applied = S.applications.some(a => a.campaignId === c.id && a.creatorId === u.id), b = user(c.brandId);
    return `<div class="card camp"><div class="rowflex">${face(b.name)}<div class="grow"><b class="ct">${esc(c.title)}</b><div class="muted">by ${esc(b.name)}</div></div>${ring(m.total)}</div>
      <div class="tags">${tag('tag', c.niche)}${tag('money', 'Rs ' + c.budget)}${tag('users', c.minF + '-' + c.maxF)}${tag('clock', daysLeft(c.deadline))}</div>
      <p class="muted">Required: ${esc(c.content)}</p><p class="muted why">Match: ${esc(m.why)}</p>
      ${applied ? '<span class="badge Accepted">Applied</span>' : `<button class="btn" onclick="apply(${c.id})">Apply now</button>`}</div>`;
  }).join('')}</div>${list.length ? '' : empty('search', 'No campaigns found', 'Change the search or filters.')}`;
}
function creatorBrowse() {
  const u = me(), niches = [...new Set(S.campaigns.filter(c => c.status === 'Open').map(c => c.niche))];
  return `${u.status !== 'Approved' ? `<div class="flash">Your profile is <b>${esc(u.status)}</b>. You can browse, but you can apply only after an admin approves it.</div>` : ''}
    <div class="toolbar">${searchBox('Search campaigns, brands, niches')}
      <select class="sortsel" onchange="setSort(this.value)"><option value="match" ${ui.sort === 'match' ? 'selected' : ''}>Best match</option><option value="budget" ${ui.sort === 'budget' ? 'selected' : ''}>Highest budget</option><option value="deadline" ${ui.sort === 'deadline' ? 'selected' : ''}>Deadline soonest</option></select></div>
    ${chips(['All', ...niches])}<div id="list">${browseList()}</div>`;
}
function appsList() {
  const q = ui.q.toLowerCase();
  const list = S.applications.filter(a => a.creatorId === me().id && (ui.f === 'All' || a.status === ui.f) && camp(a.campaignId).title.toLowerCase().includes(q));
  return list.map(a => {
    const c = camp(a.campaignId);
    return `<div class="card"><div class="row"><div><b class="ct">${esc(c.title)}</b> ${badge(a.status)}<div class="muted">by ${esc(user(c.brandId).name)} · Revisions used: ${a.revisions}/3</div></div>
      <div>${['Accepted', 'Revision Requested'].includes(a.status) ? `<button class="btn green sm" onclick="submitContent(${a.id})">Submit content</button>` : ''}
      ${a.status === 'Pending' ? `<button class="btn red sm" onclick="setApp(${a.id},'Withdrawn')">Withdraw</button>` : ''}
      ${['Accepted', 'Content Submitted', 'Revision Requested'].includes(a.status) ? `<button class="btn gray sm" onclick="raiseDispute(${a.id})">Dispute</button>` : ''}</div></div>
      ${stepper(a)}${a.note ? `<div class="note">Brand note: ${esc(a.note)}</div>` : ''}</div>`;
  }).join('') || empty('clipboard', 'No applications found', 'Discover campaigns and apply to get started.');
}
function creatorApps() {
  return `<div class="toolbar">${searchBox('Search your applications')}</div>
    ${chips(['All', 'Pending', 'Accepted', 'Content Submitted', 'Revision Requested', 'Approved', 'Rejected', 'Withdrawn'])}
    <div id="list">${appsList()}</div>`;
}
function creatorProfile() {
  const u = me();
  return `<div class="split2">
    <div class="card pcard">${face(u.name, 'big')}<h2>${esc(u.name)}</h2>${badge(u.status)}
      <div style="margin:16px 0">${ring(completeness(u), 'lg')}</div><p class="muted">Profile strength. Fill every field to reach 100%.</p>
      <div class="tags" style="justify-content:center">${tag('tag', u.niche || 'No niche')}${tag('users', u.followers + ' followers')}</div></div>
    <div class="card"><h3>Edit profile</h3>${u.status === 'Rejected' && u.rejection ? `<div class="flash">Your profile was rejected: ${esc(u.rejection)}</div>` : ''}<p class="muted">Only approved creators can apply. Changing niche, followers or engagement sends your profile for approval again.</p>
      <form onsubmit="saveProfile(event)"><div class="grid2">
        <div><label>Name</label><input name="name" value="${esc(u.name)}" required></div>
        <div><label>Niche</label><select name="niche">${NICHES.map(n => `<option ${n === u.niche ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        <div><label>Followers</label><input name="followers" type="number" min="1" value="${u.followers || ''}" required></div>
        <div><label>Engagement rate (%)</label><input name="engagement" type="number" step="0.1" min="0" max="100" value="${u.engagement || ''}" required></div></div>
        <label>Sample link</label><input name="link" value="${esc(u.link)}" placeholder="https://instagram.com/yourname" required>
        <div class="hint">A link to your profile or your best work. It must start with http:// or https://</div>
        <div class="btnrow"><button class="btn">Save profile</button></div></form></div></div>`;
}
/* ---------- Disputes for brand and creator ---------- */
function myDisputeList() {
  const u = me();
  const list = S.disputes.filter(d => ui.f === 'All' || d.status === ui.f);
  return list.map(d => {
    return `<div class="card"><b>#${d.id}</b> ${badge(d.status)} <span class="muted">on "${esc(d.title)}" · filed by ${esc(d.by)}</span>
      <p>${esc(d.reason)}</p>${d.resolution ? `<div class="note">Admin decision: ${esc(d.resolution)}</div>` : ''}</div>`;
  }).join('') || empty('shield', 'No disputes', 'If something goes wrong in a collaboration, report it here.');
}
function myDisputes() {
  return `<div class="card hello"><div class="rowflex"><div class="grow"><h3 style="margin:0">Having a problem?</h3>
    <p class="muted" style="margin:0">Report it to the admin. They will review both sides and write a decision.</p></div>
    <button class="btn" onclick="reportProblem()">${ico('plus', 16)} Report a problem</button></div></div>
    ${chips(['All', 'Open', 'Resolved'])}<div id="list">${myDisputeList()}</div>`;
}
/* ---------- Admin ---------- */
function creatorsList() {
  const q = ui.q.toLowerCase();
  const list = S.users.filter(u => u.role === 'creator' && (ui.f === 'All' || u.status === ui.f) && (u.name + ' ' + (u.niche || '')).toLowerCase().includes(q));
  return list.map(u => `<div class="card"><div class="row"><div class="rowflex" style="align-items:flex-start">${face(u.name)}<div><b>${esc(u.name)}</b> ${badge(u.status)}<br>
      <span class="muted">${u.hasProfile ? esc(u.niche) + ' · ' + u.followers + ' followers · engagement ' + u.engagement + '%' : 'No profile submitted yet'} · ${esc(u.email)}</span>${u.link ? `<br><a class="muted" href="${esc(u.link)}" target="_blank" rel="noopener">${esc(u.link)}</a>` : ''}${u.status === 'Rejected' && u.rejection ? `<br><span class="muted">Reason: ${esc(u.rejection)}</span>` : ''}</div></div>
    <div>${u.status === 'Suspended' ? `<button class="btn green sm" onclick="setCreator(${u.id},'Approved')">Reactivate</button>` : ''}
    ${u.hasProfile && ['Pending', 'Rejected'].includes(u.status) ? `<button class="btn green sm" onclick="setCreator(${u.id},'Approved')">Approve</button>` : ''}
    ${u.hasProfile && u.status === 'Pending' ? `<button class="btn red sm" onclick="setCreator(${u.id},'Rejected')">Reject</button>` : ''}
    ${u.status === 'Approved' ? `<button class="btn red sm" onclick="setCreator(${u.id},'Suspended')">Suspend</button>` : ''}</div></div></div>`).join('')
    || empty('users', 'No creators found', 'Change the search or filter.');
}
function adminCreators() {
  return `<div class="toolbar">${searchBox('Search creators')}</div>${chips(['All', 'Pending', 'Approved', 'Rejected', 'Suspended'])}<div id="list">${creatorsList()}</div>`;
}
function disputesList() {
  const list = S.disputes.filter(d => ui.f === 'All' || d.status === ui.f);
  return list.map(d => `<div class="card"><div class="row"><div><b>#${d.id}</b> ${badge(d.status)} <span class="muted">on "${esc(d.title)}" by ${esc(d.by)}</span>
    <p>${esc(d.reason)}</p>${d.resolution ? `<div class="note">Resolution: ${esc(d.resolution)}</div>` : ''}</div>
    <div>${d.status === 'Open' ? `<button class="btn green sm" onclick="resolveDispute(${d.id})">Resolve</button>` : ''}</div></div></div>`).join('')
    || empty('shield', 'No disputes', 'Nothing to resolve here.');
}
function adminDisputes() { return `${chips(['All', 'Open', 'Resolved'])}<div id="list">${disputesList()}</div>`; }
function adminWeights() {
  const w = S.weights, sum = Math.round(Object.values(w).reduce((a, b) => a + b, 0) * 100);
  const rows = [['niche', 'Niche match'], ['followers', 'Follower range'], ['engagement', 'Engagement rate'], ['rating', 'Past rating']];
  return `<div class="two"><div class="card"><h3>Weights</h3><p class="muted">Drag the sliders. The four weights must add up to 100%.</p>
    <form onsubmit="saveWeights(event)">${rows.map(([k, l]) => `<div class="wrow"><div class="row" style="align-items:center"><label style="margin:0">${l}</label><b id="v_${k}">${Math.round(w[k] * 100)}%</b></div>
      <input type="range" name="${k}" min="0" max="100" step="5" value="${Math.round(w[k] * 100)}" oninput="weightsChanged()"></div>`).join('')}
      <div class="row" style="align-items:center;margin-top:16px"><span id="wsum" class="wsum ${sum === 100 ? 'okk' : 'bad'}">Total: ${sum}%</span><button class="btn" id="wsave" ${sum === 100 ? '' : 'disabled'}>Save weights</button></div></form></div>
    <div class="card"><h3>How the score works</h3><p class="muted">Each creator gets a score from 0 to 100 for every campaign.</p>
      <div class="lrow">${ico('tag', 20)}<div class="grow"><b>Niche match</b><div class="muted">Same niche as the campaign</div></div></div>
      <div class="lrow">${ico('users', 20)}<div class="grow"><b>Follower range</b><div class="muted">Followers inside the campaign range</div></div></div>
      <div class="lrow">${ico('chart', 20)}<div class="grow"><b>Engagement rate</b><div class="muted">Higher engagement scores better</div></div></div>
      <div class="lrow">${ico('check', 20)}<div class="grow"><b>Past rating</b><div class="muted">Rating from earlier work</div></div></div></div></div>`;
}
function auditList() {
  const q = ui.q.toLowerCase();
  const l = S.audit.filter(x => (x.admin + ' ' + x.action).toLowerCase().includes(q));
  return `<table><tr><th>Time</th><th>Admin</th><th>Action</th></tr>${l.map(x => `<tr><td>${esc(x.time)}</td><td>${esc(x.admin)}</td><td>${esc(x.action)}</td></tr>`).join('') || '<tr><td colspan="3" class="muted">No actions found.</td></tr>'}</table>`;
}
function adminStats() {
  const ap = st => S.stats.applications[st] || 0, cs = st => S.stats.campaigns[st] || 0;
  return `<div class="kpis">${kpi(S.stats.users.creator, 'Creators', 'users', '#8b5cf6')}${kpi(S.stats.users.brand, 'Brands', 'send', '#ec4899')}
    ${kpi(sumObj(S.stats.applications), 'Applications', 'inbox', '#06b6d4')}${kpi(S.disputes.filter(d => d.status === 'Open').length, 'Open disputes', 'shield', '#f43f5e')}</div>
  <div class="two"><div class="card"><h3>Campaigns by status</h3>${bars([
    { l: 'Draft', v: cs('Draft'), c: '#f59e0b' }, { l: 'Open', v: cs('Open'), c: '#10b981' }, { l: 'Active', v: cs('In Progress') + cs('Under Review'), c: '#06b6d4' },
    { l: 'Done', v: cs('Completed'), c: '#8b5cf6' }, { l: 'Cancelled', v: cs('Cancelled'), c: '#f43f5e' }])}</div>
  <div class="card"><h3>Applications by status</h3>${donut([
    { l: 'Pending', v: ap('Pending'), c: '#f59e0b' }, { l: 'Accepted', v: ap('Accepted') + ap('Revision Requested'), c: '#06b6d4' },
    { l: 'In review', v: ap('Content Submitted'), c: '#8b5cf6' }, { l: 'Approved', v: ap('Approved'), c: '#10b981' }, { l: 'Closed', v: ap('Rejected') + ap('Withdrawn'), c: '#f43f5e' }], 'total')}</div></div>
  <div class="card"><h3>Audit log</h3><div class="toolbar">${searchBox('Search the audit log')}</div><div id="list">${auditList()}</div></div>`;
}

/* ---------- Page layout ---------- */
const LISTS = { campaigns: brandCampaignList, browse: browseList, apps: appsList, creators: creatorsList, disputes: disputesList, stats: auditList, help: helpList };
const NAV = {
   brand: [['home', 'Dashboard', 'home'], ['campaigns', 'Campaigns', 'send'], ['disputes', 'Disputes', 'shield'], ['help', 'Help', 'help']],
  creator: [['home', 'Dashboard', 'home'], ['browse', 'Discover', 'search'], ['apps', 'Applications', 'clipboard'], ['profile', 'Profile', 'user'], ['disputes', 'Disputes', 'shield'], ['help', 'Help', 'help']],
  admin: [['home', 'Dashboard', 'home'], ['creators', 'Creators', 'users'], ['disputes', 'Disputes', 'shield'], ['weights', 'Matching', 'sliders'], ['stats', 'Analytics', 'chart'], ['help', 'Help', 'help']]
};
const TITLES = {
  home: ['Dashboard', 'Here is what is happening today'], campaigns: ['Campaigns', 'Create, publish and manage your campaigns'],
  browse: ['Discover campaigns', 'Ranked by how well they match you'], apps: ['My applications', 'Track every collaboration'],
  profile: ['My profile', 'Keep it complete to get approved faster'], creators: ['Creators', 'Review and approve creator profiles'],
  disputes: ['Disputes', 'Resolve problems between brands and creators'], weights: ['Matching weights', 'Decide how much each factor counts'],
  stats: ['Analytics', 'Platform overview and audit log'], help: ['Help center', 'Ready-made answers to common questions']
};
const isLight = () => document.documentElement.getAttribute('data-theme') === 'light';

function bell() {
  const list = myNotifs(), unread = list.filter(n => !n.read).length;
  return `<div class="bell-wrap"><button class="icobtn" onclick="toggleBell()" title="Notifications">${ico('bell', 20)}${unread ? `<i class="dot">${unread}</i>` : ''}</button>
    ${ui.bell ? `<div class="drop"><div class="drop-h"><b>Notifications</b>${unread ? '<span class="link" onclick="readNotifs()">Mark all read</span>' : ''}</div>
      <div class="drop-l">${list.slice(0, 8).map(n => `<div class="nt ${n.read ? '' : 'new'}"><i class="nd"></i><div><div>${esc(n.text)}</div><small>${timeAgo(n.time)}</small></div></div>`).join('') || '<div class="empty-s">No notifications yet</div>'}</div></div>` : ''}</div>`;
}
function pageBody(u) {
  if (ui.tab === 'help') return helpView();
    if (ui.tab === 'disputes' && u.role !== 'admin') return myDisputes();
  if (ui.tab === 'home') return loggedHome(u);
  if (u.role === 'brand') return ui.cid ? campaignDetail() : brandCampaigns();
  if (u.role === 'creator') return { browse: creatorBrowse, apps: creatorApps, profile: creatorProfile }[ui.tab]();
  return { creators: adminCreators, disputes: adminDisputes, weights: adminWeights, stats: adminStats }[ui.tab]();
}
function shell(u) {
  const t = ui.cid ? ['Applicants board', camp(ui.cid).title] : TITLES[ui.tab];
  return `<div class="shell">
    <aside class="side">
      <div class="logo" onclick="go('home')"><i>Mi</i><span>Micro-Influencer</span></div>
      <nav class="snav">${NAV[u.role].map(([k, l, ic]) => `<button class="${ui.tab === k ? 'on' : ''}" onclick="go('${k}')">${ico(ic, 19)}<span>${l}</span></button>`).join('')}</nav>
      <div class="side-foot">
        <button class="snavbtn" onclick="toggleTheme()">${ico(isLight() ? 'moon' : 'sun', 19)}<span>${isLight() ? 'Dark mode' : 'Light mode'}</span></button>
        <div class="ucard">${face(u.name)}<div><b>${esc(u.name)}</b><small>${esc(u.role)}</small></div></div>
        <button class="snavbtn" onclick="logout()">${ico('logout', 19)}<span>Logout</span></button>
      </div>
    </aside>
    <div class="mcol">
      <header class="topbar"><div><h1>${esc(t[0])}</h1><p class="muted">${esc(t[1])}</p></div><div class="top-r">${bell()}${face(u.name)}</div></header>
      <main class="page">${pageBody(u)}</main>
    </div></div>`;
}
function publicShell() {
  const tabs = [['home', 'Home'], ['help', 'Help']];
  const page = { home: publicHome, login: loginView, register: registerView, forgot: forgotView, help: helpView }[ui.tab] || publicHome;
  return `<header class="ptop"><div class="ptop-in">
      <div class="logo" onclick="go('home')"><i>Mi</i><span>Micro-Influencer</span></div>
      <nav class="pnav">${tabs.map(([k, l]) => `<button class="${ui.tab === k ? 'on' : ''}" onclick="go('${k}')">${l}</button>`).join('')}</nav>
      <button class="icobtn" onclick="toggleTheme()" title="Switch theme">${ico(isLight() ? 'moon' : 'sun', 20)}</button>
      <button class="btn outline" onclick="go('login')">Login</button><button class="btn" onclick="go('register')">Join now</button>
    </div></header>
    <main class="pub ${['login', 'register', 'forgot'].includes(ui.tab) ? 'narrow' : ''}">${page()}</main>
    <footer class="foot">© 2026</footer>`;
}
function animateCounts() {
  document.querySelectorAll('[data-count]').forEach(el => {
    const end = +el.dataset.count; if (!end) return;
    const t0 = performance.now();
    (function step(t) { const p = Math.min(1, (t - t0) / 700); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); })(t0);
  });
}
function render() {
  const u = me();
  if (S.booting) { document.getElementById('app').innerHTML = '<div class="empty"><b>Loading...</b></div>'; return; }
  document.getElementById('app').innerHTML = u ? shell(u) : publicShell();
  animateCounts();
}
render();
boot();
