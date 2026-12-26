# Hỏi Celes, đợt 1: trả lời đúng, thẳng, nhanh, không mất câu (CELES-102, 93, 99)

**Bản 2, 26/12/2026.** Sửa theo hai người soát bản 1: `phan-bien` (7 điểm sập, nhận cả 7) và `chuyen-gia-tu-vi`
(đã đọc lại nguyên văn từng câu sách được dẫn). Phạm vi: **chỉ ô Hỏi Celes** (đường Focused, `lib/rag/focused/`).
Bài luận dài, Hành trình, app không đổi. Mọi lượt hỏi thật trong 75 ngày qua đều chạy đường này (14/14 lượt có
`phienBanFocused` trong `ai_requests`).

## 0. Đang hỏng ở đâu

| # | Hỏng gì | Bằng chứng |
|---|---|---|
| 1 | Người dùng mất câu trả lời | Đo 21/11: 9/36 lượt báo lỗi. Lúc đó lỗi chữ đã không còn làm mất câu (CELES-95), nên phần mất là do sai dữ kiện; nghi phạm chính là bộ kiểm hoá bắt nhầm, đã sửa ở CELES-111/96 nhưng **chưa đo lại** |
| 2 | Chờ lâu | 9 lượt thật gần nhất: nửa số lượt trên 26,8 giây, chậm nhất 35,1 giây. Nguyên nhân chính: sai một chữ cũng viết lại cả bài (`chay.ts`, vòng `lan < 2`) |
| 3 | Phán quá chắc | 2.000 ca thử (400 lá số × 5 chủ đề, năm 2026): 1.254 ca ra "RÕ, áp đảo", trong đó 558 ca (44%) phía thắng chỉ có **một dòng dấu** (một sao, hoặc một bộ sao) |
| 4 | Một dữ kiện nằm ở cả hai phía | 82,5% ca có dấu hai mặt, mỗi dấu in vừa ở "Thuận lợi" vừa ở "Điều cản trở"; luật tổ hợp hai mặt còn bị cộng vào cả hai tổng |
| 5 | Chữ dữ kiện chung chung | "phần này", "chuyện ở đây dễ hao" thay cho tên mảng đời; sao đại vận mà ghi "nhưng năm nay…" (`netKhopChieu`) |
| 6 | Hỏi tính cách vẫn bị nhét chuyện năm nay | Câu "Tính cách của tôi thế nào?" nhận cả tiểu hạn 2026 và lưu tứ hoá 2026 |
| 7 | Hỏi việc này đọc cung khác | "Có nên hùn vốn mở quán với bạn không?" và "Tôi có giữ được tiền không?" đều đọc Tài Bạch |
| 8 | Câu lệnh cho AI tự mâu thuẫn | 18 KB, phần lớn là điều cấm. Vừa cấm vừa bảo gọi tên cung; vừa cấm câu ba phải vừa có khuôn "không nói phương án nào hợp hơn" |
| 9 | Phần xét cung đã duyệt 18/10 chưa hề tới Celes | `lib/tuvi/xet-cung.ts`, `ho-so-cung.ts`, `luat-quan-he.ts` (43 luật quan hệ + 13 dòng Tuần/Triệt theo từng sao) chỉ được nhập bởi chính chúng và bài kiểm |

## 1. Nguyên tắc

1. Dữ kiện đưa cho AI phải đúng, đọc hiểu được, không tự mâu thuẫn, đúng cung.
2. Câu lệnh ngắn, nói điều muốn có và cho một ví dụ tốt. Không chữa văn bằng cách thêm luật cấm.
3. Bộ kiểm chỉ giữ lại việc bắt **sai dữ kiện**. Sai câu nào sửa đúng câu đó. Lỗi chữ không bao giờ làm mất câu
   trả lời hay bắt viết lại.
4. Celes trả lời thẳng: lá số nghiêng bên nào, vì sao, trong điều kiện nào. Quyết vẫn là của người hỏi.

## 2. Dữ kiện

Trọng số đang chạy, giữ nguyên: luật tổ hợp 4,5; sao lưu và lưu hoá 3; hoá đại vận 2; đứng ngoài cung hỏi mà chiếu
tới thì nhân 0,5.

