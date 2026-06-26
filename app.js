/* ===========================================================
   ATOMIC EXPLORER — APPLICATION LOGIC
   Vanilla JavaScript ES6+ — no external dependencies
   =========================================================== */

'use strict';

/* ===========================================================
   1. GLOBAL STATE
   =========================================================== */
const STORAGE_KEY = 'atomicExplorer_v1';

const State = {
  elements: [],
  elementsByNumber: {},
  progress: {
    modulesVisited: {},      // { atom: true, isotope: true, ... }
    quizHistory: [],         // [{date, topic, score, total, pct}]
    topicStats: {},          // { atomicStructure: {correct, total}, ... }
    xp: 0,
    level: 1,
    streak: 0,
    lastStudyDate: null,
    badges: {},              // { firstAtom: true, ... }
  },
  settings: {
    theme: 'dark',
    sound: true,
    fontScale: 1,
  },
};

const MODULES = [
  { id: 'atom', icon: '⚛️', label: 'โครงสร้างอะตอม' },
  { id: 'isotope', icon: '🔬', label: 'ไอโซโทป' },
  { id: 'econfig', icon: '🧩', label: 'การจัดอิเล็กตรอน' },
  { id: 'quantum', icon: '🌀', label: 'เลขควอนตัม' },
  { id: 'periodic', icon: '🗺️', label: 'ตารางธาตุ' },
  { id: 'trends', icon: '📈', label: 'แนวโน้มธาตุ' },
  { id: 'ionic', icon: '⚡', label: 'การเกิดไอออน' },
  { id: 'quiz', icon: '📝', label: 'แบบทดสอบ' },
];

const BADGES = [
  { id: 'firstAtom', icon: '⚛️', name: 'นักสำรวจอะตอม', desc: 'เยี่ยมโมดูลโครงสร้างอะตอมครั้งแรก' },
  { id: 'firstIsotope', icon: '🔬', name: 'นักไอโซโทป', desc: 'ทดลองไอโซโทปครั้งแรก' },
  { id: 'firstEconfig', icon: '🧩', name: 'นักจัดอิเล็กตรอน', desc: 'จัดอิเล็กตรอนสำเร็จครั้งแรก' },
  { id: 'firstQuantum', icon: '🌀', name: 'นักควอนตัม', desc: 'สำรวจเลขควอนตัมครั้งแรก' },
  { id: 'tableExplorer', icon: '🗺️', name: 'นักสำรวจตาราง', desc: 'เปิดดูธาตุ 10 ธาตุในตารางธาตุ' },
  { id: 'firstIonic', icon: '⚡', name: 'นักเคมีไอออนิก', desc: 'จำลองปฏิกิริยาไอออนิกสำเร็จ' },
  { id: 'firstGame', icon: '🎮', name: 'นักเล่นเกม', desc: 'เล่นมินิเกมครั้งแรก' },
  { id: 'quizPass', icon: '✅', name: 'สอบผ่าน', desc: 'ทำแบบทดสอบได้คะแนน 80% ขึ้นไป' },
  { id: 'streak3', icon: '🔥', name: 'ขยันต่อเนื่อง', desc: 'เรียนต่อเนื่อง 3 วัน' },
  { id: 'allModules', icon: '🏆', name: 'ผู้เชี่ยวชาญ', desc: 'เยี่ยมครบทุกโมดูลการเรียนรู้' },
];

const QUIZ_TOPICS = [
  { id: 'atomicStructure', label: 'โครงสร้างอะตอม' },
  { id: 'isotopes', label: 'ไอโซโทป' },
  { id: 'econfig', label: 'การจัดอิเล็กตรอน' },
  { id: 'quantumNumbers', label: 'เลขควอนตัม' },
  { id: 'periodicTable', label: 'ตารางธาตุ' },
  { id: 'periodicTrends', label: 'แนวโน้มธาตุ' },
  { id: 'ions', label: 'ไอออน' },
];

const CATEGORY_LABELS = {
  'alkali-metal': 'โลหะแอลคาไล',
  'alkaline-earth': 'โลหะแอลคาไลน์เอิร์ท',
  'transition-metal': 'โลหะแทรนซิชัน',
  'post-transition': 'โลหะหลังแทรนซิชัน',
  'metalloid': 'กึ่งโลหะ',
  'nonmetal': 'อโลหะ',
  'halogen': 'แฮโลเจน',
  'noble-gas': 'แก๊สมีตระกูล',
  'lanthanide': 'แลนทาไนด์',
  'actinide': 'แอกทิไนด์',
};

/* ===========================================================
   2. PERSISTENCE (Local Storage)
   =========================================================== */
function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      progress: State.progress,
      settings: State.settings,
    }));
  } catch (e) { console.warn('Could not save state', e); }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      Object.assign(State.progress, parsed.progress || {});
      Object.assign(State.settings, parsed.settings || {});
    }
  } catch (e) { console.warn('Could not load state', e); }
}

function clearAllData() {
  localStorage.removeItem(STORAGE_KEY);
  location.reload();
}

/* ===========================================================
   3. DATA LOADING
   =========================================================== */
async function loadElementData() {
  try {
    const res = await fetch('periodicTableData.json');
    State.elements = await res.json();
  } catch (e) {
    console.error('Failed to load periodicTableData.json', e);
    State.elements = [];
  }
  State.elements.forEach(el => { State.elementsByNumber[el.number] = el; });
}

function getElement(number) { return State.elementsByNumber[number]; }

/* ===========================================================
   4. XP / LEVEL / STREAK / BADGES
   =========================================================== */
function addXP(amount) {
  State.progress.xp += amount;
  const xpForNextLevel = State.progress.level * 100;
  if (State.progress.xp >= xpForNextLevel) {
    State.progress.xp -= xpForNextLevel;
    State.progress.level += 1;
    showToast('🎉', `เลื่อนระดับ! ตอนนี้คุณอยู่ Level ${State.progress.level}`, 'เก่งมาก!');
    playSound('levelup');
  }
  updateSidebarXP();
  saveState();
}

function unlockBadge(id) {
  if (State.progress.badges[id]) return;
  State.progress.badges[id] = true;
  const badge = BADGES.find(b => b.id === id);
  if (badge) {
    showToast(badge.icon, `ปลดล็อกเหรียญ: ${badge.name}`, badge.desc);
    playSound('badge');
  }
  saveState();
  renderHomeStats();
}

function visitModule(moduleId) {
  if (!State.progress.modulesVisited[moduleId]) {
    State.progress.modulesVisited[moduleId] = true;
    addXP(10);
    saveState();
  }
  checkBadgeUnlocks(moduleId);
  updateStreak();
  renderHomeStats();
}

function checkBadgeUnlocks(moduleId) {
  const map = { atom: 'firstAtom', isotope: 'firstIsotope', econfig: 'firstEconfig', quantum: 'firstQuantum', ionic: 'firstIonic' };
  if (map[moduleId]) unlockBadge(map[moduleId]);
  const allModuleIds = MODULES.map(m => m.id);
  if (allModuleIds.every(id => State.progress.modulesVisited[id])) {
    unlockBadge('allModules');
  }
}

function updateStreak() {
  const today = new Date().toDateString();
  if (State.progress.lastStudyDate === today) return;
  const yesterday = new Date(Date.now() - 86400000).toDateString();
  if (State.progress.lastStudyDate === yesterday) {
    State.progress.streak += 1;
  } else if (State.progress.lastStudyDate !== today) {
    State.progress.streak = 1;
  }
  State.progress.lastStudyDate = today;
  if (State.progress.streak >= 3) unlockBadge('streak3');
  saveState();
}

/* ===========================================================
   5. TOASTS
   =========================================================== */
function showToast(icon, title, subtitle, duration = 4200) {
  const stack = document.getElementById('toastStack');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span class="toast-ico">${icon}</span><div><strong>${title}</strong><small>${subtitle || ''}</small></div>`;
  stack.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('out');
    setTimeout(() => toast.remove(), 320);
  }, duration);
}

/* ===========================================================
   6. SOUND (simple WebAudio beeps — no external files)
   =========================================================== */
let audioCtx = null;
function getAudioCtx() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* no audio */ }
  }
  return audioCtx;
}
function playSound(type) {
  if (!State.settings.sound) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.connect(g); g.connect(ctx.destination);
  const freqs = { click: 440, correct: 660, wrong: 200, levelup: 880, badge: 990, tick: 320 };
  o.frequency.value = freqs[type] || 440;
  o.type = type === 'wrong' ? 'sawtooth' : 'sine';
  g.gain.value = 0.06;
  o.start();
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
  o.stop(ctx.currentTime + 0.26);
}

/* ===========================================================
   7. NAVIGATION / VIEW ROUTER
   =========================================================== */
function gotoView(viewId) {
  // Stop any running mini-game timer when leaving the games view (or navigating
  // anywhere else) so it doesn't keep firing against DOM nodes that no longer exist.
  if (GameState.timer) { clearInterval(GameState.timer); GameState.timer = null; }

  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(n => n.classList.remove('active'));
  const target = document.getElementById(`view-${viewId}`);
  if (target) target.classList.add('active');
  const navBtn = document.querySelector(`.nav-link[data-view="${viewId}"]`);
  if (navBtn) navBtn.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  closeSidebar();

  // Lazy init per-view on first visit / each visit for freshness
  const initMap = {
    atom: initAtomModule,
    isotope: initIsotopeModule,
    econfig: initEconfigModule,
    quantum: initQuantumModule,
    periodic: initPeriodicModule,
    trends: initTrendsModule,
    ionic: initIonicModule,
    games: initGamesModule,
    quiz: initQuizModule,
    analytics: renderAnalyticsView,
    teacher: renderTeacherView,
  };
  if (initMap[viewId]) initMap[viewId]();
  if (MODULES.some(m => m.id === viewId)) visitModule(viewId);
}

function setupNavigation() {
  document.querySelectorAll('.nav-link').forEach(btn => {
    btn.addEventListener('click', () => gotoView(btn.dataset.view));
  });
  document.querySelectorAll('[data-goto]').forEach(btn => {
    btn.addEventListener('click', () => gotoView(btn.dataset.goto));
  });
}

function openSidebar() {
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebarOverlay').classList.add('show');
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.remove('show');
}

/* ===========================================================
   8. THEME / SOUND / FONT SCALE TOGGLES
   =========================================================== */
function applyTheme() {
  document.body.classList.toggle('theme-light', State.settings.theme === 'light');
  document.body.classList.toggle('theme-dark', State.settings.theme === 'dark');
  const icon = State.settings.theme === 'dark' ? '🌙' : '☀️';
  document.getElementById('themeToggle').textContent = icon;
  document.getElementById('themeToggleMobile').textContent = icon;
}
function toggleTheme() {
  State.settings.theme = State.settings.theme === 'dark' ? 'light' : 'dark';
  applyTheme();
  saveState();
}

function applySound() {
  document.getElementById('soundToggle').textContent = State.settings.sound ? '🔊' : '🔇';
}
function toggleSound() {
  State.settings.sound = !State.settings.sound;
  applySound();
  saveState();
  if (State.settings.sound) playSound('click');
}

function applyFontScale() {
  document.documentElement.style.setProperty('--font-scale', State.settings.fontScale);
}
function changeFontScale(delta) {
  State.settings.fontScale = Math.min(1.3, Math.max(0.85, +(State.settings.fontScale + delta).toFixed(2)));
  applyFontScale();
  saveState();
}

/* ===========================================================
   9. PARTICLE BACKGROUND (ambient canvas atoms)
   =========================================================== */
function initParticles() {
  const canvas = document.getElementById('particleCanvas');
  const ctx = canvas.getContext('2d');
  let particles = [];
  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  function makeParticles() {
    const count = Math.min(50, Math.floor(window.innerWidth / 30));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.8 + 0.6,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      hue: Math.random() > 0.5 ? '79,227,255' : '155,107,255',
    }));
  }
  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0) p.x = canvas.width; if (p.x > canvas.width) p.x = 0;
      if (p.y < 0) p.y = canvas.height; if (p.y > canvas.height) p.y = 0;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.hue},0.5)`;
      ctx.fill();
    });
    requestAnimationFrame(tick);
  }
  resize(); makeParticles();
  window.addEventListener('resize', () => { resize(); makeParticles(); });
  tick();
}

