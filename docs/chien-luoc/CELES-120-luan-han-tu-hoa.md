# Hỏi Celes: đọc hạn bằng Tứ Hoá thật, và nói như người (CELES-120)

Ngày 29/12/2026. Phần 1 viết cho chủ dự án. Phần 2 là chi tiết kỹ thuật để soát và làm.
Tiêu chí để biết làm xong hay chưa nằm ở `CELES-120-tieu-chi-nghiem-thu.md`.

---

# Phần 1. Vấn đề và cách sửa

## 1. Vì sao sửa nhiều lần mà không khá hơn

Các đợt trước đều sửa ở chỗ **dặn AI nói sao cho hay**. Lỗi nằm trước đó một bước: ở **thứ đưa cho AI đọc**.

| Bạn thấy | Nguyên nhân |
|---|---|
| Câu lủng củng, chữ lạ ("vẫn làm được nhưng vướng", "ở mức ngang") | Chữ đó do chính mã của mình viết. Máy tính ra kết quả rồi ghi thành nhãn, AI chép lại nhãn. 19 trên 20 câu trả lời đang chạy có chữ kiểu này. |
| Hỏi tháng, hỏi năm mà ít Tứ Hoá | Tứ Hoá của **tháng** chưa được tính. Tứ Hoá của năm và của vận mười năm có tính, nhưng chỉ so với cung gốc, không so với cung của chính năm đó. |
| Trả lời hạn bằng sao gốc | Máy chấm điểm cả sao gốc nằm trong cung hạn, và đưa sang cho AI nhiều dòng về sao gốc hơn dòng về hạn. |
| Không có tính cách Celes | Bài mẫu duy nhất AI được xem là khung câu điền chỗ trống, không có bài nào nói giọng Celes. |

## 2. Cách sửa

**Một: đọc hạn đúng phương pháp.** Hỏi năm thì xem Tứ Hoá của năm và của vận mười năm rơi vào đâu. Hỏi tháng thì xem Tứ Hoá của tháng và của năm. Tứ Hoá quyết định tốt hay xấu. Ngôi sao mang Hoá và chuyện đang hỏi quyết định *chuyện gì xảy ra*. Sao gốc chỉ còn một câu, để nói chuyện đó nặng hay nhẹ với riêng bạn.

**Hai: viết sẵn một kho câu nói thường.** Mỗi sao mang Hoá, ở mỗi chuyện (tiền, việc, tình cảm, nhà đất, sức khoẻ, người thân…), có một câu kể chuyện cụ thể ngoài đời. Ví dụ:

| Sao mang Hoá | Chuyện | Câu trong kho |
|---|---|---|
| Thái Âm mang Hóa Lộc | Tiền | tiền về đều và để dành được, chứ không phải trúng một cú lớn |
| Liêm Trinh mang Hóa Kỵ | Công việc | dễ bị cấp trên nhắc nhở hoặc bị chuyển sang việc khác, thường vì quy định, giấy tờ chứ không phải vì bạn làm dở |
| Thiên Cơ mang Hóa Kỵ | Nhà cửa | dễ phải dời nhà hoặc sửa chỗ ở, mệt lúc dời nhưng xong thì ổn |
| Cự Môn mang Hóa Kỵ | Bạn bè | dễ mất lòng nhau vì lời nói; cho vay hay góp chung mà chỉ nói miệng thì sau này khó đòi |

Máy chọn hai, ba câu đúng với lá số rồi đưa cho AI. AI chỉ còn việc ghép lại cho đúng câu bạn hỏi.

**Ba: máy không được viết chữ nhãn nữa.** Kết quả "tốt, xấu" chỉ nằm trong mã. Muốn đưa cho AI thì phải là một câu trọn vẹn mà người ta nói với nhau được, ví dụ "Năm 2027 tiền vào được mà ra cũng nhanh, cuối năm đếm lại chưa chắc dư hơn."

**Bốn: giọng Celes nằm trong bài mẫu.** Khoảng mười bài mẫu ngắn trên lá số giả, có giọng Celes thật: nói thẳng, có lúc khô khô, hỏi lại đúng chỗ người ta đang né.

## 3. Trước và sau

**Hỏi: "Năm 2027 tiền bạc của tôi có khá hơn không?"**

