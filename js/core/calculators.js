/**
 * Step-by-step calculation solvers for the 8 quick-solve exam tools.
 * Every solver returns { ok, error?, formula, steps[], result } — pure logic, no DOM.
 */

const hex = (n, pad = 0) => (n >>> 0).toString(16).toUpperCase().padStart(pad, '0');
const bin = (n, pad = 8) => (n >>> 0).toString(2).padStart(pad, '0');

export function parseIntStrict(str, base = 16) {
  const cleaned = String(str ?? '').trim().replace(/^0x/i, '').replace(/h$/i, '').replace(/\s+/g, '');
  if (!cleaned) return NaN;
  const rx = base === 16 ? /^[0-9a-f]+$/i : base === 2 ? /^[01]+$/ : base === 8 ? /^[0-7]+$/ : /^-?\d+$/;
  if (!rx.test(cleaned)) return NaN;
  return parseInt(cleaned, base);
}

/** Tool 1: Base conversion & 1's / 2's complement (8-bit or 16-bit) */
export function solveBaseAndComplement(valueStr, fromBase, bitWidth = 8) {
  const b = Number(fromBase);
  const w = Number(bitWidth) === 16 ? 16 : 8;
  const s = String(valueStr ?? '').trim();
  if (!s) return { ok: false, error: 'Vui lòng nhập giá trị cần chuyển đổi.' };

  let num;
  if (b === 10) {
    if (!/^-?\d+$/.test(s)) return { ok: false, error: 'Số thập phân không hợp lệ.' };
    num = parseInt(s, 10);
  } else {
    num = parseIntStrict(s, b);
    if (Number.isNaN(num)) return { ok: false, error: `Giá trị không hợp lệ trong hệ cơ số ${b}.` };
  }

  const maxUnsigned = (1 << w) - 1;
  const minSigned = -(1 << (w - 1));
  const maxSigned = (1 << (w - 1)) - 1;

  const unsignedVal = ((num % (maxUnsigned + 1)) + (maxUnsigned + 1)) % (maxUnsigned + 1);
  const binStr = bin(unsignedVal, w);
  const onesComp = binStr.split('').map(c => (c === '0' ? '1' : '0')).join('');
  const twosVal = ((~unsignedVal + 1) & maxUnsigned) >>> 0;
  const twosComp = bin(twosVal, w);

  const steps = [
    `Giá trị đầu vào (cơ số ${b}): \`${s}\` → giá trị thập phân = \`${num}\`.`,
    `Biểu diễn nhị phân ${w}-bit (không dấu / bù 2 cho số nhập): \`${binStr}\` (HEX: \`${hex(unsignedVal, w / 4)}h\`, OCT: \`${unsignedVal.toString(8)}o\`).`
  ];
  if (num < 0) {
    const absVal = Math.abs(num);
    if (num < minSigned) return { ok: false, error: `Số âm ${num} vượt quá phạm vi số bù 2 ${w}-bit [${minSigned}, ${maxSigned}].` };
    const absBin = bin(absVal, w);
    const invBin = absBin.split('').map(c => (c === '0' ? '1' : '0')).join('');
    steps.push(`Với số âm \`${num}\`: độ lớn \`|${num}| = ${absVal} = ${absBin}\`.`);
    steps.push(`Số bù 1 (đảo tất cả các bit): \`${invBin}\`.`);
    steps.push(`Số bù 2 (bù 1 + 1): \`${binStr}\` = \`${hex(unsignedVal, w / 4)}h\`.`);
  } else {
    steps.push(`Số bù 1 của \`${binStr}\` (đảo bit): \`${onesComp}\`.`);
    steps.push(`Số bù 2 (đổi dấu sang \`-${num}\`, bù 1 + 1): \`${twosComp}\` = \`${hex(twosVal, w / 4)}h\`.`);
  }

  return {
    ok: true,
    formula: `\\text{Bù 2}(x) = \\text{Bù 1}(x) + 1 = 2^{${w}} - |x|`,
    steps,
    result: { dec: num, bin: binStr, oct: unsignedVal.toString(8), hex: hex(unsignedVal, w / 4) + 'h', onesComp, twosComp }
  };
}

