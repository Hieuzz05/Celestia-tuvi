# Bẫy đã gặp — AI, RAG, model, nội dung AI

Tách từ `AGENTS.md` (27/09/2026) để không nạp vào mọi lượt. Đọc tệp này TRƯỚC khi sửa vùng tương ứng.

- **Gemini 3.x tiêu thinking tokens trong `maxOutputTokens`.** Đặt hạn mức thấp sẽ trả candidate
  rỗng kèm `finishReason: MAX_TOKENS` chứ không báo lỗi.
- **Đừng đoán tên model.** Gọi `GET https://generativelanguage.googleapis.com/v1beta/models` để
  lấy danh sách thật.
- **Chỉ phiên bản `da_xuat_ban` mới được truy hồi.** Nạp tài liệu xong nó dừng ở `can_duyet`.
  Ràng buộc này nằm trong `tim_kien_thuc_vector`/`tim_kien_thuc_tu_khoa` chứ không ở tầng ứng dụng —
  đừng viết truy vấn thẳng vào `knowledge_chunks` để "cho nhanh".
- **Đổi bảng từ khoá hay bảng chủ đề → cung thì phải tăng `PHIEN_BAN_PLANNER`**, rồi chạy lại
  `scripts/eval-planner.ts`. Không đánh số thì hai lần eval không so được với nhau.
- **Từ điển `lib/rag/thuc-the.ts` phải phủ đúng mọi sao `lib/tuvi/ansao.ts` an được.** Thiếu một sao
  là validator không bắt được khi model bịa ra nó. `scripts/test-rag-planner.ts` tự đối chiếu.
- **Không cộng điểm vector với điểm từ khoá.** Hai thang đo khác nhau; trộn bằng RRF theo thứ hạng.
- **Ngưỡng cosine không phải hằng số.** Mặc định của `truyHoi` là 0 (không lọc); con số nào cũng
  phải chỉnh bằng eval chứ không chọn bằng cảm giác. Bản cũ để cứng 0.6 và không ai biết nó cắt mất gì.
- **Model không được lấp học thuyết tử vi bằng trí nhớ của nó.** Thiếu nguồn thì thu hẹp kết luận.
  Câu "kho trống thì vẫn chạy bằng kiến thức sẵn có của model" là sai kiến trúc, đừng viết lại.
- **Validator bỏ ý hỏng, nhưng không bao giờ trả về bài rỗng.** Nếu mọi ý đều hỏng thì giữ nguyên
  bài và ghi `dat: false` — xem ghi chú trong `locYHong` để biết vì sao.
- **Lỗi TỪ NGỮ (chữ cấm, nói quá chắc, chọn hộ, phần trăm) không bao giờ làm mất câu trả lời** (chủ
  dự án quyết 21/11/2026). Bộ lọc phải có lối ra: viết lại → sửa riêng câu (có chốt giữ nghĩa) /
  làm mềm bằng mã → vẫn trả bài, ghi log mã lỗi. Chỉ sai dữ kiện mới được báo lỗi. Đã trả giá hai lần
  trên hai đường: 31/10 đường cũ 23/24 lượt rỗng vì "nhịp"; 20/11 đường Focused báo "Celes chưa trả
  lời được" vì một chữ "nền". Test nào khẳng định "lỗi chữ lặp → văn rỗng" là test KHOÁ hành vi sai,
  sửa test chứ đừng giữ. Máy canh: khối CELES-95 trong `scripts/test-focused.ts`.
- **Ô Hỏi Celes sửa đúng câu sai, không viết lại cả bài** (CELES-102, 26/12/2026). Câu sai dữ kiện được gửi
  lại một lần để sửa; vẫn sai thì bỏ riêng câu đó khi còn từ 2 câu, không bỏ câu cảnh báo. Mã ở
  `lib/rag/focused/sua-ban.ts`, máy canh `scripts/test-sua-ban.ts`.
- **Căn cứ in cho model phải nói lại được nguyên chữ mà không bị bộ kiểm chặn.** "Lại có Hóa Kỵ đóng ngay đó"
  thiếu tên sao mang Kỵ nên nhắc lại là mất cả lượt. Tứ hoá luôn in kèm sao. Máy canh: `scripts/test-loi-dan-chat.ts`
  cho model giả đọc lại từng dòng.
