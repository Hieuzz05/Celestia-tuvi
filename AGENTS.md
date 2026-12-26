<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Celestia — bối cảnh dự án

Web tử vi cá nhân hoá. Deploy: https://celestia-tuvi.vercel.app · Repo: Hieuzz05/Celestia-tuvi

> **Dự án này do nhiều công cụ AI (Claude, Codex, Gemini) trên nhiều máy cùng phát triển.**
> Đọc **`AI-PHOI-HOP.md`** trước tiên: nhánh nào được đẩy, vùng nào của ai, xử lý xung đột ra
> sao, và luật viết SQL khi nhiều máy dùng chung một database. Bỏ qua tệp đó là sớm muộn ghi đè
> mất việc của máy kia. Quyết định đã có thì tra trên Vibe Board (`T find`), quyết mới thì ghi
> bằng `T answer` / `T decide`; quyết định mới nhất thắng.

Hướng dẫn vận hành đầy đủ (deploy, biến môi trường, Supabase, bật Google SSO, design system,
cấu trúc trang) nằm ở **`HUONG-DAN.md`** — đọc tệp đó trước khi sửa gì lớn.

## Vibe Board — bảng task chung mọi máy (BẮT BUỘC)

Chủ dự án theo dõi việc đã / đang / sẽ làm của mọi dự án trên **Vibe Board** (repo private
`github.com/Hieuzz05/vibe-board`), đồng bộ giữa các máy qua git. AI trên máy nào cũng phải ghi vào đó.

1. **Đầu phiên, kiểm máy đã cài chưa:** có tệp `D:/VibeDashboard/task.mjs` (máy không có ổ D thì
   `~/VibeDashboard/task.mjs`) là đã cài. Chưa có thì cài TRƯỚC khi làm việc:
   ```bash
   git clone https://github.com/Hieuzz05/vibe-board.git D:/VibeDashboard
   node D:/VibeDashboard/setup.mjs --by "<Claude|Codex> (máy N)"   # không biết N thì hỏi chủ dự án một câu
   ```
   `setup.mjs` chép luật đầy đủ vào chỉ dẫn toàn cục của Claude Code và Codex, có hiệu lực từ phiên sau.
   Phiên đang chạy thì đọc luật ở `D:/VibeDashboard/RULE.md` và làm theo luôn.
2. **Đã cài:** `git -C D:/VibeDashboard pull -q`; `RULE.md` vừa đổi thì chạy lại `setup.mjs`.
3. **Ghi theo `RULE.md`:** nhận việc, mỗi mốc, chờ duyệt, chờ nghiệm thu, dừng giữa chừng. Mô tả đủ các mục
   (mục tiêu, bối cảnh, làm gì, xong khi…), viết cho chủ dự án đọc. Mã dự án: `celes`. Repo ở chỗ khác
   `D:/SAPP BA/tuvi-ai` thì chạy `node D:/VibeDashboard/task.mjs project --id celes --repo "<đường dẫn>"` một lần.

## Hai quyết định không được tự đổi

1. **Ngân sách = 0.** Mọi dịch vụ mới phải nằm trong free tier.
2. **Celestia là thương hiệu, Celes là người dùng trò chuyện cùng.** Người dùng "hỏi Celes",
   không "hỏi AI", không "hỏi Celestia".

> **Không có phái chuẩn.** Luật cũ "Nam phái làm chuẩn, Bắc phái chỉ đối chiếu" đã BỎ (chủ dự án,
> xác nhận lại 26/10/2026). Luận được dùng kỹ thuật của mọi phái (Tứ Hoá phái, phi hoá, lưu tứ hoá…).
> Kho tri thức không lọc theo hệ phái; mọi nguồn dùng được cho mọi phần, kể cả vận hạn
> (`docs/chien-luoc/kho-tri-thuc-to-be-2026-10.md`).
> Cách an sao đang chạy trong `lib/tuvi/` vẫn giữ; đổi nó là việc `[CODE]` lớn vì app dùng chung engine.
> Đừng viện luật cũ để chặn một phương án.

