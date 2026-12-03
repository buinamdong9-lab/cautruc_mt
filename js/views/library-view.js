import { escapeHtml, normalizeVi } from '../core/render-utils.js';

export function renderLibrary(container, data, params) {
  let tab = 'pdfs'; // pdfs | images | asm
  let search = '';
  let catFilter = 'all';
  let activePdf = null;
  let activePage = Math.max(1, Number(params.get('page')) || 1);
  let pdfDoc = null;
  let scale = 1.25;
  let pdfStatus = '';
  let needsPassword = false;
  let activeAsm = data.library.asmSamples[0]?.name || '';

  const reqPdfName = params.get('pdf');
  if (reqPdfName) {
    activePdf = data.library.pdfs.find(p => p.name === reqPdfName) || null;
  }

  async function renderPdfPage(pageNum) {
    const canvas = container.querySelector('#pdfCanvas');
    const infoEl = container.querySelector('#pdfPageInfo');
    if (!pdfDoc || !canvas) return;
    activePage = Math.max(1, Math.min(pdfDoc.numPages, pageNum));
    if (infoEl) infoEl.textContent = `Trang ${activePage} / ${pdfDoc.numPages}`;
    const page = await pdfDoc.getPage(activePage);
    const vp = page.getViewport({ scale });
    canvas.width = vp.width;
    canvas.height = vp.height;
    await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
  }

  async function loadPdfDocument(pdfItem, targetPage = 1, password = '') {
    activePdf = pdfItem;
    activePage = targetPage;
    pdfDoc = null;
    needsPassword = false;
    pdfStatus = 'Đang tải tài liệu PDF...';
    render();

    if (!window.pdfjsLib) {
      pdfStatus = 'Trình xem PDF.js chưa sẵn sàng (chế độ offline) — đang mở bằng trình xem PDF mặc định của trình duyệt.';
      render();
      return;
    }

    try {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
      const loadingTask = window.pdfjsLib.getDocument({
        url: encodeURI(pdfItem.path),
        password: password || undefined
      });
      pdfDoc = await loadingTask.promise;
      pdfStatus = '';
      render();
      await renderPdfPage(activePage);
    } catch (err) {
      if (err && (err.name === 'PasswordException' || String(err.message).toLowerCase().includes('password'))) {
        needsPassword = true;
        pdfStatus = 'Tài liệu này có mật khẩu bảo vệ. Vui lòng nhập mật khẩu để xem (mật khẩu tài liệu môn học được giảng viên cung cấp).';
      } else {
        pdfStatus = `Không thể nạp bằng PDF.js (${err.message}). Bạn có thể mở trực tiếp tệp gốc bên dưới.`;
      }
      render();
    }
  }

  const render = () => {
    const cats = ['all', ...new Set(data.library.pdfs.map(p => p.category))];
    const qNorm = normalizeVi(search);
    const filteredPdfs = data.library.pdfs.filter(p => {
      if (catFilter !== 'all' && p.category !== catFilter) return false;
      if (qNorm && !normalizeVi(`${p.name} ${p.title} ${p.category}`).includes(qNorm)) return false;
      return true;
    });

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Thư viện Tài liệu gốc & Trình xem PDF trực tiếp</h1>
          <p class="page-desc">Tích hợp PDF.js mở đúng trang nguồn bài giảng, bộ đề cương chính thức, ảnh chụp màn hình EMU8086 và 7 tệp mẫu Assembly (.asm).</p>
        </div>
      </div>

      <div class="tab-group" style="margin-bottom:14px">
        <button class="tab-btn ${tab === 'pdfs' ? 'active' : ''}" data-ltab="pdfs">📄 Tài liệu PDF (${data.library.pdfs.length})</button>
        <button class="tab-btn ${tab === 'images' ? 'active' : ''}" data-ltab="images">🖼️ Ảnh EMU8086 & Sơ đồ (${data.library.images.length})</button>
        <button class="tab-btn ${tab === 'asm' ? 'active' : ''}" data-ltab="asm">💻 Mã nguồn mẫu .ASM (${data.library.asmSamples.length})</button>
      </div>

      ${tab === 'pdfs' ? `
        ${activePdf ? `
          <div class="card">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
              <div>
                <h3 style="margin:0">📖 ${escapeHtml(activePdf.title)}</h3>
                <div style="font-size:0.8rem;color:var(--text-muted)">Tệp: <code>${escapeHtml(activePdf.name)}</code></div>
              </div>
              <div class="toolbar" style="margin:0">
                ${pdfDoc ? `
                  <button class="btn btn-sm btn-outline" id="btnPdfPrev">◀ Trang trước</button>
                  <span id="pdfPageInfo" class="badge badge-neutral">Trang ${activePage} / ${pdfDoc.numPages}</span>
                  <button class="btn btn-sm btn-outline" id="btnPdfNext">Trang sau ▶</button>
                  <input id="inpGotoPage" type="number" min="1" max="${pdfDoc.numPages}" value="${activePage}" class="input" style="width:68px;padding:3px 6px" title="Nhảy tới trang"/>
                  <button class="btn btn-sm btn-outline" id="btnZoomOut">−</button>
                  <button class="btn btn-sm btn-outline" id="btnZoomIn">+</button>
                ` : ''}
                <a class="btn btn-sm btn-outline" href="${encodeURI(activePdf.path)}#page=${activePage}" target="_blank" rel="noopener">↗ Mở tab mới</a>
                <button class="btn btn-sm btn-outline" id="btnClosePdf">✕ Đóng</button>
              </div>
            </div>

            ${pdfStatus ? `<div class="alert alert-info">${escapeHtml(pdfStatus)}</div>` : ''}

            ${needsPassword ? `
              <div class="form-row">
                <div class="form-field">
                  <label for="inpPdfPass">Mật khẩu mở file PDF:</label>
                  <input id="inpPdfPass" type="password" class="input" placeholder="Nhập mật khẩu..."/>
                </div>
                <button class="btn" id="btnUnlockPdf">🔓 Mở khóa PDF</button>
              </div>` : ''}

            ${pdfDoc ? `
              <div class="pdf-stage"><canvas id="pdfCanvas"></canvas></div>
            ` : (!needsPassword && !window.pdfjsLib ? `
              <iframe src="${encodeURI(activePdf.path)}#page=${activePage}" style="width:100%;height:560px;border:1px solid var(--border);border-radius:6px"></iframe>
            ` : '')}
          </div>
        ` : ''}

        <div class="toolbar">
          <input type="search" class="input" id="inpLibSearch" value="${escapeHtml(search)}" placeholder="Tìm tên tài liệu, bài giảng..." style="min-width:240px;flex:1"/>
          <select id="selLibCat">
            ${cats.map(c => `<option value="${escapeHtml(c)}" ${catFilter === c ? 'selected' : ''}>${c === 'all' ? 'Tất cả danh mục' : escapeHtml(c)}</option>`).join('')}
          </select>
        </div>

        <div class="table-wrap card" style="padding:0">
          <table class="data-table">
            <thead><tr><th>Danh mục</th><th>Tên tài liệu</th><th>Số trang</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${filteredPdfs.map(p => `
                <tr>
                  <td><span class="badge ${p.category === 'Đề cương chính thức' ? 'badge-must_memorize' : 'badge-neutral'}">${escapeHtml(p.category)}</span></td>
                  <td>
                    <strong>${escapeHtml(p.title)}</strong>
                    <div style="font-size:0.78rem;color:var(--text-muted)"><code>${escapeHtml(p.name)}</code> ${p.protected ? '🔒' : ''}</div>
                  </td>
                  <td>${p.pages}</td>
                  <td>
                    <button class="btn btn-sm" data-open-pdf="${escapeHtml(p.name)}">👁️ Xem trực tiếp</button>
                  </td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      ` : ''}

      ${tab === 'images' ? `
        <div class="grid-2">
          ${data.library.images.map(img => `
            <div class="card">
              <h3>${escapeHtml(img.title)}</h3>
              <div style="font-size:0.8rem;color:var(--text-muted);margin-bottom:8px">Nguồn: ${escapeHtml(img.source)}</div>
              <div class="diagram-box"><img src="${escapeHtml(img.path)}" alt="${escapeHtml(img.title)}" loading="lazy"/></div>
            </div>`).join('')}
        </div>
      ` : ''}

      ${tab === 'asm' ? `
        <div class="tab-group" style="margin-bottom:12px">
          ${data.library.asmSamples.map(a => `<button class="tab-btn ${a.name === activeAsm ? 'active' : ''}" data-asm="${escapeHtml(a.name)}">${escapeHtml(a.name)}</button>`).join('')}
        </div>
        ${(() => {
          const cur = data.library.asmSamples.find(x => x.name === activeAsm) || data.library.asmSamples[0];
          if (!cur) return '<div class="card">Không có tệp mẫu .asm.</div>';
          return `<div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <h3 style="margin:0">📄 ${escapeHtml(cur.name)}</h3>
              <a class="btn btn-sm btn-outline" href="${encodeURI(cur.path)}" download>⬇️ Tải file .asm</a>
            </div>
            <pre><code>${escapeHtml(cur.code)}</code></pre>
          </div>`;
        })()}
      ` : ''}
    `;

    container.querySelectorAll('[data-ltab]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.ltab; render(); }));
    container.querySelector('#inpLibSearch')?.addEventListener('input', e => { search = e.target.value; render(); });
    container.querySelector('#selLibCat')?.addEventListener('change', e => { catFilter = e.target.value; render(); });
    container.querySelectorAll('[data-open-pdf]').forEach(b => {
      b.addEventListener('click', () => {
        const item = data.library.pdfs.find(x => x.name === b.dataset.openPdf);
        if (item) loadPdfDocument(item, 1);
      });
    });
    container.querySelector('#btnClosePdf')?.addEventListener('click', () => { activePdf = null; pdfDoc = null; needsPassword = false; pdfStatus = ''; render(); });
    container.querySelector('#btnPdfPrev')?.addEventListener('click', () => renderPdfPage(activePage - 1));
    container.querySelector('#btnPdfNext')?.addEventListener('click', () => renderPdfPage(activePage + 1));
    container.querySelector('#inpGotoPage')?.addEventListener('change', e => renderPdfPage(Number(e.target.value) || 1));
    container.querySelector('#btnZoomIn')?.addEventListener('click', () => { scale = Math.min(2.5, scale + 0.25); renderPdfPage(activePage); });
    container.querySelector('#btnZoomOut')?.addEventListener('click', () => { scale = Math.max(0.75, scale - 0.25); renderPdfPage(activePage); });
    container.querySelector('#btnUnlockPdf')?.addEventListener('click', () => {
      const pw = container.querySelector('#inpPdfPass')?.value || '';
      if (activePdf) loadPdfDocument(activePdf, activePage, pw);
    });
    container.querySelectorAll('[data-asm]').forEach(b => b.addEventListener('click', () => { activeAsm = b.dataset.asm; render(); }));
  };

  if (activePdf) {
    loadPdfDocument(activePdf, activePage);
  } else {
    render();
  }
}
