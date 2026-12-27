# Gói và giá bản trả phí (CELES-8, gồm cả CELES-7)

Ngày: 27/12/2026. AI quyết theo quyền chủ dự án giao ngày 25/12/2026.

## Dữ liệu

| Bên | Giá | Nguồn, ngày |
|---|---|---|
| Ember (Việt Nam) | 99.000đ/tháng, 790.000đ/năm; bản cao 199.000đ/tháng | `docs/doi-thu/keepember.md`, 01/10/2026 |
| Xem Bói: Tử Vi 2026 (Việt Nam) | gói "Coi Tử Vi Trọn Đời" 299.000đ, trang không ghi rõ mua một lần hay theo kỳ | App Store VN id1218346752, đọc 27/12/2026 |
| CHANI (Mỹ) | 11,99 USD/tháng, 107,99 USD/năm | App Store id1532791252, đọc 27/12/2026 |
| Nebula (Mỹ) | 7,99 USD/tuần, 39,99 USD/3 tháng, 49,99 USD trọn đời | App Store id1459969523, đọc 27/12/2026 |

Chi phí của Celes:

- Một câu Hỏi Celes tốn khoảng 0,015 USD, tức khoảng 390đ với tỷ giá tạm tính 26.000đ. Số này đo ngày
  27/12/2026 trên bộ câu hỏi mẫu với model thật (`scripts/eval-mu-focused.ts`), chưa phải số từ người dùng thật.
- Bài luận dài là phần tốn nhất (`lib/support/config.ts`) nhưng chưa đo được một bài tốn bao nhiêu.
- Gói Vercel cho phép thu tiền: 20 USD mỗi tháng, khoảng 520.000đ. Khoản này vượt luật ngân sách bằng 0, nên
  chỉ chủ dự án quyết được.

Người dùng thật: 10 hồ sơ, không có lượt chat nào trong 30 ngày qua.

## Quyết định

1. **Chưa bán gì.** Mọi tính năng mở cho mọi tài khoản, chỉ giới hạn lượt mỗi ngày. Nhận tiền đang tắt (CELES-52).
2. **Khi bán, bán lẻ một lần trước:** bộ bài đọc cả đời cộng một năm vận hạn, giá thử 149.000đ. Người xem tử vi
   tìm đến theo từng đợt, không đều hằng tháng (`docs/doi-thu/keepember.md`). Giá này là giả định để thử, chỉ chốt
   sau khi đo chi phí một bài luận dài.
3. **Gói 99.000đ cho 30 ngày làm sau, không tự gia hạn.** Tổng 200 câu trong 30 ngày, tính cả câu miễn phí hằng
   ngày. Dùng hết thì tốn khoảng 78.000đ tiền model.
4. **Không bán gói năm.** 790.000đ một năm sẽ lỗ khi khách dùng hết: 200 câu x 12 tháng x 390đ = 936.000đ.
5. **Đóng CELES-7 (cổng gói Plus).** Mở lại khi đủ điều kiện bán ở dưới.

## Điều kiện mở bán (đủ cả bốn)

- Ít nhất 30 người ngoài nhóm quen đã dùng, ít nhất 10 người quay lại ở tuần thứ hai. Đây là số của bản miễn phí:
  mở bán có thể khoá lại một phần đang mở, nên phải đo lại sau khi bán.
- Đã hỏi thẳng người dùng thử "sẽ trả bao nhiêu cho phần nào", và ít nhất 5 người nói một mức cụ thể. Nút mua đang
  ẩn nên không thể chờ họ tự hỏi.
- Chủ dự án đồng ý trả 520.000đ mỗi tháng. Để bù khoản này cần khoảng 4 đơn 149.000đ mỗi tháng (chưa trừ tiền
  model), hoặc khoảng 25 người mua gói 30 ngày dùng hết lượt.
- Đã đo chi phí một bài luận dài.

## Phải làm thêm trước khi bán

- Quyền lợi theo từng món hàng. Hiện mọi đơn nhận cùng số giờ và số câu, bất kể trả bao nhiêu
  (`app/api/webhooks/payos/route.ts`).
- Mỗi người hiện chỉ có một ngày hết hạn và một số dư (`supabase/schema-support.sql`), nên chưa giữ được cùng lúc
  "bài đọc cả đời" và "gói 30 ngày".
- Trần 200 câu phải gồm câu miễn phí. Hiện hết số dư vẫn còn 5 câu miễn phí mỗi ngày, tức 350 câu, tốn khoảng
  136.500đ, cao hơn giá gói.

## Phương án đã loại

- **Giữ ủng hộ tuỳ tâm:** dễ nhất với người dùng nhưng không cho biết ai thật sự sẵn lòng trả.
- **Gói năm:** lỗ khi dùng hết (mục 4).
- **Bán gói tháng trước:** cần thói quen dùng đều, hiện chưa có dấu hiệu nào cho thấy điều đó.

## Phản biện (27/12/2026)

- **Sập, đã sửa:** gói năm lỗ; gói 30 ngày quên tính câu miễn phí; câu "cổng chặn quyền đã có sẵn, chỉ cần đổi giá".
- **Lung lay, còn để ngỏ:** hai mức giá chưa có người trả thật kiểm chứng; Ember không cùng ngành tử vi nên chỉ để
  tham khảo; chi phí mỗi câu mới đo trên câu mẫu; chưa đo chi phí bài luận dài.
- **Đứng được:** chưa bán lúc này; bán lẻ một lần trước gói 30 ngày; không tự gia hạn.