> **Đang chạy:** Chưa, năm 2027 tiền bạc chưa thật sự khá hơn; vẫn làm được nhưng tốn sức và dễ bị kẹt hơn bình thường. … Điểm gỡ là Thiên Đồng lưu Hóa Quyền tại cung Phúc Đức chiếu Tài Bạch, nên bạn vẫn giữ được thế chủ động…; tiền có xu hướng sáng hơn khi công việc hoặc cách làm có sự dịch chuyển…

> **Bản thử:** Có, năm 2027 tiền bạc của bạn khá hơn, chủ yếu là tiền về đều và tích được từng khoản chứ không phải trúng một cú lớn. … Cái dễ làm bạn hụt là Cự Môn Hóa Kỵ ở chỗ bạn bè, đồng nghiệp: góp chung, cho vay, hoặc chỉ nói miệng "để tính sau" rồi cuối cùng tính bằng tình bạn.

Hai bản trả lời ngược nhau. Bản đang chạy bỏ sót việc Hóa Lộc của năm rơi đúng cung tiền của vận mười năm.

**Hỏi: "Tháng này tôi có nên ký hợp đồng mua đất không?"**

> **Đang chạy:** Từ nay đến hết tháng, lá số chưa nghiêng hẳn về thuận hay vướng cho việc ký hợp đồng mua đất; phần này chỉ ở mức cân nhắc được, chưa phải quãng ký là yên ngay. …

> **Bản thử:** Tháng này chưa nên ký hợp đồng mua đất, vì Thiên Đồng mang Hóa Kỵ của tháng chiếu thẳng cung Điền Trạch: chuyện đang êm vẫn có thể khựng, người bán lùi hẹn hoặc lòi ra khoản tiền chưa ai nói. … Nếu đã gặp mảnh ưng ý thì cứ giữ mối, nhưng nhờ người rành soi giấy tờ trước.

Cùng một model rẻ đang dùng, chi phí mỗi câu bằng khoảng một phần mười.

## 4. Chưa làm được gì

- Kho câu do AI viết từ sách, chuyên gia (AI) soát. Chưa có người thật xem lá số nhiều năm đọc lại.
- Đổi cách đọc hạn thì có tháng, có năm sẽ **đổi từ tốt sang xấu hoặc ngược lại** so với bản đang chạy, cả ở trang Hành trình. Đo trên 150 lá số: khoảng một phần tư số tháng đổi hẳn chiều.
- Chưa dùng tới phép "phi hoá" từ can của từng cung. Đó là bước sâu hơn, làm sau khi phần này đứng vững.

---

# Phần 2. Chi tiết

## A. Hiện trạng (đã đối chiếu mã ngày 29/12, nhánh `viec/luan-han-tu-hoa`)

- Mọi màn hình lấy chiều từ một chỗ: `tinhNghiengVe` → `tinhTheoLopHan` (`lib/rag/nghieng-ve.ts:666`). Chat gọi trực tiếp; Hành trình và nhịp gọi qua `huongCuaQuang` (`lib/rag/luan-han-theo-lop.ts:28`).
- Tứ hoá năm và đại vận được cộng ở `nghieng-ve.ts:776-777`, so vị trí với cung gốc. `lib/tuvi/tu-hoa-han.ts` có hoá gốc, năm, đại vận; không có hoá tháng.
- Sao gốc của cung hạn được chấm vào chiều qua `xetCungHan` (`nghieng-ve.ts:797`).
- Nhãn thành lời: `KET_LUAN` (`lib/rag/focused/loi-dan-chat.ts:177-183`): "hơi vướng: vẫn làm được, chỉ tốn sức hơn bình thường", "vướng rõ". Bảng câu theo sao `NET` (`lib/rag/net-lop-han.ts:65`) khoá theo hoá hoặc sao lưu, không theo sao nhận hoá: mọi Hóa Kỵ ở mọi sao dùng chung một câu.
- Đo ngày 29/12: 38/48 câu của bản đang chạy bị ba người chấm cho trượt (79%), 0/10 bài nghe như người thật. Bản thử với đề bài viết lại: 2/29 (7%), 8/8.

## B. Bộ đọc hạn (`lib/tuvi/tu-hoa-lop.ts`, mã thuần)

### B1. Bốn lớp, mỗi lớp một Mệnh riêng

