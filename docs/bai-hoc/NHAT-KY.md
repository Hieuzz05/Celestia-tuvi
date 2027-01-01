# Nhật ký bài học

Sổ thô, chỉ thêm vào cuối. Mỗi mục là một lần AI làm sai hoặc tìm ra cách tốt hơn **có cái giá thật**
(mất thời gian, lỗi lọt ra, chủ dự án phải sửa lưng, hoặc cách mới tiết kiệm đo được).
Không có giá thì không ghi, vì mục độn làm sổ mất giá trị.

Luật chưng cất được NÂNG đi chỗ khác. Sổ này giữ câu chuyện và nguyên nhân gốc để sau còn lần lại:

| Loại luật | Nâng lên |
|---|---|
| Cách làm việc của AI (kiểm, báo, phối hợp, giao tiếp) | `docs/bai-hoc/cach-lam.md` (nạp mọi phiên) |
| Bẫy kỹ thuật của một vùng mã | `docs/bay/<vùng>.md` |
| Luật sản phẩm đã trả giá | cột `Luật bất biến` của `PRODUCT-BACKLOG.xlsx` |
| Lặp lại lần 2 | **máy canh**: test, hook hoặc bước CI. Chữ rút còn một dòng trỏ tới nó |

Sổ được commit thẳng lên `main` (chủ dự án duyệt 03/10/2026), để máy kia `git pull` là thấy ngay.
`.gitattributes` khai `merge=union`, nên hai máy cùng thêm vào cuối sổ cũng không xung đột.
Cách ghi: `/bai-hoc`.

Mẫu một mục:

```
## dd/mm/yyyy · <tóm tắt ≤ 10 từ> · <vùng: quy-trinh|giao-dien|engine|ai-rag|quyen-thanh-toan|moi-truong>
- Thẻ: <3–5 từ khoá không dấu, để lần sau grep ra lần lặp>
- Chuyện gì:
- Gốc: <vì sao xảy ra, không phải nó là gì>
- Giá: <thời gian / lỗi / ai phải sửa>
- Luật: <một câu làm được>
- Nâng: <tệp đã nâng tới, hoặc "chưa — lý do">
- Lần: 1
```

---

## 03/10/2026 · Skill build-feature lệch luật mà không ai biết · quy-trinh
- Thẻ: skill, quy-trinh, tai-lieu-lech, nhieu-nguon-luat
- Chuyện gì: `.claude/skills/build-feature` (27/09) bảo tự đẩy nhánh, thiếu `phan-bien` và
  `danh-gia-tac-dong`, và dựa vào `specs/` mà thư mục này chưa từng có spec thật. Trong khi đó
  AGENTS.md đã đổi luồng.
- Gốc: luật nằm ở bốn nơi (AGENTS.md, AI-PHOI-HOP.md, memory cục bộ, skill). Sửa một nơi thì
  không có gì nhắc phải sửa ba nơi còn lại. AI-PHOI-HOP.md §4 và §5 cũng đã lệch quyết định 02/10.
- Giá: chưa lọt lỗi, nhưng ai gõ `/build-feature` sẽ bỏ qua bước phản biện.
- Luật: đổi luồng làm việc thì grep cả `.claude/skills/`, `AI-PHOI-HOP.md` và `AGENTS.md`.
  Luật cứng nằm ở AGENTS.md, skill chỉ chứa các bước.
- Nâng: AGENTS.md mục "Luồng làm việc"; build-feature đã xoá.
- Lần: 1

## 03/10/2026 · Cấp ID CEL nhìn mỗi sheet thì trùng · quy-trinh
- Thẻ: id-cel, backlog, trung-id, nhanh-chua-gop
- Chuyện gì: backlog trên `main` dừng ở CEL-185, trong khi nhánh `viec/cel-186-planner-time` đã dùng
  CEL-186 và một nhánh khác đã dùng CEL-187.
- Gốc: xlsx là tệp nhị phân, mỗi nhánh giữ một bản riêng; nhìn sheet thì không thấy ID của nhánh chưa gộp.
- Giá: đã trùng CEL-150 một lần, phải gỡ ở `87f5b0c`.
- Luật: cấp ID bằng `backlog.py xem`, script quét cả commit của mọi nhánh.
- Nâng: máy canh, là `.claude/skills/cap-nhat-backlog/backlog.py`; cach-lam.md một dòng.
- Lặp 05/10: máy 1 cấp CEL-194 (nghiệm lý QĐ-13) lúc 21:17 trên `viec/batch-p0-cel191` chưa push;
  N1 push CEL-194 (hạn lưu nhật ký, `1e80349`) lúc 21:21. Lúc cấp, nhánh kia chưa lên remote nên
  `backlog.py xem` không thể thấy. Gốc thật: chỗ duy nhất thấy được cả hai là lúc nhánh thứ hai
  push, mà ở đó không có gì canh. Giá: đổi sang CEL-196 ở `fb2b023` (ba sheet, chú thích mã, bước
  CI), gộp xlsx bằng script ba phía.
- Máy canh (05/10): CI `.github/workflows/kiem-id-cel.yml` chạy `scripts/kiem-id-cel.ts` trên MỌI
  lần đẩy (kể cả chỉ đổi xlsx). ID mới của nhánh trùng main, hoặc trùng ID mới của nhánh remote
  khác, mà khác "Tính năng" thì đỏ. Dựng lại ca 05/10 (`--dau 184fc44 --main c226d67`) thì bắt
  được. `backlog.py` nay fetch, quét Backlog của mọi nhánh remote, nhắc push ngay sau commit mang ID.
- **Đọc git log:** bốn commit `6eae482`, `bb95480`, `19f20a2`, `184fc44` ghi CEL-194 trong thông
  điệp nhưng nghĩa là **CEL-196** (nghiệm lý QĐ-13). CEL-194 thật là hạn lưu nhật ký của N1
  (`1e80349`). Không sửa lịch sử vì các commit đó đã push.
- Lần: 3

