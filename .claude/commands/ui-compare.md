---
description: So sánh design Figma (expect) với UI web thật (actual) theo từng kích thước màn hình, ra danh sách nghi bug UI (thừa/thiếu item, vị trí, kích thước, khoảng cách, màu, chữ, viền, bo góc, ảnh) kèm ảnh bằng chứng. So từ khung tổng thể đến chi tiết. Chạy một mạch, không dừng hỏi giữa chừng. Chỉ web (app để sau); chưa so trạng thái hover/lỗi/rỗng.
skills:
  - ui_compare
---

Thực hiện quy trình trong skill `ui_compare` cho một module. Kết quả là `testing/[module]/[module]-uicompare-vN.md` và các file trung gian trong `testing/[module]/uicompare/vN/`. Mọi dòng trong báo cáo là **nghi bug**, QC xác nhận rồi mới chuyển `/gen-bug-report`.

## Cách dùng

```
/ui-compare <module> --url <URL> --sizes <size>=<node Figma>[,<size>=<node Figma>...] [--steps <file.json>] [--storage <file>] [--tol 1] [--color-tol 2]
```

| Input | Bắt buộc | Nội dung |
|---|---|---|
| `<module>` | Có | Tên thư mục `testing/[module]/` (chưa có thì tạo) |
| `--url` | Có | URL trang web thật (QC tự đăng nhập nếu cần, xem `--storage`) |
| `--sizes` | Có | Mỗi kích thước ghép với 1 frame Figma. `<node Figma>` là link Figma có `node-id` hoặc id dạng `5532:43972`. Ví dụ `1440=<link>,375=<link>`. Link có dạng `?node-id=5532-43972` thì đổi `-` thành `:` |
| `--steps` | Không | File JSON các bước thao tác trước khi đo (mở tab, bấm nút...), xem skill |
| `--storage` | Không | File trạng thái đăng nhập của Playwright. QC tự đăng nhập, **không gửi mật khẩu hay token vào chat** |
| `--tol`, `--color-tol` | Không | Dung sai vị trí/kích thước (mặc định 1px) và màu (mặc định 2/kênh) |

Thiếu `<module>`, `--url` hoặc `--sizes` thì hỏi user, không đoán. Đây là chỗ duy nhất hỏi trước khi chạy; sau đó chạy một mạch, **không dừng duyệt cặp ghép**.

## Bước 0 — Điều kiện (dừng và báo rõ nếu thiếu)

1. **Script:** có `.claude/scripts/ui_compare/node_modules` không (chạy `ls`). Chưa có thì dừng, in lệnh để QC chạy một lần:
   `cd .claude/scripts/ui_compare && npm install && npx playwright install chromium` (cần Node >= 18). **Không tự cài**: cài gói là hành động trên máy QC.
2. **Figma MCP:** (kiểm tra cả khi bắt đầu từng bước cần gọi: plugin figma-console và giới hạn lượt gọi có thể mất giữa chừng)  dùng Figma MCP chính thức, hoặc figma-console nếu đã kết nối (plugin trong Figma Desktop; dùng khi hết lượt gọi của connector chính thức, xem cách lấy dữ liệu trong skill). Gọi `create_session` với file key lấy từ link Figma; lỗi hoặc chưa kết nối thì dừng, trỏ QC tới hướng dẫn ở `README.md` (cách 1 hoặc cách 2).
3. **Version và thư mục:** tạo `testing/[module]/` nếu chưa có (script `module_files.py` báo lỗi "Không phải thư mục" nếu thư mục chưa tồn tại). `N = max(1, <kết quả next-version> - 1)` với `python3 -I .claude/scripts/module_files.py next-version testing/[module]` (module chưa có file TC/analysis thì N = 1). Thư mục làm việc `D = testing/[module]/uicompare/vN`; tạo nếu chưa có. Đã có file cùng version thì **ghi đè** (đúng quy ước README), nêu việc này một dòng trong tóm tắt.

