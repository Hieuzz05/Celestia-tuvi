# Danh sách bài kiểm đầy đủ

Tách khỏi `AGENTS.md` (07/10/2026) để không nạp vào mọi lượt. Ba lệnh cốt lõi (tsc, build, lint) vẫn nằm ở AGENTS.md.
Trong lúc làm chỉ cần `node scripts/kiem-nhanh.mjs --chay`; danh sách này là thứ CI chạy, tay chỉ cần khi đổi cấu hình dựng hoặc tái hiện CI đỏ. Mốc lint là `MOC` trong `scripts/dem-loi-lint.mjs` — không nâng.

```
node scripts/kiem-dau-ai.mjs          # dấu AI ở giao diện (Hallmark sloplint, tầng floor) so với nền scripts/hallmark/nen.json; sửa xong dấu cũ thì --cap-nhat — offline
node scripts/kiem-ban-sao-luat.mjs     # bản luật cho Codex (.agents/skills, .codex/agents) khớp bản .claude; sửa .claude rồi --chep — offline
npx tsx scripts/test-ansao-chuan.ts   # engine an sao: công thức sách + lịch + 60 mẫu đóng băng (T-03: vân tay gồm tiểu hạn, nguyệt hạn, lưu tinh) — offline
npx tsx scripts/test-nguyet-han.ts    # X2: đáp án đếm tay độc lập theo hai nguồn; tháng âm, chi giờ, Tý muộn — offline
npx tsx scripts/test-rag-planner.ts   # từ điển thực thể, planner (cả trục thời gian + chip sang năm), validator — offline
npx tsx scripts/eval-planner.ts       # bộ vàng 100 câu (tính 03/10/2026, CEL-186 vé A, có tháng mục tiêu, chặn năm sinh; có mục "đúng trục thời gian"), ĐANG 100% — không được tụt
npx tsx scripts/test-chuan-ngon-ngu.ts  # chuẩn ngôn ngữ trên bài đọc sâu — offline
npx tsx scripts/test-cach-cuc.ts      # lớp cách cục: luật nào chết, sàn 2 trần 8 — offline
npx tsx scripts/test-lop-du-kien.ts   # lớp thời gian dữ kiện: gốc không mang năm, vòng Thái Tuế gốc không vào gói hạn, bài dài chặn cách cục bịa — offline
npx tsx scripts/test-tu-hoa-han.ts    # bảng sự thật lớp hạn: lưu tứ hoá theo can năm, tứ hoá theo can cung đại vận, điểm trùng — so bảng sách + đếm tay — offline
npx tsx scripts/test-luat-to-hop.ts   # luật tổ hợp lớp hạn: bảng hợp lệ (≥2 nguồn độc lập theo NHOM_NGUON có trích nguyên văn, có thành phần hạn, xung-chieu có neo gốc), hàm khớp trên bảng mẫu, luật quét 0 lần = viết sai; đối chiếu nguyên văn tệp sách chỉ chạy khi máy có kho (CI bỏ qua) — offline
npx tsx scripts/test-ho-so-cung.ts    # hồ sơ cung (CEL-200, 3a' bản 7 bước C-A): địa lợi theo Tử Vi hàm số chỉ cho Phúc/Mệnh/Thân, chặn đầu / theo gót không phân nam nữ, giáp, nhị hợp, vô chính diệu mượn xung chiếu, tháo gỡ Tuần Triệt ở đại vận; quét lá mỗi nhánh phải gặp — offline
npx tsx scripts/test-luat-quan-he.ts  # luật quan hệ sao + Tuần Triệt (CEL-200, 3a' bản 7 bước C-B): một nhóm tác giả chỉ được mức giảm (Q1, tacGia gộp nguồn dẫn lại), ngoaiLeCua trỏ đúng, luật ngược chiều cùng khớp phải phân uuTien, tên sao có thật, độ sáng hiệu dụng sau Tuần Triệt có trần; đối chiếu nguyên văn khoảng dòng khi máy có kho (CI in cảnh báo) — offline
npx tsx scripts/test-xet-cung.ts  # xét cung (CEL-200, 3a' bản 7 bước C-C): chạy bảng luật quan hệ trên lá số thật theo thứ tự Phúc → Mệnh → Thân → cung hỏi; ca chuyên gia (Thiên Lương hãm gặp Tuần/Triệt, Nhật Nguyệt Sửu Mùi gặp Kỵ thành / hỏng cách, Lộc Tồn không bị báo giáp hung, Phá Quân ở Thân dụng Không Kiếp, Thiên Phủ gặp 1–4 sát); mỗi ca phải gặp trong mẫu quét — offline
npx tsx scripts/test-xep-cung-goc.ts  # xếp cung gốc vững / thường / yếu để chỉnh mức của lớp hạn tối đa một bậc (CELES-102, C1 bản 4): 1.080 lá × 5 cung, mỗi dòng của bảng phải có lá thật đi qua, ghép cung hỏi với Mệnh / Thân rồi Phúc quyết, tuổi đổi xếp hạng chỉ khi có Triệt — offline
npx tsx scripts/test-an-noi-bo-v3.ts  # luận giải v3: pb / model chỉ ở đệm, không ra trình duyệt — gọi xuLyLuanGiaiV3 với môi trường giả, đường "đủ câu trong đệm" (lỗi lọt 18/10/2026) — offline
npx tsx scripts/test-lop-han-chat.ts  # chat cân theo lớp hạn (CEL-200, cờ CELES_LOP_HAN): cờ tắt = y nguyên từng byte; cờ bật: sao gốc chỉ ở mục nền, lưu hoá đúng sao, không ép đủ hai mặt, sao lưu trong luật không cộng lại; in bảng phân bố hướng — offline
npx tsx scripts/test-muc-lop-han.ts   # mức rõ / nhẹ và câu căn cứ của lớp hạn (CELES-102): không đảo chiều, "rõ" phải có dấu hiệu đóng ngay cung đang hỏi, sát toạ thủ chặn "thuận rõ"; 10 sao và hoá × 12 cung × 2 thứ tiếng; 48 lá thật: câu nêu đúng mốc, mảng đời, sao thật có trong cung, hoá gốc kèm sao, không bị bộ soát của Celes báo nhầm — offline
npx tsx scripts/test-loi-dan-chat.ts  # lời dẫn đưa cho Celes ở Hỏi Celes (CELES-102): 40 lá số × 8 câu + tháng vắt qua Tết qua đường thật với model giả chép đúng chữ máy đưa: phải qua bộ kiểm ngay lần đầu, không chữ thiết kế, mỗi sao một câu đúng cung, tên nào nêu cũng có dữ kiện để dẫn — offline
npx tsx scripts/test-cham-loi.ts  # máy chấm lời Celes (CELES-120): 0 câu chủ dự án đã duyệt bị bắt nhầm, ít nhất 80% câu đã chê bị bắt; ngân hàng câu ở scripts/cham/ngan-hang-cau.json — offline
npx tsx scripts/test-tu-hoa-lop.ts    # đọc hạn bằng Tứ Hoá theo lớp (CELES-120): ba ca tính tay, 60 lá số; lý do của hạn là tứ hoá của hạn (offline)
npx tsx scripts/test-nghia-sao-hoa.ts # kho chuyện 39 sao và hoá × 16 lĩnh vực + 128 câu trả lời đầu (CELES-120): không nhãn, không trùng, không doạ; có KHO_SACH_TUVI thì đối chiếu nguyên văn sách (offline)
npx tsx scripts/test-ke-han.ts         # đề kể chuyện hạn: 100 lá x 17 nhóm, không lọt nhãn nội bộ, bản ghép sẵn và chip cũng vậy
npx tsx scripts/test-chieu-chuyen-sau.ts # chặng đời, năm ở Chuyên sâu nói cùng chiều với trang Hành trình
npx tsx scripts/test-ket-noi-phien.ts # bài Kết nối còn nguyên khi tải lại trang, không lọt sang tài khoản khác
npx tsx scripts/test-ke-goc.ts         # câu hỏi về lá số gốc: hỏi gì đọc cung ấy, câu nghĩa sao có nguyên văn trong sách, không lọt nhãn nội bộ
npx tsx scripts/test-hoi-tiep.ts       # hỏi tiếp trong một đoạn hội thoại: giữ năm, giữ tháng, nhớ hoàn cảnh, tổng quan đủ bốn chuyện (5 lá, 6 đoạn)
npx tsx scripts/test-so-loi.ts         # sổ lỗi của Celes (CELES-127): lỗi chủ dự án đã chỉ ra phải bị bắt lại, lời viết sẵn trên 40 lá không mắc; lỗi mới thì thêm mục ở lib/rag/so-loi.ts trước
npx tsx scripts/test-hang-doi-tra.ts   # nhiều câu tra sách cùng lúc thì xếp hàng, lượt trùng dùng chung kết quả (CELES-129)
npx tsx scripts/test-tran-tu-khoa.ts   # nhánh tìm theo tên sao không bị cắt khi nhánh vector còn chạy (CELES-128)
npx tsx scripts/test-hanh-trinh.ts     # trang Hành trình: chiều khớp chat, căn cứ là hoá của hạn, mốc và đề không lọt nhãn nội bộ, bài sai sao bị bỏ
npx tsx scripts/test-nam-nay.ts       # "năm nay", "ra Tết", "tháng Giêng" trong quãng 1/1 tới Tết (CELES-102): năm nay = năm trên tờ lịch, câu trả lời nói rõ năm nào; ngày máy chủ lấy theo giờ Việt Nam; cửa chat không tin năm tháng trình duyệt gửi — offline
npx tsx scripts/test-quang-doc.ts     # câu hỏi đọc đúng phần của lá số (CELES-102): tính cách / nghề hợp / "số tôi có" chỉ đọc lá số gốc, nhiều năm đọc đại vận phủ quãng ấy, hai năm đọc từng năm; quét 40 lá × mọi tuổi; "vì sao" ngay sau đó đọc lại đúng chỗ; câu dẫn sách của 14 chính tinh đúng nguyên văn (không có kho sách thì bỏ qua phần này)
npx tsx scripts/test-linh-vuc.ts      # việc đời thường mở đúng cung cần đọc (CELES-102): 35 lĩnh vực, 32 câu có dấu và không dấu, câu nhiều việc, việc của mình hay của người được nhắc, câu nối giữ việc; câu sách soát nguyên văn khi máy có kho sách
npx tsx scripts/test-bao-gio.ts      # hỏi "bao giờ", "năm nào", "năm nay hay sang năm" thì trả lời bằng một năm (CELES-102): 29 câu phải chấm từng năm và 14 câu không được chấm, ở ba thời điểm quanh Tết; luật chọn năm; quét 40 lá; lượt thật với model giả, "vì sao" đọc lại đúng năm ấy, nói năm ngoài bảng hay "sau Tết" thì bị trả về — offline
npx tsx scripts/test-cung-han.ts     # hỏi chung một quãng ("năm nay tôi thế nào") thì đọc cung hạn của quãng đó, sao lưu năm nào cũng gặp cung hạn thì không tính (CELES-102)
npx tsx scripts/test-sua-ban.ts       # sửa đúng câu sai (CELES-102, CELES-93), model giả: câu dữ kiện sai thì chỉ sửa câu đó (một lần), vẫn sai thì bỏ riêng câu khi còn từ 2 câu; không bao giờ bỏ câu cảnh báo; lỗi chữ không tốn lần gọi model nào; hết giờ / hết tiền / mất mạng vẫn trả được bản dùng được
npx tsx scripts/test-gan-hoa.ts      # bộ kiểm tứ hoá (CELES-102): gần 12.000 câu dựng từ một bảng hoá thật; câu đúng không câu nào bị chặn, đổi cung hay đổi sao thì câu nào cũng bị bắt
npx tsx scripts/test-cat-doan.ts      # bộ cắt đoạn tài liệu (CELES-25): không mất chữ, không cắt đôi từ, không vượt trần
npx tsx scripts/test-tat-nhan-tien.ts # công tắc nhận tiền (CELES-52): mặc định tắt, không tạo đơn, không nơi nào mời ủng hộ khi tắt
npx tsx scripts/test-chieu-sao.ts     # chiều sao theo bộ sao đi cùng (CELES-72): không sao nào mặc định tốt xấu, cung đối không mặc định cản, cấm đọc tinhChat để luận, cấm câu khuôn "luôn có lực ngược" — offline
npx tsx scripts/test-12-cung.ts       # bài luận 12 cung: bao phủ, ngân sách mở đầu — offline
npx tsx scripts/test-phu-du-kien.ts   # độ phủ dữ kiện: mọi sao cung chính có nghĩa theo cung, xung chiếu có nghĩa — offline
npx tsx scripts/test-vai-cung-v3.ts    # gói dữ kiện luận sâu: mỗi cung một lệnh, không lệnh nào chống nhau; dưới 18 không có chuyện vợ chồng, con cái (CELES-122) — offline
npx tsx scripts/test-suc-khoe-ai.ts    # khi nào /api/suc-khoe báo AI hỏng, không lộ tên model (CELES-125) — offline
npx tsx scripts/test-boi-canh-doc.ts  # bối cảnh người đọc + cấu hình độ dài: khoá đệm, luật không đổi kết luận — offline
npx tsx scripts/test-an-toan.ts       # lớp an toàn chat: bắt đúng câu khủng hoảng, không bắt nhầm "Tử Tức" — offline
npx tsx scripts/test-hop-dong-tra-loi.ts # nhịp/kiểu lượt chat: không chạm kết luận, thứ tự khối — offline
npx tsx scripts/test-sua-chua-tach.ts  # lớp sửa câu giữ nguyên xuống dòng, tiêu đề, danh sách; ráp lại đúng nguyên văn — offline
npx tsx scripts/test-han-luu-nhat-ky.ts  # hạn lưu nhật ký 90 ngày / sổ khách 2 ngày, xoá đệm chung luôn lọc be_mat — offline
npx tsx scripts/test-dau-an.ts         # dấu ấn Celes: cổng (an toàn, ketLuan, bỏ dẫn dắt, câu nối), chống lặp, đầu-cuối trên văn cuối — offline
npx tsx scripts/do-coverage-dau-an.ts  # dấu ấn: thư viện qua checker, UNREACHABLE = 0, mọi cổng chặn đủ — offline (lượt thật: BỎ QUA, nhật ký không lưu chữ từ PRIV-01)
npx tsx scripts/test-linh-vat-an-toan.ts # linh vật nghiêm theo lượt MỚI NHẤT, không dính cả hội thoại — offline
npx tsx scripts/test-cho-dat-celes.ts   # linh vật: ảnh ↔ public/celes, không ảnh khoá, chỉ tệp trong danh sách mục 12 — offline
npx tsx scripts/test-tu-dien.ts         # từ điển /tu-dien: không còn {chỗ trống}, neo không trùng, không chữ cấm — offline
npx tsx scripts/test-du-kien.ts        # dữ kiện phần đang hỏi: nghiêng về, mốc, cờ Focused tắt giữ nguyên — offline
npx tsx scripts/test-lop-han-v3.ts   # CEL-200 Commit 4 mã: 248 snapshot off baseline25ad334+B4 độc lập, giữ sao/cách cục/ID, hạn→nền, hoá đại vận và regex theo vai trò — offline
npx tsx scripts/test-lop-han-env.ts  # CEL-200 env thật 0/thiếu/1/0 (thiếu = bật từ 31/10/2026) qua bài dài, bảng hai nửa và epModel; model giả, cấm mạng/DB — offline
npx tsx scripts/test-nguon-tu-hoa.ts  # sách tứ hoá chỉ vào câu vận hạn / câu nhắc tứ hoá (31/10/2026): nhận sách theo tiêu đề, nhận câu nhắc tứ hoá, quyền theo kế hoạch planner thật, hai tập Tứ Hóa Phái một nhóm nguồn — offline
npx tsx scripts/test-lop-han-3b.ts   # CEL-200 máy 2: snapshot base độc lập, quan hệ hoá/cửa sổ, chữ cấm, vòng viết lại và meta đổi chế độ — offline
npx tsx scripts/test-focused.ts        # đường Focused: cờ tắt giữ STANDARD, guard, câu mã, hết câu có căn cứ → thử lại → 502; lời dặn gọn CELES-99 + đo A/B (model giả) — offline
npx tsx scripts/test-hieu-cau-truong.ts # CEL-191 hiểu câu theo trường trên đường Focused: bảng timeIntent, cổng gọi model, luật thắng khi đã chắc — offline
npx tsx scripts/test-loi-chi-ma.ts      # lối trả lượt bằng mã: chỉ dữ kiện / hỏi lại (không tính lượt) / đúng 1 ngoại lệ tạm AGE-02 — offline
npx tsx scripts/test-bo-ma-may.ts       # bóc mã E###/F###/W1–3 khỏi lời chat thường: hai câu thật 15/11, ngoặc, câu sạch giữ nguyên — offline
npx tsx scripts/test-boi-canh-dong-bang.ts # CEL-186 A0: `chonBoiCanh` phải ra y ảnh chụp đã đóng băng; KHÔNG chạy `--sinh` — offline
npx tsx scripts/test-loi-chu-duong-cu.ts # CELES-96: đường chat cũ còn chữ cấm sau hai lần sửa vẫn trả bài; chỉ câu rào gắn hoá sai chặn lượt; log không chép nguyên văn — offline
npx tsx scripts/test-hop-dong-focused.ts # CEL-186 v2: 30 flow người / ý / thời gian trên vết có cấu trúc, model là hàm giả — offline
npx tsx scripts/test-hieu-cau.ts        # hiểu câu qua lượt: meta ký HMAC + ràng buộc, F### dựng lại đúng y, hỏi lại "lá số của ai", giải thích lượt trước — offline
npx tsx scripts/test-fallback-giu-nguyen.ts # fallback.ts (vùng Chung): không đặt biến eval thì chọn model y như bản trước CEL-186 — offline
npx tsx scripts/test-ngan-sach-thu.ts # X1: trần token/ngày, cấm trả phí, ghi lỗi và restart vẫn chặn; T-04 ngoại lệ có phí hẹp (đủ biến + ghim + trần) — HTTP/DB giả
npx tsx scripts/test-token-theo-viec.ts # sổ token theo việc (CELES-123): mọi chỗ gọi model khai việc, tham số khớp hàm SQL, gộp số bỏ lượt thử
npx tsx scripts/test-han-goi-model.ts # Hạn cứng mỗi lần gọi model (`hanMs`): phần đầu không về, thân treo, thân đứt đều thành lỗi mạng đúng hạn; model kế chỉ còn phần dư; không truyền thì y như cũ — HTTP giả
npx tsx scripts/test-moi-truong-dem.ts  # đệm AI tách theo môi trường: production giữ khoá cũ, Preview/local có tiền tố, cấu hình chỉ production ghi — offline
npx tsx scripts/test-kiem-id-cel.ts     # hàm so ID CEL giữa nhánh / main / nhánh khác — offline
npx tsx scripts/do-chat-luong-luan.ts   # bộ đo chất lượng luận T1–T11 (CEL-197): CI tự kiểm bộ chấm; --tep <a.json> đo văn đã lưu, --ca-tai-hien in gói câu "đổi việc" — offline
npx tsx scripts/kiem-id-cel.ts          # máy canh trùng ID CEL (cần git fetch); CI chạy riêng ở kiem-id-cel.yml trên MỌI lần đẩy
npx tsx scripts/test-priv-01.ts        # PRIV-01: vết Production không giữ câu hỏi, văn trả lời, băm lá số không muối — offline
npx tsx scripts/test-p0-chan-doan.ts   # harness P0: chẩn đoán tầng hỏng sớm nhất, cờ không chặn chẩn đoán, nhãn judge/người — offline
npx tsx scripts/test-nghiem-ly.ts      # nghiệm lý của chủ dự án (QĐ-13) + khối T###: T phải kèm F, vòng T↔T giải tất định, cờ tắt giữ nguyên — offline
npx tsx scripts/test-thu-vien-prompt.ts  # K1 khối thư viện V3: mục nặng chưa duyệt bị chặn (cờ CELES_THU_VIEN_MANH_CHUA_DUYET=1 mở lại), mục bị lật đã duyệt bị bỏ, căn cứ câu V3 không ra trình duyệt — offline
npx tsx scripts/test-dau-logic-v3.ts    # K2 dấu logic `lg` câu V3: lệch dấu = thiếu, viết lại khi mở; bản cũ hiện tạm; khách hết lượt không bị 429; T-05 đường lùi không trả nguyệt hạn logic cũ — offline
npx tsx scripts/test-cong-thu-hoi.ts    # X3 cổng thu hồi (CELES-27): câu / tóm lại / bức tranh / sổ kết luận dính mục thư viện đã thu hồi; câu chờ; kho.ts (cờ, chưa có bảng, lỗi tạm, phạm vi); SQL chỉ thêm; script từ chối khi thiếu phạm vi — offline
npx tsx scripts/test-khong-nut-tao-moi.ts # T-02 giao diện không còn "Tạo bản mới"; vietLai người thường 403, taoMoi cũ bị bỏ qua — offline
npx tsx scripts/test-duong-b-v3.ts      # CELES-38 đường B (so mù): bỏ ý mã lạ / sao ngoài lá số, chỉ hạ mức chắc, sản phẩm không bật — offline
npx tsx scripts/test-thang-chac-thap.ts # K3 Focused hỏi một tháng: mô tả hướng "rõ" nói theo độ tin, validator chặn THANG_CHAC_CAO (trừ phủ định) — offline
npx tsx scripts/test-phan-hoi.ts       # 👍👎: chỉ nhãn đóng, chỉ lượt của chính mình, màn Cần duyệt chỉ cột an toàn — offline
npx tsx scripts/test-do-phu-viet.ts    # độ phủ tầng viết (đo, chưa đổi Writer) — offline
npx tsx scripts/test-sua-cuc-bo.ts     # sửa cục bộ bài V3: chọn câu dính lỗi, ghép câu đã sửa về đúng chỗ — offline
npx tsx scripts/test-thu-vien.ts       # thư viện tri thức: bộ khớp + bộ kiểm mục trên lá số engine — offline
npx tsx scripts/test-mau.ts            # tương phản màu theo WCAG trên token app/globals.css — offline
npx tsx scripts/test-mau-vang.ts       # chọn mẫu vàng theo bề mặt / loại / số lượng — offline
npx tsx scripts/test-hoi-thoai.ts     # trí nhớ hội thoại: chạm DB thật, KHÔNG gọi model
npx tsx scripts/eval-chat-quyet-dinh.ts # model thật; chạy khi đổi prompt / schema đầu ra / cách cục
npx tsx scripts/eval-focused.ts        # model thật: 30+ ca Focused + Barnum 6×6; BẮT BUỘC AI_GHIM_MODEL + AI_TRAN_USD (≤ $2) + giá — xem đầu tệp
npx tsx scripts/eval-phu-du-kien.ts --sinh|--cham  # model thật: A/B mã cũ–mới trên dữ kiện cung chính/xung chiếu (xem đầu tệp)
npx tsx scripts/test-rag-toan-tuyen.ts  # chạm DB thật + model thật; chạy khi đổi schema/SQL
node scripts/test-hover-nhay.mjs   # mệnh bàn không được nhấp nháy khi rê chuột
npm run kiem-tra-sso      # trạng thái đăng nhập Google
npm run e2e               # E2E Playwright (CEL-076): trình duyệt thật, máy tính + 390px; chặn mọi /api/* — KHÔNG gọi model, KHÔNG chạm DB; dùng Chrome đã cài; KHÔNG nằm trong CI
```