/** Tool 2: 8086 Physical <-> Logical Address */
export function solveAddress8086(mode, segStr, offStr, paStr) {
  if (mode === 'to_pa') {
    const seg = parseIntStrict(segStr, 16);
    const off = parseIntStrict(offStr, 16);
    if (Number.isNaN(seg) || seg < 0 || seg > 0xFFFF) return { ok: false, error: 'Segment phải là số HEX 16-bit (0000h–FFFFh).' };
    if (Number.isNaN(off) || off < 0 || off > 0xFFFF) return { ok: false, error: 'Offset phải là số HEX 16-bit (0000h–FFFFh).' };
    const raw = (seg << 4) + off;
    const pa = raw & 0xFFFFF;
    const region = pa <= 0x3FF ? 'Bảng Vector Ngắt (IVT)'
      : pa <= 0x4FF ? 'Vùng dữ liệu BIOS'
      : pa <= 0x9FFFF ? 'Bộ nhớ quy ước (Conventional RAM 640 KB)'
      : pa <= 0xBFFFF ? 'Video Display RAM (128 KB)'
      : pa >= 0xFE000 ? 'ROM BIOS (8 KB)'
      : 'Bộ nhớ ROM (256 KB)';
    const steps = [
      `Dịch trái Segment 4 bit (nhân 16): \`${hex(seg, 4)}h × 10h = ${hex(seg << 4, 5)}h\`.`,
      `Cộng Offset: \`${hex(seg << 4, 5)}h + ${hex(off, 4)}h = ${hex(raw, 5)}h\`.`,
      raw > 0xFFFFF ? `Quay vòng 20-bit trên 8086 (bỏ bit A20): \`${hex(pa, 5)}h\`.` : `Nằm trong khu vực: **${region}**.`
    ];
    return {
      ok: true,
      formula: `\\text{PA} = ${hex(seg, 4)}_h \\times 10_h + ${hex(off, 4)}_h = ${hex(pa, 5)}_h`,
      steps,
      result: { pa: hex(pa, 5) + 'h', dec: pa, region }
    };
  } else {
    const pa = parseIntStrict(paStr, 16);
    if (Number.isNaN(pa) || pa < 0 || pa > 0xFFFFF) return { ok: false, error: 'Địa chỉ vật lý phải là số HEX 20-bit (00000h–FFFFFh).' };
    const maxSeg = pa >> 4;
    const minSeg = Math.max(0, Math.ceil((pa - 0xFFFF) / 16));
    const count = maxSeg - minSeg + 1;
    const samples = [];
    for (const s of [maxSeg, Math.max(minSeg, maxSeg - (maxSeg % 16)), Math.max(minSeg, maxSeg - 0x100), minSeg]) {
      const o = pa - (s << 4);
      if (o >= 0 && o <= 0xFFFF) {
        const pair = `${hex(s, 4)}h:${hex(o, 4)}h`;
        if (!samples.includes(pair)) samples.push(pair);
      }
    }
    return {
      ok: true,
      formula: `\\text{Segment} \\in [${hex(minSeg, 4)}_h,\\; ${hex(maxSeg, 4)}_h],\\quad \\text{Offset} = ${hex(pa, 5)}_h - \\text{Segment} \\times 10_h`,
      steps: [
        `Miền Segment hợp lệ (không wrap-around): từ \`${hex(minSeg, 4)}h\` đến \`${hex(maxSeg, 4)}h\` → tổng cộng **${count}** địa chỉ logic.`,
        `Các địa chỉ logic tiêu biểu: ${samples.map(x => `\`${x}\``).join(', ')}.`
      ],
      result: { count, samples }
    };
  }
}

/** Tool 3: Interrupt Vector Table (IVT) */
export function solveIVT(intHexStr) {
  const n = parseIntStrict(intHexStr, 16);
  if (Number.isNaN(n) || n < 0 || n > 0xFF) return { ok: false, error: 'Số hiệu ngắt phải từ 00h đến FFh.' };
  const base = n * 4;
  return {
    ok: true,
    formula: `\\text{INT } ${hex(n, 2)}_h \\Rightarrow ${hex(n, 2)}_h \\times 4 = ${hex(base, 4)}_h`,
    steps: [
      `Số hiệu ngắt \`${hex(n, 2)}h\` (= \`${n}\` thập phân).`,
      `Địa chỉ bắt đầu trong bảng IVT (\`0000:0000h–0000:03FFh\`): \`${n} × 4 = ${base} = ${hex(base, 4)}h\`.`,
      `2 ngăn nhớ chứa địa chỉ độ lệch **IP**: \`0000:${hex(base, 4)}h\` (vật lý \`${hex(base, 5)}h\`) và \`0000:${hex(base + 1, 4)}h\` (\`${hex(base + 1, 5)}h\`).`,
      `2 ngăn nhớ chứa địa chỉ đoạn **CS**: \`0000:${hex(base + 2, 4)}h\` (\`${hex(base + 2, 5)}h\`) và \`0000:${hex(base + 3, 4)}h\` (\`${hex(base + 3, 5)}h\`).`
    ],
    result: { ipAddrs: `${hex(base, 5)}h–${hex(base + 1, 5)}h`, csAddrs: `${hex(base + 2, 5)}h–${hex(base + 3, 5)}h` }
  };
}

