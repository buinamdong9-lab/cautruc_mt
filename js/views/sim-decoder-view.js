import { evalPcXtIoDecoder, solvePortDecoding, DECODER_SLIDE_PRESETS } from '../core/decoder138-engine.js';
import { escapeHtml, formatInline, renderFormulaHtml, hydrateFormulas } from '../core/render-utils.js';

function draw74LS138CircuitSvg(st) {
  const dec = st.decoder;
  const p = st.pins;
  const cPin = v => (v ? '#dc2626' : '#15803d');
  const yCol = idx => (dec.outputs[idx] === 0 ? '#dc2626' : 'var(--text-muted)');
  const chipStyle = idx => (dec.outputs[idx] === 0
    ? 'fill="var(--danger-soft)" stroke="#dc2626" stroke-width="2.4"'
    : 'fill="var(--surface-alt)" stroke="var(--border)" stroke-width="1.4"');

  return `<svg viewBox="0 0 700 285" role="img" aria-label="Mạch mô phỏng 74LS138 nối 8259A, 8253, 8255A" style="max-width:100%;height:auto;font-family:system-ui,sans-serif">
    <defs>
      <marker id="darr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
        <path d="M0,1 L9,5 L0,9 z" fill="currentColor"/>
      </marker>
    </defs>

    <!-- Address Bus Block -->
    <rect x="12" y="16" width="118" height="252" rx="6" fill="var(--primary-soft)" stroke="var(--primary)" stroke-width="1.6"/>
    <text x="71" y="36" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">Bus Địa Chỉ</text>
    <text x="71" y="52" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--primary)">${st.addrHex}</text>

    <!-- Input Wires to 74LS138 -->
    ${[
      ['A5 → A', st.bits[5], 76],
      ['A6 → B', st.bits[6], 102],
      ['A7 → C', st.bits[7], 128],
      ['A8 → /G2A', p.G2A, 162],
      ['A9 → /G2B', p.G2B, 188],
      ['/AEN → G1', p.G1, 214]
    ].map(([lbl, val, y]) => `
      <text x="122" y="${y + 4}" text-anchor="end" font-size="10.5" font-family="monospace" font-weight="700" fill="${cPin(val)}">${lbl}=${val}</text>
      <line x1="130" y1="${y}" x2="218" y2="${y}" stroke="${cPin(val)}" stroke-width="${val ? 2.2 : 1.8}"/>
      <circle cx="218" cy="${y}" r="3" fill="${cPin(val)}"/>
    `).join('')}

    <!-- A1, A0 bus to peripheral chips -->
    <text x="71" y="252" text-anchor="middle" font-size="10.5" font-family="monospace" font-weight="700" fill="var(--info)">A1=${st.bits[1]}, A0=${st.bits[0]}</text>
    <path d="M130,248 L430,248 L430,266" fill="none" stroke="var(--info)" stroke-width="1.6" stroke-dasharray="4,3"/>
    <text x="310" y="264" text-anchor="middle" font-size="10" fill="var(--info)">A0 nối 8259A · A1, A0 nối 8253 & 8255A</text>

    <!-- 74LS138 IC -->
    <rect x="218" y="34" width="142" height="202" rx="8" fill="${dec.enabled ? 'var(--surface)' : 'var(--surface-alt)'}" stroke="${dec.enabled ? 'var(--primary)' : 'var(--border)'}" stroke-width="2.2"/>
    <text x="289" y="58" text-anchor="middle" font-size="14" font-weight="800" fill="var(--primary)">74LS138</text>
    <text x="289" y="74" text-anchor="middle" font-size="10" fill="${dec.enabled ? 'var(--success)' : 'var(--danger)'}" font-weight="700">
      ${dec.enabled ? `ĐANG MỞ → /${dec.activeY} = 0` : 'BỊ KHÓA (All Y = 1)'}
    </text>
    <text x="228" y="80" font-size="10" font-family="monospace" fill="var(--text)">A=${p.A}</text>
    <text x="228" y="106" font-size="10" font-family="monospace" fill="var(--text)">B=${p.B}</text>
    <text x="228" y="132" font-size="10" font-family="monospace" fill="var(--text)">C=${p.C}</text>
    <text x="228" y="166" font-size="10" font-family="monospace" fill="var(--text)">/G2A=${p.G2A}</text>
    <text x="228" y="192" font-size="10" font-family="monospace" fill="var(--text)">/G2B=${p.G2B}</text>
    <text x="228" y="218" font-size="10" font-family="monospace" fill="var(--text)">G1=${p.G1}</text>

    <!-- 4 Main Outputs Y0..Y3 to Chips -->
    ${[
      [0, '/Y0', 46, 'DMA 8237', '00h – 0Fh (Y0)'],
      [1, '/Y1', 100, 'PIC 8259A', '20h – 21h (Y1, A0)'],
      [2, '/Y2', 154, 'PIT 8253', '40h – 43h (Y2, A1–A0)'],
      [3, '/Y3', 208, 'PPI 8255A', '60h – 63h (Y3, A1–A0)']
    ].map(([idx, yLbl, y, name, range]) => {
      const act = dec.outputs[idx] === 0;
      return `
        <text x="352" y="${y + 4}" text-anchor="end" font-size="10.5" font-family="monospace" font-weight="700" fill="${yCol(idx)}">${yLbl}=${dec.outputs[idx]}</text>
        <line x1="360" y1="${y}" x2="452" y2="${y}" stroke="${yCol(idx)}" stroke-width="${act ? 2.8 : 1.5}"/>
        <circle cx="452" cy="${y}" r="3.5" fill="${yCol(idx)}"/>
        <text x="406" y="${y - 5}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${yCol(idx)}">${act ? '/CS = 0 (CHỌN)' : '/CS = 1'}</text>
        <rect x="456" y="${y - 22}" width="228" height="44" rx="6" ${chipStyle(idx)}/>
        <text x="570" y="${y - 3}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">${name}</text>
        <text x="570" y="${y + 14}" text-anchor="middle" font-size="10.5" font-family="monospace" fill="${act ? '#dc2626' : 'var(--text-muted)'}">${range}</text>
      `;
    }).join('')}
  </svg>`;
}

