# Mời 20–30 người dùng thật, từ 04/01/2027 (CELES-53)

**Quyết định (25/12/2026, AI quyết theo quyền chủ dự án giao, CELES-116):** mời 20–30 người dùng thử từ
04/01 đến 18/01/2027. Bài thử "đúng giờ sinh" 100 người (Cổng 0 trong tài liệu USP tháng 10) dời sang sau
Tết Đinh Mùi (06/02/2027). Hạn cũ 11/11/2026 bỏ.

**Vì sao không làm thẳng 100 người.** Cổng 0 hỏi một câu thống kê và chỉ chạy được một lần với mỗi người.
Sản phẩm còn lỗi diễn đạt thì người tham gia chấm lời văn chứ không chấm lá số. Đợt nhỏ này để tìm lỗi.

**Đã loại:** chờ sau Tết mới mời (mất đúng lúc người ta muốn xem năm mới); mời rộng trên mạng xã hội
(chưa biết chỗ hỏng mà đã mất người dùng đầu).

## Ai làm gì

- Chủ dự án chọn người và gửi lời mời (bản soạn sẵn nằm ở máy chủ dự án). AI không gửi thay.
- AI đọc số sau 2 ngày đầu, sau 1 tuần và sau 2 tuần; lỗi người dùng gửi kèm câu hỏi thì thành một mục trong
  sổ lỗi (`lib/rag/so-loi.ts`) kèm bài kiểm.

## Đọc số ở đâu

| Câu hỏi | Xem ở | Ngưỡng đặt trước |
|---|---|---|
| Có vào tới lá số không | Quản trị, Phễu người dùng: `chart_generated` trên số người mời | ≥ 80% |
| Có hỏi Celes không | `ask_submitted` trên `chart_generated`, theo khách | ≥ 60% |
| Có quay lại không | Khách có sự kiện ở từ 2 ngày khác nhau trở lên | ≥ 40% |
| Trả lời có ổn không | "Chưa đúng" trên tổng lượt hỏi, và lý do (màn Cần duyệt) | ≤ 15% |
| Lý do hay gặp nhất | `ly_do_phan_hoi`: sai thực tế, sai thời điểm, lạc câu hỏi, quá chung, khó hiểu | lý do đứng đầu là việc sửa kế tiếp |
| Có ai tiếc không | Câu 5 khi xin ý kiến: "rất tiếc" | ≥ 30% |

Ngưỡng viết TRƯỚC khi có số và không hạ sau khi thấy kết quả. Chúng là mốc tự đặt để ra quyết định, không
phải chuẩn ngành.

```sql
-- Khách quay lại: chỉ đếm, không đọc nội dung
with n as (
  select khach, count(distinct (luc at time zone 'Asia/Ho_Chi_Minh')::date) ngay
  from su_kien where luc >= '2027-01-04' and khach <> 'khong-luu-duoc' group by 1)
select count(*) tong, count(*) filter (where ngay >= 2) quay_lai from n;
```

## Kết quả dẫn tới đâu

- Đạt cả "hỏi Celes", "quay lại" và "chưa đúng": sau Tết chạy bài thử 100 người.
- "Quay lại" trượt, phần khác đạt: làm lý do để mở lại trước, chưa chạy bài thử lớn.
- "Chưa đúng" trượt: dừng mời thêm, sửa theo lý do đứng đầu, rồi mời 10 người mới.

## Đọc số cho đúng

- 20–30 người thì một người đã là 3–5%. Chỉ tin chênh lệch lớn; đừng so 42% với 38%.
- Mã khách gắn với trình duyệt: một người dùng điện thoại và máy tính thành hai khách.
- Lượt thử của chủ dự án và AI cũng nằm trong phễu. 14 ngày tới 01/01/2027 có 6 khách lập lá số, 4 khách hỏi
  Celes; coi đó là nền, không phải người dùng mới.
- Người quen hay nể. Hành vi (quay lại, hỏi tiếp) đáng tin hơn lời khen.

## Chi phí

Từ 27/12 đến 01/01, web thật gọi model 88 lượt: 906 nghìn token vào, 61 nghìn token ra, khoảng 0,30 USD theo giá
0,25 / 1,2 USD mỗi triệu token (tính không trừ phần được đệm), tức khoảng 0,0035 USD một lượt. Hai tuần với
30 người ước 3–5 USD; nếu ai cũng dùng hết hạn mức mỗi ngày thì có thể tới khoảng 15 USD. Sổ token theo việc
(CELES-123) cho biết tiền đi vào đâu. Muốn chặn trên thì hạ số câu miễn phí mỗi ngày bằng biến
`FREE_ASK_DAILY_LIMIT` (đang là 5).