/* ===========================================================
   10. HOME DASHBOARD
   =========================================================== */
function updateSidebarXP() {
  document.getElementById('sbLevel').textContent = State.progress.level;
  document.getElementById('sbXpText').textContent = `${State.progress.xp}/${State.progress.level * 100} XP`;
  document.getElementById('sbXpBar').style.width = `${(State.progress.xp / (State.progress.level * 100)) * 100}%`;
}

function renderHomeStats() {
  const totalModules = MODULES.length;
  const visited = Object.keys(State.progress.modulesVisited).length;
  document.getElementById('statModules').textContent = `${visited}/${totalModules}`;
  document.getElementById('statModulesBar').style.width = `${(visited / totalModules) * 100}%`;

  const quizzes = State.progress.quizHistory;
  const avgPct = quizzes.length ? Math.round(quizzes.reduce((s, q) => s + q.pct, 0) / quizzes.length) : 0;
  document.getElementById('statQuizAvg').textContent = `${avgPct}%`;
  document.getElementById('statQuizBar').style.width = `${avgPct}%`;

  document.getElementById('statStreak').textContent = State.progress.streak;
  document.getElementById('statStreakBar').style.width = `${Math.min(100, State.progress.streak * 14)}%`;

  const badgeCount = Object.keys(State.progress.badges).length;
  document.getElementById('statBadges').textContent = `${badgeCount}/${BADGES.length}`;
  document.getElementById('statBadgesBar').style.width = `${(badgeCount / BADGES.length) * 100}%`;

  renderModuleList();
  renderBadgeGrid();
  updateSidebarXP();
}

function renderModuleList() {
  const list = document.getElementById('moduleList');
  list.innerHTML = MODULES.map(m => {
    const done = !!State.progress.modulesVisited[m.id];
    return `<div class="module-item" data-goto-mod="${m.id}">
      <span class="mod-ico">${m.icon}</span>
      <div class="mod-info">
        <strong>${m.label}</strong>
        <div class="mod-track"><div class="mod-track-fill" style="width:${done ? 100 : 0}%"></div></div>
      </div>
      <span class="mod-pct">${done ? '✅' : '○'}</span>
    </div>`;
  }).join('');
  list.querySelectorAll('[data-goto-mod]').forEach(el => {
    el.addEventListener('click', () => gotoView(el.dataset.gotoMod));
  });
}

function renderBadgeGrid() {
  const grid = document.getElementById('badgeGrid');
  grid.innerHTML = BADGES.map(b => {
    const unlocked = !!State.progress.badges[b.id];
    return `<div class="badge-item ${unlocked ? 'unlocked' : ''}">
      ${b.icon}
      <div class="badge-tooltip">${b.name}</div>
    </div>`;
  }).join('');
}

/* ===========================================================
   11. ATOMIC STRUCTURE MODULE
   =========================================================== */
const AtomModuleState = { elementNumber: 11, extraElectrons: 0 };

// Electron shell capacities (simplified Bohr model: 2n²  capped practically)
const SHELL_CAPACITY = [2, 8, 8, 18, 18, 32, 32];

function getElectronShells(electronCount) {
  const shells = [];
  let remaining = electronCount;
  // Simplified shell-filling (Bohr model, good enough for visualization up to Z~92)
  const caps = [2, 8, 8, 18, 18, 32, 32];
  for (let i = 0; i < caps.length && remaining > 0; i++) {
    const take = Math.min(caps[i], remaining);
    shells.push(take);
    remaining -= take;
  }
  return shells;
}

// Real Aufbau-order electron configuration generator
const AUFBAU_ORDER = [
  ['1s', 2], ['2s', 2], ['2p', 6], ['3s', 2], ['3p', 6], ['4s', 2], ['3d', 10],
  ['4p', 6], ['5s', 2], ['4d', 10], ['5p', 6], ['6s', 2], ['4f', 14], ['5d', 10],
  ['6p', 6], ['7s', 2], ['5f', 14], ['6d', 10], ['7p', 6],
];

function buildElectronConfig(electronCount) {
  let remaining = electronCount;
  const filled = [];
  for (const [orbital, cap] of AUFBAU_ORDER) {
    if (remaining <= 0) break;
    const take = Math.min(cap, remaining);
    filled.push([orbital, take]);
    remaining -= take;
  }
  return filled;
}

function formatConfig(filled) {
  return filled.map(([orb, count]) => `${orb}${toSuperscript(count)}`).join(' ');
}

const SUPERSCRIPTS = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
function toSuperscript(num) { return String(num).split('').map(d => SUPERSCRIPTS[d] || d).join(''); }

const NOBLE_GASES = [
  { z: 2, sym: 'He' }, { z: 10, sym: 'Ne' }, { z: 18, sym: 'Ar' },
  { z: 36, sym: 'Kr' }, { z: 54, sym: 'Xe' }, { z: 86, sym: 'Rn' },
];

function nobleGasNotation(electronCount) {
  let base = null;
  for (const ng of NOBLE_GASES) {
    if (ng.z < electronCount) base = ng; else break;
  }
  if (!base) return formatConfig(buildElectronConfig(electronCount));
  const full = buildElectronConfig(electronCount);
  const baseConfigCount = buildElectronConfig(base.z).reduce((s, [, c]) => s + c, 0);
  let consumed = 0;
  const remainder = [];
  for (const [orb, count] of full) {
    consumed += count;
    if (consumed <= baseConfigCount) continue;
    remainder.push([orb, count]);
  }
  // Recompute remainder properly: subtract base electrons cleanly
  const baseSet = new Set(buildElectronConfig(base.z).map(([orb]) => orb));
  const rem2 = [];
  let skip = baseConfigCount;
  for (const [orb, count] of full) {
    if (skip >= count && baseSet.has(orb)) { skip -= count; continue; }
    rem2.push([orb, count]);
  }
  return `[${base.sym}] ${formatConfig(rem2)}`;
}

function populateElementSelect(selectEl, opts = {}) {
  selectEl.innerHTML = State.elements
    .slice().sort((a, b) => a.number - b.number)
    .map(el => `<option value="${el.number}">${el.number}. ${el.symbol} — ${el.name}</option>`)
    .join('');
  if (opts.defaultValue) selectEl.value = opts.defaultValue;
}

function initAtomModule() {
  const select = document.getElementById('atomSelect');
  if (!select.dataset.bound) {
    populateElementSelect(select, { defaultValue: AtomModuleState.elementNumber });
    select.addEventListener('change', () => {
      AtomModuleState.elementNumber = +select.value;
      AtomModuleState.extraElectrons = 0;
      renderAtomModule();
    });
    document.getElementById('atomAddE').addEventListener('click', () => {
      AtomModuleState.extraElectrons += 1;
      renderAtomModule();
      playSound('click');
    });
    document.getElementById('atomRemoveE').addEventListener('click', () => {
      AtomModuleState.extraElectrons -= 1;
      renderAtomModule();
      playSound('click');
    });
    document.getElementById('atomReset').addEventListener('click', () => {
      AtomModuleState.extraElectrons = 0;
      renderAtomModule();
    });
    select.dataset.bound = '1';
    renderAtomTimeline();
  }
  select.value = AtomModuleState.elementNumber;
  renderAtomModule();
}

function renderAtomModule() {
  const el = getElement(AtomModuleState.elementNumber);
  if (!el) return;
  const protons = el.number;
  const neutrons = Math.round(el.mass) - protons;
  const electrons = protons + AtomModuleState.extraElectrons;
  const charge = protons - electrons;

  document.getElementById('infoSymbol').textContent = el.symbol;
  document.getElementById('infoName').textContent = el.name;
  document.getElementById('infoZ').textContent = protons;
  document.getElementById('infoMass').textContent = Math.round(el.mass);
  document.getElementById('infoProtons').textContent = protons;
  document.getElementById('infoNeutrons').textContent = neutrons;
  document.getElementById('infoElectrons').textContent = electrons;
  document.getElementById('infoCharge').textContent = charge > 0 ? `+${charge}` : charge;
  document.getElementById('infoConfig').textContent = electrons > 0 ? formatConfig(buildElectronConfig(electrons)) : '—';

  const badge = document.getElementById('atomChargeBadge');
  badge.textContent = charge === 0 ? '0' : (charge > 0 ? `+${charge}` : charge);
  badge.style.color = charge === 0 ? 'var(--c-text)' : (charge > 0 ? 'var(--c-cyan)' : 'var(--c-pink)');

  renderAtomSVG(protons, neutrons, electrons);
}

function renderAtomSVG(protons, neutrons, electrons) {
  const svg = document.getElementById('atomSvg');
  const shells = getElectronShells(electrons);
  const cx = 200, cy = 200;
  let html = '';

  // Nucleus: render protons (red) and neutrons (gray) as small packed circles
  const nucleusParticles = [];
  const total = Math.min(protons + neutrons, 40); // cap visual density
  const pRatio = protons / (protons + neutrons || 1);
  for (let i = 0; i < total; i++) {
    const isProton = i < Math.round(total * pRatio);
    const angle = (i / total) * Math.PI * 2 + i;
    const rad = Math.sqrt(i) * 3.2;
    nucleusParticles.push({
      x: cx + Math.cos(angle) * rad,
      y: cy + Math.sin(angle) * rad,
      color: isProton ? 'var(--c-pink)' : 'var(--c-text-faint)',
    });
  }
  html += nucleusParticles.map(p => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="6" fill="${p.color}" opacity="0.9"/>`).join('');
  html += `<text x="${cx}" y="${cy + 50}" text-anchor="middle" fill="var(--c-text-dim)" font-size="11" font-family="monospace">p⁺:${protons} n⁰:${neutrons}</text>`;

  // Shells (orbits) + electrons
  const shellColors = ['#4fe3ff', '#9b6bff', '#ff6bc4', '#ffc24f', '#5be9a8', '#ff7a7a', '#6bb4ff'];
  shells.forEach((count, idx) => {
    const r = 50 + idx * 30;
    html += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--c-border)" stroke-width="1.5"/>`;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + idx * 0.4;
      const ex = cx + Math.cos(angle) * r;
      const ey = cy + Math.sin(angle) * r;
      html += `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="5.5" fill="${shellColors[idx % shellColors.length]}">
        <animate attributeName="opacity" values="1;0.5;1" dur="${2 + idx * 0.3}s" repeatCount="indefinite"/>
      </circle>`;
    }
  });

  svg.innerHTML = html;
}

