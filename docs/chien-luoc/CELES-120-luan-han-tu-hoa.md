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

Cột "bản mới" là câu trả lời thật từ mã trên nhánh, cùng model rẻ đang chạy trên production.

**Hỏi: "Năm 2027 tiền bạc của tôi có khá hơn không?"**

> **Đang chạy:** Chưa, năm 2027 tiền bạc chưa thật sự khá hơn; vẫn làm được nhưng tốn sức và dễ bị kẹt hơn bình thường. … Điểm gỡ là Thiên Đồng lưu Hóa Quyền tại cung Phúc Đức chiếu Tài Bạch, nên bạn vẫn giữ được thế chủ động…

> **Bản mới:** Năm 2027 tiền bạc của bạn khá hơn, tiền về đều và để dành được chứ không phải trúng một cú lớn. Thái Âm Hóa Lộc nằm đúng cung tiền bạc, nên làm ra tới đâu thấy tới đó… Nhưng Thái Dương Hóa Kỵ của vận này khiến bạn dễ tốn tiền vì sĩ diện, đãi người ngoài rộng tay còn mình thì ngồi tính tiền ăn sáng.

Hai bản trả lời ngược nhau. Bản đang chạy bỏ sót việc Hóa Lộc của năm rơi đúng cung tiền của vận mười năm.

**Hỏi: "Sau này con cái có hiếu với tôi không?"** (câu hỏi cả đời)

> **Đang chạy:** trả lời bằng chuyện của năm 2026 và của vận hiện tại, kèm các chữ "hơi vướng", "khá thuận".

> **Bản mới:** Con bạn có hiếu, nhưng không phải kiểu ngoan ngoãn nghe lời mọi chuyện. Cự Môn ở cung Tử Tức khiến con hay cãi, bạn nói một câu nó nói ba câu… Tuần giúp chuyện khó nhẹ đi, nên càng lớn con càng biết thương và lo cho mẹ, chỉ là miệng vẫn không mềm.

Chi phí mỗi câu bằng khoảng một phần mười bản đang chạy.

## 4. Chưa làm được gì

- Kho câu do AI viết từ sách, chuyên gia (AI) soát. Chưa có người thật xem lá số nhiều năm đọc lại.
- Đổi cách đọc hạn thì có tháng, có năm sẽ **đổi từ tốt sang xấu hoặc ngược lại** so với bản đang chạy, cả ở trang Hành trình. Đo trên 150 lá số: hỏi năm thì 8% đổi hẳn chiều, hỏi tháng thì 29%, hỏi mười năm thì 21%. Số còn lại giữ nguyên hoặc lệch một nấc.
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

### B3. Kết luận cho một cung

Không cộng điểm nữa. Bản đầu cộng trọng số, chuyên gia bác vì sách xét từng cặp hoá với nhau.

1. Chỉ nhìn hai lớp: lớp đang hỏi và lớp chứa nó (hỏi năm: năm + vận; hỏi tháng: tháng + năm). Đọc trên bàn của lớp chứa (T1:9070).
2. Chỉ hoá nằm ngay cung ấy hoặc ở cung đối mới vào kết luận. Tam hợp đứng một mình không quyết được gì (T1:9033).
3. Xét theo cặp (T1:8748-8750, 9098, 9108; TT2:119):

| Lớp đang hỏi | Lớp chứa nó | Mã |
|---|---|---|
| Kỵ | Kỵ | `xau-ro` khi trùng đúng bàn, còn lại `xau`; cả hai lớp đều có thêm Lộc thì `hai-mat` |
| Kỵ | không có Kỵ | `xau`; nếu lớp đang hỏi có thêm Lộc thì `hai-mat` |
| không có Kỵ | Kỵ | có Lộc ở lớp nào thì `hai-mat`; có Quyền thì `tu-lam`; có Khoa thì `co-nguoi-giup`; không có gì đỡ thì `xau` |
| Lộc (một hoặc cả hai lớp), không có Kỵ | | `tot`; lớp kia có Lộc hoặc Quyền trùng đúng bàn thì `tot-ro` |
| chỉ có Quyền / Khoa | | `tu-lam` / `co-nguoi-giup` |
| không hoá nào chạm | | `khong-dong` |

4. Khoa gỡ được một Hoá Kỵ, không gỡ được hai. Khoa ở sao bậc cao hơn thì gỡ thêm một bậc (T1:953, 1011).
5. Kỵ của lớp đang hỏi xung thẳng Mệnh của lớp trên thì mọi chuyện khó thêm một bậc (T1:9091).
6. Ngoại lệ có sách: Kỵ một mình trong Điền Trạch là tiền dồn vào nhà cửa, chưa phải xấu (T1:1076); Thái Âm Kỵ ở đó thì hao thật (T2:6151); Tử Vi Khoa ở Phu Thê là giữ thể diện, không phải hoà thuận hơn (T2:5941).

Trang Hành trình, nhịp tháng và app vẫn nhận năm mức cũ, đổi như sau:

| Mã | Mức trên trang |
|---|---|
| `tot-ro` | thuận rõ |
| `tot` | thuận nhẹ |
| `hai-mat`, `tu-lam`, `co-nguoi-giup`, `khong-dong` | cân bằng |
| `xau` | cản nhẹ |
| `xau-ro` | cản rõ |

Tên mức ở cột phải là mã trong máy, không hiện thành chữ cho người đọc.

So với cách đọc cũ, 150 lá số, xem năm 2027: hỏi năm giữ nguyên 62, lệch một nấc 76, đổi chiều 12; hỏi tháng 43 / 64 / 43; hỏi vận 55 / 64 / 31. Số lần ra "tốt rõ" ở mức cả năm là 0, vì cả năm lấy chung nhiều cung.

### B4. Những thứ đi kèm

- **Mức độ**: giữ luật C1 bản 4. Sao gốc của cung hỏi, Mệnh, Phúc Đức chỉ đẩy mức tối đa một bậc, không đảo chiều. Hàm `chotMuc` giữ nguyên.
- **Luật tổ hợp sao** (bộ lưu sao có sách) giữ nguyên. **Sao lưu đơn lẻ** (Lưu Kình, Lưu Mã…) còn là chuyện kể thêm, trọng số từ 3 xuống 1: chủ dự án đã duyệt cách nói "Năm nay Lưu Kình chiếu vào Quan Lộc nên công việc dễ va chạm".
- **Sao gốc của cung hạn** bỏ khỏi phép tính chiều. T1:9032-9037 nói thẳng: xem hạn bằng sao cố định thì cứ 12 năm lặp lại y hệt, "nhất định là không phải vậy".
- **Một sao mang hai hoá ở hai lớp** (vd Thiên Đồng mang Lộc của năm và Kỵ của tháng): T1:850 dặn phải chú ý riêng sao đó. Có câu riêng: cả năm có cơ hội, đúng tháng này thì khựng.
- **Hỏi chung chung** ("Năm nay của tôi thế nào?"): chấm đủ các cung, lấy chuyện tốt nhất và chuyện xấu nhất, kể cả hai.
- **Hỏi "bao giờ", "năm nào", "tháng nào"**: quét từng năm hoặc từng tháng bằng chính bộ chấm này.

### B5. Ba ca đã tính bằng máy (nay là bài kiểm cố định)

1. Nam sinh 30/1/1999, giờ Sửu, hỏi tiền 2027: Hóa Lộc của năm (Thái Âm) ở Tuất, là Tài Bạch của vận mười năm. Hóa Kỵ của vận (Thái Dương) ở Thìn, chiếu thẳng vào đó. Hóa Kỵ của năm (Cự Môn) ở cung bạn bè của năm. → `hai-mat`, nghiêng tốt: tiền có vào, riêng chuyện hùn vốn thì nên tránh.
2. Nữ sinh 12/4/1994, giờ Thìn, hỏi mua đất tháng 11 âm 2026: Thiên Đồng ở Dậu, là Điền Trạch của năm và của tháng, mang Lộc năm và Kỵ tháng cùng lúc, chiếu thẳng Điền Trạch gốc ở Mão. Thái Âm mang Khoa ở ngay Điền Trạch gốc. → `xau`: tháng này chưa nên ký; cả năm cẩn thận giấy tờ.
3. Nữ sinh 7/11/1987, giờ Dậu, hỏi vợ chồng 2027 → `hai-mat`, nghiêng tốt.

## C. Kho câu (`lib/tuvi/nghia-sao-hoa/`)

### C1. Câu trả lời thẳng: mã × chuyện

16 nhóm chuyện × 8 mã, mỗi ô ít nhất hai cách nói để hai người cùng kết quả không nhận cùng một câu. Ví dụ chuyện tiền:

| Mã | Câu |
|---|---|
| `tot-ro` | Năm 2027 tiền bạc của bạn khá lên thấy rõ, kiếm được nhiều hơn trước. |
| `tot` | Năm 2027 tiền bạc của bạn dễ thở hơn, làm ra tới đâu thấy tới đó. |
| `hai-mat` | Năm 2027 tiền vào được mà ra cũng nhanh, đếm lại chưa chắc đã dư hơn. |
| `tu-lam` | Năm 2027 bạn kiếm được, nhưng phải tự tay làm nhiều hơn mới có. |
| `co-nguoi-giup` | Năm 2027 tiền bạc của bạn vừa đủ, lúc kẹt thì có người để hỏi. |
| `khong-dong` | Năm 2027 tiền bạc của bạn không có khoản lớn nào vào, mà cũng không có khoản lớn nào phải lo. |
| `xau` | Năm 2027 tiền bạc của bạn chưa khá lên, có khoản phải chi ngoài tính toán. |
| `xau-ro` | Năm 2027 bạn dễ hao tiền, có khoản đi ra rồi khó lấy lại. |

Câu hỏi "có nên", "có hơn không", "vì sao" có câu mở riêng, không dùng chung một câu. Toàn bộ câu nằm trong mã, bảng này chỉ là mẫu.

### C2. Chuyện cụ thể: sao × hoá × chuyện