- **Hỏi chung một quãng thì đọc cung hạn của quãng đó**, và sao lưu năm nào cũng gặp cung tiểu hạn (Lưu Thiên Mã,
  Lưu Thiên Hư với nam, Lưu Thiên Khốc với đa số nữ) không được tính là dấu hiệu riêng của năm. Bỏ luật này là
  hơn nửa số người bị báo "vướng" mỗi năm. Máy canh: `scripts/test-cung-han.ts`.
- **Chuẩn ngôn ngữ chỉ có MỘT bản: `lib/rag/chuan-ngon-ngu.ts`.** Cả prompt chat lẫn prompt bài
  dài đều nhúng nó. Chép sang màn khác là hai màn cùng sản phẩm nói bằng hai giọng, và người dùng
  cảm nhận được ngay cả khi không gọi tên được vấn đề. Ô Hỏi Celes có
  lời dặn riêng, MỘT bản: `lib/rag/focused/loi-dan-chat.ts` (CELES-102; hai bản cũ đã xoá ở CELES-71). Câu
  trả lời dở thì sửa căn cứ đưa vào, đừng thêm luật vào đó.
- **Bài đọc sâu 8 lĩnh vực là TEMPLATE TẤT ĐỊNH, không có AI.** Nó vẫn phải theo chuẩn ngôn ngữ —
  người dùng cảm nhận nó như luận giải. Các khuôn câu hay lặp đã thành mảng biến thể trong
  `quick-read-noi-dung.ts`, và `chonBienThe` chọn theo lĩnh vực + chi cung Mệnh: khác khối thì khác
  khuôn, cùng lá số thì luôn ra đúng bài cũ. Thêm câu mẫu mới nhớ thêm cả biến thể.
- **Luật của cổng ngôn ngữ phải khớp theo TỪ, không theo chuỗi con.** Đã trả giá hai lần: "thiên cơ"
  bắt nhầm sao Thiên Cơ, "không hợp" bắt nhầm "không hợp lý". Và phải bỏ qua câu phủ định — câu
  miễn trừ "không phải một sự việc chắc chắn sẽ xảy ra" chứa đúng cụm bị cấm nhưng đang nói ngược lại.
- **`npx tsx scripts/test-chuan-ngon-ngu.ts` chạy offline** và phải luôn xanh: 8 lá số qua cổng, tỉ
  lệ lặp khuôn mở đầu dưới 50%, và sáu ca kiểm cổng không bắt nhầm / không bỏ sót.
- **Đừng lấy ngày bằng `new Date().getFullYear()` / `getMonth()` ở phía máy chủ.** Vercel chạy giờ UTC, 0h tới
  7h sáng ở Việt Nam vẫn là hôm qua: sáng mùng 1 Tết mà Celes còn nói năm cũ. Dùng `ngayDuongVietNam()`,
  `namDuongHienTai()`, `bayGioAm()` trong `lib/tuvi/bay-gio.ts`. Máy canh: `scripts/test-nam-nay.ts`.
- **Bỏ dấu rồi mới so cụm từ là bắt nhầm.** "Tết tôi" và "Tết tới", "năm tôi" và "năm tới" bỏ dấu xong giống
  hệt nhau: "Trước Tết tôi có nên đổi việc" bị đọc thành hỏi năm sau (26/12/2026). Cụm nào chỉ khác dấu thì đổi
  chữ có dấu TRƯỚC khi bỏ dấu (`boDauCauHoi` trong `planner.ts`).
- **"Hai bên ngang nhau" chỉ được nói khi có dấu hiệu ở CẢ HAI bên.** Đo 3.360 lượt: 1.080 lượt cân thì 885 lượt
  không có dấu hiệu nào nghiêng hẳn, mà lời dặn vẫn bảo nói mỗi bên do đâu, tức là ép model bịa hai phía. Không
  có dấu hiệu riêng thì nói thẳng là không có và phần ấy giữ nếp của lá số gốc (`cauKetLuan` trong `loi-dan-chat.ts`).
- **Bộ sao khớp ở CUNG HẠN, không phải ở cung đang hỏi.** Sao xung chiếu cung hạn có khi không chiếu tới cung hỏi;
  viết "cùng hội về" cung hỏi là sai thế đứng, người biết Tử Vi nhìn ra ngay. `test-loi-dan-chat.ts` soát mọi chữ
  "chiếu sang", "cùng hội về" bằng vị trí thật.
