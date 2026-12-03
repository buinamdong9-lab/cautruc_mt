# SOURCE_ANALYSIS.md — Phân tích toàn bộ tài liệu đầu vào

Tài liệu này tổng hợp kết quả đọc trực tiếp, trích xuất văn bản, giải mã PDF có mật khẩu và kiểm tra hình ảnh đối với **100% tài liệu trong thư mục `tailieu/`**.

## 1. Xác định đề cương ôn tập chính thức

Theo chỉ dẫn của người dùng và đối chiếu nội dung tệp gốc, **3 file đề cương ôn tập chính thức** là:

| STT | Tên file | Số trang | Số câu | Điểm/câu | Vai trò |
|---|---|---:|---:|---:|---|
| 1 | `tailieu/Phan 1_BVXL_HTHT-3d.pdf` | 4 | 28 | 3 điểm | Đề cương chính thức Phần 1: Cấu trúc bộ VXL và các hệ thống hỗ trợ |
| 2 | `tailieu/Phan 2_VaoRa-3d.pdf` | 3 | 20 | 3 điểm | Đề cương chính thức Phần 2: Vào ra |
| 3 | `tailieu/Phan 3_BaiTap_LT-4d.pdf` | 4 | 18 | 4 điểm | Đề cương chính thức Phần 3: Bài tập lập trình |
| **Tổng** | **3 tệp đề cương chính thức** | **11** | **66** | — | **100% nội dung ôn thi trọng tâm** |

## 2. Phân loại toàn bộ tài liệu trong thư mục `tailieu/`

### A. Bộ đề thi và đáp án có mật khẩu (`123`) — Nguồn đối chiếu quan trọng
Đã giải mã và đọc đầy đủ nội dung văn bản (tổng 77 trang):

| File | Trang | Nội dung | Ghi chú kiểm chứng |
|---|---:|---|---|
| `p1.pdf` | 16 | Đề thi và đáp án Phần 1 (12 câu — VXL 8086, bus, thanh ghi, cờ, đường ống) | Khớp nhiều ý với Phần 1 đề cương; lưu ý lỗi đánh máy nhỏ ở Câu 8 (`1234h*16+0100 = 1244h`, đúng là `12440h`) |
| `p2.pdf` | 13 | Đề thi và đáp án Phần 2 (12 câu — Bộ nhớ PC/XT, ROM BIOS, SRAM/DRAM, giải mã 74LS138, toán hạng ASM) | Khớp Phần 1 Câu 17–28 (một số bảng dùng mã TCVN3 đã chuyển chuẩn Unicode) |
| `p3.pdf` | 18 | Đề thi và đáp án Phần 3 (12 câu — Vào/ra IN/OUT, 74LS244/373, IVT, Ngắt, Stack, DMA 8237, RS-232, truyền vi sai, đĩa) | Khớp Phần 2 Câu 1, 4–10, 15, 19–20 |
| `p4.pdf` | 14 | Đề thi và đáp án Phần 4 (12 câu — Video RAM, byte thuộc tính, AGP, LPT, Bàn phím, USB, Chipset, Bus, Cầu nối) | Khớp Phần 2 Câu 11–18; lưu ý lỗi đánh máy ở Câu 1 (`800*600=48,000` đúng là `480,000`; `07CEh` là của 40×25, còn 80×25 ô cuối là `0F9Eh`) |
| `p5.pdf` | 16 | Đề thi và đáp án Phần 5 (12 câu — Bài tập lập trình `.COM`: Video, 8250, 8255A, Bàn phím) | Mẫu lập trình `.COM` tương đồng Phần 3; lưu ý chỉnh mặt nạ bit D2 (`04h` thay vì `02h`), D6 (`40h` thay vì `20h`) và bit `DLAB=0` khi nạp tham số LCR `3FBh` |

### B. Bộ bài giảng chính thức của giảng viên (PDF & PPT)