/** Tool 4: Video RAM address & Attribute byte */
export function solveVideoRam(row, col, cols = 80, bgColor = 4, fgColor = 7, blink = false, bright = false) {
  const r = Number(row), c = Number(col), w = Number(cols) === 40 ? 40 : 80;
  if (!Number.isInteger(r) || r < 0 || r > 24) return { ok: false, error: 'Dòng phải là số nguyên từ 0 đến 24.' };
  if (!Number.isInteger(c) || c < 0 || c >= w) return { ok: false, error: `Cột phải là số nguyên từ 0 đến ${w - 1}.` };
  const stt = r * w + c;
  const off = stt * 2;
  const attr = ((blink ? 1 : 0) << 7) | ((bgColor & 7) << 4) | ((bright ? 1 : 0) << 3) | (fgColor & 7);
  return {
    ok: true,
    formula: `\\text{Offset} = (${r} \\times ${w} + ${c}) \\times 2 = ${off}_{10} = ${hex(off, 4)}_h,\\quad \\text{Attr} = ${hex(attr, 2)}_h`,
    steps: [
      `Số thứ tự ký tự (tính từ dòng 0, cột 0): \`STT = ${r} × ${w} + ${c} = ${stt}\`.`,
      `Offset byte mã ASCII: \`${stt} × 2 = ${off} = ${hex(off, 4)}h\` → Logic: **\`B800:${hex(off, 4)}h\`** (vật lý \`B8${hex(off, 4).slice(1)}h\` → chính xác \`${hex(0xB8000 + off, 5)}h\`).`,
      `Offset byte thuộc tính: **\`B800:${hex(off + 1, 4)}h\`** (vật lý \`${hex(0xB8000 + off + 1, 5)}h\`).`,
      `Byte thuộc tính: nhị phân \`${bin(attr, 8)}b\` = **\`${hex(attr, 2)}h\`** (4 bit cao nền = \`${hex(attr >> 4, 1)}h\`, 4 bit thấp chữ = \`${hex(attr & 0xF, 1)}h\`).`
    ],
    result: { charAddr: `B800:${hex(off, 4)}h`, attrAddr: `B800:${hex(off + 1, 4)}h`, attrHex: `${hex(attr, 2)}h`, attrVal: attr }
  };
}