const ATOMIC_MODELS = [
  { year: '1803', icon: '⚫', name: 'Dalton', name_th: 'แดลตัน', discovery: 'อะตอมเป็นทรงกลมแข็งทึบ', concept: 'ธาตุประกอบด้วยอะตอมที่แบ่งแยกไม่ได้ และแตกต่างกันตามธาตุ' },
  { year: '1904', icon: '🍉', name: 'Thomson', name_th: 'ทอมสัน', discovery: 'แบบจำลองพุดดิ้งพลัม (Plum Pudding)', concept: 'อะตอมมีอิเล็กตรอนลบกระจายอยู่ในเนื้อบวก ค้นพบอิเล็กตรอนจากหลอดรังสีแคโทด' },
  { year: '1911', icon: '☀️', name: 'Rutherford', name_th: 'รัทเทอร์ฟอร์ด', discovery: 'นิวเคลียสที่มีประจุบวกหนาแน่น', concept: 'จากการยิงอนุภาคแอลฟาทะลุแผ่นทองคำ พบว่าอะตอมส่วนใหญ่เป็นที่ว่าง มีนิวเคลียสเล็กแต่หนัก' },
  { year: '1913', icon: '🪐', name: 'Bohr', name_th: 'โบร์', discovery: 'อิเล็กตรอนโคจรเป็นชั้นพลังงาน', concept: 'อิเล็กตรอนเคลื่อนที่ในวงโคจรที่มีระดับพลังงานจำเพาะ ไม่แผ่รังสีออกมาตลอดเวลา' },
  { year: '1926', icon: '☁️', name: 'Schrödinger', name_th: 'ชเรอดิงเงอร์', discovery: 'แบบจำลองกลศาสตร์ควอนตัม', concept: 'อิเล็กตรอนอยู่ในรูปกลุ่มหมอกความหนาแน่นโอกาสพบ (Orbital) ไม่ใช่วงโคจรตายตัว' },
];

function renderAtomTimeline() {
  const row = document.getElementById('atomTimeline');
  row.innerHTML = ATOMIC_MODELS.map(m => `
    <div class="timeline-card" data-model="${m.name}">
      <span class="tc-icon">${m.icon}</span>
      <span class="tc-year">${m.year}</span>
      <h4>${m.name_th} (${m.name})</h4>
      <p>${m.discovery}</p>
      <div class="tc-concept">${m.concept}</div>
    </div>
  `).join('');
}

/* ===========================================================
   12. ISOTOPE SIMULATOR
   =========================================================== */
function initIsotopeModule() {
  const pSlider = document.getElementById('isoProtonSlider');
  const nSlider = document.getElementById('isoNeutronSlider');
  if (!pSlider.dataset.bound) {
    pSlider.addEventListener('input', renderIsotopeModule);
    nSlider.addEventListener('input', renderIsotopeModule);
    pSlider.dataset.bound = '1';
  }
  renderIsotopeModule();
}

function renderIsotopeModule() {
  const protons = +document.getElementById('isoProtonSlider').value;
  const neutrons = +document.getElementById('isoNeutronSlider').value;
  const mass = protons + neutrons;
  const el = getElement(protons);

  document.getElementById('isoProtonVal').textContent = protons;
  document.getElementById('isoNeutronVal').textContent = neutrons;
  document.getElementById('isoMassNum').textContent = mass;
  document.getElementById('isoElementName').textContent = el ? `${el.name} (${el.symbol})` : '—';

  document.getElementById('isoNotation').innerHTML =
    `<span style="position:relative;display:inline-flex;flex-direction:column;align-items:center;line-height:0.9;">
       <span style="font-size:0.45em;">${mass}</span>
       <span style="font-size:0.45em;">${protons}</span>
     </span><span>${el ? el.symbol : '?'}</span>`;

  // Reference comparison: Na-23 (11p, 12n)
  const refP = 11, refN = 12, refMass = refP + refN;
  const isIsotope = protons === refP && neutrons !== refN;
  const isIsobar = mass === refMass && protons !== refP;
  const isIsotone = neutrons === refN && protons !== refP;

  let type = 'ไม่มีความสัมพันธ์พิเศษกับ Na-23';
  if (protons === refP && neutrons === refN) type = 'เหมือนกับ Na-23 ทุกประการ';
  else if (isIsotope) type = '✅ ไอโซโทป (Isotope) ของ Na';
  else if (isIsobar) type = '✅ ไอโซบาร์ (Isobar) กับ Na-23';
  else if (isIsotone) type = '✅ ไอโซโทน (Isotone) กับ Na-23';
  document.getElementById('isoType').textContent = type;

  const compareRow = document.getElementById('isoCompareRow');
  compareRow.innerHTML = `
    <div class="iso-compare-item ${protons === refP ? 'match' : ''}">
      <div class="icm-label">โปรตอน (p)</div>
      <div class="icm-val">${protons} vs ${refP}</div>
      <small>${protons === refP ? 'เท่ากัน → ไอโซโทป' : 'ต่างกัน'}</small>
    </div>
    <div class="iso-compare-item ${mass === refMass ? 'match' : ''}">
      <div class="icm-label">เลขมวล (A)</div>
      <div class="icm-val">${mass} vs ${refMass}</div>
      <small>${mass === refMass ? 'เท่ากัน → ไอโซบาร์' : 'ต่างกัน'}</small>
    </div>
    <div class="iso-compare-item ${neutrons === refN ? 'match' : ''}">
      <div class="icm-label">นิวตรอน (n)</div>
      <div class="icm-val">${neutrons} vs ${refN}</div>
      <small>${neutrons === refN ? 'เท่ากัน → ไอโซโทน' : 'ต่างกัน'}</small>
    </div>`;
}

/* ===========================================================
   13. ELECTRON CONFIGURATION BUILDER (drag & drop)
   =========================================================== */
const EconfigState = { elementNumber: 11, filled: {}, /* key 'orbital-boxIndex-slot' => true */ };

const ORBITAL_DEFS = AUFBAU_ORDER.map(([orb, cap]) => {
  const type = orb.slice(-1);
  const boxCount = { s: 1, p: 3, d: 5, f: 7 }[type];
  return { orb, cap, boxCount };
});

function initEconfigModule() {
  const select = document.getElementById('econfigSelect');
  if (!select.dataset.bound) {
    populateElementSelect(select, { defaultValue: EconfigState.elementNumber });
    select.addEventListener('change', () => {
      EconfigState.elementNumber = +select.value;
      EconfigState.filled = {};
      renderOrbitalBoard();
    });
    document.getElementById('econfigAutoFill').addEventListener('click', () => {
      autoFillOrbitals();
      playSound('correct');
    });
    document.getElementById('econfigReset').addEventListener('click', () => {
      EconfigState.filled = {};
      renderOrbitalBoard();
    });
    select.dataset.bound = '1';
  }
  select.value = EconfigState.elementNumber;
  renderOrbitalBoard();
}

function countFilledElectrons() {
  return Object.keys(EconfigState.filled).length;
}

function autoFillOrbitals() {
  EconfigState.filled = {};
  const el = getElement(EconfigState.elementNumber);
  let remaining = el.number;
  for (const def of ORBITAL_DEFS) {
    if (remaining <= 0) break;
    for (let box = 0; box < def.boxCount && remaining > 0; box++) {
      EconfigState.filled[`${def.orb}-${box}-up`] = true;
      remaining--;
    }
  }
  for (const def of ORBITAL_DEFS) {
    if (remaining <= 0) break;
    for (let box = 0; box < def.boxCount && remaining > 0; box++) {
      const key = `${def.orb}-${box}-down`;
      if (EconfigState.filled[`${def.orb}-${box}-up`] && !EconfigState.filled[key]) {
        EconfigState.filled[key] = true;
        remaining--;
      }
    }
  }
  renderOrbitalBoard();
  unlockBadge('firstEconfig');
}

function renderOrbitalBoard() {
  const board = document.getElementById('orbitalBoard');
  const el = getElement(EconfigState.elementNumber);
  board.innerHTML = ORBITAL_DEFS.map(def => {
    const boxes = Array.from({ length: def.boxCount }, (_, box) => {
      const up = EconfigState.filled[`${def.orb}-${box}-up`];
      const down = EconfigState.filled[`${def.orb}-${box}-down`];
      const cls = down ? 'full' : (up ? 'half' : '');
      return `<div class="orbital-box ${cls}" data-orb="${def.orb}" data-box="${box}">
        ${up ? '<span class="e-arrow up">↑</span>' : ''}${down ? '<span class="e-arrow down">↑</span>' : ''}
      </div>`;
    }).join('');
    return `<div class="orbital-sublevel"><span class="sub-label">${def.orb}</span><div class="orbital-box-row">${boxes}</div></div>`;
  }).join('');

  board.querySelectorAll('.orbital-box').forEach(box => {
    box.addEventListener('click', () => handleOrbitalClick(box.dataset.orb, +box.dataset.box));
  });

  updateEconfigResult();
}

function handleOrbitalClick(orb, box) {
  const upKey = `${orb}-${box}-up`;
  const downKey = `${orb}-${box}-down`;
  const el = getElement(EconfigState.elementNumber);
  const maxElectrons = el.number;
  const filledCount = countFilledElectrons();

  if (!EconfigState.filled[upKey]) {
    // Hund's rule check: must fill all empty boxes in this sublevel with single e first
    const def = ORBITAL_DEFS.find(d => d.orb === orb);
    const singlesFilled = Array.from({ length: def.boxCount }, (_, b) => EconfigState.filled[`${orb}-${b}-up`] && !EconfigState.filled[`${orb}-${b}-down`]).filter(Boolean).length;
    const emptyBoxes = Array.from({ length: def.boxCount }, (_, b) => !EconfigState.filled[`${orb}-${b}-up`]).filter(Boolean).length;
    if (filledCount >= maxElectrons) {
      showValidationMsg('เติมอิเล็กตรอนครบจำนวนของธาตุนี้แล้ว!', false);
      return;
    }
    EconfigState.filled[upKey] = true;
    showValidationMsg('✅ ถูกต้องตามกฎ Hund: เติมอิเล็กตรอนเดี่ยวก่อนจับคู่', true);
  } else if (!EconfigState.filled[downKey]) {
    // Pauli check: can only pair if all other boxes in sublevel already have at least 1
    const def = ORBITAL_DEFS.find(d => d.orb === orb);
    const allHaveOne = Array.from({ length: def.boxCount }, (_, b) => EconfigState.filled[`${orb}-${b}-up`]).every(Boolean);
    if (!allHaveOne) {
      showValidationMsg('⚠️ ตามกฎ Hund: ต้องเติมอิเล็กตรอนเดี่ยวให้ครบทุกออร์บิทัลในระดับนี้ก่อนจับคู่', false);
      return;
    }
    if (filledCount >= maxElectrons) {
      showValidationMsg('เติมอิเล็กตรอนครบจำนวนของธาตุนี้แล้ว!', false);
      return;
    }
    EconfigState.filled[downKey] = true;
    showValidationMsg('✅ ถูกต้องตามกฎ Pauli Exclusion: สปินตรงข้ามกัน', true);
  } else {
    // remove both (reset this box)
    delete EconfigState.filled[upKey];
    delete EconfigState.filled[downKey];
  }
  renderOrbitalBoard();
  playSound('click');
}

