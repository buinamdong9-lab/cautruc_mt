/**
 * Pure-JS 74LS138 (3-to-8 Decoder) & PC/XT I/O Port Address Decoding Engine.
 * Faithful to:
 *  - 9.IO_8255 s1 - Time.pdf (Slide 23, 27, 59 Hình 4.16)
 *  - 10_Dinhthoi_8253 - Time.pdf (Slide 14-15, 37-38 Hình 13.4)
 *  - 11.ngat8259 - Time.pdf (Slide 44-45, 51-52 Hình 11-8)
 *  - 5-6.bonho.pdf (Slide 29-31)
 */

const hex = (n, p = 2) => (n >>> 0).toString(16).toUpperCase().padStart(p, '0');
const bin = (n, p = 8) => (n >>> 0).toString(2).padStart(p, '0');

/**
 * Evaluate standard 74LS138 truth table:
 * Enabled iff G1 === 1 && G2A === 0 && G2B === 0.
 * Output Yk (k = 4*C + 2*B + A) goes LOW (0); all other outputs stay HIGH (1).
 */
export function eval74LS138({ G1, G2A, G2B, C, B, A }) {
  const enabled = Boolean(G1) && !G2A && !G2B;
  const selectIndex = ((C ? 1 : 0) << 2) | ((B ? 1 : 0) << 1) | (A ? 1 : 0);
  const outputs = Array.from({ length: 8 }, (_, i) => (enabled && i === selectIndex ? 0 : 1));
  return {
    enabled,
    selectIndex: enabled ? selectIndex : -1,
    activeY: enabled ? `Y${selectIndex}` : null,
    outputs
  };
}

/**
 * Simulate IBM PC/XT I/O address decoder using 74LS138 (A0..A9 + AEN):
 *   - G1  = !AEN (in PC/XT, AEN=0 when CPU owns bus -> /AEN=1 enables G1; AEN=1 during DMA -> disables I/O ports)
 *   - /G2A = A8  (must be 0)
 *   - /G2B = A9  (must be 0)
 *   - C = A7, B = A6, A = A5
 *   - Y0 (000): 00h-1Fh -> DMA 8237 (A3..A0)
 *   - Y1 (001): 20h-3Fh -> PIC 8259A (A0: 20h=ICW1/OCW2/OCW3, 21h=ICW2-4/OCW1)
 *   - Y2 (010): 40h-5Fh -> PIT 8253  (A1A0: 40h=C0, 41h=C1, 42h=C2, 43h=CW)
 *   - Y3 (011): 60h-7Fh -> PPI 8255A (A1A0: 60h=PA, 61h=PB, 62h=PC, 63h=CW)
 */
