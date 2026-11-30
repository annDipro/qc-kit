---
description: Soát design một màn Figma trước khi viết test case — layout, độ tương phản, vùng chạm, câu chữ, state component, prototype. Chỉ đọc, không sửa design. Có --module thì ra báo cáo .md và .html trong testing/[module]/.
---

Soát một frame Figma bằng các tool của figma-console, xác nhận bằng ảnh chụp, rồi viết báo cáo cho QC. Mọi dòng trong báo cáo là **phát hiện cần xác nhận**, không phải bug đã chốt.

## Cách dùng

```
/qc-audit [<link Figma | node id>] [--module <module>]
```

| Input | Bắt buộc | Nội dung |
|---|---|---|
| target | Không | Link Figma có `node-id` (`?node-id=12-34` là node `12:34`) hoặc id dạng `12:34`. Bỏ trống: frame đang chọn trong Figma |
| `--module` | Không | Lưu báo cáo vào `testing/[module]/`. Bỏ trống: chỉ trả lời trong chat |

## Bước 0 — Điều kiện (dừng và báo rõ nếu thiếu)

1. **figma-console:** gọi `list_files`. Chưa kết nối thì dừng, nhắn QC: mở file Figma, chạy **Plugins → Development → Figma MCP Console** và giữ cửa sổ plugin mở. Không có tool `check_design` thì dừng, nhắn QC cập nhật figma-mcp-console (`npx figma-mcp-console@latest`) rồi kết nối lại bằng `/mcp`. Lệnh này cần plugin; **không** dùng connector Figma chính thức thay thế.
2. **Frame:** từ link hoặc id; nhiều file đang mở thì truyền `file` (file có key hoặc tên khớp link) ở mọi lần gọi. Không có target thì `get_selection`: đúng một frame thì dùng, không có hoặc nhiều frame thì hỏi QC frame nào.
3. **Ngôn ngữ chữ trên màn:** đọc mục `Locale` trong `CLAUDE.md`. `JP` thì soát câu chữ theo danh sách tiếng Nhật trong `/qc-copy`; các quy tắc tiếng Việt của `check_design` (`tone_mark`, `mixed_address`) không áp dụng. Locale trống thì theo ngôn ngữ của chữ trên màn.
4. **Có `--module`:** tạo `testing/[module]/` nếu chưa có. `N = max(1, <next-version> - 1)` với `python3 -I .claude/scripts/module_files.py next-version testing/[module]`; đường dẫn báo cáo lấy bằng `module_files.py path testing/[module] design-audit N`. Đã có file cùng version thì ghi đè và nêu một dòng trong tóm tắt.

**Chỉ đọc:** không tạo, di chuyển, đổi tên, đổi màu hay xoá gì trong design. Không cần bật hay tắt công tắc Read-only của plugin.

## Bước 1 — Thu thập

1. `check_design` trên frame: nhóm layout, contrast, touch, copy, hardcoded.
2. `get_component_states` trên frame: state mà bộ component định nghĩa nhưng màn này không hiện (mỗi state là một test case spec có thể bỏ sót), và instance bị sửa tay (`overrides`: layer nào, trường nào).
3. Prototype: `get_prototype_links` trên frame. Có link thì chạy `check_prototype` với `node_id` là section chứa frame (`parentId` của frame, nếu là section), không thì cả page. Chỉ giữ phát hiện liên quan tới frame này (link đi ra, link đi tới, flow bắt đầu ở đây); flow chưa đặt tên trên page gom thành một dòng. Link có `action: NODE` mà **không có `destinationId`** là link chưa nối màn đích: báo thành phát hiện (`check_prototype` hiện chưa bắt loại này).
4. Chữ: `get_design_context` với `compact: true`, `visible_only: true`, `depth: 30`. Kết quả quá dài thì ghi ra file bằng `out` (trong `testing/[module]/audit/` nếu có module) rồi đọc phần `text`. Rà câu chữ theo mục "Rà soát" của `/qc-copy`.

## Bước 2 — Xác nhận bằng ảnh

`get_screenshot` cả frame (`max_dimension` 1000), và chụp phóng to (`scale` 3) từng layer có phát hiện còn nghi ngờ. Quy tắc có thể sai; các trường hợp hay gặp:
- `clipped` / `overflow` **bên trong instance icon, logo** (hiệu ứng blur, mask tràn khung có chủ ý): ảnh hiện đúng thì loại.
- `low_contrast` của chữ trang trí, watermark, placeholder mờ có chủ ý: đánh dấu "hỏi designer", không xếp vào bug.
- `small_target` của instance tên giống nút nhưng không bấm được: loại.

Phát hiện bị loại ghi vào mục "Đã loại" kèm lý do. **Không thêm phát hiện cho đủ số.**

## Bước 3 — Báo cáo

Viết bằng tiếng Việt (theo quy ước `CLAUDE.md`); giữ nguyên chữ gốc trên màn (tiếng Nhật, tiếng Anh…) trong ngoặc kép.

Đầu báo cáo, bảng: Màn hình (tên frame), Link Figma, node id, file Figma, Ngày, Công cụ (`check_design`, `get_component_states`, `check_prototype`, ảnh chụp), Locale.

1. **Tóm tắt:** số phát hiện theo mục, 2–3 phát hiện quan trọng nhất.
2. **Có thể là bug** (người dùng sẽ thấy hỏng: chữ bị cắt, chữ khó đọc, nút quá nhỏ để chạm, màn cụt, link chưa nối). Mỗi mục `DA-xx`: **Item** (tên layer, id) / **Vấn đề** (số đo cụ thể: px, tỉ lệ tương phản) / **Cách kiểm tra** / **Người xử lý** (designer, dev, BA).
3. **Hỏi designer:** state còn thiếu, state vẽ tay (instance bị ghi đè), câu chữ hoặc định dạng không thống nhất, màu và chữ đặt tay không theo style/variable. Cùng mẫu `DA-xx`.
4. **Gợi ý test case:** bảng `| Nhóm | Điều kiện / thao tác | Kết quả mong đợi | Nguồn |`, một dòng cho mỗi state component chưa hiện, mỗi đường đi prototype, mỗi màn lỗi liên quan có trên page. Nguồn ghi layer, state hoặc tên màn. QC dùng bảng này khi chạy `/gen-tcs` hoặc `/update-tcs` (dán vào phần spec bổ sung); hai lệnh đó không tự đọc file audit.
5. **Đã loại:** phát hiện của tool bị loại sau khi xem ảnh, mỗi dòng một lý do.
6. **Chưa kiểm:** chữ trên ảnh hoặc gradient (tool bỏ qua độ tương phản), layer ẩn, nhóm quy tắc không áp dụng cho locale, mọi thứ tool báo là bỏ qua.

Có `--module` thì ghi file, rồi chạy `node .claude/scripts/ui_compare/report_html.mjs --md <file .md>` để có bản `.html` cùng tên. Không có `--module` thì trả lời trong chat theo cùng cấu trúc.

## Bước 4 — Tóm tắt trong chat

Số phát hiện theo mục, các mục "Có thể là bug", đường dẫn `.md` và `.html` (nếu có). Nhắc QC: xác nhận với designer các mục "Hỏi designer" trước khi viết test case.

## Output

`testing/[module]/[module]-design-audit-vN.md` và `.html` (khi có `--module`).