## 04/10/2026 · Bộ đo tự xác nhận qua cùng nguồn sai với guard · ai-rag
- Thẻ: guard ten, d.sao, oracle, eval tu xac nhan, van phong
- Chuyện gì: A/B văn phong CEL-186 — reviewer mù bắt Phá Toái, Thiên Y (chỉ có ở `d.sao`) trong bài, trong khi eval báo 0 tên ngoài gói.
- Gốc: guard và bộ đo cùng dựng tập tên từ `tapTenTuGoi` (có `d.sao`), nên cùng mù một chỗ; đầu mốc in tên vào khối nghiêng là cửa sau thứ hai.
- Giá: một vòng A/B ($0,11) đo trên guard hỏng, một phiên sửa + một phiên final hardening.
- Luật: tập được phép dựng từ chữ prompt đã in; bộ đo dùng oracle render prompt, không gọi hàm guard; kèm thử đột biến.
- Nâng: `docs/bay/ai-rag.md` (5 dòng cuối) + máy canh `GROUND-04` trong `scripts/test-focused.ts`.
- Lần: 2
- Lặp 16/10: `scripts/test-cach-cuc.ts` chỉ kiểm "luật có phát ít nhất một lần", không có đáp án theo sách,
  nên Nhật Nguyệt tịnh minh phát 20% lá số (đúng sách ~3%) mà bài vẫn xanh; mẫu quét lại chỉ dùng giờ
  chi lẻ nên Tả Hữu không bao giờ vào tam phương Mệnh. Sửa ở 2983612 (nhánh viec/sua-do-sang-cach-cuc):
  đáp án độc lập `DUNG_SACH` hai chiều cho 3 cách, quét giờ chẵn lẻ. Đề xuất máy canh (chờ chủ dự án):
  bài cách cục ĐỎ khi có mã cách cục phát ra mà không có dòng `DUNG_SACH`, làm cùng khung cách cục ở phiên
  [CODE] sau.

## 05/10/2026 · Sao gốc lọt làm căn cứ năm xem · engine
- Thẻ: vong thai tue, tang tue dieu, sao goc, lop thoi gian, van han, formation
- Chuyện gì: bài vận hạn 2026 và 2027 (lá 24/08/2000 20:30 nam) cùng dựng một mục trên Tang Tuế Điếu
  và Thiên Mã gặp Tuế Phá. Hai tổ hợp này đọc vòng Thái Tuế của lá GỐC, tức vòng năm sinh. Quét 60
  lá mẫu: 570 lần lọt.
- Gốc: dữ kiện không mang lớp thời gian, nên không test nào hỏi được câu "dữ kiện này có đổi khi đổi
  năm không". `theoHan` đặt tên vận hạn cho một luật quét tam phương Mệnh. Bài dài lại không có
  kiểm FORMATION như chat, nên không chặn được tên tổ hợp.
- Giá: lỗi lọt vào bài thật. Chủ dự án phải đối chiếu tay với một bài luận độc lập mới thấy.
- Luật: mỗi dữ kiện mang `lop`. Dữ kiện `ban-menh` phải giống hệt nhau giữa hai năm xem. Muốn gọi một
  tổ hợp "của năm" thì dựng từ lưu tinh, không dựng từ vòng gốc.
- Nâng: `docs/bay/engine.md` và máy canh `scripts/test-lop-du-kien.ts` (CI), trên nhánh
  `viec/van-han-lop-goc`.
- Lần: 1

## 16/10/2026 · Khẳng định hiện trạng sai, phải sửa nhiều lượt · quy-trinh
- Thẻ: hien-trang, khang-dinh, kiem-ma, doi-chieu-kho, giai-phap
- Chuyện gì: phiên giải đáp luồng luận giải vận hạn trình giải pháp kèm nhiều khẳng định về cái Celes đang
  có mà sau đó phải rút: "engine đã tính sẵn lưu tứ hoá" (chỉ v3 tự tính), "app dùng cach-cuc" (không),
  ví dụ "Bạch Hổ Quan Lộc 1 đoạn" (kho có 0), "sang cuộc chat khác là mất" (mỗi lá số chỉ MỘT luồng
  chat, đọc lại 60 tin), "Quick Read hiện ngay sau lập lá số" (chỉ là dự phòng khi v3 hỏng), "bảng độ
  sáng chưa chuẩn" (chưa đối chiếu sách; đối chiếu Tử Vi khảo luận thì khớp phần lớn).
- Gốc: khẳng định suy từ tên tệp, từ trí nhớ phiên trước nén ngữ cảnh, hoặc từ một kết luận của
  subagent mà phiên chính chưa tự kiểm; phản biện chạy SAU khi đã viết giải pháp nên bắt muộn.
- Giá: ba lượt phản biện, chủ dự án phải đọc rồi hỏi lại nhiều lần ("hiện tại làm gì có…"), tệp giải đáp
  viết lại hai lần.
- Luật: mỗi câu mô tả hiện trạng trong một giải pháp phải kèm dẫn chứng đã chạy trong CHÍNH lượt đó
  (tệp:dòng hoặc kết quả grep kho); chưa kiểm thì ghi rõ "chưa kiểm", không trình như sự thật.
- Nâng: `docs/bai-hoc/cach-lam.md` mục "Kiểm và báo".
- Lần: 1


## 17/10/2026 · Kiểm từng tên không đủ kiểm quan hệ trong câu nhiều vế · ai-rag
- Thẻ: validator, hoa sao cung, cua so, nguon, menh de, suggestedQuestions
- Chuyện gì: review CEL-200 3b bắt được một hoá gán cho hai sao, vế sau mất nhãn lưu rồi nhận quan hệ gốc, cung sai sau dấu phẩy/nhưng bị bỏ qua, chip còn chữ cấm. Bộ kiểm ban đầu chỉ có cặp đơn đúng/sai nên vẫn xanh.
- Gốc: cắt câu trước khi thu đủ các thuộc tính của quan hệ; chỉ lấy sao đầu, không xét kế thừa lớp và toàn bộ bề mặt chữ model sinh.
- Giá: một vòng sửa reviewer và kiểm lại; chưa phát hành, không có lượt model trả phí.
- Luật: kiểm quan hệ phải giữ hoá–sao–cung–lớp–thời điểm và phạm vi câu/vế; vế mơ hồ cần viết lại. Ca âm phải gồm hai sao, hai hoá, nguồn/cung sau liên từ, nhiều cửa sổ và chip.
- Nâng: docs/bay/ai-rag.md; scripts/test-lop-han-3b.ts đã có regression và được nối CI. Không push sổ lên main vì chủ dự án cấm push trong phiên này.
- Lần: 2
- Lặp 20/11 (CELES-92): chiều ngược lại. Bộ kiểm CHẶN NHẦM câu đúng của model thật ("Hóa Quyền của đại vận 35–44 tuổi vào Thái Âm", "Hóa Kỵ nhập Văn Xương", "Thái Âm có Hóa Khoa") và chỉ báo lỗi đầu, nên Focused trả 502 "Celes chưa trả lời được" ~6/12 lượt vận hạn trên production ~2 ngày; đường 502 không ghi log nên không ai thấy. Gốc giống lần 1: ca test là câu AI tự nghĩ ra, không phải câu model thật sinh; ca dương ("phải qua") còn mỏng hơn ca âm. Sửa ở 0253da3 (nhánh viec/sua-hoa-tuoi-dai-van), sau sửa 1/12. Đề xuất máy canh (chờ chủ dự án duyệt): (a) bộ câu thật đúng dữ kiện lấy từ lượt model thật, đóng băng làm ca "phải qua" trong test-lop-han-3b (CI đỏ khi bộ kiểm chặn nhầm); (b) log 502 có mã lỗi (đã thêm ở 0253da3) để đếm tỉ lệ 502 sau mỗi lần deploy.

