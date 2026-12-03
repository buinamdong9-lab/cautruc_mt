# Website Ôn Tập Môn Cấu Trúc Máy Tính

Website tĩnh hỗ trợ sinh viên ôn thi môn **Cấu trúc máy tính** (hệ vi xử lý Intel 8086/8088, hệ thống hỗ trợ, bộ nhớ, vào/ra, vi mạch 8255A, 8253, 8259A, UART 8250/RS-232, USB, DMA, Video/Bàn phím và lập trình hợp ngữ Assembly `.COM`), bám sát **100% 3 đề cương ôn tập chính thức (66 câu hỏi)** và bộ bài giảng gốc trong thư mục `tailieu/`.

## 1. Phạm vi nội dung chính thức

Website giải chi tiết và đối chiếu nguồn trang/slide cho toàn bộ **66 câu hỏi** thuộc 3 đề cương chính thức:

| Phần | File đề cương gốc | Số câu | Trọng số | Nội dung chính |
|---|---|---:|---:|---|
| Phần 1 | `tailieu/Phan 1_BVXL_HTHT-3d.pdf` | 28 câu | 3 điểm/câu | Kiến trúc Von Neumann, CPU 8086/8088, EU/BIU, pipeline, thanh ghi & 6 cờ, địa chỉ logic/vật lý, `.COM`/`.EXE`, Bus hệ thống, ALE/DEN, chu kỳ bus 4T, bản đồ bộ nhớ PC/XT 1MB, SRAM/DRAM, giải mã 74LS138 |
| Phần 2 | `tailieu/Phan 2_VaoRa-3d.pdf` | 20 câu | 3 điểm/câu | Lệnh `IN`/`OUT`, I/O riêng vs ánh xạ bộ nhớ, 8255A, 8253, RS-232/UART, bảng vector ngắt (IVT), ngắt cứng/mềm, Stack, Video RAM & byte thuộc tính, AGP, dải thông Bus, Cầu Bắc/Nam, USB, bàn phím, DMA 8237 |
| Phần 3 | `tailieu/Phan 3_BaiTap_LT-4d.pdf` | 18 câu | 4 điểm/câu | Lập trình hợp ngữ `.COM`: đồ họa `INT 10h/13h`, văn bản `INT 10h` (`02h`, `09h`, `0Eh`, `13h`), bàn phím `INT 16h`/`21h`, loa PC cổng `61h`, 8255A, 8253, COM1 qua `INT 14h` & trực tiếp 8250 (`3F8h–3FDh`), ngắt mềm `INT 50h`, PIC 8259A |

## 2. Chức năng chính của Website

1. **Trang tổng quan (Dashboard):** Thống kê tiến độ học 66 câu đề cương, số bài tập đã hoàn thành, tỷ lệ hoàn thành, danh sách câu hay làm sai, lối tắt bài tập trọng tâm và nút xuất/nhập tiến độ JSON.
2. **Ôn tập theo đề cương (66/66 câu):** Giữ nguyên số thứ tự và nguyên văn đề cương, gồm đáp án học nhanh, giải thích chi tiết từng bước, công thức KaTeX, sơ đồ minh họa SVG/ảnh bài giảng, ví dụ áp dụng, lỗi thường gặp, nguồn tài liệu (tên file + số trang/slide), phân loại mức độ và nút đánh dấu đã học.
3. **Hệ thống kiến thức lý thuyết:** Tổng hợp theo 9 chuyên đề bám sát bài giảng gốc.
4. **Hệ thống bài tập tự luyện & sinh đề ngẫu nhiên:** Phân loại theo dạng toán trọng tâm, có nhập đáp án, kiểm tra tự động, gợi ý, mở từng bước giải (không lộ đáp án trước), đánh dấu câu khó và luyện lại câu sai.
5. **Mô phỏng Intel 8086 (giáo dục):** Hiển thị đầy đủ thanh ghi 16/8-bit, đoạn, con trỏ, 9 cờ, bộ nhớ, Stack, địa chỉ logic/vật lý; hỗ trợ chạy từng bước, tải bài tập mẫu từ đề cương (`MOV`, `ADD`, `SUB`, `INC`, `DEC`, `CMP`, `AND`, `OR`, `XOR`, `NOT`, `SHL`, `SHR`, `PUSH`, `POP`, `JMP`, `JZ/JE`, `JNZ/JNE`, `JC`, `JNC`, `JL`, `JG`, `LOOP`, `INT` cơ bản).
6. **Mô phỏng Truyền thông nối tiếp UART / RS-232:** Cấu hình baud rate, số bit dữ liệu (5–8), start bit, stop bit (1–2), parity (None/Odd/Even), dữ liệu truyền; vẽ giản đồ thời gian chuẩn RS-232 (`+12V` = logic 0, `-12V` = logic 1) và TTL, thứ tự LSB trước, tính thời gian truyền, hiệu suất, lỗi parity/framing, chế độ chạy/tạm dừng/từng bit/reset.
7. **Công cụ giải nhanh bài tập:** 8 máy tính có trình bày công thức và từng bước thay số (đổi cơ số & bù 1/2, địa chỉ vật lý/logic 8086, bảng vector ngắt IVT, Video RAM & byte thuộc tính, bộ đếm 8253 & hệ số chia UART 8250, từ điều khiển 8255A & ICW 8259A, chu kỳ bus/Wait-state & dải thông Bus/AGP, giải mã chip nhớ RAM/ROM).
8. **Trắc nghiệm & Thi thử:** Ngân hàng câu hỏi bám sát tài liệu gốc (một đáp án, nhiều đáp án, đúng/sai, điền kết quả, đọc trạng thái thanh ghi, bài tập tính toán), chế độ luyện theo chuyên đề & thi thử có đồng hồ đếm ngược, chấm điểm và chỉ ra nội dung cần ôn lại.
9. **Thư viện tài liệu & Xem PDF trực tiếp:** Tích hợp PDF.js mở trực tiếp toàn bộ PDF trong `tailieu/` tới đúng trang liên quan (hỗ trợ nhập mật khẩu `123` cho `p1.pdf`–`p5.pdf`), xem ảnh trích xuất EMU8086/USB và tải mã nguồn mẫu `.asm`.

## 3. Hướng dẫn chạy Website

Website hoàn toàn là **web tĩnh** (HTML5 + CSS + JavaScript thuần ES Modules, lưu tiến độ bằng `localStorage`, không cần backend hay cơ sở dữ liệu).

### Chạy cục bộ (khuyên dùng để dùng ES Modules và tải JSON/PDF không bị chặn CORS)
Mở terminal tại thư mục gốc dự án và chạy một trong hai lệnh sau:

```bash
# Cách 1: Dùng Python 3
python -m http.server 8080

# Cách 2: Dùng Node.js
npx serve -l 8080 .
```

Sau đó mở trình duyệt tại: `http://localhost:8080`

### Triển khai tĩnh
Có thể đẩy toàn bộ thư mục lên GitHub Pages, Netlify, Cloudflare Pages hoặc Firebase Hosting mà không cần bước build.

> **Lưu ý về tài liệu có mật khẩu:** Các tệp `p1.pdf`–`p5.pdf` trong `tailieu/` được đặt mật khẩu `123`. Trong mục **Thư viện tài liệu**, trình xem PDF.js hỗ trợ nhập mật khẩu trực tiếp trên trình duyệt (không lưu khóa bí mật hệ thống).
