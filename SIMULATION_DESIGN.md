# SIMULATION_DESIGN.md — Thiết kế các Mô phỏng Trực quan

## 1. Mô phỏng Bộ vi xử lý Intel 8086 (`js/core/sim8086-engine.js` & `js/views/sim8086-view.js`)

### 1.1 Phạm vi giáo dục
Không xây dựng trình biên dịch MASM/EMU8086 đầy đủ, mà tập trung mô phỏng **chính xác kiến trúc 8086** cho các dạng bài xuất hiện trong đề cương Phần 1, Phần 2 và Phần 3:
- **Thanh ghi đa năng 16-bit & 8-bit liên kết trực tiếp:** `AX (AH:AL)`, `BX (BH:BL)`, `CX (CH:CL)`, `DX (DH:DL)` — thay đổi `AL` tự cập nhật byte thấp của `AX` và ngược lại.
- **Thanh ghi đoạn (16-bit):** `CS`, `DS`, `SS`, `ES` (mặc định chế độ `.COM`: `CS=DS=SS=ES=0700h`).
- **Thanh ghi con trỏ & chỉ số (16-bit):** `IP` (mặc định `0100h`), `SP` (mặc định `FFFEh`), `BP`, `SI`, `DI`.
- **Thanh ghi cờ (`FLAGS`):** 6 cờ trạng thái (`CF, PF, AF, ZF, SF, OF`) + 3 cờ điều khiển (`IF, DF, TF`), tính chuẩn theo đặc tả Intel 8086 (ví dụ `PF=1` khi số bit `1` trong 8 bit thấp là chẵn; `AF=1` khi có nhớ/mượn qua bit 3 sang bit 4; `OF` theo phép toán bù 2 có dấu; `INC`/`DEC` giữ nguyên `CF`).
- **Bộ nhớ & Địa chỉ hóa:**
  - Không gian địa chỉ vật lý 20-bit (`00000h–FFFFFh`, vòng modulo `100000h`).
  - Công thức: `Physical = ((Segment << 4) + Offset) & 0xFFFFF`.
  - Thứ tự byte **Little-Endian** cho truy cập 16-bit (byte thấp tại địa chỉ thấp, byte cao tại địa chỉ + 1).
  - Ngăn xếp **Stack** tại `SS:SP`: `PUSH` giảm `SP` đi `2` rồi ghi word tại `SS:SP`; `POP` đọc word tại `SS:SP` rồi tăng `SP` thêm `2`.
  - Các chế độ địa chỉ hỗ trợ: tức thì (`imm`), thanh ghi (`reg`), trực tiếp (`[100h]`), gián tiếp qua thanh ghi (`[BX]`, `[SI]`, `[DI]`, `[BP]` mặc định đoạn `SS`), cơ sở/chỉ số có độ dời (`[BX+SI+4]`, `[BP-2]`), ghi đè đoạn (`ES:[DI]`).

### 1.2 Tập lệnh hỗ trợ
- **Truyền dữ liệu & khai báo:** `MOV`, `XCHG`, `LEA`, `PUSH`, `POP`, `IN` (đọc cổng I/O giả lập có chú thích chip), `OUT` (ghi cổng I/O giả lập kèm log chip `8259A`, `8253`, `8255A`, `UART 8250`), khai báo dữ liệu `DB`, `DW`, `EQU` (nạp từ `DS:0200h`), `OFFSET var`, địa chỉ dạng `var[SI]`, `[BX][DI]+8`.
- **Số học:** `ADD`, `ADC`, `SUB`, `SBB`, `INC`, `DEC`, `NEG`, `CMP`, `MUL`, `IMUL`, `DIV`, `IDIV`, `CBW`, `CWD`.
- **Logic, dịch & quay bit:** `AND`, `OR`, `XOR`, `NOT`, `TEST`, `SHL`/`SAL`, `SHR`, `SAR`, `ROL`, `ROR`, `RCL`, `RCR`.
- **Điều khiển luồng:** `JMP`, `JE`/`JZ`, `JNE`/`JNZ`, `JC`/`JB`/`JNAE`, `JNC`/`JAE`/`JNB`, `JBE`/`JNA`, `JA`/`JNBE`, `JS`, `JNS`, `JO`, `JNO`, `JL`/`JNGE`, `JLE`/`JNG`, `JG`/`JNLE`, `JGE`/`JNL`, `LOOP`, `CALL`, `RET`.
- **Cờ & hệ thống:** `CLI`, `STI`, `CLC`, `STC`, `CLD`, `STD`, `NOP`, `HLT`, và giả lập `INT 20h`, `INT 21h` (`AH=02h, 09h, 4Ch`) & `INT 10h` (`AH=0Eh`) hiển thị ra màn hình console mini.

