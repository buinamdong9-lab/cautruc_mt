import {
  solveBaseAndComplement, solveAddress8086, solveIVT, solveVideoRam,
  solveTimer8253, solveUart8250Divisor, solve8255CW, solve8259ICW,
  solveBusAndBandwidth, solveMemoryDecode
} from '../core/calculators.js';
import { escapeHtml, formatInline, renderFormulaHtml, hydrateFormulas } from '../core/render-utils.js';

const TOOL_TABS = [
  { id: 'addr', label: '1. Địa chỉ 8086' },
  { id: 'base', label: '2. Đổi cơ số & Bù 1/2' },
  { id: 'ivt', label: '3. Vector Ngắt IVT' },
  { id: 'vram', label: '4. Video RAM & Màu' },
  { id: 'timer8253', label: '5. 8253 & UART 8250' },
  { id: 'chips', label: '6. 8255A & 8259A' },
  { id: 'bus', label: '7. Chu kỳ Bus & AGP' },
  { id: 'mem', label: '8. Giải mã Chip nhớ' }
];

function renderResultBox(res) {
  if (!res) return '';
  if (!res.ok) return `<div class="alert alert-err">⚠️ ${escapeHtml(res.error)}</div>`;
  return `
    <div class="card" style="background:var(--surface-alt);margin-top:12px">
      <div class="q-section-title">📐 Công thức áp dụng</div>
      <div class="formula-box" data-tex="${escapeHtml(res.formula)}">${renderFormulaHtml(res.formula)}</div>
      <div class="q-section-title" style="margin-top:10px">📝 Trình bày từng bước thay số & Lời giải</div>
      <ol style="margin:0;padding-left:20px">
        ${res.steps.map(s => `<li style="margin-bottom:4px">${formatInline(s)}</li>`).join('')}
      </ol>
    </div>`;
}