- **Không có nguồn gốc RAG nào được ra tới trình duyệt.** Không tên tài liệu, không hệ phái theo
  đoạn, không điểm liên quan, không mã chunk. `components/CanCu.tsx` chỉ hiện dữ kiện lá số, mạch
  suy luận và điểm kéo ngược. Toàn bộ provenance nằm ở `retrieval_runs`/`ai_requests` cho quản trị.
  `soatNgonNgu` có một luật CHẶN riêng cho việc này.
- **Hai nguồn RAG nói ngược nhau thì theo `lib/rag/uu-tien-nguon.ts`**: mức tin cậy phân xử, nhưng
  chỉ khi hai đoạn đã ngang nhau về độ liên quan (băng dung sai 5%). Mức tin cậy không được thay
  thế độ liên quan — một nguồn "cốt lõi" lạc đề vẫn là lạc đề.
- **Nhiều đoạn cùng một tài liệu chỉ là MỘT tiếng nói.** `mucChacChan` đếm số tài liệu khác nhau,
  không đếm số đoạn. Đếm nhầm thì nhận định nào cũng trông "mạnh".
- **Mỗi ý có điểm vướng khi bộ sao thật sự làm ý yếu đi** (sao hãm, cặp khắc, Tuần Triệt…; không có thì để trống `luongNguoc`, 11/11/2026; tên trường giữ nguyên vì bài đã lưu và đệm dùng khoá đó, còn chữ gọi là "điểm vướng" từ 12/11). Chỉ nhặt sao củng cố câu chuyện là cherry-pick, và bài đọc
  nào cũng mạch lạc một cách đáng ngờ.
- **Nút thắt khi nạp tài liệu là HẠN MỨC, không phải tốc độ.** Free tier của
  `gemini-embedding-001` có HAI trần, và mỗi phần tử trong lô `batchEmbedContents` tính là một
  request:
  - **100 đoạn mỗi phút** — chờ vài chục giây rồi chạy tiếp được.
  - **1.000 đoạn mỗi NGÀY** (`EmbedContentRequestsPerDayPerUserPerProjectPerModel-FreeTier`) —
    chờ bao lâu cũng vô ích.

  Gộp lô giảm số lần đi về nhưng không nâng thông lượng. Tăng `EMBED_MOI_LUOT` không làm nhanh hơn.
  Toàn bộ 14 tài liệu (7.743 đoạn) cần **8 ngày** ở gói miễn phí, hoặc bật thanh toán.
- **Gemini trả cùng mã 429 và cùng câu "Please retry in Ns" cho CẢ HAI trần.** Bám vào câu đó là
  hệ thống ngồi chờ đến sáng mà không tiến thêm đoạn nào — đã đo thấy: dừng ở đúng 720/1134 rồi
  lặp 27 lượt chờ 58 giây vô ích. Dấu hiệu tin được là `quotaId` có chứa `PerDay`.
- **429 không phải lỗi, là áp lực ngược.** `embedTiep` trả về `choGiay` để client chờ, và KHÔNG
  đánh dấu phiên bản là `that_bai` — đánh dấu thất bại chỉ vì nạp hơi nhanh sẽ khiến người vận hành
  đi tìm một cái bug không tồn tại.
- **Chạm hạn mức giữa chừng thì giữ phần đã làm.** `embedLoTaiLieu` trả về số vector đã lấy được
  kèm `choGiay`, không ném đi. Ném lỗi là vứt luôn quota đã trả tiền để đổi lấy chúng.
- **Nạp tài liệu đi ba pha**: lưu đoạn (không vector) → điền vector từng lượt → chốt. Mỗi request
  ngắn nên không phụ thuộc gói Vercel, và đứt giữa chừng thì bấm "Nạp tiếp" chạy tiếp từ chỗ dở vì
  pha B luôn chọn `embedding is null`.
- **Pha chốt phải chạy lại được.** Client có thể gọi trùng lượt cuối; không xoá liên kết thực thể
  trước khi chèn thì số lần đếm nhân đôi, làm lệch xếp hạng truy hồi mà không lỗi nào báo ra.
- **PostgREST trả tối đa 1000 dòng.** `.select()` trần trụi trên bảng đoạn sẽ lặng lẽ bỏ sót đuôi
  của tài liệu lớn. Đọc theo trang bằng `.range()`.