## Bước 1 — Với từng kích thước trong `--sizes`

Làm đúng thứ tự dưới đây; các lệnh chạy từ thư mục gốc project, `U = .claude/scripts/ui_compare`.

1. **Hình học Figma (file gốc).** Nếu figma-console đang mở trên chính file gốc (`list_files` thấy key trùng): làm theo mục **1b** trong skill (một lần `get_design_context` không `compact` → `D/figma-src/original-<size>.json` → `figma_meta.mjs --source original`), khi đó bước 5 chỉ còn phần ảnh. Nếu không: `get_metadata` cho node của size đó, ghi XML vào `D/meta-<size>.xml` (chỉ cần khung, các khối lớn và 3 hàng đầu của danh sách lặp; ghi vào báo cáo nếu design có nhiều hàng hơn phần đã lưu), rồi `node U/figma_meta.mjs --in D/meta-<size>.xml --out D/figma-<size>.json --source original --file-key <key trong link Figma> --file-name <tên file>`.
2. **Đo web thật.** `node U/dom_extract.mjs --url <URL> --width <size> --out D/dom-<size>.json` (kèm `--steps`, `--storage` nếu có). Sau lệnh, đọc `page.url` trong `dom-<size>.json`: khác URL đã nhập (bị chuyển sang trang đăng nhập...) thì dừng, báo QC dùng `--storage`.
3. **Nhìn cả hai bên.** Chụp frame Figma bằng `get_screenshot` (để xem, `maxDimension` 1024) và đọc ảnh `D/dom-<size>.png`. Dùng hai ảnh này cùng hai file JSON để hiểu cấu trúc trước khi ghép.
4. **Ghép cặp** theo skill; dùng `node U/dom_find.mjs` để tra phần tử web (theo chữ, thẻ, cây con hoặc khung số đo) thay vì đọc cả file JSON, và đối chiếu bằng ảnh trước khi kết luận một khối là "thiếu" (tìm theo chữ có thể sót) (vai trò cấu trúc, không theo chữ của dữ liệu động), ghi `D/pairs-<size>.json` (mảng cặp, hoặc `{pairs, exclude}` khi cần loại phần tử khỏi phạm vi). **`pairs` chỉ đúng với đúng file `dom-<size>.json` đã đo**: nếu đo lại web thì kiểm lại từng cặp (chỉ số phần tử có thể đã đổi, dùng `dom_find.mjs --box`):
   - Ghép đủ **khung (level 1), khối lớn (2), bên trong khối (3)** và các item chi tiết (4) đáng so.
   - Danh sách/bảng lặp: chỉ ghép **tối đa 3 hàng đầu**, ghi `skip: ["cao"]` ở khối chứa, và khai báo phần còn lại trong `exclude` kèm lý do (ví dụ `{"domChildrenOf": <i của khối chứa hàng>, "keep": 3, "reason": "Chỉ so 3 hàng đầu"}`, thêm `figmaChildrenOf` cho phía Figma nếu đã lưu các hàng đó). **Không dùng `exclude` cho phần tử chỉ vì ghép không được.**
   - Chữ cố định cần đối chiếu (nút, nhãn, tiêu đề): ghi `checkText: true`; phải có `text` cho node chữ Figma tương ứng.
   - Khối có ở design mà không có trên web: `dom: null`; khối ở trên bị thiếu làm các khối dưới lệch dọc: gán `shiftBy`.
   - Không chắc cặp nào thì `match: "thấp"`; **không dừng hỏi**, cặp đó vào mục "Chưa chắc ghép" của báo cáo.
