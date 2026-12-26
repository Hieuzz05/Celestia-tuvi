/**
 * Chữ nước ngoài lọt vào câu trả lời tiếng Việt ("chuyện này vẫn chưa settled", đo 27/12/2026).
 *
 * Tiếng Việt có số vần đóng: chữ nào không ghép được từ phụ âm đầu và vần của tiếng Việt thì là chữ lạ.
 * Dò theo khuôn âm tiết nên không cần từ điển, và chỉ là lỗi MỀM: câu được nhờ viết lại một lần, viết không
 * được thì vẫn giữ nguyên (chủ dự án 21/11/2026: lỗi chữ không làm mất câu trả lời).
 */
const AM_TIET =
  /^(?:ngh|ng|nh|ch|gh|gi|kh|ph|qu|th|tr|[bcdghklmnprstvx])?(?:(?:uye|ie|ye|oa|oe|oo|uo|ua|ue|uy|[aeiouy])(?:ch|ng|nh|[cmnpt])|ieu|yeu|oai|oay|oao|oeo|uay|uai|uoi|uou|uyu|uya|ueu|ai|ao|au|ay|eo|eu|ia|iu|oa|oe|oi|ua|ue|ui|uo|uu|uy|[aeiouy])$/;

/** Chữ mượn người Việt nói hằng ngày: không phải lỗi */
const DA_QUEN = new Set(
  (
    'ads app blog blogger bar cafe card casino club container content data deadline design email facebook fan file freelance freelancer game gas gym ' +
    'homestay hotel internet karaoke kpi laptop livestream logo logistics marketing menu offline ok okay oke online podcast protein radar resort robot ' +
    'sale sales shop ship shipper show showroom sim spa startup stress studio taxi team tiktok tour video virus visa vitamin web website yoga youtube zalo'
  ).split(' ')
);

const khongDau = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');

/** Các chữ lạ trong một câu. Chữ viết hoa (tên riêng) và chữ người hỏi đã dùng thì bỏ qua. */
export function chuLa(cau: string, cauHoi = ''): string[] {
  const quen = new Set(cauHoi.toLowerCase().match(/\p{L}+/gu) ?? []);
  const chu = cau.normalize('NFC').match(/(?<![\p{L}\d])\p{Ll}+(?![\p{L}\d])/gu) ?? [];
  return [...new Set(chu)].filter((t) => !AM_TIET.test(khongDau(t)) && !DA_QUEN.has(t) && !quen.has(t));
}
