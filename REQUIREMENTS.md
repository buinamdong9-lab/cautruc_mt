# REQUIREMENTS.md — Yêu cầu chức năng và phi chức năng

## 1. Thứ tự ưu tiên thiết kế

1. **Tính chính xác** (công thức, phép toán hệ 16/2, mặt nạ bit, cờ 8086, khung RS-232, mã Assembly `.COM`).
2. **Đầy đủ kiến thức** (100% 66 câu hỏi trong 3 đề cương chính thức + lý thuyết trọng tâm từ bài giảng).
3. **Khả năng ôn tập** (học nhanh + giải thích chi tiết + lỗi thường gặp + đánh dấu đã học + ôn lại câu sai).
4. **Khả năng tương tác** (bài tập tự chấm + sinh đề ngẫu nhiên, mô phỏng 8086, mô phỏng UART RS-232, 8 công cụ giải nhanh, thi thử).
5. **Hiệu năng** (tải nhanh, web tĩnh hoàn toàn, lưu tiến độ bằng `localStorage`).
6. **Giao diện** (gọn gàng, dễ đọc, có thanh điều hướng trái, tìm kiếm toàn trang, hỗ trợ máy tính & điện thoại, chế độ sáng/tối).

## 2. Yêu cầu chức năng bắt buộc (FR)

### FR-01: Trang tổng quan (Dashboard)
- Hiển thị danh sách các chuyên đề/phần ôn tập và tiến độ theo từng phần.
- Hiển thị tổng số câu hỏi đề cương (`66`), số câu đã ôn tập, số bài tập đã hoàn thành, tỷ lệ hoàn thành (`%`).
- Hiển thị danh sách câu hỏi/bài tập người dùng trả lời sai nhiều hoặc đánh dấu khó để ôn lại nhanh.
- Truy cập nhanh các bài tập trọng tâm và xuất/nhập tiến độ học tập.

### FR-02: Ôn tập theo đề cương (Chức năng trọng tâm nhất)
- Giữ nguyên cấu trúc 3 phần và nguyên văn 66 câu hỏi (Phần 1: 28 câu, Phần 2: 20 câu, Phần 3: 18 câu).
- Lọc theo Phần (1/2/3), theo mức độ (`Bắt buộc phải nhớ`, `Cần hiểu bản chất`, `Cần luyện tập`, `Kiến thức bổ sung`), theo trạng thái (`Tất cả`, `Chưa học`, `Đã học`, `Cần xem lại`).
- Mỗi câu hiển thị đầy đủ 10 trường:
  1. Nguyên văn câu hỏi & số thứ tự gốc.
  2. Đáp án ngắn gọn (học nhanh).
  3. Giải thích chi tiết từng bước.
  4. Công thức cần nhớ (hiển thị qua KaTeX).
  5. Hình ảnh / sơ đồ minh họa (SVG trực quan hoặc ảnh gốc trích xuất).
  6. Ví dụ áp dụng (hoặc mã nguồn `.COM` đầy đủ chú thích với Phần 3).
  7. Những lỗi thường gặp khi làm bài thi.
  8. Bài tập / công cụ / mô phỏng liên quan (liên kết chuyển nhanh).
  9. Nguồn tài liệu gốc (tên file + số trang/slide + nút mở PDF đúng trang).
  10. Nút đánh dấu `Đã học` và `Đánh dấu khó / xem lại`.

### FR-03: Hệ thống kiến thức lý thuyết
- Chỉ tổng hợp các chuyên đề thực sự có trong đề cương và bài giảng gốc (9 chuyên đề: Hệ máy tính & Von Neumann; CPU 8086/8088 & Pipeline; Bus hệ thống & Chipset; Bộ nhớ PC/XT & Giải mã; Tập lệnh Assembly & `.COM`/`.EXE`; Vào/ra, 8255A & 8253; Ngắt, IVT, Stack & 8259A; Video, Bàn phím & DMA; Truyền thông nối tiếp RS-232/8250 & USB).
- Có mục lục neo, bảng tra cứu nhanh thanh ghi/cổng/ngắt và sơ đồ chuẩn.

### FR-04: Hệ thống bài tập
- Phân loại theo dạng toán trọng tâm xuất hiện trong đề cương và theo mức độ khó (`Cơ bản`, `Trung bình`, `Nâng cao`).
- Mỗi dạng có: kiến thức sử dụng, công thức tổng quát, quy trình giải, ví dụ mẫu, trường hợp đặc biệt, bài tập tự luyện cố định và **bộ sinh bài tập ngẫu nhiên bằng JavaScript** (không dùng AI API).
- Không hiển thị lời giải trước khi người dùng yêu cầu; cho phép nhập đáp án, kiểm tra kết quả, xem gợi ý, mở từng bước giải, làm lại, đánh dấu khó và luyện riêng danh sách câu làm sai.