## Ai quyết gì (chủ dự án uỷ quyền 13/12/2026, CELES-112)

AI tự quyết, tự làm, rồi báo trong bản tin thứ Hai (chủ dự án phủ quyết được):
- thứ tự, gộp, bỏ, đóng task;
- mọi câu chuyên môn tử vi, kể cả khi sách nói ngược nhau: chốt sau `chuyen-gia-tu-vi`, ghi lý do
  vào tệp quyết định;
- cách làm kỹ thuật, chữ ở mặt trước (vẫn qua `bien-tap-vi` khi việc lớn);
- nghiệm thu việc của AI và gộp `viec/*` vào main khi CI xanh và `/kiem-truoc-push` đạt.

Chỉ hỏi chủ dự án ba loại:
1. **Tiền:** thêm dịch vụ, model trả phí, tăng chi phí chạy, đổi gói hosting. Chi model do AI tự
   khởi động (chạy đo, viết lại bài đã lưu sau khi sửa cách tính) dùng hạn mức tháng ở CELES-113;
   chưa có hạn mức hoặc sắp vượt thì hỏi từng lần.
2. **Chiến lược sản phẩm:** định vị, giá, gói, đối tượng người dùng, ra mắt hay mời người dùng thật,
   thêm hoặc bỏ một tính năng lớn, hai quyết định ở mục trên.
3. **Việc chỉ chủ dự án làm được:** bảng điều khiển dịch vụ, khoá, tài khoản.

Mỗi thứ Hai AI gửi bản tin: việc đã xong, những gì AI đã tự quyết (để chủ dự án phủ quyết), tiền
model đã dùng, câu hỏi tiền / chiến lược còn chờ (theo khuôn 5 dòng). Chủ dự án giao việc thì làm và
báo kết quả, không tóm tắt lại điều đã biết. Quyết định này thay luật 07/11/2026 "nghiệm thu và gộp
main là của chủ dự án" và luật 17/10/2026 "sách nói ngược nhau thì trình chủ dự án duyệt".

## Ngôn ngữ ở mặt trước

Giao diện người dùng **không nhắc**: Nam phái / Bắc phái, "an sao", tên model AI, tên nhà cung
cấp, Copy JSON, trang Quản trị. Những thứ đó chỉ sống ở `/gioi-thieu` (giải thích) hoặc `/admin`
(cấu hình). Lỗi phía AI không được lộ tên model hay quota — người dùng chỉ cần biết dữ liệu của
họ còn nguyên và nên làm gì tiếp.

## Bản đồ mã nguồn