| Lớp | Mệnh của lớp | Can lấy tứ hoá | Dòng sách |
|---|---|---|---|
| Gốc | cung Mệnh | can năm sinh | |
| Mười năm | cung đại vận | can của cung đại vận | Tứ Hoá Phái T1:841, 846-850 |
| Năm | cung có chi của năm (Thái Tuế) | can năm | T1:836, 9014-9031; Lương phái:516 |
| Tháng | cung tháng tính từ Đẩu Quân: cung Dần gốc mang tên gì thì tháng giêng nằm ở cung cùng tên của năm | can tháng | T1:810-814, 9030, 9122; Lương phái:517, 520 |

Từ Mệnh của lớp, xếp lại đủ 12 tên cung. "Tài Bạch của năm" là cung thứ 9 đếm từ cung Thái Tuế.

Tiểu hạn vẫn giữ để hiện trên mệnh bàn và để trả lời khi người dùng hỏi thẳng về tiểu hạn.

### B2. Câu hỏi nào đọc lớp nào

T1:9070: lưu niên nhận hoá của đại vận và của năm rồi **tìm đáp án trên bàn đại vận**; lưu nguyệt nhận hoá của năm và của tháng rồi **tìm đáp án trên bàn năm**.

| Hỏi | Hoá được xét | Bàn chính (×3) | Bàn gốc (×2) | Bàn của lớp hỏi (×1) |
|---|---|---|---|---|
| Tháng | tháng (×1), năm (×0,5) | năm | gốc | tháng |
| Năm | năm (×1), mười năm (×0,5) | mười năm | gốc | năm |
| Mười năm | mười năm (×1), gốc (×0,5) | gốc (×3) | | mười năm (×2) |

### B3. Chấm một cung X

Với mỗi hoá, trên mỗi bàn, xem sao nhận hoá đứng đâu so với cung X của bàn đó:

| | ngay cung X | cung đối (xung, chiếu) | tam hợp |
|---|---|---|---|
| Lộc, Quyền, Khoa | 1 | 0,7 | 0,25 |
| Kỵ | 1 | 1,15 | 0,25 |

Kỵ xung nặng hơn Kỵ nhập: T1:8960-8964 (dụng xung thể), 9110. Khoa trừ bớt Kỵ, tối đa 30%.

Kết quả là **mã**, không phải chữ:

| Mã | Điều kiện |
|---|---|
| `tot-ro`, `tot` | Lộc hơn Kỵ từ 2,5 · từ 0,75 |
| `xau`, `xau-ro` | Kỵ hơn Lộc từ 0,75 · từ 2,5 |
| `hai-mat` | cả hai đều đáng kể (từ 1,5), hơn nhau dưới 0,75 |
| `tu-lam` | Lộc và Kỵ đều nhẹ, Quyền đáng kể |
| `co-nguoi-giup` | Lộc và Kỵ đều nhẹ, Khoa đáng kể |
| `khong-dong` | không hoá nào chạm đáng kể. T1:8466-8467: cung hạn không có tứ hoá thì ít xảy ra sự kiện đặc biệt |

Phân bố thử trên 150 lá số × 5 cung × 3 năm, trước khi tách `tu-lam` và `co-nguoi-giup`: không động 24%, tốt 32%, xấu 32%, hai mặt 11%. Hỏi tháng: 28%, 30%, 30%, 12%.

### B4. Những thứ đi kèm

- **Mức độ**: giữ luật C1 bản 4. Sao gốc của cung hỏi, Mệnh, Phúc Đức chỉ đẩy mức tối đa một bậc, không đảo chiều. Hàm `chotMuc` giữ nguyên.
- **Luật tổ hợp sao** (bộ lưu sao có sách) giữ nguyên. **Sao lưu đơn lẻ** (Lưu Kình, Lưu Mã…) còn là chuyện kể thêm, trọng số từ 3 xuống 1: chủ dự án đã duyệt cách nói "Năm nay Lưu Kình chiếu vào Quan Lộc nên công việc dễ va chạm".
- **Sao gốc của cung hạn** bỏ khỏi phép tính chiều. T1:9032-9037 nói thẳng: xem hạn bằng sao cố định thì cứ 12 năm lặp lại y hệt, "nhất định là không phải vậy".
- **Một sao mang hai hoá ở hai lớp** (vd Thiên Đồng mang Lộc của năm và Kỵ của tháng): T1:850 dặn phải chú ý riêng sao đó. Có câu riêng: cả năm có cơ hội, đúng tháng này thì khựng.
- **Hỏi chung chung** ("Năm nay của tôi thế nào?"): chấm đủ các cung, lấy chuyện tốt nhất và chuyện xấu nhất, kể cả hai.
- **Hỏi "bao giờ", "năm nào", "tháng nào"**: quét từng năm hoặc từng tháng bằng chính bộ chấm này.

