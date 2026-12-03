# QUESTION_BANK.md — Thiết kế Ngân hàng Câu hỏi và Hệ thống Bài tập

## 1. Cấu trúc dữ liệu Đề cương (`data/outline-part1.json`, `part2`, `part3`)

Mỗi trong 66 câu hỏi đề cương chuẩn có lược đồ JSON thống nhất:

```json
{
  "id": "P1-10",
  "part": 1,
  "number": 10,
  "points": 3,
  "level": "practice",
  "levelLabel": "Cần luyện tập",
  "topic": "CPU 8086 & Thanh ghi cờ",
  "question": "Nguyên văn câu hỏi trong file đề cương PDF...",
  "quickAnswer": "Tóm tắt ngắn gọn các ý ăn điểm để học thuộc nhanh...",
  "detailedExplanation": ["Bước/ý 1...", "Bước/ý 2..."],
  "formulas": ["\\text{Địa chỉ vật lý} = \\text{Segment} \\times 16 + \\text{Offset}"],
  "diagramId": "flags_8086",
  "image": "assets/images/extracted/emu8086_p8_1.png",
  "example": "Ví dụ áp dụng hoặc mã nguồn Assembly .COM đầy đủ chú thích",
  "commonMistakes": ["Lỗi thường gặp 1...", "Lỗi thường gặp 2..."],
  "relatedLinks": [
    { "label": "Chạy thử trên Mô phỏng 8086", "route": "#/sim-8086?preset=p1_q10" }
  ],
  "sources": [
    { "file": "Phan 1_BVXL_HTHT-3d.pdf", "pages": "Trang 2", "pageNum": 2 },
    { "file": "02_8086 Time.pdf", "pages": "Slide 48–52", "pageNum": 48 }
  ],
  "isSupplementary": false
}
```

### Phân loại 4 mức độ bắt buộc
- `must_memorize` — **Bắt buộc phải nhớ** (định nghĩa, sơ đồ, bản đồ nhớ, địa chỉ cổng chuẩn PC/XT).
- `understand` — **Cần hiểu bản chất** (pipeline EU/BIU, tách bus ALE/DEN, làm tươi DRAM, truyền vi sai USB, DMA).
- `practice` — **Cần luyện tập** (tính địa chỉ 20-bit, 6 cờ trạng thái, IVT, Video RAM, chu kỳ bus/Wait-state, giải mã chip nhớ, vẽ sóng RS-232, 18 bài Assembly `.COM`).
- `supplementary` — **Kiến thức bổ sung** (mở rộng/ghi chú kỹ thuật ngoài tài liệu gốc, luôn gắn nhãn rõ ràng).

## 2. Hệ thống Bài tập tự luyện & Bộ sinh đề ngẫu nhiên (`data/exercises.json` + `js/core/exercise-gen.js`)

Gồm **8 dạng bài tập trọng tâm**, mỗi dạng có: kiến thức sử dụng, công thức tổng quát, quy trình giải, ví dụ mẫu, trường hợp đặc biệt, bài tập mẫu cố định và **nút "Sinh bài ngẫu nhiên mới"** bằng thuật toán JS thuần:

| Mã dạng | Tên dạng bài tập | Bộ sinh ngẫu nhiên JS |
|---|---|---|
| `EX-ADDR` | Tính địa chỉ vật lý 20-bit & địa chỉ logic `Seg:Off` 8086 | Sinh ngẫu nhiên Segment/Offset hoặc địa chỉ vật lý 20-bit |
| `EX-FLAGS` | Xác định 6 cờ trạng thái (`CF, PF, AF, ZF, SF, OF`) sau `ADD`/`SUB` 8-bit | Sinh cặp toán hạng 8-bit HEX và tự tính chuẩn 6 cờ + từng bit nhị phân |
| `EX-IVT` | Xác định 4 ô nhớ trong Bảng Vector Ngắt (`INT nnh`) | Sinh số hiệu ngắt `00h–FFh`, chấm địa chỉ Offset & Segment |
| `EX-VRAM` | Tính địa chỉ logic Video RAM (`B800:xxxx`) & Byte thuộc tính màu | Sinh tọa độ `(dòng, cột)` chế độ `80×25`/`40×25` & cặp màu chữ/nền |
| `EX-BUS` | Tính thời gian chu kỳ bus 4T, Wait-state `TW` & Dải thông Bus/AGP | Sinh tần số `f` (MHz), độ rộng bus, thời gian truy cập RAM |
| `EX-MEM` | Giải mã chip nhớ RAM/ROM (số vi mạch, bit chọn chip & chọn ô) | Sinh vùng nhớ & dung lượng chip (`4K×8`, `8K×8`, `16K×8`, `32K×8`) |
| `EX-CHIPS` | Tính từ điều khiển 8255A, hệ số chia 8253, hệ số chia UART 8250 & ICW 8259A | Sinh cấu hình cổng 8255A, tần số ra 8253, baud rate 8250, hoặc cấu hình 8259A |
| `EX-UART` | Tính khung truyền RS-232, bit Parity, thời gian truyền & hiệu suất | Sinh ký tự ASCII, cấu hình 7/8 bit, Even/Odd/None, 1/2 stop, baud rate |

## 3. Ngân hàng Trắc nghiệm & Thi thử (`data/quiz.json`)

Thiết kế **45 câu hỏi chuẩn hóa** phủ toàn bộ 9 chuyên đề và đủ các loại định dạng yêu cầu:
- `single` — Trắc nghiệm một đáp án đúng (A/B/C/D).
- `multiple` — Chọn nhiều đáp án đúng (checkbox).
- `boolean` — Đúng / Sai.
- `fill` — Điền kết quả trực tiếp (HEX/DEC, tự chuẩn hóa chữ hoa/thường và hậu tố `h`).
- `register` — Đọc trạng thái thanh ghi / cờ sau đoạn lệnh 8086 (hiển thị khối mã Assembly + bảng thanh ghi đầu vào).
- `image` — Câu hỏi kèm sơ đồ SVG / ảnh chụp EMU8086 / đầu nối USB.
- `calc` — Bài tập tính toán nhanh có lời giải từng bước sau khi nộp.

### Chế độ thi thử
- **Luyện tập theo chuyên đề:** Chọn 1 hoặc nhiều chuyên đề, chọn độ khó (`Tất cả`, `Cơ bản`, `Trung bình`, `Nâng cao`), chấm ngay từng câu hoặc cuối bài.
- **Thi thử tổng hợp:** Tùy chọn số câu (`10`, `20`, `30`, `45`), thời gian (`10`, `20`, `30`, `45` phút), trộn câu ngẫu nhiên. Sau khi nộp: hiển thị điểm thang 10, danh sách câu sai (tự động đưa vào mục "Câu hay sai" ở Trang tổng quan), lời giải chi tiết và nút nhảy thẳng sang câu đề cương liên quan để ôn lại.
