# TASKS.md — Danh sách Công việc và Tiến độ Triển khai

## Bảng theo dõi các Giai đoạn

| Giai đoạn | Hạng mục | Trạng thái | Ghi chú |
|---|---|---|---|
| **Giai đoạn 1** | Phân tích toàn bộ tài liệu trong `tailieu/` (giải mã `p1–p5.pdf` với mật khẩu `123`, kiểm tra ảnh EMU8086/USB, đối chiếu 66 câu đề cương) | Hoàn thành | Đã trích xuất và kiểm chứng 100% tài liệu |
| **Giai đoạn 1.5** | Tạo đầy đủ 10 file Markdown thiết kế dự án | Hoàn thành | `README.md`, `AGENTS.md`, `REQUIREMENTS.md`, `ARCHITECTURE.md`, `SOURCE_ANALYSIS.md`, `OUTLINE_MAPPING.md`, `QUESTION_BANK.md`, `SIMULATION_DESIGN.md`, `TEST_CASES.md`, `TASKS.md` |
| **Giai đoạn 2** | Chuẩn hóa dữ liệu: 66 câu đề cương (`outline-part1/2/3.json`), 9 chuyên đề lý thuyết (`theory.json`), 8 dạng bài tập (`exercises.json`), ngân hàng 45 câu trắc nghiệm (`quiz.json`), thư viện tài liệu (`library.json`) & 20 sơ đồ SVG | Hoàn thành | 100% 66/66 câu đề cương đã đối chiếu nguồn |
| **Giai đoạn 3** | Xây dựng khung website tĩnh (`index.html`, `css/`, `js/app.js`, `js/core/storage.js`, tìm kiếm toàn cục, Light/Dark mode) | Hoàn thành | Thuần HTML5/CSS/JS ES Modules |
| **Giai đoạn 4** | Hoàn thiện Trang tổng quan, Ôn tập 66 câu đề cương, Lý thuyết và Hệ thống bài tập (+ sinh đề ngẫu nhiên) | Hoàn thành | Đầy đủ lọc, học nhanh, mở từng bước giải |
| **Giai đoạn 5** | Xây dựng Mô phỏng Intel 8086, Mô phỏng UART RS-232 và 8 Công cụ giải nhanh bài tập | Hoàn thành | Có preset gắn trực tiếp với đề cương |
| **Giai đoạn 6** | Hoàn thiện Trắc nghiệm/Thi thử và Thư viện tài liệu tích hợp PDF.js | Hoàn thành | 45 câu 7 định dạng; mở PDF đúng trang & hỗ trợ mật khẩu |
| **Giai đoạn 7** | Kiểm thử tự động dữ liệu, thuật toán lõi, mô phỏng 8086/74LS138/UART, cú pháp toàn bộ file JS và máy chủ web tĩnh | Hoàn thành | Đạt 100% ca kiểm thử trong `TEST_CASES.md` |
| **Giai đoạn 8** | Bổ sung Mô phỏng mạch giải mã `74LS138` nối ghép `8255A`/`8253`/`8259A` + tính chân địa chỉ & nâng cấp 8086 chạy toàn bộ code ASM trong slide (`MUL/DIV/ROL/ROR/DB/DW/INT 21h`) | Hoàn thành | 15 preset ASM + 7 preset giải mã chân địa chỉ từ slide & đề cương |
| **Giai đoạn 9** | Sẵn sàng triển khai web tĩnh (GitHub Pages / Netlify / Cloudflare Pages / Firebase Hosting) | Sẵn sàng | Tích hợp Firebase Auth/Firestore để ở chế độ tùy chọn trong `storage.js` |

## Nhật ký cập nhật
- Khởi tạo dự án, kiểm kê 45 tệp tài liệu trong `tailieu/`, giải mã thành công 5 đề thi đáp án `p1.pdf`–`p5.pdf`, trích xuất 7 ảnh chụp màn hình EMU8086 & ảnh cổng USB, và hoàn thành 10 tài liệu thiết kế.
- Bổ sung trang mô phỏng mạch giải mã `74LS138` (`js/core/decoder138-engine.js`, `js/views/sim-decoder-view.js`) ghép nối `8237`/`8259A`/`8253`/`8255A` và công cụ tính toán chân địa chỉ theo slide & P3-11/P3-18.
- Nâng cấp bộ mô phỏng 8086 (`js/core/sim8086-engine.js`) hỗ trợ `MUL/IMUL/DIV/IDIV/CBW/CWD`, `ROL/ROR/RCL/RCR/SAR`, khai báo `DB/DW/EQU`, `INT 21h/09h`, log cổng I/O có chú thích chip và nạp 15 bài mẫu ASM từ slide & đề cương.
- Bổ sung chế độ **Chia đôi màn hình Lý thuyết | Slide PDF** (`js/views/pdf-pane.js`, `js/views/theory.js`) với trình xem PDF.js cuộn liên tục, thanh kéo chỉnh tỷ lệ hai khung và 24 nút nhảy đối chiếu đúng trang slide cho toàn bộ 9 chuyên đề lý thuyết.
- Tối ưu tốc độ tải slide PDF (`js/core/pdf-cache.js`, `js/views/pdf-pane.js`, `js/views/library-view.js`, `index.html`, `vercel.json`): bộ nhớ đệm RAM + Cache API giữ PDF sau F5, hàng đợi render ưu tiên trang đích trước, sửa lỗi render thừa trang 1–3 khi nhảy trang, giảm DPR 1.5x, prefetch nền các slide còn lại trong chuyên đề và cache CDN dài hạn trên Vercel.
- Chuẩn hóa lại toàn bộ 18 bài code Assembly `.COM` Phần 3 (`data/outline-part3.json`) bám sát phong cách ngắn gọn trong slide giảng viên (`13 video`, `9.IO_8255`, `10_Dinhthoi_8253`, `11.ngat8259`, `14_TTNOiTIEP`, `p5.pdf`), chú thích tiếng Việt có dấu thẳng hàng, bổ sung tô màu cú pháp Assembly (`highlightAsmHtml`) và nút sao chép code (`renderAsmBlockHtml`).