- **Chuỗi model: có dòng trong `ai_model_configs` thì bảng đó là nguồn DUY NHẤT.** Không trộn với
  biến môi trường, không tự chèn thêm provider từ env vào cuối. Bản cũ có chèn, với lý do "thêm key
  mà hệ thống lặng lẽ bỏ qua là một cái bẫy" — lý do đó đúng khi cấu hình chỉ nằm ở env, nhưng khi
  đã có nút Xoá trên giao diện thì một dòng tự mọc lại là cái bẫy lớn hơn. Provider có key mà chưa
  khai được hiện ra ở cuối trang kèm lời mời thêm.
- **API key đi một chiều.** Trình duyệt gửi lên, không bao giờ nhận về. Mọi phản hồi chỉ có dạng
  rút gọn. Nút "Thử kết nối" của một dòng đã lưu gửi `id`, không gửi key.
- **Key trong database được mã hoá bằng `CONFIG_SECRET`.** Thiếu biến đó thì API từ chối lưu key —
  cố ý không có đường lưu thô. Đổi hoặc mất `CONFIG_SECRET` là phải nhập lại toàn bộ key.
- **Kết nối: ý định quyết định mọi thứ phía sau.** `lib/ket-noi/y-dinh.ts` định nghĩa cung nào được
  đọc, RAG tìm gì, bài có mục nào. Thêm ý định mới thì sửa đúng một chỗ đó.
- **Kết nối không bao giờ có phần trăm hợp nhau**, không phán hợp/không hợp, không khuyên cưới hay
  chia tay. Bảng so sánh kỹ thuật nằm dưới và đóng sẵn — nó là phần chứng minh, không phải phần
  trả lời.
- **Sửa truy hồi, planner, prompt hay model thì chạy `scripts/eval-rag.ts`.** Nó có
  ngưỡng và mã thoát, nên chặn được hồi quy. Bốn tầng: truy hồi, bám nguồn, so có
  kho với không kho, và CHUYỂN HOÁ chứ không chép. Tầng cuối là tầng hay bị bỏ
  sót: bám nguồn càng chặt càng đẩy model về phía chép nguyên văn sách, mà chép
  nguyên văn là hỏng theo cách khác — đúng nguồn, và người đọc không hiểu gì.
  Tiêu chí và mức đã đo nằm ở `NGHIEM-THU-RAG.md`.
- **Nhánh từ khoá phải mang theo chữ của chính câu hỏi**, không chỉ thực thể có
  trong từ điển. Tên cách cục không nằm trong từ điển, nhưng luôn xuất hiện
  nguyên chữ trong câu người hỏi. Bỏ chúng đi thì recall tụt từ 90% xuống 50%.
- **Danh sách từ dừng tiếng Việt phải CÓ DẤU.** Bỏ dấu thì "Đà" trùng "đã", "Cơ"
  trùng "có", "La" trùng "là" — nuốt mất tên sao mà không ai thấy.
- **Nút thắt khi nạp kho là EMBEDDING, không phải kích thước tệp.** Pha lưu đoạn xử
  được cả cuốn trong một lượt. Gemini gói miễn phí chặn ở 1.000 đoạn/ngày nên nó
  dừng giữa chừng, và người ta tưởng phải chia nhỏ tệp. Chia nhỏ không giúp gì:
  tổng số đoạn không đổi. Đặt `EMBEDDING_PROVIDER=openai` là hết trần ngày.
- **Đổi nhà cung cấp embedding thì PHẢI sinh lại vector cho toàn bộ kho**
  (`scripts/nap-lai-embedding.ts --tat-ca`), và phải đặt cùng giá trị trên Vercel.
  Vector hai model nằm ở hai không gian khác nhau; trộn chúng không báo lỗi, truy
  vấn vẫn chạy, chỉ là kết quả vô nghĩa.
- **`text-embedding-3-small` nhận tham số `dimensions`** nên trả đúng 768 chiều,
  khớp cột `vector(768)` đang có. Không phải đổi bảng, không phải đổi cách cắt đoạn.
- **Bề mặt ngắn gọi model theo NHÓM, không theo từng phần tử.** Dòng thời gian có
  ~29 mốc; sinh riêng từng mốc là 29 lượt cho một lần mở trang, trong khi gói miễn
  phí của Gemini cho 20 lượt cả ngày. `moc-hanh-trinh.ts` và `bang-linh-vuc.ts`
  gọi một lượt cho cả nhóm. Gọi theo nhóm còn được thêm một thứ: model nhìn cả dãy
  nên không lặp ý ở phần tử sau.