### B5. Ba ca đã tính bằng máy

1. Nam sinh 30/1/1999, giờ Sửu, hỏi tiền 2027: Hóa Lộc của năm (Thái Âm) ở Tuất, là Tài Bạch của vận mười năm. Hóa Kỵ của vận (Thái Dương) ở Thìn, chiếu thẳng vào đó. Hóa Kỵ của năm (Cự Môn) ở cung bạn bè của năm. Lộc 3,1, Kỵ 2,1 → `tot`.
2. Nữ sinh 12/4/1994, giờ Thìn, hỏi mua đất tháng 11 âm 2026: Thiên Đồng ở Dậu, là Điền Trạch của năm và của tháng, mang Lộc năm và Kỵ tháng cùng lúc, chiếu thẳng Điền Trạch gốc ở Mão. Thái Âm mang Khoa ở ngay Điền Trạch gốc. Lộc 3,2, Kỵ 4,9, Khoa 4,8 → `xau`.
3. Nữ sinh 7/11/1987, giờ Dậu, hỏi vợ chồng 2027: Lộc 2,2, Kỵ 0,8, Khoa 3,3 → `tot`.

## C. Kho câu (`lib/tuvi/nghia-sao-hoa.ts`)

### C1. Câu trả lời thẳng: mã × chuyện

Mỗi ô có bản cho hạn và bản cho cả đời (câu hỏi về lá số gốc). Ví dụ chuyện tiền, bản cho hạn:

| Mã | Câu |
|---|---|
| `tot-ro` | {Năm 2027} tiền bạc của bạn khá hơn rõ, tiền về đều và giữ lại được. |
| `tot` | {Năm 2027} tiền bạc của bạn dễ thở hơn, làm ra tới đâu thấy tới đó. |
| `hai-mat` | {Năm 2027} tiền vào được mà ra cũng nhanh, cuối năm đếm lại chưa chắc dư hơn. |
| `tu-lam` | {Năm 2027} bạn kiếm được, nhưng phải tự tay làm nhiều hơn mới có. |
| `co-nguoi-giup` | {Năm 2027} tiền bạc của bạn vừa đủ, lúc kẹt thì có người để hỏi. |
| `xau` | {Năm 2027} tiền bạc chưa khá lên, sẽ có khoản phải chi ngoài tính toán. |
| `xau-ro` | {Năm 2027} bạn dễ hao tiền, nên giữ nhiều hơn là bỏ ra làm cái mới. |
| `khong-dong` | {Năm 2027} tiền bạc của bạn giống năm ngoái, không có khoản lớn vào mà cũng không có khoản lớn phải lo. |

Công việc:

| Mã | Câu |
|---|---|
| `tot-ro` | {Năm nay} công việc của bạn đi lên, có việc mới hoặc vị trí mới tới tay. |
| `hai-mat` | {Năm nay} có cơ hội mới trong công việc, nhưng nhận thì phải bỏ lại một thứ đang có. |
| `tu-lam` | {Năm nay} việc của bạn nhiều lên, và phần lớn là việc bạn phải tự quyết. |
| `xau` | {Năm nay} công việc của bạn dễ có chuyện, hay bị hỏi lại hoặc phải làm lại. |
| `xau-ro` | {Năm nay} công việc của bạn dễ có thay đổi ngoài ý muốn: đổi người quản lý, đổi chỗ làm hoặc mất một việc đang làm. |
| `khong-dong` | {Năm nay} công việc của bạn cứ đều đều như năm trước, không có chuyện lớn. |

### C2. Chuyện cụ thể: sao × hoá × chuyện

