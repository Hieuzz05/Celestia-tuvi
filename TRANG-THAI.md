# Bảng bàn giao

Hai AI làm trên hai máy không nói chuyện được với nhau. Tệp này là chỗ duy nhất
chúng nói chuyện. Nó nằm trong git nên ai `git pull` cũng đọc được.

**Luật:** trước khi bắt đầu một việc thì ghi vào "Đang làm". Xong việc thì chuyển
xuống "Vừa xong" kèm mã commit. Đụng phải thứ gì đang hỏng thì ghi vào "Đang
vướng". Ghi bằng tiếng người, không bằng thuật ngữ.

Cập nhật tệp này là một commit riêng, đẩy thẳng lên `main`. Nó không ảnh hưởng mã
chạy nên không cần nhánh, và để trên nhánh riêng thì máy kia không thấy.

---

## Đang làm

| Ai | Việc | Nhánh | Chạm vào tệp nào | Bắt đầu |
|---|---|---|---|---|

## Đang vướng — đừng đụng vào

| Chỗ nào | Vướng gì | Ai biết rõ |
|---|---|---|
| (trống) | — | — |

## Vừa xong

| Việc | Commit | Ngày |
|---|---|---|
| **ĐÃ GỘP MAIN** Bỏ trang chọn chủ đề cũ: `/luan-giai` chuyển thẳng sang Luận giải chuyên sâu đúng chủ đề, giữ lá số đang xem khi đi từ Hỏi Celes; HUONG-DAN.md cập nhật theo bản đang chạy (CELES-129, CELES-124, CEL-017, CEL-054, CEL-096) | `cba06c7` | 01/01 |
| **ĐÃ GỘP MAIN** Bài Chuyên sâu về mười năm và năm nay nói cùng chiều với Hành trình; trang Mối quan hệ giữ bài khi tải lại; tìm sách theo tên sao có hàng đợi; lưu model là thử ngay (CELES-129, CEL-179, CEL-009, CEL-033, CEL-024) | `1839de1` | 01/01 |
| **ĐÃ GỘP MAIN** Bài luận sâu không còn kể "các sách ghi…"; hỏi hạn nhanh hơn khoảng 3 giây; tra lại được sách theo tên sao (CELES-121, CELES-53, CELES-128, CEL-024, CEL-179, CEL-211) | `5a09138` | 01/01 |
| **ĐÃ GỘP MAIN** Sổ token AI theo từng việc, xem ở trang quản trị (CELES-123, CEL-034) | `1e3f120` | 01/01 |
| **ĐÃ GỘP MAIN** Luận giải chuyên sâu đọc đủ cung Thân, cung yếu, cung chiếu về hạn, lưu niên đại vận (CELES-122, CEL-179) | `bbec5c7` | 01/01 |
| **ĐÃ GỘP MAIN** Góp ý kèm câu hỏi khi người dùng đồng ý, tin báo khi AI hỏng, bỏ lời hứa giới hạn lá số (CELES-125, CEL-195) | `bbec5c7` | 01/01 |
| **ĐÃ GỘP MAIN** Hỏi Celes về một năm: căn cứ nối liền với ý, ghép Tứ Hoá với tiểu hạn, lưu niên đại vận, sao lưu thành một mạch; lỗi diễn đạt ghi vào `lib/rag/so-loi.ts` kèm bài kiểm để không lặp lại (CELES-127, CEL-211) | `33fcd3b` | 01/01 |
| **ĐÃ GỘP MAIN** Hỏi Celes nhiều câu liền nhau thì giữ đúng năm, tháng và chuyện đang hỏi; hỏi tổng quan trả lời đủ các mặt; căn cứ nêu rõ Hoá của năm hay của vận (CELES-126, CEL-211) | `bff3b7f` | 01/01 |
| **ĐÃ GỘP MAIN** Hỏi Celes và trang Hành trình đọc hạn bằng Tứ Hoá của tháng, năm và đại vận, kể bằng câu nói thường; có tiêu chí và bộ chấm lời văn (CELES-120, CEL-211) | `1458c77` | 31/12 |
| **ĐÃ GỘP MAIN** Hỏi Celes chỉ còn một đường viết lời, xoá hai giọng đã thua và bộ so giọng (CELES-71); quyết định gói và giá: chưa bán (CELES-8, CELES-7); dọn nhánh và thư mục phụ đã gộp hết (CELES-109); ghi bài học đợt tháng 12 (CELES-115) | `c3f7498` | 27/12 |
| **ĐÃ GỘP MAIN** Tắt nhận tiền mặc định, sửa cắt đoạn sách (CELES-52, CELES-25) | `3824398` | 27/12 |
| **ĐÃ GỘP MAIN** Gỡ bản tiếng Anh, câu chờ một câu chữ, vùng chạm 44px, dọn chữ giao diện (CELES-107, 39, 18, 43, 75) | `1b28fbc` | 27/12 |
| **ĐÃ GỘP MAIN** Độ bền tầng gọi model, quyền quản trị (CELES-74, CELES-70) | `559b9c1` | 27/12 |
| **ĐÃ GỘP MAIN** Hỏi Celes trả lời câu "tháng nào"; bỏ kết luận bài cũ khỏi lượt chat (CELES-118, CELES-32) | `cdce2db` | 27/12 |
| **ĐÃ GỘP MAIN** Đổi năm xem, Luận giải sâu giữ nguyên câu không phụ thuộc năm (CELES-69) | `80b03f1` | 27/12 |
| **ĐÃ GỘP MAIN** Hỏi Celes nói rõ khi hoá của năm / đại vận rơi vào sao đã có hoá gốc (CELES-104) | `53bee07` | 27/12 |
| **ĐÃ GỘP MAIN** Hỏi Celes nhận dữ kiện lá số rõ hơn (CELES-100, 97): phụ tinh kèm mức sáng, Tuần / Triệt kèm tác dụng ở đúng cung, tam phương ghi rõ xung chiếu hay tam hợp; bỏ chữ nội bộ khỏi câu cách cục | `a605533` | 27/12 |
| **ĐÃ GỘP MAIN** Hành trình (CELES-29): nhịp thuận/vướng của mỗi năm, tháng, đại vận lấy từ cùng kết luận lớp hạn mà Hỏi Celes dùng, không đếm sao nữa; mỗi lĩnh vực có câu riêng cho từng chiều; bài viết ngắn nhận đủ tứ hoá, sao lưu, nguyệt hạn, đại vận của đúng quãng đang xem | `b2aea84` | 27/12 |
| **ĐÃ GỘP MAIN** cụm luật sao (CELES-49, 101, 103, 17, 73, 76, 87; L1, L14): Tuần Triệt đọc theo từng trường hợp (giải, bẻ, chắn, hai mặt) thay vì một câu chung; thêm ba cách Nhật Nguyệt theo vị trí; Thiên Riêu đắc ở Dần Mão Dậu Tuất; sao ở cung người thân tả người thân, không tả người xem, và không gán bệnh hay mất mát; mười hai sao vòng Thái Tuế gốc và Đẩu Quân nói chuyện cả đời, không còn "năm nay". Phiên bản cách tính 2026.12.2, bài luận dựng lại khi mở | `3e5eb65` | 27/12 |
| **ĐÃ GỘP MAIN** sửa lá số nữ (CELES-68, CELES-86, CEL-186): Hoả Tinh và Linh Tinh ở lá số nữ trước đây bị an sai cung (trừ giờ Tý, giờ Ngọ), nay an theo âm dương nam nữ; lá số luôn tính lại từ ngày giờ sinh nên tự đúng, bài luận của lá số nữ được dựng lại khi mở. Cách Cự Nhật chỉ báo khi hai sao đúng vị trí sách nêu. Câu trả lời đúng không còn bị chặn vì câu kết luận bị cắt giữa tên sao. Bài kiểm engine sửa bộ sinh số (trước gần như không có lá số nam) | `9a645a4` | 27/12 |
| **ĐÃ GỘP MAIN** giọng mới của Hỏi Celes bật cho mọi người (CELES-102, CELES-93, CELES-99, CEL-186, CEL-200): câu trả lời mở bằng kết luận, 3–6 câu, ít kê sao; câu "vì sao đang khó" mở bằng chỗ vướng nặng nhất; sức khoẻ không nêu thời gian đọc Tật Ách và Mệnh gốc; hoá gốc in liền tên sao nên câu đúng không còn bị chặn. Đo 20 câu bằng model thật: trả lời đủ, nửa số câu dưới 17 giây. Quay lại giọng cũ khi cần: biến `CELES_CHAT_LOI_DAN=cu` | `558cd86` | 27/12 |
| **ĐÃ GỘP MAIN** bộ kiểm tứ hoá thôi chặn câu đúng (CELES-102, CELES-93, CEL-200): trước đây câu như "Ở Quan Lộc, lưu Hoá Kỵ vào Liêm Trinh" bị coi là gắn sai, câu trả lời phải viết lại hoặc mất hẳn. Nay chỉ chặn khi sao và hoá thật sự gắn sai; máy canh mới `scripts/test-gan-hoa.ts` (678 câu đúng phải qua, câu sai phải bị bắt) | `64cf58f` | 27/12 |
| **ĐÃ GỘP MAIN** đợt 1 Hỏi Celes (CELES-102, CELES-93, CELES-89, CELES-51, CEL-200, CEL-186): "năm nay" từ 1/1 tới Tết hiểu là năm dương đang chạy, ngày lấy theo giờ Việt Nam; hỏi chung thì đọc cung hạn của quãng được hỏi; "bao giờ / năm nào" chấm từng năm và trả lời bằng một năm; sửa đúng câu sai thay vì viết lại cả bài, tối đa 3 lần gọi model và 50 giây; nhận tên sao có dấu. Giọng mới (`CELES_CHAT_LOI_DAN=moi`) và khối quan hệ sao (`CELES_LUAN_QUAN_HE=1`) còn TẮT, chờ đo | `viec/hoi-celes-dot-1` `0a637d6` | 26/12 |
| **ĐÃ GỘP MAIN** bộ kiểm câu trả lời Hỏi Celes (CELES-111, CELES-96, CEL-200): đọc đúng quan hệ xung chiếu / tam hợp / nhị hợp giữa các cung nên hết chặn nhầm câu đúng; câu còn chữ cấm không làm mất cả lượt; câu kết luận gắn hoá sai thì chặn lượt thay vì lặng lẽ bỏ; bước viết lại câu không được thêm tên sao | `viec/loi-chu-duong-cu` | 25/12 |
| Bảy nhánh từng nằm ở mục "Tạm dừng" (đo chất lượng, EN trang sâu, xuất PDF, từ điển, E2E, hạ lint, dọn tài liệu) đều đã nằm trong main qua `viec/gop-chay-token` (CELES-14); bỏ mục đó khỏi bảng | `1928322` | 25/12 |
| Tắt Cerebras hết credit trong chuỗi model (CELES-19); chuỗi giờ là luna → gemini → groq → gpt-4o-mini | `9f26a3f` (nhánh `viec/uy-quyen-ai`) | 13/12 |
| **ĐÃ LÊN PRODUCTION** sửa Hỏi Celes báo "chưa trả lời được" (CELES-92, `viec/sua-hoa-tuoi-dai-van`): bộ kiểm hoá lớp hạn hết chặn nhầm câu đúng, Focused báo đủ mọi câu phạm kèm nguyên văn, log mã lỗi khi `/api/hoi-dap` trả 502. Đo 6 câu × 2 lá số: hỏng 6/12 → 1/12. Chờ chủ dự án quyết CELES-93 (sửa lời dặn lớp hạn, bỏ riêng câu sai); việc sau CELES-94 | `0253da3` `02d2b9b` | 21/11 |
| **ĐÃ GỘP MAIN** vận hạn lớp hạn (`viec/van-han-3b`, CEL-200 / CELES-46): lớp hạn bật mặc định, sách tứ hoá làm nguồn cho câu vận hạn, Celes phân biệt lưu tứ hoá / tứ hoá đại vận / gốc. 19/11 (CELES-90): bỏ chặn cứng theo tên trong cách cục; sao lưu và tứ hoá hạn xét chiều theo bộ sao cung đang đứng, không gán sẵn tốt/xấu. Việc tiếp: CELES-91 | 3daa6dc | 19/11 |
| **ĐÃ GỘP MAIN** chữa "AI quên bối cảnh" (`viec/ai-boi-canh-trien-khai`, 9 commit): hook mở phiên báo nhánh chậm main + in việc dở trên Vibe Board (CELES-4); bản luật cho Codex chép từ `.claude` + CI canh lệch (CELES-64); khuôn câu xin quyết trong skill (CELES-65); luật đẩy: AI đẩy `viec/*`, chủ dự án gộp main; CI bỏ chạy trùng theo PR, rút AGENTS.md (CELES-83). Dọn worktree/nhánh (CELES-23) còn chờ chủ dự án quyết theo bảng phân loại | `3739cf7` | 18/11 |
| **ĐÃ GỘP MAIN** đợt 1 kho tri thức (`viec/tich-hop-dot-1`, 53 commit): K1 chặn mục mạnh chưa duyệt + bỏ mục bị lật, K2 tách khoá đệm giọng văn + gỡ nút "Tạo bản mới", K3 Focused, X1 chặn lượt thử vượt trần token, X2 nguyệt hạn Cách 1 (phienBan 2026.10.2 → đệm bài lá số sinh lại dần, tốn tiền model), X3 cổng thu hồi (cờ `CELES_CONG_THU_HOI` chỉ bật Preview) + đọc nền, đường B sau cờ (mặc định tắt), G1–G3 bộ đo. CI + build xanh | `9c8d4b5` | 31/10 |
| **ĐÃ GỘP MAIN** agent `chuyen-gia-tu-vi` (`.claude/agents/`): chuyên gia tử vi soát chuyên môn giải pháp trước khi trình, gọi cùng lượt `phan-bien` khi chạm chuyên môn (AGENTS.md luồng A/B). Sách ngược nhau thì agent phải đề xuất hoà giải. Máy 2: phiên mới mới thấy agent. | `8f73e7d` `7df47b1` + merge | 17/10/2026 |
| **ĐÃ GỘP MAIN** `viec/sua-do-sang-cach-cuc`: bảng độ sáng theo Tử Vi hàm số (Tử Vi, Thiên Cơ, Thiên Phủ, Thiên Lương, Hỏa, Linh) + Nhật Nguyệt tịnh minh, Mã đầu đới kiếm, gỡ Hình Tù giáp Ấn. phienBan 2026.10.1, PHIEN_BAN_CACH_CUC 2026.10.2, THE_HE_DEM 9 (đệm luận viết lại dần). **Vùng Chung `lib/tuvi/`: web + app cùng đổi.** | `2983612` + merge | 17/10/2026 |
| **ĐÃ GỘP MAIN** (Focused trên Production vẫn TẮT, cờ `CELES_FOCUSED_CHAT` không bật): CEL-186 vé B — chat Focused + Answer Contract v2 (eval I5 23/30 flow, CI xanh), sửa log `retrieval_runs.y_dinh` (chủ đề sang `bo_loc.chuDe`). Việc nối tiếp: CEL-191 (spec `D:\Celestia\CEL-191-spec.md`, rẽ nhánh từ main mới), CEL-192 (DISCOVERY, chờ chủ dự án chọn hướng) | `8af2173` + merge `551ee54` | 05/10/2026 |
| **ĐÃ LÊN PRODUCTION**: CEL-189 tách đệm `noi_dung_ai` theo môi trường (production / Preview / local), `/api/phien-ban` có `phamViDem`. Kiểm Production: commit `1bdfe6b`, nhanh=main, moiTruong=production, phamViDem=production. KHÔNG chạy `--ghi-production`, KHÔNG xoá đệm Production | `8bc5554`, `667848a` + merge `1bdfe6b` | 03/10/2026 |

