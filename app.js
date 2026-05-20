/**
 * PostPilot — AI Social Media Scheduler
 * Vanilla JS, no frameworks. Works everywhere.
 */

// ─── Toast Notification ───
function showToast(message, type = 'success') {
  const existing = document.querySelector('.postpilot-toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'postpilot-toast';
  toast.style.cssText = `
    position: fixed; top: 20px; right: 20px; z-index: 9999;
    padding: 14px 24px; border-radius: 10px; font-size: 14px;
    font-weight: 500; color: white; transform: translateX(120%);
    transition: transform 0.3s ease, opacity 0.3s ease;
    box-shadow: 0 4px 20px rgba(0,0,0,0.2);
    background: ${type === 'error' ? '#ef4444' : type === 'warning' ? '#f59e0b' : '#10b981'};
  `;
  toast.textContent = message;
  document.body.appendChild(toast);

  requestAnimationFrame(() => { toast.style.transform = 'translateX(0)'; });

  setTimeout(() => {
    toast.style.transform = 'translateX(120%)';
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ─── State ───
const state = {
  posts: JSON.parse(localStorage.getItem('postpilot_posts') || '[]'),
  currentPlatform: 'twitter',
  currentMonth: new Date(),
};

const PLATFORM_LIMITS = {
  twitter: 280,
  instagram: 2200,
  linkedin: 3000
};

// ─── Navigation ───
document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', e => {
    e.preventDefault();
    const page = item.dataset.page;
    showPage(page);

    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    item.classList.add('active');
  });
});

function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(page).classList.add('active');
  document.getElementById('page-title').textContent =
    page.charAt(0).toUpperCase() + page.slice(1);

  if (page === 'calendar') renderCalendar();
  if (page === 'dashboard') updateDashboard();
  if (page === 'analytics') renderAnalyticsCharts();
}

// ─── Platform Select ───
document.querySelectorAll('.platform-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.platform-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.currentPlatform = btn.dataset.platform;
    updateCharLimit();
    updatePreview();
  });
});

// ─── Character Counter ───
const contentArea = document.getElementById('post-content');
const charCount = document.getElementById('char-count');
const charLimitEl = document.getElementById('char-limit');

function updateCharLimit() {
  const limit = PLATFORM_LIMITS[state.currentPlatform];
  charLimitEl.textContent = limit;
  contentArea.setAttribute('maxlength', limit);
  const len = contentArea.value.length;
  charCount.textContent = len;
  updateCharColor(len, limit);
}

function updateCharColor(len, limit) {
  const pct = len / limit;
  if (pct >= 1) charCount.style.color = '#ef4444';
  else if (pct >= 0.9) charCount.style.color = '#f59e0b';
  else charCount.style.color = '#64748b';
}

contentArea.addEventListener('input', () => {
  const len = contentArea.value.length;
  const limit = PLATFORM_LIMITS[state.currentPlatform];
  charCount.textContent = len;
  updateCharColor(len, limit);
  updatePreview();
});

// ─── Templates ───
const templates = {
  'product-launch': `🚀 Introducing [Product Name] — the smartest way to [solve problem].

✨ Key benefits:
• [Benefit 1]
• [Benefit 2]
• [Benefit 3]

Join thousands who've already made the switch. Link in bio!`,
  'behind-scenes': `🎬 Behind the scenes...

Ever wondered what goes into [your process]? Here's a raw, unfiltered look at how we [create/build/do] [topic].

Spoiler: it's messier (and way more fun) than it looks.`,
  'tips': `💡 Quick tip: [Your tip here].

Save this for later and thank me tomorrow!

What's your best hack? Drop it below 👇`,
  'poll': `📊 Quick poll for you:

[Your question here]?

A) [Option A]
B) [Option B]
C) [Option C]

Let me know in the comments!`,
  'achievement': `🏆 Milestone unlocked!

We just hit [achievement]. Huge thanks to this amazing community — none of this would be possible without you.

Here's to the next one! 🥂`
};

function applyTemplate(key) {
  if (!key || !templates[key]) return;
  contentArea.value = templates[key];
  const len = contentArea.value.length;
  const limit = PLATFORM_LIMITS[state.currentPlatform];
  charCount.textContent = len;
  updateCharColor(len, limit);
  updatePreview();
}

// ─── Recurring Posts ───
function toggleRecurring() {
  const check = document.getElementById('recurring-check');
  const opts = document.getElementById('recurring-options');
  opts.classList.toggle('hidden', !check.checked);
}