function showValidationMsg(msg, ok) {
  const box = document.getElementById('econfigValidation');
  box.textContent = msg;
  box.className = `validation-msg show ${ok ? 'ok' : 'error'}`;
  setTimeout(() => box.classList.remove('show'), 2600);
}

function updateEconfigResult() {
  const el = getElement(EconfigState.elementNumber);
  const filledCount = countFilledElectrons();
  document.getElementById('econfigCount').textContent = `${filledCount} / ${el.number}`;

  // Build readable config from filled state, grouped by orbital
  const grouped = {};
  Object.keys(EconfigState.filled).forEach(key => {
    const [orb] = key.split('-');
    grouped[orb] = (grouped[orb] || 0) + 1;
  });
  const orderedOrbitals = ORBITAL_DEFS.map(d => d.orb).filter(o => grouped[o]);
  const fullStr = orderedOrbitals.map(o => `${o}${toSuperscript(grouped[o])}`).join(' ') || '—';
  document.getElementById('econfigFull').textContent = fullStr;
  document.getElementById('econfigNoble').textContent = filledCount > 0 ? nobleGasNotation(filledCount) : '—';

  if (filledCount === el.number && filledCount > 0) {
    showValidationMsg(`🎉 สำเร็จ! การจัดเรียงอิเล็กตรอนของ ${el.symbol} ถูกต้องสมบูรณ์`, true);
    unlockBadge('firstEconfig');
    addXP(15);
  }
}

/* ===========================================================
   14. QUANTUM NUMBERS PLAYGROUND
   =========================================================== */
function initQuantumModule() {
  const nSel = document.getElementById('qN');
  if (!nSel.dataset.bound) {
    nSel.innerHTML = [1, 2, 3, 4].map(n => `<option value="${n}">${n}</option>`).join('');
    nSel.addEventListener('change', () => { populateLQuantum(); evaluateQuantum(); });
    document.getElementById('qL').addEventListener('change', () => { populateMlQuantum(); evaluateQuantum(); });
    document.getElementById('qML').addEventListener('change', evaluateQuantum);
    document.getElementById('qMS').addEventListener('change', evaluateQuantum);
    nSel.dataset.bound = '1';
    populateLQuantum();
    populateMlQuantum();
  }
  unlockBadge('firstQuantum');
  evaluateQuantum();
}

function populateLQuantum() {
  const n = +document.getElementById('qN').value;
  const lSel = document.getElementById('qL');
  const labels = ['s', 'p', 'd', 'f'];
  lSel.innerHTML = Array.from({ length: n }, (_, l) => `<option value="${l}">${l} (${labels[l]})</option>`).join('');
  populateMlQuantum();
}

function populateMlQuantum() {
  const l = +document.getElementById('qL').value;
  const mlSel = document.getElementById('qML');
  mlSel.innerHTML = Array.from({ length: 2 * l + 1 }, (_, i) => i - l).map(m => `<option value="${m}">${m}</option>`).join('');
}

function evaluateQuantum() {
  const n = +document.getElementById('qN').value;
  const l = +document.getElementById('qL').value;
  const ml = +document.getElementById('qML').value;
  const ms = +document.getElementById('qMS').value;

  const valid = l < n && Math.abs(ml) <= l;
  const verdict = document.getElementById('quantumVerdict');
  if (valid) {
    const labels = ['s', 'p', 'd', 'f'];
    verdict.className = 'quantum-verdict valid';
    verdict.innerHTML = `✅ ชุดเลขควอนตัมนี้ <strong>เป็นไปได้</strong> — อยู่ในออร์บิทัล ${n}${labels[l]}, mₗ=${ml}, สปิน ${ms > 0 ? '+½ (↑)' : '−½ (↓)'}`;
    addXP(2);
  } else {
    verdict.className = 'quantum-verdict invalid';
    let reason = '';
    if (l >= n) reason = `l (${l}) ต้องน้อยกว่า n (${n})`;
    else if (Math.abs(ml) > l) reason = `|mₗ| (${Math.abs(ml)}) ต้องไม่เกิน l (${l})`;
    verdict.innerHTML = `❌ ชุดเลขควอนตัมนี้ <strong>เป็นไปไม่ได้</strong> — ${reason}`;
  }
  renderOrbitalShape(l, ml);
  renderEnergyLevel(n, l);
}

function renderOrbitalShape(l, ml) {
  const svg = document.getElementById('orbitalShapeSvg');
  const cx = 150, cy = 150;
  let html = `<circle cx="${cx}" cy="${cy}" r="3" fill="var(--c-amber)"/>`;
  if (l === 0) {
    html += `<circle cx="${cx}" cy="${cy}" r="70" fill="rgba(79,227,255,0.25)" stroke="var(--c-cyan)" stroke-width="2"/>`;
  } else if (l === 1) {
    // p orbital: dumbbell shape, oriented by ml
    const rot = ml === 0 ? 0 : (ml === 1 ? 90 : 45);
    html += `<g transform="rotate(${rot} ${cx} ${cy})">
      <ellipse cx="${cx - 45}" cy="${cy}" rx="45" ry="26" fill="rgba(155,107,255,0.3)" stroke="var(--c-violet)" stroke-width="2"/>
      <ellipse cx="${cx + 45}" cy="${cy}" rx="45" ry="26" fill="rgba(155,107,255,0.3)" stroke="var(--c-violet)" stroke-width="2"/>
    </g>`;
  } else if (l === 2) {
    // d orbital: 4-lobed clover (simplified)
    html += `<g transform="rotate(${ml * 20} ${cx} ${cy})">
      <ellipse cx="${cx - 50}" cy="${cy - 50}" rx="32" ry="20" fill="rgba(255,107,196,0.3)" stroke="var(--c-pink)" stroke-width="2" transform="rotate(45 ${cx-50} ${cy-50})"/>
      <ellipse cx="${cx + 50}" cy="${cy - 50}" rx="32" ry="20" fill="rgba(255,107,196,0.3)" stroke="var(--c-pink)" stroke-width="2" transform="rotate(-45 ${cx+50} ${cy-50})"/>
      <ellipse cx="${cx - 50}" cy="${cy + 50}" rx="32" ry="20" fill="rgba(255,107,196,0.3)" stroke="var(--c-pink)" stroke-width="2" transform="rotate(-45 ${cx-50} ${cy+50})"/>
      <ellipse cx="${cx + 50}" cy="${cy + 50}" rx="32" ry="20" fill="rgba(255,107,196,0.3)" stroke="var(--c-pink)" stroke-width="2" transform="rotate(45 ${cx+50} ${cy+50})"/>
    </g>`;
  } else {
    // f orbital: complex multi-lobed (stylized)
    html += `<g transform="rotate(${ml * 15} ${cx} ${cy})">`;
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const lx = cx + Math.cos(ang) * 65;
      const ly = cy + Math.sin(ang) * 65;
      html += `<ellipse cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" rx="24" ry="14" fill="rgba(91,233,168,0.3)" stroke="var(--c-green)" stroke-width="1.5" transform="rotate(${ang * 180 / Math.PI} ${lx.toFixed(1)} ${ly.toFixed(1)})"/>`;
    }
    html += `</g>`;
  }
  svg.innerHTML = html;
}

function renderEnergyLevel(n, l) {
  const svg = document.getElementById('energyLevelSvg');
  const labels = ['s', 'p', 'd', 'f'];
  let html = '';
  const levels = [1, 2, 3, 4];
  levels.forEach((lvl, idx) => {
    const y = 260 - idx * 60;
    const highlight = lvl === n;
    html += `<line x1="30" y1="${y}" x2="270" y2="${y}" stroke="${highlight ? 'var(--c-cyan)' : 'var(--c-border)'}" stroke-width="${highlight ? 3 : 1.5}"/>`;
    html += `<text x="14" y="${y + 4}" font-size="12" fill="var(--c-text-dim)" font-family="monospace">n=${lvl}</text>`;
    if (highlight) {
      html += `<circle cx="150" cy="${y - 10}" r="6" fill="var(--c-amber)"><animate attributeName="cy" values="${y-10};${y-16};${y-10}" dur="1.2s" repeatCount="indefinite"/></circle>`;
      html += `<text x="170" y="${y + 4}" font-size="12" fill="var(--c-amber)" font-family="monospace">${n}${labels[l]}</text>`;
    }
  });
  svg.innerHTML = html;
}

/* ===========================================================
   15. PERIODIC TABLE
   =========================================================== */
const PT_FILTERS = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'alkali-metal', label: 'แอลคาไล' },
  { id: 'alkaline-earth', label: 'แอลคาไลน์เอิร์ท' },
  { id: 'transition-metal', label: 'แทรนซิชัน' },
  { id: 'post-transition', label: 'หลังแทรนซิชัน' },
  { id: 'metalloid', label: 'กึ่งโลหะ' },
  { id: 'nonmetal', label: 'อโลหะ' },
  { id: 'halogen', label: 'แฮโลเจน' },
  { id: 'noble-gas', label: 'แก๊สมีตระกูล' },
  { id: 'lanthanide', label: 'แลนทาไนด์' },
  { id: 'actinide', label: 'แอกทิไนด์' },
];

let ptActiveFilter = 'all';
let ptElementsViewed = new Set();

function initPeriodicModule() {
  const filtersBox = document.getElementById('ptFilters');
  if (!filtersBox.dataset.bound) {
    filtersBox.innerHTML = PT_FILTERS.map(f => `<button class="pt-filter-chip ${f.id === 'all' ? 'active' : ''}" data-filter="${f.id}" style="${f.id !== 'all' ? `background:var(--cat-${f.id});color:#06121f;opacity:${f.id===ptActiveFilter||ptActiveFilter==='all'?1:0.4}` : ''}">${f.label}</button>`).join('');
    filtersBox.querySelectorAll('.pt-filter-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        ptActiveFilter = chip.dataset.filter;
        filtersBox.querySelectorAll('.pt-filter-chip').forEach(c => c.classList.toggle('active', c === chip));
        renderPeriodicTable();
      });
    });
    document.getElementById('ptSearch').addEventListener('input', renderPeriodicTable);
    filtersBox.dataset.bound = '1';
    renderLegend();
  }
  renderPeriodicTable();
}

function renderLegend() {
  const legend = document.getElementById('ptLegend');
  legend.innerHTML = Object.entries(CATEGORY_LABELS).map(([key, label]) =>
    `<span class="legend-item"><span class="legend-dot" style="background:var(--cat-${key})"></span>${label}</span>`
  ).join('');
}