| Việc cần làm | Sửa ở đâu |
|---|---|
| Chữ trong giao diện | `lib/i18n/vi.ts` + `lib/i18n/en.ts` (thiếu khoá bên EN là build đỏ) |
| Lời văn Quick Read (14 chính tinh, 12 cung) | `lib/tuvi/quick-read-noi-dung.ts` |
| Logic đọc lá số ra góc nhìn | `lib/tuvi/quick-read.ts` |
| Dòng thời gian Hành trình | `lib/tuvi/hanh-trinh.ts` |
| Luận hạn chi tiết (tầng hai của Hành trình) | `lib/tuvi/luan-han.ts` |
| Bảng luận giải 8 lĩnh vực | `lib/tuvi/luan-giai-sau.ts` |
| Chiều tốt/xấu của sao trong bộ (không sao nào mặc định tốt xấu) | `lib/tuvi/chieu-sao.ts` — máy canh `scripts/test-chieu-sao.ts` |
| Bộ quy tắc tính + phiên bản | `lib/tuvi/phuong-phap.ts` |
| Lá số đang xem / lá số của tôi / bản nháp | `lib/store/boi-canh.tsx` |
| Hạn mức, bậc quyền, cổng ủng hộ | `lib/support/` + `supabase/schema-support.sql` |
| Con số thương mại (hạn mức, mức tiền) | `lib/support/config.ts` — đọc từ biến môi trường |
| Dấu thương hiệu (web) | `components/Logo.tsx` — `app/icon.svg` phải sửa theo |
| Linh vật Celes (web) | `components/CelesMascot.tsx` + `.celes-anh` / `.celes-tho` trong `app/globals.css`. Bóng đổ nằm ở CSS (`--shadow-celes`, mỗi theme một giá trị), KHÔNG nướng vào ảnh. Linh vật đứng nghiêm khi câu MỚI NHẤT nặng: `lib/linh-vat.ts`. Thêm/đổi ảnh thì chạy `scripts/lam-sach-anh-celes.py` từ PNG gốc, đừng copy tay. **Nơi được đặt** là luật: `docs/chien-luoc/celes-visual-character-system.md` mục 12 — không đặt TRONG vùng nội dung (mệnh bàn, bài luận, dòng thời gian); danh sách chỗ đặt + bài kiểm CI `scripts/test-cho-dat-celes.ts` |
| Giọng và cấu trúc câu trả lời của Celes | `CHUAN_NGON_NGU_CELES` trong `lib/rag/chuan-ngon-ngu.ts` |
| Nhịp và kiểu của MỘT lượt chat | `lib/rag/hop-dong-tra-loi.ts` — hàm thuần, chỉ đổi độ dài và lối nói, KHÔNG chạm kết luận |
| Chat Focused (CEL-186 vé B, sau cờ `CELES_FOCUSED_CHAT=1`) | `lib/rag/focused/` — điểm vào `tra-loi-focused.ts`, nối ở đầu `traLoiCoCanCu`. Cờ tắt = đường STANDARD nguyên vẹn. Phương án + quyết định: `docs/chien-luoc/CEL-186-ve-B-phuong-an.md`. Lời dặn gọn (CELES-99, cờ `CELES_CHAT_GON=1`): `lib/rag/focused/giong-gon.ts` chỉ GỠ chữ, đừng thêm luật vào đó; đo bằng `scripts/eval-mu-focused.ts --ab` |
| Cổng thu hồi mục thư viện (X3, CELES-27, sau cờ `CELES_CONG_THU_HOI=1`) | `lib/rag/thu-hoi/` — `cong.ts` (luật lọc câu / tóm lại / bức tranh, hàm thuần), `kho.ts` (đọc bảng `thu_hoi_muc_thu_vien`, lỗi đọc thì mở cổng). Dấu mục: `lib/rag/thu-vien/dau.ts`. Lệnh vận hành: `scripts/thu-hoi-muc.ts` (mặc định chạy khô). Luật + cách thử: `docs/bay/ai-rag.md` mục X3 |
| Token màu / kiểu chữ / bo góc | `app/globals.css` |
| Component dùng chung | `components/ui/` |
| An sao | `lib/tuvi/ansao.ts` + `lib/tuvi/constants.ts` |

## Luật theo vùng — đọc TRƯỚC khi sửa

Các bẫy đã gặp nằm ở `docs/bay/`, tách theo vùng để không nạp vào mọi lượt:

| Sửa vùng này | Đọc trước |
|---|---|
| `app/**` giao diện, `components/**`, `lib/store/**`, `lib/i18n/**` | `docs/bay/giao-dien.md` |
| `lib/support/**`, `app/api/webhooks/**`, `app/api/support/**`, `app/admin/**` | `docs/bay/quyen-thanh-toan.md` |
| `lib/tuvi/**`, `apps/celes-app/**` | `docs/bay/engine.md` |
| `lib/rag/**`, `lib/ai/**`, `app/api/luan-giai*`, `app/api/hoi-dap`, `lib/ket-noi/**` | `docs/bay/ai-rag.md` |
| Deploy, biến môi trường, sửa tệp bằng dòng lệnh | `docs/bay/moi-truong.md` |

## Luồng làm việc — LUẬT, không phải gợi ý

Dự án này có 10 subagent trong `.claude/agents/`. Luồng dưới đây là bắt buộc với
mọi AI làm trên repo, mọi máy.

