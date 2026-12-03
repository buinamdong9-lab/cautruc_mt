/**
 * Crisp inline SVG technical diagrams faithful to the official lecture slides.
 * Uses CSS variables so diagrams adapt automatically to Light & Dark mode.
 */

function wrapSvg(vb, title, body) {
  return `<svg viewBox="${vb}" role="img" aria-label="${title}" xmlns="http://www.w3.org/2000/svg" style="max-width:100%;height:auto;font-family:system-ui,sans-serif">
    <defs>
      <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0,1 L9,5 L0,9 z" fill="currentColor"/>
      </marker>
    </defs>
    ${body}
  </svg>`;
}

function buildRs232Svg(charLabel, asciiHex, bitsDataLsb, parityBit, stopCount) {
  const frames = [
    { lbl: 'Idle', v: 1, col: '#64748b' },
    { lbl: 'Start', v: 0, col: '#d97706' },
    ...bitsDataLsb.map((b, i) => ({ lbl: `D${i}`, v: b, col: '#1d4ed8' })),
    ...(parityBit !== null ? [{ lbl: 'P', v: parityBit, col: '#0284c7' }] : []),
    ...Array.from({ length: stopCount }, (_, i) => ({ lbl: stopCount > 1 ? `S${i + 1}` : 'Stop', v: 1, col: '#15803d' })),
    { lbl: 'Idle', v: 1, col: '#64748b' }
  ];
  const cw = 48, x0 = 64, yPos = 42, yNeg = 114, yMid = 78;
  const W = x0 + frames.length * cw + 20;
  let path = '';
  let labels = '';
  frames.forEach((f, idx) => {
    const x1 = x0 + idx * cw, x2 = x1 + cw;
    const y = f.v === 0 ? yPos : yNeg;
    if (idx === 0) path += `M ${x1} ${y} L ${x2} ${y}`;
    else path += ` L ${x1} ${y} L ${x2} ${y}`;
    labels += `
      <line x1="${x1}" y1="26" x2="${x1}" y2="140" stroke="var(--border)" stroke-dasharray="3,3"/>
      <text x="${x1 + cw / 2}" y="20" text-anchor="middle" font-size="11" font-weight="600" fill="${f.col}">${f.lbl}</text>
      <text x="${x1 + cw / 2}" y="154" text-anchor="middle" font-size="11" font-family="monospace" fill="var(--text)">${f.v}</text>`;
  });
  return wrapSvg(`0 0 ${W} 172`, `Khung RS-232 ${charLabel}`, `
    <text x="${W / 2}" y="168" text-anchor="middle" font-size="11" fill="var(--text-muted)">Ký tự '${charLabel}' (${asciiHex}) — Chuẩn RS-232: Logic 0 = +12V, Logic 1 = -12V (truyền LSB trước)</text>
    <line x1="${x0}" y1="${yMid}" x2="${W - 14}" y2="${yMid}" stroke="var(--text-muted)" stroke-width="1"/>
    <text x="8" y="${yPos + 4}" font-size="11" fill="#d97706" font-weight="600">+12V (0)</text>
    <text x="16" y="${yMid + 4}" font-size="10" fill="var(--text-muted)">0V</text>
    <text x="8" y="${yNeg + 4}" font-size="11" fill="#15803d" font-weight="600">-12V (1)</text>
    ${labels}
    <path d="${path}" fill="none" stroke="#dc2626" stroke-width="2.6"/>
  `);
}

