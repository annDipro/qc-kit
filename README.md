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
  fig["Design Figma"] -. "soát trước khi viết TC" .-> QA["/qc-audit, /qc-copy"]
  web["Web đã lên môi trường test"] --> C["/ui-compare"]
  C --> B
  G -.-> AU["/gen-automation"]
```

- Đường chính: **phân tích → sinh TC → review → xuất Excel → chạy test → báo bug**.
- Spec đổi giữa chừng: `/update-tcs` ra version mới, rồi review lại.
- `/ui-compare` chạy độc lập, khi web đã lên môi trường test (xem [So UI web với Figma](#so-ui-web-với-figma-ui-compare)).
- `/qc-audit`, `/qc-copy` soát design trước khi viết TC; `/qc-review` xem nhanh một ảnh chụp UI so với Figma.

## Các lệnh

| Lệnh | Dùng khi | Đưa vào | Ra |
|---|---|---|---|
| `/analyze-req` | Có spec mới, trước khi viết TC | Spec (file, link Drive/Backlog, text dán vào), link Figma nếu có | `[module]-analysis-vN.md`: tóm tắt, câu hỏi Q&A cho BA, chỗ spec lệch design, Acceptance Criteria |
| `/gen-tcs` | Đã có analysis (bản đầy đủ), hoặc cần TC nhanh từ spec (bản Quick) | Tên module | `[module]-testcases-vN.md` |
| `/review-tcs` | Sau khi sinh hoặc sửa TC | Tên module | `[module]-review-vN.md` (ngắn, gom theo TC) và `[module]-review-detail-vN.md` (bằng chứng). Không tự sửa TC |
| `/export-xlsx` | TC đã review xong, cần đưa lên Google Sheet | Đường dẫn file `.md` (hoặc tên module), `web` hoặc `app` | `.xlsx` cùng tên, đúng template, giữ dropdown |
| `/update-tcs` | Spec đổi khi TC đã có | File `.xlsx` đang chạy hoặc `.md`, spec mới, `--note` nếu muốn | TC version mới, Changelog, analysis cập nhật. File cũ giữ nguyên |
| `/ui-compare` | So web thật với design | Link web và link Figma (có `node-id`), thứ tự nào cũng được; nhiều màn thì `--batch` | `[module]-uicompare-vN.md` (và `.html`): báo cáo một trang, bảng nghi bug UI kèm ảnh, bảng trạng thái khi thao tác; `-phuluc.md`: số đo chi tiết và phạm vi kiểm tra |
| `/qc-review` | Chỉ có ảnh chụp UI (app, bản build gửi qua chat), cần xem nhanh | Link Figma (hoặc frame đang chọn), file ảnh hoặc ảnh dán vào chat | Thẻ chấm 6 tiêu chí trong chat. Cần đo từng px trên web thật thì dùng `/ui-compare` |
| `/qc-audit` | Soát design trước khi viết TC | Link Figma (hoặc frame đang chọn), `--module` nếu muốn lưu | Danh sách phát hiện: layout, độ tương phản, vùng chạm, câu chữ, state component, prototype. Chỉ đọc design |
| `/qc-copy` | Soát câu chữ trên design | Link Figma, `--glossary` nếu có file thuật ngữ | Bảng gợi ý sửa chữ (thuật ngữ, nút, thông báo lỗi, định dạng số/ngày/tiền) theo Locale |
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
/ui-compare --batch "<link web 1> <link Figma 1>" "<link web 2> <link Figma 2>"
/qc-audit https://www.figma.com/design/<key>/<tên>?node-id=12-34 --module login
/gen-bug-report Trang login bấm Đăng nhập 2 lần thì tạo 2 phiên, Chrome 131, dev
/gen-automation login
```

### Mẹo