## 17/10/2026 · Baseline lấy nhầm khung hiện tại có thể tự xác nhận · ai-rag
- Thẻ: baseline, snapshot, khung, co env, B4
- Chuyện gì: reviewer vòng2 CEL-200 phát hiện generator base-root đọc dữ kiện cũ nhưng vòng lặp câu hỏi lại dùng khung hiện tại; base còn ghi cứng25ad334. Sửa B4 sẽ làm chứng cứ nguồn bị lẫn nếu chỉ sinh lại mẫu.
- Gốc: đường dẫn base chỉ bao một phần đồ thị, metadata không ràng buộc nội dung nguồn.
- Giá: phải dựng baseline25ad334+B4 độc lập và sửa generator trước nghiệm thu; chưa push, không tốn model.
- Luật: generator đọc cả khung/dữ kiện từ cùng cây nguồn, alias về chính cây đó; ghi commit/tree và bản vá ngoại lệ. Kiểm env runtime qua entry point, không chỉ truyền boolean vào helper.
- Nâng: docs/bay/ai-rag.md; test-lop-han-v3 kiểm bản vá khi ghi mẫu, băm cả khung; test-lop-han-env nối CI theo việc1 đã duyệt. Chưa đưa sổ lên main vì chủ dự án chưa cho push.
- Lần: 1
- Nâng: `docs/bai-hoc/cach-lam.md` mục "Kiểm và báo". Lần 2 → máy canh trích nguyên văn trong
  `scripts/test-luat-to-hop.ts` (nhánh `viec/van-han-lop-han`, 10beac8).
- Lần: 4
- Lặp 31/10 (lần 4): soát câu bị bộ kiểm lớp hạn chặn (CELES-46), AI dựng lại lá 24/8/2000 bằng script
  gõ tay giờ 9 thay vì giờ Tuất (20) đang dùng trong `LA_SO_DO` của `scripts/do-lop-han-that.ts`, rồi báo
  chủ dự án "Liêm Trinh ở Tật Ách" để kết luận câu "Hóa Kỵ vào Liêm Trinh" sai. Thật ra Liêm Trinh ở
  Mệnh (Tuất); câu bị chặn vì trộn lưu Kỵ 2026 với Kỵ gốc. Gốc: thông số lá số gõ lại theo trí nhớ thay vì
  lấy từ nguồn của bộ đo, và không đối chiếu với lá số chủ dự án nhìn thấy. Giá: chủ dự án phải bắt lỗi,
  một lượt trả lời sai, sửa lại backlog. Luật: dựng lại lá số để soát thì import đúng thông số từ nguồn
  bộ đo (`LA_SO_DO`), không gõ tay; nêu vị trí sao thì in kèm ngày giờ đã dùng. Máy canh đề xuất (chờ
  chủ dự án duyệt): cờ `--in-la-so <ten>` trong `do-lop-han-that.ts` in vị trí sao từ chính `LA_SO_DO`,
  để AI soát bằng lệnh đó thay cho script tự viết.
- Lặp 17/10 (lần 3, hai chuyện): (a) giải pháp việc A ghi "câu Triệt tiền vận, Tuần hậu vận không có
  trong 15 cuốn"; chủ dự án phản đối, chuyen-gia-tu-vi tìm ra Ảo bí 4819 nói nguyên văn — grep của AI
  chỉ dùng vài biến thể chữ ("hậu vận", "sau 30") nên sót câu Hán Việt "hậu khán Tuần". (b) nói đường
  luận dùng "6 đoạn sách" trong khi v3 dùng 8 (hạ 4 khi thư viện khớp đủ) — số 6 chỉ của chat. Gốc
  chung: khẳng định PHỦ ĐỊNH ("không có", "chỉ có") cần quét hết mà AI dừng ở lần grep đầu. Giá: chủ
  dự án phải sửa lưng; bản 7 đẩy lên nhánh với câu sai, phải sửa lại (56636f0). Máy canh đề xuất:
  agent chuyen-gia-tu-vi bắt buộc soát mọi câu "sách không có / chỉ một sách" trước khi trình (thêm
  vào luật đầu ra của agent và mục Kiểm và báo); với mã, câu số liệu (số đoạn, mốc) phải kèm tệp:dòng.
- Lặp 17/10: trình chủ dự án luật Bạch Hổ + Lưu Hổ "đủ 2 nhóm nguồn" và được duyệt; celes-domain đọc
  lại thì Hàm số 2567/2587 nói BỘ Tang Hổ + Lưu Tang Hổ, không phải Hổ đơn — chỉ còn một nhóm. Kình
  cũng bị gắn "cung hỏi" mà sách chỉ nói Mệnh và hạn. Gốc: số dòng lấy từ bảng tần suất (đếm chữ),
  không đọc nguyên văn từng dòng trước khi trình. Giá: chủ dự án duyệt trên dữ kiện sai, phải duyệt
  lại. Máy canh: mỗi nguồn trong luật phải kèm câu trích, test mở tệp sách đúng dòng và đỏ khi không
  khớp nguyên văn / không gọi tên đủ sao; phần "bộ rộng hơn" máy không bắt — vẫn đọc bằng mắt.

## 18/10/2026 · Ẩn dụ và chữ nội bộ của AI suýt thành lời Celes · ai-rag
- Thẻ: an-du, chu-noi-bo, tieng-long, loi-luan-de-hieu, xe-duong
- Chuyện gì: chủ dự án dùng ẩn dụ "cung gốc là xe, vận hạn là đường" để giải thích cách luận. AI đưa
  luôn ẩn dụ đó vào thiết kế, rồi gợi ý câu mẫu cho Celes: "năm nay đường gồ ghề, nhưng Quan Lộc gốc
  của bạn…". Trước đó cũng đã có "nền", "lực cản", "đang đỡ", "tín hiệu" lọt từ nhãn nội bộ ra lời luận
  (dấu vết: `AN_DU_CAM` ở `lib/rag/dau-an.ts`, `CUM_TIENG_LONG_CAM` ở `lib/rag/chuan-ngon-ngu.ts`).
  Chủ dự án nói đã nhắc nhiều lần.
- Gốc: AI đặt tên khái niệm để tự nghĩ (nhãn nội bộ, ẩn dụ của chủ dự án) rồi dùng đúng tên đó trong
  prompt và câu mẫu. Không có bước nào tách "chữ để thiết kế" khỏi "chữ Celes được nói". Danh sách cấm
  chỉ quét câu thư viện (`kiemCauDauAn`) và in vào prompt; lời model sinh ra trong chat không bị quét
  bằng danh sách đó (`soatNgonNgu` chỉ bắt "yếu tố đang đỡ").