39 cặp sao và hoá trong bảng tứ hoá của engine × 9 nhóm chuyện. Mỗi câu có dòng sách đi kèm trong mã. Ví dụ để soát:

| Sao · Hoá | Công việc | Tiền | Nhà đất | Dòng sách |
|---|---|---|---|---|
| Liêm Trinh · Kỵ | dễ bị cấp trên nhắc nhở hoặc bị chuyển sang việc khác, thường vì quy định, giấy tờ chứ không phải vì bạn làm dở | dễ có chuyện tranh nhau tiền bạc, phải giấy trắng mực đen mới xong | nhà dễ có chuyện cãi cọ, giấy tờ nhà đất dễ bị hỏi tới hỏi lui | T2:6080, 6088, 6090, 6094 |
| Thái Âm · Lộc | việc chạy êm phía sau, hợp việc cần tỉ mỉ hơn việc phải ra mặt | tiền về đều và để dành được, chứ không phải trúng một cú lớn | có duyên với nhà đất, mua được chỗ ưng ý hoặc nhà đang có tăng giá | T2:6135 |
| Thái Âm · Kỵ | dễ mệt vì chuyện với một người phụ nữ ở chỗ làm | để dành được bao nhiêu thì có việc phải rút ra bấy nhiêu | dễ tốn tiền vào nhà cửa mà chưa thấy xong | T2:6150, 6151 |
| Cự Môn · Kỵ | dễ bị nói ra nói vào ở chỗ làm, nói đúng cũng có người không ưa | dễ cãi nhau vì tiền, nhất là khoản chỉ hứa miệng | trong nhà hay lời qua tiếng lại | T2:6218, 6220, 6221 |
| Phá Quân · Lộc | có việc mới để làm, nhưng phải bỏ công trước rồi mới thấy kết quả | tiền tới từ một việc mới, phải bỏ vốn hoặc bỏ sức ra trước | sửa nhà hoặc đổi chỗ ở mà lại thành tốt hơn | T2:6329 |
| Thiên Cơ · Kỵ | tính tới tính lui, đổi kế hoạch liên tục mà chưa chốt được | hao vài khoản vì tính sai, nhưng xoay lại được | dễ phải dời nhà hoặc sửa chỗ ở, mệt lúc dời nhưng xong thì ổn | T2:5969, 5970, 5972 |
| Thiên Đồng · Lộc | việc nhẹ hơn, có người đỡ, chỉ sợ bạn thấy êm quá rồi thôi cố | tiền tới khá dễ, thường qua người quen | gặp mối nhà đất qua người quen, giá dễ chịu | T2:6047, 6048 |
| Vũ Khúc · Khoa | làm tới đâu có người ghi nhận tới đó | tiền vừa đủ tiêu, khoản nào ra khoản đó | giấy tờ, tiền nong chuyện nhà rõ ràng | T2:6026 |

Sức khoẻ chỉ nói nhẹ và chuyện thường ngày (ngủ không sâu, mỏi mắt, đau dạ dày). Không nói tai nạn, không nói mất người.

### C3. Cách gọi tên cho đúng lá số

Người dùng mở lá số ra dò được. Nên chỉ nói "rơi vào cung Quan Lộc" khi sao đó nằm đúng cung Quan Lộc gốc. Khi nó chỉ rơi vào Quan Lộc của năm, câu là "Liêm Trinh mang Hóa Kỵ của năm nay, rơi đúng vào chuyện công việc". Không dùng "hạn vào cung X", "năm đóng ở cung X".

### C4. Giọng

Lời dẫn ngắn cho AI (khoảng 800 ký tự) kèm hai bài mẫu cùng dạng câu hỏi nhưng khác chủ đề, chọn từ khoảng mười hai bài. Tệp nhân vật Celes cấm biến tính cách thành danh sách câu bắt buộc, nên tính cách chỉ nằm trong bài mẫu.

## D. Đề bài đưa cho AI

