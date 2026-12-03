# TEST_CASES.md — Các Trường hợp Kiểm thử

## 1. Kiểm thử toàn vẹn dữ liệu & đề cương (`TC-DATA`)

| Mã | Mô tả | Điều kiện đầu vào | Kết quả mong đợi |
|---|---|---|---|
| `TC-DATA-01` | Đủ 100% 66 câu đề cương | Tải `outline-part1/2/3.json` | Phần 1: đúng 28 câu (`P1-01..P1-28`), Phần 2: đúng 20 câu (`P2-01..P2-20`), Phần 3: đúng 18 câu (`P3-01..P3-18`). Tổng = 66, không thiếu trường bắt buộc |
| `TC-DATA-02` | Hợp lệ toàn bộ JSON | Parse mọi file trong `data/*.json` | 0 lỗi cú pháp JSON, mọi đường dẫn ảnh/PDF tồn tại thực tế trên đĩa |
| `TC-DATA-03` | Nguồn tài liệu chính xác | Kiểm tra trường `sources` | Mọi câu đề cương đều ghi tên file + trang/slide nguồn; kiến thức bổ sung có nhãn rõ |

## 2. Kiểm thử Công cụ tính toán (`TC-CALC`)

| Mã | Công cụ | Đầu vào kiểm thử | Kết quả chính xác mong đợi |
|---|---|---|---|
| `TC-CALC-01` | Địa chỉ vật lý 8086 | `Seg=125Ah, Off=0104h` (P1-02) | `126A4h` (và `SS:SP = 125Ah:FFF8h → 22598h`) |
| `TC-CALC-02` | Địa chỉ lệnh khởi động | `CS=FFFFh, IP=0000h` (P1-05) | `FFFF0h`; địa chỉ logic của `256A3h` gồm `256A:0003`, `2560:00A3`, `2500:06A3`... |
| `TC-CALC-03` | Bảng Vector Ngắt IVT | `INT 36h` (P2-06) & `INT 27h` (P2-07) | `INT 36h`: `000D8h–000D9h` (IP), `000DAh–000DBh` (CS); `INT 27h`: `0009Ch–0009Dh` (IP), `0009Eh–0009Fh` (CS) |
| `TC-CALC-04` | Video RAM chế độ 02 | `80×25`, `B800h`, dòng 12 cột 20 (P2-17) | Ký tự `B800:07A8h`, Thuộc tính `B800:07A9h`; góc dưới trái (24, 0) → `B800:0F00h` (P1-23) |
| `TC-CALC-05` | Byte thuộc tính màu | Chữ trắng nền đỏ (P2-11) | `47h` (hoặc `4Fh` trắng sáng); chữ đỏ nền vàng = `E4h` (P3-04); chữ vàng nền đỏ = `4Eh` (P3-05) |
| `TC-CALC-06` | Chu kỳ Bus & Wait-state | `f=10MHz` (P1-21, 25), `f=5MHz` (P1-27) | `10MHz`: `T=100ns`, `4T=400ns`; `5MHz`: `T=200ns`, `4T=800ns` |
| `TC-CALC-07` | Dải thông Bus / AGP | AGP 1x: `32 bit`, `66 MHz` (P2-12) | `4 bytes × 66 MHz = 264 MB/s` (thực tế `66.66 MHz ≈ 266 MB/s`) |
| `TC-CALC-08` | Giải mã chip nhớ | RAM `00000h–9FFFFh` (640KB), chip `4×8 kbits` (4KB) (P1-28) | `160` chip nhớ; `A0–A11` (12 bit) chọn ô trong chip; `A12–A19` (8 bit) chọn chip; giải mã 2 cấp |
| `TC-CALC-09` | Bộ đếm 8253 & UART 8250 | 8253 `1.2MHz → 1/2/5kHz` (P3-11); 8250 `1.8432MHz → 4800/2400bps` (P3-14,16) | 8253: `K = 1200, 600, 240`; 8250: `N = 24 (0018h)` và `48 (0030h)` |
| `TC-CALC-10` | 8255A & 8259A | 8255 PC/XT (P2-02), P3-10; 8259 P3-18 | 8255 PC/XT = `99h`; P3-10 = `91h`; 8259 P3-18: `ICW1=13h, ICW2=60h, ICW4=03h` |
| `TC-CALC-11` | Đổi cơ số & Bù 1/Bù 2 | `-45` (8-bit) | Nhị phân dấu lượng `10101101`, Bù 1 `11010010`, Bù 2 `11010011` (`D3h`) |

