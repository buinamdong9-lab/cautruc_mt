/**
 * Educational Intel 8086 CPU Simulator Engine (pure JavaScript, no DOM).
 * Supports 16/8-bit registers, Segment:Offset 20-bit Little-Endian memory, Stack (SS:SP),
 * DB/DW/EQU symbolic variables, accurate 9 flags, MUL/IMUL/DIV/IDIV, SHL/SHR/SAR/ROL/ROR/RCL/RCR,
 * conditional jumps (signed & unsigned), virtual I/O chip annotations (8255/8253/8259/8250), and INT 10h/20h/21h.
 */

export const SIM8086_PRESETS = {
  // === 1. Code tính toán trong Slide bài giảng & EMU8086 ===
  slide_add_basic: {
    group: 'Code tính toán trong Slide bài giảng',
    name: 'Slide 05 (tr.5, 14): Cộng AH=12h, AL=23h & đọc ô nhớ [SI]',
    initRegs: { CS: 0x0700, DS: 0x0700, SS: 0x0700, ES: 0x0700, IP: 0x0100, SP: 0xFFFE },
    code: `; Slide 05_Lap trinh hop ngu (trang 5 & 14)
ORG 100h
MOV AH, 12h       ; Gan AH = 12h
MOV AL, 23h       ; Gan AL = 23h
ADD AL, AH        ; AL = 23h + 12h = 35h
MOV SI, 0200h     ; Tro SI toi o nho 0200h
MOV BYTE PTR [SI], 5Ah
MOV BL, [SI]      ; Doc o nho [SI] vao BL
INT 20h           ; Ket thuc chuong trinh .COM`
  },
  emu_flags_1_1: {
    group: 'Code tính toán trong Slide bài giảng',
    name: 'EMU8086 (Bài 1.1–1.2, tr.7–9): Cộng 49h+8Ah, FFh+01h, 99h+7Ch kiểm tra cờ',
    initRegs: { CS: 0x0700, DS: 0x0700, SS: 0x0700, ES: 0x0700, IP: 0x0100, SP: 0xFFFE },
    code: `; Huong dan EMUx86 (Bai 1.1 & 1.2 - trang 7-9): Quan sat 6 co sau moi lenh ADD
MOV AL, 49h
ADD AL, 8Ah       ; 49h + 8Ah = D3h (SF=1, CF=0, OF=0, AF=1)
MOV BL, 0FFh
ADD BL, 01h       ; FFh + 01h = 00h (CF=1, ZF=1, PF=1, AF=1, OF=0)
MOV CL, 99h
ADD CL, 7Ch       ; 99h(-103) + 7Ch(+124) = 15h (CF=1, AF=1, OF=0)
MOV AH, 4Ch
INT 21h`
  },
  emu_mul_div: {
    group: 'Code tính toán trong Slide bài giảng',
    name: 'EMU8086 (Bài 1.3–1.4, tr.9): Phép nhân MUL (8/16-bit) & Phép chia DIV',
    initRegs: { CS: 0x0700, DS: 0x0700, SS: 0x0700, ES: 0x0700, IP: 0x0100, SP: 0xFFFE },
    code: `; Huong dan EMUx86 (Bai 1.3 & 1.4 - trang 9): MUL va DIV
; 1. Nhan 8-bit: AL * BL -> AX (15h * 41h = 0555h = 1365)
MOV AL, 15h
MOV BL, 41h
MUL BL            ; Ket qua: AX = 0555h (CF=1, OF=1 vi AH != 0)

; 2. Nhan 16-bit: AX * BX -> DX:AX (0154h * 289Ah = 0035:EC88h)
MOV AX, 0154h
MOV BX, 289Ah
MUL BX            ; Ket qua: DX = 0035h, AX = EC88h

; 3. Chia 16-bit cho 8-bit: AX / BL -> AL=thuong, AH=du (5623h / 14h -> nham tran -> chia 16-bit)
MOV DX, 0000h
MOV AX, 5623h
MOV CX, 0014h
DIV CX            ; Ket qua: AX = 044Eh (thuong=1102), DX = 000Bh (du=11)
HLT`
  },
  emu_shift_rotate: {
    group: 'Code tính toán trong Slide bài giảng',
    name: 'EMU8086 (Bài 1.5–1.10, tr.9): Dịch & Quay bit (SHL, SHR, ROL, ROR, RCL, RCR)',
    initRegs: { CS: 0x0700, DS: 0x0700, SS: 0x0700, ES: 0x0700, IP: 0x0100, SP: 0xFFFE },
    code: `; Huong dan EMUx86 (Bai 1.5 -> 1.10): Dich/Quay bit gia tri 25h (0010 0101b)
MOV AL, 25h
SHL AL, 1         ; Dich trai 1 bit -> 4Ah (0100 1010b)
MOV CL, 2
SHL AL, CL        ; Dich trai them 2 bit -> 28h (CF=1)

MOV BL, 25h
MOV CL, 3
ROL BL, CL        ; Quay trai 3 bit -> 29h

MOV DL, 25h
SHR DL, 1         ; Dich phai 1 bit -> 12h (CF=1)
ROR DL, 1         ; Quay phai 1 bit -> 09h
STC               ; Dat CF = 1
RCL DL, 1         ; Quay trai qua co CF -> 13h
RCR DL, 1         ; Quay phai qua co CF -> 09h (CF=1)
HLT`
  },
  slide_if_else: {
    group: 'Code tính toán trong Slide bài giảng',
    name: 'Slide 05 (tr.48): Rẽ nhánh IF AL <= BL (CMP, JNLE) & In ký tự',
    initRegs: { CS: 0x0700, DS: 0x0700, SS: 0x0700, ES: 0x0700, IP: 0x0100, SP: 0xFFFE },
    code: `; Slide 05_Lap trinh hop ngu (trang 48): IF AL <= BL THEN in AL ELSE in BL
MOV AL, 'A'       ; 41h
MOV BL, 'Z'       ; 5Ah
MOV AH, 02h       ; Ham INT 21h/02h in ky tu trong DL
CMP AL, BL        ; So sanh co dau AL voi BL
JNLE NHANH_ELSE   ; Nhay neu AL > BL
MOV DL, AL        ; AL <= BL -> chon 'A'
JMP KET_THUC_IF
NHANH_ELSE:
MOV DL, BL        ; AL > BL -> chon 'Z'
KET_THUC_IF:
INT 21h           ; In ket qua ra man hinh Console
MOV AH, 4Ch
INT 21h`
  },
  slide_copy_str: {
    group: 'Code tính toán trong Slide bài giảng',
    name: 'Slide 05 (tr.58): Copy chuỗi "Khoa KTDK HVKTQS" dùng LEA SI/DI & LOOP',
    initRegs: { CS: 0x0700, DS: 0x0700, SS: 0x0700, ES: 0x0700, IP: 0x0100, SP: 0xFFFE },
    code: `; Slide 05_Lap trinh hop ngu (trang 58): Copy chuoi Xau1 -> Xau2 va in ra Console
Xau1 DB 'Khoa KTDK HVKTQS$'
Xau2 DB 18 DUP(0)

LEA SI, Xau1      ; SI tro dau Xau1
LEA DI, Xau2      ; DI tro dau Xau2
MOV CX, 17        ; 16 ky tu + '$'
LAP_COPY:
MOV AL, [SI]      ; Doc tung ky tu tu Xau1
MOV [DI], AL      ; Ghi sang Xau2
INC SI
INC DI
LOOP LAP_COPY

MOV AH, 09h       ; In Xau2 vua copy ra Console
LEA DX, Xau2
INT 21h
INT 20h`
  },
  slide_loop_dec: {
    group: 'Code tính toán trong Slide bài giảng',
    name: 'Slide 05 (tr.8): Vòng lặp CX=5, BX=100, DEC BX, LOOP BACK',
    initRegs: { CS: 0x0700, DS: 0x0700, SS: 0x0700, ES: 0x0700, IP: 0x0100, SP: 0xFFFE },
    code: `; Slide 05_Lap trinh hop ngu (trang 8)
MOV CX, 5         ; Gan so lan lap CX = 5
MOV BX, 100       ; Gan BX = 100 (0064h)
BACK:
DEC BX            ; Giam BX di 1
NOP               ; Khong thao tac
LOOP BACK         ; Giam CX, lap den khi CX = 0 -> BX = 95 (005Fh)
HLT`
  },
  // === 2. Code vi mạch & Đề cương ===
  p1_q10: {
    group: 'Đề cương Phần 1 & 2',
    name: 'Đề cương P1-10: MOV AL, 056h / ADD AL, 0AAh (Tính 6 cờ)',
    initRegs: { CS: 0x0700, DS: 0x0700, SS: 0x0700, ES: 0x0700, IP: 0x0100, SP: 0xFFFE, AX: 0 },
    code: `; De cuong Phan 1 - Cau 10: Quan sat 6 co sau ADD AL, 0AAh
MOV AL, 056h
ADD AL, 0AAh      ; AL=00h -> CF=1, PF=1, AF=1, ZF=1, SF=0, OF=0
HLT`
  },
  p1_q6: {
    group: 'Đề cương Phần 1 & 2',
    name: 'Đề cương P1-06: MOV [DI], AL tại DS=127Ch, DI=0000h (PA=127C0h)',
    initRegs: { CS: 0x127C, DS: 0x127C, SS: 0x127C, ES: 0x127C, IP: 0x0100, SP: 0xFFEE, DI: 0x0000, AX: 0x005A },
    code: `; De cuong Phan 1 - Cau 6: Ghi AL vao DS:DI = 127Ch:0000h (PA = 127C0h)
MOV AL, 5Ah
MOV [DI], AL
MOV BL, [DI]
HLT`
  },
  com_stack: {
    group: 'Đề cương Phần 1 & 2',
    name: 'Đề cương P1-08 & P2-08: Stack PUSH/POP (.COM 0700h, Little-Endian)',
    initRegs: { CS: 0x0700, DS: 0x0700, SS: 0x0700, ES: 0x0700, IP: 0x0100, SP: 0xFFFE },
    code: `; Quan sat Stack LIFO (SS:SP = 0700h:FFFEh -> PA = 16FFEh)
MOV AX, 1234h
MOV BX, 0ABCDh
PUSH AX
PUSH BX
POP CX
POP DX
HLT`
  },
  speaker_61h: {
    group: 'Code lập trình Vi mạch (8255 / 8253 / 8259 / 8250)',
    name: 'Đề cương P3-09: Bật/tắt loa PC cổng 61h (OR 03h / AND 0FCh)',
    initRegs: { CS: 0x0700, DS: 0x0700, SS: 0x0700, ES: 0x0700, IP: 0x0100, SP: 0xFFFE },
    code: `; Bat/tat loa PC qua 2 bit D1, D0 cong PB (61h) cua 8255A
IN AL, 61h
OR AL, 03h        ; Dat D1=1, D0=1 (bat loa)
OUT 61h, AL
IN AL, 61h
AND AL, 0FCh      ; Xoa D1=0, D0=0 (tat loa), giu nguyen D7..D2
OUT 61h, AL
HLT`
  },
  slide_8255_ex2: {
    group: 'Code lập trình Vi mạch (8255 / 8253 / 8259 / 8250)',
    name: 'Slide 8255 (tr.27): Giải mã 7Ch–7Fh (CW=83h) & ROL AL, CL chuyển PCL→PCU',
    initRegs: { CS: 0x0700, DS: 0x0700, SS: 0x0700, ES: 0x0700, IP: 0x0100, SP: 0xFFFE },
    code: `; Slide 9.IO_8255 (trang 27): Cong 7Ch-7Fh, PB & PCL vao, PA & PCU ra
MOV AL, 83h       ; 1000 0011b -> Mode 0, PA=Out, PCU=Out, PB=In, PCL=In
OUT 7Fh, AL       ; Ghi tu dieu khien 8255A
IN AL, 7Dh        ; Doc PB
OUT 7Ch, AL       ; Ghi ra PA
IN AL, 7Eh        ; Doc PCL (gia lap = 05h)
MOV CL, 4
ROL AL, CL        ; Quay 4 bit thap PCL len 4 bit cao PCU (05h -> 50h)
OUT 7Eh, AL       ; Ghi ra PCU
HLT`
  },
  p3_q11_8253: {
    group: 'Code lập trình Vi mạch (8255 / 8253 / 8259 / 8250)',
    name: 'Đề cương P3-11: Khởi tạo 8253 (40h–43h) tạo xung vuông 1kHz, 2kHz, 5kHz',
    initRegs: { CS: 0x0700, DS: 0x0700, SS: 0x0700, ES: 0x0700, IP: 0x0100, SP: 0xFFFE },
    code: `; De cuong P3-11: 8253 (40h..43h), CLK=1.2MHz -> C0=1kHz, C1=2kHz, C2=5kHz
; Bo dem 0: K0 = 1200 (04B0h), CW = 36h
MOV AL, 36h
OUT 43h, AL
MOV AX, 1200
OUT 40h, AL       ; LSB = B0h
MOV AL, AH
OUT 40h, AL       ; MSB = 04h
; Bo dem 1: K1 = 600 (0258h), CW = 76h
MOV AL, 76h
OUT 43h, AL
MOV AX, 600
OUT 41h, AL       ; LSB = 58h
MOV AL, AH
OUT 41h, AL       ; MSB = 02h
; Bo dem 2: K2 = 240 (F0h), CW = 96h (chi nap LSB)
MOV AL, 96h
OUT 43h, AL
MOV AL, 240
OUT 42h, AL       ; LSB = F0h
HLT`
  },
  p3_q18_8259: {
    group: 'Code lập trình Vi mạch (8255 / 8253 / 8259 / 8250)',
    name: 'Đề cương P3-18: Khởi tạo PIC 8259A (20h/21h: ICW1=13h, ICW2=60h, ICW4=03h)',
    initRegs: { CS: 0x0700, DS: 0x0700, SS: 0x0700, ES: 0x0700, IP: 0x0100, SP: 0xFFFE },
    code: `; De cuong P3-18: Khoi tao 8259A (20h, 21h) va mo mat na IR0
CLI               ; Cam ngat trong khi khoi tao
MOV AL, 13h       ; ICW1: kich suon, don, co ICW4
OUT 20h, AL
MOV AL, 60h       ; ICW2: IR0 -> INT 60h
OUT 21h, AL
MOV AL, 03h       ; ICW4: khong long, khong dem, AEOI, 8086
OUT 21h, AL
MOV AL, 0FEh      ; OCW1: cho phep IR0 (bit 0 = 0)
OUT 21h, AL
STI               ; Cho phep ngat tro lai
HLT`
  },
  p3_q14_8250: {
    group: 'Code lập trình Vi mạch (8255 / 8253 / 8259 / 8250)',
    name: 'Đề cương P3-14: Khởi tạo UART 8250 (3F8h, 4800bps, 8N1) & phát ký tự',
    initRegs: { CS: 0x0700, DS: 0x0700, SS: 0x0700, ES: 0x0700, IP: 0x0100, SP: 0xFFFE },
    code: `; De cuong P3-14: Khoi tao UART 8250 (4800 bps -> N = 24 = 0018h, 8N1)
MOV DX, 03FBh
MOV AL, 80h       ; Dat DLAB = 1
OUT DX, AL
MOV DX, 03F8h
MOV AL, 18h       ; Nap LSB he so chia (24)
OUT DX, AL
MOV DX, 03F9h
MOV AL, 00h       ; Nap MSB he so chia
OUT DX, AL
MOV DX, 03FBh
MOV AL, 03h       ; 8N1 va DLAB = 0
OUT DX, AL
MOV DX, 03FDh
IN AL, DX         ; Doc LSR (gia lap 60h -> D6=1 san sang)
TEST AL, 40h
JZ KET_THUC
MOV DX, 03F8h
MOV AL, 'H'       ; Phat ky tu 'H' (48h)
OUT DX, AL
KET_THUC:
HLT`
  }
};