### 1.3 Bài tập mẫu (15 Presets chia 3 nhóm) từ Slide bài giảng & Đề cương
1. **Nhóm Code ASM trong Slide bài giảng & EMU8086 (7 bài):**
   - `slide_add_basic`: Cộng/trừ cơ bản (`05_Lap trinh hop ngu`, tr.16).
   - `emu_flags_1_1`: Kiểm tra cờ với `ADD`/`SUB`/`CMP`/`NEG` (`Huong dan EMUx86`, tr.10–13).
   - `emu_mul_div`: Nhân/chia 8-bit & 16-bit `MUL`, `DIV` (`05_Lap trinh hop ngu`, tr.32–33).
   - `emu_shift_rotate`: Dịch & quay bit `SHL`, `SHR`, `ROL`, `ROR`, `RCL`, `RCR` (`05_Lap trinh hop ngu`, tr.39–41).
   - `slide_if_else`: Cấu trúc rẽ nhánh `IF–ELSE` với `CMP`, `JG` và `INT 21h/02h` (`05_Lap trinh hop ngu`, tr.53–54).
   - `slide_copy_str`: Sao chép chuỗi `'Khoa KTDK HVKTQS$'` dùng `DB`, `SI`, `DI`, `LOOP` và in bằng `INT 21h/09h` (`05_Lap trinh hop ngu`, tr.57).
   - `slide_loop_dec`: Vòng lặp `LOOP` đếm lùi `BX=100, CX=5` (`05_Lap trinh hop ngu`, tr.56).
2. **Nhóm Đề cương Phần 1 & 2 (3 bài):** `p1_q10`, `p1_q6`, `com_stack`.
3. **Nhóm Lập trình Vi mạch I/O (5 bài):** `speaker_61h` (P3-09), `slide_8255_ex2` (`9.IO_8255`, tr.27), `p3_q11_8253` (P3-11), `p3_q18_8259` (P3-18), `p3_q14_8250` (P3-14).

---

## 2. Mô phỏng Truyền thông nối tiếp UART / RS-232 (`js/core/uart-engine.js` & `js/views/sim-uart-view.js`)

### 2.1 Mô hình chuẩn vật lý và giao thức
Bám sát bài giảng `14_TTNOiTIEP.pdf` (trang 15–22, 43–56) và Đề cương Phần 2 (Câu 4, Câu 9, Câu 20):
- **Thứ tự truyền bit:** `Idle (1)` → `Start bit (0)` → `D0 (LSB) → D1 → ... → D(n-1) (MSB)` → `Parity bit (nếu có)` → `Stop bit(s) (1)` → `Idle (1)`.
- **Mức tín hiệu logic (phân biệt rõ 2 chuẩn):**
  - **Chuẩn RS-232 trên cổng COM PC:** Logic `1` (Mark / Idle / Stop) = **-12V** (chuẩn chung `-3V` đến `-25V`); Logic `0` (Space / Start) = **+12V** (chuẩn chung `+3V` đến `+25V`); vùng `-3V` đến `+3V` không xác định.
  - **Chuẩn TTL (đầu ra UART 8250 trước MAX232/MC1488):** Logic `1` = **+5V**, Logic `0` = **0V**.
- **Phân biệt chính xác 3 đại lượng tốc độ:**
  - **Baud rate ($B$):** số lần thay đổi trạng thái tín hiệu trong 1 giây (`baud`). Trong UART nhị phân cơ sở (1 bit/symbol), $\text{Bit rate} = B$ (`bps`).
  - **Thời gian 1 bit:** $T_{\text{bit}} = \frac{1}{B}$ (`s` hoặc `ms`/`µs`).
  - **Tổng số bit trên 1 khung:** $N_{\text{frame}} = 1 + N_{\text{data}} + N_{\text{parity}} + N_{\text{stop}}$.
  - **Thời gian truyền 1 khung:** $T_{\text{frame}} = N_{\text{frame}} \times T_{\text{bit}}$.
  - **Hiệu suất truyền dữ liệu hữu ích:** $\eta = \frac{N_{\text{data}}}{N_{\text{frame}}} \times 100\%$.
  - **Tốc độ dữ liệu hữu ích (Useful data rate):** $R_{\text{data}} = B \times \frac{N_{\text{data}}}{N_{\text{frame}}}$ (`bps`).
  - **Hệ số chia UART 8250 ($X_{\text{in}} = 1.8432\text{ MHz}$):** $N = \frac{1{,}843{,}200}{16 \times B}$.