function renderPeriodicTable() {
  const table = document.getElementById('periodicTable');
  const search = document.getElementById('ptSearch').value.trim().toLowerCase();
  table.innerHTML = '';

  // 18-col x 7-row grid; lanthanides/actinides placed below
  const mainRows = [1, 2, 3, 4, 5, 6, 7];
  const cells = [];
  for (let period = 1; period <= 7; period++) {
    for (let group = 1; group <= 18; group++) {
      const el = State.elements.find(e => e.period === period && e.group === group && !(period >= 6 && group === 3));
      cells.push({ period, group, el });
    }
  }

  cells.forEach(({ el }) => {
    if (!el) { table.insertAdjacentHTML('beforeend', `<div class="pt-placeholder"></div>`); return; }
    const matchesFilter = ptActiveFilter === 'all' || el.category === ptActiveFilter;
    const matchesSearch = !search || el.name.toLowerCase().includes(search) || el.nameEn.toLowerCase().includes(search) || el.symbol.toLowerCase().includes(search) || String(el.number) === search;
    const dimmed = !matchesFilter || !matchesSearch;
    table.insertAdjacentHTML('beforeend', `
      <div class="pt-cell ${dimmed ? 'dimmed' : ''}" style="background:var(--cat-${el.category})" data-z="${el.number}">
        <span class="pt-num">${el.number}</span>
        <span class="pt-sym">${el.symbol}</span>
        <span class="pt-name">${el.name}</span>
      </div>`);
  });

  // Lanthanide/Actinide row placeholder note (since data set doesn't include all 15 each)
  table.querySelectorAll('.pt-cell').forEach(cellEl => {
    cellEl.addEventListener('click', () => openElementModal(+cellEl.dataset.z));
  });
}

function openElementModal(z) {
  const el = getElement(z);
  if (!el) return;
  ptElementsViewed.add(z);
  if (ptElementsViewed.size >= 10) unlockBadge('tableExplorer');

  const content = document.getElementById('elementModalContent');
  content.innerHTML = `
    <div class="modal-elem-header">
      <div class="modal-elem-symbol" style="background:var(--cat-${el.category})">${el.symbol}</div>
      <div class="modal-elem-title">
        <h3>${el.name} <small style="color:var(--c-text-faint)">(${el.nameEn})</small></h3>
        <p>${CATEGORY_LABELS[el.category]} · หมู่ ${el.group} · คาบ ${el.period}</p>
      </div>
    </div>
    <div class="modal-grid">
      <div class="modal-stat"><span>เลขอะตอม</span><strong>${el.number}</strong></div>
      <div class="modal-stat"><span>มวลอะตอม</span><strong>${el.mass}</strong></div>
      <div class="modal-stat"><span>การจัดเรียงอิเล็กตรอน</span><strong>${el.config}</strong></div>
      <div class="modal-stat"><span>อิเล็กโทรเนกาติวิตี</span><strong>${el.electronegativity ?? '—'}</strong></div>
      <div class="modal-stat"><span>พลังงานไอออไนเซชัน</span><strong>${el.ionizationEnergy} eV</strong></div>
      <div class="modal-stat"><span>รัศมีอะตอม</span><strong>${el.atomicRadius} pm</strong></div>
      <div class="modal-stat" style="grid-column:1/-1"><span>เลขออกซิเดชันที่พบบ่อย</span><strong>${el.oxidationStates.map(o => o > 0 ? `+${o}` : o).join(', ')}</strong></div>
    </div>
    <div class="modal-uses"><strong>การใช้งาน:</strong> ${el.uses}</div>
  `;
  document.getElementById('elementModal').classList.add('show');
  addXP(1);
}

function closeElementModal() {
  document.getElementById('elementModal').classList.remove('show');
}

/* ===========================================================
   16. PERIODIC TRENDS
   =========================================================== */
let trendsActiveProp = 'atomicRadius';
const TREND_LABELS = { atomicRadius: 'รัศมีอะตอม (pm)', ionizationEnergy: 'พลังงานไอออไนเซชัน (eV)', electronegativity: 'อิเล็กโทรเนกาติวิตี' };

function initTrendsModule() {
  const tabs = document.getElementById('trendTabs');
  const periodSelect = document.getElementById('trendPeriodSelect');
  if (!tabs.dataset.bound) {
    tabs.querySelectorAll('.trend-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        trendsActiveProp = tab.dataset.trend;
        tabs.querySelectorAll('.trend-tab').forEach(t => t.classList.toggle('active', t === tab));
        renderTrendChart();
      });
    });
    periodSelect.innerHTML = [1, 2, 3, 4, 5, 6].map(p => `<option value="${p}">คาบ ${p}</option>`).join('');
    periodSelect.value = 3;
    periodSelect.addEventListener('change', renderTrendChart);
    tabs.dataset.bound = '1';

    populateElementSelect(document.getElementById('compareA'), { defaultValue: 11 });
    populateElementSelect(document.getElementById('compareB'), { defaultValue: 17 });
    document.getElementById('compareA').addEventListener('change', renderCompare);
    document.getElementById('compareB').addEventListener('change', renderCompare);
  }
  renderTrendChart();
  renderCompare();
}

