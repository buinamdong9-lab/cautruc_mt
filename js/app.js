import { loadState, saveState } from './core/storage.js';
import { escapeHtml, normalizeVi, hydrateFormulas } from './core/render-utils.js';
import { renderDashboard } from './views/dashboard.js';
import { renderOutline } from './views/outline.js';
import { renderTheory } from './views/theory.js';
import { renderExercises } from './views/exercises.js';
import { renderSim8086 } from './views/sim8086-view.js';
import { renderSimDecoder } from './views/sim-decoder-view.js';
import { renderSimUart } from './views/sim-uart-view.js';
import { renderTools } from './views/tools-view.js';
import { renderQuiz } from './views/quiz-view.js';
import { renderLibrary } from './views/library-view.js';

export const APP_DATA = {
  outline: [],
  theory: [],
  exercises: [],
  quiz: [],
  library: { pdfs: [], images: [], asmSamples: [] }
};

const ROUTES = {
  dashboard: renderDashboard,
  outline: renderOutline,
  theory: renderTheory,
  exercises: renderExercises,
  'sim-8086': renderSim8086,
  'sim-decoder': renderSimDecoder,
  'sim-uart': renderSimUart,
  tools: renderTools,
  quiz: renderQuiz,
  library: renderLibrary
};

function parseHash() {
  const raw = (location.hash || '#/dashboard').replace(/^#\/?/, '');
  const [path, qs] = raw.split('?');
  const params = new URLSearchParams(qs || '');
  return { route: ROUTES[path] ? path : 'dashboard', params };
}

function updateSidebarStats() {
  const state = loadState();
  const total = APP_DATA.outline.length || 66;
  const learned = (state.learnedOutline || []).length;
  const pct = total ? Math.round((learned / total) * 100) : 0;
  const badge = document.getElementById('navOutlineBadge');
  const pctEl = document.getElementById('sidebarPct');
  const fillEl = document.getElementById('sidebarFill');
  if (badge) badge.textContent = `${learned}/${total}`;
  if (pctEl) pctEl.textContent = `${pct}%`;
  if (fillEl) fillEl.style.width = `${pct}%`;
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('btnThemeToggle');
  if (btn) btn.textContent = theme === 'dark' ? '☀️ Sáng' : '🌙 Tối';
}

function closeMobileSidebar() {
  document.getElementById('sidebar')?.classList.remove('open');
  document.getElementById('sidebarOverlay')?.classList.add('hidden');
}

function setupGlobalSearch() {
  const input = document.getElementById('globalSearchInput');
  const drop = document.getElementById('searchDropdown');
  if (!input || !drop) return;

  const doSearch = () => {
    const q = normalizeVi(input.value);
    if (q.length < 2) {
      drop.classList.add('hidden');
      drop.innerHTML = '';
      return;
    }
    const hits = [];
    const simShortcuts = [
      { keys: '74ls138 giai ma cong dia chi 8255 8253 8259 8237 aen cs y0 y1 y2 y3', type: 'Mô phỏng phần cứng', title: 'Mạch giải mã 74LS138 ghép nối 8255A / 8253 / 8259A & Tính chân địa chỉ', href: '#/sim-decoder' },
      { keys: '8086 asm assembly mul imul div idiv shl shr rol ror rcl rcr loop mov add sub slide emu8086', type: 'Mô phỏng CPU 8086', title: 'Trình mô phỏng Intel 8086 & 15 bài code ASM tính toán trong slide', href: '#/sim-8086?preset=emu_mul_div' },
      { keys: 'uart rs232 rs-232 baud parity start stop khung truyen noi tiep', type: 'Mô phỏng truyền thông', title: 'Mô phỏng khung truyền UART / RS-232', href: '#/sim-uart?preset=p2_q4' }
    ];
    for (const s of simShortcuts) {
      if (s.keys.includes(q) || normalizeVi(s.title).includes(q)) {
        hits.push({ type: s.type, title: s.title, href: s.href });
      }
    }
    for (const item of APP_DATA.outline) {
      const hay = normalizeVi(`${item.id} cau ${item.number} phan ${item.part} ${item.topic} ${item.question} ${item.quickAnswer}`);
      if (hay.includes(q)) {
        hits.push({
          type: `Đề cương P${item.part} · Câu ${item.number}`,
          title: item.question.slice(0, 92) + (item.question.length > 92 ? '…' : ''),
          href: `#/outline?id=${item.id}`
        });
      }
      if (hits.length >= 10) break;
    }
    for (const t of APP_DATA.theory) {
      if (normalizeVi(`${t.title} ${t.summary}`).includes(q)) {
        hits.push({ type: `Lý thuyết CĐ${t.order}`, title: t.title, href: `#/theory?topic=${t.id}` });
      }
    }
    for (const ex of APP_DATA.exercises) {
      if (normalizeVi(`${ex.title} ${ex.knowledge}`).includes(q)) {
        hits.push({ type: 'Bài tập tự luyện', title: ex.title, href: `#/exercises?type=${ex.id}` });
      }
    }
    for (const pdf of APP_DATA.library.pdfs) {
      if (normalizeVi(`${pdf.name} ${pdf.title}`).includes(q)) {
        hits.push({ type: `Tài liệu PDF`, title: `${pdf.title} (${pdf.name})`, href: `#/library?pdf=${encodeURIComponent(pdf.name)}&page=1` });
      }
    }

    if (!hits.length) {
      drop.innerHTML = `<div class="search-hit"><span class="search-hit-meta">Không tìm thấy kết quả phù hợp cho "${escapeHtml(input.value)}".</span></div>`;
    } else {
      drop.innerHTML = hits.slice(0, 14).map(h => `
        <a class="search-hit" href="${h.href}">
          <div class="search-hit-meta">${escapeHtml(h.type)}</div>
          <div>${escapeHtml(h.title)}</div>
        </a>`).join('');
    }
    drop.classList.remove('hidden');
  };

  input.addEventListener('input', doSearch);
  input.addEventListener('focus', doSearch);
  document.addEventListener('click', e => {
    if (!e.target.closest('.search-box')) drop.classList.add('hidden');
  });
  drop.addEventListener('click', () => drop.classList.add('hidden'));
}

let activeCleanup = null;

function renderCurrentRoute() {
  if (typeof activeCleanup === 'function') {
    activeCleanup();
    activeCleanup = null;
  }
  const { route, params } = parseHash();
  document.querySelectorAll('#sidebarNav .nav-item').forEach(a => {
    a.classList.toggle('active', a.dataset.route === route);
  });
  closeMobileSidebar();

  const container = document.getElementById('appContent');
  container.innerHTML = '';
  const cleanup = ROUTES[route](container, APP_DATA, params);
  if (typeof cleanup === 'function') activeCleanup = cleanup;

  hydrateFormulas(container);
  window.scrollTo({ top: 0, behavior: 'instant' });
}

async function init() {
  const state = loadState();
  applyTheme(state.theme || 'light');

  document.getElementById('btnThemeToggle')?.addEventListener('click', () => {
    const cur = loadState();
    const nextTheme = cur.theme === 'dark' ? 'light' : 'dark';
    saveState({ ...cur, theme: nextTheme });
    applyTheme(nextTheme);
  });

  document.getElementById('btnOpenSidebar')?.addEventListener('click', () => {
    document.getElementById('sidebar')?.classList.add('open');
    document.getElementById('sidebarOverlay')?.classList.remove('hidden');
  });
  document.getElementById('btnCloseSidebar')?.addEventListener('click', closeMobileSidebar);
  document.getElementById('sidebarOverlay')?.addEventListener('click', closeMobileSidebar);

  window.addEventListener('ctmt:state-changed', updateSidebarStats);
  window.addEventListener('hashchange', renderCurrentRoute);

  // Load all JSON datasets in parallel
  try {
    const [p1, p2, p3, theory, exercises, quiz, library] = await Promise.all([
      fetch('data/outline-part1.json').then(r => r.json()),
      fetch('data/outline-part2.json').then(r => r.json()),
      fetch('data/outline-part3.json').then(r => r.json()),
      fetch('data/theory.json').then(r => r.json()),
      fetch('data/exercises.json').then(r => r.json()),
      fetch('data/quiz.json').then(r => r.json()),
      fetch('data/library.json').then(r => r.json())
    ]);
    APP_DATA.outline = [...p1, ...p2, ...p3];
    APP_DATA.theory = theory;
    APP_DATA.exercises = exercises;
    APP_DATA.quiz = quiz;
    APP_DATA.library = library;

    updateSidebarStats();
    setupGlobalSearch();
    renderCurrentRoute();

    // Hydrate KaTeX formulas once deferred KaTeX script finishes loading
    window.addEventListener('load', () => hydrateFormulas(document.getElementById('appContent')));
  } catch (err) {
    const container = document.getElementById('appContent');
    container.innerHTML = `<div class="alert alert-err">
      <strong>Không thể tải dữ liệu JSON.</strong> Hãy mở website qua máy chủ tĩnh cục bộ (VD: <code>python -m http.server 8080</code>) thay vì mở trực tiếp qua giao thức <code>file://</code>.<br/>
      Chi tiết: ${escapeHtml(err.message)}
    </div>`;
  }
}

init();
