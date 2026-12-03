import { UART_PRESETS, buildUartFrame } from '../core/uart-engine.js';
import { escapeHtml } from '../core/render-utils.js';

export function renderSimUart(container, _data, params) {
  const presetKey = params.get('preset') && UART_PRESETS[params.get('preset')] ? params.get('preset') : 'p2_q4';
  let cfg = { ...UART_PRESETS[presetKey], speedMs: 650, showTtl: true };
  let stepIdx = -1; // -1: not started; 0..bits.length-1: current bit on wire
  let timerId = null;

  const stopAnim = () => {
    if (timerId) { clearInterval(timerId); timerId = null; }
  };

  function drawWaveformSvg(frame, curIdx) {
    const bits = frame.bits;
    const cw = 54, x0 = 76;
    const W = x0 + bits.length * cw + 20;
    const yRs0 = 42, yRs1 = 104, yRsMid = 73;
    const yTtl1 = 152, yTtl0 = 196;
    const H = cfg.showTtl ? 222 : 134;

    let rsPath = '', ttlPath = '', cols = '';
    bits.forEach((b, i) => {
      const x1 = x0 + i * cw, x2 = x1 + cw;
      const yRs = b.rxBit === 0 ? yRs0 : yRs1;
      const yTtl = b.txBit === 1 ? yTtl1 : yTtl0;
      const reached = curIdx < 0 || i <= curIdx;
      if (reached) {
        rsPath += (i === 0 ? `M ${x1} ${yRs}` : ` L ${x1} ${yRs}`) + ` L ${x2} ${yRs}`;
        ttlPath += (i === 0 ? `M ${x1} ${yTtl}` : ` L ${x1} ${yTtl}`) + ` L ${x2} ${yTtl}`;
      }
      const isCur = i === curIdx;
      cols += `
        ${isCur ? `<rect x="${x1}" y="22" width="${cw}" height="${H - 36}" fill="rgba(220,38,38,0.12)" stroke="#dc2626" stroke-width="1.5"/>` : ''}
        <line x1="${x1}" y1="22" x2="${x1}" y2="${H - 14}" stroke="var(--border)" stroke-dasharray="3,3"/>
        <text x="${x1 + cw / 2}" y="16" text-anchor="middle" font-size="11" font-weight="700" fill="${b.error ? '#dc2626' : 'var(--text)'}">${b.label}</text>
        <text x="${x1 + cw / 2}" y="124" text-anchor="middle" font-size="11" font-family="monospace" fill="${b.error ? '#dc2626' : 'var(--primary)'}">${b.rxBit}${b.error ? '!' : ''}</text>`;
    });

    return `<svg viewBox="0 0 ${W} ${H}" style="max-width:100%;height:auto;font-family:system-ui,sans-serif">
      ${cols}
      <line x1="${x0}" y1="${yRsMid}" x2="${W - 14}" y2="${yRsMid}" stroke="var(--text-muted)" stroke-width="1"/>
      <text x="6" y="${yRs0 + 4}" font-size="10.5" font-weight="700" fill="#d97706">+12V (0)</text>
      <text x="6" y="${yRsMid + 4}" font-size="10" fill="var(--text-muted)">RS-232</text>
      <text x="6" y="${yRs1 + 4}" font-size="10.5" font-weight="700" fill="#15803d">-12V (1)</text>
      <path d="${rsPath}" fill="none" stroke="#dc2626" stroke-width="2.8"/>

      ${cfg.showTtl ? `
        <line x1="${x0}" y1="${yTtl0}" x2="${W - 14}" y2="${yTtl0}" stroke="var(--border)"/>
        <text x="6" y="${yTtl1 + 4}" font-size="10.5" font-weight="700" fill="#1d4ed8">+5V (1)</text>
        <text x="6" y="${(yTtl0 + yTtl1) / 2 + 4}" font-size="10" fill="var(--text-muted)">TTL</text>
        <text x="6" y="${yTtl0 + 4}" font-size="10.5" fill="var(--text-muted)">0V (0)</text>
        <path d="${ttlPath}" fill="none" stroke="#1d4ed8" stroke-width="2.4"/>
      ` : ''}
    </svg>`;
  }

  const render = () => {
    const frame = buildUartFrame(cfg);
    const m = frame.metrics;
    const activeBit = stepIdx >= 0 && stepIdx < frame.bits.length ? frame.bits[stepIdx] : null;
    const rxReceived = frame.bits
      .filter((b, i) => b.kind === 'data' && (stepIdx < 0 || i <= stepIdx))
      .map(b => `${b.label}=${b.rxBit}`).join(' ');

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Mô phỏng Truyền thông nối tiếp UART / RS-232</h1>
          <p class="page-desc">Trực quan hóa khung truyền không đồng bộ (truyền LSB trước), so sánh mức điện áp RS-232 (±12V) và TTL (0/+5V), tính hiệu suất, tốc độ dữ liệu hữu ích và phát hiện lỗi Parity / Framing.</p>
        </div>
        <select id="selUartPreset" aria-label="Chọn bài mẫu RS-232">
          ${Object.entries(UART_PRESETS).map(([k, p]) => `<option value="${k}" ${k === presetKey ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
        </select>
      </div>

      <div class="card">
        <div class="form-row">
          <div class="form-field">
            <label for="inpChar">Ký tự ASCII</label>
            <input id="inpChar" class="input input-mono" maxlength="1" value="${escapeHtml(frame.txChar === '·' ? '' : frame.txChar)}" style="width:90px"/>
          </div>
          <div class="form-field">
            <label for="inpHex">Mã HEX (00–FF)</label>
            <input id="inpHex" class="input input-mono" maxlength="2" value="${escapeHtml(cfg.charHex.toUpperCase())}" style="width:96px"/>
          </div>
          <div class="form-field">
            <label for="selBaud">Baud rate</label>
            <select id="selBaud">
              ${[300, 1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200].map(b => `<option value="${b}" ${Number(cfg.baud) === b ? 'selected' : ''}>${b} baud</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label for="selDataBits">Bit dữ liệu</label>
            <select id="selDataBits">
              ${[5, 6, 7, 8].map(n => `<option value="${n}" ${Number(cfg.dataBits) === n ? 'selected' : ''}>${n} bit</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label for="selParity">Parity bit</label>
            <select id="selParity">
              <option value="none" ${cfg.parity === 'none' ? 'selected' : ''}>Không (None)</option>
              <option value="even" ${cfg.parity === 'even' ? 'selected' : ''}>Chẵn (Even)</option>
              <option value="odd" ${cfg.parity === 'odd' ? 'selected' : ''}>Lẻ (Odd)</option>
            </select>
          </div>
          <div class="form-field">
            <label for="selStopBits">Stop bit</label>
            <select id="selStopBits">
              <option value="1" ${Number(cfg.stopBits) === 1 ? 'selected' : ''}>1 bit</option>
              <option value="2" ${Number(cfg.stopBits) === 2 ? 'selected' : ''}>2 bit</option>
            </select>
          </div>
          <div class="form-field">
            <label for="selSpeed">Tốc độ hoạt ảnh</label>
            <select id="selSpeed">
              <option value="1000" ${cfg.speedMs === 1000 ? 'selected' : ''}>Chậm (1.0s/bit)</option>
              <option value="650" ${cfg.speedMs === 650 ? 'selected' : ''}>Vừa (0.65s/bit)</option>
              <option value="300" ${cfg.speedMs === 300 ? 'selected' : ''}>Nhanh (0.3s/bit)</option>
            </select>
          </div>
        </div>

        <div class="toolbar" style="margin-bottom:0">
          <button class="btn btn-sm" id="btnUartPlay">${timerId ? '⏸️ Tạm dừng' : '▶ Chạy truyền'}</button>
          <button class="btn btn-sm btn-outline" id="btnUartStep">⏭️ Từng bit</button>
          <button class="btn btn-sm btn-outline" id="btnUartReset">↺ Reset (Hiện toàn khung)</button>
          <label style="font-size:0.84rem;display:inline-flex;align-items:center;gap:5px;margin-left:8px">
            <input type="checkbox" id="chkErrParity" ${cfg.injectParityError ? 'checked' : ''}/> Gây lỗi Parity (đảo D0)
          </label>
          <label style="font-size:0.84rem;display:inline-flex;align-items:center;gap:5px">
            <input type="checkbox" id="chkErrFrame" ${cfg.injectFramingError ? 'checked' : ''}/> Gây lỗi Framing (Stop=0)
          </label>
          <label style="font-size:0.84rem;display:inline-flex;align-items:center;gap:5px">
            <input type="checkbox" id="chkShowTtl" ${cfg.showTtl ? 'checked' : ''}/> So sánh sóng TTL
          </label>
        </div>
      </div>

      <!-- Visual TX -> Line -> RX -->
      <div class="grid-3">
        <div class="card">
          <h3>📤 Thiết bị gửi (DTE / TX)</h3>
          <div style="font-family:var(--font-mono);font-size:0.9rem">
            Ký tự: <strong>'${escapeHtml(frame.txChar)}'</strong> (${frame.txHex})<br/>
            Nhị phân (${cfg.dataBits}-bit MSB→LSB): <code>${frame.txBinMsb}</code><br/>
            Thứ tự phát (LSB→MSB): <code>${frame.dataLsb.join(' ')}</code>
          </div>
        </div>
        <div class="card" style="text-align:center">
          <h3>🔌 Đường truyền RS-232</h3>
          ${activeBit
            ? `<div style="font-size:1.05rem;font-weight:700;color:var(--primary)">Đang truyền: ${activeBit.label} = ${activeBit.rxBit}</div>
               <div style="font-family:var(--font-mono);margin-top:4px">RS-232: <strong>${activeBit.rs232RxV}</strong> · TTL: <strong>${activeBit.ttlTxV}</strong></div>`
            : `<div style="color:var(--text-muted)">Đang hiển thị toàn bộ khung (${m.frameTotalBits} bit). Nhấn <strong>Chạy truyền</strong> hoặc <strong>Từng bit</strong> để mô phỏng.</div>`}
        </div>
        <div class="card">
          <h3>📥 Thiết bị nhận (RX)</h3>
          <div style="font-family:var(--font-mono);font-size:0.86rem">
            Bit đã thu: <code>${rxReceived || '—'}</code><br/>
            Byte thu: <strong>'${escapeHtml(frame.rxChar)}'</strong> (${frame.rxHex})<br/>
            Trạng thái LSR (3FDh):
            ${m.parityError ? '<span class="badge badge-must_memorize">Lỗi Parity (D2=1)</span> ' : '<span class="badge badge-done">Parity OK</span> '}
            ${m.framingError ? '<span class="badge badge-must_memorize">Lỗi Framing (D3=1)</span>' : '<span class="badge badge-done">Framing OK</span>'}
          </div>
        </div>
      </div>

      <!-- Bit Strip + Waveform -->
      <div class="card">
        <h3>Giản đồ thời gian điện áp RS-232 (±12V) ${cfg.showTtl ? '& TTL (0/+5V)' : ''}</h3>
        <div class="uart-bits">
          ${frame.bits.map((b, i) => `
            <div class="uart-bit bit-${b.kind} ${b.error ? 'bit-err' : ''} ${i === stepIdx ? 'bit-current' : ''}">
              <div><strong>${b.label}</strong></div>
              <div style="font-size:1rem;font-weight:700">${b.rxBit}</div>
              <div style="font-size:0.7rem;color:var(--text-muted)">${b.rs232RxV}</div>
            </div>`).join('')}
        </div>
        <div class="diagram-box">${drawWaveformSvg(frame, stepIdx)}</div>
      </div>

      <!-- Exact Communication Metrics -->
      <div class="grid-4">
        <div class="stat-card">
          <div class="stat-label">Baud rate / Bit rate (NRZ)</div>
          <div class="stat-value" style="font-size:1.25rem">${m.baudRate} baud</div>
          <div class="stat-sub">Bit rate = ${m.bitRate} bps (1 bit/symbol)</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Tốc độ dữ liệu hữu ích</div>
          <div class="stat-value" style="font-size:1.25rem;color:var(--primary)">${m.usefulDataRate.toFixed(1)} bps</div>
          <div class="stat-sub">Hiệu suất khung: <strong>${m.efficiencyPct.toFixed(2)}%</strong> (${cfg.dataBits}/${m.frameTotalBits})</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Thời gian 1 bit / 1 khung</div>
          <div class="stat-value" style="font-size:1.25rem">${m.frameTimeMs.toFixed(3)} ms</div>
          <div class="stat-sub">T_bit = ${(m.bitTimeMs * 1000).toFixed(1)} µs × ${m.frameTotalBits} bit</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Hệ số chia UART 8250</div>
          <div class="stat-value" style="font-size:1.25rem">${m.divisor8250} (${m.divisor8250Hex})</div>
          <div class="stat-sub">Với thạch anh Xin = 1.8432 MHz</div>
        </div>
      </div>
    `;

    container.querySelector('#selUartPreset')?.addEventListener('change', e => {
      stopAnim();
      cfg = { ...cfg, ...UART_PRESETS[e.target.value] };
      stepIdx = -1;
      render();
    });
    container.querySelector('#inpChar')?.addEventListener('input', e => {
      const ch = e.target.value;
      if (ch) {
        cfg.charHex = ch.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0');
        stepIdx = -1;
        render();
      }
    });
    container.querySelector('#inpHex')?.addEventListener('change', e => {
      const v = parseInt(e.target.value.trim(), 16);
      if (!Number.isNaN(v)) { cfg.charHex = (v & 0xFF).toString(16).toUpperCase().padStart(2, '0'); stepIdx = -1; }
      render();
    });
    container.querySelector('#selBaud')?.addEventListener('change', e => { cfg.baud = Number(e.target.value); render(); });
    container.querySelector('#selDataBits')?.addEventListener('change', e => { cfg.dataBits = Number(e.target.value); stepIdx = -1; render(); });
    container.querySelector('#selParity')?.addEventListener('change', e => { cfg.parity = e.target.value; stepIdx = -1; render(); });
    container.querySelector('#selStopBits')?.addEventListener('change', e => { cfg.stopBits = Number(e.target.value); stepIdx = -1; render(); });
    container.querySelector('#selSpeed')?.addEventListener('change', e => { cfg.speedMs = Number(e.target.value); render(); });
    container.querySelector('#chkErrParity')?.addEventListener('change', e => { cfg.injectParityError = e.target.checked; render(); });
    container.querySelector('#chkErrFrame')?.addEventListener('change', e => { cfg.injectFramingError = e.target.checked; render(); });
    container.querySelector('#chkShowTtl')?.addEventListener('change', e => { cfg.showTtl = e.target.checked; render(); });

    container.querySelector('#btnUartPlay')?.addEventListener('click', () => {
      if (timerId) {
        stopAnim();
        render();
        return;
      }
      const total = buildUartFrame(cfg).bits.length;
      if (stepIdx < 0 || stepIdx >= total - 1) stepIdx = 0;
      render();
      timerId = setInterval(() => {
        stepIdx++;
        if (stepIdx >= total) {
          stepIdx = total - 1;
          stopAnim();
        }
        render();
      }, cfg.speedMs);
    });

    container.querySelector('#btnUartStep')?.addEventListener('click', () => {
      stopAnim();
      const total = buildUartFrame(cfg).bits.length;
      stepIdx = stepIdx < 0 ? 0 : (stepIdx + 1) % total;
      render();
    });

    container.querySelector('#btnUartReset')?.addEventListener('click', () => {
      stopAnim();
      stepIdx = -1;
      render();
    });
  };

  render();
  return stopAnim;
}
