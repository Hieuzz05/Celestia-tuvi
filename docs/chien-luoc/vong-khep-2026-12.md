# Khép vòng việc tồn đọng của Celes (13/12/2026)

Tệp này giữ **quyết định và lý do**. Trạng thái từng việc nằm trên Vibe Board (dự án `celes`); bản
chẩn đoán đầy đủ, có phụ lục tử vi, là `D:\Celestia\DANH-GIA-TON-DONG-CELES-2026-12-12.md` (CELES-110).

## 1. Quyết định: chủ dự án uỷ quyền cho AI (CELES-112)

Chủ dự án, 13/12/2026: "tự đánh giá các đầu công việc, và xử lý chúng, chỉ hỏi lại tôi khi các công
việc động tới tiền, hay thay đổi chiến lược sản phẩm, còn lại tự xử lý hết đi".

| Loại việc | Ai quyết |
|---|---|
| Thứ tự, gộp, bỏ, đóng task | AI, báo trong bản tin thứ Hai |
| Mọi câu chuyên môn tử vi, kể cả cách tính lá số và chỗ sách nói ngược nhau | AI, sau `chuyen-gia-tu-vi`; nghiêng về bên nhiều sách hơn, ghi lý do vào tệp quyết định |
| Cách làm kỹ thuật, chữ ở mặt trước | AI (vẫn qua `bien-tap-vi` khi việc lớn) |
| Nghiệm thu việc của AI, gộp `viec/*` vào main | AI, khi CI xanh và `/kiem-truoc-push` đạt; chủ dự án phủ quyết được, AI `git revert` |
| **Tiền**: dịch vụ mới, model trả phí, tăng chi phí chạy, gói hosting | **Chủ dự án.** Chi model AI tự khởi động thì dùng hạn mức tháng (CELES-113) |
| **Chiến lược sản phẩm**: định vị, giá, gói, đối tượng, ra mắt hay mời người thật, thêm / bỏ tính năng lớn | **Chủ dự án** |
| Việc chỉ chủ dự án làm được: bảng điều khiển dịch vụ, khoá, tài khoản | **Chủ dự án** |

Giữ nguyên: ngân sách 0, Celes là người trò chuyện, không có phái chuẩn, không đặt trần số việc.

Thay hai luật cũ: 07/11/2026 (CELES-62) "nghiệm thu và gộp main là của chủ dự án"; 17/10/2026 "sách
nói ngược nhau thì trình chủ dự án duyệt".

