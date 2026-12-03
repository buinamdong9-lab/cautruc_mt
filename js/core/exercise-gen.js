/**
 * Deterministic-rule random problem generator & answer checker for the 8 core exam problem types.
 * Runs 100% client-side in pure JavaScript (no AI API required).
 */

const rnd = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const hex = (n, p = 2) => (n >>> 0).toString(16).toUpperCase().padStart(p, '0');
const bin = (n, p = 8) => (n >>> 0).toString(2).padStart(p, '0');

export function normalizeAnswer(str) {
  return String(str ?? '').trim().toUpperCase().replace(/\s+/g, '').replace(/^0X/, '');
}

export function checkAnswer(userStr, problem) {
  const u = normalizeAnswer(userStr);
  if (!u) return false;
  const accepted = (problem.accept || [problem.answer]).map(normalizeAnswer);
  if (accepted.includes(u)) return true;
  // Also allow matching without trailing 'H'
  const uNoH = u.replace(/H$/, '');
  return accepted.some(a => a.replace(/H$/, '') === uNoH);
}

export function generateRandomProblem(type) {
  const uid = `GEN-${type.toUpperCase()}-${Date.now().toString(36)}`;
  switch (type) {
    case 'addr': {
      const seg = rnd(0x0500, 0x8F00);
      const off = rnd(0x0100, 0x3FFF);
      const pa = ((seg << 4) + off) & 0xFFFFF;
      const ans = hex(pa, 5) + 'h';
      return {
        id: uid,
        prompt: `Cho \`CS = ${hex(seg, 4)}h\`, \`IP = ${hex(off, 4)}h\`. Tính địa chỉ vật lý 20-bit (dạng HEX 5 chữ số, VD: ${ans}):`,
        answer: ans,
        accept: [ans, hex(pa, 5)],
        hint: `Dịch trái ${hex(seg, 4)}h đi 4 bit thành ${hex(seg << 4, 5)}h rồi cộng ${hex(off, 4)}h trong hệ 16.`,
        steps: [
          `Dịch trái Segment 4 bit: \`${hex(seg, 4)}h × 10h = ${hex(seg << 4, 5)}h\`.`,
          `Cộng Offset: \`${hex(seg << 4, 5)}h + ${hex(off, 4)}h = ${ans}\`.`
        ]
      };
    }

    case 'flags': {
      const a = rnd(0x10, 0xF0);
      const b = rnd(0x10, 0xF0);
      const sum = a + b;
      const res = sum & 0xFF;
      const cf = sum > 0xFF ? 1 : 0;
      const af = ((a & 0xF) + (b & 0xF)) > 0xF ? 1 : 0;
      const zf = res === 0 ? 1 : 0;
      const sf = (res >> 7) & 1;
      const ones = bin(res, 8).split('').filter(c => c === '1').length;
      const pf = ones % 2 === 0 ? 1 : 0;
      const sa = (a >> 7) & 1, sb = (b >> 7) & 1;
      const of = (sa === sb && sa !== sf) ? 1 : 0;
      const ans = `${cf}${pf}${af}${zf}${sf}${of}`;
      return {
        id: uid,
        prompt: `Sau khi thực hiện \`MOV AL, ${hex(a, 2)}h\` rồi \`ADD AL, ${hex(b, 2)}h\`, nhập 6 bit cờ theo đúng thứ tự \`CF,PF,AF,ZF,SF,OF\` (6 chữ số liền nhau, VD: 101001):`,
        answer: ans,
        accept: [ans, `${cf},${pf},${af},${zf},${sf},${of}`],
        hint: `Đổi ${hex(a, 2)}h = ${bin(a, 8)}b và ${hex(b, 2)}h = ${bin(b, 8)}b, cộng nhị phân 8-bit được AL = ${hex(res, 2)}h.`,
        steps: [
          `\`${hex(a, 2)}h = ${bin(a, 8)}b\`, \`${hex(b, 2)}h = ${bin(b, 8)}b\`.`,
          `Cộng 8-bit: tổng = \`${hex(sum, 3)}h\` → \`AL = ${hex(res, 2)}h = ${bin(res, 8)}b\`.`,
          `\`CF=${cf}\`, \`PF=${pf}\` (${ones} bit 1), \`AF=${af}\`, \`ZF=${zf}\`, \`SF=${sf}\`, \`OF=${of}\` → **\`${ans}\`**.`
        ]
      };
    }

    case 'ivt': {
      const n = rnd(0x08, 0x7F);
      const base = n * 4;
      const askCS = Math.random() < 0.5;
      const target = askCS ? base + 2 : base;
      const ans = hex(target, 5) + 'h';
      return {
        id: uid,
        prompt: `Xác định địa chỉ vật lý bắt đầu (HEX, VD: 000D8h) của 2 byte chứa **${askCS ? 'địa chỉ đoạn CS' : 'địa chỉ độ lệch IP'}** cho \`INT ${hex(n, 2)}h\`:`,
        answer: ans,
        accept: [ans, hex(target, 5), hex(target, 4) + 'h', hex(target, 4), hex(target, 1) + 'h', hex(target, 1)],
        hint: `Lấy ${hex(n, 2)}h (= ${n}) nhân 4 ra địa chỉ IP (${hex(base, 4)}h)${askCS ? ', rồi cộng thêm 2 để ra CS' : ''}.`,
        steps: [
          `\`${hex(n, 2)}h = ${n}\` → địa chỉ bắt đầu trong IVT = \`${n} × 4 = ${base} = ${hex(base, 4)}h\`.`,
          `IP nằm ở \`${hex(base, 5)}h–${hex(base + 1, 5)}h\`; CS nằm ở \`${hex(base + 2, 5)}h–${hex(base + 3, 5)}h\`.`,
          `Đáp án: **\`${ans}\`**.`
        ]
      };
    }

    case 'vram': {
      const row = rnd(1, 24), col = rnd(0, 79);
      const stt = row * 80 + col;
      const off = stt * 2;
      const ans = `B800:${hex(off, 4)}`;
      return {
        id: uid,
        prompt: `Màn hình chế độ văn bản \`80×25\` (\`B8000h\`). Tìm địa chỉ logic (\`B800:xxxx\`) của byte mã ASCII tại **dòng ${row}, cột ${col}** (đánh số từ 0):`,
        answer: ans,
        accept: [ans, ans + 'H', `B800:${hex(off, 1)}`, `B800:${hex(off, 1)}H`],
        hint: `Tính (${row} × 80 + ${col}) × 2 = ${off}, sau đó đổi sang HEX 4 chữ số.`,
        steps: [
          `\`STT = ${row} × 80 + ${col} = ${stt}\`.`,
          `\`Offset = ${stt} × 2 = ${off} = ${hex(off, 4)}h\`.`,
          `Byte ký tự tại **\`${ans}h\`**, byte thuộc tính tại \`B800:${hex(off + 1, 4)}h\`.`
        ]
      };
    }

    case 'bus': {
      const f = pick([4, 5, 8, 10, 16, 20]);
      const tClk = 1000 / f;
      const tBus = 4 * tClk;
      const ans = String(tBus);
      return {
        id: uid,
        prompt: `CPU 8086 chạy ở tần số \`f = ${f} MHz\`. Tính thời gian (đơn vị \`ns\`, chỉ nhập số) của một chu kỳ bus đọc/ghi chuẩn (4T, không có \`TW\`):`,
        answer: ans,
        accept: [ans, ans + 'NS'],
        hint: `T_CLK = 1000 / ${f} = ${tClk} ns; nhân 4 để ra thời gian chu kỳ bus 4T.`,
        steps: [
          `\`T_CLK = 1000 / ${f} MHz = ${tClk} ns\`.`,
          `\`T_bus = 4 × ${tClk} = ${tBus} ns\`.`
        ]
      };
    }

    case 'mem': {
      const totalKB = pick([64, 128, 256, 512, 640]);
      const chipKB = pick([4, 8, 16, 32]);
      const n = totalKB / chipKB;
      const ans = String(n);
      return {
        id: uid,
        prompt: `Một vùng bộ nhớ dung lượng \`${totalKB} KB\` được ghép từ các vi mạch nhớ tổ chức \`${chipKB}×8 kbits\` (\`${chipKB} KB\`). Cần bao nhiêu vi mạch nhớ?`,
        answer: ans,
        accept: [ans, ans + 'CHIP'],
        hint: `Mỗi chip ${chipKB}×8 kbits có dung lượng ${chipKB} KB. Lấy tổng dung lượng chia cho ${chipKB} KB.`,
        steps: [
          `Dung lượng 1 chip \`${chipKB}K × 8 bit = ${chipKB} KB\`.`,
          `Số vi mạch nhớ = \`${totalKB} KB / ${chipKB} KB = ${n}\` vi mạch.`
        ]
      };
    }

    case 'chips': {
      if (Math.random() < 0.5) {
        const pa = rnd(0, 1), pb = rnd(0, 1), pcu = rnd(0, 1), pcl = rnd(0, 1);
        const cw = 0x80 | (pa << 4) | (pcu << 3) | (pb << 1) | pcl;
        const ans = hex(cw, 2) + 'h';
        return {
          id: uid,
          prompt: `Tìm từ điều khiển 8255A (HEX 2 chữ số) cho Mode 0: PA=${pa ? 'Vào' : 'Ra'}, PB=${pb ? 'Vào' : 'Ra'}, PCU=${pcu ? 'Vào' : 'Ra'}, PCL=${pcl ? 'Vào' : 'Ra'}:`,
          answer: ans,
          accept: [ans, hex(cw, 2)],
          hint: `Nhớ 1=Vào, 0=Ra. Khuôn dạng: [1 | 00 | PA | PCU | 0 | PB | PCL].`,
          steps: [
            `Ghép 8 bit: \`1 0 0 ${pa} ${pcu} 0 ${pb} ${pcl}\` = \`${bin(cw, 8)}b\`.`,
            `Đổi sang HEX: **\`${ans}\`**.`
          ]
        };
      } else {
        const baud = pick([300, 600, 1200, 2400, 4800, 9600, 19200]);
        const n = Math.round(1843200 / (16 * baud));
        const ans = hex(n, 4) + 'h';
        return {
          id: uid,
          prompt: `UART 8250 có \`Xin = 1.8432 MHz\`. Tính hệ số chia \`N\` (dạng HEX, VD: 000Ch) cho tốc độ truyền \`${baud} bps\`:`,
          answer: ans,
          accept: [ans, hex(n, 4), hex(n, 2) + 'h', hex(n, 2), String(n)],
          hint: `N = 1,843,200 / (16 × ${baud}) = 115,200 / ${baud} = ${n}.`,
          steps: [
            `\`N = 115,200 / ${baud} = ${n}\`.`,
            `Đổi sang HEX: **\`${ans}\`** (\`LSB = ${hex(n & 0xFF, 2)}h\`, \`MSB = ${hex(n >> 8, 2)}h\`).`
          ]
        };
      }
    }

    case 'uart': {
      const ch = pick(['A', 'B', 'C', 'a', 'b', 'H', 'K', 'M']);
      const code = ch.charCodeAt(0) & 0x7F;
      const stop = pick([1, 2]);
      const parityMode = pick(['even', 'odd']);
      const ones = bin(code, 7).split('').filter(c => c === '1').length;
      const pBit = parityMode === 'even' ? (ones % 2) : (1 - (ones % 2));
      const total = 1 + 7 + 1 + stop;
      const ans = `${total},${pBit}`;
      return {
        id: uid,
        prompt: `Truyền ký tự \`'${ch}'\` (\`${hex(code, 2)}h\`) khung \`7 bit data, Parity ${parityMode === 'even' ? 'chẵn' : 'lẻ'}, ${stop} bit dừng\`. Nhập \`tổng số bit khung, giá trị bit Parity\` (VD: 10,1):`,
        answer: ans,
        accept: [ans, `${total}, ${pBit}`, `${total} ${pBit}`],
        hint: `1 Start + 7 Data + 1 Parity + ${stop} Stop = ${total}; ${hex(code, 2)}h = ${bin(code, 7)}b có ${ones} bit 1.`,
        steps: [
          `Tổng số bit khung = \`1 + 7 + 1 + ${stop} = ${total} bit\`.`,
          `\`'${ch}' = ${hex(code, 2)}h = ${bin(code, 7)}b\` có \`${ones}\` bit \`1\` → với Parity ${parityMode === 'even' ? 'chẵn' : 'lẻ'}, \`P = ${pBit}\`.`,
          `Đáp án: **\`${ans}\`**.`
        ]
      };
    }

    default:
      return generateRandomProblem('addr');
  }
}