```
Người hỏi: nam, năm 2027 là 30 tuổi (tuổi ta), năm thứ bảy của vận 24-33 tuổi.
Câu hỏi: Năm 2027 tiền bạc của tôi có khá hơn không?
Trả lời: Có, năm 2027 tiền bạc của bạn dễ thở hơn, làm ra tới đâu thấy tới đó.
Vì sao:
- Thái Âm mang Hóa Lộc của năm 2027, rơi đúng vào chuyện tiền của vận mười năm này: tiền về đều và để dành được, chứ không phải trúng một cú lớn.
- Cự Môn mang Hóa Kỵ của năm 2027, rơi vào chuyện bạn bè, đồng nghiệp: cho vay hay góp chung mà chỉ nói miệng thì sau này khó đòi.
Riêng bạn: …một câu về mức độ, khi sao gốc làm đổi mức.
```

- Hai hoặc ba chuyện, không hơn. Ở bản thử, đưa bốn thì AI kể đủ bốn.
- Hỏi tiếp ("vì sao", "nói rõ hơn"): giữ câu trả lời, đưa những chuyện chưa kể.
- Bỏ khỏi đề bài của câu hỏi hạn: nhãn chiều, danh sách sao gốc, tên cách cục, đoạn trích sách.
- AI hỏng hoặc bị chặn: ghép câu trả lời với hai chuyện thành bài. Vì mọi mảnh đều là câu nói được, bài ghép vẫn đọc được.
- Đường cũ giữ làm dự phòng khi bộ đọc hạn báo lỗi.

## E. Hai nhóm câu còn lại cũng đang có chữ nhãn

Câu về lá số gốc (tính cách, hợp nghề gì, số giàu nghèo) và câu hỏi thời điểm đi đường khác nhưng dùng chung `KET_LUAN` và các bảng nhãn. Làm liền sau phần hạn, cùng một cách: mã kết quả → câu trong kho (bản cho cả đời) → đề bài ngắn.

## F. Chạm tới đâu

| Phần | Thay đổi |
|---|---|
| `lib/tuvi/` | thêm hai tệp mới, `tu-hoa-han.ts` thêm tứ hoá tháng. An sao không đổi. |
| `lib/rag/nghieng-ve.ts` | bước chấm tứ hoá và bước chấm sao gốc của cung hạn. Kiểu dữ liệu trả ra giữ nguyên nên Hành trình, nhịp, app cùng đổi theo. |
| `lib/rag/focused/` | thêm đường đề bài ngắn, sửa hai máy canh đang chặn nhầm "Hóa Kỵ của tháng" (`kiem-lop-han.ts:612`). |
| Bộ đệm | tăng phiên bản, bài cũ tự viết lại khi có người mở. |
| Chi phí | mỗi câu chat giảm khoảng mười lần. |

## G. Chứng minh thế nào

1. Ba ca ở B5 thành bài kiểm cố định.
2. Máy dựng đề bài cho 100 lá số, có một chữ nhãn là báo đỏ. Kho câu và bài mẫu cũng phải qua máy đó.
3. Đổi lá số thì chuyện kể phải đổi. Cùng lá số, khác tuổi thì kết quả giữ nguyên, cách nói đổi.
4. 40 câu hỏi, ít nhất nửa hỏi hạn, từ 5 lá số trở lên; ba người chấm đã qua bài thi chấm mù, xen lẫn bản đang chạy.
5. Đạt mọi ngưỡng trong tệp tiêu chí mới gộp.

## H. Câu hỏi cho người soát

1. Lấy cung Thái Tuế làm Mệnh của năm và Đẩu Quân cho tháng trong phần chat, trong khi mệnh bàn vẫn hiện tiểu hạn và nguyệt hạn tính từ tiểu hạn: có chỗ nào mâu thuẫn người dùng nhìn thấy không?
2. Trọng số 3/2/1 và 0,5 cho lớp cha có đi ngược sách không? Khi hai bàn trùng một cung thì cộng cả hai có đúng không, vì T1:8693-8697 dặn không dùng cả ba cung cùng tên một lúc?
3. Bỏ hẳn sao gốc của cung hạn khỏi chiều có mất gì không?
4. Lộc rơi vào cung của người khác (bạn bè, con, vợ chồng) có phải trừ đi khi hỏi tiền không (T1:8796-8839)?
5. Ngôi sao chủ một chuyện mà nhận hoá ở cung khác có tính cho chuyện đó không (vd Liêm Trinh mang Kỵ, T2:6090 nói chuyện sự nghiệp dù ở Phu Thê, Điền Trạch)?
6. Các ô ví dụ ở C2 có ô nào sai nghĩa sao không?