- **Mô phỏng lỗi (tùy chọn bật/tắt):**
  - **Lỗi Parity (PE — bit D2 của LSR `3FDh`):** Đảo 1 bit dữ liệu trên đường truyền để bên nhận phát hiện sai chẵn/lẻ.
  - **Lỗi Định khung (FE — bit D3 của LSR `3FDh`):** Kéo Stop bit về logic `0` để bên nhận phát hiện lỗi Framing.

### 2.2 Presets gắn trực tiếp với Đề cương
1. **Đề cương Phần 2 – Câu 4:** Ký tự `'b'` (`62h = 110 0010b`), `7 bit data`, `Even parity` (`P = 1` vì có 3 bit `1`), `1 stop bit` (`10 bit/khung`, `9600 baud`).
2. **Đề cương Phần 2 – Câu 9:** Ký tự `'C'` (`43h = 100 0011b`), `7 bit data`, `Even parity` (`P = 1` vì có 3 bit `1`), `2 stop bits` (`11 bit/khung`, `9600 baud`).
3. **Đề cương Phần 3 – Câu 14:** Ký tự `'H'` (`48h`), `8N1`, `4800 baud` (`N = 24 = 0018h`).
4. **Kiểm tra lỗi Parity & Framing:** Demo bật nhiễu trên đường truyền để thấy cờ `PE` và `FE` kích hoạt.

---

## 3. Mô phỏng Mạch giải mã `74LS138` nối ghép `8255A` / `8253` / `8259A` (`js/core/decoder138-engine.js` & `js/views/sim-decoder-view.js`)

### 3.1 Sơ đồ giải mã I/O trên Mainboard IBM PC/XT
Bám sát đúng 3 sơ đồ gốc trong slide bài giảng (`9.IO_8255 s1 - Time.pdf` slide 59 Hình 4.16; `10_Dinhthoi_8253 - Time.pdf` slide 37–38 Hình 13.4; `11.ngat8259 - Time.pdf` slide 51–52 Hình 11-8):
- **Ngõ vào cho phép `74LS138`:** `G1 ← /AEN` (CPU làm chủ bus khi `AEN = 0` → `G1 = 1`), `/G2A ← A8` (`= 0`), `/G2B ← A9` (`= 0`).
- **Ngõ vào chọn 3-sang-8:** `A ← A5`, `B ← A6`, `C ← A7`.
- **Ngõ ra tích cực mức thấp (`/Y0–/Y7`):**
  - `Y0 = 0` (`A7A6A5 = 000`) → `/CS` của **DMA `8237`** (`00h–1Fh`).
  - `Y1 = 0` (`A7A6A5 = 001`) → `/CS` của **PIC `8259A`** (`20h–21h`, chân `A0` chọn `20h/21h`).
  - `Y2 = 0` (`A7A6A5 = 010`) → `/CS` của **PIT `8253`** (`40h–43h`, chân `A1, A0` chọn `C0/C1/C2/CR`).
  - `Y3 = 0` (`A7A6A5 = 011`) → `/CS` của **PPI `8255A`** (`60h–63h`, chân `A1, A0` chọn `PA/PB/PC/CR`).

### 3.2 Tính toán giải mã chân địa chỉ theo bài tập Slide & Đề cương
- Cho phép chọn loại vi mạch (`8255A`, `8253` dùng `A7–A2` + `A1,A0`; `8259A` dùng `A7–A1` + `A0`), nhập chuỗi bit kích hoạt `/CS` hoặc chọn nhanh 7 bài mẫu từ slide (`9.IO_8255` tr.23, 27, 59; `10_Dinhthoi_8253` tr.14–15, 38; `11.ngat8259` tr.44–45, 52; P3-11, P3-18) để lập bảng nhị phân → HEX từng cổng tự động.
