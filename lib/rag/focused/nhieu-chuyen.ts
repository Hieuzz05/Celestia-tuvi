import type { NhomChuyen } from '@/lib/tuvi/nghia-sao-hoa';
import type { MaHan } from '@/lib/tuvi/tu-hoa-lop';
import type { TinNhan } from '@/lib/ai/prompt';

/**
 * HỎI NHIỀU CHUYỆN MỘT LÚC (CEL-211, 31/12/2026): "tổng quan 2027", "tất cả: sự nghiệp, tình cảm, gia đình".
 * Trước đây chỉ một chuyện được đọc, mấy chuyện còn lại model tự nói cho đủ. Ở đây lấy ra đúng những chuyện
 * người ta kể tên, theo thứ tự họ kể; nói "tất cả" hay "tổng quan" thì thêm cho đủ bốn chuyện ai cũng cần nghe.
 */

/** "gia-dinh" chưa phải một nhóm: đọc cả chuyện cha mẹ lẫn chuyện nhà, rồi kể bên nào có chuyện */
export type MucHoi = NhomChuyen | 'gia-dinh';

const CHUYEN: [MucHoi, string][] = [
  ['viec', 'sự nghiệp|công việc|công danh|việc làm|công ăn việc làm|đường công danh'],
  ['tien', 'tiền bạc|tài chính|tài lộc|tiền nong|tiền|thu nhập|kinh tế|của cải'],
  ['tinh', 'tình cảm|tình duyên|tình yêu|hôn nhân|vợ chồng|chuyện tình|yêu đương|tình ái'],
  ['gia-dinh', 'gia đình|gia đạo|người nhà|trong nhà'],
  ['nha', 'nhà cửa|nhà đất|chỗ ở'],
  ['khoe', 'sức khỏe|sức khoẻ|sức khoe|bệnh tật'],
  ['hoc', 'học hành|học tập|thi cử|việc học'],
  ['con', 'con cái'],
  ['chaMe', 'cha mẹ|bố mẹ|ba mẹ'],
  ['ban', 'bạn bè|quan hệ xã hội|các mối quan hệ|mối quan hệ'],
];
const TEN = CHUYEN.map(([, t]) => t).join('|');
const NOI = '(?:\\s*(?:,|;|/|\\+|&|-)\\s*|\\s+)(?:(?:và|với|lẫn|cùng|rồi|đến|tới|cả|hay|chuyện|về|đường|là|cho)\\s+)*';
/** Hai chuyện kể liền nhau, giữa chúng chỉ có dấu phẩy hoặc chữ nối */
const DANH_SACH = new RegExp(`(?<!\\p{L})(?:${TEN})(?!\\p{L})${NOI}(?:${TEN})(?!\\p{L})`, 'iu');
const TAT_CA =
  /(?<!\p{L})(?:tổng quan|tổng quát|tổng thể|toàn diện|tất cả|toàn bộ|mọi mặt|mọi thứ|mọi chuyện|mọi việc|các mặt|các phương diện|các lĩnh vực|từng mặt|từng chuyện)(?!\p{L})/iu;
/** Một câu chọn hay một câu "có nên" thì trả lời đúng câu ấy, không kể một vòng */
const HOI_RIENG = /(?<!\p{L})(?:nên|ảnh hưởng|bao giờ|khi nào|vì sao|tại sao|hay là|được không)(?!\p{L})/iu;

const BON_CHUYEN: MucHoi[] = ['viec', 'tien', 'tinh', 'gia-dinh'];
const TOI_DA = 5;

/** Câu này có tự nêu một chuyện nào không */
export const coTenChuyen = (cauHoi: string): boolean => new RegExp(`(?<!\\p{L})(?:${TEN})(?!\\p{L})`, 'iu').test(cauHoi);

