import { recordWrongItem, addQuizResult } from '../core/storage.js';
import { escapeHtml, formatInline } from '../core/render-utils.js';
import { checkAnswer } from '../core/exercise-gen.js';

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function renderQuiz(container, data) {
  const topics = [...new Set(data.quiz.map(q => q.topic))];
  let phase = 'setup'; // setup | running | review
  let mode = 'exam'; // exam | practice
  let selTopic = 'all';
  let selDiff = 'all';
  let numQ = 15;
  let durationMin = 20;

  let activeQuestions = [];
  let answers = {};
  let remainingSec = 0;
  let timerId = null;
  let summary = null;

  const stopTimer = () => { if (timerId) { clearInterval(timerId); timerId = null; } };

  const isCorrect = (q, ans) => {
    if (ans === undefined || ans === null || ans === '') return false;
    if (q.type === 'fill') return checkAnswer(ans, q);
    if (q.type === 'multiple') {
      const u = Array.isArray(ans) ? [...ans].sort().join(',') : '';
      const exp = [...q.answer].sort().join(',');
      return u === exp;
    }
    return Number(ans) === Number(q.answer);
  };

  const submitExam = () => {
    stopTimer();
    let correct = 0;
    const reviewTopics = new Set();
    activeQuestions.forEach(q => {
      if (isCorrect(q, answers[q.id])) {
        correct++;
      } else {
        reviewTopics.add(q.topic);
        recordWrongItem({
          id: q.id, type: 'quiz', topic: q.topic,
          title: q.prompt.slice(0, 90), outlineId: q.outlineId || ''
        });
      }
    });
    const score = activeQuestions.length ? Number(((correct / activeQuestions.length) * 10).toFixed(2)) : 0;
    summary = { correct, total: activeQuestions.length, score, reviewTopics: [...reviewTopics] };
    addQuizResult({
      date: new Date().toLocaleString('vi-VN'),
      mode: mode === 'exam' ? `Thi thử (${numQ} câu)` : `Luyện tập (${selTopic === 'all' ? 'Tất cả' : selTopic})`,
      correct, total: activeQuestions.length, score
    });
    phase = 'review';
    render();
  };

  const render = () => {
    if (phase === 'setup') {
      const poolCount = data.quiz.filter(q =>
        (selTopic === 'all' || q.topic === selTopic) &&
        (selDiff === 'all' || q.difficulty === selDiff)
      ).length;

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1>Trắc nghiệm & Thi thử tổng hợp (${data.quiz.length} câu chuẩn nguồn gốc)</h1>
            <p class="page-desc">Hỗ trợ đầy đủ: 1 đáp án, nhiều đáp án, Đúng/Sai, điền kết quả, đọc trạng thái thanh ghi/cờ, câu hỏi có hình ảnh và tính toán.</p>
          </div>
        </div>

        <div class="card">
          <h2>Thiết lập bài làm</h2>
          <div class="tab-group" style="margin:10px 0 14px">
            <button class="tab-btn ${mode === 'exam' ? 'active' : ''}" data-qmode="exam">⏱️ Thi thử tổng hợp (Có đồng hồ)</button>
            <button class="tab-btn ${mode === 'practice' ? 'active' : ''}" data-qmode="practice">🎯 Luyện tập theo chuyên đề</button>
          </div>

          <div class="form-row">
            <div class="form-field">
              <label for="qTopic">Chuyên đề</label>
              <select id="qTopic">
                <option value="all" ${selTopic === 'all' ? 'selected' : ''}>Tất cả chuyên đề (${data.quiz.length} câu)</option>
                ${topics.map(t => `<option value="${escapeHtml(t)}" ${selTopic === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label for="qDiff">Mức độ khó</label>
              <select id="qDiff">
                <option value="all" ${selDiff === 'all' ? 'selected' : ''}>Mọi mức độ</option>
                <option value="Cơ bản" ${selDiff === 'Cơ bản' ? 'selected' : ''}>Cơ bản</option>
                <option value="Trung bình" ${selDiff === 'Trung bình' ? 'selected' : ''}>Trung bình</option>
                <option value="Nâng cao" ${selDiff === 'Nâng cao' ? 'selected' : ''}>Nâng cao</option>
              </select>
            </div>
            <div class="form-field">
              <label for="qNum">Số câu hỏi (tối đa ${poolCount})</label>
              <select id="qNum">
                ${[5, 10, 15, 20, 30, 45].map(n => `<option value="${n}" ${numQ === n ? 'selected' : ''}>${n} câu</option>`).join('')}
              </select>
            </div>
            ${mode === 'exam' ? `
              <div class="form-field">
                <label for="qTime">Thời gian (phút)</label>
                <select id="qTime">
                  ${[5, 10, 15, 20, 30, 45].map(m => `<option value="${m}" ${durationMin === m ? 'selected' : ''}>${m} phút</option>`).join('')}
                </select>
              </div>` : ''}
          </div>

          <div style="margin-top:12px;display:flex;gap:10px;align-items:center">
            <button class="btn" id="btnStartQuiz" ${poolCount === 0 ? 'disabled' : ''}>▶ Bắt đầu làm bài (${Math.min(numQ, poolCount)} câu)</button>
            <span class="page-desc">Hiện có <strong>${poolCount}</strong> câu phù hợp bộ lọc.</span>
          </div>
        </div>
      `;

      container.querySelectorAll('[data-qmode]').forEach(b => b.addEventListener('click', () => { mode = b.dataset.qmode; render(); }));
      container.querySelector('#qTopic')?.addEventListener('change', e => { selTopic = e.target.value; render(); });
      container.querySelector('#qDiff')?.addEventListener('change', e => { selDiff = e.target.value; render(); });
      container.querySelector('#qNum')?.addEventListener('change', e => { numQ = Number(e.target.value); render(); });
      container.querySelector('#qTime')?.addEventListener('change', e => { durationMin = Number(e.target.value); render(); });
      container.querySelector('#btnStartQuiz')?.addEventListener('click', () => {
        const pool = data.quiz.filter(q =>
          (selTopic === 'all' || q.topic === selTopic) &&
          (selDiff === 'all' || q.difficulty === selDiff)
        );
        activeQuestions = shuffle(pool).slice(0, Math.min(numQ, pool.length));
        answers = {};
        summary = null;
        phase = 'running';
        if (mode === 'exam') {
          remainingSec = durationMin * 60;
          timerId = setInterval(() => {
            remainingSec--;
            const clock = container.querySelector('#quizClock');
            if (clock) {
              const mm = String(Math.floor(Math.max(0, remainingSec) / 60)).padStart(2, '0');
              const ss = String(Math.max(0, remainingSec) % 60).padStart(2, '0');
              clock.textContent = `⏱️ ${mm}:${ss}`;
            }
            if (remainingSec <= 0) submitExam();
          }, 1000);
        }
        render();
      });
      return;
    }

    const mm = String(Math.floor(Math.max(0, remainingSec) / 60)).padStart(2, '0');
    const ss = String(Math.max(0, remainingSec) % 60).padStart(2, '0');
    const typeLabels = {
      single: 'Một đáp án', multiple: 'Nhiều đáp án', boolean: 'Đúng / Sai',
      fill: 'Điền kết quả', register: 'Đọc thanh ghi / cờ', image: 'Câu hỏi hình ảnh', calc: 'Tính toán'
    };

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>${phase === 'review' ? 'Kết quả & Chấm điểm chi tiết' : (mode === 'exam' ? 'Đang làm bài thi thử' : 'Đang luyện tập trắc nghiệm')}</h1>
          <p class="page-desc">Tổng số: ${activeQuestions.length} câu · Đã trả lời: ${Object.keys(answers).length}/${activeQuestions.length}</p>
        </div>
        <div class="toolbar" style="margin:0">
          ${phase === 'running' && mode === 'exam' ? `<strong id="quizClock" class="badge badge-must_memorize" style="font-size:0.95rem;padding:6px 12px">⏱️ ${mm}:${ss}</strong>` : ''}
          ${phase === 'running' ? `<button class="btn btn-success" id="btnSubmitQuiz">✓ Nộp bài & Chấm điểm</button>` : ''}
          <button class="btn btn-outline" id="btnBackSetup">↺ Đề mới</button>
        </div>
      </div>

      ${phase === 'review' && summary ? `
        <div class="card" style="border-left:4px solid ${summary.score >= 7 ? 'var(--success)' : 'var(--warning)'}">
          <div class="grid-3">
            <div><div class="stat-label">Điểm số (thang 10)</div><div class="stat-value" style="color:var(--primary)">${summary.score} / 10</div></div>
            <div><div class="stat-label">Số câu trả lời đúng</div><div class="stat-value" style="color:var(--success)">${summary.correct} / ${summary.total}</div></div>
            <div>
              <div class="stat-label">Kiến thức cần ôn lại</div>
              <div style="margin-top:4px">${summary.reviewTopics.length === 0 ? '<span class="badge badge-done">Xuất sắc! Không sai chuyên đề nào</span>' : summary.reviewTopics.map(t => `<span class="badge badge-must_memorize" style="margin:2px">${escapeHtml(t)}</span>`).join('')}</div>
            </div>
          </div>
        </div>` : ''}

      ${activeQuestions.map((q, idx) => {
        const userAns = answers[q.id];
        const ok = phase === 'review' ? isCorrect(q, userAns) : null;
        return `
          <div class="card" style="${phase === 'review' ? `border-left:4px solid ${ok ? 'var(--success)' : 'var(--danger)'}` : ''}">
            <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:8px">
              <strong>Câu ${idx + 1}</strong>
              <span class="badge badge-neutral">${typeLabels[q.type] || q.type}</span>
              <span class="badge badge-understand">${escapeHtml(q.topic)}</span>
              <span class="badge badge-practice">${escapeHtml(q.difficulty)}</span>
              ${phase === 'review' ? (ok ? '<span class="badge badge-done">✓ Đúng</span>' : '<span class="badge badge-must_memorize">✕ Sai</span>') : ''}
            </div>

            ${q.code ? `<pre><code>${escapeHtml(q.code)}</code></pre>` : ''}
            ${q.image ? `<div class="diagram-box" style="margin-bottom:8px"><img src="${escapeHtml(q.image)}" alt="Hình minh họa ${q.id}"/></div>` : ''}
            <p style="font-weight:500">${formatInline(q.prompt)}</p>

            ${q.type === 'fill' ? `
              <input class="input input-mono" data-fill="${q.id}" value="${escapeHtml(userAns || '')}" placeholder="Nhập kết quả..." ${phase === 'review' ? 'disabled' : ''} style="min-width:240px"/>
            ` : q.type === 'multiple' ? `
              <div>
                ${q.options.map((opt, oi) => {
                  const arr = Array.isArray(userAns) ? userAns : [];
                  const checked = arr.includes(oi);
                  const cls = phase === 'review'
                    ? (q.answer.includes(oi) ? 'opt-correct' : (checked ? 'opt-wrong' : ''))
                    : '';
                  return `<label class="quiz-opt ${cls}">
                    <input type="checkbox" data-multi="${q.id}" value="${oi}" ${checked ? 'checked' : ''} ${phase === 'review' ? 'disabled' : ''}/>
                    <span>${formatInline(opt)}</span>
                  </label>`;
                }).join('')}
              </div>
            ` : `
              <div>
                ${q.options.map((opt, oi) => {
                  const checked = userAns !== undefined && Number(userAns) === oi;
                  const cls = phase === 'review'
                    ? (Number(q.answer) === oi ? 'opt-correct' : (checked ? 'opt-wrong' : ''))
                    : '';
                  return `<label class="quiz-opt ${cls}">
                    <input type="radio" name="q-${q.id}" data-radio="${q.id}" value="${oi}" ${checked ? 'checked' : ''} ${phase === 'review' ? 'disabled' : ''}/>
                    <span>${formatInline(opt)}</span>
                  </label>`;
                }).join('')}
              </div>
            `}

            ${phase === 'review' ? `
              <div class="alert ${ok ? 'alert-ok' : 'alert-info'}" style="margin-top:8px">
                <strong>Đáp án đúng:</strong> ${q.type === 'fill' ? `<code>${escapeHtml(q.answer)}</code>` : q.type === 'multiple' ? q.answer.map(i => escapeHtml(q.options[i])).join(' ; ') : escapeHtml(q.options[q.answer])}<br/>
                <strong>Giải thích:</strong> ${formatInline(q.explanation)}
                ${q.outlineId ? `<div style="margin-top:6px"><a class="btn btn-sm btn-outline" href="#/outline?id=${q.outlineId}">📋 Ôn lại câu đề cương ${q.outlineId}</a></div>` : ''}
              </div>` : ''}
          </div>
        `;
      }).join('')}
    `;

    container.querySelectorAll('[data-radio]').forEach(el => {
      el.addEventListener('change', () => { answers[el.dataset.radio] = Number(el.value); });
    });
    container.querySelectorAll('[data-multi]').forEach(el => {
      el.addEventListener('change', () => {
        const qid = el.dataset.multi;
        const checked = [...container.querySelectorAll(`[data-multi="${qid}"]:checked`)].map(x => Number(x.value));
        answers[qid] = checked;
      });
    });
    container.querySelectorAll('[data-fill]').forEach(el => {
      el.addEventListener('input', () => { answers[el.dataset.fill] = el.value; });
    });

    container.querySelector('#btnSubmitQuiz')?.addEventListener('click', submitExam);
    container.querySelector('#btnBackSetup')?.addEventListener('click', () => { stopTimer(); phase = 'setup'; render(); });
  };

  render();
  return stopTimer;
}