39 cặp sao và hoá trong bảng tứ hoá của engine × 16 nhóm chuyện. Mỗi câu có dòng sách đi kèm trong mã. Ví dụ để soát:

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
Người hỏi: nam, 30 tuổi (tuổi ta).
Câu hỏi: Năm 2027 tiền bạc của tôi có khá hơn không?

Mình đã xem lá số:
Có, năm 2027 tiền bạc của bạn dễ thở hơn, tiền vào đều hơn năm trước.
- Thái Âm mang Hóa Lộc của năm 2027, vào đúng chuyện tiền: tiền về đều và để dành được, chứ không phải trúng một cú lớn.
- Thái Dương mang Hóa Kỵ của vận này: dễ tốn vì sĩ diện, chi cho người ngoài nhiều hơn cho mình.

Celes nhắn:
```

- Hai hoặc ba chuyện, không hơn. Hỏi tiếp thì đưa những chuyện chưa kể.
- Không đưa: nhãn tốt xấu, danh sách sao gốc, tên cách cục, đoạn trích sách.
- Bài AI viết chỉ bị trả lại khi có sao không có trong đề, sao gắn nhầm hoá, năm bịa, chữ nước ngoài hoặc trả về rỗng. Trả lại một lần; vẫn hỏng thì mã ghép câu trả lời với hai chuyện thành bài.

**Hai luật cũ bị đổi, nói rõ để không ai sửa ngược lại:**

1. "Không dùng văn dự phòng của mã" (`chay.ts`). Luật ấy có vì câu dự phòng cũ là câu khuôn. Nay mọi mảnh ghép đều là câu nói trọn vẹn, nên ghép được.
2. "Không nói nên / đừng". Nay được nói khi lời khuyên suy ra từ chuyện vừa kể ("chưa nên ký, vì…"). Vẫn cấm khuyên suông, cấm quyết hộ việc trọng đại không kèm lý do.

**Luật soát của đường cũ xử lý ra sao:** giữ kiểm sao / hoá / năm bịa / chữ nước ngoài; bỏ yêu cầu phải có "điểm gỡ", phải nhắc đủ hai chiều, phải trích mã dữ kiện trong bài, vì chính các yêu cầu ấy ép ra câu gượng. Đường cũ vẫn dùng bộ soát cũ.

## E. Câu hỏi về lá số gốc và câu hỏi "bao giờ"

- **Lá số gốc** (tính cách, nghề hợp, tiền, nhà, sức khoẻ, hôn nhân, con cái, đi xa): câu trả lời thẳng, rồi sao chính của đúng cung ấy, sao đi kèm, Tuần / Triệt, hoá lúc sinh. Cung không có sao chính thì mượn cung đối và nói rõ là mượn. Mỗi câu về sao dẫn được dòng sách.
- **Người thân, chuyện cả đời** ("con có hiếu không", "chồng là người thế nào"): đọc cung của người ấy ở lá số gốc. Không đếm số đời vợ chồng.
- **"Bao giờ", "năm nào", "tháng nào"**: chấm từng năm hoặc từng tháng bằng chính bộ đọc hạn, kể mốc tốt nhất kèm lý do.
- **Còn đi đường cũ:** xem hộ lá số người khác, và câu mã không dựng được đề.

## F. Chạm tới đâu

| Phần | Thay đổi |
|---|---|
| `lib/tuvi/` | thêm bộ đọc hạn, kho câu theo sao và hoá, kho nghĩa sao theo cung. An sao không đổi. |
| `lib/rag/focused/` | thêm đường đề bài ngắn cho câu hỏi hạn, lá số gốc, "bao giờ". |
| Hành trình, chữ cạnh mốc thời gian, app | đọc hạn cùng một phép với chat; chữ cạnh mốc do mã ghép, bớt một lượt gọi AI. |
| Bộ đệm | tăng phiên bản, bài cũ tự viết lại khi có người mở. |
| Chi phí | mỗi câu chat giảm khoảng mười lần. |

## G. Chứng minh thế nào

1. Ba ca ở B5 là bài kiểm cố định.
2. Mỗi lần đẩy mã, máy dựng đề cho khoảng 100 lá số ở cả hạn, lá số gốc và Hành trình; có một chữ nhãn là báo đỏ.
3. Đổi lá số thì chuyện kể phải đổi. Đo tỉ lệ câu trùng nhau giữa các lá số.
4. 40 câu hỏi, ít nhất nửa hỏi hạn, từ 5 lá số trở lên, có câu hỏi nối và có tháng dương vắt qua hai tháng âm. Người chấm mù phải qua bài thi trước.
5. Đạt mọi ngưỡng trong tệp tiêu chí mới gộp.

## H. Chuyên gia soát đã trả lời gì

- Đồng ý: tứ hoá quyết tốt xấu, sao và cung quyết chuyện gì; Thái Tuế làm Mệnh của năm, Đẩu Quân cho tháng; bỏ sao gốc của cung hạn khỏi chiều.
- Bác và đã sửa: cộng trọng số, thay bằng xét cặp.
- Để lại làm sau: tách "kiếm được" với "giữ được" (T2:7380); câu nối hai chuyện cho các cặp sách có nói (Liêm Trinh Kỵ ở Phu Thê thì ảnh hưởng công việc, T2:6090).
