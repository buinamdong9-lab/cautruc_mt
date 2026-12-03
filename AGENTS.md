# AGENTS.md — Quy tắc làm việc dành cho AI Agent

Tài liệu này quy định các nguyên tắc bắt buộc khi bảo trì, mở rộng hoặc kiểm thử website ôn tập môn **Cấu trúc máy tính**.

## 1. Nguyên tắc về nguồn kiến thức và tính chính xác

1. **Thứ tự ưu tiên nguồn bắt buộc:**
   - Ưu tiên 1: 3 file đề cương chính thức (`Phan 1_BVXL_HTHT-3d.pdf`, `Phan 2_VaoRa-3d.pdf`, `Phan 3_BaiTap_LT-4d.pdf`).
   - Ưu tiên 2: Bộ bài giảng gốc của giảng viên trong `tailieu/` (`01_HeMTCB`, `02_8086 Time`, `4.HOTROBUS_2`, `4_Chipset`, `5-6.bonho`, `5-6_Bonho - Time_2`, `8_Bus_MT`, `9.IO_8255`, `10_Dinhthoi_8253`, `11.ngat8259`, `13 ban phim`, `13 video`, `14_TTNOiTIEP`, `14_USB`, `14_DMA_BF_ODIA`, `05_Lap trinh hop ngu`, `Huong dan EMUx86`).
   - Ưu tiên 3: Đề thi & đáp án cũ (`p1.pdf`–`p5.pdf`, mật khẩu `123`) và mã mẫu `.asm` trong `tailieu/CTMT/.../Vidu/`.
   - Ưu tiên 4: Kiến thức bổ sung bên ngoài — **bắt buộc ghi nhãn rõ `"Kiến thức bổ sung"`**, tuyệt đối không gán nguồn về tài liệu gốc.
2. **Kiểm chứng số học và kỹ thuật:**
   - Khi đối chiếu với `p1.pdf`–`p5.pdf`, phải kiểm tra lại phép tính, mặt nạ bit và mã thanh ghi vì bộ đáp án cũ có một số lỗi đánh máy (đã ghi nhận cụ thể trong `SOURCE_ANALYSIS.md`).
   - Mọi đáp án phải ghi rõ tên tệp nguồn và số trang/slide tương ứng.
3. **Không bỏ sót câu hỏi đề cương:** Giữ nguyên tổng số **66 câu hỏi** (Phần 1: 28, Phần 2: 20, Phần 3: 18), đúng số thứ tự và nguyên văn đề bài.

## 2. Quy tắc kiến trúc và mã nguồn

1. **Công nghệ thuần:** HTML5, CSS3, JavaScript thuần (ES Modules). Không dùng backend, không dùng SQL, không dùng framework phức tạp.
2. **Tách biệt rõ ràng:**
   - HTML khung: `index.html`.
   - Giao diện: `css/styles.css`, `css/components.css`.
   - Dữ liệu nội dung: tách hoàn toàn vào `data/*.json` (không hardcode toàn bộ kiến thức trong JS).
   - Logic tính toán & mô phỏng thuần túy: `js/core/` (không thao tác DOM trực tiếp).
   - Logic hiển thị từng trang: `js/views/`.
3. **Giới hạn kích thước module:** Ưu tiên mỗi file JS dưới ~300 dòng, mỗi module đảm nhiệm một chức năng chính, không lặp lại code.
4. **Kiểm tra đầu vào & không có chức năng giả:**
   - Mọi ô nhập ở công cụ tính, bài tập và mô phỏng phải validate dữ liệu (HEX/DEC/BIN, miền giá trị) và báo lỗi tiếng Việt rõ ràng.
   - Không tạo nút bấm chết hoặc chức năng mô phỏng giả.
5. **Bảo mật:** Không đưa mật khẩu quản trị, API key hay service account vào mã nguồn frontend.

## 3. Quy trình cập nhật

- Khi sửa dữ liệu trong `data/*.json`, phải chạy script kiểm tra hợp lệ JSON và đối chiếu đủ 66 câu đề cương.
- Khi sửa logic mô phỏng 8086, UART hoặc công cụ tính toán, phải chạy lại toàn bộ ca kiểm thử trong `TEST_CASES.md`.
- Mọi thay đổi tiến độ cần cập nhật vào `TASKS.md`.