- **Mọi nội dung AI đều đi qua `layHoacSinh` và cất vào `noi_dung_ai`.** Khoá là
  (lá số, bề mặt, kỳ) — kỳ được module gắn tiền tố môi trường (03/10/2026, xem
  `docs/bay/moi-truong.md`); không truy vấn bảng này trực tiếp ngoài `lib/rag/noi-dung-ai.ts` (trừ ba module cấu hình
  dùng chung `thu-vien/kho.ts`, `v3/mau-giong.ts`, `v3/cau-hinh.ts`: đọc chung, ghi chỉ production). Kỳ quyết định khi nào làm mới: ngày cho Điểm nổi bật, tháng
  ÂM cho Hành trình, khoảng tuổi cho giai đoạn, năm cho bảng 8 lĩnh vực. Bảng này
  phải chạy tay: `supabase/schema-noi-dung-ai.sql`. Thiếu bảng thì có lớp đệm RAM
  đỡ tạm, nhưng nó không chia sẻ giữa các instance.
- **Bề mặt AI luôn phải có đường lùi về chữ tất định.** Model hỏng, hết hạn mức,
  hay bài trượt kiểm duyệt thì tuyến trả 204 và giao diện giữ nguyên bản template.
  Trang trắng hỏng nặng hơn chữ nhạt. Đừng xoá engine tất định trong `lib/tuvi/`.
- **Lọc câu ra lệnh bằng `CAU_RA_LENH`, và BỎ CÂU chứ đừng bỏ cả khối.** Bản đầu
  loại thẳng cả khối: một câu "bạn nên…" lọt vào trường bắt buộc là mất cả bảng vì
  không đủ số khối tối thiểu. Dùng `boCauRaLenh`.
- **Model không giữ được luật "đừng mở giống nhau" dù dặn hai lần.** Chín trên mười
  hai mốc vẫn mở bằng "Giai đoạn này". Xử bằng luật: `catMoDauThua` cắt cụm thời
  gian mở đầu — cụm đó không mang thông tin vì người đọc đang nhìn đúng cái nhãn
  ngay cạnh. Cắt chứ không viết lại.
- **Dòng `gpt-5` trở lên của OpenAI dùng tham số khác**: `max_completion_tokens` chứ không phải
  `max_tokens`, và chỉ nhận nhiệt độ mặc định. Gửi sai là 400 ngay, trông hệt như key hỏng. Token
  nghĩ nội bộ cũng trừ vào ngân sách đó nên `chatOpenAiCompat` cộng thêm 2048 chỗ; thiếu chỗ thì bài
  dài bị cắt giữa chừng và JSON gãy.
- **Đọc JSON của model phải chịu được ngoặc đóng sớm.** Model dài hơi hay đóng object rồi mở object
  mới cho phần còn lại (`{...},{"ghepLai":...}`). Đo trên gpt-5.4-mini: bài đúng và sâu mà bị vứt cả
  vì một dấu ngoặc. `docJson` thử gộp `[...]` trước khi chịu thua.
