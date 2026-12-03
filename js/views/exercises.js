import { loadState, toggleInList, markCompletedExercise, recordWrongItem } from '../core/storage.js';
import { escapeHtml, formatInline, renderFormulaHtml, hydrateFormulas } from '../core/render-utils.js';
import { generateRandomProblem, checkAnswer } from '../core/exercise-gen.js';

export function renderExercises(container, data, params) {
  let activeType = params.get('type') || data.exercises[0]?.id || 'EX-ADDR';
  // Runtime state per problem id: { userInput, status, showHint, revealedSteps }
  const problemUI = new Map();
  const generatedByType = new Map();

  const getUI = pid => {
    if (!problemUI.has(pid)) problemUI.set(pid, { userInput: '', status: null, showHint: false, revealedSteps: 0 });
    return problemUI.get(pid);
  };

  const render = () => {
    const state = loadState();
    const cat = data.exercises.find(e => e.id === activeType) || data.exercises[0];
    const dynList = generatedByType.get(cat.id) || [];
    const allProblems = [...cat.fixedProblems, ...dynList];

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Hệ thống Bài tập tự luyện & Sinh đề ngẫu nhiên</h1>
          <p class="page-desc">Phân loại theo 8 dạng bài trọng tâm từ đề cương. Lời giải được ẩn mặc định — nhập đáp án kiểm tra hoặc mở từng bước gợi ý.</p>
        </div>
      </div>

      <div class="tab-group" style="margin-bottom:14px">
        ${data.exercises.map(ex => `
          <button class="tab-btn ${ex.id === cat.id ? 'active' : ''}" data-ex="${ex.id}">
            ${escapeHtml(ex.title.split(':')[0])}: ${escapeHtml(ex.title.split(':')[1]?.trim().slice(0, 26) || '')}
          </button>
        `).join('')}
      </div>

      <div class="card">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:center">
          <h2>${escapeHtml(cat.title)}</h2>
          <span class="badge badge-practice">Độ khó: ${escapeHtml(cat.difficulty)}</span>
        </div>

        <div class="grid-2" style="margin-top:10px">
          <div>
            <div class="q-section-title">📌 Kiến thức sử dụng</div>
            <p>${formatInline(cat.knowledge)}</p>
            <div class="q-section-title">📐 Công thức tổng quát</div>
            ${cat.formulas.map(f => `<div class="formula-box" data-tex="${escapeHtml(f)}">${renderFormulaHtml(f)}</div>`).join('')}
          </div>
          <div>
            <div class="q-section-title">🧭 Quy trình giải</div>
            <ol style="margin:0 0 10px;padding-left:20px">${cat.procedure.map(s => `<li>${formatInline(s)}</li>`).join('')}</ol>
            <div class="q-section-title">💡 Ví dụ mẫu</div>
            <div class="quick-box">${formatInline(cat.workedExample)}</div>
          </div>
        </div>

        <div style="margin-top:10px">
          <div class="q-section-title">⚠️ Các trường hợp đặc biệt cần lưu ý</div>
          <ul style="margin:0;padding-left:20px">${cat.specialCases.map(s => `<li>${formatInline(s)}</li>`).join('')}</ul>
        </div>
        <div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:6px;align-items:center">
          <strong style="font-size:0.84rem">Đề cương liên quan:</strong>
          ${cat.outlineRef.map(oid => `<a class="btn btn-sm btn-outline" href="#/outline?id=${oid}">${oid}</a>`).join('')}
        </div>
      </div>

      <div class="toolbar" style="justify-content:space-between">
        <h2 style="margin:0">Bài tập tự luyện (${allProblems.length} bài)</h2>
        <button class="btn" id="btnGenProblem">🎲 Sinh thêm bài tập ngẫu nhiên</button>
      </div>

      ${allProblems.map((prob, idx) => {
        const ui = getUI(prob.id);
        const isDone = state.completedExercises.includes(prob.id);
        const isHard = state.hardExercises.includes(prob.id);
        return `
          <div class="card" id="prob-${prob.id}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
              <div>
                <strong>Bài ${idx + 1}</strong>
                ${prob.id.startsWith('GEN-') ? '<span class="badge badge-understand">Sinh ngẫu nhiên</span>' : '<span class="badge badge-neutral">Bài chuẩn đề cương</span>'}
                ${isDone ? '<span class="badge badge-done">✓ Đã giải đúng</span>' : ''}
                ${isHard ? '<span class="badge badge-practice">★ Đánh dấu khó</span>' : ''}
              </div>
              <button class="btn btn-sm ${isHard ? 'btn-warning' : 'btn-outline'}" data-hard-ex="${prob.id}">
                ${isHard ? '★ Đang đánh dấu khó' : '☆ Đánh dấu khó'}
              </button>
            </div>

            <p style="font-size:0.96rem">${formatInline(prob.prompt)}</p>

            <div class="form-row">
              <div class="form-field" style="flex:1;min-width:220px">
                <label for="ans-${prob.id}">Nhập đáp án của bạn:</label>
                <input type="text" class="input input-mono" id="ans-${prob.id}" value="${escapeHtml(ui.userInput)}" placeholder="Nhập đáp án..." />
              </div>
              <button class="btn" data-check="${prob.id}">Kiểm tra</button>
              <button class="btn btn-outline" data-hint="${prob.id}">💡 Gợi ý</button>
              <button class="btn btn-outline" data-next-step="${prob.id}">
                ${ui.revealedSteps < prob.steps.length ? `👁️ Xem bước ${ui.revealedSteps + 1}/${prob.steps.length}` : '✓ Đã hiện đủ bước'}
              </button>
              <button class="btn btn-outline" data-retry="${prob.id}">↺ Làm lại</button>
            </div>

            ${ui.status === 'correct' ? `<div class="alert alert-ok">🎉 Chính xác! Đáp án chuẩn: <strong>${escapeHtml(prob.answer)}</strong>.</div>` : ''}
            ${ui.status === 'wrong' ? `<div class="alert alert-err">❌ Chưa đúng. Hãy xem gợi ý hoặc mở từng bước giải để kiểm tra lại phép tính.</div>` : ''}
            ${ui.showHint ? `<div class="alert alert-info"><strong>Gợi ý:</strong> ${formatInline(prob.hint)}</div>` : ''}

            ${ui.revealedSteps > 0 ? `
              <div class="q-section" style="margin-top:8px">
                <div class="q-section-title">Lời giải từng bước (${ui.revealedSteps}/${prob.steps.length})</div>
                <ol style="margin:0;padding-left:20px">
                  ${prob.steps.slice(0, ui.revealedSteps).map(st => `<li style="margin-bottom:4px">${formatInline(st)}</li>`).join('')}
                </ol>
              </div>` : ''}
          </div>
        `;
      }).join('')}
    `;

    hydrateFormulas(container);

    container.querySelectorAll('[data-ex]').forEach(btn => {
      btn.addEventListener('click', () => { activeType = btn.dataset.ex; render(); });
    });

    container.querySelector('#btnGenProblem')?.addEventListener('click', () => {
      const p = generateRandomProblem(cat.generatorType);
      const list = generatedByType.get(cat.id) || [];
      list.unshift(p);
      generatedByType.set(cat.id, list.slice(0, 6));
      render();
    });

    allProblems.forEach(prob => {
      const inp = container.querySelector(`#ans-${prob.id}`);
      inp?.addEventListener('input', e => { getUI(prob.id).userInput = e.target.value; });
      inp?.addEventListener('keydown', e => {
        if (e.key === 'Enter') container.querySelector(`[data-check="${prob.id}"]`)?.click();
      });
    });

    container.querySelectorAll('[data-check]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.check;
        const prob = allProblems.find(x => x.id === pid);
        const ui = getUI(pid);
        const val = container.querySelector(`#ans-${pid}`)?.value || '';
        ui.userInput = val;
        if (!val.trim()) { ui.status = 'wrong'; render(); return; }
        if (checkAnswer(val, prob)) {
          ui.status = 'correct';
          markCompletedExercise(pid);
        } else {
          ui.status = 'wrong';
          recordWrongItem({ id: pid, type: 'exercise', topic: cat.title, title: prob.prompt.slice(0, 90), outlineId: cat.outlineRef[0] || '' });
        }
        render();
      });
    });

    container.querySelectorAll('[data-hint]').forEach(btn => {
      btn.addEventListener('click', () => { const ui = getUI(btn.dataset.hint); ui.showHint = !ui.showHint; render(); });
    });
    container.querySelectorAll('[data-next-step]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.nextStep;
        const prob = allProblems.find(x => x.id === pid);
        const ui = getUI(pid);
        if (ui.revealedSteps < prob.steps.length) ui.revealedSteps++;
        render();
      });
    });
    container.querySelectorAll('[data-retry]').forEach(btn => {
      btn.addEventListener('click', () => {
        problemUI.set(btn.dataset.retry, { userInput: '', status: null, showHint: false, revealedSteps: 0 });
        render();
      });
    });
    container.querySelectorAll('[data-hard-ex]').forEach(btn => {
      btn.addEventListener('click', () => { toggleInList('hardExercises', btn.dataset.hardEx); render(); });
    });
  };

  render();
}