- Giá: chủ dự án phải sửa lưng lần nữa; câu mẫu sai đã nằm trong tệp phương án C1 bản 4.
- Luật: ẩn dụ chủ dự án dùng để giải thích và nhãn nội bộ (vững/yếu, nền, xe, đường, lực…) KHÔNG vào
  câu mẫu hay chữ hướng dẫn model nói. Khi thiết kế, viết luôn câu Celes sẽ nói bằng lời thường (tên sao,
  tên cung, chuyện đời cụ thể) và đọc lại câu đó như người dùng không biết tử vi.
- Nâng: `docs/bai-hoc/cach-lam.md` mục "Giao tiếp với chủ dự án". Lặp nên đề xuất máy canh: validator lời
  chat lớp hạn (sau cờ, tăng `PHIEN_BAN_VALIDATOR`) quét `CUM_TIENG_LONG_CAM` + `AN_DU_CAM` + cụm ẩn dụ
  xe/đường; giao máy 2 trong 3b (việc e).
- Lần: 2

## 17/10/2026 · Ví dụ của chủ dự án bị áp nguyên làm luật · quy-trinh
- Thẻ: vi du chu du an, hoa giai, hoi chu du an quyet, quy tac tu vi
- Chuyện gì: giải pháp việc A (vận hạn) định lấy danh sách hoá giải chủ dự án nêu làm ví dụ (Hóa Khoa,
  Giải Thần, Tử Vi, Tuần Triệt) làm luật; lại hỏi chủ dự án "có cho sao toạ thủ nặng hơn sao chiếu
  không". Kiểm sách: danh sách đó là câu Khảo luận 2109 chỉ nói về La Võng; danh sách đủ ở Khảo luận
  1671–1672; toạ thủ nặng hơn chiếu là quy tắc sẵn (Hàm số 737).
- Gốc: coi lời chủ dự án là đặc tả chuyên môn, và đẩy câu hỏi chuyên môn lên người thay vì tra sách.
  Không có bước soát chuyên môn riêng trước khi trình (phan-bien soi kiến trúc, không soi tử vi).
- Giá: chủ dự án phải sửa lưng hai lần trong một lượt; bản 5 phải làm lại.
- Luật: ví dụ của chủ dự án phải qua sách; điều có quy tắc tử vi thì không hỏi người quyết.
- Nâng: `docs/bai-hoc/cach-lam.md` (Giao tiếp); máy canh = agent `chuyen-gia-tu-vi` (nhánh
  `viec/agent-chuyen-gia-tu-vi`, gọi bắt buộc khi giải pháp chạm chuyên môn).
- Lần: 1

## 17/10/2026 · Trình mâu thuẫn sách mà không có giải pháp · quy-trinh
- Thẻ: sach nguoc nhau, mau thuan, de xuat, chuyen-gia-tu-vi
- Chuyện gì: giải pháp việc A bản 6 đưa bốn chỗ "sách nói ngược nhau" để chủ dự án tự chọn bên, không
  kèm đề xuất. Đọc lại ngữ cảnh thì ít nhất ba chỗ không ngược thật: Chìa khóa 756 "tứ sát" là Không
  Kiếp Kình Đà (mục Thiên Không), không phải Hỏa Linh; Khảo luận 2453 nói SAO Thiên Đồng còn Bổ Túc
  491 nói CÁCH Cơ Nguyệt Đồng Lương; Triệt ở Mệnh "chặn hung" và "thiếu niên vất vả" là hai mặt.
- Gốc: agent chuyên gia được dặn "nêu cả hai, KHÔNG tự chọn", và tôi chép nguyên kết quả đó lên mà
  không đọc ngữ cảnh từng câu. Câu trích một dòng tách khỏi đoạn nên trông như ngược nhau.
- Giá: chủ dự án phải sửa lưng; phải soát lại cả bốn chỗ.
- Luật: chỗ sách ngược nhau phải trình kèm đề xuất hoà giải (điều kiện hoà, hoặc nghiêng bên nào và vì
  sao); chủ dự án duyệt đề xuất chứ không tự chọn từ con số không.
- Nâng: `docs/bai-hoc/cach-lam.md` (sửa luật "ví dụ chủ dự án"); agent `chuyen-gia-tu-vi` đổi định dạng
  đầu ra thành "Sách nói ngược nhau: đề xuất để chủ dự án duyệt" (commit `7df47b1`, đã gộp main).
- Lần: 2
- Lặp 19/10: trình hai điểm chuyên môn CEL-200 (Đà La đắc địa ở đâu; Nhật Nguyệt Sửu Mùi gặp Kỵ) mà
  không đề xuất, chưa qua `chuyen-gia-tu-vi`. Chuyên gia soát xong thì cả hai chỗ AI đặt tạm đều sai:
  Đà suýt sửa engine theo phía thiểu số (Thiên Lương + Ảo bí, trong khi ~6 nhóm nói tứ mộ đắc); Nhật
  Nguyệt bị hạ mức 'giam' trong khi 4 nhóm sách nói Kỵ làm sáng, và TH 4091 bị đọc nhầm là câu bác.
  Gốc mới: luật đã có trên main nhưng phiên không thấy (xem mục 18/10 "Mục xin quyết thiếu bối cảnh").

## 18/10/2026 · Mục xin quyết thiếu bối cảnh, chủ dự án không hiểu · quy-trinh
- Thẻ: xin quyet, boi canh, chua hieu, cau hoi chu du an, tom tat qua gon
- Chuyện gì: trình phương án mã 3a' (CEL-200) kèm 5 mục cần quyết. Ba mục chủ dự án trả lời "chưa
  hiểu": "luật chỉ có một nguồn", "bỏ ép hai mặt (A/B)", "C-D theo cách rẻ". Mỗi mục chỉ nêu tên kỹ
  thuật và lựa chọn, không nói đó là chức năng gì, người dùng gặp nó ở đâu, hiện đang chạy ra sao.
- Gốc: AI viết câu hỏi từ ngữ cảnh của chính nó (tên tệp, mã bước C-D, nhãn của reviewer) sau một
  phiên dài, và coi như chủ dự án cũng đang giữ ngữ cảnh đó.
- Giá: mất một vòng hỏi lại; chủ dự án phải yêu cầu đổi cách trình.
- Luật: mỗi mục xin quyết phải có đủ: (1) chức năng gì, người dùng gặp ở đâu (chat, bài luận, bản đồ…);
  (2) hiện đang chạy thế nào; (3) đổi gì, kèm một ví dụ cụ thể; (4) mỗi lựa chọn dẫn tới đâu; (5) AI
  đề xuất gì, vì sao. Không dùng mã bước (C-D), tên reviewer hay tên tệp làm chủ ngữ.