const REG16 = new Set(['AX', 'BX', 'CX', 'DX', 'SP', 'BP', 'SI', 'DI', 'CS', 'DS', 'SS', 'ES']);
const REG8 = new Set(['AL', 'AH', 'BL', 'BH', 'CL', 'CH', 'DL', 'DH']);

const PORT_HINTS = {
  0x20: '8259A (ICW1/OCW2/OCW3)', 0x21: '8259A (ICW2–4/OCW1)',
  0x40: '8253 Bộ đếm 0', 0x41: '8253 Bộ đếm 1', 0x42: '8253 Bộ đếm 2', 0x43: '8253 Thanh ghi ĐK',
  0x60: '8255A Cổng PA', 0x61: '8255A Cổng PB (Loa)', 0x62: '8255A Cổng PC', 0x63: '8255A Thanh ghi ĐK',
  0x7C: '8255A (Slide VD2) PA', 0x7D: '8255A (Slide VD2) PB', 0x7E: '8255A (Slide VD2) PC', 0x7F: '8255A (Slide VD2) ĐK',
  0x3F8: 'UART 8250 (Thu/Phát hoặc LSB)', 0x3F9: 'UART 8250 (IER hoặc MSB)',
  0x3FB: 'UART 8250 LCR (ĐK đường)', 0x3FD: 'UART 8250 LSR (Trạng thái)'
};

