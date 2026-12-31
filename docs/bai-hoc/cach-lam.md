# Cách làm việc — bài học đã chưng cất

Nạp vào MỌI phiên (qua `CLAUDE.md`). Chỉ chứa luật về CÁCH LÀM của AI; bẫy kỹ thuật theo vùng
mã nằm ở `docs/bay/`. Mỗi luật có nguồn trong `docs/bai-hoc/NHAT-KY.md` hoặc một sự cố có ngày.
**Giữ dưới 40 luật.** Luật nào đã có máy canh (test, hook, CI) thì rút còn một dòng trỏ tới máy canh.
Thêm, sửa, rút luật: dùng `/bai-hoc`.

## Kiểm và báo

- **Trước khi nói "push được", phải chạy thật rồi báo bảng.** Gồm `node scripts/kiem-nhanh.mjs --chay`,
  `git log --oneline origin/main..HEAD` (nhánh có thể mang commit của phiên khác: `d99019d` suýt lọt,
  02/10) và quét bí mật trên diff. Kết bằng "push được" hoặc "chưa". Dùng `/kiem-truoc-push`.
  Chủ dự án không muốn phải hỏi lại "rà ok hết chưa?".
- **Trong lúc sửa thì chỉ test đúng vùng vừa động, CI lo toàn bộ** (chủ dự án quyết 02/10/2026).
  Không chạy build hay cả bộ test sau mỗi lần sửa.
- **Reviewer chỉ cho việc LỚN** (02/10/2026). Việc lớn là: đổi kiến trúc, đổi hợp đồng trả lời,
  đổi chữ quan trọng ở mặt trước, hoặc đóng một tính năng lớn. Gồm `phan-bien`, `danh-gia-tac-dong`,
  `bien-tap-vi`. Lỗi nhỏ thì không gọi.
- **Nói "đã kiểm" chỉ khi đã chạy.** Mới đọc diff thì nói là mới đọc diff.
- **Mỗi câu mô tả hiện trạng trong giải pháp phải có dẫn chứng chạy ngay lượt đó** (tệp:dòng, kết quả
  grep kho). Không suy từ tên tệp, trí nhớ phiên hay lời subagent chưa tự kiểm; chưa kiểm thì ghi "chưa
  kiểm". Ngày 16/10 sáu khẳng định sai về Celes phải rút qua ba lượt.
  **Dẫn sách thì đọc nguyên văn từng dòng trước khi trình**, và dòng đó phải nói ĐÚNG tổ hợp (không
  phải một bộ sao rộng hơn có chứa nó). Lặp 17/10 (luật Hổ trình nhầm "2 nguồn"); máy canh: trích
  nguyên văn trong `scripts/test-luat-to-hop.ts` (đang ở nhánh `viec/van-han-3b`, vào main khi gộp
  CELES-46; chưa gộp thì máy canh này chưa chạy).
  **Câu phủ định ("sách không có", "chỉ một sách") phải qua `chuyen-gia-tu-vi` trước khi trình**, và
  grep cả biến thể Hán Việt. Lặp 17/10: "Tuần hậu vận không có trong 15 cuốn" sai, Ảo bí 4819 có.
- **Bài kiểm phải tự chứng minh nó có đo.** Đếm mẫu theo từng loại và đỏ khi một loại bằng 0; thử phá mã
  một lần xem bài có đỏ không. 27/12: ba bài xanh nhiều tuần mà đo số 0 hoặc thiếu hẳn lá số nam.
- **Tìm chữ TRƯỢT trên toàn bộ nhật ký trước khi báo đạt**, không đọc mỗi dòng cuối, không lọc bỏ cả một
  thư mục khỏi lỗi tsc (27/12).
- **Xong cụm nào gộp main cụm đó** khi CI xanh, không giữ lại để đánh bóng (chủ dự án sửa lưng 26/12).

## Phối hợp hai máy

- **Một thư mục chỉ cho một phiên checkout tại một thời điểm.** Phiên thứ hai dùng `git worktree add`.
  Ngày 27/09, hai phiên `git checkout` cùng lúc trong thư mục chính và hai nhánh lẫn commit của nhau.
  Thư mục chính đang có thay đổi chưa commit trên nhánh không phải việc của mình thì coi như có phiên khác.
- **Cấp ID `CEL-` bằng `backlog.py xem`, rồi push nhánh ngay sau commit đầu mang ID.** Máy canh:
  CI `kiem-id-cel.yml` đỏ khi trùng main / nhánh khác; nhánh gộp main sau thì cấp lại (CEL-150, CEL-194).
