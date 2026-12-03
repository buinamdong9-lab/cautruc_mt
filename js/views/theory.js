import { escapeHtml, formatInline, hydrateFormulas } from '../core/render-utils.js';
import { getDiagramSvg } from '../core/diagrams.js';
import { mountPdfSlidePane } from './pdf-pane.js';

const SPLIT_PREF_KEY = 'ctmt_theory_split_v1';
const RATIO_PREF_KEY = 'ctmt_theory_ratio_v1';

function loadSplitPref() {
  try {
    const raw = localStorage.getItem(SPLIT_PREF_KEY);
    if (raw === '0') return false;
    if (raw === '1') return true;
  } catch { /* ignore */ }
  return window.innerWidth >= 960;
}

function loadRatioPref() {
  try {
    const n = Number(localStorage.getItem(RATIO_PREF_KEY));
    if (Number.isFinite(n) && n >= 28 && n <= 72) return n;
  } catch { /* ignore */ }
  return 48;
}

export function renderTheory(container, data, params) {
  let activeId = params.get('topic') || data.theory[0]?.id || 'T1';
  let splitOpen = loadSplitPref();
  let leftPct = loadRatioPref();
  let pdfCtrl = null;
  let activeSlideFile = params.get('pdf') || '';
  let activeSlidePage = Number(params.get('page')) || 0;

  const pdfNamesSet = new Set((data.library?.pdfs || []).map(p => p.name));

  function getDefaultSlideForTopic(topic) {
    const firstPdf = (topic.sources || []).find(s => pdfNamesSet.has(s.file));
    if (firstPdf) return { file: firstPdf.file, pageNum: firstPdf.pageNum || 1 };
    const fallback = data.library?.pdfs?.[0];
    return { file: fallback?.name || '', pageNum: 1 };
  }

  function destroyPdf() {
    if (pdfCtrl) {
      pdfCtrl.destroy();
      pdfCtrl = null;
    }
  }

  function renderTheoryBodyHtml(topic, svg) {
    return `
      <h2>Chuyên đề ${topic.order}: ${escapeHtml(topic.title)}</h2>
      <p class="page-desc" style="margin-bottom:12px">${escapeHtml(topic.summary)}</p>

      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px;align-items:center">
        <strong style="font-size:0.84rem">Câu đề cương liên quan:</strong>
        ${topic.outlineIds.map(oid => `<a class="btn btn-sm btn-outline" href="#/outline?id=${oid}">${oid}</a>`).join('')}
      </div>

      ${topic.sections.map(sec => {
        const ref = sec.slideRef && pdfNamesSet.has(sec.slideRef.file) ? sec.slideRef : null;
        return `
          <div class="q-section">
            <div class="theory-sec-head">
              <h3>${escapeHtml(sec.heading)}</h3>
              ${ref ? `
                <button class="slide-jump-pill" type="button"
                  data-jump-pdf="${escapeHtml(ref.file)}"
                  data-jump-page="${ref.pageNum || 1}"
                  title="Mở ${escapeHtml(ref.file)} trang ${ref.pageNum || 1} ở khung bên phải để đối chiếu">
                  📖 Đối chiếu ${escapeHtml(ref.label || `tr.${ref.pageNum}`)}
                </button>` : ''}
            </div>
            <ul style="margin:4px 0 10px;padding-left:20px">
              ${sec.bullets.map(b => `<li style="margin-bottom:4px">${formatInline(b)}</li>`).join('')}
            </ul>
          </div>`;
      }).join('')}

      ${(topic.keyTables || []).map(tbl => `
        <div class="q-section">
          <div class="q-section-title">📊 ${escapeHtml(tbl.title)}</div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr>${tbl.headers.map(h => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>
              <tbody>
                ${tbl.rows.map(r => `<tr>${r.map(c => `<td>${formatInline(c)}</td>`).join('')}</tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `).join('')}

      ${(svg || topic.image) ? `
        <div class="q-section">
          <div class="q-section-title">🖼️ Sơ đồ minh họa chuyên đề</div>
          ${svg ? `<div class="diagram-box">${svg}</div>` : ''}
          ${topic.image ? `<div class="diagram-box" style="margin-top:8px"><img src="${escapeHtml(topic.image)}" alt="${escapeHtml(topic.title)}"/></div>` : ''}
        </div>` : ''}

      <div class="q-section" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border)">
        <div class="q-section-title">📄 Nguồn bài giảng gốc (bấm để mở ngay khung Slide bên phải)</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          ${(topic.sources || []).map(s => {
            const isPdf = pdfNamesSet.has(s.file);
            if (isPdf) {
              return `<button type="button" class="btn btn-sm btn-outline" data-jump-pdf="${escapeHtml(s.file)}" data-jump-page="${s.pageNum || 1}">
                📄 ${escapeHtml(s.file)} (${escapeHtml(s.pages)})
              </button>`;
            }
            return `<span class="badge badge-neutral">📄 ${escapeHtml(s.file)} (${escapeHtml(s.pages)})</span>`;
          }).join('')}
        </div>
      </div>
    `;
  }

  function setupResizer() {
    const resizer = container.querySelector('#theorySplitResizer');
    const wrap = container.querySelector('#theorySplitWrap');
    const leftPane = container.querySelector('#theoryLeftPane');
    if (!resizer || !wrap || !leftPane) return;

    let dragging = false;
    const onMove = e => {
      if (!dragging) return;
      const rect = wrap.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const pct = Math.max(28, Math.min(72, ((clientX - rect.left) / rect.width) * 100));
      leftPct = Math.round(pct * 10) / 10;
      leftPane.style.flexBasis = `${leftPct}%`;
    };
    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      resizer.classList.remove('dragging');
      document.body.style.cursor = '';
      try { localStorage.setItem(RATIO_PREF_KEY, String(leftPct)); } catch { /* ignore */ }
      pdfCtrl?.refit();
    };

    resizer.addEventListener('mousedown', e => {
      e.preventDefault();
      dragging = true;
      resizer.classList.add('dragging');
      document.body.style.cursor = 'col-resize';
    });
    resizer.addEventListener('dblclick', () => {
      leftPct = 50;
      leftPane.style.flexBasis = '50%';
      try { localStorage.setItem(RATIO_PREF_KEY, '50'); } catch { /* ignore */ }
      pdfCtrl?.refit();
    });
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);

    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }

  let detachResizer = null;

  const render = () => {
    destroyPdf();
    if (detachResizer) { detachResizer(); detachResizer = null; }

    const topic = data.theory.find(t => t.id === activeId) || data.theory[0];
    const svg = topic.diagramId ? getDiagramSvg(topic.diagramId) : '';
    const defSlide = getDefaultSlideForTopic(topic);
    const startFile = activeSlideFile && pdfNamesSet.has(activeSlideFile) ? activeSlideFile : defSlide.file;
    const startPage = activeSlidePage > 0 ? activeSlidePage : defSlide.pageNum;

    container.classList.toggle('content-wide', splitOpen);

    container.innerHTML = `
      <div class="page-header" style="margin-bottom:10px;padding-bottom:8px">
        <div>
          <h1>Hệ thống kiến thức lý thuyết & Đối chiếu Slide gốc</h1>
          <p class="page-desc">Đọc tóm tắt trọng tâm bên trái và kéo cuộn trực tiếp slide bài giảng gốc bên phải — bấm nút <strong>Đối chiếu Slide</strong> ở từng mục để nhảy đúng trang.</p>
        </div>
        <div class="toolbar" style="margin:0">
          <button type="button" class="btn btn-sm ${splitOpen ? '' : 'btn-outline'}" id="btnToggleSplit">
            ${splitOpen ? '◫ Đang chia đôi: Lý thuyết | Slide' : '◫ Mở Slide đối chiếu bên cạnh'}
          </button>
          ${splitOpen ? `<button type="button" class="btn btn-sm btn-outline" id="btnResetSplit" title="Đặt lại tỷ lệ 50/50">↔ 50/50</button>` : ''}
        </div>
      </div>

      <div class="tab-group" style="margin-bottom:10px">
        ${data.theory.map(t => `
          <button class="tab-btn ${t.id === topic.id ? 'active' : ''}" data-topic="${t.id}">
            CĐ${t.order}: ${escapeHtml(t.title.split('&')[0].trim())}
          </button>
        `).join('')}
      </div>

      ${splitOpen ? `
        <div class="split-workspace" id="theorySplitWrap">
          <div class="split-pane-left" id="theoryLeftPane" style="flex-basis:${leftPct}%">
            ${renderTheoryBodyHtml(topic, svg)}
          </div>
          <div class="split-resizer" id="theorySplitResizer" title="Kéo trái/phải để chỉnh độ rộng (nhấp đúp đặt lại 50/50)"></div>
          <div class="split-pane-right" id="theorySlidePane"></div>
        </div>
      ` : `
        <div class="card">
          ${renderTheoryBodyHtml(topic, svg)}
        </div>
      `}
    `;

    hydrateFormulas(container);

    container.querySelectorAll('[data-topic]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeId = btn.dataset.topic;
        activeSlideFile = '';
        activeSlidePage = 0;
        render();
      });
    });

    container.querySelector('#btnToggleSplit')?.addEventListener('click', () => {
      splitOpen = !splitOpen;
      try { localStorage.setItem(SPLIT_PREF_KEY, splitOpen ? '1' : '0'); } catch { /* ignore */ }
      render();
    });

    container.querySelector('#btnResetSplit')?.addEventListener('click', () => {
      leftPct = 50;
      const leftPane = container.querySelector('#theoryLeftPane');
      if (leftPane) leftPane.style.flexBasis = '50%';
      try { localStorage.setItem(RATIO_PREF_KEY, '50'); } catch { /* ignore */ }
      pdfCtrl?.refit();
    });

    container.querySelectorAll('[data-jump-pdf]').forEach(btn => {
      btn.addEventListener('click', () => {
        const file = btn.dataset.jumpPdf;
        const page = Number(btn.dataset.jumpPage) || 1;
        activeSlideFile = file;
        activeSlidePage = page;
        if (!splitOpen) {
          splitOpen = true;
          try { localStorage.setItem(SPLIT_PREF_KEY, '1'); } catch { /* ignore */ }
          render();
        } else {
          pdfCtrl?.openPdf(file, page);
        }
      });
    });

    if (splitOpen) {
      const slidePaneEl = container.querySelector('#theorySlidePane');
      if (slidePaneEl) {
        pdfCtrl = mountPdfSlidePane(slidePaneEl, {
          topicSources: topic.sources || [],
          allPdfs: data.library?.pdfs || [],
          initialFile: startFile,
          initialPage: startPage,
          onClose: () => {
            splitOpen = false;
            try { localStorage.setItem(SPLIT_PREF_KEY, '0'); } catch { /* ignore */ }
            render();
          }
        });
      }
      detachResizer = setupResizer();
    }
  };

  let resizeTimer = null;
  const onWindowResize = () => {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => pdfCtrl?.refit(), 160);
  };
  window.addEventListener('resize', onWindowResize);

  render();

  return () => {
    destroyPdf();
    if (detachResizer) detachResizer();
    if (resizeTimer) clearTimeout(resizeTimer);
    window.removeEventListener('resize', onWindowResize);
    container.classList.remove('content-wide');
  };
}
