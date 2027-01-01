/**
 * SAO COI VIỆC GÌ (CELES-127). Chủ dự án 01/01/2027: câu chuyện kể xong mới dán tên sao vào đuôi thì "cụt ngủn, không
 * khớp với câu trước". Thiếu ở đây là khúc nối: sao ấy coi việc gì mà sinh ra chuyện ấy. Bảng này giữ đúng khúc nối đó.
 *
 * Nguồn: Tứ Hoá Phái tập 1, dòng 1588 (Thái Dương), 2963 và 8162 (Cự Môn), 6659 (Phá Quân), 7423 và 7456 (Liêm Trinh),
 * 8558 (Thái Âm); tập 2 dòng 1613 (Thái Âm là tài tinh, chủ tích luỹ), 9595 và 9613 (Vũ Khúc, Tham Lang), 9597 (Văn Khúc), 9614 (Tử Vi), 9657 (Văn Xương); Tinh thành tập 2,
 * dòng 495 (Thiên Lương), 560 (Tả Phù, Hữu Bật).
 *
 * `null`: nghĩa chung của sao không nối được với nhóm ấy thì bỏ khúc nối, đừng ép.
 */

import type { NhomChuyen } from './kieu';

type Coi = { chung: string } & Partial<Record<NhomChuyen, string | null>>;

export const SAO_COI: Record<string, Coi> = {
  'Liêm Trinh': { chung: 'giấy tờ, phép tắc', tinh: 'chuyện say mê và ghen tuông', duyen: 'chuyện say mê', khoe: 'chỗ nóng trong người', long: 'tính nóng', chaMe: 'tính nóng', ban: 'tính nóng', anhEm: 'tính nóng', con: 'tính nóng' },
  'Phá Quân': { chung: 'chuyện bỏ cái cũ làm cái mới', khoe: 'việc phải chạy nhiều, hao sức' },
  'Vũ Khúc': { chung: 'tiền bạc và tính cứng rắn', tien: 'tiền bạc', nha: 'tiền bạc', hun: 'tiền bạc', khoe: 'mũi họng và xương khớp', tinh: 'tính cứng rắn', duyen: 'tính cứng rắn', chaMe: 'tính cứng rắn', con: 'tính cứng rắn', long: 'tính cứng rắn', hoc: 'tính cứng rắn' },
  'Thái Dương': { chung: 'danh tiếng, chức vụ', chaMe: 'người cha', khoe: 'đầu và mắt', tinh: 'bên nam', duyen: 'danh tiếng', long: 'sự lo toan cho người khác' },
  'Thiên Cơ': { chung: 'tính toán và đổi thay', khoe: 'đầu óc và tay chân' },
  'Thiên Lương': { chung: 'người lớn tuổi hay che chở', khoe: 'thầy thuốc và việc giữ gìn' },
  'Tử Vi': { chung: 'người có vị trí cao', khoe: null },
  'Thái Âm': { chung: 'tiền bạc tích góp', viec: 'việc làm lâu dài, tích góp dần', tinh: 'tình cảm', duyen: 'tình cảm', long: 'tình cảm', chaMe: 'người mẹ', khoe: 'giấc ngủ và mắt' },
  'Thiên Đồng': { chung: 'sự thoải mái, hưởng thụ', khoe: 'ăn uống, nghỉ ngơi' },
  'Cự Môn': { chung: 'lời nói, miệng tiếng', khoe: 'miệng, họng và dạ dày' },
  'Văn Xương': { chung: 'giấy tờ, học hành', khoe: null },
  'Văn Khúc': { chung: 'lời hay, tài lẻ', khoe: null },
  'Tham Lang': { chung: 'ham muốn và tiệc tùng', tien: 'giao thiệp, buôn bán', viec: 'giao thiệp, tiếp khách', khoe: 'ăn nhậu, thức khuya' },
  'Hữu Bật': { chung: 'người giúp đỡ' },
  'Tả Phù': { chung: 'người giúp đỡ' },
};

export function saoCoi(sao: string, nhom: NhomChuyen): string | null {
  const s = SAO_COI[sao];
  if (!s) return null;
  const rieng = s[nhom];
  return rieng === undefined ? s.chung : rieng;
}
