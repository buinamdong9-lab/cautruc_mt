import { escapeHtml } from '../core/render-utils.js';
import { loadCachedPdf, prefetchPdfInBackground } from '../core/pdf-cache.js';

/**
 * High-speed continuous-scroll PDF.js slide viewer:
 * - Uses shared RAM + browser Cache API (instant re-open even after F5).
 * - Scrolls to target slide BEFORE attaching IntersectionObserver so Slides 1..3
 *   never block rendering when jumping directly to e.g. Slide 41 or Slide 59.
 * - Target-first priority render queue with capped HiDPI (1.5x) for crisp, fast frames.
 */
export function mountPdfSlidePane(mountEl, { topicSources = [], allPdfs = [], initialFile = '', initialPage = 1, onClose = null } = {}) {
  let activePdf = null;
  let pdfDoc = null;
  let currentPage = Math.max(1, Number(initialPage) || 1);
  let zoomMode = 'fit'; // 'fit' | 'manual'
  let manualScale = 1.0;
  let basePageSize = { width: 800, height: 600 };
  let needsPassword = false;
  let statusMsg = '';
  let progressPct = 0;
  let destroyed = false;
  let loadToken = 0;

  let observer = null;
  let renderedPages = new Map(); // pageNum -> { scale, done }
  let renderQueue = [];
  let queueBusy = false;
  let scrollSyncTimer = null;

  const topicPdfNames = new Set(topicSources.map(s => s.file));
  const topicPdfs = allPdfs.filter(p => topicPdfNames.has(p.name));
  const otherPdfs = allPdfs.filter(p => !topicPdfNames.has(p.name));

  function findPdfByName(name) {
    return allPdfs.find(p => p.name === name) || topicPdfs[0] || allPdfs[0] || null;
  }

  function disconnectObserver() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    renderQueue = [];
  }

  function getTargetScale() {
    const area = mountEl.querySelector('#slideScrollArea');
    if (zoomMode === 'fit' && area) {
      const availW = Math.max(240, area.clientWidth - 32);
      return Math.max(0.45, Math.min(2.0, availW / basePageSize.width));
    }
    return manualScale;
  }

  function updateToolbarMeta() {
    const info = mountEl.querySelector('#slidePageCount');
    const inp = mountEl.querySelector('#inpSlidePage');
    const zoomLbl = mountEl.querySelector('#lblSlideZoom');
    const openNew = mountEl.querySelector('#lnkSlideNewTab');
    if (info && pdfDoc) info.textContent = `/ ${pdfDoc.numPages}`;
    if (inp && document.activeElement !== inp) {
      inp.value = String(currentPage);
      if (pdfDoc) inp.max = String(pdfDoc.numPages);
    }
    if (zoomLbl) {
      const pct = Math.round(getTargetScale() * 100);
      zoomLbl.textContent = zoomMode === 'fit' ? `Vừa (${pct}%)` : `${pct}%`;
    }
    if (openNew && activePdf) {
      openNew.href = `${encodeURI(activePdf.path)}#page=${currentPage}`;
    }
  }

  function enqueueRender(pageNum, token, highPriority = false) {
    if (destroyed || token !== loadToken || !pdfDoc) return;
    if (pageNum < 1 || pageNum > pdfDoc.numPages) return;
    const scale = getTargetScale();
    const prev = renderedPages.get(pageNum);
    if (prev && Math.abs(prev.scale - scale) < 0.02) return;

    const existingIdx = renderQueue.findIndex(item => item.pageNum === pageNum && item.token === token);
    if (existingIdx !== -1) {
      if (highPriority && existingIdx > 0) {
        const [item] = renderQueue.splice(existingIdx, 1);
        renderQueue.unshift(item);
      }
      return;
    }

    const entry = { pageNum, token };
    if (highPriority) renderQueue.unshift(entry);
    else renderQueue.push(entry);
    processRenderQueue();
  }

  async function processRenderQueue() {
    if (queueBusy || destroyed) return;
    queueBusy = true;
    try {
      while (renderQueue.length > 0 && !destroyed) {
        const { pageNum, token } = renderQueue.shift();
        if (token !== loadToken || !pdfDoc) continue;
        await renderSinglePage(pageNum, token);
      }
    } finally {
      queueBusy = false;
    }
  }

  async function renderSinglePage(pageNum, token) {
    if (destroyed || token !== loadToken || !pdfDoc) return;
    const card = mountEl.querySelector(`.slide-page-card[data-page="${pageNum}"]`);
    if (!card) return;

    const scale = getTargetScale();
    const prev = renderedPages.get(pageNum);
    if (prev && Math.abs(prev.scale - scale) < 0.02) return;

    try {
      const page = await pdfDoc.getPage(pageNum);
      if (destroyed || token !== loadToken) return;
      const vp = page.getViewport({ scale });
      // Cap DPR at 1.5x for sharp text with ~44% fewer pixels than 2x
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const renderVp = page.getViewport({ scale: scale * dpr });

      card.style.width = `${Math.round(vp.width)}px`;
      card.style.height = `${Math.round(vp.height)}px`;

      let canvas = card.querySelector('canvas');
      if (!canvas) {
        canvas = document.createElement('canvas');
        card.querySelector('.slide-page-placeholder')?.remove();
        card.appendChild(canvas);
      }
      canvas.width = Math.round(renderVp.width);
      canvas.height = Math.round(renderVp.height);

      await page.render({ canvasContext: canvas.getContext('2d'), viewport: renderVp }).promise;
      if (destroyed || token !== loadToken) return;
      renderedPages.set(pageNum, { scale, done: true });
    } catch {
      renderedPages.delete(pageNum);
    }
  }

  function buildPageCards(token) {
    const area = mountEl.querySelector('#slideScrollArea');
    if (!area || !pdfDoc) return;
    disconnectObserver();
    renderedPages.clear();

    const scale = getTargetScale();
    const estW = Math.round(basePageSize.width * scale);
    const estH = Math.round(basePageSize.height * scale);

    const frag = document.createDocumentFragment();
    for (let p = 1; p <= pdfDoc.numPages; p++) {
      const card = document.createElement('div');
      card.className = 'slide-page-card';
      card.dataset.page = String(p);
      card.style.width = `${estW}px`;
      card.style.height = `${estH}px`;
      card.innerHTML = `<span class="slide-page-label">Slide ${p}</span><span class="slide-page-placeholder">Slide ${p}</span>`;
      frag.appendChild(card);
    }
    area.innerHTML = '';
    area.appendChild(frag);

    // 1. Scroll directly to target page FIRST & enqueue it with highest priority
    scrollToPage(currentPage, false);

    // 2. Attach IntersectionObserver AFTER positioning scroll so Slide 1..3 aren't wasted
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const p = Number(entry.target.dataset.page);
        enqueueRender(p, token, p === currentPage);
        if (p + 1 <= pdfDoc.numPages) enqueueRender(p + 1, token, false);
      }
    }, { root: area, rootMargin: '220px 0px' });

    area.querySelectorAll('.slide-page-card').forEach(el => observer.observe(el));

    // Track current visible page on scroll
    area.onscroll = () => {
      if (scrollSyncTimer) clearTimeout(scrollSyncTimer);
      scrollSyncTimer = setTimeout(() => {
        const cards = area.querySelectorAll('.slide-page-card');
        const mid = area.scrollTop + area.clientHeight * 0.25;
        let best = currentPage;
        for (const c of cards) {
          if (c.offsetTop <= mid + 20) best = Number(c.dataset.page);
          else break;
        }
        if (best !== currentPage) {
          currentPage = best;
          updateToolbarMeta();
        }
      }, 80);
    };

    updateToolbarMeta();
  }

  function scrollToPage(pageNum, smooth = true) {
    if (!pdfDoc) return;
    const clamped = Math.max(1, Math.min(pdfDoc.numPages, Number(pageNum) || 1));
    currentPage = clamped;
    updateToolbarMeta();

    const area = mountEl.querySelector('#slideScrollArea');
    const card = mountEl.querySelector(`.slide-page-card[data-page="${clamped}"]`);
    if (area && card) {
      area.querySelectorAll('.slide-page-target').forEach(el => el.classList.remove('slide-page-target'));
      card.classList.add('slide-page-target');
      area.scrollTo({ top: Math.max(0, card.offsetTop - 10), behavior: smooth ? 'smooth' : 'instant' });
      const tok = loadToken;
      // Target slide renders FIRST; adjacent slides follow quietly after
      enqueueRender(clamped, tok, true);
      if (clamped + 1 <= pdfDoc.numPages) enqueueRender(clamped + 1, tok, false);
      if (clamped - 1 >= 1) enqueueRender(clamped - 1, tok, false);
    }
  }

  function relayoutPages() {
    if (!pdfDoc || destroyed) return;
    const keepPage = currentPage;
    buildPageCards(loadToken);
    scrollToPage(keepPage, false);
  }

  function updateProgressUi(pct, loaded, total) {
    progressPct = pct;
    const bar = mountEl.querySelector('#slideProgressFill');
    const txt = mountEl.querySelector('#slideProgressText');
    if (bar) bar.style.width = `${pct}%`;
    if (txt) {
      const kbLoaded = Math.round(loaded / 1024);
      const kbTotal = Math.round(total / 1024);
      txt.textContent = total > 0
        ? `Đang tải ${activePdf?.name || 'PDF'}... ${pct}% (${kbLoaded} / ${kbTotal} KB)`
        : `Đang tải ${activePdf?.name || 'PDF'}... ${pct}%`;
    }
  }

  function renderShell() {
    if (destroyed) return;
    mountEl.innerHTML = `
      <div class="slide-toolbar">
        <select id="selSlidePdf" title="Chọn tệp slide PDF để đối chiếu">
          ${topicPdfs.length ? `<optgroup label="Slide nguồn của chuyên đề này">
            ${topicPdfs.map(p => `<option value="${escapeHtml(p.name)}" ${activePdf?.name === p.name ? 'selected' : ''}>📄 ${escapeHtml(p.name)} (${p.pages} tr.)</option>`).join('')}
          </optgroup>` : ''}
          ${otherPdfs.length ? `<optgroup label="Tài liệu PDF khác trong thư viện">
            ${otherPdfs.map(p => `<option value="${escapeHtml(p.name)}" ${activePdf?.name === p.name ? 'selected' : ''}>${escapeHtml(p.name)} (${p.pages} tr.)</option>`).join('')}
          </optgroup>` : ''}
        </select>

        <div class="slide-controls">
          <button class="btn btn-sm btn-outline" id="btnSlidePrev" title="Slide trước" ${!pdfDoc ? 'disabled' : ''}>◀</button>
          <input id="inpSlidePage" type="number" min="1" max="${pdfDoc?.numPages || 1}" value="${currentPage}" class="input" style="width:54px;padding:3px 6px;text-align:center;font-size:0.82rem" title="Nhập số trang slide"/>
          <span id="slidePageCount" style="font-size:0.8rem;color:var(--text-muted);white-space:nowrap">${pdfDoc ? `/ ${pdfDoc.numPages}` : ''}</span>
          <button class="btn btn-sm btn-outline" id="btnSlideNext" title="Slide sau" ${!pdfDoc ? 'disabled' : ''}>▶</button>

          <button class="btn btn-sm btn-outline" id="btnSlideZoomOut" title="Thu nhỏ" ${!pdfDoc ? 'disabled' : ''}>−</button>
          <button class="btn btn-sm btn-outline" id="btnSlideFit" title="Vừa chiều rộng khung" ${!pdfDoc ? 'disabled' : ''}><span id="lblSlideZoom">Vừa</span></button>
          <button class="btn btn-sm btn-outline" id="btnSlideZoomIn" title="Phóng to" ${!pdfDoc ? 'disabled' : ''}>+</button>

          ${activePdf ? `<a class="btn btn-sm btn-outline" id="lnkSlideNewTab" href="${encodeURI(activePdf.path)}#page=${currentPage}" target="_blank" rel="noopener" title="Mở file PDF ở tab mới">↗</a>` : ''}
          ${onClose ? `<button class="btn btn-sm btn-outline" id="btnHideSlide" title="Ẩn khung slide">✕</button>` : ''}
        </div>
      </div>

      ${statusMsg ? `
        <div class="alert alert-info" style="margin:8px 10px 0">
          <div id="slideProgressText">${escapeHtml(statusMsg)}</div>
          ${!pdfDoc && !needsPassword && progressPct > 0 && progressPct < 100 ? `
            <div class="progress-bar" style="margin-top:6px"><div class="progress-fill" id="slideProgressFill" style="width:${progressPct}%"></div></div>
          ` : ''}
        </div>` : ''}

      ${needsPassword ? `
        <div style="padding:12px 14px">
          <div class="form-row">
            <div class="form-field" style="flex:1">
              <label for="inpSlidePass">Tài liệu có mật khẩu — nhập mật khẩu để xem:</label>
              <input id="inpSlidePass" type="password" class="input" placeholder="Nhập mật khẩu PDF..."/>
            </div>
            <button class="btn btn-sm" id="btnSlideUnlock">🔓 Mở khóa</button>
          </div>
        </div>` : ''}

      <div class="slide-scroll-area" id="slideScrollArea">
        ${!pdfDoc && !needsPassword && activePdf && !window.pdfjsLib ? `
          <iframe src="${encodeURI(activePdf.path)}#page=${currentPage}" style="width:100%;height:100%;min-height:460px;border:none;background:#fff;border-radius:4px"></iframe>
        ` : (!pdfDoc && !needsPassword ? `<div style="color:#cbd5e1;padding:30px;text-align:center">Đang nạp slide bài giảng (lần mở sau sẽ hiện tức thì từ bộ nhớ đệm)...</div>` : '')}
      </div>
    `;

    mountEl.querySelector('#selSlidePdf')?.addEventListener('change', e => {
      const picked = findPdfByName(e.target.value);
      const srcMeta = topicSources.find(s => s.file === picked?.name);
      if (picked) openPdf(picked, srcMeta?.pageNum || 1);
    });
    mountEl.querySelector('#btnSlidePrev')?.addEventListener('click', () => scrollToPage(currentPage - 1));
    mountEl.querySelector('#btnSlideNext')?.addEventListener('click', () => scrollToPage(currentPage + 1));
    mountEl.querySelector('#inpSlidePage')?.addEventListener('change', e => scrollToPage(Number(e.target.value) || 1));
    mountEl.querySelector('#btnSlideZoomOut')?.addEventListener('click', () => {
      manualScale = Math.max(0.5, Number((getTargetScale() - 0.15).toFixed(2)));
      zoomMode = 'manual';
      relayoutPages();
    });
    mountEl.querySelector('#btnSlideZoomIn')?.addEventListener('click', () => {
      manualScale = Math.min(2.4, Number((getTargetScale() + 0.15).toFixed(2)));
      zoomMode = 'manual';
      relayoutPages();
    });
    mountEl.querySelector('#btnSlideFit')?.addEventListener('click', () => {
      zoomMode = 'fit';
      relayoutPages();
    });
    mountEl.querySelector('#btnHideSlide')?.addEventListener('click', () => onClose?.());
    mountEl.querySelector('#btnSlideUnlock')?.addEventListener('click', () => {
      const pw = mountEl.querySelector('#inpSlidePass')?.value || '';
      if (activePdf) openPdf(activePdf, currentPage, pw);
    });
  }

  async function openPdf(pdfItemOrName, targetPage = 1, password = '') {
    const item = typeof pdfItemOrName === 'string' ? findPdfByName(pdfItemOrName) : pdfItemOrName;
    if (!item) {
      statusMsg = 'Không tìm thấy tệp PDF slide tương ứng.';
      renderShell();
      return;
    }

    if (activePdf && activePdf.name === item.name && pdfDoc && !password) {
      scrollToPage(targetPage, true);
      return;
    }

    const token = ++loadToken;
    activePdf = item;
    currentPage = Math.max(1, Number(targetPage) || 1);
    pdfDoc = null;
    needsPassword = false;
    progressPct = 5;
    statusMsg = `Đang tải ${item.name}...`;
    disconnectObserver();
    renderShell();

    if (!window.pdfjsLib) {
      statusMsg = 'PDF.js chưa tải (chế độ offline) — đang hiển thị bằng trình xem PDF mặc định của trình duyệt.';
      renderShell();
      return;
    }

    try {
      const result = await loadCachedPdf(item.path, {
        password,
        onProgress: (pct, loaded, total, fromCache) => {
          if (destroyed || token !== loadToken) return;
          if (!fromCache) updateProgressUi(pct, loaded, total);
        }
      });
      if (destroyed || token !== loadToken) return;

      pdfDoc = result.doc;
      basePageSize = result.basePageSize;
      currentPage = Math.min(currentPage, pdfDoc.numPages);
      statusMsg = '';
      progressPct = 100;
      renderShell();
      buildPageCards(token);

      // Silently pre-warm other PDFs of the same topic during idle time
      for (const p of topicPdfs) {
        if (p.name !== item.name && !p.protected) prefetchPdfInBackground(p.path);
      }
    } catch (err) {
      if (destroyed || token !== loadToken) return;
      if (err && (err.name === 'PasswordException' || String(err.message).toLowerCase().includes('password'))) {
        needsPassword = true;
        statusMsg = 'Tệp đề/đáp án này có mật khẩu bảo vệ. Nhập mật khẩu môn học để xem trực tiếp.';
      } else {
        statusMsg = `Không thể nạp bằng PDF.js (${err.message}). Bạn có thể bấm nút ↗ để mở ở tab mới.`;
      }
      renderShell();
    }
  }

  const startPdf = findPdfByName(initialFile);
  if (startPdf) openPdf(startPdf, initialPage);
  else renderShell();

  return {
    openPdf,
    scrollToPage,
    refit() {
      if (zoomMode === 'fit' && pdfDoc) relayoutPages();
    },
    destroy() {
      destroyed = true;
      loadToken++;
      disconnectObserver();
      if (scrollSyncTimer) clearTimeout(scrollSyncTimer);
      pdfDoc = null; // Keep parsed doc alive in pdf-cache.js!
    }
  };
}