- **`/gen-tcs` khi chưa có analysis** sẽ hỏi chạy bản đầy đủ (phân tích trước rồi sinh) hay bản Quick (sinh thẳng từ spec). Bản đầy đủ có Q&A cho BA và trace TC về Acceptance Criteria.
- **Analysis là file để QC sửa.** Đọc Summary, Q&A và Lệch spec ở đầu file; hiểu sai ở Summary thì sửa ngay trong file trước khi `/gen-tcs`.
- Mẹo cho `/ui-compare`: xem mục [So UI web với Figma](#so-ui-web-với-figma-ui-compare).

## So UI web với Figma (`/ui-compare`)

So số đo thật của trang web (Playwright đọc vị trí, kích thước, màu, chữ của từng phần tử) với số đo trong Figma, từ khung tổng thể đến từng item, theo dung sai cố định (lệch tới 1px, màu lệch tới 2 mỗi kênh). Ảnh chỉ dùng làm bằng chứng. Mọi dòng trong báo cáo là **nghi bug**: xem ảnh, xác nhận rồi mới chuyển `/gen-bug-report`.

### Câu lệnh

| Muốn | Gõ |
|---|---|
| Một màn, chế độ kỹ (đo từng phần tử, có so trạng thái) | `/ui-compare <link web> <link Figma>` |
| Một màn, nhanh (so khối lớn và chữ, chỉ đo kỹ chỗ có lệch) | `/ui-compare <link web> <link Figma> --quick` |
| Nhiều màn chạy song song (tối đa 4) | `/ui-compare --batch "<link web 1> <link Figma 1>" "<link web 2> <link Figma 2>"` |
| Nhiều màn, nhanh | `/ui-compare --batch "<web 1> <Figma 1>" "<web 2> <Figma 2>" --quick` |
| Bỏ so trạng thái (focus, lỗi, khoá...) | thêm `--no-states` |
| Thao tác trước khi đo (mở tab, mở menu) | thêm `--steps "bấm tab スポット rồi bấm nút 検索"` |

- Link Figma phải có `node-id` (chuột phải frame → **Copy link to selection**). Trong mỗi cặp, link web và link Figma đặt thứ tự nào cũng được.
- Với `--batch`, **mỗi màn một cặp trong ngoặc kép**; cờ chung (`--quick`, `--no-states`) để ngoài ngoặc.
- Thời gian tham khảo (màn login, form ngắn, 390px, đo ngày 30/11): chế độ kỹ khoảng 5–6 phút một màn, trong đó so trạng thái khoảng 2 phút. Hai màn `--batch` xong trong khoảng 6 phút. `--quick` chưa đo lại.

### Báo cáo đọc thế nào

- **Bảng nghi bug**: mỗi dòng một chỗ lệch, có số design / thực tế, phần tử web cần sửa (thẻ và CSS) và người xử lý. `dev`: số đo rõ, web khác design. `designer`: design tự mâu thuẫn hoặc còn thiếu. `BA`: chưa biết bên nào đúng (chữ, logo, hành vi). `(?)` là chưa chắc.
- **Trạng thái khi thao tác**: lệnh tự liệt kê biến thể của component trong design (focus, đang nhập, lỗi, khoá...) và tạo lại trên web để so. Chỉ báo lệch **mới** của trạng thái; lệch đã có ở màn chính không lặp lại. Dòng "design không có" hoặc "chưa so" là phần QC tự kiểm.
- **Phụ lục** (`-phuluc.md`): số đo từng phần tử, các khác biệt có thể không nhìn thấy (đệm lệch khi kích thước khớp, nền trắng trên trang trắng, khung bọc trong suốt...), phạm vi đã kiểm.
- Mở bản `.html` để xem ảnh design và ảnh web đặt cạnh nhau.

### Lưu ý

- **Design vẽ trạng thái đã nhập** (tên frame kiểu `Login - Fill`): lệnh tự điền dữ liệu giống design trước khi đo, **không bấm nút gửi form**. Phần chỉ hiện sau khi gửi (lỗi đăng nhập sai, lỗi từ máy chủ) ghi vào "Chưa kiểm".
- **Trang cần đăng nhập:** lệnh mở trình duyệt để bạn tự đăng nhập rồi đóng cửa sổ. Không dán mật khẩu vào chat.
- **Menu, dropdown, modal:** gửi kèm link Figma của trạng thái mở và `--steps "bấm …"`.
- **Chưa so tự động, AI xem ảnh để bắt:** link đậm hoặc đổi màu nằm trong câu, bóng và viền khi focus, căn lề chữ, màu chuyển sắc. Nên xem ảnh các dòng này trước khi chuyển bug.
- **Biến thể tên khó hiểu** (ví dụ `Active` bên cạnh `Focused`, `Input`): lệnh không đoán, ghi "chưa so" và một câu hỏi cho designer.
- **Muốn biết design đổi gì so với lần trước:** bấm **Save checkpoint** trong cửa sổ plugin figma-console; lần chạy sau báo số thay đổi ở đầu báo cáo.

## Thư mục kết quả

Mỗi module là một thư mục `testing/[module]/` (tên module = tên thư mục). `testing/` không vào git vì có thể chứa dữ liệu thật.

```
testing/login/
  login-analysis-v1.md          /analyze-req      QC đọc và sửa được
  login-testcases-v1.md         /gen-tcs           QC sửa được
  login-testcases-v1.xlsx       /export-xlsx       bản đưa lên Google Sheet
  login-review-v1.md            /review-tcs
  login-review-detail-v1.md     /review-tcs
  login-uicompare-v1.md (.html)         /ui-compare: báo cáo chính
  login-uicompare-v1-phuluc.md (.html)  /ui-compare: số đo chi tiết, phạm vi kiểm tra
  uicompare/v1/                         ảnh và số đo của /ui-compare (timing.txt nếu có ghi giờ)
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
| `/ui-compare` dừng ở Bước 0, báo không mở được trang (`localhost` từ chối kết nối) | Bật lại dev server của web (ví dụ `npm run dev`), đợi trang mở được rồi gửi lại lệnh |
| Muốn chạy lại từ đầu cho một màn | Xoá `testing/[module]/` rồi chạy lại lệnh (không có cache nào khác) |
| `/export-xlsx` báo thiếu `openpyxl` | `pip3 install openpyxl` |
| Không thấy lệnh khi gõ `/` | Claude Code phải mở ở thư mục gốc qc-kit |
| Không có MCP `figma-console` hoặc `playwright` | Gõ `/mcp` để xem trạng thái; khởi động lại Claude Code ở thư mục qc-kit |

## Cho người sửa kit

- Lệnh nằm ở `.claude/commands/`, quy trình chi tiết ở `.claude/skills/`. `/ui-compare` dùng các script trong `.claude/scripts/ui_compare/` (Node, Playwright).
- Chạy kiểm thử script của `/ui-compare` (không cần mạng hay Figma):
  ```
  for t in .claude/scripts/ui_compare/tests/*_test.mjs; do node "$t"; done
  ```
- `tests/run_injection_tests.mjs` (tiêm lỗi giả vào trang để đo độ chính xác) hiện chỉ viết cho màn danh sách 1440px, chưa dùng được cho màn khác.
- `CLAUDE.md` trong repo là **mẫu trống**: điền cho project của bạn trên máy mình, không commit phần đã điền.
