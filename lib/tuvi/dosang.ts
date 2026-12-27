/**
 * Độ sáng (miếu / vượng / đắc / lợi / bình / hãm) của sao theo cung an.
 * Bảng tham chiếu: dự án mã nguồn mở CanChi (https://github.com/duckocancode/canchi,
 * src/lib/canchi-engine.ts) — được nêu trong design spec lá số.
 * Index cung: 0 = Tý ... 11 = Hợi.
 */

export type DoSang = 'M' | 'V' | 'D' | 'L' | 'B' | 'H';

export const NHAN_DO_SANG: Record<DoSang, { ten: string; moTa: string }> = {
  M: { ten: 'Miếu', moTa: 'Sao ở vị trí tốt nhất, phát huy tối đa sức mạnh' },
  V: { ten: 'Vượng', moTa: 'Sao ở vị trí mạnh, năng lượng dồi dào' },
  D: { ten: 'Đắc', moTa: 'Sao ở vị trí khá, phát huy được' },
  L: { ten: 'Lợi', moTa: 'Sao có lợi thế nhẹ tại cung này' },
  B: { ten: 'Bình', moTa: 'Sao ở mức trung bình, không tốt không xấu' },
  H: { ten: 'Hãm', moTa: 'Sao ở vị trí yếu, giảm sức mạnh đáng kể' },
};

type BangDoSang = { M: number[]; V: number[]; D: number[]; H: number[]; B: number[] };

/*
 * Đối chiếu Tử Vi hàm số (Nguyễn Phát Lộc) ngày 16/10/2026, sách là chuẩn khi
 * lệch với CanChi. Sửa bảy chỗ: Tử Vi ở Tý, Hợi bình (bản trước Tý hãm, Hợi
 * đắc; HS 2236 ghi Tử Vi không có cung hãm); Thiên Cơ ở Mùi đắc (HS 1899);
 * Thiên Phủ ở Sửu, Mão, Dậu bình (HS 2124); Thiên Lương ở Tuất miếu, Tý vượng
 * (HS 2044; chữ "Tý" trong dòng Hãm của sách là lỗi quét của "Tỵ"); Hỏa Tinh
 * thêm Thìn, Linh Tinh thêm Mão và Thìn (HS 3068). Canh: `scripts/test-ansao.ts`.
 */
const CHINH_TINH_DO_SANG: Record<string, BangDoSang> = {
  'Tử Vi': { M: [2, 5, 6, 8], V: [4, 10], D: [1, 7], H: [], B: [0, 3, 9, 11] },
  'Liêm Trinh': { M: [4, 10], V: [0, 2, 6, 8], D: [1, 7], H: [3, 5, 9, 11], B: [] },
  'Thiên Đồng': { M: [2, 8], V: [0], D: [3, 5, 11], H: [1, 4, 6, 7, 9, 10], B: [] },
  'Vũ Khúc': { M: [1, 4, 7, 10], V: [0, 2, 6, 8], D: [3, 9], H: [5, 11], B: [] },
  'Thái Dương': { M: [5, 6], V: [2, 3, 4], D: [1, 7], H: [0, 8, 9, 10, 11], B: [] },
  'Thiên Cơ': { M: [3, 4, 9, 10], V: [5, 8], D: [0, 1, 6, 7], H: [2, 11], B: [] },
  'Thiên Phủ': { M: [0, 2, 6, 8], V: [4, 10], D: [5, 7, 11], H: [], B: [1, 3, 9] },
  'Thái Âm': { M: [9, 10, 11], V: [0, 8], D: [1, 7], H: [2, 3, 4, 5, 6], B: [] },
  'Tham Lang': { M: [1, 7], V: [4, 10], D: [2, 8], H: [0, 3, 5, 6, 9, 11], B: [] },
  'Cự Môn': { M: [3, 9], V: [0, 2, 6], D: [8, 11], H: [1, 4, 5, 7, 10], B: [] },
  'Thiên Tướng': { M: [2, 8], V: [0, 4, 6, 10], D: [1, 5, 7, 11], H: [3, 9], B: [] },
  'Thiên Lương': { M: [4, 6, 10], V: [0, 2, 3, 8], D: [1, 7], H: [5, 9, 11], B: [] },
  'Thất Sát': { M: [0, 2, 6, 8], V: [5, 11], D: [1, 7], H: [3, 4, 9, 10], B: [] },
  'Phá Quân': { M: [0, 6], V: [1, 7], D: [4, 10], H: [2, 3, 5, 8, 9, 11], B: [] },
};

