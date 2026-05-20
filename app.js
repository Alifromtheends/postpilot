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
}

// ─── Platform Select ───
document.querySelectorAll('.platform-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.platform-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.currentPlatform = btn.dataset.platform;
    updatePreview();
  });
});

// ─── Character Counter ───
const contentArea = document.getElementById('post-content');
const charCount = document.getElementById('char-count');

contentArea.addEventListener('input', () => {
  const len = contentArea.value.length;
  charCount.textContent = len;
  charCount.style.color = len > 260 ? '#ef4444' : len > 240 ? '#f59e0b' : '#64748b';
  updatePreview();
});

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
  
  const hashtags = Array.from(document.querySelectorAll('.chip')).map(c => c.textContent.replace(' ×', ''));
  
  const post = {
    id: Date.now().toString(),
    content,
    platform: state.currentPlatform,
    hashtags,
    scheduledFor: time,
    status: 'scheduled',
    createdAt: new Date().toISOString()
  };
  
  state.posts.push(post);
  savePosts();
  
  // Reset form
  contentArea.value = '';
  document.getElementById('schedule-time').value = '';
  document.getElementById('hashtag-chips').innerHTML = '';
  charCount.textContent = '0';
  updatePreview();
  
  showToast('✅ Post scheduled!');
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

// ─── Init ───
function init() {
  // Set default schedule time to tomorrow same time
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setMinutes(tomorrow.getMinutes() - tomorrow.getTimezoneOffset());
  document.getElementById('schedule-time').value = tomorrow.toISOString().slice(0, 16);
  
  updateDashboard();
}

init();