export function evalPcXtIoDecoder(addr10, aen = 0) {
  const addr = addr10 & 0x3FF;
  const bit = i => (addr >> i) & 1;
  const G1 = aen ? 0 : 1; // /AEN -> G1
  const G2A = bit(8);
  const G2B = bit(9);
  const C = bit(7), B = bit(6), A = bit(5);
  const dec = eval74LS138({ G1, G2A, G2B, C, B, A });

  const a1 = bit(1), a0 = bit(0);
  const a1a0 = (a1 << 1) | a0;
  let selectedChip = null;
  let selectedRegister = 'Không có vi mạch I/O chính nào được chọn';

  if (dec.enabled) {
    if (dec.selectIndex === 0) {
      selectedChip = 'DMA 8237';
      selectedRegister = `Thanh ghi DMA nội bộ (offset ${(addr & 0x0F).toString(16).toUpperCase()}h)`;
    } else if (dec.selectIndex === 1) {
      selectedChip = 'PIC 8259A';
      selectedRegister = a0 === 0
        ? 'Cổng chẵn (A0=0, 20h): ICW1 / OCW2 / OCW3'
        : 'Cổng lẻ (A0=1, 21h): ICW2 / ICW3 / ICW4 / OCW1';
    } else if (dec.selectIndex === 2) {
      selectedChip = 'PIT 8253';
      const regs = [
        'Bộ đếm 0 (A1A0=00, 40h — Đồng hồ 18.2Hz → IRQ0)',
        'Bộ đếm 1 (A1A0=01, 41h — Làm tươi DRAM → DMA0)',
        'Bộ đếm 2 (A1A0=10, 42h — Xung vuông ra Loa PC)',
        'Thanh ghi từ điều khiển (A1A0=11, 43h — Chỉ ghi)'
      ];
      selectedRegister = regs[a1a0];
    } else if (dec.selectIndex === 3) {
      selectedChip = 'PPI 8255A';
      const regs = [
        'Cổng PA (A1A0=00, 60h — Dữ liệu bàn phím / công tắc)',
        'Cổng PB (A1A0=01, 61h — Điều khiển loa PB0/PB1, RAM parity)',
        'Cổng PC (A1A0=10, 62h — Trạng thái lỗi RAM/IO, Timer2 out)',
        'Thanh ghi từ điều khiển (A1A0=11, 63h — Khởi tạo PC/XT = 99h)'
      ];
      selectedRegister = regs[a1a0];
    } else {
      selectedChip = `Kênh dự phòng /Y${dec.selectIndex}`;
      selectedRegister = `Vùng cổng ${hex(dec.selectIndex * 0x20, 2)}h–${hex(dec.selectIndex * 0x20 + 0x1F, 2)}h (NMI/DMA Page/Mở rộng)`;
    }
  } else {
    selectedRegister = aen
      ? 'AEN = 1 (DMA đang chiếm bus) → 74LS138 bị khóa, CPU không truy cập cổng I/O.'
      : 'A9 hoặc A8 khác 0 → /G2A hoặc /G2B = 1 nên 74LS138 không kích hoạt (/Y0../Y7 đều = 1).';
  }

  return {
    addr,
    addrHex: hex(addr, 3) + 'h',
    addrBin: bin(addr, 10),
    bits: Array.from({ length: 10 }, (_, i) => bit(i)), // bits[0]=A0 .. bits[9]=A9
    aen: aen ? 1 : 0,
    pins: { G1, G2A, G2B, C, B, A },
    decoder: dec,
    selectedChip,
    selectedRegister
  };
}

export const DECODER_SLIDE_PRESETS = {
  pcxt_8255: { name: 'Slide 8255 (tr.59): PC/XT 8255A → 60h–63h (Y3)', chip: '8255', csBits: '011000', baseAddr: 0x60, note: 'A7A6A5 = 011 chọn /Y3 của 74LS138; A4–A2 bỏ trống (thường = 0) → 60h, 61h, 62h, 63h.' },
  pcxt_8253: { name: 'Slide 8253 (tr.38) & P3-11: 8253 → 40h–43h (Y2)', chip: '8253', csBits: '010000', baseAddr: 0x40, note: 'A7–A2 = 010000 (Y2 trên PC/XT) → Bộ đếm 0: 40h, Bộ đếm 1: 41h, Bộ đếm 2: 42h, ĐK: 43h.' },
  pcxt_8259: { name: 'Slide 8259 (tr.52) & P3-18: 8259A → 20h, 21h (Y1)', chip: '8259', csBits: '0010000', baseAddr: 0x20, note: 'A7A6A5 = 001 chọn /Y1 của 74LS138; A0 nối A0 của 8259A → 20h (ICW1), 21h (ICW2–4, OCW1).' },
  slide_8255_ex1: { name: 'Slide 8255 Ví dụ 1 (tr.23): A7–A2 = 001010 → 28h–2Bh', chip: '8255', csBits: '001010', baseAddr: 0x28, note: 'CS kích hoạt khi A7–A2 = 001010 → PA=28h, PB=29h, PC=2Ah, ĐK=2Bh.' },
  slide_8255_ex2: { name: 'Slide 8255 Ví dụ 2 (tr.27): A7–A2 = 011111 → 7Ch–7Fh', chip: '8255', csBits: '011111', baseAddr: 0x7C, note: 'CS kích hoạt khi A7–A2 = 011111 → PA=7Ch, PB=7Dh, PC=7Eh, ĐK=7Fh.' },
  slide_8253_ex: { name: 'Slide 8253 Ví dụ (tr.14–15): A7–A2 = 100101 → 94h–97h', chip: '8253', csBits: '100101', baseAddr: 0x94, note: 'CS kích hoạt khi A7–A2 = 100101 → C0=94h, C1=95h, C2=96h, ĐK=97h.' },
  slide_8259_ex8: { name: 'Slide 8259 Ví dụ 8 (tr.44–45): A7–A1 = 0101010 → 54h, 55h', chip: '8259', csBits: '0101010', baseAddr: 0x54, note: 'CS kích hoạt khi A7–A1 = 0101010 → 54h (ICW1), 55h (ICW2, ICW3, ICW4).' }
};