| File | Trang/Slide | Chủ đề chính | Các sơ đồ/bảng quan trọng |
|---|---:|---|---|
| `01_HeMTCB - Copy.pdf` | 30 | Hệ máy tính cơ bản, kiến trúc Von Neumann (tr.6–8), sơ đồ khối máy tính (tr.17) | Sơ đồ Von Neumann, sơ đồ 3 bus |
| `02_8086 Time.pdf` | 91 | Cấu trúc 8086/8088: EU/BIU (tr.9–14), tạo địa chỉ đoạn:lệch (tr.15–20), hàng đợi lệnh & pipeline (tr.38), thanh ghi & cờ (tr.43–55), bố trí chân & chu kỳ bus đọc/ghi 4T, `ALE`, `DEN`, `TW` (tr.64–91) | Hình 2.1 (EU/BIU), Hình 2.6 (chu kỳ đọc), Hình 2.7 (chu kỳ ghi) |
| `03_Cacbo_VXL_Tientien - Time.pdf` | 73 | Các bộ vi xử lý tiên tiến (286–Pentium) | Tài liệu nền cho xung nhịp & chế độ bảo vệ |
| `4. HOTROVXL_1.pdf` | 17 | Hệ thống hỗ trợ VXL: mạch tạo xung nhịp 8284 (font TCVN3 đã chuyển Unicode) | Sơ đồ 8284 |
| `4.HOTROBUS_2.pdf` | 15 | Hệ thống hỗ trợ Bus ở chế độ cực đại: 8288, chốt địa chỉ 74LS373, đệm hai chiều 74LS245 (tr.2–10) | Sơ đồ ghép nối 8088–8288–74LS373–74LS245 |
| `04_HOTROVXL AX SLIDE.ppt` | Slide | Bản PPT gốc của chuyên đề hỗ trợ VXL & Bus | Trùng nội dung `4. HOTROVXL_1.pdf` & `4.HOTROBUS_2.pdf` |
| `4_Chipset - Time.pdf` | 25 | Bộ vi mạch tổng hợp Chipset, Cầu Bắc (North Bridge / GMCH / MCH), Cầu Nam (South Bridge / ICH) (tr.8–12, 24) | Hình 15.13 (sơ đồ Intel 810 GMCH–ICH) |
| `4.Dongxuly_8087 tot.pdf` | 50 | Đồng xử lý toán học 8087 (không nằm trực tiếp trong 66 câu đề cương, lưu thư viện tham khảo) | Tài liệu bổ trợ |
| `5-6.bonho.pdf` | 32 | Phần tử nhớ SRAM/DRAM, giải mã 2 cấp RAS/CAS (tr.12–18), mã chẵn lẻ Parity bit thứ 9 & NMI (tr.19), giải mã địa chỉ 74LS138 & phối ghép ROM 8×8KB (tr.28–31) | Bảng chân lý 74LS138, sơ đồ ROM `FE000h–FFFFFh` |
| `5-6_Bonho - Time_2.pdf` | 35 | Bản đồ bộ nhớ IBM PC/XT 1MB (tr.12), vùng dữ liệu BIOS & bảng vector ngắt `0000:0000–0000:03FF` (tr.15–16), vùng Video RAM `B800h` (tr.11) | Bản đồ 1MB (640K DRAM, 128K Video, 256K ROM) |
| `05_Lap trinh hop ngu.pdf` (`7_Lap trinh hop ngu.pdf`, `.ppt`) | 64 | Lập trình hợp ngữ 8086, `.COM` vs `.EXE`, tập lệnh, ngắt DOS/BIOS | `05` và `7_` có nội dung giống hệt nhau (16,554 ký tự) |
| `8_Bus_MT - Time.pdf` | 49 | Phân phối bus, dải thông bus (tr.8–10, 40–42), ISA/EISA/MCA/VL-Bus/PCI (tr.13–36), cầu nối PCI–ISA (tr.35–36), AGP & PCIe (tr.43–49) | Hình 19.9 (kiến trúc PCI–ISA), Bảng 19.4 (dải thông các bus) |
| `9.IO_8255 s1 - Time.pdf` | 68 | Mạch cổng ra 74LS373 (tr.6–9), các chế độ 8255A (0, 1, 2, BSR, tr.14–18), từ điều khiển I/O (tr.18), nối ghép 8255A trong PC/XT địa chỉ `60h–63h`, từ điều khiển `99h` (tr.58–64) | Hình 12.2 (từ điều khiển 8255), Hình 4.16–4.20 |
| `10_Dinhthoi_8253 - Time.pdf` | 53 | Sơ đồ khối 8253 (tr.6), định địa chỉ cổng (tr.8), từ điều khiển 8253 (tr.9–11), ví dụ giải mã & lập trình (tr.14–16), nối ghép 8253 trong PC/XT `40h–43h`, bộ đếm 0 (`18.2Hz`), bộ đếm 1 (`66.278kHz` làm tươi DRAM), bộ đếm 2 (loa `896Hz` + cổng `61h` PB0/PB1) (tr.37–48) | Hình 9.1, Hình 13.3, Hình 13.4, Hình 13.5 |
| `11.ngat8259 - Time.pdf` | 70 | Ngắt cứng/mềm, bảng vector ngắt, 8259A: từ lệnh `ICW1–ICW4` (tr.40–46), `OCW1–OCW3` (tr.48–49), nối ghép 8259A trên PC/XT `20h/21h` (tr.51–53) | Hình 11-6, Hình 6.6, Hình 11-8, Bảng 11-7 |
| `13 ban phim - Time.pdf` | 100 | Bàn phím, mã quét (scan code), ngắt `INT 09h`, `INT 16h`, bộ đệm 32 byte (`0041Eh–0043Dh`), byte trạng thái bàn phím (`0040:0017h`, `0040:0018h`) | Sơ đồ 2 byte trạng thái bàn phím |
| `13 video - Time.pdf` | 111 | Chế độ văn bản & đồ họa, Video RAM `B8000h` (tr.4, 15–17), bảng chế độ màn hình `00h–13h` (tr.30–33), lập trình `INT 10h` (`AH=00h, 02h, 03h, 06h, 09h, 0Ch, 0Eh, 13h`, tr.34–44), mạch hiển thị 6845 (tr.52–54), Bus AGP 1x–8x (tr.85–111) | Bảng 8.8, Hình 8.6, Hình 8.10–8.18 |
| `14_TTNOiTIEP.pdf` & `.PPT` | 90 | Truyền nối tiếp đồng bộ/không đồng bộ, đơn công/bán song công/song công, RS-232 điện áp (`+3..+25V` = 0, `-3..-25V` = 1) & MC1488/1489/MAX232 (tr.15–16), DTE/DCE & nối ghép 3 dây/bắt tay (tr.19–26), `INT 14h` (`AH=00h..03h`, tr.33–36), UART 8250 (`3F8h–3FDh`, `DLAB`, `LCR 3FBh`, bảng hệ số chia `Xin=1.8432MHz`, tr.42–56) | Hình 9.4, 10.6, 9.7, 9.10, 9.13 |
| `14_USB s2 - Time.pdf` | 45 | USB 1.0/1.1/2.0/3.0, tốc độ 1.5/12/480 Mbps, tô-pô hình sao dạng cây (5 tầng, tối đa 127 thiết bị), cáp 4 dây (Vbus, D+, D-, GND), dài tối đa 5m (30m qua Hub), truyền vi sai chống nhiễu (tr.5–25, 40) | Hình 9.25 (cấu trúc cáp USB), ảnh đầu nối Type A/B |
| `14_DMA_BF_ODIA.PPT` | Slide | Khái niệm DMA, so sánh 8237 (4–10 chu kỳ) vs CPU 8088 (39 chu kỳ), hoạt động `DREQ/HRQ/HLDA/DACK`, 8237 16-bit (kênh 8-bit tối đa 64KB, kênh 16-bit tối đa 128KB), 4 kênh DMA PC/XT & 7 kênh AT | Sơ đồ khối 8237 & nối ghép bus |

