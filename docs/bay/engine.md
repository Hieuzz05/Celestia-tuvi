# Bẫy đã gặp — Engine tử vi (lib/tuvi)

Tách từ `AGENTS.md` (27/09/2026) để không nạp vào mọi lượt. Đọc tệp này TRƯỚC khi sửa vùng tương ứng.

- **Đổi bất kỳ quy tắc tính nào thì phải tăng `PHUONG_PHAP.phienBan`.** Không tăng thì hai kết quả
  khác nhau cùng mang một nhãn và không ai lần lại được.
- **`cungNguyetHan` nhận tháng ÂM.** Mọi mặc định "tháng này" lấy từ
  `lib/tuvi/bay-gio.ts`, đừng gọi `getMonth() + 1`. Đã từng có bốn chỗ đưa tháng
  dương vào đó, nên Bản đồ và Hành trình ra hai cung nguyệt hạn khác nhau.
- **`scripts/test-ansao-chuan.ts` đóng băng 60 lá số ở `scripts/mau-ansao.json`.** Engine đổi kết
  quả mà `phienBan` không đổi là CI đỏ — đó chính là luật ở mục đầu, giờ có máy canh. Cố ý đổi
  quy tắc: tăng `phienBan`, chạy lại với `--cap-nhat`, và đọc diff của tệp mẫu trước khi commit.
  Vân tay gồm cả tiểu hạn, nguyệt hạn, lưu tinh (T-03, 22/10/2026). Thêm lớp tính mới ngoài `lapLaSo`
  mà vào lời luận thì thêm nó vào `vanTay` luôn — hai lần đổi vận hạn đã lọt qua lỗ này.
- **Engine không tự chặn ngày không có thật**: 31/4 lặng lẽ thành 1/5 (số Julian tràn sang tháng
  sau), `Date.parse('1990-04-31')` của V8 cũng vậy. Mọi chỗ nhận ngày sinh từ bên ngoài phải qua
  `laNgayDuongCoThat` (`lib/tuvi/kiem-ngay.ts`) trước khi gọi `lapLaSo`.
- **Sao trên lá số GỐC không làm căn cứ cho một năm cụ thể.** Vòng Thái Tuế gốc an theo chi năm
  SINH, nên một luật quét tam phương của Mệnh rồi gọi tên tổ hợp mang nghĩa vận hạn (Tang Tuế Điếu,
  Mã gặp Tuế Phá) sẽ phát y hệt cho năm nào cũng vậy — đã lọt vào bài vận hạn 2026 và 2027 tới
  05/10/2026. Sao gốc chỉ thành căn cứ năm khi nó nằm đúng cung tiểu hạn / đại hạn của năm đó; tổ
  hợp "của năm" phải dựng từ lưu tinh. Mỗi dữ kiện mang `lop` (`LOP_THEO_LOAI` trong
  `lib/rag/boi-canh-la-so.ts`); máy canh: `scripts/test-lop-du-kien.ts` (CI).
- **Không sao nào mặc định tốt hay xấu** (chủ dự án 11/11/2026). Luận tốt/xấu chỉ đọc qua `chieuSao` /
  `chieuCungDoi` / `chieuTuanTriet` trong `lib/tuvi/chieu-sao.ts`; `Sao.tinhChat` chỉ để mệnh bàn xếp
  hai cột. Máy canh `scripts/test-chieu-sao.ts` cấm dùng `tinhChat` ngoài danh sách cho phép.
  Luật chung "sao xấu gặp Tuần Triệt bớt xấu" KHÔNG áp cho Hóa Kỵ (chuyên gia 12/11, TVƯD, Ảo bí).
- **Đổi nghĩa engine làm lệch ảnh chụp `scripts/du-lieu/boi-canh-dong-bang.json` và model giả trong
  test.** Cập nhật chọn lọc: tính lại, chỉ thay `noiDung`, chặn nếu mã / loại / cung / sao đổi; ghi số
  trường vào đầu `test-boi-canh-dong-bang.ts`. Không dùng `--sinh`.

- Đổi `lib/tuvi/**` thì chạy cả bộ kiểm trước khi đẩy, không chỉ bài engine: ảnh chụp dữ kiện, bộ mẫu vận hạn và
  lời chat đều lệch theo.
- Cắt chữ theo số ký tự làm gãy tên sao; cắt ở ranh giới câu hoặc từ.
