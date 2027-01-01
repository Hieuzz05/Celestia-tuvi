/**
 * MÁY CHẤM LỜI CỦA CELES (CELES-120) — phần máy đếm được, không gọi model.
 *
 * Bài toán gốc: mã của mình đặt nhãn để máy tính với nhau ("thuận", "vướng", "yên", "điểm gỡ", "ở mức ngang"),
 * rồi nhãn đó đi vào đề bài gửi model, và model chép nguyên ra lời Celes. Người thật không nói vậy.
 *
 * Tệp này giữ MỘT danh sách nhãn, dùng ở ba chỗ:
 *   1. chấm câu trả lời (đo, không chặn câu nào lúc chạy thật);
 *   2. quét ĐỀ BÀI trước khi gửi model: nhãn không vào đề thì không ra lời;
 *   3. quét kho câu và bài mẫu viết tay.
 *
 * Danh sách chỉ bắt được chữ đã biết. Chữ lạ mới do người chấm (hoặc chủ dự án) chỉ ra thì thêm vào
 * `ngan-hang-cau.json`, rồi sửa ở đây cho tới khi `test-cham-loi.ts` xanh lại.
 */

import { timNhan } from '../../lib/rag/nhan-noi-bo';

export { NHAN_NOI_BO, timNhan, type NhanNoiBo } from '../../lib/rag/nhan-noi-bo';

export function tachCau(van: string): string[] {
  return van
    .replace(/\s*\n+\s*/g, ' ')
    .trim()
    .split(/(?<=[.!?…])\s+(?=[\p{Lu}"“])/u)
    .map((c) => c.trim())
    .filter(Boolean);
}

export const demAmTiet = (chu: string) => (chu.match(/[\p{L}\d]+/gu) ?? []).length;

const RAO = /(?<![\p{L}])(?:có thể|có phần|có xu hướng|thiên về|tương đối|phần nào|dường như|có vẻ|hơi|khá)(?![\p{L}])/giu;
const SAO_HAN = /(?<![\p{L}])(?:hóa|hoá) (?:lộc|quyền|khoa|kỵ)(?![\p{L}])/giu;

export interface DiemMay {
  soCau: number;
  amTiet: number;
  nhan: { ten: string; chep: string }[];
  /** Câu rào hai lần trở lên ("có thể hơi…", "có xu hướng khá…"). */
  raoDoi: number;
  /** Câu dài quá 40 âm tiết: đọc trên điện thoại là hụt hơi. */
  cauDai: number;
  /** Tên hoá được nhắc: câu hỏi về hạn mà bằng 0 là đang đọc bằng sao gốc. */
  tenHoa: number;
  gachNgang: number;
}

export function chamMay(van: string): DiemMay {
  const cau = tachCau(van);
  return {
    soCau: cau.length,
    amTiet: demAmTiet(van),
    nhan: timNhan(van),
    raoDoi: cau.filter((c) => (c.match(RAO) ?? []).length >= 2).length,
    cauDai: cau.filter((c) => demAmTiet(c) > 40).length,
    tenHoa: (van.match(SAO_HAN) ?? []).length,
    gachNgang: (van.match(/[—–]/g) ?? []).length,
  };
}