/**
 * Calculate exact port address table from high address bits activating /CS.
 * chip: '8255' | '8253' (expects 6-bit A7..A2, or up to 14-bit A15..A2)
 *       '8259' (expects 7-bit A7..A1, or up to 15-bit A15..A1)
 */
export function solvePortDecoding(chipType, csBitsStr) {
  const cleaned = String(csBitsStr ?? '').trim().replace(/[\s._-]/g, '');
  if (!/^[01]+$/.test(cleaned)) {
    return { ok: false, error: 'Chuỗi bit kích hoạt /CS chỉ được chứa ký tự 0 và 1 (VD: 010000 hoặc 0101010).' };
  }
  const is8259 = chipType === '8259';
  const lowCount = is8259 ? 1 : 2; // 8259 uses A0; 8255/8253 use A1, A0
  if (cleaned.length < (is8259 ? 7 : 6) || cleaned.length > (16 - lowCount)) {
    return {
      ok: false,
      error: is8259
        ? 'Với 8259A, hãy nhập từ 7 đến 15 bit địa chỉ cao (A7–A1 cho địa chỉ 8-bit, hoặc A15–A1 cho 16-bit).'
        : 'Với 8255A / 8253, hãy nhập từ 6 đến 14 bit địa chỉ cao (A7–A2 cho địa chỉ 8-bit, hoặc A15–A2 cho 16-bit).'
    };
  }

  const highVal = parseInt(cleaned, 2);
  const totalBits = cleaned.length + lowCount;
  const hexPad = totalBits <= 8 ? 2 : 4;
  const labels = is8259
    ? ['ICW1 / OCW2 / OCW3 (A0 = 0)', 'ICW2 / ICW3 / ICW4 / OCW1 (A0 = 1)']
    : chipType === '8255'
      ? ['Cổng PA (A1A0 = 00)', 'Cổng PB (A1A0 = 01)', 'Cổng PC (A1A0 = 10)', 'Thanh ghi từ điều khiển (A1A0 = 11)']
      : ['Bộ đếm 0 (A1A0 = 00)', 'Bộ đếm 1 (A1A0 = 01)', 'Bộ đếm 2 (A1A0 = 10)', 'Thanh ghi từ điều khiển (A1A0 = 11)'];

  const rows = labels.map((name, idx) => {
    const portVal = (highVal << lowCount) | idx;
    const lowBin = idx.toString(2).padStart(lowCount, '0');
    return {
      csBits: cleaned,
      lowBits: lowBin,
      fullBin: `${cleaned}${lowBin}`,
      portVal,
      portHex: hex(portVal, hexPad) + 'h',
      name
    };
  });

  const bitRange = `A${totalBits - 1}–A${lowCount}`;
  return {
    ok: true,
    chipType,
    bitRange,
    lowRange: is8259 ? 'A0' : 'A1, A0',
    rows,
    formula: `${bitRange} = ${cleaned}_2,\\; ${is8259 ? 'A_0 \\in \\{0,1\\}' : 'A_1A_0 \\in \\{00,01,10,11\\}'} \\Rightarrow ${rows.map(r => r.portHex.replace('h', '_h')).join(',\\; ')}`
  };
}
