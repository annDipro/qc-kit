---
description: Chấm nhanh ảnh chụp UI đã code so với màn Figma theo thẻ 6 tiêu chí, phát hiện chỉ dựa trên những gì nhìn thấy. Trả lời trong chat. Cần so chính xác từng px trên trang web thật thì dùng /ui-compare.
---

So nhanh bằng mắt một ảnh chụp UI đã code với frame Figma nó phải giống. Dùng khi chỉ có ảnh chụp (app mobile, bản build gửi qua chat) hoặc cần xem nhanh trước khi chạy `/ui-compare`.

## Cách dùng

```
/qc-review [<link Figma | node id>] [<file ảnh>]
```

| Input | Bắt buộc | Nội dung |
|---|---|---|
| target | Không | Frame Figma mà UI phải giống: link có `node-id` hoặc id `12:34`. Bỏ trống: frame đang chọn |
| file ảnh | Không | Ảnh chụp UI đã code. Bỏ trống: ảnh QC dán trong chat. Không có ảnh nào thì hỏi QC rồi dừng |

## Các bước

1. Bước 0 của `/qc-audit` (figma-console, tìm frame); không cần `check_design`. Chỉ đọc design.
2. `get_screenshot` frame Figma; đọc ảnh UI. Hai ảnh không phải cùng một màn, hoặc độ rộng khác hẳn (mobile so với desktop) thì nói rõ và dừng.
3. So từ trên xuống, từng khối, rồi chi tiết trong từng khối. Cần số đo để chứng minh (cỡ chữ, màu, khoảng cách) thì đọc khối đó bằng `get_design_context` (`compact: true`).

## Kết quả (chỉ thẻ này)

| Tiêu chí | Kết luận | Phát hiện |
|---|---|---|
| 1. Bố cục và khoảng cách | Đạt / Có vấn đề | … |
| 2. Chữ (font, cỡ, độ đậm, xuống dòng) | | |
| 3. Màu | | |
| 4. Nội dung chữ | | |
| 5. Component và trạng thái | | |
| 6. Icon và hình ảnh | | |

Quy tắc:
- Mỗi phát hiện nói **ở đâu** và **khác gì**, dựa trên thứ nhìn thấy trong hai ảnh hoặc số đo đọc từ Figma; không đoán phần nằm ngoài ảnh.
- **Không chấm điểm.** Kết thúc bằng một câu kết luận.
- Ảnh chụp có tỉ lệ khác design thì không kết luận lệch vài px; ghi "cần đo bằng `/ui-compare`" cho các nghi ngờ về khoảng cách nhỏ.
- Muốn lưu thành bug thì QC chạy `/gen-bug-report` với các phát hiện đã xác nhận.