### C. Tài liệu thực hành, đề cương cũ & mã nguồn mẫu
- `Huong dan EMUx86.pdf` (18 trang): Hướng dẫn EMU8086, trích xuất thành công 7 ảnh chụp màn hình EMU8086 thực tế (`assets/images/extracted/emu8086_*.png`) bao gồm cửa sổ soạn thảo, thông báo lỗi biên dịch, cửa sổ mô phỏng thanh ghi và cửa sổ cờ `Flags`.
- `LTHTDKTB.pdf` (147 trang): Giáo trình tham khảo Học viện Công nghệ Bưu chính Viễn thông (đọc làm tài liệu tham chiếu bổ sung cho `INT 10h`, `INT 14h`, `8255`, `8253`, `8259`).
- `32A04E3A-3d_1 - SV.doc` (38 câu cũ), `32A04EA3-3d_2 - SV.doc` (28 câu cũ), `32A04EA3-4d-bt - SV.docx` (21 câu bài tập cũ), `Phần 1..5.doc/.docx`: Đề cương phiên bản cũ và khung thang điểm tham khảo.
- `tailieu/CTMT/KT_Laptrinh - Gui SV/.../Vidu/*.asm`: 7 chương trình Assembly mẫu (`hello.asm`, `inbangma.asm`, `inketiep.asm`, `innguoc.asm`, `inxau.asm`, `pheptru.asm`, `thumuc.asm`).