export function cacChuyenHoi(cauHoi: string): MucHoi[] | null {
  if (HOI_RIENG.test(cauHoi)) return null;
  const tatCa = TAT_CA.test(cauHoi);
  if (!tatCa && !DANH_SACH.test(cauHoi)) return null;
  const goi = CHUYEN.map(([ma, t]) => ({ ma, o: cauHoi.search(new RegExp(`(?<!\\p{L})(?:${t})(?!\\p{L})`, 'iu')) }))
    .filter((x) => x.o >= 0)
    .sort((a, b) => a.o - b.o)
    .map((x) => x.ma);
  // "tổng quan công việc 2027" chỉ hỏi một chuyện, đọc kỹ chuyện ấy
  if (goi.length === 1 && !/(?<!\p{L})(?:tất cả|toàn bộ|mọi|các mặt)(?!\p{L})/iu.test(cauHoi)) return null;
  const du = tatCa ? [...goi, ...BON_CHUYEN.filter((m) => !goi.includes(m) && !(m === 'gia-dinh' && (goi.includes('nha') || goi.includes('chaMe'))))] : goi;
  return du.length > 1 ? du.slice(0, Math.max(TOI_DA, goi.length)) : null;
}

/**
 * Người ta hỏi "gia đình" thì muốn nghe trong nhà có êm không, không phải mua bán nhà đất. Cung Điền Trạch nói cả
 * hai, nên cùng một cách đọc mà câu trả lời phải là câu về người trong nhà.
 */
export const TRONG_NHA: Record<MaHan, string> = {
  'tot-ro': 'trong nhà bạn có chuyện vui, cả nhà gần nhau hơn',
  tot: 'trong nhà bạn êm hơn, có việc gì thì cả nhà cùng bàn được',
  'hai-mat': 'trong nhà bạn có việc vui mà cũng lắm thứ phải lo, tốn kém hơn thường ngày',
  'tu-lam': 'việc trong nhà phần nhiều do bạn đứng ra lo',
  'co-nguoi-giup': 'trong nhà bạn có việc thì có người đỡ cho một tay',
  'khong-dong': 'trong nhà bạn không có chuyện gì lớn',
  xau: 'trong nhà bạn dễ có tiếng ra tiếng vào',
  'xau-ro': 'trong nhà bạn dễ có chuyện phải lo, nên hỏi han người nhà nhiều hơn',
};

const CO_DOI = /(?<!\p{L})(?:vợ|chồng|người yêu|bạn trai|bạn gái|ny|bồ|người ấy|anh ấy|cô ấy|hai đứa|hôn nhân|ly hôn|ly dị|chia tay|ngoại tình)(?!\p{L})/iu;

const MOT_MINH =
  /(?<!\p{L})(?:(?:vừa|mới|đã|bị)\s+(?:\p{L}+\s+)?(?:chia tay|ly hôn|ly dị|bỏ nhau)|(?:chia tay|ly hôn|ly dị)\s+(?:rồi|xong)|độc thân|ế|chưa (?:có|lấy|cưới) (?:người yêu|vợ|chồng|bạn trai|bạn gái|ai|gia đình)|hết cô đơn)(?!\p{L})/iu;
/** Hỏi chuyện nối lại với người cũ là hỏi chuyện hai người, dù lúc này đang một mình */
const NOI_LAI = /(?<!\p{L})(?:quay lại|nối lại|hàn gắn|làm lành|người yêu cũ|chồng cũ|vợ cũ)(?!\p{L})/iu;

/**
 * Người hỏi đang có ai chưa, đọc từ cả đoạn nói chuyện, câu mới thắng câu cũ. `null` là họ chưa cho biết: đừng nói
 * như thể trong nhà đã có hai người, cũng đừng coi như họ đang một mình.
 */
export function tinhTrang(cauHoi: string, lichSu: readonly TinNhan[]): 'co-doi' | 'mot-minh' | null {
  if (NOI_LAI.test(cauHoi)) return 'co-doi';
  for (const c of [cauHoi, ...lichSu.filter((t) => t.vaiTro === 'nguoi-dung').map((t) => t.noiDung).reverse()]) {
    if (MOT_MINH.test(c)) return 'mot-minh';
    if (CO_DOI.test(c)) return 'co-doi';
  }
  return null;
}
