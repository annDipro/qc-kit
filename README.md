# qc-kit

Bộ lệnh cho QC chạy trong Claude Code: phân tích yêu cầu, sinh và review test case, xuất Excel, so UI web với Figma, viết bug report, chạy automation. Mỗi lệnh là một file trong `.claude/commands/`.

## Bắt đầu

1. Cài [Claude Code](https://docs.claude.com/claude-code), Node.js 18 trở lên, Python 3 có `openpyxl` (`pip3 install openpyxl`, cần cho `/export-xlsx` và `/update-tcs`).
2. Mở terminal ở thư mục qc-kit, gõ `claude`. Chấp nhận các MCP server được hỏi (`playwright`, `figma-console`).
3. Điền `CLAUDE.md` cho project đang test: tên hệ thống, actor, platform (Web/Mobile), locale (`JP` nếu là hệ thống Nhật), business rule chung. Mọi lệnh đọc file này.
4. Cần đọc design thì kết nối Figma, xem [Kết nối Figma](#kết-nối-figma).
5. Dùng `/ui-compare` thì cài script một lần:
   ```
   cd .claude/scripts/ui_compare && npm install && npx playwright install chromium
   ```

Gõ `/` trong Claude Code để thấy danh sách lệnh.

## Quy trình

```mermaid
flowchart LR
  spec["Spec / Figma"] --> A["/analyze-req"]
  A --> G["/gen-tcs"]
  spec -. "Quick, không cần phân tích" .-> G
  G --> R["/review-tcs"]
  R -- "sửa TC theo review" --> X["/export-xlsx"]
  X --> run["Chạy test"]
  run --> B["/gen-bug-report"]
  change["Spec đổi"] --> U["/update-tcs"]
  U --> R
  web["Web đã lên môi trường test"] --> C["/ui-compare"]
  C --> B
  G -.-> AU["/gen-automation"]
```

- Đường chính: **phân tích → sinh TC → review → xuất Excel → chạy test → báo bug**.
- Spec đổi giữa chừng: `/update-tcs` ra version mới, rồi review lại.
- `/ui-compare` chạy độc lập, khi web đã lên môi trường test.

## Các lệnh

| Lệnh | Dùng khi | Đưa vào | Ra |
|---|---|---|---|
| `/analyze-req` | Có spec mới, trước khi viết TC | Spec (file, link Drive/Backlog, text dán vào), link Figma nếu có | `[module]-analysis-vN.md`: tóm tắt, câu hỏi Q&A cho BA, chỗ spec lệch design, Acceptance Criteria |
| `/gen-tcs` | Đã có analysis (bản đầy đủ), hoặc cần TC nhanh từ spec (bản Quick) | Tên module | `[module]-testcases-vN.md` |
| `/review-tcs` | Sau khi sinh hoặc sửa TC | Tên module | `[module]-review-vN.md` (ngắn, gom theo TC) và `[module]-review-detail-vN.md` (bằng chứng). Không tự sửa TC |
| `/export-xlsx` | TC đã review xong, cần đưa lên Google Sheet | Đường dẫn file `.md` (hoặc tên module), `web` hoặc `app` | `.xlsx` cùng tên, đúng template, giữ dropdown |
| `/update-tcs` | Spec đổi khi TC đã có | File `.xlsx` đang chạy hoặc `.md`, spec mới, `--note` nếu muốn | TC version mới, Changelog, analysis cập nhật. File cũ giữ nguyên |
| `/ui-compare` | So web thật với design | Link web và link Figma (có `node-id`), thứ tự nào cũng được | `[module]-uicompare-vN.md` (và `.html`): báo cáo một trang, bảng nghi bug UI kèm ảnh; `-phuluc.md`: số đo chi tiết và phạm vi kiểm tra |
| `/gen-bug-report` | Gặp bug, cần viết ticket | Mô tả lỗi viết sơ, môi trường, ảnh | Bug report đủ bước tái hiện, severity, priority, dán thẳng vào Backlog |
| `/gen-automation` | Muốn chạy tự động bộ TC trên web | Tên module (phải có file TC) | Script Playwright và `[module]-automation-report-vN.md`; assertion fail được báo là nghi bug |

### Câu gõ mẫu

```
/analyze-req testing/login/spec.md https://www.figma.com/design/<key>/<tên>?node-id=12-34
/gen-tcs login
/review-tcs login
/export-xlsx login web
/update-tcs testing/login/login-testcases-v1.xlsx "Mật khẩu tối thiểu đổi từ 8 lên 10 ký tự" --note "BA chốt 21/11"
/ui-compare https://dev.example.com/login https://www.figma.com/design/<key>/<tên>?node-id=12-34
/ui-compare https://dev.example.com/login <link Figma> --quick
/ui-compare --batch "<link web 1> <link Figma 1>" "<link web 2> <link Figma 2>" --quick
/gen-bug-report Trang login bấm Đăng nhập 2 lần thì tạo 2 phiên, Chrome 131, dev
/gen-automation login
```

### Mẹo

- **`/gen-tcs` khi chưa có analysis** sẽ hỏi chạy bản đầy đủ (phân tích trước rồi sinh) hay bản Quick (sinh thẳng từ spec). Bản đầy đủ có Q&A cho BA và trace TC về Acceptance Criteria.
- **Analysis là file để QC sửa.** Đọc Summary, Q&A và Lệch spec ở đầu file; hiểu sai ở Summary thì sửa ngay trong file trước khi `/gen-tcs`.
- **`/ui-compare --quick`** nhanh hơn, so theo khối lớn và so chữ trước, phù hợp lần chạy đầu. Bỏ `--quick` khi cần số đo từng phần tử.
- **Màn ít phần tử (login, form ngắn)** nên chạy `--quick` trước. **Nhiều màn:** dùng `--batch`, các màn chạy song song, bạn làm việc khác trong lúc chờ.
- **Trạng thái khi thao tác** (ô trống, focus, lỗi nhập, nút khoá, hover): `/ui-compare` tự liệt kê và so với biến thể của component trong design, kết quả ở bảng "Trạng thái khi thao tác". Dòng ghi "design không có" hoặc "chưa so" là phần QC cần tự kiểm. Menu, dropdown, modal: gửi kèm link Figma của trạng thái mở và `--steps "bấm …"` để so. Bỏ phần này bằng `--no-states`.
- **Trang cần đăng nhập:** `/ui-compare` mở trình duyệt để bạn tự đăng nhập, không dán mật khẩu vào chat.
- **Mọi dòng trong báo cáo ui-compare là nghi bug.** Xem ảnh, xác nhận rồi mới chuyển `/gen-bug-report`.

## Thư mục kết quả

Mỗi module là một thư mục `testing/[module]/` (tên module = tên thư mục). `testing/` không vào git vì có thể chứa dữ liệu thật.

```
testing/login/
  login-analysis-v1.md          /analyze-req      QC đọc và sửa được
  login-testcases-v1.md         /gen-tcs           QC sửa được
  login-testcases-v1.xlsx       /export-xlsx       bản đưa lên Google Sheet
  login-review-v1.md            /review-tcs
  login-review-detail-v1.md     /review-tcs
  login-uicompare-v1.md         /ui-compare
  uicompare/v1/                 ảnh và số đo của /ui-compare
  diagrams/                     sơ đồ state và luồng dữ liệu của analysis
```

**`N` là số lần spec đổi.** `analysis-v2` và `testcases-v2` cùng là spec bản 2. Review, báo cáo automation đi theo version của file TC.

## Kết nối Figma

Các lệnh đọc design (`/analyze-req`, `/gen-tcs`, `/update-tcs`, `/ui-compare`) cần một trong hai cách dưới đây. Có cả hai thì lệnh ưu tiên cách 2.

### Cách 1: Figma MCP chính thức

- Bật connector Figma chính thức trong Claude và đăng nhập tài khoản Figma có quyền xem file.
- Không cần mở Figma Desktop.
- Có giới hạn lượt gọi theo gói và loại seat; hết lượt giữa chừng thì chuyển sang cách 2.

### Cách 2: figma-console (plugin trong Figma Desktop)

Không giới hạn lượt gọi, và là cách duy nhất có `diff_design` (design đổi gì) và `download_assets` (ảnh 1:1 để so pixel).

1. Server đã khai báo sẵn trong `.mcp.json` (`figma-mcp-console@latest`); mở Claude Code ở thư mục qc-kit và chấp nhận server khi được hỏi.
2. Tải `plugin.zip` của bản mới nhất tại https://github.com/hoangann2000/figma-mcp-console/releases, giải nén.
3. Trong Figma Desktop: **Plugins → Development → Import plugin from manifest…**, chọn `manifest.json` vừa giải nén.
4. Mở file Figma cần đọc, chạy plugin **Figma MCP Console**. Cửa sổ plugin báo **Connected** là dùng được; giữ cửa sổ mở trong lúc chạy lệnh.

Lưu ý:

- Plugin mở ở chế độ **Read-only**; các lệnh của qc-kit chỉ đọc nên cứ để nguyên.
- Cửa sổ plugin báo **Plugin outdated** hoặc **Server outdated**: tải lại `plugin.zip` của bản mới nhất, hoặc khởi động lại Claude Code.
- Muốn `/ui-compare` báo design đổi gì so với một mốc: chọn frame trong Figma rồi bấm **Save checkpoint** trong cửa sổ plugin.

## Lỗi hay gặp

| Hiện tượng | Cách xử lý |
|---|---|
| Lệnh báo chưa đọc được Figma | Mở Figma Desktop, chạy plugin trên đúng file trong link, đợi báo **Connected**. Hoặc bật connector chính thức |
| Connector chính thức báo hết lượt | Chuyển sang cách 2 (figma-console) |
| `/ui-compare` dừng, đòi `npm install` | Chạy lệnh cài ở mục Bắt đầu, bước 5 |
| Trang web chuyển về màn đăng nhập | Đăng nhập trong cửa sổ trình duyệt `/ui-compare` mở ra; lần sau dùng lại phiên đó |
| `/export-xlsx` báo thiếu `openpyxl` | `pip3 install openpyxl` |
| Không thấy lệnh khi gõ `/` | Claude Code phải mở ở thư mục gốc qc-kit |
| Không có MCP `figma-console` hoặc `playwright` | Gõ `/mcp` để xem trạng thái; khởi động lại Claude Code ở thư mục qc-kit |
