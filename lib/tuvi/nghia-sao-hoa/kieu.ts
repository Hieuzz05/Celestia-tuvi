/**
 * KHO CHUYỆN CỤ THỂ: sao nào mang hoá nào, rơi vào chuyện gì thì đời thường hay gặp cảnh nào (CELES-120).
 *
 * Vì sao có kho này: bản trước mỗi hoá chỉ có một câu chung cho mọi sao ("có phần vướng", "có điểm gỡ"),
 * và model chép nguyên câu đó ra lời Celes. Sách thì nói rõ: tứ hoá quyết chuyện lành hay dữ, còn SAO và
 * CUNG quyết chuyện đó trông ra sao (*Tứ Hoá Phái* tập 1, dòng 9103).
 *
 * Luật viết, có máy canh (`scripts/test-nghia-sao-hoa.ts`):
 *  - mỗi ô là một mệnh đề nói ra miệng được và kể lại được, chữ đầu viết thường, không chấm cuối;
 *  - đọc được cho cả tháng, năm và vận mười năm: không có mốc thời gian trong câu;
 *  - không có chữ nhãn của máy (`scripts/cham/loi-celes.ts`);
 *  - sức khoẻ chỉ nói chuyện thường ngày; không nói tai nạn, không nói mất người;
 *  - sách nói nặng ("tù ngục", "phá sản") thì viết thành cảnh nhẹ nhất cùng loại mà người ta nhận ra.
 *
 * `nguon` là dòng sách của cặp sao và hoá. Ô nào sách không nói thẳng thì suy từ tính của sao cộng với cung,
 * đúng cách dòng 9103 dạy; không có ô nào suy ngược chiều dòng sách đã nêu.
 */

import type { TenHoa } from '../tu-hoa-han';

/** Mười sáu nhóm chuyện người ta hay hỏi. Mỗi nhóm đọc ở một cung chính. */
export const NHOM_CHUYEN = [
  'minh', // Mệnh: bản thân, chuyện chung
  'viec', // Quan Lộc: đi làm, buôn bán
  'hoc', // Quan Lộc: học hành, thi cử
  'tien', // Tài Bạch
  'tinh', // Phu Thê: đang yêu hoặc đã cưới
  'duyen', // Phu Thê: chưa có ai
  'nha', // Điền Trạch: nhà đất, chuyện trong nhà
  'khoe', // Tật Ách
  'chaMe', // Phụ Mẫu: cha mẹ
  'sep', // Phụ Mẫu: người trên, cấp trên
  'con', // Tử Tức: con cái
  'hun', // Tử Tức: hùn vốn
  'ban', // Nô Bộc: bạn, đồng nghiệp, khách
  'anhEm', // Huynh Đệ
  'di', // Thiên Di: đi xa, ra ngoài
  'long', // Phúc Đức: trong lòng
] as const;
export type NhomChuyen = (typeof NHOM_CHUYEN)[number];

export interface DongSach {
  /** Số dòng trong *Tứ Hoá Phái* tập 2, trừ khi `sach` ghi khác */
  dong: number;
  /** Chữ nguyên văn trên dòng đó, đủ để máy đối chiếu */
  chu: string;
  sach?: string;
}

export type ChuyenSaoHoa = Record<NhomChuyen, string> & { nguon: DongSach[] };

/** Sao này coi chuyện gì, nói cho người chưa biết tử vi */
export type BangHoa = Partial<Record<string, ChuyenSaoHoa>>;

export type KhoChuyen = Record<TenHoa, BangHoa>;