/** Tool 5: 8253 Timer & UART 8250 Baud Divisor */
export function solveTimer8253(clkKhz, outKhz, counter = 0, mode = 3) {
  const fIn = Number(clkKhz), fOut = Number(outKhz);
  if (!(fIn > 0) || !(fOut > 0) || fOut >= fIn) return { ok: false, error: 'Tần số vào phải lớn hơn tần số ra và > 0.' };
  const k = Math.round(fIn / fOut);
  if (k > 65536) return { ok: false, error: `Hệ số chia K = ${k} vượt quá 65536 (16-bit).` };
  const rl = k <= 255 ? 1 : 3; // 01=LSB only, 11=LSB then MSB
  const cw = ((counter & 3) << 6) | (rl << 4) | ((mode & 7) << 1) | 0;
  const cw16 = ((counter & 3) << 6) | (3 << 4) | ((mode & 7) << 1) | 0;
  return {
    ok: true,
    formula: `K = \\frac{${fIn}\\text{ kHz}}{${fOut}\\text{ kHz}} = ${k} = ${hex(k & 0xFFFF, 4)}_h,\\quad \\text{CW} = ${hex(cw, 2)}_h`,
    steps: [
      `Hệ số chia: \`K = ${fIn} kHz / ${fOut} kHz = ${k}\` (HEX: \`${hex(k & 0xFFFF, 4)}h\`, LSB = \`${hex(k & 0xFF, 2)}h\`, MSB = \`${hex((k >> 8) & 0xFF, 2)}h\`).`,
      `Từ điều khiển (Bộ đếm ${counter}, Mode ${mode}, Nhị phân): nạp ${rl === 1 ? 'chỉ LSB' : 'LSB trước–MSB sau'} → \`${bin(cw, 8)}b\` = **\`${hex(cw, 2)}h\`**${rl === 1 ? ` (hoặc nạp đủ 2 byte dùng \`${hex(cw16, 2)}h\`)` : ''}.`
    ],
    result: { k, kHex: hex(k & 0xFFFF, 4) + 'h', cwHex: hex(cw, 2) + 'h' }
  };
}

export function solveUart8250Divisor(xinMhz, baud) {
  const xin = Number(xinMhz) * 1e6, b = Number(baud);
  if (!(xin > 0) || !(b > 0)) return { ok: false, error: 'Tần số Xin và tốc độ baud phải > 0.' };
  const exact = xin / (16 * b);
  const n = Math.round(exact);
  return {
    ok: true,
    formula: `N = \\frac{${xinMhz}\\times 10^6}{16 \\times ${b}} = ${n} = ${hex(n, 4)}_h`,
    steps: [
      `\`N = ${xin.toLocaleString('en-US')} / (16 × ${b}) = ${exact.toFixed(2)}\` → lấy nguyên **\`N = ${n}\`**.`,
      `Đổi sang HEX 16-bit: **\`${hex(n, 4)}h\`** → nạp \`LSB = ${hex(n & 0xFF, 2)}h\` vào \`3F8h\`, \`MSB = ${hex((n >> 8) & 0xFF, 2)}h\` vào \`3F9h\` (khi \`DLAB = 1\`).`
    ],
    result: { n, nHex: hex(n, 4) + 'h', lsb: hex(n & 0xFF, 2) + 'h', msb: hex((n >> 8) & 0xFF, 2) + 'h' }
  };
}

/** Tool 6: 8255A Control Word & 8259A ICW Encoder */
export function solve8255CW(modeA, paIn, pcuIn, modeB, pbIn, pclIn) {
  const cw = (1 << 7) | ((modeA & 3) << 5) | ((paIn ? 1 : 0) << 4) | ((pcuIn ? 1 : 0) << 3) | ((modeB & 1) << 2) | ((pbIn ? 1 : 0) << 1) | (pclIn ? 1 : 0);
  return {
    ok: true,
    formula: `\\text{CW}_{8255} = (${bin(cw, 8)})_2 = ${hex(cw, 2)}_h`,
    steps: [
      `D7=1 (I/O), D6D5=${bin(modeA, 2)} (Nhóm A Mode ${modeA}), D4=${paIn ? 1 : 0} (PA ${paIn ? 'Vào' : 'Ra'}), D3=${pcuIn ? 1 : 0} (PCU ${pcuIn ? 'Vào' : 'Ra'}).`,
      `D2=${modeB} (Nhóm B Mode ${modeB}), D1=${pbIn ? 1 : 0} (PB ${pbIn ? 'Vào' : 'Ra'}), D0=${pclIn ? 1 : 0} (PCL ${pclIn ? 'Vào' : 'Ra'}).`,
      `Kết quả từ điều khiển 8255A: \`${bin(cw, 8)}b\` = **\`${hex(cw, 2)}h\`**.`
    ],
    result: { cwHex: hex(cw, 2) + 'h', cwBin: bin(cw, 8) }
  };
}

