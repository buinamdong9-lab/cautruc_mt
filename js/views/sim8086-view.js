import { Cpu8086, SIM8086_PRESETS } from '../core/sim8086-engine.js';
import { escapeHtml } from '../core/render-utils.js';

const hex4 = n => (n & 0xFFFF).toString(16).toUpperCase().padStart(4, '0');
const hex2 = n => (n & 0xFF).toString(16).toUpperCase().padStart(2, '0');
const hex5 = n => (n & 0xFFFFF).toString(16).toUpperCase().padStart(5, '0');

export function renderSim8086(container, _data, params) {
  const cpu = new Cpu8086();
  let activePreset = params.get('preset') && SIM8086_PRESETS[params.get('preset')] ? params.get('preset') : 'p1_q10';
  let sourceCode = SIM8086_PRESETS[activePreset].code;
  let radix = 'HEX'; // HEX | DEC | BIN
  let memSegName = 'DS';
  let memOffset = 0;
  let errorMsg = '';

  const fmtVal = (v, bits = 16) => {
    const mask = bits === 8 ? 0xFF : 0xFFFF;
    const x = v & mask;
    if (radix === 'DEC') return String(x);
    if (radix === 'BIN') return x.toString(2).padStart(bits, '0');
    return bits === 8 ? hex2(x) : hex4(x);
  };

  const loadPreset = key => {
    activePreset = key;
    const p = SIM8086_PRESETS[key];
    sourceCode = p.code;
    errorMsg = '';
    try {
      cpu.loadProgram(sourceCode, p.initRegs);
    } catch (e) {
      errorMsg = e.message;
    }
  };

  loadPreset(activePreset);

  const render = () => {
    const r = cpu.regs;
    const f = cpu.flags;
    const csIpPa = cpu.physAddr(r.CS, r.IP);
    const ssSpPa = cpu.physAddr(r.SS, r.SP);
    const segVal = r[memSegName] ?? r.DS;

    // Build Stack rows (6 words from SP upward)
    const stackRows = [];
    for (let i = 0; i < 6; i++) {
      const off = (r.SP + i * 2) & 0xFFFF;
      const w = cpu.readWord(r.SS, off);
      stackRows.push({ off, pa: cpu.physAddr(r.SS, off), w, isTop: i === 0 });
    }

    // Build Memory dump (16 bytes from segVal:memOffset)
    const memRows = [];
    for (let i = 0; i < 16; i++) {
      const off = (memOffset + i) & 0xFFFF;
      const pa = cpu.physAddr(segVal, off);
      const b = cpu.readByte(segVal, off);
      const isLast = cpu.lastMemAccess && cpu.lastMemAccess.pa === pa;
      memRows.push({ off, pa, b, isLast });
    }

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Mô phỏng Bộ vi xử lý Intel 8086 (Giáo dục)</h1>
          <p class="page-desc">Tập trung trực quan hóa thanh ghi 16/8-bit, 9 cờ trạng thái, địa chỉ logic/vật lý 20-bit, Stack (Little-Endian) và thực thi từng bước các lệnh trọng tâm trong đề cương.</p>
        </div>
        <div class="toolbar" style="margin:0">
          <select id="sel8086Preset" aria-label="Chọn bài mẫu đề cương và slide" style="max-width:440px">
            ${(() => {
              const groups = [...new Set(Object.values(SIM8086_PRESETS).map(p => p.group || 'Khác'))];
              return groups.map(g => `
                <optgroup label="${escapeHtml(g)}">
                  ${Object.entries(SIM8086_PRESETS).filter(([, p]) => (p.group || 'Khác') === g)
                    .map(([k, p]) => `<option value="${k}" ${k === activePreset ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
                </optgroup>`).join('');
            })()}
          </select>
          <select id="selRadix" aria-label="Hệ hiển thị">
            <option value="HEX" ${radix === 'HEX' ? 'selected' : ''}>Hiển thị: HEX</option>
            <option value="DEC" ${radix === 'DEC' ? 'selected' : ''}>Hiển thị: DEC</option>
            <option value="BIN" ${radix === 'BIN' ? 'selected' : ''}>Hiển thị: BIN</option>
          </select>
        </div>
      </div>

      ${errorMsg ? `<div class="alert alert-err">⚠️ ${escapeHtml(errorMsg)}</div>` : ''}

      <div class="sim-grid">
        <!-- Left column: Registers & Flags -->
        <div>
          <div class="card">
            <h3>Thanh ghi đa năng (16-bit & 8-bit)</h3>
            <div class="reg-grid">
              ${['AX', 'BX', 'CX', 'DX'].map(name => `
                <div class="reg-item ${cpu.lastChangedRegs.has(name) ? 'changed' : ''}">
                  <div>
                    <strong>${name}</strong>
                    <div style="font-size:0.72rem;color:var(--text-muted)">${name[0]}H:${hex2(r[name] >> 8)} ${name[0]}L:${hex2(r[name])}</div>
                  </div>
                  <input data-reg="${name}" value="${fmtVal(r[name], 16)}" title="Nhập giá trị ${name} (${radix})"/>
                </div>`).join('')}
            </div>

            <h3 style="margin-top:12px">Thanh ghi đoạn & Con trỏ / Chỉ số</h3>
            <div class="reg-grid">
              ${['CS', 'IP', 'DS', 'SI', 'ES', 'DI', 'SS', 'SP', 'BP'].map(name => `
                <div class="reg-item ${cpu.lastChangedRegs.has(name) ? 'changed' : ''}">
                  <strong>${name}</strong>
                  <input data-reg="${name}" value="${fmtVal(r[name], 16)}" title="Nhập giá trị ${name} (${radix})"/>
                </div>`).join('')}
            </div>

            <div style="margin-top:10px;padding:8px 10px;background:var(--surface-alt);border-radius:6px;font-family:var(--font-mono);font-size:0.82rem">
              <div>Mã lệnh: <strong>CS:IP = ${hex4(r.CS)}:${hex4(r.IP)}</strong> → PA = <strong>${hex5(csIpPa)}h</strong></div>
              <div>Đỉnh Stack: <strong>SS:SP = ${hex4(r.SS)}:${hex4(r.SP)}</strong> → PA = <strong>${hex5(ssSpPa)}h</strong></div>
            </div>

            <h3 style="margin-top:12px">Thanh ghi cờ (FLAGS)</h3>
            <div class="flag-strip">
              ${['CF', 'PF', 'AF', 'ZF', 'SF', 'OF', 'TF', 'IF', 'DF'].map(fl => `
                <span class="flag-pill ${f[fl] ? 'on' : ''} ${cpu.lastChangedFlags.has(fl) ? 'changed' : ''}" title="${fl}">
                  ${fl}=${f[fl]}
                </span>`).join('')}
            </div>
          </div>

          <div class="card">
            <h3>Ngăn xếp Stack (SS:SP = ${hex4(r.SS)}:${hex4(r.SP)})</h3>
            <div class="table-wrap">
              <table class="data-table" style="font-family:var(--font-mono);font-size:0.82rem">
                <thead><tr><th>Logic</th><th>Vật lý</th><th>Word (16-bit)</th></tr></thead>
                <tbody>
                  ${stackRows.map(s => `
                    <tr style="${s.isTop ? 'background:var(--primary-soft);font-weight:700' : ''}">
                      <td>${hex4(r.SS)}:${hex4(s.off)}${s.isTop ? ' ← SP' : ''}</td>
                      <td>${hex5(s.pa)}h</td>
                      <td>${hex4(s.w)}h</td>
                    </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Right column: Code Editor, Execution View, Memory & I/O -->
        <div>
          <div class="card">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
              <h3 style="margin:0">Mã lệnh Assembly 8086</h3>
              <div class="toolbar" style="margin:0">
                <button class="btn btn-sm btn-outline" id="btnAssemble">📥 Nạp mã</button>
                <button class="btn btn-sm" id="btnStep" ${cpu.halted ? 'disabled' : ''}>⏭️ Chạy từng bước (Step)</button>
                <button class="btn btn-sm btn-success" id="btnRun" ${cpu.halted ? 'disabled' : ''}>▶ Chạy hết (Run)</button>
                <button class="btn btn-sm btn-outline" id="btnReset">↺ Reset</button>
              </div>
            </div>

            <textarea id="txtAsmSource" rows="8" class="input-mono" style="width:100%;resize:vertical">${escapeHtml(sourceCode)}</textarea>

            <div style="margin-top:10px">
              <div class="q-section-title">Trạng thái nạp lệnh (${cpu.halted ? 'Đã dừng / HLT' : `Sắp chạy dòng ${cpu.program[cpu.pcIndex]?.lineNo || '-'}`})</div>
              <div class="asm-line-list">
                ${cpu.program.length === 0
                  ? `<div class="asm-line">Chưa có lệnh nào được nạp.</div>`
                  : cpu.program.map((ins, idx) => `
                    <div class="asm-line ${!cpu.halted && idx === cpu.pcIndex ? 'active-ip' : ''}">
                      <span style="color:var(--text-muted)">${hex4(r.CS)}:${hex4(ins.ip)}</span>
                      <span>${escapeHtml(ins.raw)}</span>
                    </div>`).join('')}
              </div>
            </div>
          </div>

          <div class="grid-2">
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px">
                <h3 style="margin:0">Bộ nhớ (16 byte)</h3>
                <div style="display:flex;gap:4px">
                  <select id="selMemSeg" style="padding:3px 6px;font-size:0.82rem">
                    ${['DS', 'ES', 'SS', 'CS'].map(s => `<option value="${s}" ${s === memSegName ? 'selected' : ''}>${s}</option>`).join('')}
                  </select>
                  <input id="inpMemOff" class="input input-mono" value="${hex4(memOffset)}" style="width:68px;padding:3px 6px;font-size:0.82rem" title="Offset HEX"/>
                </div>
              </div>
              <div class="table-wrap">
                <table class="data-table" style="font-family:var(--font-mono);font-size:0.8rem">
                  <thead><tr><th>Logic</th><th>Vật lý</th><th>HEX</th><th>DEC</th></tr></thead>
                  <tbody>
                    ${memRows.slice(0, 8).map(m => `
                      <tr style="${m.isLast ? 'background:var(--warning-soft);font-weight:700' : ''}">
                        <td>${hex4(segVal)}:${hex4(m.off)}</td>
                        <td>${hex5(m.pa)}h</td>
                        <td>${hex2(m.b)}h</td>
                        <td>${m.b}</td>
                      </tr>`).join('')}
                  </tbody>
                </table>
              </div>
            </div>

            <div class="card">
              <h3>Nhật ký Cổng I/O & Console</h3>
              <div style="font-size:0.82rem;font-family:var(--font-mono);background:var(--surface-alt);padding:8px;border-radius:6px;min-height:110px;max-height:180px;overflow-y:auto">
                ${cpu.ioLog.length === 0 && cpu.consoleOut.length === 0
                  ? '<span style="color:var(--text-muted)">Chưa có thao tác IN/OUT hoặc INT. (Cổng mặc định: 60h=FFh, 61h=20h, 3FDh=60h)</span>'
                  : [...cpu.ioLog, ...cpu.consoleOut].map(l => `<div>${escapeHtml(l)}</div>`).join('')}
              </div>
              <div style="margin-top:8px;font-size:0.78rem;color:var(--text-muted)">
                Lệnh hỗ trợ: <code>MOV, XCHG, LEA, ADD, ADC, SUB, SBB, INC, DEC, NEG, MUL, IMUL, DIV, IDIV, CBW, CWD, CMP, AND, OR, XOR, NOT, TEST, SHL/SAL, SHR, SAR, ROL, ROR, RCL, RCR, PUSH, POP, JMP, Jcc, LOOP, CALL, RET, IN, OUT, DB/DW/EQU, CLI, STI, INT 10h/20h/21h, HLT</code>.
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelector('#sel8086Preset')?.addEventListener('change', e => { loadPreset(e.target.value); render(); });
    container.querySelector('#selRadix')?.addEventListener('change', e => { radix = e.target.value; render(); });
    container.querySelector('#txtAsmSource')?.addEventListener('input', e => { sourceCode = e.target.value; });

    container.querySelectorAll('input[data-reg]').forEach(inp => {
      inp.addEventListener('change', () => {
        const name = inp.dataset.reg;
        const base = radix === 'DEC' ? 10 : radix === 'BIN' ? 2 : 16;
        const cleaned = inp.value.trim().replace(/h$/i, '').replace(/^0x/i, '');
        const parsed = parseInt(cleaned, base);
        if (!Number.isNaN(parsed)) {
          cpu.setReg(name, parsed & 0xFFFF);
          errorMsg = '';
        } else {
          errorMsg = `Giá trị thanh ghi ${name} không hợp lệ ở hệ ${radix}.`;
        }
        render();
      });
    });

    container.querySelector('#btnAssemble')?.addEventListener('click', () => {
      sourceCode = container.querySelector('#txtAsmSource').value;
      errorMsg = '';
      try { cpu.loadProgram(sourceCode); } catch (e) { errorMsg = e.message; }
      render();
    });

    container.querySelector('#btnStep')?.addEventListener('click', () => {
      errorMsg = '';
      try { cpu.step(); } catch (e) { errorMsg = e.message; }
      render();
    });

    container.querySelector('#btnRun')?.addEventListener('click', () => {
      errorMsg = '';
      try { cpu.run(500); } catch (e) { errorMsg = e.message; }
      render();
    });

    container.querySelector('#btnReset')?.addEventListener('click', () => {
      loadPreset(activePreset);
      render();
    });

    container.querySelector('#selMemSeg')?.addEventListener('change', e => { memSegName = e.target.value; render(); });
    container.querySelector('#inpMemOff')?.addEventListener('change', e => {
      const v = parseInt(e.target.value.trim().replace(/h$/i, ''), 16);
      if (!Number.isNaN(v)) memOffset = v & 0xFFFF;
      render();
    });
  };

  render();
}