### 2.1 Thứ tự chốt mức
Tổng hai phía → tỉ lệ (≥ 0,34 rõ; ≥ 0,12 nhẹ; còn lại cân) → cung gốc chỉnh tối đa một bậc (2.5) → **cổng "rõ" chạy
sau cùng**. Cổng cho giữ chữ "rõ" chỉ khi đủ cả hai:
- phía thắng có ít nhất một dấu một chiều **toạ thủ** ngay cung đang hỏi (HS 737 toạ thủ mạnh hơn chiếu);
- và có thêm một trong ba: dấu một chiều thứ hai của sao khác; sao gốc cùng tên đứng đúng cung đó (TH 1102, lưu gặp
  cố định thì tăng gấp đôi); cung gốc xếp cùng phía.

Luật tổ hợp một chiều đứng ngay cung hỏi tính là đủ cả hai (bản thân nó là một bộ sao, HS 729). Sao lưu lẻ không đứng
và không chiếu vào cung tiểu hạn của năm thì không mở được cổng (TH 1096; lưu tứ hoá không cần điều kiện này). Cung hỏi
có Hóa Kỵ hay sát tinh (của hạn, chiều cản hoặc hai mặt) toạ thủ thì không bao giờ là "thuận rõ". Không qua cổng thì
xuống "nhẹ".

### 2.2 Dấu hai mặt có danh sách riêng
Sao và luật hai mặt in **một lần** dưới mục "Có cả hai mặt", không cộng vào phía nào. Chọn in: dấu một chiều trước, dấu
hai mặt sau, để dấu hai mặt không đẩy mất dấu đang quyết hướng.

### 2.3 Chữ nói đúng mảng đời và đúng lớp thời gian
"phần này", "ở đây" thay bằng tên mảng đời ("công việc", "tiền bạc", "tình cảm"…). "Năm nay" chỉ dùng cho dấu của năm;
dấu đại vận ghi "mười năm này". Mỗi mã lý do (`LyDo`) có câu giải thích nêu đúng cái gây ra.

### 2.4 Nhãn hoá: cung trước, sao trong ngoặc
Trước: `Lưu Hóa Kỵ (Liêm Trinh)`. Sau: `Quan Lộc có Hóa Kỵ của năm 2026 (Liêm Trinh)`. Chỉ đổi ở lớp in của Focused.

### 2.5 Cung gốc chỉnh mức, tối đa một bậc (C1 bản 4, duyệt 18/10)
Lớp hạn giữ chiều; cung gốc chỉ chỉnh mức. Xếp cung từ `xetLaSo`, có truyền năm xem (Triệt mạnh tới khoảng 30 tuổi,
HS 4248):