function parityEven8(v) {
  let x = v & 0xFF, c = 0;
  for (let i = 0; i < 8; i++) c += (x >> i) & 1;
  return c % 2 === 0 ? 1 : 0;
}

function toSigned(v, bits) {
  const mask = bits === 8 ? 0xFF : 0xFFFF;
  const sign = bits === 8 ? 0x80 : 0x8000;
  const x = v & mask;
  return (x & sign) ? x - (mask + 1) : x;
}

function parseNumber(tok, symbols = {}) {
  const s = tok.trim();
  if (/^'.'$/.test(s) || /^"."$/.test(s)) return s.charCodeAt(1);
  if (/^0x[0-9a-f]+$/i.test(s)) return parseInt(s.slice(2), 16);
  if (/^[0-9][0-9a-f]*h$/i.test(s)) return parseInt(s.slice(0, -1), 16);
  if (/^[01]+b$/i.test(s)) return parseInt(s.slice(0, -1), 2);
  if (/^-?\d+$/.test(s)) return parseInt(s, 10);
  const offM = s.match(/^OFFSET\s+([A-Za-z_][A-Za-z0-9_]*)$/i);
  if (offM && (offM[1].toUpperCase() in symbols)) return symbols[offM[1].toUpperCase()];
  if (s.toUpperCase() in symbols) return symbols[s.toUpperCase()];
  return NaN;
}