export function solve8259ICW(levelTrigger, singleMode, useIcw4, ir0IntHex, sfnm, buffered, masterBuf, aeoi, is8086 = true) {
  const ir0 = parseIntStrict(ir0IntHex, 16);
  if (Number.isNaN(ir0) || ir0 < 0 || ir0 > 0xFF) return { ok: false, error: 'Số hiệu INT cho IR0 phải là HEX 8-bit (VD: 60h).' };
  const icw1 = (1 << 4) | ((levelTrigger ? 1 : 0) << 3) | ((singleMode ? 1 : 0) << 1) | (useIcw4 ? 1 : 0);
  const icw2 = ir0 & 0xF8;
  const icw4 = ((sfnm ? 1 : 0) << 4) | ((buffered ? 1 : 0) << 3) | ((buffered && masterBuf ? 1 : 0) << 2) | ((aeoi ? 1 : 0) << 1) | (is8086 ? 1 : 0);
  return {
    ok: true,
    formula: `\\text{ICW1} = ${hex(icw1, 2)}_h,\\quad \\text{ICW2} = ${hex(icw2, 2)}_h,\\quad \\text{ICW4} = ${hex(icw4, 2)}_h`,
    steps: [
      `\`ICW1\` (cổng chẵn A0=0): \`${bin(icw1, 8)}b\` = **\`${hex(icw1, 2)}h\`** (${levelTrigger ? 'kích mức' : 'kích sườn'}, ${singleMode ? 'đơn' : 'nối tầng'}, ${useIcw4 ? 'có ICW4' : 'không ICW4'}).`,
      `\`ICW2\` (cổng lẻ A0=1): **\`${hex(icw2, 2)}h\`** (IR0 → INT ${hex(icw2, 2)}h, ..., IR7 → INT ${hex(icw2 + 7, 2)}h).`,
      singleMode ? `\`ICW3\`: **Không sử dụng** vì chế độ đơn (SNGL=1).` : `\`ICW3\` (cổng lẻ A0=1): Cần nạp mã chân nối tầng (chủ/tớ).`,
      useIcw4 ? `\`ICW4\` (cổng lẻ A0=1): \`${bin(icw4, 8)}b\` = **\`${hex(icw4, 2)}h\`** (${sfnm ? 'lồng đặc biệt' : 'không lồng'}, ${buffered ? (masterBuf ? 'đệm chủ' : 'đệm tớ') : 'không đệm'}, ${aeoi ? 'Auto EOI' : 'Normal EOI'}, 8086).` : 'Không dùng ICW4.'
    ],
    result: { icw1: hex(icw1, 2) + 'h', icw2: hex(icw2, 2) + 'h', icw4: hex(icw4, 2) + 'h' }
  };
}