Chỉ giữ 25 việc gần nhất. Việc cũ hơn: `git log -- TRANG-THAI.md`, `PRODUCT-BACKLOG.xlsx` (sheet Nhật ký thay đổi) và Vibe Board.

## Điều cả hai máy cần biết

- **Production luôn là nhánh `main`.** Đẩy lên `main` là phát hành thật, khoảng
  40 giây sau là người dùng thấy.
- **Bản nào đang chạy trên máy chủ:** mở
  <https://celestia-tuvi.vercel.app/api/phien-ban>. Nó trả mã commit.
- **Chưa làm, và vì sao:**
  - Lưu trạng thái quan hệ ở Kết nối (§27) — cần quyết định sản phẩm trước.
  - Bán gói trả phí (§28): đã quyết CHƯA bán, công tắc thu tiền đang tắt
    (`docs/chien-luoc/gia-va-goi-2026-12.md`, cách bật ở `HUONG-DAN.md` mục 5b).
  - Các kiểu quan hệ gia đình chi tiết — cần quyết định phạm vi trước.
  - **Streaming cho chat (CEL-089)** — bẫy đã lường: validator chạy SAU khi có
    JSON đầy đủ, nên chỉ được stream `tomTat` trước rồi mới đổ các ý ĐÃ LỌC.
- **Kho mẫu vàng đang RỖNG và đó là việc của chủ dự án** (A2 trong
  `KIEN-TRUC-LUAN-GIAI.md`): sáu loại × hai bản, mỗi mẫu kèm một câu nói rõ bản
  ấy đáng học ở chỗ nào. Đổ vào `KHO_VANG` trong `lib/rag/mau-vang.ts` là chạy,
  không phải sửa chỗ nào khác. Chưa có mẫu thì KHÔNG được cắt nhóm luật
  `mau-day-duoc` — cắt trước là bỏ luật mà chưa có thứ thay thế.
- **Chuỗi model nằm trong bảng cấu hình ở trang quản trị**, không nằm trong mã. Luna
  đang đứng đầu (tháng 12/2026). Đổi thứ tự là đổi chi phí, nên hỏi chủ dự án trước.