/** Parse DB/DW initializer list such as `'Hello$'`, `10, 20h`, `18 DUP(0)` */
function parseDataItems(rest, isWord, symbols) {
  const bytes = [];
  const dupM = rest.match(/^(\d+)\s+DUP\s*\(([^)]*)\)$/i);
  if (dupM) {
    const cnt = Math.min(256, parseInt(dupM[1], 10));
    const inner = dupM[2].trim();
    const v = inner === '?' || inner === '' ? 0 : parseNumber(inner, symbols);
    const val = Number.isNaN(v) ? 0 : v;
    for (let i = 0; i < cnt; i++) {
      if (isWord) { bytes.push(val & 0xFF, (val >> 8) & 0xFF); }
      else { bytes.push(val & 0xFF); }
    }
    return bytes;
  }
  // Split commas outside quotes
  const parts = [];
  let cur = '', inQ = null;
  for (const ch of rest) {
    if ((ch === "'" || ch === '"') && !inQ) { inQ = ch; cur += ch; }
    else if (ch === inQ) { inQ = null; cur += ch; }
    else if (ch === ',' && !inQ) { parts.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());

  for (const p of parts) {
    if ((p.startsWith("'") && p.endsWith("'")) || (p.startsWith('"') && p.endsWith('"'))) {
      const str = p.slice(1, -1);
      for (let i = 0; i < str.length; i++) bytes.push(str.charCodeAt(i) & 0xFF);
    } else {
      const n = p === '?' ? 0 : parseNumber(p, symbols);
      const val = Number.isNaN(n) ? 0 : n;
      if (isWord) bytes.push(val & 0xFF, (val >> 8) & 0xFF);
      else bytes.push(val & 0xFF);
    }
  }
  return bytes;
}

export class Cpu8086 {
  constructor() {
    this.memory = new Map();
    this.ports = new Map();
    this.symbols = {};
    this.reset();
  }

  reset(initRegs = {}) {
    this.regs = {
      AX: 0, BX: 0, CX: 0, DX: 0,
      SP: 0xFFFE, BP: 0, SI: 0, DI: 0,
      CS: 0x0700, DS: 0x0700, SS: 0x0700, ES: 0x0700,
      IP: 0x0100,
      ...initRegs
    };
    this.flags = { CF: 0, PF: 0, AF: 0, ZF: 0, SF: 0, OF: 0, TF: 0, IF: 1, DF: 0 };
    this.memory.clear();
    this.ports = new Map([[0x60, 0xFF], [0x61, 0x20], [0x62, 0x05], [0x7D, 0xA5], [0x7E, 0x05], [0x3FD, 0x60]]);
    this.symbols = {};
    this.program = [];
    this.labels = {};
    this.pcIndex = 0;
    this.halted = false;
    this.lastChangedRegs = new Set();
    this.lastChangedFlags = new Set();
    this.lastMemAccess = null;
    this.consoleOut = [];
    this.ioLog = [];
  }

  physAddr(seg, off) { return (((seg & 0xFFFF) << 4) + (off & 0xFFFF)) & 0xFFFFF; }
  readByte(seg, off) { return this.memory.get(this.physAddr(seg, off)) ?? 0; }
  writeByte(seg, off, val) {
    const pa = this.physAddr(seg, off);
    this.memory.set(pa, val & 0xFF);
    this.lastMemAccess = { seg: seg & 0xFFFF, off: off & 0xFFFF, pa, val: val & 0xFF };
  }
  readWord(seg, off) { return this.readByte(seg, off) | (this.readByte(seg, (off + 1) & 0xFFFF) << 8); }
  writeWord(seg, off, val) { this.writeByte(seg, off, val & 0xFF); this.writeByte(seg, (off + 1) & 0xFFFF, (val >> 8) & 0xFF); }

  getReg(name) {
    const u = name.toUpperCase();
    if (u in this.regs) return this.regs[u] & 0xFFFF;
    const map = { AL: ['AX', 0], AH: ['AX', 8], BL: ['BX', 0], BH: ['BX', 8], CL: ['CX', 0], CH: ['CX', 8], DL: ['DX', 0], DH: ['DX', 8] };
    if (u in map) return (this.regs[map[u][0]] >> map[u][1]) & 0xFF;
    throw new Error(`Thanh ghi không hợp lệ: ${name}`);
  }

  setReg(name, val) {
    const u = name.toUpperCase();
    if (u in this.regs) {
      const nv = val & 0xFFFF;
      if (this.regs[u] !== nv) this.lastChangedRegs.add(u);
      this.regs[u] = nv;
      return;
    }
    const map = { AL: ['AX', 0], AH: ['AX', 8], BL: ['BX', 0], BH: ['BX', 8], CL: ['CX', 0], CH: ['CX', 8], DL: ['DX', 0], DH: ['DX', 8] };
    if (u in map) {
      const [base, sh] = map[u];
      const nv = sh === 0 ? ((this.regs[base] & 0xFF00) | (val & 0xFF)) : ((this.regs[base] & 0x00FF) | ((val & 0xFF) << 8));
      if (this.regs[base] !== nv) this.lastChangedRegs.add(base);
      this.regs[base] = nv;
      return;
    }
    throw new Error(`Thanh ghi không hợp lệ: ${name}`);
  }