/** Tool 7: 8086 Bus Cycle / Wait-State & Bus/AGP Bandwidth */
export function solveBusAndBandwidth(cpuMhz, ramAccNs, busBits, busMhz, transfersPerClk = 1) {
  const f = Number(cpuMhz), tAcc = Number(ramAccNs), wb = Number(busBits), fb = Number(busMhz), mult = Number(transfersPerClk);
  if (!(f > 0) || !(wb > 0) || !(fb > 0) || !(mult > 0)) return { ok: false, error: 'Các tham số tần số và độ rộng phải > 0.' };
  const tClk = 1000 / f;
  const tBus4 = 4 * tClk;
  const tAvail = 2.5 * tClk; // Thời gian truy cập hiệu dụng xấp xỉ từ cuối T1 tới đầu T4
  const waitStates = tAcc > tAvail ? Math.ceil((tAcc - tAvail) / tClk) : 0;
  const bwMBs = (wb / 8) * fb * mult;
  return {
    ok: true,
    formula: `T_{\\text{bus}} = 4 \\times \\frac{1000}{${f}} = ${tBus4.toFixed(1)}\\text{ ns},\\quad \\text{BW} = \\frac{${wb}}{8} \\times ${fb} \\times ${mult} = ${bwMBs.toFixed(1)}\\text{ MB/s}`,
    steps: [
      `Chu kỳ đồng hồ CPU: \`T_CLK = 1000 / ${f} MHz = ${tClk.toFixed(1)} ns\`.`,
      `Chu kỳ bus 8086 chuẩn (4T): \`T_bus = 4 × ${tClk.toFixed(1)} = ${tBus4.toFixed(1)} ns\`.`,
      tAcc > 0
        ? `Kiểm tra RAM \`t_acc = ${tAcc} ns\` (thời gian hiệu dụng 4T ≈ \`2.5T = ${tAvail.toFixed(1)} ns\`): ${waitStates === 0 ? '**Không cần chèn trạng thái chờ `TW`**.' : `Cần chèn ít nhất **${waitStates} trạng thái chờ \`TW\`** (tổng = \`${((4 + waitStates) * tClk).toFixed(1)} ns\`).`}`
        : 'Không kiểm tra Wait-state.',
      `Dải thông Bus (${wb}-bit = ${wb / 8} B, ${fb} MHz, hệ số ${mult}×): **\`${bwMBs.toFixed(2)} MB/s\`** (\`${(bwMBs * 8).toFixed(1)} Mbps\`).`
    ],
    result: { tClk, tBus4, waitStates, bwMBs }
  };
}

/** Tool 8: Memory Chip Decoding */
export function solveMemoryDecode(startHex, endHex, chipSizeKB, totalAddrBits = 20) {
  const s = parseIntStrict(startHex, 16), e = parseIntStrict(endHex, 16), cs = Number(chipSizeKB), nAddr = Number(totalAddrBits);
  if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return { ok: false, error: 'Dải địa chỉ không hợp lệ (End phải > Start).' };
  if (!(cs > 0) || (cs & (cs - 1)) !== 0) return { ok: false, error: 'Dung lượng 1 chip (KB) phải là lũy thừa của 2 (VD: 4, 8, 16, 32, 64).' };
  const totalBytes = e - s + 1;
  const totalKB = totalBytes / 1024;
  const numChips = totalKB / cs;
  const innerBits = Math.round(Math.log2(cs * 1024));
  const selectBits = nAddr - innerBits;
  const levels74138 = Math.max(1, Math.ceil(selectBits / 3));
  return {
    ok: true,
    formula: `N_{\\text{chip}} = \\frac{${totalKB}\\text{ KB}}{${cs}\\text{ KB}} = ${numChips},\\quad A_0\\text{–}A_{${innerBits - 1}} \\text{ (trong chip)},\\quad A_{${innerBits}}\\text{–}A_{${nAddr - 1}} \\text{ (chọn chip)}`,
    steps: [
      `Dung lượng vùng nhớ \`${hex(s, 5)}h–${hex(e, 5)}h\`: \`${totalBytes.toLocaleString('en-US')} byte = ${totalKB} KB\`.`,
      `Số vi mạch nhớ (${cs} KB = ${cs}K×8 bit): \`${totalKB} / ${cs} = ${numChips}\` vi mạch.`,
      `Số bit chọn ngăn nhớ bên trong chip: \`log2(${cs * 1024}) = ${innerBits} bit\` (**\`A0–A${innerBits - 1}\`**).`,
      `Số bit giải mã chọn vi mạch nhớ: \`${nAddr} - ${innerBits} = ${selectBits} bit\` (**\`A${innerBits}–A${nAddr - 1}\`**) — giải mã 2 cấp theo đoạn 64KB (hoặc ${levels74138} cấp nếu dùng thuần 74LS138 3→8).`
    ],
    result: { totalKB, numChips, innerBits, selectBits }
  };
}
