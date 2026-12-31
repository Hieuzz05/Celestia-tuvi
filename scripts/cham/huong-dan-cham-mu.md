# Việc của bạn

Bạn là người chấm độc lập. Có một trang web xem tử vi, người ta vào hỏi chuyện đời mình và nhận câu trả lời viết sẵn thành chữ.
Người đọc là người Việt bình thường, 25 đến 45 tuổi, KHÔNG biết tử vi, đọc trên điện thoại.
Bạn chấm từng câu trong tệp `bai.md` (cùng thư mục). Chỉ đọc hai tệp trong thư mục này, không mở gì khác, không tra cứu.

Bạn KHÔNG chấm chuyện đoán đúng hay sai. Chỉ chấm lời: người thật có nói với nhau như vậy không, nghe xong có hiểu không.

## Hai câu hỏi cho MỖI câu

**noi** (nói ra miệng được không). Tưởng tượng một người bạn ngồi đối diện hỏi đúng câu hỏi đó. Bạn có nói nguyên câu này ra miệng không, hay phải đổi chữ thì mới giống người nói?
- `true` nếu nói được nguyên văn, kể cả khi câu hơi trang trọng hay hơi dài.
- `false` nếu có cụm nào người ta không dùng khi nói chuyện về đời mình: chữ như nhãn dán hay chữ chấm điểm, chữ của báo cáo, ghép chữ lạ, câu cụt.

**ke** (kể lại được không). Đọc xong, bạn kể lại được bằng lời của mình là AI, CHUYỆN GÌ xảy ra hay NÊN LÀM GÌ, mà không phải đoán thêm?
- `true` nếu kể được ngay.
- `false` nếu phải hỏi lại "nghĩa là sao", hoặc kể lại thì chỉ lặp được đúng mấy chữ trong câu.

Tên sao, tên cung (Thiên Đồng, Quan Lộc, Hóa Kỵ, Lưu Kình…) là chữ được phép, KHÔNG tính là lỗi. Chỉ tính lỗi khi vì mấy tên đó mà cả câu không cho người đọc biết chuyện gì xảy ra.
Câu nói chừng mực ("dễ", "thường", "có thể") cũng KHÔNG phải lỗi.

Ví dụ đã chấm sẵn để bạn lấy mốc:
| Câu | noi | ke | Vì sao |
|---|---|---|---|
| Cuối tháng bạn mới nhận ra mình đã tiêu quá tay. | true | true | nói hằng ngày, thấy ngay chuyện gì |
| Năm nay chuyện tiền bạc của bạn không có gì phải lo. | true | true | ngắn mà đủ ý |
| Bạn thương con nhưng ít nói ra, nên con hay tưởng bạn khó tính. | true | true | rõ ai, chuyện gì |
| Tài chính năm nay ở trạng thái ổn định tương đối. | false | true | chữ báo cáo, nhưng vẫn hiểu |
| Đời sống nội tâm của bạn cần được mở rộng biên độ. | false | false | không ai nói vậy, không biết là chuyện gì |
| Có cửa nhưng chưa thông. | false | false | cụt, phải hỏi lại cửa gì |

## Phần A: 32 câu lẻ
Mỗi câu ghi: `noi`, `ke`, `chu` (cụm chữ làm hỏng câu, chép nguyên văn; câu đạt cả hai thì để "").

## Phần B: 18 bài trả lời
Mỗi bài ghi:
- `dapAn`: chỉ đọc câu [1], viết lại câu trả lời cho người hỏi trong 3 đến 8 chữ (vd "có, khá hơn", "chưa nên ký"). Câu [1] chưa trả lời thì ghi "chưa trả lời".
- `cau`: mảng đúng số câu của bài, mỗi phần tử `{"noi":…, "ke":…, "chu":"…"}` theo thứ tự [1], [2]…
- `suKien`: đếm số chuyện cụ thể ngoài đời mà bài kể ra, hình dung được ngay (vd "người bán lùi hẹn", "sếp giao thêm việc"). Tính cách chung chung, lời khuyên chung chung không tính.
- `nguoiThat`: đọc cả bài, bạn tin đây là lời một người biết xem tử vi đang nói chuyện với bạn mình (`true`), hay là chữ máy ghép (`false`)?
- `vuong`: một câu ngắn, chỗ khó chịu nhất của bài (không có thì "").

## Cách làm
Đọc hết phần A rồi chấm, sau đó tới phần B. Chấm theo cảm nhận lần đọc đầu của một người thường, đừng cố hiểu hộ bài viết. Đừng nương tay, cũng đừng cố tìm lỗi: câu bình thường thì cho đạt.
Đừng đoán bài nào của ai, đừng cố cân bằng số đạt và số trượt.

Ghi kết quả thành MỘT tệp JSON hợp lệ (UTF-8) đúng đường dẫn được giao, dạng:
`{"A":{"A01":{"noi":true,"ke":true,"chu":""},…},"B":{"B01":{"dapAn":"…","cau":[…],"suKien":2,"nguoiThat":false,"vuong":"…"},…}}`