  setFlag(name, v) {
    const nv = v ? 1 : 0;
    if (this.flags[name] !== nv) this.lastChangedFlags.add(name);
    this.flags[name] = nv;
  }

  loadProgram(sourceText, initRegs = null) {
    const prevRegs = initRegs || { CS: this.regs.CS, DS: this.regs.DS, SS: this.regs.SS, ES: this.regs.ES, IP: 0x0100, SP: 0xFFFE };
    this.reset(prevRegs);
    const lines = sourceText.split(/\r?\n/);
    const program = [];
    const labels = {};
    let curIp = this.regs.IP;
    let dataCursor = 0x0200; // Place DB/DW data variables starting at DS:0200h

    for (let i = 0; i < lines.length; i++) {
      // Strip semicolon comments outside quotes
      let noComment = '', inQ = null;
      for (const ch of lines[i]) {
        if ((ch === "'" || ch === '"') && !inQ) { inQ = ch; noComment += ch; }
        else if (ch === inQ) { inQ = null; noComment += ch; }
        else if (ch === ';' && !inQ) break;
        else noComment += ch;
      }
      noComment = noComment.trim();
      if (!noComment) continue;

      // EQU constant: Name EQU value
      const equM = noComment.match(/^([A-Za-z_][A-Za-z0-9_]*)\s+EQU\s+(.+)$/i);
      if (equM) {
        const val = parseNumber(equM[2], this.symbols);
        if (!Number.isNaN(val)) this.symbols[equM[1].toUpperCase()] = val;
        continue;
      }

      // DB / DW variable declaration: Name DB ... | Name DW ...
      const dataM = noComment.match(/^([A-Za-z_][A-Za-z0-9_]*)\s+(DB|DW)\s+(.+)$/i);
      if (dataM) {
        const sym = dataM[1].toUpperCase();
        const isWord = dataM[2].toUpperCase() === 'DW';
        this.symbols[sym] = dataCursor;
        const bytes = parseDataItems(dataM[3].trim(), isWord, this.symbols);
        for (const b of bytes) {
          this.memory.set(this.physAddr(this.regs.DS, dataCursor), b);
          dataCursor = (dataCursor + 1) & 0xFFFF;
        }
        continue;
      }

      // Label:
      let rest = noComment;
      const lblMatch = rest.match(/^([A-Za-z_][A-Za-z0-9_]*):\s*(.*)$/);
      if (lblMatch) {
        labels[lblMatch[1].toUpperCase()] = program.length;
        rest = lblMatch[2].trim();
        if (!rest) continue;
      }

      if (/^(ORG|CODE|DATA|STACK|ASSUME|END|ENDS|PROC|ENDP|\.)\b/i.test(rest)) continue;

      const m = rest.match(/^([A-Za-z]+)(?:\s+(.*))?$/);
      if (!m) throw new Error(`Dòng ${i + 1}: Không thể phân tích lệnh "${noComment}"`);
      const op = m[1].toUpperCase();
      // Split arguments outside quotes
      const args = [];
      if (m[2]) {
        let cur = '', q = null;
        for (const ch of m[2]) {
          if ((ch === "'" || ch === '"') && !q) { q = ch; cur += ch; }
          else if (ch === q) { q = null; cur += ch; }
          else if (ch === ',' && !q) { args.push(cur.trim()); cur = ''; }
          else cur += ch;
        }
        if (cur.trim()) args.push(cur.trim());
      }
      program.push({ lineNo: i + 1, raw: noComment, op, args, ip: curIp });
      curIp = (curIp + 2) & 0xFFFF;
    }

    this.program = program;
    this.labels = labels;
    this.pcIndex = 0;
    this.regs.IP = program.length ? program[0].ip : 0x0100;
    this.halted = program.length === 0;
    return program;
  }

  parseMemOperand(str) {
    let s = str.trim().replace(/^(BYTE|WORD)\s+PTR\s+/i, '');
    let segOverride = null;
    const segM = s.match(/^(CS|DS|SS|ES):(.*)$/i);
    if (segM) { segOverride = segM[1].toUpperCase(); s = segM[2].trim(); }

    // Support both var[SI], [BX][DI]+8, [BX+SI+4], or bare symbol name
    if (!s.includes('[') && (s.toUpperCase() in this.symbols)) {
      const segName = segOverride || 'DS';
      return { segName, seg: this.regs[segName], off: this.symbols[s.toUpperCase()] & 0xFFFF };
    }
    const flat = s.replace(/\]\s*\[/g, '+').replace(/\[/g, '+').replace(/\]/g, '+');
    const parts = flat.replace(/-/g, '+-').split('+').map(p => p.trim()).filter(Boolean);
    let off = 0, usesBP = false;
    for (const p of parts) {
      const u = p.toUpperCase();
      if (u === 'BX' || u === 'SI' || u === 'DI' || u === 'BP') {
        if (u === 'BP') usesBP = true;
        off += this.getReg(u);
      } else {
        const n = parseNumber(p, this.symbols);
        if (Number.isNaN(n)) throw new Error(`Toán hạng bộ nhớ không hợp lệ: ${str}`);
        off += n;
      }
    }
    const segName = segOverride || (usesBP ? 'SS' : 'DS');
    return { segName, seg: this.regs[segName], off: off & 0xFFFF };
  }

  operandBits(opStr, peerBits = 16) {
    const u = opStr.trim().toUpperCase();
    if (REG8.has(u)) return 8;
    if (REG16.has(u)) return 16;
    if (/^BYTE\s+PTR/i.test(u)) return 8;
    if (/^WORD\s+PTR/i.test(u)) return 16;
    return peerBits;
  }

