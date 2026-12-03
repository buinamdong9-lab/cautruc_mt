import { loadState, clearWrongItem, exportProgressJSON, importProgressJSON, resetProgress } from '../core/storage.js';
import { escapeHtml } from '../core/render-utils.js';

export function renderDashboard(container, data) {
  const render = () => {
    const state = loadState();
    const totalOutline = data.outline.length;
    const learnedCount = state.learnedOutline.length;
    const hardCount = state.hardOutline.length;
    const pct = totalOutline ? Math.round((learnedCount / totalOutline) * 100) : 0;

    const partStats = [1, 2, 3].map(p => {
      const items = data.outline.filter(x => x.part === p);
      const done = items.filter(x => state.learnedOutline.includes(x.id)).length;
      const titles = {
        1: 'Phần 1: Cấu trúc bộ VXL 8086 & Hệ thống hỗ trợ (3đ)',
        2: 'Phần 2: Vào ra, 8255A, 8253, RS-232, Ngắt, Video, USB, DMA (3đ)',
        3: 'Phần 3: Bài tập lập trình Assembly .COM (4đ)'
      };
      return { part: p, title: titles[p], total: items.length, done, pct: items.length ? Math.round((done / items.length) * 100) : 0 };
    });

    const wrongItems = state.wrongItems || [];
    const recentQuizzes = (state.quizHistory || []).slice(0, 5);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Tổng quan ôn tập môn Cấu trúc máy tính</h1>
          <p class="page-desc">Bám sát 100% 3 đề cương chính thức (66 câu hỏi) và hệ thống bài giảng Intel 8086, Vào/Ra, Hợp ngữ Assembly.</p>
        </div>
        <div class="toolbar" style="margin:0">
          <a href="#/outline" class="btn">📋 Bắt đầu ôn đề cương</a>
          <a href="#/quiz" class="btn btn-outline">📝 Làm đề thi thử</a>
        </div>
      </div>

      <div class="grid-4" style="margin-bottom:14px">
        <div class="stat-card">
          <div class="stat-label">Tổng câu hỏi đề cương</div>
          <div class="stat-value">${totalOutline} câu</div>
          <div class="stat-sub">Phần 1: 28 · Phần 2: 20 · Phần 3: 18</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Nội dung đã ôn tập</div>
          <div class="stat-value" style="color:var(--success)">${learnedCount} / ${totalOutline}</div>
          <div class="stat-sub">Đánh dấu cần xem lại: ${hardCount} câu</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Bài tập đã hoàn thành</div>
          <div class="stat-value" style="color:var(--primary)">${state.completedExercises.length}</div>
          <div class="stat-sub">Trong 8 dạng bài tập trọng tâm</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Tỷ lệ hoàn thành đề cương</div>
          <div class="stat-value">${pct}%</div>
          <div class="progress-bar" style="margin-top:6px"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h2>Tiến độ theo 3 phần đề cương chính thức</h2>
          ${partStats.map(ps => `
            <div style="margin-bottom:12px">
              <div style="display:flex;justify-content:space-between;font-size:0.9rem;margin-bottom:4px">
                <a href="#/outline?part=${ps.part}"><strong>${escapeHtml(ps.title)}</strong></a>
                <span>${ps.done}/${ps.total} (${ps.pct}%)</span>
              </div>
              <div class="progress-bar"><div class="progress-fill" style="width:${ps.pct}%"></div></div>
            </div>
          `).join('')}
          <h3 style="margin-top:16px">9 Chuyên đề lý thuyết trọng tâm</h3>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">
            ${data.theory.map(t => `<a class="btn btn-sm btn-outline" href="#/theory?topic=${t.id}">CĐ${t.order}: ${escapeHtml(t.title.split('&')[0].trim())}</a>`).join('')}
          </div>
        </div>

        <div class="card">
          <h2>Truy cập nhanh bài tập trọng tâm & mô phỏng</h2>
          <div class="grid-2" style="gap:8px;margin-top:8px">
            <a class="btn btn-outline" href="#/exercises?type=EX-ADDR">📍 Tính địa chỉ 20-bit 8086</a>
            <a class="btn btn-outline" href="#/exercises?type=EX-FLAGS">🚩 Tính 6 cờ trạng thái</a>
            <a class="btn btn-outline" href="#/exercises?type=EX-IVT">⚡ Bảng Vector Ngắt IVT</a>
            <a class="btn btn-outline" href="#/exercises?type=EX-VRAM">🖥️ Video RAM & Thuộc tính</a>
            <a class="btn btn-outline" href="#/exercises?type=EX-CHIPS">🔌 8255A / 8253 / 8259 / 8250</a>
            <a class="btn btn-outline" href="#/exercises?type=EX-MEM">💾 Giải mã chip nhớ RAM</a>
            <a class="btn" href="#/sim-decoder">🔌 Mạch 74LS138 (8255/8253/8259)</a>
            <a class="btn" href="#/sim-8086?preset=emu_mul_div">💻 Mô phỏng 8086 & Code ASM Slide</a>
            <a class="btn" href="#/sim-uart?preset=p2_q4">📡 Mô phỏng UART RS-232</a>
            <a class="btn btn-outline" href="#/tools">🧮 Công cụ giải nhanh bài tập</a>
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h2>Nội dung thường trả lời sai (${wrongItems.length})</h2>
          ${wrongItems.length === 0
            ? `<p class="page-desc">Chưa có câu làm sai nào. Khi bạn trả lời sai ở mục Bài tập hoặc Trắc nghiệm, hệ thống sẽ tự động gom vào đây để ôn lại.</p>`
            : wrongItems.slice(0, 10).map(w => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--border)">
                <div>
                  <span class="badge badge-must_memorize">Sai ${w.wrongCount} lần</span>
                  <strong style="margin-left:4px">${escapeHtml(w.topic)}</strong>
                  <div style="font-size:0.86rem;color:var(--text-muted)">${escapeHtml(w.title)}</div>
                </div>
                <div style="display:flex;gap:5px;flex-shrink:0">
                  ${w.outlineId ? `<a class="btn btn-sm btn-outline" href="#/outline?id=${w.outlineId}">Ôn câu ${w.outlineId}</a>` : ''}
                  <button class="btn btn-sm btn-outline" data-clear-wrong="${escapeHtml(w.id)}">Đã nắm</button>
                </div>
              </div>
            `).join('')}
        </div>

        <div class="card">
          <h2>Lịch sử thi thử & Sao lưu tiến độ</h2>
          ${recentQuizzes.length === 0
            ? `<p class="page-desc">Chưa có lượt thi thử nào. <a href="#/quiz">Bắt đầu bài thi thử đầu tiên →</a></p>`
            : `<div class="table-wrap"><table class="data-table">
                <thead><tr><th>Thời gian</th><th>Chế độ</th><th>Kết quả</th><th>Điểm</th></tr></thead>
                <tbody>${recentQuizzes.map(q => `
                  <tr>
                    <td>${escapeHtml(q.date)}</td>
                    <td>${escapeHtml(q.mode)}</td>
                    <td>${q.correct}/${q.total}</td>
                    <td><strong>${q.score}/10</strong></td>
                  </tr>`).join('')}</tbody>
              </table></div>`}
          <div class="toolbar" style="margin-top:12px;margin-bottom:0">
            <button class="btn btn-sm btn-outline" id="btnExportProg">⬇️ Xuất tiến độ JSON</button>
            <label class="btn btn-sm btn-outline" style="cursor:pointer">⬆️ Nhập tiến độ JSON<input type="file" id="inpImportProg" accept=".json" class="hidden"/></label>
            <button class="btn btn-sm btn-danger" id="btnResetProg">🗑️ Đặt lại tiến độ</button>
          </div>
          <div id="progMsg"></div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-clear-wrong]').forEach(btn => {
      btn.addEventListener('click', () => {
        clearWrongItem(btn.dataset.clearWrong);
        render();
      });
    });

    container.querySelector('#btnExportProg')?.addEventListener('click', () => {
      const blob = new Blob([exportProgressJSON()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'tien-do-ctmt.json';
      a.click();
      URL.revokeObjectURL(url);
    });

    container.querySelector('#inpImportProg')?.addEventListener('change', async e => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        importProgressJSON(await file.text());
        render();
      } catch (err) {
        container.querySelector('#progMsg').innerHTML = `<div class="alert alert-err">Lỗi nhập file: ${escapeHtml(err.message)}</div>`;
      }
    });

    container.querySelector('#btnResetProg')?.addEventListener('click', () => {
      if (confirm('Bạn có chắc muốn xóa toàn bộ tiến độ ôn tập đã lưu trên trình duyệt này?')) {
        resetProgress();
        render();
      }
    });
  };

  render();
}
