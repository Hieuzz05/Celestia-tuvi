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

export interface NhanNoiBo {
  ten: string;
  re: RegExp;
}

/** Biên chữ tiếng Việt: `\b` của JS không hiểu chữ có dấu. */
const T = '(?<![\\p{L}])';
const P = '(?![\\p{L}])';
const n = (ten: string, than: string): NhanNoiBo => ({ ten, re: new RegExp(T + than + P, 'giu') });

export const NHAN_NOI_BO: NhanNoiBo[] = [
  // "vướng giấy tờ", "vướng con nhỏ" là lời thường; "hơi vướng", "cái vướng", "chỗ vướng" là nhãn.
  n('vướng', 'vướng(?! (?:víu|bận|(?:ở |vì |về )?giấy|(?:ở |vì |về )?thủ tục|quy định|luật|hồ sơ|lịch|chuyện|nợ|con|gia đình|việc nhà|vào|mắc|chân))'),
  n('hai bên ngang nhau', '(?:hai (?:bên|phía) (?:gần như )?ngang (?:nhau|bằng)|gần như ngang nhau)'),
  n('điểm gỡ / đỡ / thuận…', '(?:điểm|phần|mặt|chỗ|cái) (?:gỡ|đỡ|cản|nghẽn|thuận|thông|kẹt|sáng|tối|kìm|cần tháo|cần gỡ)'),
  n('thuận / cản như thang điểm', '(?:nghiêng (?:hẳn )?(?:về )?|có |phía |chiều |bớt |rất |khá |hơi )(?:thuận|cản)(?! (?:lợi|tiện|tay|ý|hoà|hòa|đường|buồm))'),
  n('thuận hay / và cản', 'thuận (?:nhẹ|rõ|hay|và|lẫn)(?! (?:lợi|tiện))'),
  n('năm / tháng … yên', '(?:năm|tháng|quãng|mười năm|giai đoạn)(?: \\p{L}+| \\d+){0,3} (?:yên|êm|lặng|sáng|tối)(?= *[.,;:!?]|$| (?:và|nhưng|hơn))'),
  n('nền như cái móng', '(?:có|giữ(?: được| vững)?|cái|phần|một|thành|dựng|trên|đủ|lộ|bớt) nền(?! (?:nếp|tảng|kinh tế|văn))'),
  n('lực / đà / nhịp', '(?:lực (?:đỡ|cản|đẩy|kéo|tài chính)|nhịp (?:thường|yên|sống trong|bị)|đà (?:lên|xuống))'),
  n('ở mức …', '(?:ở|dừng ở|giữ ở) mức (?:ngang|vừa|thường|trung bình|cân nhắc|tốn sức|nhẹ|khá|bình thường)'),
  n('mức ngang / thường', 'mức (?:ngang|thường)'),
  n('nổi hẳn / nghiêng hẳn', '(?:nổi|nghiêng|sáng|ngả|ngã) hẳn'),
  n('tốn sức hơn bình thường', 'tốn sức(?: hơn bình thường)?'),
  n('nếp vốn có', '(?:giữ|theo) nếp(?: vốn có)?'),
  n('độ + tính từ', 'độ (?:chùng|chuyển động|mở|sáng|ổn định|bền|động|yên|vững)'),
  n('đời sống bên trong', '(?:đời sống|phần|thế giới|cái) bên trong'),
  n('ngắt quãng / những lần hụt', '(?:cảm giác(?: bị)? ngắt quãng|những lần hụt)'),
  n('đường … không thẳng', '(?:đường|mạch)(?: \\p{L}+){0,3} (?:không thẳng|vững|trơn|liền mạch|mở hẳn)'),
  n('hạn / năm đóng ở, vào cung', '(?<!(?:Lộc|Quyền|Khoa|Kỵ) của )(?:hạn|năm|tháng)(?: \\p{L}+| \\d+){0,3} (?:đóng|vào|rơi vào|nằm)(?: ở| tại)? cung'),
  n('trọng tâm chuyển / nằm ở', 'trọng tâm (?:chuyển|nằm|rơi|đặt|nghiêng)'),
  n('khúc quanh, mềm đi, dấu vết cũ', '(?:khúc quanh|mềm đi|dấu vết cũ)'),
  n('thế thuận / thế cản', 'thế (?:thuận|cản|vướng|chủ động)'),
];

/** Lấy các nhãn có trong một đoạn chữ. `chep` là đúng cụm trong bài, để người đọc báo cáo thấy ngay. */
export function timNhan(chu: string): { ten: string; chep: string }[] {
  const ra: { ten: string; chep: string }[] = [];
  for (const m of NHAN_NOI_BO) {
    m.re.lastIndex = 0;
    for (const k of chu.matchAll(m.re)) {
      const i = k.index ?? 0;
      ra.push({ ten: m.ten, chep: chu.slice(Math.max(0, i - 14), i + k[0].length + 14).replace(/\s+/g, ' ').trim() });
    }
  }
  return ra;
}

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