/**
 * Lục sát tinh & phụ tinh quan trọng: chỉ phân Đắc hoặc Hãm.
 *
 * Đã đối chiếu từng dòng với sách trong kho ngày 27/12/2026 (CELES-101). Số đứng sau tên sách là
 * số dòng trong bản chữ. Sao nào sách nói ngược nhau thì theo bên nhiều sách hơn và ghi lại bên kia:
 *  - Kình, Đà: tứ mộ (Hàm số 3194, Khảo luận 1963, Ảo bí 2858, Toàn thư 756, 773).
 *  - Không, Kiếp: tứ sinh (Khảo luận 1780).
 *  - Hỏa, Linh: Dần Mão Thìn Tỵ Ngọ (Hàm số 3069, 3072, Khảo luận 1799).
 *  - Xương, Khúc: tứ mộ, Tỵ, Hợi (Hàm số 4355, Khảo luận 1731).
 *  - Bạch Hổ, Tang Môn: Dần Mão Thân Dậu (Tổng hợp 1846, Ảo bí 2140).
 *  - Thiên Mã: tứ sinh (Toàn thư 1535).
 *  - Thiên Hình: Dần Mão Thân Dậu (Khảo luận 1655, 2639); Ảo bí 2091 và Nghiệm lý 405 chép Tuất thay
 *    Thân. Hai bên ngang nhau nên giữ như cũ.
 *  - Thiên Riêu: Dần Mão Dậu Tuất, "theo các sách cổ đã ghi" (Khảo luận 1707, 1713; Hàm số 4032 và
 *    Tổng hợp 1682 nêu Mão Dậu). Bên kia ghi Thân thay Tuất: Nghiệm lý toàn thư 423, 426, 443 và
 *    ý riêng của tác giả Khảo luận 1713. Nghiêng bên Tuất vì nhiều sách hơn (đổi 27/12/2026).
 *  - Đại, Tiểu Hao: Mão Dậu (Ảo bí 4976, Tổng hợp 2802); Dần Thân chưa thấy dòng nào, giữ như cũ vì
 *    cũng không sách nào nói ngược.
 *  - Khốc, Hư: xem ghi chú trong bảng.
 *  - Hóa Kỵ: tứ mộ (Hàm số 2916, Khảo luận 2131).
 * Không thêm Hóa Lộc, Quyền, Khoa: Hàm số 2975, 3033 và Phụ Tinh 76 nói ngược nhau.
 */
const DAC_DIA: Record<string, number[]> = {
  'Địa Không': [2, 5, 8, 11],
  'Địa Kiếp': [2, 5, 8, 11],
  'Kình Dương': [1, 4, 7, 10],
  'Đà La': [1, 4, 7, 10],
  /* Hỏa Linh đắc ở các cung ban ngày Dần, Mão, Thìn, Tỵ, Ngọ (HS 3068). */
  'Hỏa Tinh': [2, 3, 4, 5, 6],
  'Linh Tinh': [2, 3, 4, 5, 6],
  'Bạch Hổ': [2, 3, 8, 9],
  'Văn Xương': [1, 4, 5, 7, 10, 11],
  'Văn Khúc': [1, 4, 5, 7, 10, 11],
  'Thiên Mã': [2, 5, 8, 11],
  'Thiên Riêu': [2, 3, 9, 10],
  'Thiên Hình': [2, 3, 8, 9],
  'Đại Hao': [2, 3, 8, 9],
  'Tiểu Hao': [2, 3, 8, 9],
  'Tang Môn': [2, 3, 8, 9],
  /*
   * Khốc Hư đắc ở Tý, Ngọ, Mão, Dậu và Mùi; hãm ở Dần, Thìn, Tỵ, Thân, Tuất,
   * Hợi. Bản trước ghi [Tý, Dần, Ngọ, Thân] — nhầm Mão/Dậu sang Dần/Thân — và
   * thiếu hẳn Thiên Hư. Bắt được 24/09/2026 khi chủ dự án đối chiếu với lá số
   * tuvivietnam.vn: Thiên Khốc ở Dần hiện "Đắc" trong khi phải là Hãm.
   * Sửu không có trong cả hai danh sách của nguồn; bảng hai mức nên xếp Hãm.
   */
  'Thiên Khốc': [0, 3, 6, 7, 9],
  'Thiên Hư': [0, 3, 6, 7, 9],
  /*
   * Hóa Kỵ đắc ở tứ mộ (Thìn, Tuất, Sửu, Mùi — Thổ chế Thủy), hãm ở tám cung
   * còn lại. Bản trước luôn trả Hãm, nên Kỵ ở tứ mộ bị luận thành xấu.
   */
  'Hóa Kỵ': [1, 4, 7, 10],
};

export function doSangCuaSao(tenSao: string, cungIndex: number): DoSang | null {
  const bang = CHINH_TINH_DO_SANG[tenSao];
  if (bang) {
    if (bang.M.includes(cungIndex)) return 'M';
    if (bang.V.includes(cungIndex)) return 'V';
    if (bang.D.includes(cungIndex)) return 'D';
    if (bang.H.includes(cungIndex)) return 'H';
    return 'B';
  }
  const dacDia = DAC_DIA[tenSao];
  if (dacDia) return dacDia.includes(cungIndex) ? 'D' : 'H';
  return null;
}