| Cung | Xếp |
|---|---|
| Chính tinh đều sáng | vững; có luật phá đúng chính tinh đó → thường |
| Đều hãm | yếu; có luật cứu đúng chính tinh đó (sao cứu hay sao được cứu đều tính, HS 1461) → thường |
| Lẫn sáng và hãm | thường; có luật phá → yếu |
| Hãm mà có Tuần/Triệt | thường, không lên vững (KL 3070, AB 4813 nói thành tốt; HS 4253, TH 4096, AB 4820 rào lại) |
| Sáng mà có Tuần/Triệt | thường (AB 4813); riêng Phá Quân, Thiên Đồng giữ mức cũ (KL 1629, 1258; AB 4291, 4303; HS 4246 nói ngược, theo số sách nhiều hơn) |
| Nhật Nguyệt đồng cung Sửu Mùi | có Tuần/Triệt → vững (HS 1749); không → thường, riêng ở Quan Lộc → yếu (HS 1684) |
| Phu Thê có Sát, Phá, Liêm, Tham | cao nhất là thường (HS 1393); trừ Thất Sát Dần Thân (HS 1864) |
| Phá Quân sáng ở cung khác | vững chỉ khi có cát tinh hoặc sát tinh đắc địa đi kèm (HS 1457), không thì thường |
| Hãm nhưng sách nói không quá xấu | thường: Thái Dương ở Thân, Tuất, Tý (HS 1747); Thái Âm hãm ở cung âm và không có sát (HS 1652; "không có sát" là suy luận của chuyên gia); Cự Môn Sửu Mùi tuổi Ất, Bính (HS 1286); Đồng gặp Kình ở Ngọ (HS 2016) |
| Hãm mà hợp tuổi thành đẹp | ở Mệnh → vững, ở cung khác → thường: Thiên Đồng ở Tuất tuổi Đinh (HS 2018; Hóa Kỵ của tuổi Đinh đóng ở Cự Môn bên Thìn chiếu sang, không ngồi cùng Thiên Đồng, nên điều kiện là tuổi chứ không phải "có Kỵ ngồi cùng"); Cự Môn ở Thìn, Tuất tuổi Tân, Quý (AB 1981, HS 1286) |
| Vô chính diệu | có Nhật Nguyệt sáng chiếu, hoặc từ ba loại Không trong tam phương tứ chính → vững; còn lại theo `xetVoChinhDieu`: thuận → vững, cản hoặc mượn sao hãm → yếu, không rõ → thường (HS 763, 764, 4256); một mình Tuần hay Triệt không cứu (HS 4255). Từ 31 tuổi Triệt không còn tính là một loại Không (HS 4248, 4256) |
| Tật Ách có Tuần/Triệt | không bị hạ vì Tuần/Triệt, và được nâng đúng một bậc vì bệnh tật được chặn bớt (HS 4254, 4265, 2057; "một bậc" là suy luận) |
| Hóa Kỵ chiều cản, hoặc lục sát hãm, toạ thủ mà không có sao kìm | hạ đúng **một** bậc, bao nhiêu sao cũng chỉ một (KL 2608; suy rộng từ HS 2263, 1753 nên ghi là suy luận) |

Ghép ba cung: cung hỏi và Mệnh (sang hậu vận thì Thân) cùng phía → lấy phía đó; một bên thường hoặc chưa rõ → theo bên
kia; trái nhau → Phúc Đức quyết (TĐ 478, 479), Phúc thường hoặc chưa rõ → không chỉnh. Cung hỏi vững mà Mệnh yếu thì
không được lên "rõ" (TH 309).

Chỉnh: Thuận + vững: nhẹ → rõ (vẫn phải qua cổng 2.1). Thuận + yếu: rõ → nhẹ. Cản + vững: rõ → nhẹ. Cản + yếu: nhẹ →
rõ, chỉ khi phía cản có luật tổ hợp hoặc hoá/sát tinh lưu toạ thủ. Cân giữ cân. Không bao giờ lật chiều.

### 2.6 Khối căn cứ từ phần xét cung (việc C-D, cách "nối rẻ" đã duyệt Q3 18/10)
Sau cờ `CELES_LUAN_QUAN_HE` (mặc định bật ở ô chat, `0` để tắt), chỉ Focused:
- Chọn theo **cặp**: yếu tố phá trước, kèm đúng sao kìm được nó (HS 1461). Xếp: đúng lĩnh vực đang hỏi; chạm chính tinh;
  toạ thủ trước chiếu (HS 737), xung trước tam hợp (HS 741); "lật" trước "giảm"; nhiều sách trước. Tối đa 2 cặp.
- Lọc theo `linhVuc` (luật sức khoẻ không được in ở câu hỏi tiền bạc).
- Câu in dựng từ **đúng sao đang tác động** (`chuDong`, `biTacDong`), không in nguyên `nghia` của luật.
- Tên sao trong khối vào tập tên được phép của lượt (nếu không bộ kiểm sẽ bắt nhầm câu đúng).
- Ghi rõ "căn cứ để hiểu, không kể cơ chế". Không tên sách, không mã luật.

### 2.7 Lớp thời gian theo loại câu hỏi (Q9 a)
- Hỏi bản chất (tính cách, hợp việc gì, có giữ được tiền không): chỉ lá gốc, **nhánh chấm riêng** lấy mức xếp cung ở
  2.5 làm câu kết luận. Không dùng nhánh cũ vì nhánh đó vẫn cộng sao đại vận.
- Hỏi để quyết (có nên…): lá gốc + đại vận đang chạy + năm hiện tại, đại vận làm khung.
- Hỏi "bao giờ": gốc → đại vận → quét năm.
- Hỏi diễn biến có mốc: theo mốc, như hiện nay.