### Mở phiên: chủ dự án đánh dấu loại việc

`[CHIẾN LƯỢC]` · `[CODE]` · `[SỬA LỖI]`. Không có dấu thì AI hỏi lại một câu
ngắn, đừng tự đoán rồi đi sai luồng.

Mỗi dấu có một skill chứa các bước làm được — **thấy dấu thì AI tự gọi skill, không chờ gõ lệnh**:

| Dấu | Skill | Bước chung lúc mở phiên |
|---|---|---|
| `[CHIẾN LƯỢC]` | `/chien-luoc` | `.claude/skills/lam-tinh-nang/mo-phien.md` |
| `[CODE]` | `/lam-tinh-nang` | (đọc TRANG-THAI, worktree nếu thư mục có phiên khác, |
| `[SỬA LỖI]` | `/sua-loi` | nhánh `viec/*`, ghi "Đang làm" lên main, đọc `docs/bay`) |

Ba skill phụ: `/kiem-truoc-push` (bảng "push được / chưa"), `/cap-nhat-backlog` (ghi
`PRODUCT-BACKLOG.xlsx`, cấp ID không trùng), `/bai-hoc` (xem dưới). Luật CỨNG vẫn nằm ở tệp này;
skill chỉ là các bước. Đổi luồng thì grep cả `.claude/skills/` và `AI-PHOI-HOP.md` — ba nơi
nói ngược nhau là chuyện đã xảy ra (`docs/bai-hoc/NHAT-KY.md`, 03/10/2026).

**Cỡ việc (chủ dự án quyết 02/10/2026).** `phan-bien`, `danh-gia-tac-dong`, `bien-tap-vi` chỉ bắt
buộc với việc LỚN: đổi kiến trúc, đổi hợp đồng trả lời / prompt / schema, đổi chữ quan trọng ở mặt
trước, thêm dịch vụ, tính năng mới cần ID, chạm vùng Chung, hoặc đóng một tính năng lớn. Việc nhỏ
bỏ ba reviewer đó; `researcher` và `qa` vẫn giữ. Không chắc thì coi là Lớn và nói rõ đã chọn cỡ nào.

### Bài học — làm sai một lần, mọi máy cùng nhớ

Có cái giá thật (mất thời gian, lỗi lọt, chủ dự án phải sửa lưng, hoặc cách mới đo được là tốt
hơn) thì gọi `/bai-hoc`: ghi `docs/bai-hoc/NHAT-KY.md`, nâng luật lên `docs/bai-hoc/cach-lam.md`
(nạp mọi phiên qua `CLAUDE.md`) hoặc `docs/bay/<vùng>.md`. **Lặp lần 2 thì chữ không đủ — đề xuất
máy canh** (test / hook / CI). Chủ dự án nói "sai rồi", "lại quên", "không phải thế" là tín hiệu
phải gọi. Memory của Claude là cục bộ một máy — bài học dùng chung KHÔNG ghi vào đó.

### Luồng A — `[CHIẾN LƯỢC]`

```
quet-doi-thu (nếu cần dữ liệu ngoài) → tổng hợp → phan-bien (+ chuyen-gia-tu-vi
nếu chạm chuyên môn tử vi) → trình bày → chủ dự án quyết → GHI QUYẾT ĐỊNH RA TỆP → đóng phiên
```

**Luật cứng: không trình bày một kết luận chiến lược nào mà chưa qua
`phan-bien`.** Trình bày phải kèm mục "Sập / Lung lay / Đứng được".

Phiên này **không chạm** `lib/`, `app/`, `components/`. Quyết xong thì mở phiên
`[CODE]` mới.

Quyết định không ghi ra tệp coi như chưa quyết — `/clear` một cái là mất, tuần
sau nghiên cứu lại từ đầu.

### Luồng B — `[CODE]`