function getRecurringDates(baseTime, interval, count = 4) {
  const dates = [];
  const base = new Date(baseTime);
  for (let i = 1; i <= count; i++) {
    const d = new Date(base);
    if (interval === 'daily') d.setDate(d.getDate() + i);
    else if (interval === 'weekly') d.setDate(d.getDate() + i * 7);
    else if (interval === 'monthly') d.setMonth(d.getMonth() + i);
    dates.push(d.toISOString().slice(0, 16));
  }
  return dates;
}

// ─── AI Hashtag Generation ───
const hashtagPool = {
  tech: ['#AI', '#Tech', '#Innovation', '#Startup', '#Coding', '#Developer', '#SaaS', '#Productivity'],
  business: ['#Entrepreneur', '#Business', '#Growth', '#Marketing', '#Brand', '#Strategy', '#Leadership'],
  creative: ['#Design', '#Creativity', '#Inspiration', '#Art', '#ContentCreator', '#Digital'],
  general: ['#Trending', '#Viral', '#Daily', '#Tips', '#MondayMotivation', '#WednesdayWisdom']
};

function generateHashtags() {
  const content = contentArea.value.toLowerCase();
  const chips = document.getElementById('hashtag-chips');

  let pool = [...hashtagPool.general];
  if (content.match(/ai|tech|code|dev|software|app/)) pool.push(...hashtagPool.tech);
  if (content.match(/business|money|growth|sales|market/)) pool.push(...hashtagPool.business);
  if (content.match(/design|art|create|visual|ui|ux/)) pool.push(...hashtagPool.creative);

  // Pick 3-5 random
  const selected = [];
  const count = 3 + Math.floor(Math.random() * 3);
  while (selected.length < count && pool.length > 0) {
    const idx = Math.floor(Math.random() * pool.length);
    const tag = pool.splice(idx, 1)[0];
    if (!selected.includes(tag)) selected.push(tag);
  }

  chips.innerHTML = selected.map(tag =>
    `<button class="chip" onclick="this.remove(); updatePreview();">${tag} ×</button>`
  ).join('');

  updatePreview();
}

// ─── Preview ───
function updatePreview() {
  const content = contentArea.value || 'Your post will appear here...';
  const hashtags = Array.from(document.querySelectorAll('.chip')).map(c => c.textContent.replace(' ×', '')).join(' ');

  document.getElementById('preview-content').textContent = content;
  document.getElementById('preview-hashtags').textContent = hashtags;

  const names = { twitter: '@lia', instagram: '@lia', linkedin: 'Lia' };
  const handles = { twitter: '𝕏', instagram: '📸', linkedin: '💼' };

  document.querySelector('.preview-handle').textContent =
    `${handles[state.currentPlatform]} ${names[state.currentPlatform]} · Now`;
}

// ─── Schedule Post ───
function schedulePost() {
  const content = contentArea.value.trim();
  const time = document.getElementById('schedule-time').value;

  if (!content) { showToast('Write something first!', 'error'); return; }
  if (!time) { showToast('Pick a schedule time!', 'error'); return; }

  const limit = PLATFORM_LIMITS[state.currentPlatform];
  if (content.length > limit) {
    showToast(`Too long for ${state.currentPlatform}! Limit is ${limit}.`, 'error');
    return;
  }

  const hashtags = Array.from(document.querySelectorAll('.chip')).map(c => c.textContent.replace(' ×', ''));
  const recurring = document.getElementById('recurring-check').checked;
  const interval = document.getElementById('recurring-interval').value;

  function makePost(scheduledFor) {
    return {
      id: Date.now().toString() + Math.random().toString(36).slice(2, 6),
      content,
      platform: state.currentPlatform,
      hashtags,
      scheduledFor,
      status: 'scheduled',
      createdAt: new Date().toISOString()
    };
  }

  state.posts.push(makePost(time));

  if (recurring) {
    const extraDates = getRecurringDates(time, interval, 4);
    extraDates.forEach(d => state.posts.push(makePost(d)));
  }

  savePosts();

  // Reset form
  contentArea.value = '';
  document.getElementById('schedule-time').value = '';
  document.getElementById('hashtag-chips').innerHTML = '';
  document.getElementById('template-select').value = '';
  document.getElementById('recurring-check').checked = false;
  document.getElementById('recurring-options').classList.add('hidden');
  charCount.textContent = '0';
  updatePreview();

  showToast(recurring ? '✅ 5 recurring posts scheduled!' : '✅ Post scheduled!');
  showPage('dashboard');
  updateDashboard();
}