  readOperand(opStr, bits = 16) {
    const s = opStr.trim();
    const u = s.toUpperCase();
    if (REG8.has(u) || REG16.has(u)) return this.getReg(u);
    if (s.includes('[')) {
      const m = this.parseMemOperand(s);
      return bits === 8 ? this.readByte(m.seg, m.off) : this.readWord(m.seg, m.off);
    }
    const n = parseNumber(s, this.symbols);
    if (!Number.isNaN(n)) return bits === 8 ? (n & 0xFF) : (n & 0xFFFF);
    throw new Error(`Toán hạng nguồn không hợp lệ: ${opStr}`);
  }

  writeOperand(opStr, val, bits = 16) {
    const s = opStr.trim();
    const u = s.toUpperCase();
    if (REG8.has(u) || REG16.has(u)) { this.setReg(u, val); return; }
    if (s.includes('[')) {
      const m = this.parseMemOperand(s);
      if (bits === 8) this.writeByte(m.seg, m.off, val);
      else this.writeWord(m.seg, m.off, val);
      return;
    }
    throw new Error(`Toán hạng đích không thể ghi: ${opStr}`);
  }

  updateAddFlags(a, b, carryIn, bits, updateCF = true) {
    const mask = bits === 8 ? 0xFF : 0xFFFF;
    const signBit = bits === 8 ? 0x80 : 0x8000;
    const sum = (a & mask) + (b & mask) + carryIn;
    const res = sum & mask;
    if (updateCF) this.setFlag('CF', sum > mask);
    this.setFlag('AF', ((a & 0xF) + (b & 0xF) + carryIn) > 0xF);
    this.setFlag('ZF', res === 0);
    this.setFlag('SF', (res & signBit) !== 0);
    this.setFlag('PF', parityEven8(res));
    const sa = (a & signBit) !== 0, sb = (b & signBit) !== 0, sr = (res & signBit) !== 0;
    this.setFlag('OF', sa === sb && sa !== sr);
    return res;
  }

  updateSubFlags(a, b, borrowIn, bits, updateCF = true) {
    const mask = bits === 8 ? 0xFF : 0xFFFF;
    const signBit = bits === 8 ? 0x80 : 0x8000;
    const diff = (a & mask) - (b & mask) - borrowIn;
    const res = diff & mask;
    if (updateCF) this.setFlag('CF', diff < 0);
    this.setFlag('AF', ((a & 0xF) - (b & 0xF) - borrowIn) < 0);
    this.setFlag('ZF', res === 0);
    this.setFlag('SF', (res & signBit) !== 0);
    this.setFlag('PF', parityEven8(res));
    const sa = (a & signBit) !== 0, sb = (b & signBit) !== 0, sr = (res & signBit) !== 0;
    this.setFlag('OF', sa !== sb && sa !== sr);
    return res;
  }

  updateLogicFlags(res, bits) {
    const mask = bits === 8 ? 0xFF : 0xFFFF;
    const signBit = bits === 8 ? 0x80 : 0x8000;
    const r = res & mask;
    this.setFlag('CF', 0); this.setFlag('OF', 0);
    this.setFlag('ZF', r === 0);
    this.setFlag('SF', (r & signBit) !== 0);
    this.setFlag('PF', parityEven8(r));
    return r;
  }

