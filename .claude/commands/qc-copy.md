---
description: Soát câu chữ trên một màn Figma — thuật ngữ không thống nhất, nút và thông báo lỗi mơ hồ, chính tả, định dạng số/ngày/tiền, cách xưng hô; theo Locale trong CLAUDE.md (tiếng Việt hoặc tiếng Nhật). Chỉ đọc, chỉ gợi ý sửa.
---

Soát câu chữ của một frame Figma: phần theo quy tắc lấy từ `check_design`, phần cần hiểu nghĩa do AI rà. Kết quả là bảng gợi ý sửa; **không** sửa chữ trong Figma.

## Cách dùng

```
/qc-copy [<link Figma | node id>] [--module <module>] [--glossary <file>]
```

| Input | Bắt buộc | Nội dung |
|---|---|---|
| target | Không | Link Figma có `node-id` hoặc id `12:34`. Bỏ trống: frame đang chọn |
| `--module` | Không | Lưu vào `testing/[module]/[module]-copy-audit-vN.md` (N tính như `/qc-audit`, loại file `copy-audit`). Bỏ trống: trả lời trong chat |
| `--glossary` | Không | File thuật ngữ hoặc spec của dự án. Có thì thuật ngữ trong file được ưu tiên hơn chữ trên màn |

## Bước 0 — Điều kiện

Giống Bước 0 của `/qc-audit` (figma-console và `check_design`, tìm frame, đọc `Locale` trong `CLAUDE.md`, version file khi có `--module`). Chỉ đọc design.

## Bước 1 — Lấy chữ

1. `check_design` trên frame; các phát hiện nhóm `copy` coi như đã có (với locale `JP`, bỏ `tone_mark` và `mixed_address` vì đó là quy tắc tiếng Việt).
2. `get_design_context` với `compact: true`, `visible_only: true`, `depth: 30`. Ghi lại mỗi đoạn chữ thuộc loại nào: nút, nhãn, tiêu đề, thông báo lỗi, placeholder, chú thích.
3. Có `--glossary` thì đọc file đó trước.
4. `get_screenshot` cả frame để thấy chữ xuống dòng thế nào và đọc trong ngữ cảnh.

## Bước 2 — Rà soát

**Chung cho mọi ngôn ngữ**
- Một hành động hoặc đối tượng gọi nhiều cách (Lưu / Ghi lại / Cập nhật; 保存 / 登録 / 更新; Khách hàng / Người dùng).
- Nút không nói rõ điều sẽ xảy ra; thông báo lỗi không nói cách khắc phục.
- Placeholder lặp lại đúng nhãn; dấu bắt buộc (`*`, 必須) dùng không đồng nhất.
- Số, ngày, tiền, đơn vị viết nhiều kiểu trên cùng màn.
- Chữ xuống dòng giữa một từ hoặc để sót một ký tự ở dòng cuối (xem trên ảnh).
- Lẫn ngôn ngữ (tiếng Anh sót lại trong màn tiếng Việt/Nhật, hoặc ngược lại).

**Tiếng Việt** (Locale trống, chữ tiếng Việt)
- Lỗi chính tả, sai dấu, dấu đặt hai kiểu (Xoá / Xóa).
- Xưng hô lẫn lộn (bạn / quý khách / anh chị).
- Viết hoa không thống nhất (Viết Hoa Mỗi Chữ cạnh Viết hoa chữ đầu); dấu chấm cuối nhãn chỗ có chỗ không.

**Tiếng Nhật** (Locale `JP`)
- 表記ゆれ: cùng một từ viết khác nhau (お問い合わせ / お問合せ; サーバ / サーバー; メールアドレス / メアド).
- Lẫn です・ます và だ・である trong cùng màn.
- 全角 / 半角 lẫn lộn: số, chữ Latin, dấu cách, dấu ngoặc (（）/ ()), katakana nửa độ rộng.
- Dấu câu: 。、 lẫn với ．，; dấu chấm cuối nhãn nút.
- Ngắt dòng vi phạm 禁則 (dấu 。、」 đứng đầu dòng) hoặc tách giữa một từ (「く/ださい」).
- Kính ngữ không thống nhất giữa các thông báo.

## Bước 3 — Kết quả

Bảng, mỗi vấn đề một dòng, gom theo loại vấn đề, loại xuất hiện nhiều nhất lên đầu:

| # | Layer (id) | Chữ hiện tại | Vấn đề | Gợi ý |
|---|---|---|---|---|

Giữ nguyên chữ gốc trong cột "Chữ hiện tại" và "Gợi ý"; phần giải thích viết tiếng Việt. Gợi ý chỉ là đề xuất cho designer hoặc BA, ghi rõ khi một gợi ý phụ thuộc thuật ngữ chưa được chốt. Cuối bảng: các phát hiện quy tắc đã loại (kèm lý do) và phần chưa kiểm (chữ nằm trong ảnh, layer ẩn).

Có `--module` thì ghi file rồi chạy `node .claude/scripts/ui_compare/report_html.mjs --md <file .md>`; trả lời trong chat số vấn đề theo loại và đường dẫn file.

## Output

`testing/[module]/[module]-copy-audit-vN.md` và `.html` (khi có `--module`).