- **(v2) Dữ kiện lá số (F###) chỉ mang phụ tinh TRỌNG YẾU** (`PHU_TINH_TRONG_YEU`), không dump cả cung.
  Đưa 6-8 phụ tinh vào dữ kiện là model chép nguyên danh sách ấy vào bài — đo được: 78% câu có tên
  sao, có câu kê 7 sao. Đây mới là gốc của "nêu sao dài dòng", không phải prompt.
  **Cập nhật 01/10/2026 (CEL-179):** chủ dự án yêu cầu mọi sao đều được xét, nên cung chính nay mang
  ĐỦ sao — nhưng chia hai tầng (`laSaoNang`): sao nặng dựng ý, sao nhẹ ghi "sao nhẹ … chỉ làm sắc thái".
  Đừng gộp lại thành một danh sách phẳng; đó là thứ sinh ra con số 78%. `test-phu-du-kien.ts` khoá độ phủ.
- **Nghĩa sao phải đọc theo cung nó đứng.** Câu nghĩa trong `KHUON` viết cho "bạn" (Mệnh). Ở cung khác,
  dữ kiện mở bằng "Đọc mọi nét dưới đây: <mặt đời>" và KHÔNG có "Nghĩa nền (CON NGƯỜI)" — trừ cung Thân
  khi câu hỏi gọi Thân. Bỏ nhãn này là quay lại lỗi "Tả Hữu ở Phu Thê luận như ở Mệnh".
- **Xung chiếu có nghĩa, nhưng không có nghĩa nền.** Chế độ "gọn" (25/09, chỉ tên sao) đã bỏ: nó làm
  model không biết lực đối diện. Cái cần chặn là nghĩa nền Mệnh lọt vào cung tam phương, không phải nghĩa sao.
- **Bí danh cung không được một âm tiết** ("the", "di", "tai", "quan"…) — khớp nhầm mọi đoạn có chữ ấy.
- **Bài kiểm tra offline không thay được `test-rag-toan-tuyen.ts`.** Ba lỗi nặng nhất của lớp RAG
  đều chỉ lộ ra khi chạm database thật: mã thực thể trùng làm chết lệnh upsert, hai chỗ nuốt lỗi
  giấu mất điều đó, và nhánh từ khoá không bao giờ khớp. Đổi schema hay đổi SQL thì phải chạy nó.
- **`plainto_tsquery` nối mọi từ bằng AND.** Truy vấn nhiều chữ sẽ không khớp gì cả. Dùng
  `public.tsquery_hoac` (đổi `&` thành `|`). Đây là lỗi im lặng: nhánh từ khoá trả rỗng, truy hồi
  vẫn "chạy", chỉ là thành vector thuần.
- **Nhánh từ khoá dùng `truyVanTuKhoa`, không dùng `truyVan`.** Nó tồn tại để bắt đúng chữ; ném cả
  câu văn vào thì từ nối lấn át tên sao.
- **Mã thực thể phải là duy nhất** — `thuc-the.ts` tự kiểm và ném lỗi ngay khi nạp module. Thêm sao
  mới mà bỏ dấu ra trùng sao cũ thì khai mã tay trong `ID_RIENG`, lấy tên vòng làm phần phân biệt.

**Guard tên và đổi văn phong (CEL-186, 04/10/2026).** Chi tiết bất biến: `docs/chien-luoc/CEL-186-INVARIANTS.md`.

- **Tập tên được phép dựng từ mặt chữ prompt đã in**, không từ cấu trúc dữ liệu đứng sau nó. Đầu mốc
  in kèm tên vào khối nghiêng là cấp quyền; một dòng không in ra thì không cấp gì.
- **Metadata khác bằng chứng model thấy.** `d.sao[]` không có trong prompt; cho nó cấp quyền là để
  Phá Toái, Thiên Y lọt guard (A/B 04/10) trong khi bộ đo vẫn báo 0 tên ngoài gói.
- **Validator và bộ đo không được tự xác nhận qua cùng nguồn sai.** Oracle dựng bằng cách render
  prompt thật rồi quét chữ (`scripts/oracle-ten-prompt.ts`), cấm gọi hàm guard dùng. Kèm thử đột biến:
  mở lại cửa sau thì test phải đỏ.
- **Đổi văn phong đo bằng đúng dữ kiện, lỗi nặng, thử lại / 502 TRƯỚC, dễ đọc SAU.** Dễ đọc thắng mà
  đúng dữ kiện thua (8–4, 11–5) là trượt, không tinh chỉnh tiếp để ép qua.
- **"Viết đời thường hơn" kéo model bịa nét đời sống.** Lời dặn giọng phải ghi rõ ranh giới: CÁI GÌ
  (dữ kiện, hướng) do mã chốt, model chỉ được đổi CÁCH NÓI.

- **Validator quan hệ phải giữ đủ thuộc tính qua nhiều vế** (CEL-200, 17/10): không lấy sao đầu rồi bỏ sao sau, không mất lớp/năm/cung sau dấu phẩy hoặc liên từ; chữ model sinh gồm cả chip. Ca máy canh: `scripts/test-lop-han-3b.ts` (CI), có cặp ghép sai, nguồn không có, F/W và chuyển chế độ.

- **Snapshot base-root phải đọc cả khung và dữ kiện từ cùng cây**, alias không quay về mã hiện tại. Ngoại lệ sửa lỗi ungated cần patch riêng và SHA/tree nguồn. Máy canh CEL-200: `test-lop-han-v3.ts` (khung + B4), `test-lop-han-env.ts` (env thật qua entry point, offline).
- **Không ép hai mặt cho đủ.** Chèn mốc phía thiếu vào top, hay dặn "luôn nêu một thuận một cản", là
  bắt model dựng ý ngược chiều khi năm nghiêng hẳn một phía (đảo quyết định 16/10, theo C3/Q2; C-E
  19/10). Có căn cứ thì nêu, không có thì thôi. Máy canh: `test-lop-han-chat.ts`.
- **Sửa `quy-tac-luan-giai.ts` / `chuan-ngon-ngu.ts` là đổi `PHIEN_BAN_CHU`** — hash khoá đệm của MỌI
  bề mặt, toàn bộ bài đệm sinh lại, tốn tiền model. Một câu cũng vậy: hỏi chủ dự án trước (C-E 19/10).
- **Sách tứ hoá chỉ vào câu vận hạn** (chủ dự án 31/10/2026): `truyHoi` mặc định bỏ đoạn của 4 sách
  tứ hoá; caller bật `nguonTuHoa` qua `lib/rag/nguon-tu-hoa.ts`. Thêm caller `truyHoi` mới thì tự hỏi
  bề mặt đó có phải vận hạn không. Đừng đoán "câu có hỏi thời gian" từ `keHoach.lopHan`: planner thêm
  lưu niên cho cả câu không mốc ("tính tôi thế nào"). Máy canh: `scripts/test-nguon-tu-hoa.ts`.
- **Lớp vận hạn BẬT mặc định từ 31/10/2026**; `CELES_LOP_HAN=0` là công tắc tắt. Bài kiểm đường cũ
  xoá mọi `CELES_*` rồi phải tự đặt `CELES_LOP_HAN='0'`, không thì nó đang kiểm đường bật.
- **Timeout/mất mạng không chứng minh model chưa tiêu tài nguyên.** X1 giữ dấu đối soát và dừng
  chuỗi khi chưa biết usage thực; kiểm cả restart ở scripts/test-ngan-sach-thu.ts (22/10/2026).

**Cổng thu hồi tri thức (X3, CELES-27, 22/10/2026).** Phương án: `D:\Celestia\PHUONG-AN-X3-ban2-2026-10-22.md`.

- **Đoạn SÁCH thu hồi bằng `knowledge_chunks.trang_thai='loai_tru'` — ăn NGAY trên production** (database
  dùng chung). Không bao giờ bật `loai_tru` để thử. Thử trên Preview chỉ qua bảng `thu_hoi_muc_thu_vien`
  với phạm vi `preview:…` (`scripts/thu-hoi-muc.ts --preview-url`, script lấy phạm vi từ server).
- **Hai loại dấu, không trộn.** Câu xét bằng dấu HIỆN TẠI (`canCu.thuVien`); `thayThuHoi` chỉ để nhận ra
  tóm lại / bức tranh CŨ ghép từ bản trước. Xét câu bằng dấu lịch sử là câu vừa viết lại sạch bị viết lại
  ở mọi lần mở (S-A).
- **Câu chờ dựng từ danh sách trường cho phép**, không chép câu gốc rồi gỡ: câu gốc còn `ghep`, `kho`.
- **Lỗi đọc bảng thì mở cổng (hiện bài)**, log `mo-cong-do-loi`. Câu viết trước K1 không có `canCu` →
  cổng không thấy; script in số hàng đó ("điểm mù").

**Kết luận và căn cứ (đợt tháng 12/2026).**

- Kết luận lấy từ lớp nào thì căn cứ in cạnh nó phải lấy từ lớp đó. Đưa kết luận của năm mà chỉ có sao gốc là
  model tự bịa lý do.
- Câu dữ kiện máy in ra phải tự qua được bộ soát của mình, không thì câu trả lời đúng bị báo sai.
- Thêm cách cục mới thì thêm tên vào `TEN_CACH_CUC`. Một luật chấm dùng ở hai nơi thì gom về một hàm trước khi sửa.
- Đổi chủ ngữ của một câu kể SỰ VIỆC ("có người ốm") sang người thân là gán bệnh, gán nợ cho họ.

- **Lỗi lời Celes chủ dự án chỉ ra: thêm mục vào `lib/rag/so-loi.ts` TRƯỚC khi sửa** (câu sai viết lại bằng ví dụ trung tính, câu đúng,
  hàm bắt lỗi). Sổ này chạy ở cả lượt thật, CI (`scripts/test-so-loi.ts`) và máy chấm. Sửa mỗi prompt là lỗi quay lại.
