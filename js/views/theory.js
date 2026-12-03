import { escapeHtml, formatInline, renderSourcesHtml } from '../core/render-utils.js';
import { getDiagramSvg } from '../core/diagrams.js';

export function renderTheory(container, data, params) {
  let activeId = params.get('topic') || data.theory[0]?.id || 'T1';

  const render = () => {
    const topic = data.theory.find(t => t.id === activeId) || data.theory[0];
    const svg = topic.diagramId ? getDiagramSvg(topic.diagramId) : '';

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Hệ thống kiến thức lý thuyết (9 chuyên đề)</h1>
          <p class="page-desc">Tổng hợp tinh gọn, chỉ đưa vào các chuyên đề có trong đề cương và bài giảng gốc của giảng viên.</p>
        </div>
      </div>

      <div class="tab-group" style="margin-bottom:14px">
        ${data.theory.map(t => `
          <button class="tab-btn ${t.id === topic.id ? 'active' : ''}" data-topic="${t.id}">
            CĐ${t.order}: ${escapeHtml(t.title.split('&')[0].trim())}
          </button>
        `).join('')}
      </div>

      <div class="card">
        <h2>Chuyên đề ${topic.order}: ${escapeHtml(topic.title)}</h2>
        <p class="page-desc" style="margin-bottom:12px">${escapeHtml(topic.summary)}</p>

        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px;align-items:center">
          <strong style="font-size:0.84rem">Câu đề cương liên quan:</strong>
          ${topic.outlineIds.map(oid => `<a class="btn btn-sm btn-outline" href="#/outline?id=${oid}">${oid}</a>`).join('')}
        </div>

        ${topic.sections.map(sec => `
          <div class="q-section">
            <h3>${escapeHtml(sec.heading)}</h3>
            <ul style="margin:4px 0 10px;padding-left:20px">
              ${sec.bullets.map(b => `<li style="margin-bottom:4px">${formatInline(b)}</li>`).join('')}
            </ul>
          </div>
        `).join('')}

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
          <div class="q-section-title">📄 Nguồn bài giảng gốc</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px">${renderSourcesHtml(topic.sources)}</div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-topic]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeId = btn.dataset.topic;
        render();
      });
    });
  };

  render();
}