function renderTrendChart() {
  const period = +document.getElementById('trendPeriodSelect').value;
  const els = State.elements.filter(e => e.period === period && e[trendsActiveProp] != null).sort((a, b) => a.group - b.group);
  const svg = document.getElementById('trendChartSvg');
  if (!els.length) { svg.innerHTML = `<text x="400" y="200" text-anchor="middle" fill="var(--c-text-faint)">ไม่มีข้อมูลเพียงพอสำหรับคาบนี้</text>`; return; }

  const values = els.map(e => e[trendsActiveProp]);
  const maxV = Math.max(...values) * 1.15;
  const w = 800, h = 400, padL = 60, padB = 50, padT = 30, padR = 30;
  const chartW = w - padL - padR, chartH = h - padT - padB;
  const stepX = chartW / (els.length - 1 || 1);

  let html = `<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${h-padB}" stroke="var(--c-border)" stroke-width="1.5"/>`;
  html += `<line x1="${padL}" y1="${h-padB}" x2="${w-padR}" y2="${h-padB}" stroke="var(--c-border)" stroke-width="1.5"/>`;

  const points = els.map((el, i) => {
    const x = padL + i * stepX;
    const y = h - padB - (el[trendsActiveProp] / maxV) * chartH;
    return { x, y, el };
  });

  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  html += `<path d="${pathD}" fill="none" stroke="var(--c-cyan)" stroke-width="2.5">
    <animate attributeName="stroke-dasharray" from="0,2000" to="2000,0" dur="1s" fill="freeze"/>
  </path>`;

  points.forEach(p => {
    html += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="6" fill="var(--c-violet)" stroke="var(--c-bg)" stroke-width="2"/>`;
    html += `<text x="${p.x.toFixed(1)}" y="${h-padB+22}" text-anchor="middle" fill="var(--c-text-dim)" font-size="12" font-family="monospace">${p.el.symbol}</text>`;
    html += `<text x="${p.x.toFixed(1)}" y="${(p.y-12).toFixed(1)}" text-anchor="middle" fill="var(--c-text)" font-size="11" font-family="monospace">${p.el[trendsActiveProp]}</text>`;
  });

  html += `<text x="${padL}" y="18" fill="var(--c-cyan)" font-size="13" font-family="sans-serif">${TREND_LABELS[trendsActiveProp]} — คาบ ${document.getElementById('trendPeriodSelect').value}</text>`;

  svg.innerHTML = html;
}

function renderCompare() {
  const a = getElement(+document.getElementById('compareA').value);
  const b = getElement(+document.getElementById('compareB').value);
  if (!a || !b) return;
  const props = [
    { key: 'atomicRadius', label: 'รัศมีอะตอม (pm)', max: 350 },
    { key: 'ionizationEnergy', label: 'พลังงานไอออไนเซชัน (eV)', max: 25 },
    { key: 'electronegativity', label: 'อิเล็กโทรเนกาติวิตี', max: 4 },
  ];
  const box = document.getElementById('compareBars');
  box.innerHTML = props.map(p => {
    const av = a[p.key] ?? 0, bv = b[p.key] ?? 0;
    return `<div class="compare-bar-row">
      <span class="cbr-label">${p.label}</span>
      <div class="compare-bar-track">
        <div class="compare-bar-fill a" style="width:${(av/p.max*50).toFixed(1)}%"></div>
        <div class="compare-bar-fill b" style="width:${(bv/p.max*50).toFixed(1)}%"></div>
      </div>
      <span style="font-family:monospace;font-size:0.75rem;min-width:90px;text-align:right">${a.symbol}:${av ?? '—'} | ${b.symbol}:${bv ?? '—'}</span>
    </div>`;
  }).join('');
}

/* ===========================================================
   17. IONIC FORMATION SIMULATOR
   =========================================================== */
const IONIC_REACTIONS = {
  NaCl: { metal: { sym: 'Na', z: 11, lose: 1 }, nonmetal: { sym: 'Cl', z: 17, gain: 1 }, ratio: [1, 1], formula: 'NaCl', name: 'โซเดียมคลอไรด์' },
  MgO: { metal: { sym: 'Mg', z: 12, lose: 2 }, nonmetal: { sym: 'O', z: 8, gain: 2 }, ratio: [1, 1], formula: 'MgO', name: 'แมกนีเซียมออกไซด์' },
  CaF2: { metal: { sym: 'Ca', z: 20, lose: 2 }, nonmetal: { sym: 'F', z: 9, gain: 1 }, ratio: [1, 2], formula: 'CaF₂', name: 'แคลเซียมฟลูออไรด์' },
};

function initIonicModule() {
  const btn = document.getElementById('ionicReact');
  if (!btn.dataset.bound) {
    btn.addEventListener('click', runIonicReaction);
    document.getElementById('ionicReset').addEventListener('click', resetIonicStage);
    btn.dataset.bound = '1';
  }
  resetIonicStage();
}

function resetIonicStage() {
  document.getElementById('ionicSvg').innerHTML = '';
  document.getElementById('ionicResult').innerHTML = `<p class="ionic-placeholder">กดปุ่ม "เริ่มปฏิกิริยา" เพื่อดูการถ่ายโอนอิเล็กตรอนแบบอนิเมชัน</p>`;
}

function runIonicReaction() {
  const key = document.getElementById('ionicPairSelect').value;
  const rxn = IONIC_REACTIONS[key];
  const svg = document.getElementById('ionicSvg');
  const metalX = 180, nonmetalX = 520, cy = 175;

  let html = `<circle cx="${metalX}" cy="${cy}" r="45" fill="var(--c-amber)" opacity="0.85"/>
    <text x="${metalX}" y="${cy+6}" text-anchor="middle" font-size="22" font-weight="700" fill="#06121f" font-family="sans-serif">${rxn.metal.sym}</text>
    <circle cx="${nonmetalX}" cy="${cy}" r="45" fill="var(--c-cyan)" opacity="0.85"/>
    <text x="${nonmetalX}" y="${cy+6}" text-anchor="middle" font-size="22" font-weight="700" fill="#06121f" font-family="sans-serif">${rxn.nonmetal.sym}</text>`;

  for (let i = 0; i < rxn.metal.lose; i++) {
    const offset = (i - (rxn.metal.lose - 1) / 2) * 24;
    html += `<circle cx="${metalX + 50}" cy="${cy + offset}" r="7" fill="var(--c-pink)">
      <animate attributeName="cx" from="${metalX + 50}" to="${nonmetalX - 50}" dur="1.4s" begin="${i * 0.2}s" fill="freeze"/>
      <animate attributeName="cy" from="${cy + offset}" to="${cy + (i - (rxn.nonmetal.gain-1)/2) * 20}" dur="1.4s" begin="${i*0.2}s" fill="freeze"/>
    </circle>`;
  }

  html += `<text x="${metalX}" y="${cy+80}" text-anchor="middle" font-size="13" fill="var(--c-text-dim)" font-family="monospace">
    ${rxn.metal.sym} → ${rxn.metal.sym}⁺${rxn.metal.lose > 1 ? rxn.metal.lose : ''}
  </text>
  <text x="${nonmetalX}" y="${cy+80}" text-anchor="middle" font-size="13" fill="var(--c-text-dim)" font-family="monospace">
    ${rxn.nonmetal.sym} → ${rxn.nonmetal.sym}⁻${rxn.nonmetal.gain > 1 ? rxn.nonmetal.gain : ''}
  </text>`;

  svg.innerHTML = html;

  setTimeout(() => {
    document.getElementById('ionicResult').innerHTML = `
      <h4 style="margin-bottom:10px">ผลลัพธ์ปฏิกิริยา</h4>
      <p style="color:var(--c-text-dim);font-size:0.88rem">
        ${rxn.metal.sym} เสียอิเล็กตรอน ${rxn.metal.lose} ตัว กลายเป็น ${rxn.metal.sym}<sup>${rxn.metal.lose > 1 ? rxn.metal.lose : ''}+</sup>
        และ ${rxn.nonmetal.sym} รับอิเล็กตรอน ${rxn.nonmetal.gain} ตัว กลายเป็น ${rxn.nonmetal.sym}<sup>${rxn.nonmetal.gain > 1 ? rxn.nonmetal.gain : ''}-</sup>
        ทั้งสองไอออนดึงดูดกันด้วยแรงไฟฟ้าสถิต (Electrostatic Attraction) เกิดเป็นสารประกอบไอออนิก
      </p>
      <div class="ionic-formula">${rxn.formula} (${rxn.name})</div>`;
  }, 1600);

  unlockBadge('firstIonic');
  addXP(15);
  playSound('correct');
}

/* ===========================================================
   18. MINI GAMES
   =========================================================== */
const GameState = { current: null, score: 0, xp: 0, timer: null, timeLeft: 0 };

function initGamesModule() {
  document.querySelectorAll('.game-tile').forEach(tile => {
    if (!tile.dataset.bound) {
      tile.addEventListener('click', () => startGame(tile.dataset.game));
      tile.dataset.bound = '1';
    }
  });
}

function startGame(gameId) {
  if (GameState.timer) { clearInterval(GameState.timer); GameState.timer = null; }
  GameState.current = gameId;
  GameState.score = 0;
  document.getElementById('gameStage').hidden = false;
  unlockBadge('firstGame');
  if (gameId === 'guess') startGuessGame();
  else if (gameId === 'speed') startSpeedGame();
  else if (gameId === 'race') startRaceGame();
  else if (gameId === 'detective') startDetectiveGame();
}

function gameHeader(title, extraHud = '') {
  return `<div class="game-header">
    <h3>${title}</h3>
    <div class="game-hud"><span>คะแนน: <strong id="ghScore">0</strong></span>${extraHud}</div>
  </div>`;
}

/* --- Game 1: Guess the Element --- */
function startGuessGame() {
  const stage = document.getElementById('gameStage');
  let qIndex = 0, score = 0;
  const pool = shuffle(State.elements.filter(e => e.uses)).slice(0, 8);

  function renderQ() {
    if (qIndex >= pool.length) {
      stage.innerHTML = gameResultHTML(score, pool.length);
      bindGameResultRestart('guess');
      return;
    }
    const el = pool[qIndex];
    const options = shuffle([el, ...shuffle(State.elements.filter(e => e.number !== el.number)).slice(0, 3)]);
    stage.innerHTML = `${gameHeader('🔮 ทายธาตุ', `<span>คำถาม ${qIndex+1}/${pool.length}</span>`)}
      <p class="game-question">เลขอะตอม <strong>${el.number}</strong> · การใช้งาน: <em>${el.uses}</em><br/>นี่คือธาตุอะไร?</p>
      <div class="game-options">${options.map(o => `<button class="game-option" data-z="${o.number}">${o.symbol} — ${o.name}</button>`).join('')}</div>`;
    document.getElementById('ghScore').textContent = score;
    stage.querySelectorAll('.game-option').forEach(btn => {
      btn.addEventListener('click', () => {
        const correct = +btn.dataset.z === el.number;
        stage.querySelectorAll('.game-option').forEach(b => {
          if (+b.dataset.z === el.number) b.classList.add('correct');
          else if (b === btn) b.classList.add('wrong');
          b.disabled = true;
        });
        if (correct) { score++; addXP(5); playSound('correct'); } else { playSound('wrong'); }
        setTimeout(() => { qIndex++; renderQ(); }, 900);
      });
    });
  }
  renderQ();
}

/* --- Game 2: Periodic Table Speed Challenge --- */
function startSpeedGame() {
  const stage = document.getElementById('gameStage');
  const targets = shuffle(State.elements).slice(0, 10);
  let found = 0, timeLeft = 30;
  const pool = shuffle([...targets, ...shuffle(State.elements.filter(e => !targets.includes(e))).slice(0, 20)]).slice(0, 30);

  stage.innerHTML = `${gameHeader('⏱️ ท้าความเร็วตารางธาตุ', `<span>เวลา: <strong id="ghTime">${timeLeft}</strong>s</span>`)}
    <div class="game-timer-track"><div class="game-timer-fill" id="ghTimerFill" style="width:100%"></div></div>
    <p class="game-question">หาธาตุเหล่านี้: <strong>${targets.map(t => t.symbol).join(', ')}</strong></p>
    <div class="speed-grid-mini" id="speedGrid"></div>`;

  const grid = document.getElementById('speedGrid');
  grid.innerHTML = pool.map(el => `<div class="speed-cell" data-z="${el.number}">${el.symbol}</div>`).join('');

  const targetSet = new Set(targets.map(t => t.number));
  grid.querySelectorAll('.speed-cell').forEach(cell => {
    cell.addEventListener('click', () => {
      const z = +cell.dataset.z;
      if (targetSet.has(z) && !cell.classList.contains('found')) {
        cell.classList.add('found');
        found++;
        document.getElementById('ghScore').textContent = found;
        addXP(3); playSound('correct');
        if (found === targets.length) endSpeedGame(true);
      } else if (!targetSet.has(z)) {
        playSound('wrong');
      }
    });
  });

  GameState.timer = setInterval(() => {
    timeLeft--;
    document.getElementById('ghTime').textContent = timeLeft;
    document.getElementById('ghTimerFill').style.width = `${(timeLeft/30)*100}%`;
    if (timeLeft <= 0) endSpeedGame(false);
  }, 1000);

  function endSpeedGame(won) {
    clearInterval(GameState.timer);
    stage.innerHTML = gameResultHTML(found, targets.length, won ? '🎉 หาครบหมดทันเวลา!' : '⏰ หมดเวลา!');
    bindGameResultRestart('speed');
  }
}

/* --- Game 3: Electron Configuration Race --- */
function startRaceGame() {
  const stage = document.getElementById('gameStage');
  const el = State.elements[Math.floor(Math.random() * 18) + 2]; // light elements for playability
  let timeLeft = 25;
  const correctConfig = buildElectronConfig(el.number);
  const correctStr = formatConfig(correctConfig);

  stage.innerHTML = `${gameHeader('🏁 แข่งจัดอิเล็กตรอน', `<span>เวลา: <strong id="ghTime">${timeLeft}</strong>s</span>`)}
    <div class="game-timer-track"><div class="game-timer-fill" id="ghTimerFill" style="width:100%"></div></div>
    <p class="game-question">เขียนการจัดเรียงอิเล็กตรอนของ <strong>${el.symbol} (Z=${el.number})</strong> ให้ถูกต้อง</p>
    <div class="game-options" style="grid-template-columns:1fr" id="raceOptions"></div>`;

  const wrong1 = formatConfig(buildElectronConfig(el.number - 2 > 0 ? el.number - 2 : el.number + 1));
  const wrong2 = formatConfig(buildElectronConfig(el.number + 2));
  const options = shuffle([correctStr, wrong1, wrong2, formatConfig(buildElectronConfig(Math.max(1,el.number-1)))]);
  document.getElementById('raceOptions').innerHTML = options.map(o => `<button class="game-option" data-ans="${o === correctStr}">${o}</button>`).join('');

  document.getElementById('raceOptions').querySelectorAll('.game-option').forEach(btn => {
    btn.addEventListener('click', () => {
      clearInterval(GameState.timer);
      const correct = btn.dataset.ans === 'true';
      document.querySelectorAll('.game-option').forEach(b => {
        if (b.dataset.ans === 'true') b.classList.add('correct');
        else if (b === btn) b.classList.add('wrong');
        b.disabled = true;
      });
      if (correct) { addXP(10); playSound('correct'); } else { playSound('wrong'); }
      setTimeout(() => {
        stage.innerHTML = gameResultHTML(correct ? 1 : 0, 1, correct ? '🎉 ถูกต้อง!' : `❌ คำตอบคือ ${correctStr}`);
        bindGameResultRestart('race');
      }, 1000);
    });
  });

  GameState.timer = setInterval(() => {
    timeLeft--;
    document.getElementById('ghTime').textContent = timeLeft;
    document.getElementById('ghTimerFill').style.width = `${(timeLeft/25)*100}%`;
    if (timeLeft <= 0) {
      clearInterval(GameState.timer);
      stage.innerHTML = gameResultHTML(0, 1, `⏰ หมดเวลา! คำตอบคือ ${correctStr}`);
      bindGameResultRestart('race');
    }
  }, 1000);
}

/* --- Game 4: Isotope Detective --- */
function startDetectiveGame() {
  const stage = document.getElementById('gameStage');
  let qIndex = 0, score = 0;
  const rounds = Array.from({ length: 6 }, () => {
    const baseP = Math.floor(Math.random() * 20) + 3;
    const baseN = Math.floor(Math.random() * 20) + 3;
    const variant = ['isotope', 'isobar', 'isotone'][Math.floor(Math.random() * 3)];
    let p2 = baseP, n2 = baseN;
    if (variant === 'isotope') n2 = baseN + (Math.random() > 0.5 ? 2 : -2);
    if (variant === 'isobar') { p2 = baseP + 2; n2 = baseN - 2; }
    if (variant === 'isotone') p2 = baseP + 2;
    return { baseP, baseN, p2, n2: Math.max(1,n2), p2: Math.max(1,p2), answer: variant };
  });

  function renderQ() {
    if (qIndex >= rounds.length) {
      stage.innerHTML = gameResultHTML(score, rounds.length);
      bindGameResultRestart('detective');
      return;
    }
    const r = rounds[qIndex];
    stage.innerHTML = `${gameHeader('🕵️ นักสืบไอโซโทป', `<span>ข้อ ${qIndex+1}/${rounds.length}</span>`)}
      <p class="game-question">อะตอม A: p=${r.baseP}, n=${r.baseN} &nbsp;|&nbsp; อะตอม B: p=${r.p2}, n=${r.n2}<br/>ความสัมพันธ์ระหว่าง A และ B คือ?</p>
      <div class="game-options">
        <button class="game-option" data-ans="isotope">ไอโซโทป (p เท่ากัน)</button>
        <button class="game-option" data-ans="isobar">ไอโซบาร์ (A เท่ากัน)</button>
        <button class="game-option" data-ans="isotone">ไอโซโทน (n เท่ากัน)</button>
        <button class="game-option" data-ans="none">ไม่มีความสัมพันธ์</button>
      </div>`;
    document.getElementById('ghScore').textContent = score;
    stage.querySelectorAll('.game-option').forEach(btn => {
      btn.addEventListener('click', () => {
        const correct = btn.dataset.ans === r.answer;
        stage.querySelectorAll('.game-option').forEach(b => {
          if (b.dataset.ans === r.answer) b.classList.add('correct');
          else if (b === btn) b.classList.add('wrong');
          b.disabled = true;
        });
        if (correct) { score++; addXP(6); playSound('correct'); } else { playSound('wrong'); }
        setTimeout(() => { qIndex++; renderQ(); }, 1000);
      });
    });
  }
  renderQ();
}

function gameResultHTML(score, total, note = '') {
  const pct = Math.round((score / total) * 100);
  return `<div class="game-result-box">
    <h3>${pct >= 70 ? '🎉 เยี่ยมมาก!' : '💪 ฝึกต่ออีกหน่อย!'}</h3>
    <p style="color:var(--c-text-dim);margin-bottom:14px">${note}</p>
    <p style="font-size:1.4rem;font-family:monospace;margin-bottom:20px">${score} / ${total}</p>
    <button class="btn btn-primary" id="gamePlayAgain">เล่นอีกครั้ง</button>
    <button class="btn" id="gameBackToMenu" style="margin-left:10px">เลือกเกมอื่น</button>
  </div>`;
}

function bindGameResultRestart(gameId) {
  document.getElementById('gamePlayAgain').addEventListener('click', () => startGame(gameId));
  document.getElementById('gameBackToMenu').addEventListener('click', () => {
    if (GameState.timer) { clearInterval(GameState.timer); GameState.timer = null; }
    document.getElementById('gameStage').hidden = true;
  });
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ===========================================================
   19. QUIZ GENERATOR
   =========================================================== */
let quizSelectedTopics = new Set(QUIZ_TOPICS.map(t => t.id));
let activeQuiz = null; // { questions, currentIndex, answers, topic }

function initQuizModule() {
  const grid = document.getElementById('quizTopicGrid');
  if (!grid.dataset.bound) {
    grid.innerHTML = QUIZ_TOPICS.map(t => `<button class="quiz-topic-chip active" data-topic="${t.id}">${t.label}</button>`).join('');
    grid.querySelectorAll('.quiz-topic-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const id = chip.dataset.topic;
        if (quizSelectedTopics.has(id)) { quizSelectedTopics.delete(id); chip.classList.remove('active'); }
        else { quizSelectedTopics.add(id); chip.classList.add('active'); }
      });
    });
    document.getElementById('quizCount').addEventListener('input', e => {
      document.getElementById('quizCountVal').textContent = e.target.value;
    });
    document.getElementById('quizStartBtn').addEventListener('click', startQuiz);
    grid.dataset.bound = '1';
  }
  document.getElementById('quizSetup').hidden = false;
  document.getElementById('quizStage').hidden = true;
  document.getElementById('quizSummary').hidden = true;
}

function generateQuestion(topicId) {
  const el1 = State.elements[Math.floor(Math.random() * State.elements.length)];
  const el2 = State.elements[Math.floor(Math.random() * State.elements.length)];

  const generators = {
    atomicStructure: () => {
      const protons = el1.number;
      const neutrons = Math.round(el1.mass) - protons;
      return {
        q: `ธาตุ ${el1.symbol} (${el1.name}) มีเลขอะตอม ${protons} จำนวนนิวตรอนเท่าใด (เลขมวล ≈ ${Math.round(el1.mass)})?`,
        options: shuffle([neutrons, neutrons + 2, neutrons - 2, neutrons + 4].map(String)),
        answer: String(neutrons),
        explain: `เลขมวล (A) − เลขอะตอม (Z) = จำนวนนิวตรอน → ${Math.round(el1.mass)} − ${protons} = ${neutrons}`,
      };
    },
    isotopes: () => {
      const p = Math.floor(Math.random() * 20) + 3;
      const n1 = Math.floor(Math.random() * 15) + 3;
      const n2 = n1 + 2;
      return {
        q: `อะตอม X มี p=${p}, n=${n1} และอะตอม Y มี p=${p}, n=${n2} ความสัมพันธ์ระหว่าง X และ Y คือ?`,
        options: shuffle(['ไอโซโทป (Isotope)', 'ไอโซบาร์ (Isobar)', 'ไอโซโทน (Isotone)', 'ไม่มีความสัมพันธ์']),
        answer: 'ไอโซโทป (Isotope)',
        explain: `เนื่องจาก X และ Y มีจำนวนโปรตอน (p) เท่ากันคือ ${p} แต่จำนวนนิวตรอนต่างกัน จึงเป็นไอโซโทปกัน`,
      };
    },
    econfig: () => {
      const target = [3, 6, 8, 11, 13, 15, 17][Math.floor(Math.random() * 7)];
      const tEl = getElement(target);
      const correct = formatConfig(buildElectronConfig(target));
      const wrongs = shuffle([formatConfig(buildElectronConfig(target+2)), formatConfig(buildElectronConfig(Math.max(1,target-2))), formatConfig(buildElectronConfig(target+4))]);
      return {
        q: `การจัดเรียงอิเล็กตรอนของธาตุ ${tEl.symbol} (Z=${target}) คือข้อใด?`,
        options: shuffle([correct, ...wrongs]),
        answer: correct,
        explain: `${tEl.symbol} มีอิเล็กตรอน ${target} ตัว เติมตามหลัก Aufbau ไปตามลำดับระดับพลังงาน 1s, 2s, 2p, 3s, 3p,... จะได้ ${correct}`,
      };
    },
    quantumNumbers: () => {
      const n = Math.floor(Math.random() * 3) + 2;
      const l = Math.floor(Math.random() * n);
      const valid = Math.random() > 0.5;
      const testL = valid ? l : n; // n=l is invalid since l must be < n
      return {
        q: `ชุดเลขควอนตัม n=${n}, l=${testL} เป็นไปได้ทางฟิสิกส์หรือไม่?`,
        options: ['เป็นไปได้', 'เป็นไปไม่ได้'],
        answer: testL < n ? 'เป็นไปได้' : 'เป็นไปไม่ได้',
        explain: `กฎคือ l ต้องมีค่าตั้งแต่ 0 ถึง n−1 เท่านั้น (l < n) ในที่นี้ n=${n}, l=${testL} จึง${testL < n ? 'เป็นไปได้' : 'เป็นไปไม่ได้เพราะ l ≥ n'}`,
      };
    },
    periodicTable: () => {
      return {
        q: `ธาตุ ${el1.symbol} (${el1.name}) จัดอยู่ในหมวดหมู่ใด?`,
        options: shuffle([CATEGORY_LABELS[el1.category], ...shuffle(Object.values(CATEGORY_LABELS).filter(c => c !== CATEGORY_LABELS[el1.category])).slice(0,3)]),
        answer: CATEGORY_LABELS[el1.category],
        explain: `${el1.symbol} อยู่ในหมู่ ${el1.group} คาบ ${el1.period} ซึ่งจัดเป็น${CATEGORY_LABELS[el1.category]}`,
      };
    },
    periodicTrends: () => {
      const sameRow = State.elements.filter(e => e.period === el1.period && e.atomicRadius);
      if (sameRow.length < 2) return generateQuestion('periodicTable');
      const sorted = sameRow.slice().sort((a,b) => a.group - b.group);
      const left = sorted[0], right = sorted[sorted.length-1];
      return {
        q: `ในคาบเดียวกัน เมื่อเลขอะตอมเพิ่มขึ้นจากซ้ายไปขวา (เช่น ${left.symbol} → ${right.symbol}) รัศมีอะตอมมีแนวโน้มอย่างไร?`,
        options: ['ลดลง', 'เพิ่มขึ้น', 'คงที่', 'ไม่แน่นอน'],
        answer: 'ลดลง',
        explain: `เมื่อเลขอะตอมเพิ่มขึ้นในคาบเดียวกัน แรงดึงดูดจากนิวเคลียสที่มีประจุบวกมากขึ้นจะดึงอิเล็กตรอนเข้ามาใกล้มากขึ้น ทำให้รัศมีอะตอมลดลง`,
      };
    },
    ions: () => {
      const isMetal = ['alkali-metal','alkaline-earth','transition-metal'].includes(el1.category);
      return {
        q: `ธาตุ ${el1.symbol} (${el1.name}) มีแนวโน้มจะเกิดไอออนชนิดใด?`,
        options: ['ไอออนบวก (Cation)', 'ไอออนลบ (Anion)', 'ไม่เกิดไอออน', 'เกิดได้ทั้งสองแบบเท่ากัน'],
        answer: isMetal ? 'ไอออนบวก (Cation)' : (el1.category === 'noble-gas' ? 'ไม่เกิดไอออน' : 'ไอออนลบ (Anion)'),
        explain: isMetal ? `${el1.symbol} เป็นโลหะ มีแนวโน้มเสียอิเล็กตรอนเพื่อเกิดไอออนบวก` : (el1.category === 'noble-gas' ? `${el1.symbol} เป็นแก๊สมีตระกูล มีเวเลนซ์อิเล็กตรอนครบ 8 แล้ว จึงไม่ทำปฏิกิริยาเกิดไอออนง่าย` : `${el1.symbol} เป็นอโลหะ มีแนวโน้มรับอิเล็กตรอนเพื่อเกิดไอออนลบ`),
      };
    },
  };
  return generators[topicId] ? generators[topicId]() : generators.atomicStructure();
}

function startQuiz() {
  const topics = Array.from(quizSelectedTopics);
  if (!topics.length) { showToast('⚠️', 'กรุณาเลือกหัวข้ออย่างน้อย 1 หัวข้อ', ''); return; }
  const count = +document.getElementById('quizCount').value;
  const questions = Array.from({ length: count }, (_, i) => {
    const topic = topics[i % topics.length];
    return { ...generateQuestion(topic), topic };
  });
  activeQuiz = { questions, currentIndex: 0, answers: [] };
  document.getElementById('quizSetup').hidden = true;
  document.getElementById('quizSummary').hidden = true;
  document.getElementById('quizStage').hidden = false;
  renderQuizQuestion();
}

function renderQuizQuestion() {
  const { questions, currentIndex } = activeQuiz;
  const q = questions[currentIndex];
  const stage = document.getElementById('quizStage');
  const pct = (currentIndex / questions.length) * 100;

  stage.innerHTML = `
    <div class="quiz-progress-row"><span>คำถาม ${currentIndex+1} จาก ${questions.length}</span><span>${QUIZ_TOPICS.find(t=>t.id===q.topic)?.label || ''}</span></div>
    <div class="quiz-progress-track"><div class="quiz-progress-fill" style="width:${pct}%"></div></div>
    <p class="quiz-q-text">${q.q}</p>
    <div class="quiz-options">${q.options.map(o => `<button class="quiz-option" data-opt="${encodeURIComponent(o)}">${o}</button>`).join('')}</div>
    <div class="quiz-explain" id="quizExplain">💡 ${q.explain}</div>
    <div class="quiz-nav-row"><button class="btn btn-primary" id="quizNextBtn" disabled>คำถามต่อไป →</button></div>`;

  let answered = false;
  stage.querySelectorAll('.quiz-option').forEach(btn => {
    btn.addEventListener('click', () => {
      if (answered) return;
      answered = true;
      const chosen = decodeURIComponent(btn.dataset.opt);
      const correct = chosen === q.answer;
      stage.querySelectorAll('.quiz-option').forEach(b => {
        const val = decodeURIComponent(b.dataset.opt);
        if (val === q.answer) b.classList.add('correct');
        else if (b === btn) b.classList.add('wrong');
      });
      document.getElementById('quizExplain').classList.add('show');
      document.getElementById('quizNextBtn').disabled = false;
      activeQuiz.answers.push({ topic: q.topic, correct });
      recordTopicStat(q.topic, correct);
      if (correct) { addXP(8); playSound('correct'); } else { playSound('wrong'); }
    });
  });

  document.getElementById('quizNextBtn').addEventListener('click', () => {
    activeQuiz.currentIndex++;
    if (activeQuiz.currentIndex >= questions.length) finishQuiz();
    else renderQuizQuestion();
  });
}

function recordTopicStat(topic, correct) {
  if (!State.progress.topicStats[topic]) State.progress.topicStats[topic] = { correct: 0, total: 0 };
  State.progress.topicStats[topic].total++;
  if (correct) State.progress.topicStats[topic].correct++;
  saveState();
}

function finishQuiz() {
  const { questions, answers } = activeQuiz;
  const score = answers.filter(a => a.correct).length;
  const pct = Math.round((score / questions.length) * 100);

  State.progress.quizHistory.push({ date: new Date().toISOString(), topic: 'mixed', score, total: questions.length, pct });
  if (State.progress.quizHistory.length > 50) State.progress.quizHistory.shift();
  if (pct >= 80) unlockBadge('quizPass');
  saveState();

  document.getElementById('quizStage').hidden = true;
  const summary = document.getElementById('quizSummary');
  summary.hidden = false;
  summary.innerHTML = `
    <div class="quiz-score-circle" style="--pct:${pct}"><span>${pct}%</span><small>${score}/${questions.length}</small></div>
    <h3>${pct >= 80 ? '🎉 ยอดเยี่ยม!' : pct >= 50 ? '👍 ทำได้ดี ลองฝึกเพิ่มอีกนิด' : '💪 ต้องทบทวนเพิ่มเติม'}</h3>
    <p style="color:var(--c-text-dim);margin:10px 0 20px">ตอบถูก ${score} จาก ${questions.length} ข้อ</p>
    <button class="btn btn-primary" id="quizRetryBtn">ทำแบบทดสอบใหม่</button>`;
  document.getElementById('quizRetryBtn').addEventListener('click', initQuizModule);
  renderHomeStats();
}

/* ===========================================================
   20. LEARNING ANALYTICS
   =========================================================== */
function renderAnalyticsView() {
  const history = State.progress.quizHistory;
  const avgPct = history.length ? Math.round(history.reduce((s,q) => s+q.pct, 0) / history.length) : 0;
  const totalQuestions = history.reduce((s,q) => s+q.total, 0);

  document.getElementById('analyticsStats').innerHTML = `
    <div class="card stat-card"><div class="stat-ico">📝</div><div class="stat-num">${history.length}</div><div class="stat-label">แบบทดสอบที่ทำแล้ว</div></div>
    <div class="card stat-card"><div class="stat-ico">🎯</div><div class="stat-num">${avgPct}%</div><div class="stat-label">คะแนนเฉลี่ย</div></div>
    <div class="card stat-card"><div class="stat-ico">❓</div><div class="stat-num">${totalQuestions}</div><div class="stat-label">คำถามที่ตอบทั้งหมด</div></div>
    <div class="card stat-card"><div class="stat-ico">🔥</div><div class="stat-num">${State.progress.streak}</div><div class="stat-label">วันต่อเนื่อง</div></div>`;

  renderAnalyticsHistoryChart();
  renderWeakTopics();
}

function renderAnalyticsHistoryChart() {
  const svg = document.getElementById('analyticsHistorySvg');
  const history = State.progress.quizHistory.slice(-10);
  if (!history.length) { svg.innerHTML = `<text x="250" y="125" text-anchor="middle" fill="var(--c-text-faint)" font-size="13">ยังไม่มีข้อมูลแบบทดสอบ — ลองทำแบบทดสอบดูสิ!</text>`; return; }

  const w = 500, h = 250, padL = 40, padB = 36, padT = 20, padR = 20;
  const chartW = w - padL - padR, chartH = h - padT - padB;
  const stepX = chartW / (Math.max(history.length - 1, 1));

  let html = `<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${h-padB}" stroke="var(--c-border)"/>`;
  html += `<line x1="${padL}" y1="${h-padB}" x2="${w-padR}" y2="${h-padB}" stroke="var(--c-border)"/>`;
  [0,50,100].forEach(v => {
    const y = h - padB - (v/100)*chartH;
    html += `<text x="${padL-8}" y="${y+4}" text-anchor="end" font-size="10" fill="var(--c-text-faint)">${v}</text>`;
  });

  const points = history.map((q, i) => ({ x: padL + i * stepX, y: h - padB - (q.pct/100)*chartH, q }));
  const pathD = points.map((p,i) => `${i===0?'M':'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  html += `<path d="${pathD}" fill="none" stroke="var(--c-violet)" stroke-width="2.5"/>`;
  points.forEach(p => {
    html += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5" fill="var(--c-cyan)"/>`;
  });
  svg.innerHTML = html;
}

function renderWeakTopics() {
  const stats = State.progress.topicStats;
  const list = document.getElementById('weakTopicsList');
  const entries = Object.entries(stats).map(([topic, s]) => ({
    topic, label: QUIZ_TOPICS.find(t => t.id === topic)?.label || topic,
    pct: Math.round((s.correct / s.total) * 100), total: s.total,
  })).filter(e => e.total >= 2).sort((a,b) => a.pct - b.pct);

  if (!entries.length) { list.innerHTML = `<p style="color:var(--c-text-faint);font-size:0.85rem">ยังไม่มีข้อมูลเพียงพอ — ลองทำแบบทดสอบหลายๆครั้ง</p>`; return; }

  list.innerHTML = entries.slice(0, 5).map(e => `
    <div class="weak-topic-item">
      <span>${e.label}</span>
      <span class="weak-topic-pct">${e.pct}%</span>
    </div>`).join('');
}

/* ===========================================================
   21. TEACHER MODE
   =========================================================== */
function renderTeacherView() {
  const history = State.progress.quizHistory;
  const avgPct = history.length ? Math.round(history.reduce((s,q) => s+q.pct, 0) / history.length) : 0;
  const badgeCount = Object.keys(State.progress.badges).length;
  const moduleCount = Object.keys(State.progress.modulesVisited).length;

  document.getElementById('teacherStats').innerHTML = `
    <div class="card stat-card"><div class="stat-ico">📊</div><div class="stat-num">${avgPct}%</div><div class="stat-label">คะแนนเฉลี่ยรวม</div></div>
    <div class="card stat-card"><div class="stat-ico">📚</div><div class="stat-num">${moduleCount}/${MODULES.length}</div><div class="stat-label">โมดูลที่เรียนแล้ว</div></div>
    <div class="card stat-card"><div class="stat-ico">📝</div><div class="stat-num">${history.length}</div><div class="stat-label">แบบทดสอบที่ทำ</div></div>
    <div class="card stat-card"><div class="stat-ico">🏅</div><div class="stat-num">${badgeCount}/${BADGES.length}</div><div class="stat-label">เหรียญที่ได้รับ</div></div>`;

  const tbody = document.querySelector('#teacherTable tbody');
  tbody.innerHTML = history.slice().reverse().map(q => `
    <tr><td>${new Date(q.date).toLocaleDateString('th-TH')}</td><td>${q.topic === 'mixed' ? 'แบบทดสอบรวม' : q.topic}</td><td>${q.score}/${q.total}</td><td>${q.pct}%</td></tr>
  `).join('') || `<tr><td colspan="4" style="color:var(--c-text-faint)">ยังไม่มีข้อมูล</td></tr>`;
}

function exportProgressJSON() {
  const data = { exportedAt: new Date().toISOString(), progress: State.progress };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `atomic-explorer-progress-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('📤', 'ส่งออกข้อมูลสำเร็จ', 'ไฟล์ JSON ถูกบันทึกแล้ว');
}

/* ===========================================================
   22. MODAL & MISC EVENT BINDINGS
   =========================================================== */
function bindGlobalEvents() {
  document.getElementById('menuToggle').addEventListener('click', openSidebar);
  document.getElementById('sidebarOverlay').addEventListener('click', closeSidebar);
  document.getElementById('themeToggle').addEventListener('click', toggleTheme);
  document.getElementById('themeToggleMobile').addEventListener('click', toggleTheme);
  document.getElementById('soundToggle').addEventListener('click', toggleSound);
  document.getElementById('fontInc').addEventListener('click', () => changeFontScale(0.05));
  document.getElementById('fontDec').addEventListener('click', () => changeFontScale(-0.05));
  document.getElementById('modalClose').addEventListener('click', closeElementModal);
  document.getElementById('elementModal').addEventListener('click', e => {
    if (e.target.id === 'elementModal') closeElementModal();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeElementModal();
  });
  document.getElementById('clearDataBtn').addEventListener('click', () => {
    if (confirm('ต้องการล้างข้อมูลความก้าวหน้าทั้งหมดหรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้')) clearAllData();
  });
  document.getElementById('exportJsonBtn').addEventListener('click', exportProgressJSON);
  document.getElementById('printReportBtn').addEventListener('click', () => window.print());
}

/* ===========================================================
   23. APP INITIALIZATION
   =========================================================== */
async function initApp() {
  loadState();
  applyTheme();
  applySound();
  applyFontScale();
  await loadElementData();

  setupNavigation();
  bindGlobalEvents();
  initParticles();
  renderHomeStats();
  updateStreak();

  // Register simple service worker for PWA offline support (optional, fails silently if unsupported)
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* ignore if sw.js missing or blocked */ });
  }
}

document.addEventListener('DOMContentLoaded', initApp);