Luật đã sửa theo, nhánh `viec/uy-quyen-ai`: AGENTS.md (mục "Ai quyết gì", luồng B và C, "Ba việc
không giao subagent"), AI-PHOI-HOP.md (mục 2, 4, 5 bước 5 "Gộp main"), PHOI-HOP.md,
`docs/bai-hoc/cach-lam.md`, skill `lam-tinh-nang`, `sua-loi`, `chien-luoc`, `kiem-truoc-push`, agent
`chuyen-gia-tu-vi`, `danh-gia-tac-dong`, cùng bản sao cho Codex.

**Vì sao.** Ngày 12/12 có 71 việc mở; hàng chờ chủ dự án 23 mục, cũ nhất 54 ngày, khoảng 11 mục là
nhiễu (bản đánh giá, Câu 5). Gốc chính là vòng không khép: việc xong phần AI nhưng nằm chờ nghiệm thu,
chờ gộp, chờ duyệt một câu tử vi mà sách đã trả lời. Sau khi gom, chỉ 5 câu thật sự cần chủ dự án.

**Phương án đã loại.**
- Bản đánh giá 12/12, Câu 5 (a): giữ luật 07/11, thêm bảng quyền, lô duyệt thứ Hai, nghiệm thu theo
  lô. Bị thay vì vẫn để cách tính lá số, sách nói ngược nhau và mọi lần gộp main đi qua chủ dự án,
  tức vẫn giữ điểm nghẽn chính.
- Đặt trần số việc đang mở: loại từ 12/12 (Câu 3); số việc là triệu chứng, không phải gốc.

## 2. Bốn đợt, có ngày

Tag trên Vibe Board: `dot-1`, `dot-2`, `dot-3`, `sau-tet`. Tết Đinh Mùi: 06/02/2027.

| Đợt | Khi nào | Việc (mã CELES) | Vì sao xếp đây |
|---|---|---|---|
| 1. Khép vòng | 14–20/12 | 111, 102 (đo lại 12 câu, phân loại lượt mất), 93, 96, 37, 86, 68, 19, 71, 109 | Lỗi người dùng thấy ngay ở ô Hỏi Celes; máy canh nâng phiên bản trước khi sửa cách tính |
| 2. Lõi tử vi và độ bền | 21/12–03/01 | 49, 69, 70, 74, 104, 107, 38 (nếu được duyệt tiền) | Năm mặc định đúng trước Tết âm lịch, an toàn tối thiểu trước khi có người thật |
| 3. Trước Tết | 04/01–05/02 | 17, 29, 51, 73, 75, 76, 80, 87, 88, 89, 97, 99, 100, 101, 103, 114 | Chất lượng lời luận; làm sau khi lõi ở đợt 1–2 đã đứng |
| Sau Tết | từ 15/02/2027 | 5, 6, 7, 13, 18, 25, 32, 39, 40, 43, 45, 47, 48, 54–61, 79, 85, 105 | Không phục vụ mùa Tết, hoặc đụng phần lõi đang sửa ở đợt 1–3. Vẫn trên bảng, không xoá |

Nâng phiên bản cách tính (bài đã lưu phải viết lại) gom **một lần** cuối đợt 1, ngày 20/12, chỉ bật
khi CELES-113 được duyệt; mã và test đi trước. CELES-37 là máy canh, tự nó không đổi đầu ra engine.

## 3. Đã đóng ngày 13/12

| Mã | Cách đóng | Lý do |
|---|---|---|
| CELES-21 | Xong | Các nhánh liệt kê đã gộp đủ, có commit dẫn chứng |
| CELES-22 | Xong | Các câu chờ trong backlog đã tách hết; dòng backlog sửa cùng nhánh này |
| CELES-34 | Xong | Đóng theo Q-I (b) của bản rà soát CELES-108 |
| CELES-50 | Xong | Cùng gốc CELES-78 đã xong |
| CELES-108 | Xong | Các câu Q-A…Q-I gom vào CELES-110 và chốt 13/12 |
| CELES-94 | Bỏ, gộp vào 111 | Cùng gốc: bộ kiểm hoá đọc lẫn ngữ cảnh giữa hai hoá |
| CELES-98 | Bỏ, gộp vào lần đo lại của 102 | Đo cùng lúc lỗi sai dữ kiện và lỗi chọn hộ |
| CELES-3 | Bỏ | Phần còn lại đã nằm trong 102, 89 |
| CELES-41 | Bỏ | Điều phối nhiều AI tự động không giúp người dùng ở giai đoạn này |
| CELES-91 | Bỏ | Tách hết vào 49 (Tuần/Triệt) và 89 (tốt / xấu theo tên sao) |

## 4. Năm câu còn chờ chủ dự án (khuôn 5 dòng nằm trên từng task)

| Mã | Câu hỏi | Loại | AI đề xuất |
|---|---|---|---|
| CELES-113 | Hạn mức tiền model mỗi tháng cho AI tự chạy đo và viết lại bài đã lưu | Tiền | Tối đa 2 USD/tháng |
| CELES-38 | Bật cách viết hai bước cho Luận giải sâu (thêm khoảng 60% tiền model một bài, dưới 1 USD/tháng) | Tiền | Bật, sau một lượt chấm mù 6 cặp |
| CELES-52 | Cổng ủng hộ đang đổi lấy quyền lợi trên gói Vercel miễn phí | Tiền + rủi ro điều khoản | Tắt nhận tiền tới khi chốt giá |
| CELES-53 | Mời 20–30 người thật từ 04/01 hay chờ sau Tết | Chiến lược | Mời từ 04/01 |
| CELES-8 | Gói và giá bản trả phí | Chiến lược | Mở phiên chiến lược khi chủ dự án muốn |

Việc tay của chủ dự án: CELES-20 (cấu hình Supabase cho đăng nhập app bằng mã 6 số) và chép tệp khoá
của app di động (phần còn lại của CELES-23; AI không đụng tệp khoá).

## 5. Việc AI tự quyết trong lượt này

- Tắt Cerebras trong chuỗi model (CELES-19): dò bảng sự cố 13/12/2026 thấy 91 lần lỗi "payment
  required" (hết credit), lần gần nhất 13/12. Cerebras đứng thứ 4 trong chuỗi; hỏng thì chuỗi đã đi
  tiếp sang model sau, nên tắt không đổi chi phí, chỉ bỏ một lần gọi chắc chắn hỏng. Tệp:
  `supabase/tat-cerebras-2026-12.sql`.
- Ba điểm Tuần/Triệt sách nói ngược nhau (bản đánh giá, Phụ lục B) không trình lô 21/12 nữa: AI chốt
  sau `chuyen-gia-tu-vi` trong CELES-49 và ghi lý do vào tệp quyết định của việc đó.

## 6. Nguồn

- Điều khoản Vercel cho gói Hobby (CELES-52): vercel.com/docs/limits/fair-use-guidelines;
  vercel.com/legal/terms;
  community.vercel.com/t/is-a-support-the-project-donation-button-allowed-on-the-hobby-plan/1000000316;
  community.vercel.com/t/question-about-commercial-usage/23321.
- Số bài đã lưu (CELES-113): đếm bảng `noi_dung_ai` ngày 13/12/2026: 147 bài của 33 lá số; 30 ngày
  qua 6 lá số, 28 bài.
- Lỗi Cerebras (CELES-19): đếm bảng `su_co_ai` ngày 13/12/2026.