export function renderTools(container, _data, params) {
  let active = TOOL_TABS.some(t => t.id === params.get('tool')) ? params.get('tool') : 'addr';

  const render = () => {
    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Công cụ giải nhanh bài tập Cấu trúc máy tính</h1>
          <p class="page-desc">Mỗi công cụ không chỉ cho đáp số mà trình bày đầy đủ công thức, bước thay số và kết luận theo đúng chuẩn chấm điểm đề thi.</p>
        </div>
      </div>

      <div class="tab-group" style="margin-bottom:14px">
        ${TOOL_TABS.map(t => `<button class="tab-btn ${t.id === active ? 'active' : ''}" data-tool="${t.id}">${t.label}</button>`).join('')}
      </div>

      <div id="toolBody"></div>
    `;

    const body = container.querySelector('#toolBody');
    renderActiveTool(body, active);
    hydrateFormulas(body);

    container.querySelectorAll('[data-tool]').forEach(btn => {
      btn.addEventListener('click', () => { active = btn.dataset.tool; render(); });
    });
  };

  render();
}

function renderActiveTool(body, id) {
  const showOut = (sel, res) => {
    const el = body.querySelector(sel);
    if (!el) return;
    el.innerHTML = renderResultBox(res);
    hydrateFormulas(el);
  };

  if (id === 'addr') {
    body.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h3>Tính Địa chỉ vật lý 20-bit từ Segment:Offset</h3>
          <div class="form-row">
            <div class="form-field"><label>Segment (HEX)</label><input id="tSeg" class="input input-mono" value="125A"/></div>
            <div class="form-field"><label>Offset (HEX)</label><input id="tOff" class="input input-mono" value="0104"/></div>
            <button class="btn" id="btnToPa">Tính PA</button>
          </div>
          <div id="outToPa"></div>
        </div>
        <div class="card">
          <h3>Tìm các Địa chỉ logic từ Địa chỉ vật lý 20-bit</h3>
          <div class="form-row">
            <div class="form-field"><label>Địa chỉ vật lý (HEX 20-bit)</label><input id="tPa" class="input input-mono" value="256A3"/></div>
            <button class="btn" id="btnToLog">Sinh địa chỉ logic</button>
          </div>
          <div id="outToLog"></div>
        </div>
      </div>`;
    const run1 = () => showOut('#outToPa', solveAddress8086('to_pa', body.querySelector('#tSeg').value, body.querySelector('#tOff').value, ''));
    const run2 = () => showOut('#outToLog', solveAddress8086('to_logic', '', '', body.querySelector('#tPa').value));
    body.querySelector('#btnToPa').addEventListener('click', run1);
    body.querySelector('#btnToLog').addEventListener('click', run2);
    run1(); run2();
    return;
  }

  if (id === 'base') {
    body.innerHTML = `
      <div class="card">
        <h3>Chuyển đổi hệ đếm (BIN / OCT / DEC / HEX) & Số bù 1, bù 2</h3>
        <div class="form-row">
          <div class="form-field"><label>Giá trị nhập</label><input id="bVal" class="input input-mono" value="-45"/></div>
          <div class="form-field"><label>Hệ cơ số đầu vào</label>
            <select id="bBase"><option value="10" selected>Thập phân (DEC)</option><option value="16">Thập lục phân (HEX)</option><option value="2">Nhị phân (BIN)</option><option value="8">Bát phân (OCT)</option></select>
          </div>
          <div class="form-field"><label>Độ rộng bit</label>
            <select id="bWidth"><option value="8" selected>8 bit</option><option value="16">16 bit</option></select>
          </div>
          <button class="btn" id="btnBase">Tính toán</button>
        </div>
        <div id="outBase"></div>
      </div>`;
    const run = () => showOut('#outBase', solveBaseAndComplement(body.querySelector('#bVal').value, body.querySelector('#bBase').value, body.querySelector('#bWidth').value));
    body.querySelector('#btnBase').addEventListener('click', run);
    run();
    return;
  }

  if (id === 'ivt') {
    body.innerHTML = `
      <div class="card">
        <h3>Xác định 4 ngăn nhớ trong Bảng Vector Ngắt (IVT)</h3>
        <div class="form-row">
          <div class="form-field"><label>Số hiệu ngắt INT (HEX 00h–FFh)</label><input id="iNum" class="input input-mono" value="36"/></div>
          <button class="btn" id="btnIvt">Tính ô nhớ IVT</button>
          <button class="btn btn-sm btn-outline" data-ivt="36">Mẫu P2-06 (36h)</button>
          <button class="btn btn-sm btn-outline" data-ivt="27">Mẫu P2-07 (27h)</button>
          <button class="btn btn-sm btn-outline" data-ivt="50">Mẫu P3-17 (50h)</button>
          <button class="btn btn-sm btn-outline" data-ivt="60">Mẫu P3-18 (60h)</button>
        </div>
        <div id="outIvt"></div>
      </div>`;
    const run = () => showOut('#outIvt', solveIVT(body.querySelector('#iNum').value));
    body.querySelector('#btnIvt').addEventListener('click', run);
    body.querySelectorAll('[data-ivt]').forEach(b => b.addEventListener('click', () => { body.querySelector('#iNum').value = b.dataset.ivt; run(); }));
    run();
    return;
  }

  if (id === 'vram') {
    const colors = ['0: Đen', '1: Xanh dương', '2: Xanh lục', '3: Xanh lơ', '4: Đỏ', '5: Tím', '6: Nâu/Vàng', '7: Trắng'];
    const cssCol = ['#000', '#0000aa', '#00aa00', '#00aaaa', '#aa0000', '#aa00aa', '#aa5500', '#d4d4d4'];
    const cssBright = ['#555', '#5555ff', '#55ff55', '#55ffff', '#ff5555', '#ff55ff', '#ffff55', '#ffffff'];
    body.innerHTML = `
      <div class="card">
        <h3>Tính địa chỉ Video RAM (B8000h) & Tạo Byte thuộc tính màu</h3>
        <div class="form-row">
          <div class="form-field"><label>Dòng (0–24)</label><input id="vRow" type="number" min="0" max="24" class="input" value="12"/></div>
          <div class="form-field"><label>Cột (0–79)</label><input id="vCol" type="number" min="0" max="79" class="input" value="20"/></div>
          <div class="form-field"><label>Chế độ cột</label><select id="vCols"><option value="80" selected>80×25 (Mode 02/03)</option><option value="40">40×25 (Mode 00/01)</option></select></div>
          <div class="form-field"><label>Màu nền (D6–D4)</label><select id="vBg">${colors.map((c, i) => `<option value="${i}" ${i === 4 ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
          <div class="form-field"><label>Màu chữ (D2–D0)</label><select id="vFg">${colors.map((c, i) => `<option value="${i}" ${i === 7 ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
          <label style="font-size:0.85rem"><input type="checkbox" id="vBright"/> Sáng (I=1)</label>
          <label style="font-size:0.85rem"><input type="checkbox" id="vBlink"/> Nháy (BL=1)</label>
          <button class="btn" id="btnVram">Tính Video RAM</button>
        </div>
        <div id="vPreview" style="display:inline-block;padding:8px 18px;border-radius:6px;font-family:var(--font-mono);font-weight:700;border:1px solid var(--border)">CAU TRUC MAY TINH</div>
        <div id="outVram"></div>
      </div>`;
    const run = () => {
      const bg = Number(body.querySelector('#vBg').value);
      const fg = Number(body.querySelector('#vFg').value);
      const br = body.querySelector('#vBright').checked;
      const bl = body.querySelector('#vBlink').checked;
      const prev = body.querySelector('#vPreview');
      prev.style.background = cssCol[bg];
      prev.style.color = br ? cssBright[fg] : cssCol[fg];
      showOut('#outVram', solveVideoRam(body.querySelector('#vRow').value, body.querySelector('#vCol').value, body.querySelector('#vCols').value, bg, fg, bl, br));
    };
    body.querySelector('#btnVram').addEventListener('click', run);
    run();
    return;
  }

  if (id === 'timer8253') {
    body.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h3>Bộ định thời 8253 (Hệ số chia & Từ điều khiển)</h3>
          <div class="form-row">
            <div class="form-field"><label>f vào (kHz)</label><input id="cClk" type="number" step="any" class="input" value="1200"/></div>
            <div class="form-field"><label>f ra (kHz)</label><input id="cOut" type="number" step="any" class="input" value="1"/></div>
            <div class="form-field"><label>Bộ đếm</label><select id="cIdx"><option value="0">Bộ đếm 0</option><option value="1">Bộ đếm 1</option><option value="2">Bộ đếm 2</option></select></div>
            <div class="form-field"><label>Chế độ</label><select id="cMode"><option value="3" selected>Mode 3 (Xung vuông)</option><option value="2">Mode 2 (Xung tỷ lệ)</option><option value="0">Mode 0</option></select></div>
            <button class="btn" id="btn8253">Tính 8253</button>
          </div>
          <div id="out8253"></div>
        </div>
        <div class="card">
          <h3>Hệ số chia Baud UART 8250 (3F8h/3F9h)</h3>
          <div class="form-row">
            <div class="form-field"><label>Tần số Xin (MHz)</label><input id="uXin" type="number" step="any" class="input" value="1.8432"/></div>
            <div class="form-field"><label>Tốc độ Baud (bps)</label><input id="uBaud" type="number" class="input" value="4800"/></div>
            <button class="btn" id="btn8250">Tính hệ số chia</button>
          </div>
          <div id="out8250"></div>
        </div>
      </div>`;
    const r1 = () => showOut('#out8253', solveTimer8253(body.querySelector('#cClk').value, body.querySelector('#cOut').value, Number(body.querySelector('#cIdx').value), Number(body.querySelector('#cMode').value)));
    const r2 = () => showOut('#out8250', solveUart8250Divisor(body.querySelector('#uXin').value, body.querySelector('#uBaud').value));
    body.querySelector('#btn8253').addEventListener('click', r1);
    body.querySelector('#btn8250').addEventListener('click', r2);
    r1(); r2();
    return;
  }

  if (id === 'chips') {
    body.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h3>Bộ mã hóa Từ điều khiển 8255A (Chế độ I/O)</h3>
          <div class="form-row">
            <div class="form-field"><label>Mode Nhóm A</label><select id="mA"><option value="0" selected>Mode 0</option><option value="1">Mode 1</option><option value="2">Mode 2</option></select></div>
            <div class="form-field"><label>Port A</label><select id="pA"><option value="1" selected>Vào (1)</option><option value="0">Ra (0)</option></select></div>
            <div class="form-field"><label>Port CU (4b cao)</label><select id="pCU"><option value="0">Ra (0)</option><option value="1">Vào (1)</option></select></div>
            <div class="form-field"><label>Mode Nhóm B</label><select id="mB"><option value="0" selected>Mode 0</option><option value="1">Mode 1</option></select></div>
            <div class="form-field"><label>Port B</label><select id="pB"><option value="0" selected>Ra (0)</option><option value="1">Vào (1)</option></select></div>
            <div class="form-field"><label>Port CL (4b thấp)</label><select id="pCL"><option value="1" selected>Vào (1)</option><option value="0">Ra (0)</option></select></div>
            <button class="btn" id="btn8255">Tính CW 8255A</button>
          </div>
          <div id="out8255"></div>
        </div>
        <div class="card">
          <h3>Bộ mã hóa ICW1, ICW2, ICW4 cho PIC 8259A</h3>
          <div class="form-row">
            <div class="form-field"><label>Kích phát</label><select id="pTrig"><option value="0" selected>Sườn (0)</option><option value="1">Mức (1)</option></select></div>
            <div class="form-field"><label>Chế độ</label><select id="pSngl"><option value="1" selected>Đơn (1)</option><option value="0">Nối tầng (0)</option></select></div>
            <div class="form-field"><label>IR0 → INT (HEX)</label><input id="pIr0" class="input input-mono" value="60"/></div>
            <div class="form-field"><label>EOI</label><select id="pAeoi"><option value="1" selected>Tự động AEOI (1)</option><option value="0">Bình thường (0)</option></select></div>
            <div class="form-field"><label>Đệm</label><select id="pBuf"><option value="0" selected>Không đệm</option><option value="1">Đệm chủ</option></select></div>
            <div class="form-field"><label>Lồng</label><select id="pSfnm"><option value="0" selected>Không lồng (0)</option><option value="1">Lồng đặc biệt (1)</option></select></div>
            <button class="btn" id="btn8259">Tính ICW 8259A</button>
          </div>
          <div id="out8259"></div>
        </div>
      </div>`;
    const r1 = () => showOut('#out8255', solve8255CW(
      Number(body.querySelector('#mA').value), body.querySelector('#pA').value === '1',
      body.querySelector('#pCU').value === '1', Number(body.querySelector('#mB').value),
      body.querySelector('#pB').value === '1', body.querySelector('#pCL').value === '1'
    ));
    const r2 = () => showOut('#out8259', solve8259ICW(
      body.querySelector('#pTrig').value === '1', body.querySelector('#pSngl').value === '1',
      true, body.querySelector('#pIr0').value, body.querySelector('#pSfnm').value === '1',
      body.querySelector('#pBuf').value === '1', true, body.querySelector('#pAeoi').value === '1', true
    ));
    body.querySelector('#btn8255').addEventListener('click', r1);
    body.querySelector('#btn8259').addEventListener('click', r2);
    r1(); r2();
    return;
  }

  if (id === 'bus') {
    body.innerHTML = `
      <div class="card">
        <h3>Tính thời gian Chu kỳ Bus 4T / Wait-State & Dải thông Bus / AGP</h3>
        <div class="form-row">
          <div class="form-field"><label>Tần số CPU (MHz)</label><input id="cpuF" type="number" step="any" class="input" value="10"/></div>
          <div class="form-field"><label>t_acc RAM (ns)</label><input id="ramT" type="number" step="any" class="input" value="200"/></div>
          <div class="form-field"><label>Độ rộng Bus (bit)</label><input id="busW" type="number" class="input" value="32"/></div>
          <div class="form-field"><label>Tần số Bus (MHz)</label><input id="busF" type="number" step="any" class="input" value="66"/></div>
          <div class="form-field"><label>Hệ số AGP (1x/2x/4x/8x)</label><input id="busM" type="number" step="any" class="input" value="1"/></div>
          <button class="btn" id="btnBus">Tính toán</button>
        </div>
        <div id="outBus"></div>
      </div>`;
    const run = () => showOut('#outBus', solveBusAndBandwidth(
      body.querySelector('#cpuF').value, body.querySelector('#ramT').value,
      body.querySelector('#busW').value, body.querySelector('#busF').value, body.querySelector('#busM').value
    ));
    body.querySelector('#btnBus').addEventListener('click', run);
    run();
    return;
  }

  if (id === 'mem') {
    body.innerHTML = `
      <div class="card">
        <h3>Tính số vi mạch nhớ & Phân bổ bit địa chỉ giải mã RAM/ROM</h3>
        <div class="form-row">
          <div class="form-field"><label>Địa chỉ đầu (HEX)</label><input id="mStart" class="input input-mono" value="00000"/></div>
          <div class="form-field"><label>Địa chỉ cuối (HEX)</label><input id="mEnd" class="input input-mono" value="9FFFF"/></div>
          <div class="form-field"><label>Dung lượng 1 chip (KB)</label><input id="mChip" type="number" class="input" value="4"/></div>
          <div class="form-field"><label>Tổng đường địa chỉ</label><input id="mBits" type="number" class="input" value="20"/></div>
          <button class="btn" id="btnMem">Tính giải mã</button>
        </div>
        <div id="outMem"></div>
      </div>`;
    const run = () => showOut('#outMem', solveMemoryDecode(
      body.querySelector('#mStart').value, body.querySelector('#mEnd').value,
      body.querySelector('#mChip').value, body.querySelector('#mBits').value
    ));
    body.querySelector('#btnMem').addEventListener('click', run);
    run();
  }
}
