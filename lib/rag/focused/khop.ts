/**
 * So khớp cụm tiếng Việt cho lớp Focused — chịu được câu gõ nửa dấu nửa không.
 *
 * Hai lượt:
 *   1. Cụm CÓ DẤU so trên câu gốc (NFC, thường), ranh giới chữ Việt.
 *   2. Cụm KHÔNG DẤU so trên câu mà mọi chữ ĐANG CÓ DẤU bị thay bằng "_".
 *
 * Lượt 2 không được so trên bản bỏ dấu của cả câu: "Còn tôi thì sao?" bỏ dấu
 * ra "con toi" — đọc thành "con tôi" là gán câu hỏi cho đứa con không có thật.
 * Chỉ chữ người dùng tự gõ không dấu mới được hiểu theo nghĩa không dấu.
 */

import { boDau } from '../thuc-the';

export const tu = (mau: string) => new RegExp(`(?<![\\p{L}\\p{M}])(?:${mau})(?![\\p{L}\\p{M}])`, 'iu');

/** " w1 w2 _ w3 " — chữ có dấu thành "_", dấu câu thành khoảng trắng. */
export function chuKhongDau(cau: string): string {
  const tuDon = cau
    .normalize('NFC')
    .toLowerCase()
    .split(/[^\p{L}\p{M}\d]+/u)
    .filter(Boolean)
    .map((w) => (boDau(w) === w ? w : '_'));
  return ` ${tuDon.join(' ')} `;
}

const CO_DAU = /[^\u0000-\u007f]/;

/**
 * Chỗ cụm đầu tiên xuất hiện, tính theo phần của câu (0 là đầu câu), -1 là không có.
 * `chuTron` là chữ đúng chính tả vốn không dấu ("vay", "thi"): câu gõ không dấu thì
 * nó có thể là "vậy", "thì", nên chỉ tính khi câu có dấu.
 */
export function viTriCum(cau: string, coDau: string, khongDau = '', chuTron = ''): number {
  const c = cau.normalize('NFC').toLowerCase();
  const cho = [coDau, CO_DAU.test(c) ? chuTron : ''].flatMap((mau) => (mau ? (tu(mau).exec(c)?.index ?? []) : [])).map((i) => i / c.length);
  if (khongDau) {
    const k = chuKhongDau(cau);
    const m = new RegExp(`(?<= )(?:${khongDau})(?= )`).exec(k);
    if (m) cho.push((m.index - 1) / k.length);
  }
  return cho.length ? Math.min(...cho) : -1;
}

const ROI = '(?:(?:xin )?(?:nghỉ|bỏ|thôi|rời)(?: (?:hẳn|luôn|ngang|quách))? (?:việc|làm|nghề|học|công ty|chỗ làm|cơ quan|nhà nước|ngân hàng)|(?:xin )?(?:nghi|bo)(?: (?:han|luon|ngang))? (?:viec|lam|nghe|hoc|cong ty|cho lam|co quan|nha nuoc|ngan hang)|thoi viec)';
const DUOI_HOI = '(?:không|khong|ko|k|hay|sao|gì|gi|đâu|dau|thế|the|chưa|chua|có|co|được|duoc|thì|nữa|nua|nhé|năm|nam|tháng|thang|tuần|tuan|tết|tet|hè|giêng|gieng)(?![\\p{L}\\p{M}])';
const DEN = `(?:(?:ra|về|ve|đi|di|sang|qua|để|de|theo)(?: (?:ngoài|ngoai|hẳn|han))? (?!${DUOI_HOI})\\p{L}|(?:rồi |roi )?(?:mở|mo|tự|tu|kinh doanh|buôn|buon|khởi nghiệp|khoi nghiep|lập nghiệp|lap nghiep|làm (?:riêng|ngoài|ăn)|lam (?:rieng|ngoai|an)|ở nhà|o nha)(?![\\p{L}\\p{M}]))`;
const ROI_DEN = new RegExp(`(?<![\\p{L}\\p{M}])${ROI}(?: [^\\s,.;?!]+){0,4}? (?=${DEN})`, 'iu');

/**
 * "Có nên nghỉ việc ra mở quán riêng không": điều được hỏi là chỗ ĐẾN (mở quán), còn "nghỉ việc" chỉ là bước rời đi.
 * Trả về phần nói về chỗ đến và câu đã bỏ bước rời đi; không có chỗ đến thì null ("có nên nghỉ việc không").
 */
export function tachRoiDi(cau: string): { den: string; conLai: string } | null {
  const c = cau.normalize('NFC');
  const m = ROI_DEN.exec(c);
  return m && { den: c.slice(m.index + m[0].length), conLai: c.slice(0, m.index) + c.slice(m.index + m[0].length) };
}

/** Có cụm nào trong hai danh sách (chuỗi `a|b|c`) xuất hiện không. Rỗng thì bỏ lượt đó. */
export function khopCum(cau: string, coDau: string, khongDau = ''): boolean {
  if (coDau && tu(coDau).test(cau.normalize('NFC').toLowerCase())) return true;
  if (!khongDau) return false;
  return new RegExp(`(?<= )(?:${khongDau})(?= )`).test(chuKhongDau(cau));
}