function saveDraft() {
  const content = contentArea.value.trim();
  if (!content) { showToast('Nothing to save!', 'error'); return; }

  const draft = {
    id: 'draft-' + Date.now(),
    content,
    platform: state.currentPlatform,
    hashtags: Array.from(document.querySelectorAll('.chip')).map(c => c.textContent.replace(' ×', '')),
    status: 'draft',
    createdAt: new Date().toISOString()
  };

  state.posts.push(draft);
  savePosts();
  showToast('💾 Draft saved!');
}

function savePosts() {
  localStorage.setItem('postpilot_posts', JSON.stringify(state.posts));
}

// ─── Dashboard ───
function updateDashboard() {
  const scheduled = state.posts.filter(p => p.status === 'scheduled');
  const published = state.posts.filter(p => p.status === 'published');

  document.getElementById('stat-scheduled').textContent = scheduled.length;
  document.getElementById('stat-published').textContent = published.length;
  document.getElementById('stat-engagement').textContent = published.length * 47; // Mock
  document.getElementById('stat-hashtags').textContent =
    state.posts.reduce((sum, p) => sum + (p.hashtags?.length || 0), 0);

  // Upcoming list
  const upcoming = document.getElementById('upcoming-list');
  const upcomingPosts = scheduled
    .sort((a, b) => new Date(a.scheduledFor) - new Date(b.scheduledFor))
    .slice(0, 5);

  if (upcomingPosts.length === 0) {
    upcoming.innerHTML = '<div class="empty-state">No upcoming posts. Create one!</div>';
  } else {
    upcoming.innerHTML = upcomingPosts.map(post => {
      const platformEmoji = { twitter: '𝕏', instagram: '📸', linkedin: '💼' };
      const date = new Date(post.scheduledFor).toLocaleString('en', {
        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
      });

      return `
        <div class="post-item">
          <div class="post-platform">${platformEmoji[post.platform] || '📝'}</div>
          <div class="post-content">
            ${post.content.slice(0, 80)}${post.content.length > 80 ? '...' : ''}
            <div class="post-meta">Scheduled for ${date}</div>
          </div>
          <span class="post-status status-scheduled">Scheduled</span>
        </div>
      `;
    }).join('');
  }
}

// ─── Calendar ───
function renderCalendar() {
  const year = state.currentMonth.getFullYear();
  const month = state.currentMonth.getMonth();

  document.getElementById('calendar-month').textContent =
    state.currentMonth.toLocaleString('en', { month: 'long', year: 'numeric' });

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  let html = '';

  // Previous month days
  for (let i = firstDay - 1; i >= 0; i--) {
    html += `<div class="cal-day other-month">${daysInPrevMonth - i}</div>`;
  }

  // Current month days
  const today = new Date();
  const scheduledDates = state.posts
    .filter(p => p.status === 'scheduled')
    .map(p => new Date(p.scheduledFor).toDateString());

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = new Date(year, month, day).toDateString();
    const isToday = today.toDateString() === dateStr;
    const hasPost = scheduledDates.includes(dateStr);

    html += `<div class="cal-day ${isToday ? 'today' : ''} ${hasPost ? 'has-post' : ''}">${day}</div>`;
  }

  // Next month days
  const remaining = (7 - ((firstDay + daysInMonth) % 7)) % 7;
  for (let day = 1; day <= remaining; day++) {
    html += `<div class="cal-day other-month">${day}</div>`;
  }

  document.getElementById('calendar-days').innerHTML = html;
}

function changeMonth(delta) {
  state.currentMonth.setMonth(state.currentMonth.getMonth() + delta);
  renderCalendar();
}