export function getDiagramSvg(id) {
  switch (id) {
    case 'von_neumann':
      return wrapSvg('0 0 640 220', 'Sơ đồ khối hệ máy tính Von Neumann', `
        <rect x="20" y="20" width="150" height="84" rx="6" fill="var(--primary-soft)" stroke="var(--primary)" stroke-width="1.8"/>
        <text x="95" y="44" text-anchor="middle" font-weight="700" font-size="13" fill="var(--text)">CPU</text>
        <text x="95" y="64" text-anchor="middle" font-size="11" fill="var(--text-muted)">ALU + CU + Thanh ghi</text>
        <text x="95" y="84" text-anchor="middle" font-size="10" fill="var(--primary)">Đầu não điều khiển</text>

        <rect x="240" y="20" width="150" height="84" rx="6" fill="var(--info-soft)" stroke="var(--info)" stroke-width="1.8"/>
        <text x="315" y="48" text-anchor="middle" font-weight="700" font-size="13" fill="var(--text)">Bộ nhớ (Memory)</text>
        <text x="315" y="68" text-anchor="middle" font-size="11" fill="var(--text-muted)">RAM + ROM</text>
        <text x="315" y="86" text-anchor="middle" font-size="10" fill="var(--info)">Chung mã lệnh & dữ liệu</text>

        <rect x="460" y="20" width="160" height="84" rx="6" fill="var(--success-soft)" stroke="var(--success)" stroke-width="1.8"/>
        <text x="540" y="44" text-anchor="middle" font-weight="700" font-size="13" fill="var(--text)">Phối ghép I/O</text>
        <text x="540" y="64" text-anchor="middle" font-size="11" fill="var(--text-muted)">Thiết bị vào / ra</text>
        <text x="540" y="84" text-anchor="middle" font-size="10" fill="var(--success)">Phím, màn hình, ổ đĩa</text>

        <g color="var(--text)">
          <line x1="20" y1="142" x2="620" y2="142" stroke="var(--primary)" stroke-width="2.2"/>
          <text x="26" y="137" font-size="11" font-weight="600" fill="var(--primary)">Bus địa chỉ (1 chiều từ CPU)</text>
          <line x1="20" y1="172" x2="620" y2="172" stroke="var(--success)" stroke-width="2.2"/>
          <text x="26" y="167" font-size="11" font-weight="600" fill="var(--success)">Bus dữ liệu (2 chiều, 3 trạng thái)</text>
          <line x1="20" y1="202" x2="620" y2="202" stroke="var(--warning)" stroke-width="2.2"/>
          <text x="26" y="197" font-size="11" font-weight="600" fill="var(--warning)">Bus điều khiển (2 chiều theo nhóm)</text>

          <line x1="95" y1="104" x2="95" y2="142" stroke="var(--primary)" stroke-width="1.6" marker-end="url(#arr)"/>
          <line x1="315" y1="142" x2="315" y2="106" stroke="var(--primary)" stroke-width="1.6" marker-end="url(#arr)"/>
          <line x1="540" y1="142" x2="540" y2="106" stroke="var(--primary)" stroke-width="1.6" marker-end="url(#arr)"/>

          <line x1="115" y1="106" x2="115" y2="170" stroke="var(--success)" stroke-width="1.6" marker-start="url(#arr)" marker-end="url(#arr)"/>
          <line x1="335" y1="106" x2="335" y2="170" stroke="var(--success)" stroke-width="1.6" marker-start="url(#arr)" marker-end="url(#arr)"/>
          <line x1="560" y1="106" x2="560" y2="170" stroke="var(--success)" stroke-width="1.6" marker-start="url(#arr)" marker-end="url(#arr)"/>

          <line x1="75" y1="106" x2="75" y2="200" stroke="var(--warning)" stroke-width="1.6" marker-start="url(#arr)" marker-end="url(#arr)"/>
          <line x1="295" y1="106" x2="295" y2="200" stroke="var(--warning)" stroke-width="1.6" marker-start="url(#arr)" marker-end="url(#arr)"/>
          <line x1="520" y1="106" x2="520" y2="200" stroke="var(--warning)" stroke-width="1.6" marker-start="url(#arr)" marker-end="url(#arr)"/>
        </g>
      `);

    case 'biu_address':
      return wrapSvg('0 0 600 155', 'Tạo địa chỉ vật lý 20-bit trong BIU 8086', `
        <rect x="20" y="20" width="160" height="36" rx="5" fill="var(--primary-soft)" stroke="var(--primary)"/>
        <text x="100" y="42" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">Segment (16 bit)</text>
        <rect x="200" y="20" width="60" height="36" rx="5" fill="var(--warning-soft)" stroke="var(--warning)"/>
        <text x="230" y="42" text-anchor="middle" font-size="12" font-family="monospace" font-weight="700" fill="var(--warning)">0000</text>
        <text x="230" y="14" text-anchor="middle" font-size="10" fill="var(--text-muted)">Dịch trái 4 bit (×16)</text>

        <rect x="100" y="88" width="160" height="36" rx="5" fill="var(--info-soft)" stroke="var(--info)"/>
        <text x="180" y="110" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">Offset (16 bit)</text>

        <circle cx="330" cy="72" r="22" fill="var(--surface)" stroke="var(--primary)" stroke-width="2"/>
        <text x="330" y="78" text-anchor="middle" font-size="20" font-weight="700" fill="var(--primary)">+</text>

        <line x1="260" y1="38" x2="310" y2="62" stroke="var(--text)" stroke-width="1.6" marker-end="url(#arr)"/>
        <line x1="260" y1="106" x2="310" y2="82" stroke="var(--text)" stroke-width="1.6" marker-end="url(#arr)"/>
        <line x1="352" y1="72" x2="405" y2="72" stroke="var(--text)" stroke-width="1.8" marker-end="url(#arr)"/>

        <rect x="410" y="48" width="170" height="48" rx="6" fill="var(--success-soft)" stroke="var(--success)" stroke-width="2"/>
        <text x="495" y="70" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">Địa chỉ vật lý 20-bit</text>
        <text x="495" y="87" text-anchor="middle" font-size="11" font-family="monospace" fill="var(--success)">A19 ... A0 (00000h–FFFFFh)</text>
      `);

    case 'cpu_8086_pipeline':
      return wrapSvg('0 0 650 230', 'Cấu trúc EU/BIU và Biểu đồ đường ống 5 lệnh', `
        <rect x="14" y="14" width="210" height="82" rx="6" fill="var(--primary-soft)" stroke="var(--primary)"/>
        <text x="119" y="34" text-anchor="middle" font-weight="700" font-size="12" fill="var(--text)">EU (Đơn vị thực hiện)</text>
        <text x="119" y="54" text-anchor="middle" font-size="11" fill="var(--text-muted)">ALU + Tập thanh ghi + FLAGS</text>
        <text x="119" y="74" text-anchor="middle" font-size="10" fill="var(--primary)">Giải mã (D) & Thực thi (E)</text>

        <rect x="255" y="28" width="140" height="54" rx="5" fill="var(--warning-soft)" stroke="var(--warning)"/>
        <text x="325" y="50" text-anchor="middle" font-weight="700" font-size="11" fill="var(--text)">Hàng đợi lệnh (FIFO)</text>
        <text x="325" y="68" text-anchor="middle" font-size="10" fill="var(--warning)">6 byte (8086) / 4 byte (8088)</text>

        <rect x="426" y="14" width="210" height="82" rx="6" fill="var(--info-soft)" stroke="var(--info)"/>
        <text x="531" y="34" text-anchor="middle" font-weight="700" font-size="12" fill="var(--text)">BIU (Đơn vị giao tiếp Bus)</text>
        <text x="531" y="54" text-anchor="middle" font-size="11" fill="var(--text-muted)">CS, DS, SS, ES, IP + Bộ cộng 20-bit</text>
        <text x="531" y="74" text-anchor="middle" font-size="10" fill="var(--info)">Nhận trước lệnh (F) song song EU</text>

        <line x1="426" y1="55" x2="397" y2="55" stroke="var(--text)" stroke-width="1.8" marker-end="url(#arr)"/>
        <line x1="255" y1="55" x2="226" y2="55" stroke="var(--text)" stroke-width="1.8" marker-end="url(#arr)"/>

        <text x="16" y="118" font-size="11" font-weight="700" fill="var(--text)">Biểu đồ Pipeline 3 tầng (F, D, E = 1T) hoàn thành 5 lệnh trong 7 chu kỳ:</text>
        ${['T1','T2','T3','T4','T5','T6','T7'].map((t, i) => `<text x="${105 + i * 74}" y="135" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text-muted)">${t}</text>`).join('')}
        ${[0,1,2,3,4].map(r => {
          const y = 142 + r * 17;
          return `<text x="20" y="${y + 12}" font-size="11" font-weight="600" fill="var(--text)">Lệnh I${r+1}</text>` +
            `<rect x="${70 + r*74}" y="${y}" width="68" height="14" rx="3" fill="var(--info-soft)" stroke="var(--info)"/><text x="${104 + r*74}" y="${y+11}" text-anchor="middle" font-size="10" fill="var(--text)">F</text>` +
            `<rect x="${70 + (r+1)*74}" y="${y}" width="68" height="14" rx="3" fill="var(--warning-soft)" stroke="var(--warning)"/><text x="${104 + (r+1)*74}" y="${y+11}" text-anchor="middle" font-size="10" fill="var(--text)">D</text>` +
            `<rect x="${70 + (r+2)*74}" y="${y}" width="68" height="14" rx="3" fill="var(--success-soft)" stroke="var(--success)"/><text x="${104 + (r+2)*74}" y="${y+11}" text-anchor="middle" font-size="10" fill="var(--text)">E</text>`;
        }).join('')}
      `);

    case 'com_memory_layout':
      return wrapSvg('0 0 580 140', 'Bản đồ phân bố bộ nhớ chương trình .COM', `
        <rect x="20" y="34" width="110" height="58" fill="var(--warning-soft)" stroke="var(--warning)"/>
        <text x="75" y="58" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">PSP (256 B)</text>
        <text x="75" y="76" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--text-muted)">0000h–00FFh</text>

        <rect x="130" y="34" width="190" height="58" fill="var(--primary-soft)" stroke="var(--primary)"/>
        <text x="225" y="58" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">Mã lệnh & Dữ liệu</text>
        <text x="225" y="76" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--primary)">CS:IP = 0100h → tăng dần</text>

        <rect x="320" y="34" width="110" height="58" fill="var(--surface-alt)" stroke="var(--border)" stroke-dasharray="4,3"/>
        <text x="375" y="66" text-anchor="middle" font-size="11" fill="var(--text-muted)">Vùng trống</text>

        <rect x="430" y="34" width="130" height="58" fill="var(--success-soft)" stroke="var(--success)"/>
        <text x="495" y="58" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">Ngăn xếp (Stack)</text>
        <text x="495" y="76" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--success)">← giảm từ SP=FFFEh</text>

        <text x="290" y="18" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">Đoạn duy nhất 64 KB của .COM (CS = DS = SS = ES)</text>
        <text x="20" y="112" font-size="10" font-family="monospace" fill="var(--text-muted)">0000h</text>
        <text x="122" y="112" font-size="10" font-family="monospace" fill="var(--primary)">0100h (IP)</text>
        <text x="515" y="112" font-size="10" font-family="monospace" fill="var(--success)">FFFEh (SP)</text>
      `);

    case 'flags_8086': {
      const bits = [
        [15,'-'],[14,'-'],[13,'-'],[12,'-'],[11,'OF'],[10,'DF'],[9,'IF'],[8,'TF'],
        [7,'SF'],[6,'ZF'],[5,'-'],[4,'AF'],[3,'-'],[2,'PF'],[1,'-'],[0,'CF']
      ];
      return wrapSvg('0 0 640 105', 'Thanh ghi cờ 16-bit của Intel 8086', `
        <text x="320" y="16" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">Thanh ghi cờ FLAGS 16-bit (6 cờ trạng thái + 3 cờ điều khiển)</text>
        ${bits.map(([b, name], i) => {
          const x = 16 + i * 38;
          const isCtrl = ['DF','IF','TF'].includes(name);
          const isSt = ['OF','SF','ZF','AF','PF','CF'].includes(name);
          const fill = isSt ? 'var(--primary-soft)' : isCtrl ? 'var(--warning-soft)' : 'var(--surface-alt)';
          const stroke = isSt ? 'var(--primary)' : isCtrl ? 'var(--warning)' : 'var(--border)';
          return `<text x="${x+18}" y="35" text-anchor="middle" font-size="9" fill="var(--text-muted)">${b}</text>
            <rect x="${x}" y="40" width="36" height="34" rx="3" fill="${fill}" stroke="${stroke}"/>
            <text x="${x+18}" y="61" text-anchor="middle" font-size="11" font-weight="700" font-family="monospace" fill="var(--text)">${name}</text>`;
        }).join('')}
        <text x="16" y="95" font-size="10" fill="var(--primary)">■ 6 cờ trạng thái: OF, SF, ZF, AF, PF, CF</text>
        <text x="310" y="95" font-size="10" fill="var(--warning)">■ 3 cờ điều khiển: DF, IF, TF</text>
      `);
    }

    case 'bus_max_mode':
      return wrapSvg('0 0 640 205', 'Sơ đồ tạo bus con 8088 chế độ cực đại', `
        <rect x="18" y="20" width="110" height="44" rx="5" fill="var(--warning-soft)" stroke="var(--warning)"/>
        <text x="73" y="40" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">8284</text>
        <text x="73" y="55" text-anchor="middle" font-size="10" fill="var(--text-muted)">Clock / Reset</text>

        <rect x="18" y="88" width="110" height="90" rx="6" fill="var(--primary-soft)" stroke="var(--primary)" stroke-width="2"/>
        <text x="73" y="128" text-anchor="middle" font-size="13" font-weight="700" fill="var(--text)">CPU 8088</text>
        <text x="73" y="148" text-anchor="middle" font-size="10" fill="var(--primary)">Mode cực đại</text>

        <rect x="200" y="20" width="135" height="46" rx="5" fill="var(--info-soft)" stroke="var(--info)"/>
        <text x="267" y="40" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">74LS373 (×3)</text>
        <text x="267" y="56" text-anchor="middle" font-size="10" fill="var(--text-muted)">Chốt địa chỉ (ALE)</text>

        <rect x="200" y="82" width="135" height="46" rx="5" fill="var(--success-soft)" stroke="var(--success)"/>
        <text x="267" y="102" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">74LS245</text>
        <text x="267" y="118" text-anchor="middle" font-size="10" fill="var(--text-muted)">Đệm 2 chiều (/DEN)</text>

        <rect x="200" y="144" width="135" height="46" rx="5" fill="var(--danger-soft)" stroke="var(--danger)"/>
        <text x="267" y="164" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">8288</text>
        <text x="267" y="180" text-anchor="middle" font-size="10" fill="var(--text-muted)">Điều khiển Bus (S0–S2)</text>

        <line x1="73" y1="64" x2="73" y2="86" stroke="var(--text)" stroke-width="1.5" marker-end="url(#arr)"/>
        <line x1="128" y1="108" x2="198" y2="45" stroke="var(--info)" stroke-width="1.6" marker-end="url(#arr)"/>
        <line x1="128" y1="124" x2="198" y2="105" stroke="var(--success)" stroke-width="1.6" marker-start="url(#arr)" marker-end="url(#arr)"/>
        <line x1="128" y1="158" x2="198" y2="166" stroke="var(--danger)" stroke-width="1.6" marker-end="url(#arr)"/>

        <line x1="335" y1="43" x2="615" y2="43" stroke="var(--info)" stroke-width="2.2" marker-end="url(#arr)"/>
        <text x="480" y="36" text-anchor="middle" font-size="11" font-weight="600" fill="var(--info)">Bus địa chỉ A0–A19 (20-bit)</text>
        <line x1="335" y1="105" x2="615" y2="105" stroke="var(--success)" stroke-width="2.2" marker-start="url(#arr)" marker-end="url(#arr)"/>
        <text x="480" y="98" text-anchor="middle" font-size="11" font-weight="600" fill="var(--success)">Bus dữ liệu D0–D7 (8-bit)</text>
        <line x1="335" y1="167" x2="615" y2="167" stroke="var(--danger)" stroke-width="2.2" marker-end="url(#arr)"/>
        <text x="480" y="160" text-anchor="middle" font-size="11" font-weight="600" fill="var(--danger)">Bus điều khiển: MEMR, MEMW, IOR, IOW, INTA</text>
      `);

    case 'bus_read_cycle':
      return wrapSvg('0 0 600 185', 'Biểu đồ thời gian chu kỳ Bus 4T của 8086/8088', `
        ${['T1','T2','T3','T4'].map((t,i) => `
          <line x1="${90 + i*120}" y1="18" x2="${90 + i*120}" y2="174" stroke="var(--border)" stroke-dasharray="3,3"/>
          <text x="${150 + i*120}" y="14" text-anchor="middle" font-size="12" font-weight="700" fill="var(--primary)">${t}</text>
        `).join('')}
        <text x="12" y="42" font-size="11" font-weight="600" fill="var(--text)">CLK</text>
        <path d="M90,46 L90,26 L150,26 L150,46 L210,46 L210,26 L270,26 L270,46 L330,46 L330,26 L390,26 L390,46 L450,46 L450,26 L510,26 L510,46 L570,46" fill="none" stroke="var(--text)" stroke-width="1.6"/>

        <text x="12" y="76" font-size="11" font-weight="600" fill="var(--warning)">ALE</text>
        <path d="M90,80 L105,60 L195,60 L210,80 L570,80" fill="none" stroke="var(--warning)" stroke-width="2.2"/>
        <text x="150" y="74" text-anchor="middle" font-size="9" fill="var(--warning)">Chốt ĐC ở T1</text>

        <text x="12" y="110" font-size="11" font-weight="600" fill="var(--info)">AD0–AD7</text>
        <rect x="92" y="94" width="116" height="22" rx="3" fill="var(--info-soft)" stroke="var(--info)"/>
        <text x="150" y="109" text-anchor="middle" font-size="10" fill="var(--text)">Địa chỉ A0–A7</text>
        <rect x="260" y="94" width="265" height="22" rx="3" fill="var(--success-soft)" stroke="var(--success)"/>
        <text x="392" y="109" text-anchor="middle" font-size="10" fill="var(--text)">Dữ liệu đọc/ghi (kiểm READY tại T3)</text>

        <text x="12" y="148" font-size="11" font-weight="600" fill="var(--danger)">/RD,/WR</text>
        <path d="M90,136 L225,136 L235,156 L510,156 L520,136 L570,136" fill="none" stroke="var(--danger)" stroke-width="2.2"/>
        <text x="372" y="150" text-anchor="middle" font-size="10" fill="var(--danger)">Tích cực mức thấp (/MEMR, /MEMW, /DEN)</text>
      `);

    case 'memory_map_pcxt':
      return wrapSvg('0 0 600 225', 'Bản đồ bộ nhớ IBM PC/XT 1 MB', `
        <rect x="130" y="14" width="270" height="32" fill="var(--danger-soft)" stroke="var(--danger)"/>
        <text x="265" y="34" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">8 KB ROM BIOS (FE000h–FFFFFh)</text>

        <rect x="130" y="46" width="270" height="40" fill="var(--warning-soft)" stroke="var(--warning)"/>
        <text x="265" y="64" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">ROM BASIC (32K) + ROM Mở rộng / Đĩa</text>
        <text x="265" y="79" text-anchor="middle" font-size="10" fill="var(--text-muted)">Tổng vùng ROM: 256 KB (C0000h–FFFFFh)</text>

        <rect x="130" y="86" width="270" height="38" fill="var(--info-soft)" stroke="var(--info)"/>
        <text x="265" y="103" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">Video Display RAM (128 KB)</text>
        <text x="265" y="118" text-anchor="middle" font-size="10" fill="var(--info)">A0000h–BFFFFh (Text màu: B8000h)</text>

        <rect x="130" y="124" width="270" height="62" fill="var(--success-soft)" stroke="var(--success)"/>
        <text x="265" y="148" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">Bộ nhớ quy ước — DRAM (640 KB)</text>
        <text x="265" y="166" text-anchor="middle" font-size="10" fill="var(--text-muted)">DOS, Ứng dụng, Dữ liệu BIOS (00400h–004FFh)</text>

        <rect x="130" y="186" width="270" height="28" fill="var(--primary-soft)" stroke="var(--primary)"/>
        <text x="265" y="204" text-anchor="middle" font-size="11" font-weight="700" fill="var(--primary)">Bảng Vector Ngắt IVT — 1 KB (00000h–003FFh)</text>

        <g font-family="monospace" font-size="11" fill="var(--text)" text-anchor="end">
          <text x="122" y="24">FFFFFh</text>
          <text x="122" y="48">FE000h</text>
          <text x="122" y="88">C0000h</text>
          <text x="122" y="126">A0000h</text>
          <text x="122" y="188">00400h</text>
          <text x="122" y="214">00000h</text>
        </g>
        <g font-size="11" fill="var(--text-muted)">
          <text x="412" y="68">← Vùng nhớ trên (384 KB)</text>
          <text x="412" y="168">← Bộ nhớ quy ước (640 KB)</text>
        </g>
      `);

    case 'rom_decode_74ls138':
      return wrapSvg('0 0 600 175', 'Sơ đồ giải mã ROM BIOS 8KB bằng 74LS138', `
        <rect x="145" y="24" width="145" height="130" rx="6" fill="var(--primary-soft)" stroke="var(--primary)" stroke-width="1.8"/>
        <text x="217" y="46" text-anchor="middle" font-size="13" font-weight="700" fill="var(--text)">74LS138</text>
        <text x="217" y="64" text-anchor="middle" font-size="10" fill="var(--text-muted)">Giải mã 3 → 8</text>
        <text x="155" y="88" font-size="10" font-family="monospace" fill="var(--text)">A,B,C ← A13..A15</text>
        <text x="155" y="110" font-size="10" font-family="monospace" fill="var(--text)">/G2A ← NAND(A16..19)</text>
        <text x="155" y="128" font-size="10" font-family="monospace" fill="var(--text)">/G2B ← /MEMR</text>
        <text x="155" y="144" font-size="10" font-family="monospace" fill="var(--text)">G1   ← +5V / RESET</text>

        <line x1="290" y1="54" x2="385" y2="54" stroke="var(--danger)" stroke-width="2" marker-end="url(#arr)"/>
        <text x="336" y="48" text-anchor="middle" font-size="10" font-weight="700" fill="var(--danger)">/Y7 (111)</text>
        <line x1="290" y1="114" x2="385" y2="114" stroke="var(--info)" stroke-width="1.6" marker-end="url(#arr)"/>
        <text x="336" y="108" text-anchor="middle" font-size="10" fill="var(--info)">/Y6../Y3</text>

        <rect x="390" y="26" width="190" height="54" rx="5" fill="var(--danger-soft)" stroke="var(--danger)"/>
        <text x="485" y="48" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">ROM BIOS 8K×8 (2764)</text>
        <text x="485" y="66" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--danger)">FE000h–FFFFFh (A0–A12)</text>

        <rect x="390" y="94" width="190" height="54" rx="5" fill="var(--info-soft)" stroke="var(--info)"/>
        <text x="485" y="116" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">4 chip ROM BASIC (32K)</text>
        <text x="485" y="134" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--info)">F6000h–FDFFFh</text>
      `);

    case 'chipset_bridges':
      return wrapSvg('0 0 600 185', 'Kiến trúc Chipset Cầu Bắc & Cầu Nam', `
        <rect x="225" y="10" width="150" height="36" rx="5" fill="var(--primary-soft)" stroke="var(--primary)" stroke-width="1.8"/>
        <text x="300" y="33" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">CPU (GHz — Clock ×N)</text>

        <rect x="200" y="66" width="200" height="42" rx="6" fill="var(--info-soft)" stroke="var(--info)" stroke-width="1.8"/>
        <text x="300" y="85" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">Cầu Bắc (North Bridge / GMCH)</text>
        <text x="300" y="101" text-anchor="middle" font-size="10" fill="var(--info)">Tốc độ cao: RAM, AGP / PCIe x16</text>

        <rect x="20" y="68" width="135" height="38" rx="5" fill="var(--success-soft)" stroke="var(--success)"/>
        <text x="87" y="91" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">Bộ nhớ RAM</text>

        <rect x="445" y="68" width="135" height="38" rx="5" fill="var(--warning-soft)" stroke="var(--warning)"/>
        <text x="512" y="91" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">AGP / PCIe x16</text>

        <rect x="180" y="132" width="240" height="44" rx="6" fill="var(--danger-soft)" stroke="var(--danger)" stroke-width="1.8"/>
        <text x="300" y="152" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">Cầu Nam (South Bridge / ICH)</text>
        <text x="300" y="168" text-anchor="middle" font-size="10" fill="var(--danger)">PCI (33MHz) → ISA (8MHz), IDE/SATA, USB, BIOS</text>

        <line x1="300" y1="46" x2="300" y2="65" stroke="var(--text)" stroke-width="2"/>
        <line x1="155" y1="87" x2="200" y2="87" stroke="var(--success)" stroke-width="2"/>
        <line x1="400" y1="87" x2="445" y2="87" stroke="var(--warning)" stroke-width="2"/>
        <line x1="300" y1="108" x2="300" y2="132" stroke="var(--danger)" stroke-width="2"/>
      `);

    case 'cw_8255':
      return wrapSvg('0 0 640 115', 'Từ điều khiển chế độ I/O của 8255A', `
        <text x="320" y="16" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">Từ điều khiển 8255A (Chế độ I/O: D7 = 1)</text>
        ${[
          ['D7','1=I/O','var(--danger-soft)'],['D6','Mode A','var(--primary-soft)'],['D5','Mode A','var(--primary-soft)'],
          ['D4','PA (1=In)','var(--info-soft)'],['D3','PCU (1=In)','var(--info-soft)'],['D2','Mode B','var(--warning-soft)'],
          ['D1','PB (1=In)','var(--success-soft)'],['D0','PCL (1=In)','var(--success-soft)']
        ].map(([b, lbl, bg], i) => {
          const x = 16 + i * 76;
          return `<rect x="${x}" y="28" width="72" height="50" rx="4" fill="${bg}" stroke="var(--border)"/>
            <text x="${x+36}" y="46" text-anchor="middle" font-size="11" font-weight="700" font-family="monospace" fill="var(--text)">${b}</text>
            <text x="${x+36}" y="66" text-anchor="middle" font-size="9.5" fill="var(--text-muted)">${lbl}</text>`;
        }).join('')}
        <text x="320" y="102" text-anchor="middle" font-size="10.5" font-family="monospace" fill="var(--primary)">PC/XT (PA,PC vào; PB ra) = 1001 1001b = 99h  |  P3-10 (PA,PCL vào; PB,PCU ra) = 1001 0001b = 91h</text>
      `);

    case 'cw_8253':
      return wrapSvg('0 0 640 115', 'Từ điều khiển bộ định thời 8253', `
        <text x="320" y="16" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">Từ điều khiển vi mạch định thời 8253/8254 (cổng 43h trên PC)</text>
        ${[
          ['D7','SC1'],['D6','SC0'],['D5','RL1'],['D4','RL0'],
          ['D3','M2'],['D2','M1'],['D1','M0'],['D0','BCD']
        ].map(([b, lbl], i) => {
          const x = 16 + i * 76;
          const bg = i < 2 ? 'var(--primary-soft)' : i < 4 ? 'var(--info-soft)' : i < 7 ? 'var(--warning-soft)' : 'var(--success-soft)';
          return `<rect x="${x}" y="28" width="72" height="46" rx="4" fill="${bg}" stroke="var(--border)"/>
            <text x="${x+36}" y="46" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--text-muted)">${b}</text>
            <text x="${x+36}" y="64" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">${lbl}</text>`;
        }).join('')}
        <text x="320" y="98" text-anchor="middle" font-size="10.5" fill="var(--text-muted)">SC: 00=C0, 01=C1, 10=C2 | RL: 01=LSB, 10=MSB, 11=LSB→MSB | M: 010=Mode2, 011=Mode3 | BCD: 0=Nhị phân</text>
      `);

    case 'icw_8259':
      return wrapSvg('0 0 640 148', 'Khuôn dạng ICW1, ICW2, ICW4 của PIC 8259A', `
        <text x="16" y="20" font-size="11" font-weight="700" fill="var(--primary)">ICW1 (A0=0, cổng 20h): [0 | 0 | 0 | 1 | LTIM | 0 | SNGL | IC4]</text>
        <text x="16" y="38" font-size="10.5" fill="var(--text-muted)">LTIM: 0=sườn, 1=mức | SNGL: 1=đơn, 0=nối tầng | IC4: 1=có ICW4  →  P3-18: 0001 0011b = 13h</text>
        <line x1="16" y1="48" x2="624" y2="48" stroke="var(--border)"/>
        <text x="16" y="68" font-size="11" font-weight="700" fill="var(--info)">ICW2 (A0=1, cổng 21h): [T7 T6 T5 T4 T3 0 0 0] — Số hiệu INT gán cho IR0</text>
        <text x="16" y="86" font-size="10.5" fill="var(--text-muted)">PC/XT: 08h (IR0→INT 08h..IR7→0Fh)  |  P3-18: 60h (IR0→INT 60h)</text>
        <line x1="16" y1="96" x2="624" y2="96" stroke="var(--border)"/>
        <text x="16" y="116" font-size="11" font-weight="700" fill="var(--success)">ICW4 (A0=1, cổng 21h): [0 | 0 | 0 | SFNM | BUF | M/S | AEOI | uPM]</text>
        <text x="16" y="134" font-size="10.5" fill="var(--text-muted)">SFNM=0 không lồng | BUF=0 không đệm | AEOI=1 EOI tự động | uPM=1 (8086)  →  P3-18: 0000 0011b = 03h</text>
      `);

    case 'ivt_layout':
      return wrapSvg('0 0 600 130', 'Cấu trúc Bảng Vector Ngắt IVT', `
        <text x="300" y="18" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">Bảng Vector Ngắt IVT (0000:0000h – 0000:03FFh, 256 phần tử × 4 byte)</text>
        ${[
          ['4n', 'IP (Byte thấp)', 'var(--primary-soft)'],
          ['4n + 1', 'IP (Byte cao)', 'var(--primary-soft)'],
          ['4n + 2', 'CS (Byte thấp)', 'var(--success-soft)'],
          ['4n + 3', 'CS (Byte cao)', 'var(--success-soft)']
        ].map(([addr, desc, bg], i) => {
          const x = 35 + i * 134;
          return `<rect x="${x}" y="34" width="126" height="58" rx="5" fill="${bg}" stroke="var(--border)"/>
            <text x="${x+63}" y="56" text-anchor="middle" font-size="11" font-weight="700" font-family="monospace" fill="var(--text)">0000:${addr}</text>
            <text x="${x+63}" y="76" text-anchor="middle" font-size="10.5" fill="var(--text-muted)">${desc}</text>`;
        }).join('')}
        <text x="300" y="115" text-anchor="middle" font-size="10.5" font-family="monospace" fill="var(--primary)">Ví dụ: INT 36h → 36h×4 = D8h (IP: D8h–D9h, CS: DAh–DBh) | INT 27h → 9Ch (IP: 9Ch–9Dh, CS: 9Eh–9Fh)</text>
      `);

    case 'stack_lifo':
      return wrapSvg('0 0 560 150', 'Cơ chế Ngăn xếp Stack LIFO khi xảy ra Ngắt', `
        <rect x="200" y="14" width="160" height="30" fill="var(--surface-alt)" stroke="var(--border)"/>
        <text x="280" y="34" text-anchor="middle" font-size="11" font-family="monospace" fill="var(--text-muted)">SP ban đầu (FFFEh)</text>
        <rect x="200" y="44" width="160" height="30" fill="var(--warning-soft)" stroke="var(--warning)"/>
        <text x="280" y="64" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">1. Cất FLAGS (SP - 2)</text>
        <rect x="200" y="74" width="160" height="30" fill="var(--info-soft)" stroke="var(--info)"/>
        <text x="280" y="94" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">2. Cất CS (SP - 4)</text>
        <rect x="200" y="104" width="160" height="30" fill="var(--primary-soft)" stroke="var(--primary)"/>
        <text x="280" y="124" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">3. Cất IP (SP - 6) ← Đỉnh mới</text>

        <line x1="150" y1="24" x2="150" y2="128" stroke="var(--danger)" stroke-width="2" marker-end="url(#arr)"/>
        <text x="140" y="80" text-anchor="end" font-size="11" font-weight="600" fill="var(--danger)">PUSH / INT (SP giảm)</text>
        <line x1="410" y1="128" x2="410" y2="24" stroke="var(--success)" stroke-width="2" marker-end="url(#arr)"/>
        <text x="420" y="80" font-size="11" font-weight="600" fill="var(--success)">POP / IRET (SP tăng)</text>
      `);

    case 'video_attr_byte':
      return wrapSvg('0 0 640 112', 'Cấu trúc Byte thuộc tính Video RAM', `
        <text x="320" y="16" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">Byte thuộc tính ký tự trong Video RAM chế độ văn bản</text>
        ${[
          ['D7','BL (Nháy)','var(--warning-soft)'],['D6','R nền','var(--danger-soft)'],['D5','G nền','var(--success-soft)'],['D4','B nền','var(--info-soft)'],
          ['D3','I (Sáng)','var(--warning-soft)'],['D2','R chữ','var(--danger-soft)'],['D1','G chữ','var(--success-soft)'],['D0','B chữ','var(--info-soft)']
        ].map(([b, lbl, bg], i) => {
          const x = 16 + i * 76;
          return `<rect x="${x}" y="26" width="72" height="48" rx="4" fill="${bg}" stroke="var(--border)"/>
            <text x="${x+36}" y="44" text-anchor="middle" font-size="10.5" font-weight="700" font-family="monospace" fill="var(--text)">${b}</text>
            <text x="${x+36}" y="63" text-anchor="middle" font-size="10" fill="var(--text-muted)">${lbl}</text>`;
        }).join('')}
        <text x="168" y="96" text-anchor="middle" font-size="11" font-weight="700" fill="var(--primary)">← 4 bit cao: MÀU NỀN →</text>
        <text x="472" y="96" text-anchor="middle" font-size="11" font-weight="700" fill="var(--success)">← 4 bit thấp: MÀU CHỮ →</text>
      `);

    case 'dte_dce_wiring':
      return wrapSvg('0 0 620 140', 'Cách ghép nối DTE-DCE (thẳng) và DTE-DTE (chéo)', `
        <text x="150" y="18" text-anchor="middle" font-size="12" font-weight="700" fill="var(--primary)">DTE – DCE (Nối thẳng)</text>
        <rect x="20" y="28" width="75" height="92" rx="5" fill="var(--primary-soft)" stroke="var(--primary)"/>
        <text x="57" y="48" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">DTE (PC)</text>
        <text x="57" y="68" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--text)">TxD (2)</text>
        <text x="57" y="90" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--text)">RxD (3)</text>
        <text x="57" y="112" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--text)">GND (5)</text>

        <rect x="205" y="28" width="80" height="92" rx="5" fill="var(--success-soft)" stroke="var(--success)"/>
        <text x="245" y="48" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">DCE (Modem)</text>
        <text x="245" y="68" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--text)">TxD (2)</text>
        <text x="245" y="90" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--text)">RxD (3)</text>
        <text x="245" y="112" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--text)">GND (5)</text>

        <line x1="95" y1="64" x2="205" y2="64" stroke="var(--primary)" stroke-width="2" marker-end="url(#arr)"/>
        <line x1="205" y1="86" x2="95" y2="86" stroke="var(--success)" stroke-width="2" marker-end="url(#arr)"/>
        <line x1="95" y1="108" x2="205" y2="108" stroke="var(--text-muted)" stroke-width="1.8"/>

        <text x="465" y="18" text-anchor="middle" font-size="12" font-weight="700" fill="var(--warning)">DTE – DTE (Nối chéo Null-Modem)</text>
        <rect x="335" y="28" width="75" height="92" rx="5" fill="var(--primary-soft)" stroke="var(--primary)"/>
        <text x="372" y="48" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">DTE 1</text>
        <text x="372" y="68" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--text)">TxD</text>
        <text x="372" y="90" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--text)">RxD</text>
        <text x="372" y="112" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--text)">GND</text>

        <rect x="520" y="28" width="75" height="92" rx="5" fill="var(--primary-soft)" stroke="var(--primary)"/>
        <text x="557" y="48" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">DTE 2</text>
        <text x="557" y="68" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--text)">TxD</text>
        <text x="557" y="90" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--text)">RxD</text>
        <text x="557" y="112" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--text)">GND</text>

        <line x1="410" y1="64" x2="520" y2="86" stroke="var(--warning)" stroke-width="2" marker-end="url(#arr)"/>
        <line x1="520" y1="64" x2="410" y2="86" stroke="var(--danger)" stroke-width="2" marker-end="url(#arr)"/>
        <line x1="410" y1="108" x2="520" y2="108" stroke="var(--text-muted)" stroke-width="1.8"/>
      `);

    case 'uart_8250_lcr':
      return wrapSvg('0 0 640 112', 'Thanh ghi điều khiển đường truyền LCR 3FBh của UART 8250', `
        <text x="320" y="16" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">Thanh ghi điều khiển đường truyền LCR (3FBh) — UART 8250</text>
        ${[
          ['D7','DLAB','var(--danger-soft)'],['D6','Break','var(--surface-alt)'],['D5','Stick P','var(--info-soft)'],['D4','Even P','var(--info-soft)'],
          ['D3','Enable P','var(--info-soft)'],['D2','Stop(0=1b)','var(--warning-soft)'],['D1','Data1','var(--success-soft)'],['D0','Data0','var(--success-soft)']
        ].map(([b, lbl, bg], i) => {
          const x = 16 + i * 76;
          return `<rect x="${x}" y="26" width="72" height="48" rx="4" fill="${bg}" stroke="var(--border)"/>
            <text x="${x+36}" y="44" text-anchor="middle" font-size="10.5" font-weight="700" font-family="monospace" fill="var(--text)">${b}</text>
            <text x="${x+36}" y="63" text-anchor="middle" font-size="9.5" fill="var(--text-muted)">${lbl}</text>`;
        }).join('')}
        <text x="320" y="96" text-anchor="middle" font-size="10.5" font-family="monospace" fill="var(--primary)">DLAB=1 (80h): nạp bộ chia 3F8h/3F9h  |  DLAB=0, 8N1 (03h): 0000 0011b — thu/phát 3F8h</text>
      `);

    case 'usb_differential':
      return wrapSvg('0 0 600 130', 'Kỹ thuật truyền vi sai chống nhiễu trên cáp USB', `
        <rect x="16" y="26" width="120" height="72" rx="6" fill="var(--primary-soft)" stroke="var(--primary)"/>
        <text x="76" y="54" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">Bộ phát USB</text>
        <text x="76" y="74" text-anchor="middle" font-size="10" fill="var(--primary)">Tạo U+ và U-</text>

        <line x1="136" y1="46" x2="365" y2="46" stroke="var(--info)" stroke-width="2"/>
        <line x1="136" y1="78" x2="365" y2="78" stroke="var(--warning)" stroke-width="2"/>
        <text x="250" y="38" text-anchor="middle" font-size="10.5" font-family="monospace" fill="var(--info)">D+: U+ + U_nhiễu (cặp dây xoắn)</text>
        <text x="250" y="94" text-anchor="middle" font-size="10.5" font-family="monospace" fill="var(--warning)">D-: U- + U_nhiễu</text>

        <polygon points="365,24 365,102 455,63" fill="var(--success-soft)" stroke="var(--success)" stroke-width="2"/>
        <text x="392" y="50" font-size="12" font-weight="700" fill="var(--info)">+</text>
        <text x="392" y="84" font-size="14" font-weight="700" fill="var(--warning)">−</text>

        <line x1="455" y1="63" x2="585" y2="63" stroke="var(--success)" stroke-width="2.2" marker-end="url(#arr)"/>
        <text x="520" y="52" text-anchor="middle" font-size="11" font-weight="700" fill="var(--success)">U_ra = U+ − U-</text>
        <text x="520" y="82" text-anchor="middle" font-size="10" fill="var(--text-muted)">Nhiễu đồng pha bị triệt tiêu!</text>
      `);

    case 'rs232_char_b':
      return buildRs232Svg('b', '62h = 110 0010b', [0, 1, 0, 0, 0, 1, 1], 1, 1);

    case 'rs232_char_C':
      return buildRs232Svg('C', '43h = 100 0011b', [1, 1, 0, 0, 0, 0, 1], 1, 2);

    default:
      return '';
  }
}