### 2.8 Dọn chữ thừa
Không có nguồn sách thì bỏ khối "thứ bậc nguồn"; bỏ danh sách 35 chữ cấm; độ sáng viết bằng chữ; sửa dấu câu đôi.

## 3. Bộ kiểm và sửa (`chay.ts`, `kiem.ts`)

| Loại lỗi | Ví dụ | Xử lý |
|---|---|---|
| Chữ | nói quá chắc, phần trăm, lộ mã F001 | Mã sửa ngay, trả luôn, không gọi thêm |
| Chỉ đếm | chữ thiết kế, câu nghe như chọn hộ | Ghi có/không vào vết, không sửa, không chặn (Q13a) |
| Ý phụ ở phần ẩn viện mã không có | claim thứ hai trỏ F099 | Bỏ riêng ý đó. Mọi lỗi khác ở phần ẩn (sai hoá, sai sao, ngược hướng) vẫn là sai dữ kiện → viết lại |
| Sai dữ kiện ở câu người dùng đọc | sao không có trong lá số, hoá gắn sai sao, mốc bịa | Một lần gọi ngắn chỉ sửa các câu đó; vẫn sai thì bỏ riêng câu đó |
| Sai cả bài | hỏng JSON, không căn cứ, ngược hướng, thiếu tháng được hỏi | Viết lại một lần |

- **Nhận câu đã sửa bằng cách kiểm lại với bảng dữ kiện của lượt** (không dùng `giuNghia`: nó từ chối mọi bản đổi tên
  sao hay số hoá, tức gần như mọi lần sửa hoá), cộng điều kiện không thêm tên ngoài tập và không mất chữ cảnh báo.
- Bỏ câu chỉ khi còn ≥ 2 câu có căn cứ. **Không bỏ câu đầu** (câu trả lời chính) và không bỏ lời cảnh báo. Câu nối kế
  sau ("Nhờ vậy…", "Vì thế…") dựa vào câu bị bỏ thì bỏ theo.
- Không đủ điều kiện thì viết lại một lần; vẫn sai mới báo lỗi và hoàn lượt.
- Số lần gọi tối đa 3 (viết, sửa câu, viết lại); ca thường là 1.
- Bỏ mốc 16 giây và 6 giây, nhưng **hạn của lượt được truyền vào từng lần gọi** (`ChatRequest` thêm một ô giới hạn thời
  gian, chỉ Focused dùng): lần gọi sau không thể chạy quá 50 giây của lượt. Hôm nay lần gọi đã bắt đầu thì chạy tới 55
  giây riêng của nó, quá 60 giây của máy chủ là người dùng mất cả câu lẫn lượt.
- Lần gọi sau lỗi mạng mà đang có bản đúng dữ kiện thì trả bản đó, không ném lỗi (trừ lỗi vượt ngân sách thử).

## 4. Câu lệnh cho AI

- Nền là bản giọng gọn CELES-99 (`giong-gon.ts`): dựng riêng cho chat, không chạm `chuan-ngon-ngu.ts` /
  `quy-tac-luan-giai.ts` nên không làm hỏng bộ đệm bài dài. **Bản này đã thua lần đo duy nhất** (21/11: mất 20/36 lượt
  so với 9/36, chậm nhất 41 giây so với 31), nghi do bộ kiểm hoá bắt nhầm. Vì vậy đo riêng nó trước khi cộng thêm gì.
- Viết lại khuôn C (cần quyết) và E (so hai hướng) theo ranh giới này:
  - **Được:** "Năm 2026 lá số chưa thuận cho chuyện chung vốn, vì cung Tử Tức có Hóa Kỵ của năm đi với Liêm Trinh."
    Chủ ngữ là lá số, có mốc, có sao và cung.
  - **Không:** "nên", "chưa nên", "đừng"; ra lệnh ("tách sổ"); hứa kết quả; con số tiền.
  - Bỏ việc, bán, ly hôn, vay nợ, so hai lựa chọn: nói mảng đời đó đang thuận hay vướng, vì sao; không nói lựa chọn nào
    hơn khi lá số không chấm riêng từng lựa chọn.
  - Mổ, thuốc, kiện tụng, cổ phiếu: nói thẳng lá số không trả lời được câu này.