```
git status → tạo nhánh viec/<tên> → researcher → trình phương án
  → phan-bien (+ chuyen-gia-tu-vi nếu chạm chuyên môn tử vi, chạy song song)
      ← TRƯỚC khi viết dòng code nào
  → danh-gia-tac-dong ← cờ "CẦN CHỦ DỰ ÁN DUYỆT" (tiền / chiến lược) bật thì DỪNG, trình trước
  → viết code (phiên chính, KHÔNG giao subagent)
  → celes-domain + qa + bien-tap-vi ← gọi trong MỘT lượt, chạy song song
  → soat-tai-lieu → cập nhật PRODUCT-BACKLOG.xlsx → commit
  → AI đẩy nhánh viec/* ngay sau commit → CI xanh + /kiem-truoc-push đạt → AI gộp main, báo chủ dự án
```

Thêm `soat-chi-phi` khi thay đổi chạm dịch vụ ngoài, model AI, cron, hay thư
viện mới.

`danh-gia-tac-dong` trả lời câu khác `phan-bien`: không phải "ý này có sai không" mà
"làm ý này thì cái gì đang chạy đổi theo" — bộ đệm, luật cốt lõi, app, chi phí, bộ đo.
Chạy lại nó trên diff thật trước commit nếu code đã lệch khỏi phương án.

**Phản biện phương án tốn hai phút; vứt code đã viết tốn cả buổi.** Đây là lý do
`phan-bien` đứng trước bước viết code, không phải sau.

**Giải pháp chạm chuyên môn tử vi** (cách chấm, luật tổ hợp, cách cục, hoá giải, vận hạn,
prompt luận) thì gọi thêm `chuyen-gia-tu-vi` CÙNG LƯỢT với `phan-bien`, mọi cỡ việc, trước khi
chốt (17/10/2026). `phan-bien` đánh sập, `chuyen-gia-tu-vi` soát chuyên môn rồi đề xuất hướng
đúng hơn; sửa theo cả hai rồi AI tự chốt (uỷ quyền 13/12/2026), ghi lý do vào tệp quyết định và bản
tin thứ Hai. Ví dụ chủ dự án nêu cũng phải qua chuyên gia kiểm lại bằng sách, không áp nguyên làm luật.

### Luồng C — `[SỬA LỖI]`

```
researcher (tìm nguyên nhân gốc) → sửa → qa (+ celes-domain nếu chạm luận giải)
  → commit → đẩy nhánh viec/* → CI xanh + /kiem-truoc-push đạt → AI gộp main, báo chủ dự án
```

Bỏ `phan-bien`: lỗi thì không có phương án để phản biện.

### Ba việc KHÔNG giao subagent

1. **Viết code.** Subagent viết xong thì phiên chính không nắm được nó viết gì,
   lần sửa sau mâu thuẫn với chính mình.
2. **Ra quyết định sản phẩm.** Subagent chuẩn bị dữ liệu; phiên chính quyết trong phạm vi mục "Ai
   quyết gì", phần tiền / chiến lược thì chủ dự án quyết.
3. **Nghiệm thu và gộp main.** Phiên chính làm, khi CI xanh và `/kiem-truoc-push` đạt, rồi báo chủ
   dự án (uỷ quyền 13/12/2026). Subagent không tự đẩy, không tự gộp.

### Nhiều phiên song song

Tối đa 2–3 phiên, **mỗi phiên một nhánh**, và chúng phải ở **vùng mã tách biệt**.

Cặp nguy hiểm nhất: một phiên sửa `lib/tuvi/**` trong khi phiên khác sửa
`apps/celes-app/**` — app đọc thẳng engine qua `@tuvi/*`, sửa engine là cả hai
cùng đổi. Không mở song song cặp này.

### Đóng phiên

Đóng khi: việc đã commit xanh và được nghiệm thu · chuyển sang việc khác vùng mã
(kể cả đang giữa chừng) · phiên chạy quá ~2 giờ.

`/clear` thay vì đóng khi vẫn cùng vùng mã nhưng sang việc khác.