- Nâng: `docs/bai-hoc/cach-lam.md` mục "Giao tiếp với chủ dự án". Lần 2 → đề xuất máy canh (dưới), chờ
  chủ dự án duyệt.
- Lần: 2
- Lặp 19/10: xin duyệt "tăng PHIEN_BAN_NGHIENG_LOP_HAN" mà không nói đó là gì, ảnh hưởng gì; chủ dự án
  hỏi "tăng cái gì?". Gốc lần này KHÔNG phải thiếu luật: `CLAUDE.md` nạp `docs/bai-hoc/cach-lam.md` từ
  thư mục chính, mà thư mục chính đang ở nhánh `viec/toi-uu-token` rẽ trước 17/10, còn việc làm trong
  worktree `viec/van-han-lop-han` cũng cũ → ba luật 17–18/10 (xin quyết tự đứng, sách ngược kèm hoà
  giải, chạm chuyên môn qua chuyen-gia-tu-vi) không hề có trong ngữ cảnh. Bài học lên main không tới
  được phiên đang chạy trên nhánh cũ. Giá: một vòng hỏi lại, chủ dự án phải nhắc luật.
  Máy canh đề xuất: hook SessionStart so `docs/bai-hoc/cach-lam.md` đang có với
  `git show origin/main:docs/bai-hoc/cach-lam.md`; khác thì in bản main vào ngữ cảnh (kèm dòng "bài học
  mới hơn nhánh này"). Chặn ở đầu mọi phiên, cả hai máy, không phụ thuộc nhánh đang checkout.

## 18/10/2026 · Lại đề xuất luật ép model sau khi đã chốt không ép · ai-rag
- Thẻ: ep model, hai mat, luat cung prompt, noi dep, can cu
- Chuyện gì: chủ dự án đã chốt C3 "không ép trả lời hai mặt" và đã nói nhiều lần rằng luật ép cứng làm
  model luận kém đi. Vậy mà trong mã vẫn còn "NÓI CẢ HAI MẶT, LUÔN LUÔN" (do AI thêm ngày 16/10,
  `nghieng-ve.ts:892`) cùng đoạn đổi mốc cho đủ hai phía (:636). Khi trình phương án, AI còn đưa ra
  phương án (A) giữ "cân hai mặt" để chủ dự án chọn.
- Gốc: AI coi luật ép là lưới an toàn ("cho không phán một chiều"), mà không thấy rằng khi không có căn
  cứ thì ép nói đủ hai phía chính là bắt model bịa. Quyết định ở tầng nguyên tắc (C3) không được AI
  kéo xuống rà từng câu prompt đang chạy.
- Giá: chủ dự án phải nhắc lại nguyên tắc; mất một vòng quyết.
- Luật: không thêm vào prompt luật đòi model PHẢI nói một nội dung (hai mặt, điểm đẹp, lời khuyên…)
  bất kể có căn cứ hay không. Chỉ được viết "có căn cứ thì nêu, không có thì thôi". Khi chủ dự án chốt
  một nguyên tắc về prompt, grep mọi prompt đang chạy để tìm câu trái nguyên tắc đó.
- Nâng: `docs/bay/ai-rag.md` (trong commit gỡ ép hai mặt của CEL-200, nhánh `viec/van-han-lop-han`).
  21/11: thêm luật "Văn Celes dở thì không đề xuất thêm luật/khuôn" vào `docs/bai-hoc/cach-lam.md`;
  máy canh (trần độ dài lời dặn chat) chờ chủ dự án duyệt trong CELES-99.
- Lần: 3 (chủ dự án nói đã trao đổi các lần trước; mục C3 bản 4)
- Lặp 21/11 (CELES-99, bài chat "Năm 2027" viết gượng): hai lần trong một ngày. Bản 1 đề xuất thêm
  luật và khuôn bốn đoạn cho câu hỏi cả năm; chủ dự án bác ("quá nhiều rule chỉ khiến model trả lời kém
  đi"). Bản 2 vẫn có bước "máy chọn 2–3 điều chính, mỗi điều kèm dòng đỡ" và bước dịch nhãn thuật ngữ;
  chủ dự án bác lần nữa ("lại quay về vòng lặp cũ: ép model nói 2-3 câu, rồi lại phải kèm 1 cái gì đó").
  Gốc lần này: AI không đọc lại lịch sử đo của CELES-34 trước khi đề xuất. Lịch sử đó đã cho thấy khuôn
  chia ô làm model đi đúng từng ô bằng chữ trống (07/11), và model chép chữ trong luật (08/11). Thêm
  nữa, chính lời dặn đang chạy BẮT dịch thuật ngữ (`chuan-ngon-ngu.ts:187-189`), AI lại đề xuất dịch thêm.
  Giá: hai bản phương án bị bác, chủ dự án phải giải thích lại ba lần.
  Luật bổ sung: văn Celes dở thì trước khi đề xuất, đọc lịch sử đo (`T find` + báo cáo trong
  `D:\Celestia\`) và rà lời dặn đang chạy tìm câu GÂY ra lỗi để gỡ; không đề xuất thêm luật, khuôn, câu
  mẫu hay "nói N điều". Máy canh đề xuất (chờ chủ dự án duyệt, nằm trong CELES-99 bản 3 mục 4.4): bài
  kiểm trần độ dài lời dặn chat, thêm luật thì phải bớt chỗ khác hoặc nâng trần có lý do.

## 22/10/2026 · Timeout chưa phải lượt không tiêu tài nguyên · ai-rag
- Thẻ: timeout, usage, doi soat, ngan sach, restart
- Chuyện gì: QC X1 bắt nhánh lỗi provider ghi token dự kiến rồi xóa dấu cho cả mất mạng/timeout; bộ kiểm ban đầu chỉ có 429 nên chưa bắt được.
- Gốc: gộp phản hồi từ chối rõ với kết quả chưa biết vào cùng nhánh xử lý, coi ước lượng như usage đã quyết toán.
- Giá: một vòng sửa và bổ sung ca kiểm trước commit; chưa gọi model thật hoặc ảnh hưởng người dùng.
- Luật: timeout/mất mạng/server chưa biết kết quả phải giữ dấu đối soát, dừng fallback và chặn cả sau restart; chỉ từ chối rõ mới được tiếp tục theo hợp đồng.
- Nâng: docs/bay/ai-rag.md; ca AbortError/HTTP 500 và restart trong scripts/test-ngan-sach-thu.ts đã PASS, đăng ký CI cùng X1. Ghi trên nhánh X1 vì phiên này không được push main.
- Lần: 1
## 22/10/2026 · Đổi quy tắc vận hạn mà mẫu đóng băng không bắt · engine
- Thẻ: phienBan, van tay, mau dong bang, van han, nguyet han
- Chuyện gì: X2 (nguyệt hạn Cách 1) đổi cung tháng của mọi lá số, nhưng `test-ansao-chuan` vẫn xanh
  khi chưa tăng `PHUONG_PHAP.phienBan`. Lần trước (CELES-37) cũng vậy với một quy tắc vận hạn.
- Gốc: vân tay lớp 3 chỉ chụp cung + sao GỐC. Tiểu hạn, nguyệt hạn, lưu tinh tính ngoài `lapLaSo`
  nên nằm ngoài mẫu; máy canh "đổi kết quả mà không tăng phiên bản" có lỗ đúng ở lớp hay đổi nhất.
- Giá: hai lần chỉ dựa vào người nhớ tăng phiên bản; quên là đệm phát bài nói cung tháng sai
  (dấu logic `lg` lấy từ `phienBan`). Phải mở CELES-37 và T-03 để vá.
- Luật: lớp tính nào nằm ngoài `lapLaSo` mà vào lời luận thì phải vào vân tay của `test-ansao-chuan`.
- Nâng: máy canh T-03 (079c8d0, nhánh `viec/tich-hop-dot-1`) — vân tay thêm tiểu hạn, nguyệt hạn,
  lưu tinh; thử đột biến công thức nguyệt hạn thì CI đỏ. `docs/bay/engine.md` thêm một dòng trỏ tới.
- Lần: 2 (lần 1: CELES-37, chưa ghi sổ)

## 06/11/2026 · Câu xin quyết chỉ nằm trong tệp, không ra chat · quy-trinh
- Thẻ: xin quyet, khung chat, cau hoi chu du an, tep D:\Celestia, trinh bay
- Chuyện gì: CELES-62 viết Q1–Q5 trong `D:\Celestia\GIAI-PHAP-AI-MAT-BOI-CANH-2026-11-06.md`, câu trả lời
  trong chat chỉ trỏ tới tệp. Chủ dự án dặn: "lần sau gửi các Q ra đây luôn để tôi check".
- Gốc: luật cũ chỉ nói tệp phải ở chỗ dễ tìm và in đường dẫn, nên AI coi in đường dẫn là đủ. Chủ dự án
  lại muốn quyết ngay trong chat, không phải mở tệp.
- Giá: chủ dự án phải nhắc, thêm một lượt để chép lại Q1–Q5 ra chat.
- Luật: câu xin quyết chép nguyên ra chat (lựa chọn + đề xuất); tệp chỉ là bản đầy đủ có dẫn chứng.
- Nâng: `docs/bai-hoc/cach-lam.md`, mục Giao tiếp, gộp vào luật "Tệp trình chủ dự án đọc".
## 26/10/2026 · Viện luật "Nam phái làm chuẩn" đã bỏ để chặn phương án tứ hoá · cach-lam
- Thẻ: luat cu, AGENTS.md, tu hoa, phai, quyet dinh
- Chuyện gì: khi phân tích vì sao chat không dùng sách Tứ Hoá Phái, AI đề xuất phải mở phiên
  [CHIẾN LƯỢC] vì thêm lưu tứ hoá "đụng luật Nam phái làm chuẩn". Chủ dự án đã bỏ luật đó từ lâu
  nhưng nó vẫn nằm ở AGENTS.md (quyết định số 1) và ba tệp subagent.
- Gốc: quyết định đổi bằng lời, không ai gỡ chữ khỏi các tệp nạp mọi phiên; AI tin tệp.
- Giá: một vòng trình sai (đẩy việc sang phiên chiến lược không cần), chủ dự án phải sửa lưng.
- Luật: chủ dự án bỏ một luật thì grep mọi tệp nạp vào phiên (AGENTS.md, .claude/agents, .claude/skills,
  docs/bay, docs/bai-hoc) và gỡ trong cùng lượt.
- Nâng: AGENTS.md (gỡ luật + ghi chú "không có phái chuẩn"), celes-domain, chuyen-gia-tu-vi, phan-bien,
  chien-luoc, danh-gia-tac-dong, soat-chi-phi.
- Lần: 1
## 12/11/2026 · Gắn nghĩa cố định cho sao, và đề xuất "Kỵ gặp Tuần Triệt nhẹ đi" sai sách · bay/engine
- Thẻ: chieu-sao, tinhChat, Hoa Ky, Tuan Triet, anh chup, model gia
- Chuyện gì: (1) code đếm tốt/xấu theo nhãn cát/hung cố định nên Kình Dương đắc địa bị luận xấu, cung
  xung chiếu mặc định là lực cản; chủ dự án sửa lưng 11/11. (2) Khi chuyển sang `chieuSao`, AI đề xuất
  áp luật chung "sao xấu gặp Tuần Triệt bớt xấu" cho Hóa Kỵ; `chuyen-gia-tu-vi` bác bằng TVƯD, Ảo bí,
  NLTT. (3) Đổi nghĩa engine làm ảnh chụp `boi-canh-dong-bang.json` và model giả trong test lệch theo.
- Gốc: nghĩa tốt/xấu nằm ở nhãn tĩnh thay vì xét bộ; luật chung bị áp như luật tuyệt đối.
- Giá: một vòng rà toàn bộ (CELES-72), hai lượt sửa engine, cập nhật chọn lọc 716 + 196 trường ảnh chụp.
- Luật: luận tốt/xấu chỉ qua `lib/tuvi/chieu-sao.ts`; luật chung về Tuần Triệt không áp cho Kỵ; đổi nghĩa
  engine thì cập nhật ảnh chụp CHỌN LỌC (chỉ `noiDung`, kiểm mọi trường khác y nguyên), không `--sinh`.
- Nâng: `docs/bay/engine.md`. Máy canh: `scripts/test-chieu-sao.ts` (grep cấm `tinhChat` ngoài danh sách).
- Lần: 1

## 21/11/2026 · Chặn cứng câu trả lời vì một chữ cấm · ai-rag
- Thẻ: 502 chu cam, van rong, chan cung, tang B, test khoa hanh vi sai
- Chuyện gì: sau CELES-92 (đã lên production) người dùng vẫn thấy "Celes chưa trả lời được lúc này". Log
  production 20/11 17:45 UTC: lần viết lại chỉ còn lỗi CHU_LOP_HAN (một chữ "nền"/"nhịp") → 502. Chủ dự án
  sửa lưng 21/11: "từ ngữ sai thì chặn, báo lỗi rất nguy hiểm, làm người dùng tưởng app lỗi … nguyên tắc phải
  luôn có câu trả lời".
- Gốc: lỗi chữ được xếp tầng B ("viết lại") nhưng hết lượt viết lại thì đi chung lối với lỗi dữ kiện (502).
  Bộ lọc chỉ có lối "chặn", không có lối "sửa rồi trả". Thêm nữa, lời dặn model không liệt kê chữ cấm mà
  còn tự dùng "nền", dữ liệu engine có sẵn chữ cấm, và bộ soát quét cả phần ẩn. Test `test-lop-han-3b` lại
  khẳng định "lỗi chữ lặp → văn rỗng", tức test KHOÁ đúng hành vi sai, nên CI xanh suốt.
- Giá: hai lần chủ dự án báo lỗi trên production (20/11, 21/11), một lần push production chưa trị dứt
  (CELES-92), chủ dự án phải sửa lưng nguyên tắc. Lần 1 cùng gốc: 31/10 đường chat cũ 23/24 lượt rỗng vì
  "nhịp" (sửa bằng `boCauPham`, nhưng không thành luật chung nên đường Focused lặp lại).
- Luật: lỗi từ ngữ không bao giờ làm mất câu trả lời: viết lại, rồi sửa riêng câu (có chốt giữ nghĩa) hoặc
  làm mềm bằng mã, rồi vẫn trả bài và ghi log. Chỉ sai dữ kiện mới được báo lỗi. Test khẳng định "lỗi chữ →
  văn rỗng" là test sai, phải sửa.
- Nâng: `docs/bay/ai-rag.md` (nhánh viec/celes-95-khong-chan-vi-chu, d73dca3). Máy canh đã có cho đường
  Focused: khối CELES-95 trong `scripts/test-focused.ts` (đột biến: gỡ lối trả bài thì đỏ). Đường cũ chưa có
  máy canh: task CELES-96.
- Lần: 2

## 13/12/2026 · Chủ dự án giao xử lý, AI lại tóm tắt và hỏi lại · quy-trinh
- Thẻ: tom tat lai, giao xu ly, uy quyen, hang cho, vong khong khep
- Chuyện gì: chủ dự án giao rà toàn bộ việc tồn đọng và đưa giải pháp (CELES-110). AI viết bản đánh giá
  dài kèm 5 câu xin quyết, lượt sau lại tóm tắt nội dung bản đó trong chat. Chủ dự án sửa lưng 13/12:
  "tôi ko cần bạn tóm tắt lại nội dung … tự đánh giá các đầu công việc, và xử lý chúng, chỉ hỏi lại tôi
  khi các công việc động tới tiền, hay thay đổi chiến lược sản phẩm, còn lại tự xử lý hết đi".
- Gốc: luật cũ đưa gần như mọi thứ qua chủ dự án (nghiệm thu, gộp main, sách nói ngược nhau, cờ "cần
  duyệt" cho mọi việc lớn), nên AI quen dừng ở bước trình bày thay vì làm. Hàng chờ 12/12 có 23 mục,
  cũ nhất 54 ngày, khoảng 11 mục là nhiễu; sau khi gom còn 5 câu thật sự cần chủ dự án.
- Giá: một lượt trả lời bỏ đi; chủ dự án phải tự nói rõ phạm vi uỷ quyền; việc đọng nhiều tuần.
- Luật: chủ dự án giao xử lý thì làm và báo kết quả, không tóm tắt lại điều đã biết; chỉ hỏi tiền,
  chiến lược sản phẩm, việc chỉ chủ dự án làm được (CELES-112).
- Nâng: `docs/bai-hoc/cach-lam.md`; AGENTS.md mục "Ai quyết gì"; AI-PHOI-HOP.md mục 2 và 5; bốn skill
  và hai agent (nhánh viec/uy-quyen-ai). Quyết định: `docs/chien-luoc/vong-khep-2026-12.md`.
- Lần: 1

## 27/12/2026 · Bài kiểm xanh mà không canh gì · quy-trinh
- Thẻ: xanh gia, may do hong, bo sinh ngau nhien, tab an
- Chuyện gì: ba bài kiểm xanh nhiều tuần nhưng không đo thứ cần đo. (1) Bộ sinh lá số ngẫu nhiên hỏng nên gần
  như không có lá số nam. (2) Bài đo mệnh bàn trên điện thoại đo lúc bàn nằm trong tab ẩn, mọi số đều bằng 0.
  (3) Một chú thích "dị bản" ở đầu bài kiểm hợp thức hoá một chỗ an sao sai.
- Gốc: bài kiểm chỉ khẳng định kết quả đúng, không khẳng định mẫu có đủ loại và số đo khác 0.
- Giá: lỗi an sao và lỗi giao diện sống trên bản chạy thật, phải rà lại cả ba bài.
- Luật: bài kiểm nào cũng đếm mẫu theo loại (nam / nữ, sáng / tối, đúng / sai) và đỏ khi một loại bằng 0;
  thử phá mã một lần để chắc bài sẽ đỏ.
- Nâng: `docs/bai-hoc/cach-lam.md`
- Lần: 1

## 27/12/2026 · Báo "cả bộ đạt" khi mới đọc dòng cuối · quy-trinh
- Thẻ: tail log, loc loi tsc, bo sot TRUOT
- Chuyện gì: đọc vài dòng cuối của nhật ký rồi báo chủ dự án là đạt, trong khi ở trên có bài trượt. Lần khác lọc bỏ
  mọi lỗi tsc của thư mục `e2e/` cho gọn nên che mất một lỗi thật, CI đỏ mới biết.
- Gốc: lọc output để tiết kiệm ngữ cảnh nhưng lọc cả phần cần thấy.
- Giá: một lần báo sai phải đính chính, một vòng CI.
- Luật: lọc theo chữ TRƯỢT trên TOÀN BỘ nhật ký, rồi mới xem dòng tổng; bỏ qua lỗi thì nêu đúng tên lỗi, không bỏ cả thư mục.
- Nâng: `docs/bai-hoc/cach-lam.md`
- Lần: 1

## 27/12/2026 · Sửa một chỗ, sót chỗ cùng luật · ai-rag
- Thẻ: hai noi cham, dem sao va can sao, sua sot V3
- Chuyện gì: một nơi đếm sao, nơi khác cân sao, nên hai màn hình nói ngược nhau về cùng một năm. Một bản sửa ở khung
  C4 bị khung V3 bỏ qua mà không ai biết. Trang mười năm chỉ nhận dữ kiện của một năm từ ngày đầu.
- Gốc: cùng một phép chấm được viết ở nhiều nơi.
- Giá: nhiều vòng sửa lặp, chủ dự án gặp lại lỗi cũ.
- Luật: trước khi sửa một luật chấm, grep mọi nơi dùng luật đó; hai nơi trở lên thì gom về một hàm rồi mới sửa.
- Nâng: `docs/bay/ai-rag.md`
- Lần: 1

## 27/12/2026 · Model có kết luận nhưng thiếu căn cứ thì bịa lý do · ai-rag
- Thẻ: ket luan theo han, can cu goc, bia ly do
- Chuyện gì: lời dặn đưa kết luận tính từ lớp hạn nhưng phần dữ kiện chỉ có sao gốc. Model lấy sao gốc giải thích
  chuyện của năm.
- Gốc: kết luận và căn cứ đi vào lời dặn từ hai nguồn khác nhau.
- Giá: câu trả lời sai lý do dù đúng chiều.
- Luật: kết luận lấy từ đâu thì căn cứ in cạnh nó phải lấy từ đó; câu dữ kiện máy in ra phải tự qua được bộ soát của mình.
- Nâng: `docs/bay/ai-rag.md`
- Lần: 1

## 27/12/2026 · Nói "không sách nào" khi chưa tìm hết · engine
- Thẻ: dan sach, cau phu dinh, trich tu tri nho
- Chuyện gì: viết "không sách nào khác theo" rồi mới tìm ra sách khác có. Cũng dẫn điều khoản của Vercel theo trí nhớ và
  sai chữ.
- Gốc: kết luận phủ định viết trước khi tìm đủ.
- Giá: phải sửa lại ghi chú và tài liệu.
- Luật: câu phủ định chỉ viết sau khi tìm cả kho sách kèm biến thể Hán Việt; điều khoản dịch vụ thì mở trang gốc chép nguyên văn.
- Nâng: đã có luật trong `docs/bai-hoc/cach-lam.md` (mục Kiểm và báo)
- Lần: 2

## 27/12/2026 · Tính giá chỉ kiểm một gói · quy-trinh
- Thẻ: bang gia, goi nam lo, cau mien phi
- Chuyện gì: bản nháp giá tính lãi cho gói tháng nhưng không tính gói năm (lỗ khi dùng hết) và quên 5 câu miễn phí mỗi
  ngày vẫn chạy sau khi hết số dư.
- Gốc: chỉ kiểm trường hợp dễ thấy.
- Giá: không mất tiền vì phản biện bắt được trước khi chốt.
- Luật: bảng giá nào cũng tính trường hợp khách dùng hết lượt, cho TỪNG gói, gồm cả phần miễn phí.
- Nâng: `docs/chien-luoc/gia-va-goi-2026-12.md`
- Lần: 1

## 27/12/2026 · Làm quá kỹ một cụm, hai ngày được một phần bảy · quy-trinh
- Thẻ: cham, gop main muon, danh bong
- Chuyện gì: giữ việc đã xong trên nhánh để làm thêm cho đẹp. Chủ dự án sửa lưng 26/12: "tại sao lâu vậy, 2 ngày rồi mới
  đc 1/7, làm việc smart hơn đi".
- Gốc: coi cả kế hoạch là một khối, không gộp từng phần đã xong.
- Giá: hai ngày.
- Luật: cụm nào xong và CI xanh thì gộp main ngay; đọc lại danh sách, bỏ hoặc gộp việc không còn đáng làm trước khi làm tiếp.
- Nâng: `docs/bai-hoc/cach-lam.md`
- Lần: 1

## 31/12/2026 · Nhãn cho máy lọt thành lời Celes, đo sai câu hỏi · ai-rag
- Thẻ: nhan noi bo, vuong, yen, loi van tu nhien, cham mu, tieu chi
- Chuyện gì: chủ dự án chê văn Hỏi Celes gượng qua nhiều phiên. Mỗi phiên đổi luật viết hoặc đổi model, chấm "bản mới
  hơn bản cũ" rồi báo đạt, trong khi 79% số câu vẫn không ai nói như vậy. Câu "năm nay yên" còn nằm cả trong ghi chú của AI.
- Gốc: chữ gượng do chính mã viết ra ("vướng", "ở mức ngang", "điểm gỡ") rồi gửi cho model, model chép lại. Và chưa lần
  nào chấm câu "người thật có nói vậy không", chỉ so hai bản dở với nhau.
- Giá: nhiều phiên từ tháng 10 tới tháng 12, chủ dự án phải nhắc lại cùng một lỗi.
- Luật: kết quả tính chỉ là mã số; chữ nào tới model phải là câu nói hoàn chỉnh. Chấm văn bằng ngưỡng tuyệt đối, người
  chấm phải qua đề thi có câu cài lỗi trước.
- Nâng: máy canh `scripts/test-ke-han.ts`, `scripts/test-ke-goc.ts`, `scripts/test-cham-loi.ts` (đều trong CI); tiêu chí ở
  `docs/chien-luoc/CELES-120-tieu-chi-nghiem-thu.md`; một dòng trong `docs/bai-hoc/cach-lam.md`
- Lần: 3

## 01/01/2027 · Chấm câu lẻ rồi báo chất lượng cả hội thoại · ai-rag
- Thẻ: cham cau le, hoi tiep, mat ngu canh, tong quan
- Chuyện gì: báo điểm giọng văn 94% từ 40 câu hỏi rời. Chủ dự án hỏi 3 câu liền nhau thì câu 3 tụt từ 2027 về 2026, câu tổng quan chỉ có một ý.
- Gốc: bộ chấm không có lượt thứ hai, nên mọi lỗi của việc nối câu (năm, tháng, chuyện, cảnh người hỏi) nằm ngoài phép đo.
- Giá: chủ dự án tự bắt lỗi nặng trên bản đang chạy.
- Luật: đổi phần hỏi đáp thì chấm cả đoạn hội thoại; báo điểm thì nói rõ điểm đó đo trên loại câu nào.
- Nâng: máy canh CI `scripts/test-hoi-tiep.ts`; đo model thật bằng `scripts/eval-mu-focused.ts --doan`
- Lần: 1

## 01/01/2027 · Lỗi lời Celes sửa xong lại quay về · ai-rag
- Thẻ: so-loi, loi-cu-lap-lai, can-cu-dan-duoi, han-nam, may-canh
- Chuyện gì: chủ dự án chỉ ra cùng một nhóm lỗi nhiều phiên liền (căn cứ dán đuôi cụt ngủn, hỏi năm mà đọc sao gốc, tổng quan sơ sài, mất năm giữa các lượt).
- Gốc: mỗi lần chỉ sửa câu hay sửa prompt của lần đó; không có chỗ nào giữ câu sai để lần sau đem ra thử lại. Model không tự nhớ giữa hai lượt.
- Giá: nhiều vòng test của chủ dự án, lỗi cũ lặp lại trên web thật.
- Luật: lỗi lời Celes mà chủ dự án chỉ ra thì THÊM MỤC vào `lib/rag/so-loi.ts` trước (câu sai, câu đúng, hàm bắt), thấy bài kiểm đỏ rồi mới sửa.
- Nâng: máy canh `scripts/test-so-loi.ts` (CI) + soát lúc chạy thật trong `chay-ke-han.ts` + `docs/bay/ai-rag.md`
- Lần: 2