5. **Style, chữ và ảnh từ Figma cho các cặp đã ghép** (bỏ qua con của khối không ghép được). Làm đúng theo mục "Lấy dữ liệu Figma" trong skill:
   - **Cách A (connector chính thức):** đọc guidance `figma-design-to-code` (resource `skill://figma/figma-design-to-code/SKILL.md`) trước khi gọi `get_design_context`, nhưng **không sinh code**: chỉ lấy style. Gọi `excludeScreenshot: true` ở **cấp khối vừa**, quy đổi Tailwind sang `style`, điền `text` cho node chữ cần so, rồi `figma_meta.mjs --out D/figma-<size>.json --styled-subtree <id khối đã gọi>`.
   - **Cách B (figma-console, khi hết lượt gọi hoặc không có quyền plugin trong file gốc):** lưu JSON thô vào `D/figma-src/`, gợi ý ánh xạ (`--suggest-map`), duyệt, rồi `--merge --source copy --map ...` với `dataTypes: ["style", "text"]`.
   - Với node nhỏ (nút, nhãn, ô, ảnh; tối đa khoảng 30 node): nếu figma-console chạy được thì một lần `download_assets` cho tất cả, `format: "PNG"`, `scale: 1`, `path: "D/figma-img/<id, dấu ':' đổi thành '-'>.png"` (xem mục 3 trong skill). Không thì `get_screenshot` của connector chính thức với `maxDimension = ceil(max(rộng, cao)) + 16` để ra đúng tỉ lệ 1:1, tải về `D/figma-img/<id, dấu ':' đổi thành '-'>.png` bằng `curl -f -L`. URL ảnh có hiệu lực ngắn, coi như bí mật, không đưa vào báo cáo.
   - Gặp rate limit: dừng gọi thêm, dùng phần đã lấy hoặc chuyển cách B, ghi vào báo cáo "chưa lấy style cho: …". Không đoán style.
   - **Hết lượt gọi hoặc mất kết nối ngay ở bước 1 (khung hình học):** hình học chỉ được lấy từ file gốc, nên nếu chưa có `meta-<size>.xml` thì **dừng và báo QC** (không lấy hình học từ bản copy). Nếu đã có dữ liệu đã lưu từ lần chạy trước (`meta-<size>.xml`, `figma-src/`, `figma-img/`) thì dùng lại và ghi rõ trong báo cáo dữ liệu nào dùng lại, lấy lúc nào.
6. **So số liệu và ảnh.**
   `node U/compare.mjs --figma D/figma-<size>.json --dom D/dom-<size>.json --pairs D/pairs-<size>.json --out D/result-<size>.json` (thêm `--tol`, `--color-tol` nếu QC truyền),
   `node U/pixel_diff.mjs --figma D/figma-<size>.json --dom D/dom-<size>.json --pairs D/pairs-<size>.json --shot D/dom-<size>.png --figma-img D/figma-img --out D/pixel-<size>` (ra `pixel.json`, `act-img/`, `diff/`, `diff-strict/` trong thư mục đó),
   `node U/coverage.mjs --result D/result-<size>.json --figma D/figma-<size>.json --pixel D/pixel-<size>/pixel.json --out D/coverage-<size>` (ra `coverage-<size>.json` và `coverage-<size>.md`; thoát mã 3 nếu số liệu giữa các file không khớp thì dừng và báo QC).

Size nào không có frame Figma (QC không truyền) thì chỉ chạy `dom_extract` và kiểm `page.overflowX`, ghi "chưa so với design".

Lệnh script lỗi: đọc thông báo, sửa nguyên nhân (đường dẫn, id không có trong dữ liệu...) rồi chạy lại một lần; vẫn lỗi thì ghi vào mục "Chưa kiểm" của báo cáo, không bỏ qua im lặng.

## Bước 2 — Phân loại và ghi báo cáo

Đọc `result-<size>.json` và `pixel-<size>/pixel.json`, rồi viết `testing/[module]/[module]-uicompare-vN.md` (đường dẫn lấy bằng `module_files.py path testing/[module] uicompare N`) đúng cấu trúc và mẫu trong skill `ui_compare` (thiếu / thừa / có nhưng sai so với design):