// ─── Export Calendar (.ics) ───
function escapeICS(str) {
  return str.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

function formatICSDate(isoString) {
  const d = new Date(isoString);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

function exportCalendar() {
  const scheduled = state.posts.filter(p => p.status === 'scheduled');
  if (scheduled.length === 0) {
    showToast('No scheduled posts to export!', 'warning');
    return;
  }

  let ics = 'BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//PostPilot//Social Scheduler//EN\nCALSCALE:GREGORIAN\nMETHOD:PUBLISH\n';

  scheduled.forEach(post => {
    const start = formatICSDate(post.scheduledFor);
    const endDate = new Date(new Date(post.scheduledFor).getTime() + 60 * 60 * 1000);
    const end = formatICSDate(endDate.toISOString());
    ics += 'BEGIN:VEVENT\n';
    ics += `UID:post-${post.id}@postpilot.app\n`;
    ics += `DTSTART;TZID=UTC:${start}\n`;
    ics += `DTEND;TZID=UTC:${end}\n`;
    ics += `SUMMARY:${escapeICS('PostPilot: ' + post.platform.charAt(0).toUpperCase() + post.platform.slice(1) + ' Post')}\n`;
    ics += `DESCRIPTION:${escapeICS(post.content + (post.hashtags?.length ? '\\n\\n' + post.hashtags.join(' ') : ''))}\n`;
    ics += 'STATUS:CONFIRMED\n';
    ics += 'END:VEVENT\n';
  });

  ics += 'END:VCALENDAR';

  const blob = new Blob([ics], { type: 'text/calendar' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'postpilot-calendar.ics';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);

  showToast(`📥 Exported ${scheduled.length} events to .ics`);
}

// ─── Analytics Charts (Canvas) ───
function renderAnalyticsCharts() {
  renderEngagementChart();
  renderPlatformChart();
}

function renderEngagementChart() {
  const canvas = document.getElementById('engagement-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);

  const w = rect.width;
  const h = rect.height;
  const pad = { top: 20, right: 20, bottom: 30, left: 40 };
  const chartW = w - pad.left - pad.right;
  const chartH = h - pad.top - pad.bottom;

  // Mock data — last 7 days
  const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const likes = [120, 180, 150, 210, 260, 190, 310];
  const shares = [45, 60, 55, 80, 95, 70, 120];

  const maxVal = Math.max(...likes, ...shares);

  ctx.clearRect(0, 0, w, h);

  // Grid lines
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = pad.top + (chartH / 4) * i;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(w - pad.right, y);
    ctx.stroke();
  }

  // Bars
  const barCount = labels.length;
  const groupW = chartW / barCount;
  const barW = groupW * 0.3;
  const gap = 4;

  labels.forEach((label, i) => {
    const x = pad.left + i * groupW + groupW / 2;

    // Likes bar
    const lh = (likes[i] / maxVal) * chartH;
    ctx.fillStyle = '#6366f1';
    roundRect(ctx, x - barW - gap / 2, pad.top + chartH - lh, barW, lh, 4);
    ctx.fill();

    // Shares bar
    const sh = (shares[i] / maxVal) * chartH;
    ctx.fillStyle = '#10b981';
    roundRect(ctx, x + gap / 2, pad.top + chartH - sh, barW, sh, 4);
    ctx.fill();

    // Label
    ctx.fillStyle = '#64748b';
    ctx.font = '12px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, h - 8);
  });
}

function renderPlatformChart() {
  const canvas = document.getElementById('platform-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);

  const w = rect.width;
  const h = rect.height;
  const pad = { top: 20, right: 20, bottom: 30, left: 50 };
  const chartW = w - pad.left - pad.right;
  const chartH = h - pad.top - pad.bottom;

  // Count posts per platform
  const counts = {
    twitter: state.posts.filter(p => p.platform === 'twitter').length,
    instagram: state.posts.filter(p => p.platform === 'instagram').length,
    linkedin: state.posts.filter(p => p.platform === 'linkedin').length
  };

  // If no data, show mock data so chart looks real
  const data = [
    counts.twitter || 3,
    counts.instagram || 5,
    counts.linkedin || 2
  ];
  const labels = ['𝕏 Twitter', '📸 Instagram', '💼 LinkedIn'];
  const colors = ['#6366f1', '#ec4899', '#0ea5e9'];

  const maxVal = Math.max(...data, 1);

  ctx.clearRect(0, 0, w, h);

  const barCount = data.length;
  const barW = chartW / barCount * 0.5;
  const step = chartW / barCount;

  data.forEach((val, i) => {
    const bh = (val / maxVal) * chartH;
    const x = pad.left + i * step + (step - barW) / 2;
    const y = pad.top + chartH - bh;

    ctx.fillStyle = colors[i];
    roundRect(ctx, x, y, barW, bh, 6);
    ctx.fill();

    // Value on top
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 13px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(val, x + barW / 2, y - 8);

    // Label
    ctx.fillStyle = '#64748b';
    ctx.font = '12px Inter, sans-serif';
    ctx.fillText(labels[i], x + barW / 2, h - 8);
  });
}

function roundRect(ctx, x, y, w, h, r) {
  if (w < 2 * r) r = w / 2;
  if (h < 2 * r) r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ─── Init ───
function init() {
  // Set default schedule time to tomorrow same time
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setMinutes(tomorrow.getMinutes() - tomorrow.getTimezoneOffset());
  document.getElementById('schedule-time').value = tomorrow.toISOString().slice(0, 16);

  updateCharLimit();
  updateDashboard();
}

init();
