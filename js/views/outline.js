import { loadState, toggleInList } from '../core/storage.js';
import { escapeHtml, formatInline, normalizeVi, renderFormulaHtml, renderSourcesHtml, levelBadgeHtml, hydrateFormulas, renderAsmBlockHtml, bindCopyCodeButtons } from '../core/render-utils.js';
import { getDiagramSvg } from '../core/diagrams.js';

export function renderOutline(container, data, params) {
  let partFilter = params.get('part') || 'all';
  let levelFilter = 'all';
  let statusFilter = 'all';
  let keyword = '';
  let quickMode = false;
  const focusId = params.get('id') || '';
  const expanded = new Set(focusId ? [focusId] : ['P1-01']);

  if (focusId) {
    const found = data.outline.find(x => x.id === focusId);
    if (found) partFilter = String(found.part);
  }

  const render = () => {
    const state = loadState();
    const qNorm = normalizeVi(keyword);

    const filtered = data.outline.filter(item => {
      if (partFilter !== 'all' && String(item.part) !== partFilter) return false;
      if (levelFilter !== 'all' && item.level !== levelFilter) return false;
      const isLearned = state.learnedOutline.includes(item.id);
      const isHard = state.hardOutline.includes(item.id);
      if (statusFilter === 'learned' && !isLearned) return false;
      if (statusFilter === 'unlearned' && isLearned) return false;
      if (statusFilter === 'hard' && !isHard) return false;
      if (qNorm) {
        const hay = normalizeVi(`${item.id} cau ${item.number} ${item.topic} ${item.question} ${item.quickAnswer}`);
        if (!hay.includes(qNorm)) return false;
      }
      return true;
    });

    const learnedTotal = state.learnedOutline.length;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Ôn tập theo Đề cương chính thức (${data.outline.length} câu)</h1>
          <p class="page-desc">Giữ nguyên số thứ tự & nội dung 3 file đề cương gốc · Đã học: <strong>${learnedTotal}/${data.outline.length}</strong> câu.</p>
        </div>
        <div class="toolbar" style="margin:0">
          <button class="btn btn-sm ${quickMode ? 'btn-warning' : 'btn-outline'}" id="btnQuickMode">
            ${quickMode ? '⚡ Đang ở chế độ Học nhanh' : '⚡ Chế độ Học nhanh'}
          </button>
          <button class="btn btn-sm btn-outline" id="btnExpandAll">Mở tất cả</button>
          <button class="btn btn-sm btn-outline" id="btnCollapseAll">Thu gọn tất cả</button>
        </div>
      </div>

      <div class="toolbar">
        <div class="tab-group">
          <button class="tab-btn ${partFilter === 'all' ? 'active' : ''}" data-part="all">Tất cả (66)</button>
          <button class="tab-btn ${partFilter === '1' ? 'active' : ''}" data-part="1">Phần 1: VXL & Bộ nhớ (28)</button>
          <button class="tab-btn ${partFilter === '2' ? 'active' : ''}" data-part="2">Phần 2: Vào ra (20)</button>
          <button class="tab-btn ${partFilter === '3' ? 'active' : ''}" data-part="3">Phần 3: Lập trình .COM (18)</button>
        </div>
        <select id="selLevel" aria-label="Lọc theo mức độ">
          <option value="all" ${levelFilter === 'all' ? 'selected' : ''}>Mọi mức độ</option>
          <option value="must_memorize" ${levelFilter === 'must_memorize' ? 'selected' : ''}>Bắt buộc phải nhớ</option>
          <option value="understand" ${levelFilter === 'understand' ? 'selected' : ''}>Cần hiểu bản chất</option>
          <option value="practice" ${levelFilter === 'practice' ? 'selected' : ''}>Cần luyện tập</option>
          <option value="supplementary" ${levelFilter === 'supplementary' ? 'selected' : ''}>Kiến thức bổ sung</option>
        </select>
        <select id="selStatus" aria-label="Lọc theo trạng thái">
          <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>Mọi trạng thái</option>
          <option value="unlearned" ${statusFilter === 'unlearned' ? 'selected' : ''}>Chưa học</option>
          <option value="learned" ${statusFilter === 'learned' ? 'selected' : ''}>Đã học</option>
          <option value="hard" ${statusFilter === 'hard' ? 'selected' : ''}>Đánh dấu khó / xem lại</option>
        </select>
        <input type="search" class="input" id="inpOutlineFilter" placeholder="Lọc trong đề cương..." value="${escapeHtml(keyword)}" style="min-width:200px;flex:1"/>
      </div>

      <div style="font-size:0.85rem;color:var(--text-muted);margin-bottom:10px">
        Đang hiển thị <strong>${filtered.length}</strong> / ${data.outline.length} câu hỏi đề cương.
      </div>

      <div id="outlineList">
        ${filtered.length === 0 ? `<div class="card">Không có câu hỏi nào khớp bộ lọc hiện tại.</div>` : filtered.map(item => {
          const isLearned = state.learnedOutline.includes(item.id);
          const isHard = state.hardOutline.includes(item.id);
          const isOpen = expanded.has(item.id);
          const svg = item.diagramId ? getDiagramSvg(item.diagramId) : '';
          return `
            <article class="q-card ${isLearned ? 'is-learned' : ''} ${isHard ? 'is-hard' : ''}" id="card-${item.id}">
              <div class="q-header" data-toggle="${item.id}">
                <div class="q-meta">
                  <span class="q-id">Phần ${item.part} · Câu ${item.number} (${item.points}đ)</span>
                  ${levelBadgeHtml(item.level, item.levelLabel)}
                  <span class="badge badge-neutral">${escapeHtml(item.topic)}</span>
                  ${isLearned ? '<span class="badge badge-done">✓ Đã học</span>' : ''}
                  ${isHard ? '<span class="badge badge-practice">★ Cần xem lại</span>' : ''}
                  <span style="margin-left:auto;font-size:0.82rem;color:var(--text-muted)">${isOpen ? '▲ Thu gọn' : '▼ Xem đáp án'}</span>
                </div>
                <div class="q-title">${escapeHtml(item.question)}</div>
              </div>
              ${isOpen ? `
                <div class="q-body">
                  <div class="q-section">
                    <div class="q-section-title">⚡ Đáp án ngắn gọn (Học nhanh)</div>
                    <div class="quick-box">${formatInline(item.quickAnswer)}</div>
                  </div>

                  ${!quickMode ? `
                    <div class="q-section">
                      <div class="q-section-title">📖 Giải thích chi tiết từng bước</div>
                      <div>${item.detailedExplanation.map(p => `<p>${formatInline(p)}</p>`).join('')}</div>
                    </div>

                    ${item.formulas?.length ? `
                      <div class="q-section">
                        <div class="q-section-title">📐 Công thức cần nhớ</div>
                        ${item.formulas.map(f => `<div class="formula-box" data-tex="${escapeHtml(f)}">${renderFormulaHtml(f)}</div>`).join('')}
                      </div>` : ''}

                    ${(svg || item.image) ? `
                      <div class="q-section">
                        <div class="q-section-title">🖼️ Sơ đồ & Hình ảnh minh họa</div>
                        ${svg ? `<div class="diagram-box">${svg}</div>` : ''}
                        ${item.image ? `<div class="diagram-box" style="margin-top:8px"><img src="${escapeHtml(item.image)}" alt="Minh họa ${item.id}" loading="lazy"/></div>` : ''}
                      </div>` : ''}

                    ${item.example ? `
                      <div class="q-section">
                        <div class="q-section-title">${item.part === 3 ? '💻 Mã nguồn Hợp ngữ Assembly (.COM) — Chuẩn phong cách Slide' : '💡 Ví dụ áp dụng'}</div>
                        ${item.part === 3
                          ? renderAsmBlockHtml(item.example, `Assembly 8086 (.COM) · ${item.id}`)
                          : (item.example.includes('\n')
                            ? renderAsmBlockHtml(item.example, 'Đoạn mã minh họa')
                            : `<p>${formatInline(item.example)}</p>`)}
                      </div>` : ''}

                    ${item.commonMistakes?.length ? `
                      <div class="q-section">
                        <div class="q-section-title">⚠️ Những lỗi thường gặp khi đi thi</div>
                        <div class="mistake-box">
                          <ul style="margin:0;padding-left:18px">
                            ${item.commonMistakes.map(m => `<li>${formatInline(m)}</li>`).join('')}
                          </ul>
                        </div>
                      </div>` : ''}
                  ` : ''}

                  <div class="q-section">
                    <div class="q-section-title">📚 Nguồn tài liệu gốc & Liên kết luyện tập</div>
                    <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
                      ${renderSourcesHtml(item.sources)}
                      ${(item.relatedLinks || []).map(l => `<a class="btn btn-sm btn-outline" href="${l.route}">→ ${escapeHtml(l.label)}</a>`).join('')}
                    </div>
                  </div>

                  <div class="toolbar" style="margin:10px 0 0;padding-top:10px;border-top:1px solid var(--border)">
                    <button class="btn btn-sm ${isLearned ? 'btn-success' : 'btn-outline'}" data-mark-learned="${item.id}">
                      ${isLearned ? '✓ Đã học xong' : '○ Đánh dấu đã học'}
                    </button>
                    <button class="btn btn-sm ${isHard ? 'btn-warning' : 'btn-outline'}" data-mark-hard="${item.id}">
                      ${isHard ? '★ Đã đánh dấu khó' : '☆ Đánh dấu khó / xem lại'}
                    </button>
                  </div>
                </div>
              ` : ''}
            </article>
          `;
        }).join('')}
      </div>
    `;

    hydrateFormulas(container);
    bindCopyCodeButtons(container);

    container.querySelectorAll('[data-part]').forEach(btn => {
      btn.addEventListener('click', () => { partFilter = btn.dataset.part; render(); });
    });
    container.querySelector('#selLevel')?.addEventListener('change', e => { levelFilter = e.target.value; render(); });
    container.querySelector('#selStatus')?.addEventListener('change', e => { statusFilter = e.target.value; render(); });
    container.querySelector('#inpOutlineFilter')?.addEventListener('input', e => { keyword = e.target.value; render(); });
    container.querySelector('#btnQuickMode')?.addEventListener('click', () => { quickMode = !quickMode; render(); });
    container.querySelector('#btnExpandAll')?.addEventListener('click', () => {
      filtered.forEach(x => expanded.add(x.id));
      render();
    });
    container.querySelector('#btnCollapseAll')?.addEventListener('click', () => {
      expanded.clear();
      render();
    });

    container.querySelectorAll('[data-toggle]').forEach(el => {
      el.addEventListener('click', () => {
        const id = el.dataset.toggle;
        if (expanded.has(id)) expanded.delete(id);
        else expanded.add(id);
        render();
      });
    });

    container.querySelectorAll('[data-mark-learned]').forEach(btn => {
      btn.addEventListener('click', () => { toggleInList('learnedOutline', btn.dataset.markLearned); render(); });
    });
    container.querySelectorAll('[data-mark-hard]').forEach(btn => {
      btn.addEventListener('click', () => { toggleInList('hardOutline', btn.dataset.markHard); render(); });
    });
  };

  render();

  if (focusId) {
    setTimeout(() => {
      document.getElementById(`card-${focusId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  }
}
