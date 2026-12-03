# ARCHITECTURE.md — Kiến trúc Website

## 1. Tổng quan kiến trúc

Website được thiết kế theo mô hình **Static Single-Page Application (SPA) thuần JavaScript (ES Modules)**, sử dụng điều hướng bằng hash (`#/dashboard`, `#/outline`, `#/theory`, `#/exercises`, `#/sim-8086`, `#/sim-uart`, `#/tools`, `#/quiz`, `#/library`), hoàn toàn tách biệt giữa:

- **Tầng dữ liệu (`data/`):** Các tệp JSON lưu toàn bộ 66 câu đề cương, 9 chuyên đề lý thuyết, ngân hàng bài tập, ngân hàng trắc nghiệm và danh mục thư viện tài liệu.
- **Tầng lõi tính toán & mô phỏng (`js/core/`):** Chứa thuật toán thuần JavaScript, không phụ thuộc DOM (trình lưu trạng thái `localStorage`, bộ máy tìm kiếm toàn cục, bộ thực thi CPU 8086, mô hình toán học UART/RS-232, bộ công thức giải nhanh & sinh bài tập ngẫu nhiên, bộ vẽ sơ đồ SVG kỹ thuật).
- **Tầng giao diện (`js/views/` + `css/`):** Các module hiển thị từng màn hình, đọc dữ liệu từ tầng lõi và cập nhật giao diện sạch sẽ.

```
cautrucontap/
├── index.html                  # Shell HTML5, thanh điều hướng trái, ô tìm kiếm, nạp KaTeX & PDF.js
├── css/
│   ├── styles.css              # Biến màu Light/Dark, layout responsive, typography
│   └── components.css          # Card, badge mức độ, bảng thanh ghi, modal PDF, quiz, canvas/SVG
├── data/
│   ├── outline-part1.json      # 28 câu Đề cương Phần 1 (VXL 8086, Bus, Bộ nhớ)
│   ├── outline-part2.json      # 20 câu Đề cương Phần 2 (Vào/ra, 8255, 8253, RS-232, Ngắt, Video, USB, DMA)
│   ├── outline-part3.json      # 18 câu Đề cương Phần 3 (Lập trình Assembly .COM)
│   ├── theory.json             # 9 chuyên đề lý thuyết bám sát bài giảng
│   ├── exercises.json          # Các dạng bài tập mẫu, quy trình giải, câu tự luyện & cấu hình sinh ngẫu nhiên
│   ├── quiz.json               # Ngân hàng câu hỏi trắc nghiệm (nhiều định dạng)
│   └── library.json            # Danh mục PDF, ảnh EMU8086/USB và mã nguồn .asm
├── js/
│   ├── app.js                  # Bộ khởi tạo, tải JSON, định tuyến hash, tìm kiếm toàn cục, đổi theme
│   ├── core/
│   │   ├── storage.js          # Quản lý tiến độ localStorage, câu sai, đánh dấu khó, Export/Import
│   │   ├── render-utils.js     # Escape HTML, render KaTeX an toàn, tạo badge/link nguồn PDF
│   │   ├── diagrams.js         # Thư viện sơ đồ SVG chuẩn xác theo bài giảng (Von Neumann, EU/BIU, Memory Map, 74LS138, 8255/8253/8259, DTE/DCE, Stack, Pipeline)
│   │   ├── sim8086-engine.js   # Bộ mô phỏng CPU Intel 8086 (thanh ghi, cờ, bộ nhớ 1MB giả lập, stack, trình dịch & chạy từng bước)
│   │   ├── uart-engine.js      # Bộ tính toán khung truyền UART, điện áp RS-232/TTL, parity, framing, hiệu suất
│   │   ├── calculators.js      # Logic tính toán từng bước cho 8 công cụ giải nhanh
│   │   └── exercise-gen.js     # Bộ sinh bài tập ngẫu nhiên & chấm đáp án tự động
│   └── views/
│       ├── dashboard.js        # Trang tổng quan tiến độ & lối tắt
│       ├── outline.js          # Ôn tập 66 câu đề cương (lọc, học nhanh/chi tiết, đánh dấu)
│       ├── theory.js           # Chuyên đề lý thuyết & bảng tra nhanh
│       ├── exercises.js        # Luyện tập từng dạng, gợi ý/từng bước giải, sinh đề ngẫu nhiên
│       ├── sim8086-view.js     # Giao diện trình mô phỏng 8086 (thanh ghi, cờ, bộ nhớ, stack, preset đề cương)
│       ├── sim-uart-view.js    # Giao diện mô phỏng UART/RS-232 (Canvas/SVG sóng thời gian, chạy từng bit)
│       ├── tools-view.js       # Giao diện 8 công cụ giải nhanh bài tập
│       ├── quiz-view.js        # Luyện theo chuyên đề & thi thử có đồng hồ, chấm điểm chi tiết
│       └── library-view.js     # Thư viện tài liệu & trình xem PDF.js trực tiếp (hỗ trợ mở đúng trang & mật khẩu)
├── assets/
│   └── images/extracted/       # Ảnh gốc trích xuất từ Huong dan EMUx86.pdf & 14_USB s2 - Time.pdf
└── tailieu/                    # Thư mục tài liệu gốc của giảng viên (PDF, PPT, DOC, ASM)
```

## 2. Luồng dữ liệu và trạng thái

1. Khi mở trang, `app.js` tải song song các file JSON từ `data/` vào một đối tượng `APP_DATA` trong bộ nhớ (kèm cache tại phiên làm việc).
2. Toàn bộ trạng thái cá nhân của sinh viên được lưu tại `localStorage` dưới khóa `ctmt_study_state_v1`:
   ```json
   {
     "theme": "light",
     "learnedOutline": ["P1-01", "P2-04"],
     "hardOutline": ["P1-28"],
     "completedExercises": ["EX-01"],
     "hardExercises": ["EX-05"],
     "wrongItems": [
       { "id": "Q-03", "type": "quiz", "topic": "8086", "title": "...", "wrongCount": 2, "lastWrong": "..." }
     ],
     "quizHistory": []
   }
   ```
3. Tìm kiếm toàn cục: chuẩn hóa chuỗi không dấu tiếng Việt, quét đồng thời trên 66 câu đề cương, 9 chuyên đề lý thuyết, bài tập và danh mục tài liệu.
4. Công thức toán học: viết dưới dạng LaTeX trong JSON, tự động render qua KaTeX (`renderMathInElement`), có cơ chế fallback hiển thị text dễ đọc nếu chạy hoàn toàn offline không có mạng.
5. Trình xem PDF: dùng PDF.js mở trực tiếp các đường dẫn tương đối `tailieu/<tên_file>.pdf#page=N`; nếu tệp có mật khẩu (như `p1.pdf`–`p5.pdf`), PDF.js kích hoạt hộp nhập mật khẩu ngay trên giao diện.

## 3. Khả năng mở rộng phân quyền Firebase (Giai đoạn tùy chọn)

Thiết kế sẵn điểm cắm tại `js/core/storage.js`:
- Hiện tại dùng `localStorage` hoàn toàn độc lập.
- Nếu sau này cần phân quyền Admin/Student và đồng bộ tiến độ đám mây, chỉ cần bổ sung một adapter Firebase Authentication + Firestore (kèm Firestore Security Rules & Storage Security Rules kiểm soát quyền ở phía server, không dựa vào ẩn nút ở frontend), đồng thời di chuyển tài liệu bảo mật khỏi thư mục public sang Firebase Storage.