Chưa xong mà phải dừng: ghi trạng thái ra tệp trong thư mục tạm trước khi đóng.

### Trước khi đóng phiên: ghi ra tệp

Ngữ cảnh phiên không phải nơi lưu trữ. Phiên đóng là thứ chưa ghi ra tệp coi như
chưa từng có — đọc lại bản ghi `.jsonl` tốn kém hơn làm lại.

| Loại | Ghi vào | Có commit? |
|---|---|---|
| Quyết định chiến lược, định hướng | `.md` / `.xlsx` trong kho | Có |
| Phân tích đối thủ | `docs/doi-thu/<tên>.md` | Có |
| Trạng thái việc đang dở | thư mục tạm của phiên, hoặc nhánh chưa commit | Không |
| Số liệu nghiên cứu có nguồn | kèm luôn vào tệp quyết định | Có |

Khi chủ dự án nói "tóm tắt trạng thái để phiên sau tiếp", AI ghi ra tệp trong thư
mục tạm **và in đường dẫn ra màn hình** — không in thì chủ dự án không tìm lại được.

### Bảng tra nhanh

| Subagent | Dùng khi | Ai gọi |
|---|---|---|
| `researcher` | Trước mọi thay đổi mã | AI tự |
| `phan-bien` | Có kết luận / phương án / thiết kế cần đánh sập | AI tự theo luồng A, B |
| `quet-doi-thu` | Cần biết đối thủ đang làm gì | AI tự |
| `chuyen-gia-tu-vi` | Giải pháp chạm chuyên môn tử vi, trước khi trình: soát lỗi chuyên môn + đề xuất hướng đúng hơn | AI tự, cùng lượt `phan-bien` |
| `danh-gia-tac-dong` | Sau `phan-bien`, trước khi viết code: tác động lên phần đã có, cờ cần duyệt | AI tự theo luồng B |
| `celes-domain` | Sau khi chạm `lib/tuvi`, `lib/rag`, prompt, nội dung luận | AI tự |
| `qa` | Sau mọi thay đổi mã | AI tự |
| `bien-tap-vi` | Sau khi đổi chữ mặt trước | AI tự |
| `soat-tai-lieu` | Trước commit đổi tính năng / logic | AI tự |
| `soat-chi-phi` | Trước khi thêm dịch vụ, cron, model, thư viện | AI tự |

## Tiết kiệm ngữ cảnh (mọi AI làm trên repo này)

- Một việc = một phiên. Xong việc thì xoá ngữ cảnh (`/clear`), đừng kéo một phiên qua nhiều ngày.
- Tìm trước, đọc sau: dùng grep / glob, chỉ đọc đoạn cần. KHÔNG đọc nguyên các tệp lớn:
  `MAU-DE-VIET-LAI.md` (~500KB), `MAU-VANG-LUAN-GIAI*.md`, `KIEN-TRUC-LUAN-GIAI.md`, `HUONG-DAN.md`.
- Việc đọc rộng (rà repo, lần luồng dữ liệu) giao subagent `researcher`; phiên chính chỉ nhận bản tóm tắt.
- Lệnh có output dài (build, test, log, JSON): lọc bằng `tail`, `grep`, `head` trước khi đưa vào ngữ cảnh.
- Không chạy lại cả bộ so mù / sinh bài dài trong phiên khi không cần — tốn cả tiền API lẫn ngữ cảnh.

## Kiểm tra trước khi commit

Trong lúc làm: `node scripts/kiem-nhanh.mjs --chay` — chỉ chạy tsc, lint và các bài CI phủ đúng tệp
vừa đổi (đọc đồ thị import). Danh sách đầy đủ (docs/quy-trinh/danh-sach-kiem-tra.md) là thứ CI chạy; tay chỉ cần khi đổi cấu
hình dựng hoặc tái hiện CI đỏ. Trước khi báo "push được": `/kiem-truoc-push`.