### FR-05: Mô phỏng Intel 8086
- Hiển thị: `AX, BX, CX, DX` và byte cao/thấp (`AH/AL..DH/DL`), `CS, DS, SS, ES`, `IP, SP, BP, SI, DI`, cờ trạng thái (`CF, PF, AF, ZF, SF, OF, TF, IF, DF`), bộ nhớ (hex dump + địa chỉ logic `Seg:Off` và địa chỉ vật lý 20-bit), Stack (`SS:SP`), mã lệnh Assembly & màn hình đầu ra giả lập cơ bản (`INT 10h`/`INT 21h`).
- Hỗ trợ: sửa trực tiếp thanh ghi (chuyển đổi HEX/DEC/BIN), nạp bài tập mẫu từ đề cương (ví dụ Phần 1 Câu 2, 6, 8, 10; Phần 3 ví dụ vòng lặp/stack), thực thi từng lệnh (`Step`), chạy liên tục (`Run`), đặt lại (`Reset`), tô sáng thanh ghi/cờ/ô nhớ vừa thay đổi.
- Hỗ trợ chính xác các lệnh trọng tâm: `MOV`, `XCHG`, `LEA`, `ADD`, `ADC`, `SUB`, `SBB`, `INC`, `DEC`, `NEG`, `CMP`, `AND`, `OR`, `XOR`, `NOT`, `TEST`, `SHL`, `SHR`, `PUSH`, `POP`, `JMP`, `JE/JZ`, `JNE/JNZ`, `JC`, `JNC`, `JS`, `JNS`, `JO`, `JNO`, `JL`, `JLE`, `JG`, `JGE`, `JB`, `JBE`, `JA`, `JAE`, `LOOP`, `CLI`, `STI`, `CLC`, `STC`, `CLD`, `STD`, `NOP`, `HLT`, và giả lập cơ bản `INT 21h`/`INT 10h`.

### FR-06: Mô phỏng Truyền thông nối tiếp (UART / RS-232)
- Cấu hình: Baud rate (300–115200), số bit dữ liệu (5/6/7/8), Start bit (1), Stop bit (1/1.5/2), Parity (None/Odd/Even), ký tự/byte truyền (nhập ASCII hoặc HEX, có preset sẵn `'b'` = `62h` từ Phần 2 Câu 4 và `'C'` = `43h` từ Phần 2 Câu 9), tốc độ hoạt ảnh, tùy chọn mô phỏng lỗi Parity hoặc Framing.
- Hiển thị trực quan bằng SVG/Canvas: Thiết bị gửi (DTE/UART TX), Đường truyền, Thiết bị nhận (RX), khung bit theo đúng thứ tự LSB trước, giản đồ mức điện áp RS-232 (`+12V` = logic `0`, `-12V` = logic `1`, trạng thái rảnh `Idle/Mark = -12V`) song song với mức TTL (`0V`/`+5V`), thanh ghi dịch phát/nhận, thông số tốc độ baud vs bit rate vs tốc độ dữ liệu hữu ích, thời gian truyền 1 khung, hiệu suất truyền (`%`) và trạng thái lỗi.
- Điều khiển: Chạy (`Play`), Tạm dừng (`Pause`), Chạy từng bit (`Step Bit`), Đặt lại (`Reset`).

### FR-07: Công cụ giải nhanh bài tập
- 8 công cụ sát đề cương:
  1. Đổi cơ số (`BIN/OCT/DEC/HEX`) & số bù 1, bù 2 (8/16-bit).
  2. Tính địa chỉ vật lý 20-bit & sinh các địa chỉ logic 8086.
  3. Tra cứu & tính ô nhớ Bảng Vector Ngắt (IVT `INT nnh`).
  4. Tính địa chỉ Video RAM (chế độ văn bản 80×25 / 40×25) & giải mã/tạo Byte thuộc tính màu.
  5. Tính hệ số chia & từ điều khiển bộ định thời 8253 + bộ chia baud UART 8250 (`1.8432 MHz`).
  6. Bộ mã hóa từ điều khiển 8255A (I/O & BSR) và từ lệnh khởi tạo 8259A (`ICW1–ICW4`).
  7. Tính thời gian chu kỳ Bus 8086/8088 (có/không Wait-state `TW`) & Dải thông Bus / AGP.
  8. Tính số chip nhớ, số cấp giải mã & phân bổ bit địa chỉ RAM/ROM.
- Mỗi công cụ đều hiển thị **công thức tổng quát → bước thay số → kết quả cuối cùng**.

### FR-08: Trắc nghiệm và Thi thử
- Ngân hàng câu hỏi đa dạng định dạng: 1 đáp án, nhiều đáp án, đúng/sai, điền kết quả, đọc trạng thái thanh ghi/cờ, bài tập tính toán.
- 2 chế độ: Luyện tập theo chuyên đề và Thi thử tổng hợp (tùy chọn số câu, thời gian, mức độ khó).
- Sau khi nộp bài: chấm điểm, thống kê đúng/sai, hiển thị đáp án đúng + lời giải chi tiết, lưu câu sai vào `localStorage` và gợi ý câu đề cương cần ôn lại.

### FR-09: Thư viện tài liệu
- Liệt kê đầy đủ tài liệu PDF, hình ảnh trích xuất EMU8086/USB và mã mẫu `.asm`.
- Tích hợp trình xem PDF trực tiếp bằng **PDF.js**, hỗ trợ nhảy thẳng tới đúng trang từ nút `"Mở nguồn PDF"` trong các câu hỏi đề cương và hỗ trợ nhập mật khẩu `123` cho `p1.pdf`–`p5.pdf`.
- Tìm kiếm tài liệu theo tên hoặc chủ đề.

## 3. Yêu cầu phi chức năng (NFR)
- **NFR-01:** Chạy thuần tĩnh trên trình duyệt hiện đại (Chrome, Edge, Firefox) không cần server backend.
- **NFR-02:** Lưu trữ tiến độ bền vững qua `localStorage` (có namespace rõ ràng, hỗ trợ Export/Import JSON và Reset).
- **NFR-03:** Responsive trên desktop (≥1024px) và mobile (<768px với menu trượt bên trái).
- **NFR-04:** Hỗ trợ chuyển đổi giao diện Sáng / Tối (`Light` / `Dark`).
- **NFR-05:** Không dùng thư viện nặng; chỉ tải CDN nhẹ có fallback cho KaTeX (hiển thị công thức) và PDF.js (xem PDF).