  step() {
    this.lastChangedRegs = new Set();
    this.lastChangedFlags = new Set();
    if (this.halted || this.pcIndex >= this.program.length) {
      this.halted = true;
      return { done: true };
    }
    const ins = this.program[this.pcIndex];
    const { op, args } = ins;
    let nextPc = this.pcIndex + 1;

    const jumpTo = label => {
      const target = this.labels[label.toUpperCase()];
      if (target === undefined) throw new Error(`Dòng ${ins.lineNo}: Không tìm thấy nhãn "${label}"`);
      nextPc = target;
    };

    const bits = args.length >= 2
      ? this.operandBits(args[0], this.operandBits(args[1], 16))
      : args.length === 1 ? this.operandBits(args[0], 16) : 16;

    switch (op) {
      case 'MOV': this.writeOperand(args[0], this.readOperand(args[1], bits), bits); break;
      case 'XCHG': {
        const v1 = this.readOperand(args[0], bits), v2 = this.readOperand(args[1], bits);
        this.writeOperand(args[0], v2, bits); this.writeOperand(args[1], v1, bits);
        break;
      }
      case 'LEA': this.writeOperand(args[0], this.parseMemOperand(args[1]).off, 16); break;
      case 'ADD': case 'ADC': {
        const r = this.updateAddFlags(this.readOperand(args[0], bits), this.readOperand(args[1], bits), op === 'ADC' ? this.flags.CF : 0, bits, true);
        this.writeOperand(args[0], r, bits);
        break;
      }
      case 'SUB': case 'SBB': case 'CMP': {
        const r = this.updateSubFlags(this.readOperand(args[0], bits), this.readOperand(args[1], bits), op === 'SBB' ? this.flags.CF : 0, bits, true);
        if (op !== 'CMP') this.writeOperand(args[0], r, bits);
        break;
      }
      case 'INC': this.writeOperand(args[0], this.updateAddFlags(this.readOperand(args[0], bits), 1, 0, bits, false), bits); break;
      case 'DEC': this.writeOperand(args[0], this.updateSubFlags(this.readOperand(args[0], bits), 1, 0, bits, false), bits); break;
      case 'NEG': this.writeOperand(args[0], this.updateSubFlags(0, this.readOperand(args[0], bits), 0, bits, true), bits); break;
      case 'MUL': {
        const src = this.readOperand(args[0], bits);
        if (bits === 8) {
          const prod = (this.getReg('AL') * src) & 0xFFFF;
          this.setReg('AX', prod);
          const ov = (prod >> 8) !== 0;
          this.setFlag('CF', ov); this.setFlag('OF', ov);
        } else {
          const prod = this.getReg('AX') * src;
          this.setReg('AX', prod & 0xFFFF);
          this.setReg('DX', (prod >>> 16) & 0xFFFF);
          const ov = ((prod >>> 16) & 0xFFFF) !== 0;
          this.setFlag('CF', ov); this.setFlag('OF', ov);
        }
        break;
      }
      case 'IMUL': {
        const src = toSigned(this.readOperand(args[0], bits), bits);
        if (bits === 8) {
          const prod = toSigned(this.getReg('AL'), 8) * src;
          this.setReg('AX', prod & 0xFFFF);
          const ov = prod < -128 || prod > 127;
          this.setFlag('CF', ov); this.setFlag('OF', ov);
        } else {
          const prod = toSigned(this.getReg('AX'), 16) * src;
          this.setReg('AX', prod & 0xFFFF);
          this.setReg('DX', Math.floor(prod / 65536) & 0xFFFF);
          const ov = prod < -32768 || prod > 32767;
          this.setFlag('CF', ov); this.setFlag('OF', ov);
        }
        break;
      }
      case 'DIV': {
        const d = this.readOperand(args[0], bits);
        if (d === 0) throw new Error(`Dòng ${ins.lineNo}: Lỗi chia cho 0 (INT 00h)!`);
        if (bits === 8) {
          const dividend = this.getReg('AX');
          const q = Math.floor(dividend / d), r = dividend % d;
          if (q > 0xFF) throw new Error(`Dòng ${ins.lineNo}: Tràn thương chia 8-bit (${q} > 255)! Hãy dùng chia 16-bit (DX:AX / reg16).`);
          this.setReg('AL', q); this.setReg('AH', r);
        } else {
          const dividend = (this.getReg('DX') * 65536) + this.getReg('AX');
          const q = Math.floor(dividend / d), r = dividend % d;
          if (q > 0xFFFF) throw new Error(`Dòng ${ins.lineNo}: Tràn thương chia 16-bit!`);
          this.setReg('AX', q); this.setReg('DX', r);
        }
        break;
      }
      case 'IDIV': {
        const d = toSigned(this.readOperand(args[0], bits), bits);
        if (d === 0) throw new Error(`Dòng ${ins.lineNo}: Lỗi chia cho 0 (INT 00h)!`);
        if (bits === 8) {
          const dividend = toSigned(this.getReg('AX'), 16);
          const q = Math.trunc(dividend / d), r = dividend % d;
          if (q < -128 || q > 127) throw new Error(`Dòng ${ins.lineNo}: Tràn thương IDIV 8-bit!`);
          this.setReg('AL', q & 0xFF); this.setReg('AH', r & 0xFF);
        } else {
          const dividend = toSigned(this.getReg('DX'), 16) * 65536 + this.getReg('AX');
          const q = Math.trunc(dividend / d), r = dividend % d;
          if (q < -32768 || q > 32767) throw new Error(`Dòng ${ins.lineNo}: Tràn thương IDIV 16-bit!`);
          this.setReg('AX', q & 0xFFFF); this.setReg('DX', r & 0xFFFF);
        }
        break;
      }
      case 'CBW': this.setReg('AX', toSigned(this.getReg('AL'), 8) & 0xFFFF); break;
      case 'CWD': this.setReg('DX', (this.getReg('AX') & 0x8000) ? 0xFFFF : 0x0000); break;
      case 'AND': case 'TEST': {
        const r = this.updateLogicFlags(this.readOperand(args[0], bits) & this.readOperand(args[1], bits), bits);
        if (op === 'AND') this.writeOperand(args[0], r, bits);
        break;
      }
      case 'OR': this.writeOperand(args[0], this.updateLogicFlags(this.readOperand(args[0], bits) | this.readOperand(args[1], bits), bits), bits); break;
      case 'XOR': this.writeOperand(args[0], this.updateLogicFlags(this.readOperand(args[0], bits) ^ this.readOperand(args[1], bits), bits), bits); break;
      case 'NOT': this.writeOperand(args[0], (~this.readOperand(args[0], bits)) & (bits === 8 ? 0xFF : 0xFFFF), bits); break;
      case 'SHL': case 'SAL': case 'SHR': case 'SAR': case 'ROL': case 'ROR': case 'RCL': case 'RCR': {
        let val = this.readOperand(args[0], bits);
        const cnt = this.readOperand(args[1], 8) & 0x1F;
        const mask = bits === 8 ? 0xFF : 0xFFFF;
        const msb = bits === 8 ? 7 : 15;
        let cf = this.flags.CF;
        for (let k = 0; k < cnt; k++) {
          if (op === 'SHL' || op === 'SAL') { cf = (val >> msb) & 1; val = (val << 1) & mask; }
          else if (op === 'SHR') { cf = val & 1; val = val >>> 1; }
          else if (op === 'SAR') { const s = (val >> msb) & 1; cf = val & 1; val = (val >>> 1) | (s << msb); }
          else if (op === 'ROL') { cf = (val >> msb) & 1; val = ((val << 1) | cf) & mask; }
          else if (op === 'ROR') { cf = val & 1; val = (val >>> 1) | (cf << msb); }
          else if (op === 'RCL') { const nextCf = (val >> msb) & 1; val = ((val << 1) | cf) & mask; cf = nextCf; }
          else if (op === 'RCR') { const nextCf = val & 1; val = (val >>> 1) | (cf << msb); cf = nextCf; }
        }
        if (cnt > 0) {
          this.setFlag('CF', cf);
          if (op === 'SHL' || op === 'SAL' || op === 'SHR' || op === 'SAR') {
            this.setFlag('ZF', val === 0);
            this.setFlag('SF', (val >> msb) & 1);
            this.setFlag('PF', parityEven8(val));
          }
          if (cnt === 1 && (op === 'SHL' || op === 'SAL' || op === 'ROL' || op === 'RCL')) {
            this.setFlag('OF', ((val >> msb) & 1) !== cf);
          }
        }
        this.writeOperand(args[0], val, bits);
        break;
      }
      case 'PUSH': {
        const v = this.readOperand(args[0], 16);
        this.setReg('SP', (this.regs.SP - 2) & 0xFFFF);
        this.writeWord(this.regs.SS, this.regs.SP, v);
        break;
      }
      case 'POP': {
        const v = this.readWord(this.regs.SS, this.regs.SP);
        this.setReg('SP', (this.regs.SP + 2) & 0xFFFF);
        this.writeOperand(args[0], v, 16);
        break;
      }
      case 'JMP': jumpTo(args[0]); break;
      case 'JE': case 'JZ': if (this.flags.ZF === 1) jumpTo(args[0]); break;
      case 'JNE': case 'JNZ': if (this.flags.ZF === 0) jumpTo(args[0]); break;
      case 'JC': case 'JB': case 'JNAE': if (this.flags.CF === 1) jumpTo(args[0]); break;
      case 'JNC': case 'JAE': case 'JNB': if (this.flags.CF === 0) jumpTo(args[0]); break;
      case 'JBE': case 'JNA': if (this.flags.CF === 1 || this.flags.ZF === 1) jumpTo(args[0]); break;
      case 'JA': case 'JNBE': if (this.flags.CF === 0 && this.flags.ZF === 0) jumpTo(args[0]); break;
      case 'JS': if (this.flags.SF === 1) jumpTo(args[0]); break;
      case 'JNS': if (this.flags.SF === 0) jumpTo(args[0]); break;
      case 'JO': if (this.flags.OF === 1) jumpTo(args[0]); break;
      case 'JNO': if (this.flags.OF === 0) jumpTo(args[0]); break;
      case 'JL': case 'JNGE': if (this.flags.SF !== this.flags.OF) jumpTo(args[0]); break;
      case 'JLE': case 'JNG': if (this.flags.ZF === 1 || this.flags.SF !== this.flags.OF) jumpTo(args[0]); break;
      case 'JG': case 'JNLE': if (this.flags.ZF === 0 && this.flags.SF === this.flags.OF) jumpTo(args[0]); break;
      case 'JGE': case 'JNL': if (this.flags.SF === this.flags.OF) jumpTo(args[0]); break;
      case 'LOOP': {
        const cx = (this.regs.CX - 1) & 0xFFFF;
        this.setReg('CX', cx);
        if (cx !== 0) jumpTo(args[0]);
        break;
      }
      case 'CALL': {
        this.setReg('SP', (this.regs.SP - 2) & 0xFFFF);
        this.writeWord(this.regs.SS, this.regs.SP, nextPc);
        jumpTo(args[0]);
        break;
      }
      case 'RET': {
        const retIdx = this.readWord(this.regs.SS, this.regs.SP);
        this.setReg('SP', (this.regs.SP + 2) & 0xFFFF);
        nextPc = retIdx;
        break;
      }
      case 'IN': {
        const port = args[1].toUpperCase() === 'DX' ? this.regs.DX : parseNumber(args[1], this.symbols);
        const val = this.ports.get(port) ?? 0;
        this.writeOperand(args[0], val, bits);
        const hint = PORT_HINTS[port] ? ` [${PORT_HINTS[port]}]` : '';
        this.ioLog.push(`IN  cổng ${port.toString(16).toUpperCase()}h${hint} → ${val.toString(16).toUpperCase().padStart(2, '0')}h`);
        break;
      }
      case 'OUT': {
        const port = args[0].toUpperCase() === 'DX' ? this.regs.DX : parseNumber(args[0], this.symbols);
        const val = this.readOperand(args[1], bits);
        this.ports.set(port, val & 0xFF);
        const hint = PORT_HINTS[port] ? ` [${PORT_HINTS[port]}]` : '';
        this.ioLog.push(`OUT cổng ${port.toString(16).toUpperCase()}h${hint} ← ${val.toString(16).toUpperCase().padStart(2, '0')}h`);
        break;
      }
      case 'INT': {
        const vec = parseNumber(args[0], this.symbols);
        const ah = this.getReg('AH');
        if (vec === 0x20 || (vec === 0x21 && ah === 0x4C)) {
          this.halted = true;
          this.consoleOut.push(`[INT ${vec.toString(16).toUpperCase()}h: Kết thúc chương trình]`);
        } else if (vec === 0x21 && ah === 0x02) {
          this.consoleOut.push(String.fromCharCode(this.getReg('DL')));
        } else if (vec === 0x21 && ah === 0x09) {
          let off = this.regs.DX, str = '', guard = 0;
          while (guard++ < 120) {
            const ch = this.readByte(this.regs.DS, off);
            if (ch === 0x24 || ch === 0) break; // '$'
            str += String.fromCharCode(ch);
            off = (off + 1) & 0xFFFF;
          }
          this.consoleOut.push(str);
        } else if (vec === 0x10 && ah === 0x0E) {
          this.consoleOut.push(String.fromCharCode(this.getReg('AL')));
        } else {
          this.consoleOut.push(`[Giả lập INT ${vec.toString(16).toUpperCase()}h / AH=${ah.toString(16).toUpperCase().padStart(2, '0')}h]`);
        }
        break;
      }
      case 'CLI': this.setFlag('IF', 0); break;
      case 'STI': this.setFlag('IF', 1); break;
      case 'CLC': this.setFlag('CF', 0); break;
      case 'STC': this.setFlag('CF', 1); break;
      case 'CLD': this.setFlag('DF', 0); break;
      case 'STD': this.setFlag('DF', 1); break;
      case 'NOP': break;
      case 'HLT': this.halted = true; break;
      default:
        throw new Error(`Dòng ${ins.lineNo}: Lệnh "${op}" chưa được hỗ trợ.`);
    }

    this.pcIndex = nextPc;
    if (this.pcIndex >= this.program.length) this.halted = true;
    else this.regs.IP = this.program[this.pcIndex].ip;
    return { done: this.halted, executed: ins };
  }

  run(maxSteps = 500) {
    let count = 0;
    while (!this.halted && count < maxSteps) { this.step(); count++; }
    if (count >= maxSteps && !this.halted) throw new Error(`Đã dừng sau ${maxSteps} bước để tránh vòng lặp vô hạn.`);
    return count;
  }
}