- Mỗi `finding` gom về nguyên nhân gốc (ví dụ đệm trên/dưới lệch cùng nút cao thiếu → một mục), xếp vào **một trong ba loại**: **thiếu** / **thừa** / **có nhưng sai so với design**, và gán nhãn **Người xử lý** (dev / designer / BA / QC; không tự quyết bên nào sai, xem skill). `inherited` không thành mục riêng, chỉ nhắc ở mục gốc.
- **Rà thiếu và thừa, không chép nguyên danh sách của script:** đi qua `elements.unmatchedFigma` (thiếu) và `unmatchedDomCandidates` (thừa), đối chiếu ảnh và DOM, rồi ghi mỗi mục là "đã xác nhận" hay "ứng viên". Khối do dữ liệu động (số hàng, giá trị trong ô, trạng thái) đưa sang mục "Dữ liệu động và trạng thái", không tính vào số đếm.
- Khi nêu nguyên nhân của lệch khoảng cách hoặc đệm, đọc `margin`, `padding`, `gap` của phần tử web trong `dom-<size>.json` (dùng `dom_find.mjs --tree`) và ghi vào dòng "Nguyên nhân" (đã xác minh hay giả thuyết).
- Gán **độ chắc chắn** theo quy tắc trong skill; ghép `match: "thấp"` thì chỉ liệt kê ở "Chưa chắc ghép".
- Mỗi nghi bug viết theo mẫu **Item / Design / Thực tế / Chênh lệch / Cách kiểm tra / Độ chắc chắn / Ảnh**, ngôn ngữ cho QC đọc: nêu rõ cạnh nào, đo từ đâu, đơn vị px, không dùng viết tắt như `px12`, `py6`. Ảnh dẫn bằng đường dẫn tương đối tới `uicompare/vN/pixel-<size>/` (ảnh diff có ý nghĩa mới dẫn; không dẫn ảnh khi diff chỉ là nhiễu).
- Thứ tự file: tóm tắt số mục, thiếu, thừa, có nhưng sai, chưa kiểm, dữ liệu động, rồi **phạm vi và mức độ kiểm tra** (chép nguyên bảng trong `D/coverage-<size>.md`, không tự ước lượng số liệu; giải thích thêm giới hạn bằng lời của QC), cuối cùng là phần đã so và khớp.
- Đầu file ghi: màn hình, link Figma, URL, kích thước đã so, ngày, dung sai, công cụ.
- Nguồn style/chữ (file gốc hay bản copy), cảnh báo ánh xạ (`sourceMappingWarnings`) và kết quả đối chiếu bản copy với bản gốc nếu có: ghi ở đầu file hoặc mục "Chưa kiểm".
- Ứng viên trong `unmatchedDomCandidates` mà AI **chưa** xác nhận được thì liệt kê ở "Chưa kiểm" (mức "ứng viên"), không tự thành mục thừa.
- Mục "Chưa kiểm" luôn có: trạng thái hover/lỗi/rỗng (Pha 2), size không có frame, phần Figma chưa lấy được style, cặp chỉ so 3 hàng đầu, tràn ngang nếu có.

Ghi đè file cùng version nếu đã có. **Không** sửa design, code web hay file ngoài `testing/[module]/`.

## Bước 3 — Tóm tắt trong chat

Ngắn gọn: số mục thiếu / thừa / có nhưng sai (và theo kích thước, theo người xử lý), 2–3 nghi bug chắc chắn nhất, số cặp chưa chắc ghép, size nào chưa so, đường dẫn báo cáo. Nhắc QC: xác nhận các nghi bug rồi chạy `/gen-bug-report` cho những bug thật.

## Output

`testing/[module]/[module]-uicompare-vN.md`, `testing/[module]/uicompare/vN/` (JSON trung gian, ảnh Figma, ảnh web đã cắt, ảnh diff).