```
npx tsc --noEmit          # phải sạch
npm run build             # phải qua
node scripts/dem-loi-lint.mjs  # lint, chặn nếu vượt mốc (mốc 0 — mọi lỗi lint đều chặn)
# ...còn các bài khác (engine, planner, bộ vàng, chuẩn ngôn ngữ, an toàn, dấu ấn, linh vật, đệm, máy canh ID, bộ đo chất lượng luận, từ điển...):
# xem docs/quy-trinh/danh-sach-kiem-tra.md. CI chạy các bài OFFLINE trong đó.
```

Nếu lint vượt mốc, đó là lỗi bạn vừa thêm vào — sửa, đừng bỏ qua. Sửa bớt được lỗi cũ thì HẠ
`MOC` trong `scripts/dem-loi-lint.mjs`, đừng bao giờ nâng.

**CI (`.github/workflows/kiem-tra.yml`) chạy tự động mọi bài OFFLINE trong
`docs/quy-trinh/danh-sach-kiem-tra.md` (kể cả build) trên mọi lần đẩy nhánh; máy canh trùng ID CEL
chạy riêng ở `kiem-id-cel.yml`, kể cả lần đẩy chỉ đổi xlsx.** Thêm bài mới thì ghi vào danh sách đó
và vào workflow, không liệt kê lại ở đây. Nhánh đỏ CI
thì chưa được xin gộp. Các bài chạm DB thật / model thật vẫn chạy tay.

**Và một việc nữa, không phải lệnh chạy được:** nếu commit này đổi một tính năng, đổi một luồng
logic, hay thêm một luật bất biến mới, thì cập nhật `PRODUCT-BACKLOG.xlsx` TRONG CÙNG commit đó.

- Đổi tính năng → sửa dòng tương ứng ở sheet `Backlog`, cập nhật cả hai cột `Cập nhật` và `Commit`.
- Đổi logic → sửa sheet `Logic chi tiết`. Backlog nói CÓ GÌ, Logic nói CHẠY THẾ NÀO; sửa mỗi
  Backlog là để lại một bản mô tả logic đã sai.
- Luôn thêm một dòng vào sheet `Nhật ký thay đổi`. Cột `Vì sao` là cột quan trọng nhất — sau vài
  tháng nó là thứ duy nhất còn giải thích được quyết định.
- Tính năng mới thì cấp ID kế tiếp, không dùng lại ID cũ.

Để việc này thành "nhớ thì làm" là hai tuần sau tệp đó mô tả một sản phẩm không còn tồn tại, và
lúc ấy nó tệ hơn không có gì — vì người đọc vẫn tin nó.

Sửa tệp .xlsx bằng openpyxl (`python -c` hoặc một script trong thư mục tạm), đừng mở bằng tay.

Cách sửa lỗi `set-state-in-effect` khi cần nạp dữ liệu lúc mở trang: tách hàm đọc thành một hàm
RỖNG khỏi setState (trả về dữ liệu hoặc `{ loi }`), rồi đặt state trong `.then` của effect. Xem
`app/admin/models/page.tsx` hoặc `app/admin/knowledge/page.tsx`.

## App di động — ĐANG LÀM

`apps/celes-app/` (Expo, iOS trước). Chi tiết nạp tự động khi sửa trong `apps/celes-app/**` (`.claude/rules/app-di-dong.md`).
Điểm dễ vấp nhất: **app đọc thẳng `lib/tuvi/` qua `@tuvi/*`, không có bản sao engine** — sửa engine là web lẫn app cùng đổi.

## Việc còn dang dở

Xem Vibe Board (`T list`, mã dự án `celes`); trạng thái tính năng ở mục "Trạng thái tính năng"
trong `HUONG-DAN.md`. Đã chốt: bản di động là app riêng `apps/celes-app`, không làm PWA (chủ dự án
xác nhận lại 11/11/2026, CELES-9). Hai tài liệu định hướng gốc:
`D:\Celestia\Celestia_Brand_Product_UX_Master_Spec.pdf` (thay bản
`D:\Celestia\Celestia_Product_UX_Commercialization_Report.pdf`).