- Gỡ hai lệnh cũ: cấm mọi tên cung và thuật ngữ (trái quyết định 21/11); cấm nhắc bất kỳ ai ngoài người được hỏi (giữ
  phần cấm bịa chuyện về người cụ thể).
- Giữ nguyên: an toàn (sức khoẻ, pháp lý, tự hại, thọ mệnh), không bịa mốc, không gán vận người khác, không đọc nội tâm.

## 5. Đúng cung cho đúng câu hỏi (giai đoạn B)

Bảng lĩnh vực → cung khoảng 25 dòng, mỗi dòng có câu sách. Bốn câu hay hỏi mà đang đọc sai cung:
- Hùn vốn: Tử Tức (TT2 2851, T4H2 7012), rồi Nô Bộc (TT2 2859), Tài Bạch. Kỵ chỉ ở trục Huynh–Nô thì nhẹ; nặng khi trục
  Tử–Điền cũng có Kỵ (TT2 2850).
- Giữ tiền: Điền Trạch gốc, rồi Tài Bạch, Phúc Đức (TT2 2865), Huynh Đệ là kho tiền mặt (TT2 2850).
- Hợp nghề gì: Quan Lộc gốc (TH 292), Mệnh, Thân.
- Bao giờ cưới: Phu Thê gốc → đại vận (KL 3072) → năm có bộ hỷ (HS 3853).

Cung đi vào bước chấm qua `cungChinh` đã có sẵn; khối dữ kiện in cung chính và 1–2 cung phụ. Bước hiểu câu bằng
gpt-5.6-luna mức thấp chỉ chạy khi luật chưa chắc (Q12). Vẫn không chắc thì Celes hỏi lại một câu ngắn, không trừ lượt.

## 6. Đo và nghiệm thu

- Không tốn tiền: bài kiểm với model giả; chấm hướng trên 400 lá số × 5 chủ đề × 12 năm; in câu lệnh thật và đọc; chạy
  lại bộ kiểm trên mọi bản nháp đã lưu.
- Tốn tiền, trần cứng 0,40 USD cho cả đợt: 20 câu × 4 nhánh (câu lệnh cũ; bản gọn; bản gọn + khuôn mới; thêm khối căn
  cứ), khoảng 0,36 USD, **lưu mọi bản nháp**. So mù từng cặp, nhánh nào thắng ≥ 15/20 mới nhận.
- Đạt khi: mất câu 0 trên bộ đo; viết lại ≤ 10%; p50 dưới 15 giây; đọc tay không câu nào sai cung, sai sao, sai hoá;
  không ca "rõ" nào thiếu dấu toạ thủ.

## 7. Cố ý không làm ở đợt này

Phi hoá (CELES-104), nhãn tốt/xấu cho từng cách cục gốc, danh sách phúc tinh/cứu tinh có tên, sao gốc ở cung đại vận vào
lớp chiều (cần chọn trọng số bằng phép đo riêng), đổi chữ dùng chung với bài dài. Xung chiếu hiện nặng bằng tam hợp
(0,5) dù HS 741 nói mạnh hơn: đổi ở đợt 2 cùng lượt đo trọng số (CELES-5).

## 8. Rủi ro đã biết

- Vị trí Hỏa Tinh, Linh Tinh sai ở một số lá (CELES-68, đợt 2). Luật quan hệ có Hỏa/Linh sẽ sai theo cho tới lúc đó.
- Hai lối vào cùng gọi `tinhNghiengVe`: Focused và đường cũ (`tra-loi.ts:493`). Mọi đổi ở phần chấm đứng sau
  `lopHanMoi`; khi tắt lớp hạn, đường cũ phải giống từng byte (`test-lop-han-chat.ts`, `test-lop-han-3b.ts`).
- 20 câu mỗi nhánh vẫn ít: mất 5% lượt thật vẫn có thể không lộ ra. Sau khi mở cho người dùng, theo dõi tỉ lệ báo lỗi
  bằng `ai_requests`.