## 3. Kiểm thử Mô phỏng 8086 (`TC-8086`)

| Mã | Kịch bản | Kiểm chứng mong đợi |
|---|---|---|
| `TC-8086-01` | Chạy Preset P1-10: `MOV AL, 056h` / `ADD AL, 0AAh` | `AL = 00h`, `CF=1, PF=1, AF=1, ZF=1, SF=0, OF=0` |
| `TC-8086-02` | Phép tràn có dấu: `MOV AL, 7Fh` / `ADD AL, 01h` | `AL = 80h`, `CF=0, PF=0, AF=1, ZF=0, SF=1, OF=1` |
| `TC-8086-03` | Stack `PUSH`/`POP` với `SS=0700h, SP=FFFEh` | `PUSH 1234h` → `SP=FFFCh`, bộ nhớ `0700:FFFCh = 34h`, `0700:FFFDh = 12h` (Little-Endian); `POP BX` → `BX=1234h, SP=FFFEh` |
| `TC-8086-04` | Liên kết thanh ghi 8/16-bit | Sửa `AX=1234h` → `AH=12h, AL=34h`; sửa `AL=FFh` → `AX=12FFh` |
| `TC-8086-05` | Vòng lặp `LOOP` trong slide (`slide_loop_dec`) | `MOV CX, 5 / MOV BX, 100 / BACK: DEC BX / NOP / LOOP BACK` dừng với `BX=005Fh (95)`, `CX=0000h` |
| `TC-8086-06` | Nhập sai cú pháp | Nhập `MOV AX, ZZZ` → hiển thị thông báo lỗi dòng rõ ràng, không treo trình duyệt |
| `TC-8086-07` | Nhân/Chia 8-bit & 16-bit (`emu_mul_div`) | `15h × 41h = 0555h`, `0154h × 289Ah = DX:AX = 0035:EC88h`, `5623h / 14h = AX:044Eh, DX:000Bh` |
| `TC-8086-08` | Dịch & Quay bit (`emu_shift_rotate`) | Chạy đúng `SHL`, `SHR`, `ROL`, `ROR`, `RCL`, `RCR` kèm cập nhật cờ `CF` |
| `TC-8086-09` | Rẽ nhánh & Xử lý chuỗi (`slide_if_else`, `slide_copy_str`) | `slide_if_else` in `'A'`; `slide_copy_str` sao chép chuỗi `DB` và in `'Khoa KTDK HVKTQS'` qua `INT 21h/09h` |
| `TC-8086-10` | Lập trình vi mạch I/O (`slide_8255_ex2`, `p3_q11_8253`, `p3_q18_8259`, `p3_q14_8250`) | Thực thi trọn vẹn đến `HLT`/`INT 21h/4Ch` và ghi đúng giá trị ra cổng `7Fh/43h/40h/20h/21h/3FBh/3F8h` |

## 3.5 Kiểm thử Mạch giải mã `74LS138` (`TC-DEC`)