- **Memory của Claude là CỤC BỘ một máy, máy kia không đọc được.** Bài học dùng chung phải vào
  `docs/bai-hoc/` hoặc `docs/bay/`, không ghi riêng vào memory.

## Giao tiếp với chủ dự án

- **Ẩn dụ và nhãn nội bộ không bao giờ thành lời Celes.** "Xe/đường", "nền", "lực cản", "vững/yếu" là
  chữ để thiết kế. Câu mẫu và chữ hướng dẫn model phải là lời thường: tên sao, tên cung, chuyện đời cụ thể.
  Lặp 18/10 và 28/12 ("năm nay yên" có cả trong ghi chú của AI, nên luật này áp cho mọi thứ mình viết).
  Máy canh: `scripts/test-ke-han.ts`, `test-ke-goc.ts`, `test-cham-loi.ts`. Chấm văn thì theo
  `docs/chien-luoc/CELES-120-tieu-chi-nghiem-thu.md`, không chấm kiểu "hơn bản cũ là đạt".
- **Văn Celes dở thì KHÔNG đề xuất thêm luật, khuôn, câu mẫu, "nói N điều kèm X" hay dịch thuật ngữ.**
  Trước khi đề xuất: đọc lịch sử đo (`T find`, báo cáo trong `D:\Celestia\`), rà lời dặn đang chạy tìm
  câu GÂY lỗi để gỡ, hoặc đổi đòn bẩy khác (model, mức suy nghĩ); đo trên đúng bề mặt bị chê (chat khác
  bài dài). Tên sao, tên cung, thuật ngữ ("Thân cư"…) giữ nguyên, không viết lại. Lặp 18/10, 21/11
  (CELES-99 bị bác hai bản); máy canh đề xuất: bài kiểm trần độ dài lời dặn chat (CELES-99 mục 4.4).

- **Mỗi mục xin chủ dự án quyết phải tự đứng được**: chức năng gì, người dùng gặp ở đâu, hiện chạy
  thế nào, đổi gì (kèm ví dụ), mỗi lựa chọn dẫn tới đâu, AI đề xuất gì. Không lấy mã bước, tên
  reviewer hay tên tệp làm chủ ngữ. Ngày 18/10, 3/5 mục xin quyết bị trả lại "chưa hiểu".
- **Tệp trình chủ dự án đọc phải nằm ở chỗ dễ tìm**: máy 1 dùng `D:\Celestia\`, rồi in đường dẫn ra.
  Không đưa đường dẫn AppData hay scratchpad. Ngày 02/10 chủ dự án đã không tìm được tệp phương án.
  **Các câu xin quyết (Q1, Q2…) thì chép NGUYÊN ra khung chat**, mỗi câu kèm lựa chọn và đề xuất;
  tệp chỉ để giữ bản đầy đủ có dẫn chứng. Ngày 06/11 (CELES-62) chỉ trỏ tới tệp, chủ dự án phải nhắc.
- **Thiếu dấu loại việc (`[CODE]`…) thì hỏi một câu ngắn**, đừng tự đoán rồi đi sai luồng.
- **Ví dụ chủ dự án nêu (danh sách sao, bộ cách) là ví dụ, không phải luật**: kiểm bằng sách xem đủ,
  đúng, điều kiện gì rồi mới dùng. **Câu tử vi không hỏi chủ dự án** (uỷ quyền 13/12/2026, thay
  luật 17/10): điều đã có quy tắc thì áp (vd sao toạ thủ nặng hơn sao chiếu, Hàm số 737); sách nói
  ngược nhau thì AI tự hoà giải sau `chuyen-gia-tu-vi` (đọc ngữ cảnh trước: hay là hai sách nói về hai
  thứ khác; không hoà được thì nghiêng bên có nhiều sách hơn và nói vì sao), ghi lý do vào tệp quyết
  định và bản tin thứ Hai.
- **Chủ dự án giao xử lý thì làm, không tóm tắt lại.** Đọc bảng, tự phân loại, đóng / gộp / trả lời
  / làm; chỉ hỏi tiền, chiến lược sản phẩm, việc chỉ chủ dự án làm được (AGENTS.md mục "Ai quyết gì").
  Báo kết quả bằng việc đã làm và câu còn chờ, không kể lại điều chủ dự án đã biết. Ngày 13/12 chủ dự
  án phải nói lại: "tôi ko cần bạn tóm tắt lại nội dung … tự xử lý hết đi" (CELES-110, CELES-112).