## 3. Các nội dung cần mô phỏng trực quan và công cụ giải nhanh

Qua phân tích 66 câu đề cương, 2 nội dung khó và mang tính cốt lõi cần **mô phỏng tương tác** là:
1. **Mô phỏng Intel 8086:** Phục vụ trực tiếp Phần 1 (Câu 2, 5, 6, 7, 8, 10, 11, 14), Phần 2 (Câu 8) và Phần 3 (Câu 1–18).
2. **Mô phỏng Truyền thông nối tiếp UART / RS-232:** Phục vụ trực tiếp Phần 2 (Câu 4, 9, 20) và Phần 3 (Câu 12–16).

Đồng thời trích xuất **8 dạng tính toán trọng tâm** thành 8 công cụ giải nhanh và bộ sinh bài tập ngẫu nhiên:
1. Hệ đếm & số bù 1 / bù 2 (kiến thức nền kiểm tra giá trị cờ & thanh ghi).
2. Địa chỉ vật lý 20-bit & các cặp địa chỉ logic `Seg:Off` (Phần 1 Câu 2, 5, 6, 7, 8, 11).
3. Tính 6 cờ trạng thái 8086 sau phép `ADD`/`SUB` (Phần 1 Câu 10).
4. Bảng Vector Ngắt IVT (`INT nnh → 4 × nnh`) (Phần 2 Câu 6, 7; Phần 3 Câu 17, 18).
5. Địa chỉ Video RAM & Byte thuộc tính màu (Phần 1 Câu 23; Phần 2 Câu 11, 17; Phần 3 Câu 4, 5, 8).
6. Chu kỳ bus 4T/Wait-state & Dải thông Bus / AGP (Phần 1 Câu 20, 21, 25, 27; Phần 2 Câu 12, 13).
7. Tính hệ số chia & từ điều khiển 8253, 8255A, 8259A, UART 8250 (Phần 2 Câu 2, 3; Phần 3 Câu 10–18).
8. Tính số chip nhớ, cấp giải mã & đường địa chỉ RAM/ROM (Phần 1 Câu 24, 28).