| Mã | Kịch bản | Kiểm chứng mong đợi |
|---|---|---|
| `TC-DEC-01` | Giải mã PC/XT với `AEN=0` | `20h` → `Y1=0` (`PIC 8259A`), `43h` → `Y2=0` (`PIT 8253`), `63h` → `Y3=0` (`PPI 8255A`), `00h` → `Y0=0` (`DMA 8237`) |
| `TC-DEC-02` | Cấm giải mã khi `AEN=1` (DMA chiếm bus) hoặc `A8/A9=1` | `enabled = false`, toàn bộ `Y0..Y7 = 1` (không chọn chip I/O nào) |
| `TC-DEC-03` | Giải mã chân địa chỉ theo slide & P3-11 | `8253` (`A7–A2=010000` → `40h–43h`; `100101` → `94h–97h`), `8255` (`001010` → `28h–2Bh`; `011111` → `7Ch–7Fh`), `8259` (`A7–A1=0101010` → `54h–55h`) |

## 4. Kiểm thử Mô phỏng UART RS-232 (`TC-UART`)

| Mã | Kịch bản | Kiểm chứng mong đợi |
|---|---|---|
| `TC-UART-01` | Preset `'b'` (`62h`, 7-E-1, 9600 baud) | 7 bit data LSB→MSB: `0,1,0,0,0,1,1`; số bit 1 = 3 (lẻ) → Parity chẵn `P=1`; tổng 10 bit/khung (`Start=0`, 7 data, `P=1`, `Stop=1`); hiệu suất `70%`; `T_frame = 1.042 ms` |
| `TC-UART-02` | Preset `'C'` (`43h`, 7-E-2, 9600 baud) | 7 bit data LSB→MSB: `1,1,0,0,0,0,1`; số bit 1 = 3 → Parity chẵn `P=1`; 2 Stop bits `1,1`; tổng 11 bit/khung; hiệu suất `63.64%`; RS-232 logic `0 = +12V`, logic `1 = -12V` |
| `TC-UART-03` | Tiêm lỗi Parity / Framing | Bật lỗi Parity → bên nhận báo `Parity Error (LSR.D2=1)`; bật lỗi Framing → bên nhận báo `Framing Error (LSR.D3=1)` |
| `TC-UART-04` | Điều khiển hoạt ảnh | Chạy (`Play`), Tạm dừng (`Pause`), Từng bit (`Step`), Đặt lại (`Reset`) hoạt động mượt, thanh ghi dịch TX/RX cập nhật đúng từng bit |

## 5. Kiểm thử Giao diện, Bài tập, Trắc nghiệm & Thư viện (`TC-UI`)

| Mã | Kịch bản | Kiểm chứng mong đợi |
|---|---|---|
| `TC-UI-01` | Điều hướng & Tìm kiếm toàn cục | Chuyển đổi qua đủ 9 mục trên thanh bên trái không lỗi console; gõ `"8255"` hoặc `"ban do bo nho"` (không dấu) tìm ra câu đề cương & chuyên đề tương ứng |
| `TC-UI-02` | Lưu tiến độ `localStorage` | Đánh dấu đã học 3 câu đề cương + hoàn thành 1 bài tập → tải lại trang (F5) → Dashboard vẫn giữ nguyên số liệu |
| `TC-UI-03` | Bài tập ẩn lời giải & sinh ngẫu nhiên | Lời giải không hiện sẵn; nhấn "Gợi ý" mở gợi ý, "Xem bước tiếp theo" mở từng bước; "Sinh đề mới" tạo bài toán mới khác bài cũ và chấm đúng |
| `TC-UI-04` | Trắc nghiệm & Thi thử | Hoàn thành bài thi thử → chấm đúng thang 10, ghi nhận câu sai vào Dashboard, hiển thị nút mở câu đề cương liên quan |
| `TC-UI-05` | Thư viện PDF.js | Mở PDF thường (ví dụ `02_8086 Time.pdf` trang 10) hiển thị đúng trang; mở `p1.pdf` nhắc mật khẩu và mở thành công khi nhập `123` |
| `TC-UI-06` | Responsive & Dark Mode | Chuyển đổi Sáng/Tối hoạt động tức thì; ở khung hình mobile (`390×844`) thanh điều hướng thu gọn gọn gàng và không tràn ngang |