export function renderSimDecoder(container) {
  let tab = 'pcxt'; // pcxt | calc
  let addr10 = 0x63; // Default 63h -> 8255A Control Register
  let aen = 0;

  let calcChip = '8253';
  let calcBits = '010000'; // Default P3-11 (40h-43h)
  let calcNote = DECODER_SLIDE_PRESETS.pcxt_8253.note;

  const render = () => {
    const st = evalPcXtIoDecoder(addr10, aen);
    const decRes = solvePortDecoding(calcChip, calcBits);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Mô phỏng Mạch giải mã 74LS138 (8255A · 8253 · 8259A) & Tính chân địa chỉ</h1>
          <p class="page-desc">Bám sát Hình 4.16 (<code>9.IO_8255</code>), Hình 13.4 (<code>10_Dinhthoi_8253</code>) và Hình 11-8 (<code>11.ngat8259</code>): bật/tắt trực tiếp từng chân địa chỉ <code>A9–A0, AEN</code> để quan sát đầu ra <code>/Y0–/Y7</code> và giải mã cổng HEX.</p>
        </div>
      </div>

      <div class="tab-group" style="margin-bottom:14px">
        <button class="tab-btn ${tab === 'pcxt' ? 'active' : ''}" data-dtab="pcxt">🔌 Mô phỏng mạch 74LS138 PC/XT (8259A · 8253 · 8255A)</button>
        <button class="tab-btn ${tab === 'calc' ? 'active' : ''}" data-dtab="calc">🧮 Tính chân địa chỉ cổng từ tổ hợp bit /CS (Bài tập slide)</button>
      </div>

      ${tab === 'pcxt' ? `
        <div class="card">
          <div class="form-row" style="justify-content:space-between;align-items:center">
            <div class="form-row" style="margin:0">
              <div class="form-field">
                <label for="inpPortHex">Nhập nhanh địa chỉ cổng (HEX 000–3FF):</label>
                <input id="inpPortHex" class="input input-mono" value="${st.addr.toString(16).toUpperCase().padStart(2, '0')}" style="width:110px"/>
              </div>
              <button class="btn btn-sm" id="btnSetPort">Áp dụng</button>
            </div>
            <div class="toolbar" style="margin:0">
              <button class="btn btn-sm btn-outline" data-quick-port="20">8259A: 20h (ICW1)</button>
              <button class="btn btn-sm btn-outline" data-quick-port="21">8259A: 21h (ICW2–4)</button>
              <button class="btn btn-sm btn-outline" data-quick-port="40">8253: 40h (C0)</button>
              <button class="btn btn-sm btn-outline" data-quick-port="43">8253: 43h (ĐK)</button>
              <button class="btn btn-sm btn-outline" data-quick-port="60">8255A: 60h (PA)</button>
              <button class="btn btn-sm btn-outline" data-quick-port="61">8255A: 61h (PB Loa)</button>
              <button class="btn btn-sm btn-outline" data-quick-port="63">8255A: 63h (ĐK)</button>
            </div>
          </div>

          <div style="margin-top:12px">
            <div class="q-section-title">Bấm vào từng chân địa chỉ để đảo mức logic (0 ↔ 1):</div>
            <div class="uart-bits">
              <button class="uart-bit ${aen ? 'bit-err' : 'bit-stop'}" id="btnToggleAen" style="cursor:pointer">
                <div><strong>AEN</strong></div>
                <div style="font-size:1.05rem;font-weight:700">${aen}</div>
                <div style="font-size:0.68rem">${aen ? 'DMA' : 'CPU'}</div>
              </button>
              ${[9,8,7,6,5,4,3,2,1,0].map(i => {
                const v = st.bits[i];
                const role = i >= 8 ? '/G2' : i >= 5 ? ['A','B','C'][i - 5] : i <= 1 ? 'Nội bộ' : 'x';
                const cls = i >= 5 && i <= 7 ? 'bit-data' : i >= 8 ? 'bit-start' : i <= 1 ? 'bit-parity' : '';
                return `<button class="uart-bit ${cls}" data-bit="${i}" style="cursor:pointer">
                  <div><strong>A${i}</strong></div>
                  <div style="font-size:1.05rem;font-weight:700">${v}</div>
                  <div style="font-size:0.68rem;color:var(--text-muted)">${role}</div>
                </button>`;
              }).join('')}
            </div>
          </div>
        </div>

        <div class="card">
          <div class="diagram-box">${draw74LS138CircuitSvg(st)}</div>
          <div class="alert ${st.decoder.enabled ? 'alert-ok' : 'alert-err'}" style="margin-top:10px">
            <strong>Địa chỉ bus:</strong> <code>${st.addrHex}</code> (<code>${st.addrBin}b</code>) ·
            <strong>Vi mạch được chọn:</strong> ${escapeHtml(st.selectedChip || 'Không có')} ·
            <strong>Thanh ghi:</strong> ${escapeHtml(st.selectedRegister)}
          </div>
        </div>

        <div class="card">
          <h3>Bảng chân lý 74LS138 & Bản đồ giải mã cổng PC/XT (Slide 5-6, 9, 10, 11)</h3>
          <div class="table-wrap">
            <table class="data-table" style="font-family:var(--font-mono);font-size:0.83rem">
              <thead><tr><th>G1 (/AEN)</th><th>/G2A (A8)</th><th>/G2B (A9)</th><th>C (A7)</th><th>B (A6)</th><th>A (A5)</th><th>Đầu ra tích cực (=0)</th><th>Dải cổng HEX</th><th>Vi mạch PC/XT</th></tr></thead>
              <tbody>
                ${[
                  [0,0,0,'/Y0','00h – 1Fh','DMA 8237 (00h–0Fh)'],
                  [0,0,1,'/Y1','20h – 3Fh','PIC 8259A (20h, 21h)'],
                  [0,1,0,'/Y2','40h – 5Fh','PIT 8253 (40h–43h)'],
                  [0,1,1,'/Y3','60h – 7Fh','PPI 8255A (60h–63h)'],
                  [1,0,0,'/Y4','80h – 9Fh','Thanh ghi trang DMA (80h–83h)'],
                  [1,0,1,'/Y5','A0h – BFh','Cho phép NMI (A0h)'],
                  [1,1,0,'/Y6','C0h – DFh','Dự phòng mở rộng'],
                  [1,1,1,'/Y7','E0h – FFh','Dự phòng mở rộng']
                ].map(([c,b,a,y,rng,chip], idx) => {
                  const act = st.decoder.enabled && st.decoder.selectIndex === idx;
                  return `<tr style="${act ? 'background:var(--primary-soft);font-weight:700' : ''}">
                    <td>1</td><td>0</td><td>0</td><td>${c}</td><td>${b}</td><td>${a}</td>
                    <td style="${act ? 'color:var(--danger)' : ''}">${y} = ${act ? '0' : '1'}</td>
                    <td>${rng}</td><td style="font-family:var(--font-sans)">${chip}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : `
        <div class="card">
          <h3>Tính bảng địa chỉ cổng từ tổ hợp bit kích hoạt chân /CS (theo slide & đề cương)</h3>
          <div class="form-row">
            <div class="form-field" style="flex:1;min-width:260px">
              <label for="selDecPreset">Chọn nhanh ví dụ từ slide bài giảng / đề cương:</label>
              <select id="selDecPreset">
                ${Object.entries(DECODER_SLIDE_PRESETS).map(([k, p]) => `<option value="${k}" ${p.chip === calcChip && p.csBits === calcBits ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label for="selDecChip">Loại vi mạch</label>
              <select id="selDecChip">
                <option value="8255" ${calcChip === '8255' ? 'selected' : ''}>8255A (dùng A1, A0 → 4 cổng)</option>
                <option value="8253" ${calcChip === '8253' ? 'selected' : ''}>8253 (dùng A1, A0 → 4 cổng)</option>
                <option value="8259" ${calcChip === '8259' ? 'selected' : ''}>8259A (dùng A0 → 2 cổng)</option>
              </select>
            </div>
            <div class="form-field">
              <label for="inpCsBits">Các bit địa chỉ cao kích /CS (${calcChip === '8259' ? 'A7–A1: 7 bit' : 'A7–A2: 6 bit'})</label>
              <input id="inpCsBits" class="input input-mono" value="${escapeHtml(calcBits)}" placeholder="VD: 010000"/>
            </div>
            <button class="btn" id="btnSolveDec">Tính địa chỉ cổng</button>
          </div>

          ${calcNote ? `<div class="alert alert-info">${formatInline(calcNote)}</div>` : ''}

          ${!decRes.ok ? `<div class="alert alert-err">⚠️ ${escapeHtml(decRes.error)}</div>` : `
            <div class="formula-box" data-tex="${escapeHtml(decRes.formula)}">${renderFormulaHtml(decRes.formula)}</div>
            <div class="table-wrap" style="margin-top:10px">
              <table class="data-table">
                <thead><tr><th>${decRes.bitRange} (Kích /CS)</th><th>${decRes.lowRange} (Chọn nội bộ)</th><th>Nhị phân đầy đủ</th><th>Địa chỉ cổng HEX</th><th>Chức năng thanh ghi / cổng</th></tr></thead>
                <tbody>
                  ${decRes.rows.map(r => `
                    <tr>
                      <td style="font-family:var(--font-mono)">${r.csBits}</td>
                      <td style="font-family:var(--font-mono)"><strong>${r.lowBits}</strong></td>
                      <td style="font-family:var(--font-mono)">${r.fullBin}b</td>
                      <td style="font-family:var(--font-mono);font-weight:700;color:var(--primary)">${r.portHex}</td>
                      <td>${escapeHtml(r.name)}</td>
                    </tr>`).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      `}
    `;

    hydrateFormulas(container);

    container.querySelectorAll('[data-dtab]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.dtab; render(); }));

    if (tab === 'pcxt') {
      container.querySelector('#btnToggleAen')?.addEventListener('click', () => { aen = aen ? 0 : 1; render(); });
      container.querySelectorAll('[data-bit]').forEach(b => {
        b.addEventListener('click', () => {
          const i = Number(b.dataset.bit);
          addr10 ^= (1 << i);
          render();
        });
      });
      container.querySelector('#btnSetPort')?.addEventListener('click', () => {
        const v = parseInt(container.querySelector('#inpPortHex').value.trim().replace(/h$/i, ''), 16);
        if (!Number.isNaN(v)) { addr10 = v & 0x3FF; aen = 0; }
        render();
      });
      container.querySelectorAll('[data-quick-port]').forEach(b => {
        b.addEventListener('click', () => {
          addr10 = parseInt(b.dataset.quickPort, 16) & 0x3FF;
          aen = 0;
          render();
        });
      });
    } else {
      container.querySelector('#selDecPreset')?.addEventListener('change', e => {
        const p = DECODER_SLIDE_PRESETS[e.target.value];
        if (p) { calcChip = p.chip; calcBits = p.csBits; calcNote = p.note; }
        render();
      });
      container.querySelector('#selDecChip')?.addEventListener('change', e => {
        calcChip = e.target.value;
        calcBits = calcChip === '8259' ? '0010000' : '010000';
        calcNote = '';
        render();
      });
      container.querySelector('#btnSolveDec')?.addEventListener('click', () => {
        calcBits = container.querySelector('#inpCsBits').value.trim();
        calcNote = '';
        render();
      });
    }
  };

  render();
}
