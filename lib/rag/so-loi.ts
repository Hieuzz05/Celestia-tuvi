/**
 * SỔ LỖI CỦA CELES (CELES-127). Chủ dự án 01/01/2027: "tất cả những lỗi này phải có cách để lưu lại, và các lần luận giải sau
 * AI tránh được".
 *
 * Model không tự nhớ lỗi của lần trước. Thứ nhớ được là tệp này: mỗi lỗi chủ dự án chỉ ra là MỘT mục, có câu sai, câu đúng và
 * hàm bắt được đúng lỗi ấy. Ba chỗ dùng chung một sổ:
 *   1. lúc chạy thật, câu trả lời đi qua sổ trước khi gửi: lỗi có một cách sửa thì mã sửa luôn, lỗi thiếu ý thì viết lại một lần;
 *   2. CI (`scripts/test-so-loi.ts`): câu sai cũ phải bị bắt, câu đúng phải qua, lời viết sẵn trên nhiều lá số không được mắc;
 *   3. máy chấm (`scripts/cham/loi-celes.ts`) đếm từng lỗi để biết lỗi nào còn hay gặp.
 *
 * Có lỗi mới thì THÊM MỤC Ở ĐÂY TRƯỚC (bài kiểm đỏ), rồi mới sửa. Không chép câu hỏi hay lá số thật của người dùng vào `sai`.
 * Lỗi cách nói không bao giờ làm mất câu trả lời: viết lại một lần mà vẫn mắc thì vẫn gửi bản ít lỗi hơn và ghi mã lỗi vào nhật ký.
 */

import { laCanCuDan } from './focused/noi-can-cu';
import { timNhan } from './nhan-noi-bo';

export interface CanhLoi {
  /** Năm đang hỏi, chỉ có khi hỏi đúng một năm */
  nam?: number;
  /** Hỏi mọi mặt */
  tongQuan?: boolean;
  /** Đề có chuyện của hạn để kể */
  coHan?: boolean;
  /** Đề có tiểu hạn, lưu niên đại vận hoặc sao lưu */
  coDauHieu?: boolean;
  /** Các lượt Celes đã nói trước đó */
  daNoi?: string;
}

export interface LoiDaGap {
  ma: string;
  ngay: string;
  /** Lỗi là gì, nói như nói với người viết */
  loi: string;
  sai: { van: string; canh?: CanhLoi }[];
  dung: { van: string; canh?: CanhLoi }[];
  /** Mắc thì viết lại một lần; không có thì chỉ ghi nhật ký */
  vietLai?: boolean;
  bat: (van: string, canh: CanhLoi) => boolean;
}

const cauCua = (van: string) => van.split(/\n+|(?<=[.!?…])\s+/u).map((c) => c.trim()).filter(Boolean);
const HAN = /H[óo][aá] (?:Lộc|Quyền|Khoa|Kỵ)|tiểu hạn|lưu niên|(?<!\p{L})Lưu \p{Lu}/iu;
const CO_LY_DO = /(?<!\p{L})(?:vì|do|nhờ|bởi|nên)(?!\p{L})|H[óo][aá] (?:Lộc|Quyền|Khoa|Kỵ)/iu;

export const SO_LOI: LoiDaGap[] = [
  {
    ma: 'can-cu-dan-duoi',
    ngay: '2027-01-01',
    loi: 'Nói xong ý rồi dán tên sao vào sau, không nói vì sao sao ấy sinh ra chuyện ấy',
    sai: [
      { van: 'Tiền của bạn khá hơn. Bạn có khoản tiền bất ngờ ngoài lương, nhưng cũng dễ tiêu nhanh; Tham Lang Hóa Lộc của vận chiếu cung Tài Bạch.' },
      { van: 'Năm nay bạn có người đỡ. Đồng nghiệp thật lòng làm giúp phần khó; Hữu Bật Hóa Khoa của vận 25-34 tuổi ở cung Quan Lộc của vận cho thấy điều này.' },
      { van: 'Năm nay hơi mệt. Cha mẹ dễ đổi ý, bạn phải chạy theo giải quyết. Thiên Cơ Hóa Kỵ của vận chiếu cung Phụ Mẫu.' },
    ],
    dung: [
      { van: 'Tham Lang là sao của tiền tới bất ngờ, mang Hóa Lộc của vận chiếu sang cung Tài Bạch, nên bạn có khoản tiền ngoài lương.' },
      { van: 'Thái Âm mang Hóa Lộc nằm ngay cung Tài Bạch. Đây là sao của tích góp, nên khoản nhỏ gom lại thành khoản lớn.' },
    ],
    bat: (van) => van.split(/\n+/u).some((d) => { const c = cauCua(d); return c.some((x, i) => laCanCuDan(x, c[i + 1])); }),
  },
  {
    ma: 'sao-roi-vao-viec',
    ngay: '2027-01-01',
    loi: 'Nói sao "rơi vào công việc" thay vì rơi vào cung nào, người đọc không hiểu',
    sai: [{ van: 'Hữu Bật mang Hóa Khoa của vận 25-34 tuổi rơi vào công việc, nên có người chỉ cho.' }],
    dung: [{ van: 'Hữu Bật mang Hóa Khoa rơi đúng vào cung Quan Lộc là cung công việc, nên có người chỉ cho.' }],
    bat: (van) => /H[óo][aá] (?:Lộc|Quyền|Khoa|Kỵ)[^.;,]{0,40}(?:rơi|chiếu|nằm|đi)[^.;,]{0,14}(?:vào|sang|ở|tới) (?:chuyện )?(?:công việc|tiền bạc|tình cảm|tình duyên|sức kho[ẻe]|gia đình|cha mẹ|nhà cửa)/u.test(van),
  },
  {
    ma: 'nam-do',
    ngay: '2027-01-01',
    loi: 'Hỏi đích danh một năm mà gọi "năm đó" khi chưa nhắc tới năm ấy',
    sai: [{ van: 'Công việc khá hơn. Năm đó bạn được giao việc lớn.', canh: { nam: 2027 } }],
    dung: [{ van: 'Năm 2027 công việc khá hơn. Năm đó bạn được giao việc lớn.', canh: { nam: 2027 } }],
    bat: (van, { nam }) => {
      const c = cauCua(van);
      return !!nam && c.some((x, i) => /(?<!\p{L})năm (?:đó|ấy)(?!\p{L})/iu.test(x) && !/năm (?:\d{4}|nay|sau|tới)/iu.test(c.slice(Math.max(0, i - 2), i + 1).join(' ').replace(/năm (?:đó|ấy)/giu, '')));
    },
  },
  {
    ma: 'lac-nam',
    ngay: '2027-01-01',
    loi: 'Đang nói về một năm mà câu mở lại nói sang năm khác',
    sai: [{ van: 'Năm 2026 bạn dễ chịu nhất ở chuyện tiền. Hóa Lộc nằm ngay cung Tài Bạch.', canh: { nam: 2027 } }],
    dung: [{ van: 'Năm 2027 bạn dễ chịu nhất ở chuyện tiền, khác hẳn năm 2026.', canh: { nam: 2027 } }],
    vietLai: true,
    bat: (van, { nam }) => {
      const so: string[] = (cauCua(van)[0] ?? '').match(/(?<!\d)20\d{2}(?!\d)/gu) ?? [];
      return !!nam && so.length > 0 && !so.includes(String(nam));
    },
  },
  {
    ma: 'han-ma-khong-co-han',
    ngay: '2027-01-01',
    loi: 'Hỏi về hạn mà không chỉ ra dấu hiệu nào của hạn, chỉ nói chung chung hoặc đọc bằng sao gốc',
    sai: [{ van: 'Năm 2027 công việc ổn, có Tả Phù nên được người giúp. Bạn cứ làm tốt phần của mình.', canh: { nam: 2027, coHan: true } }],
    dung: [
      { van: 'Năm 2027 công việc khá hơn. Thái Âm mang Hóa Lộc của năm rơi đúng vào cung Quan Lộc của năm, nên việc chạy đều.', canh: { nam: 2027, coHan: true } },
      { van: 'Mình vừa nói ở trên, bạn nên chốt bằng văn bản.', canh: { nam: 2027, coHan: true, daNoi: 'Cự Môn mang Hóa Kỵ của năm 2027' } },
    ],
    vietLai: true,
    bat: (van, { coHan, daNoi }) => !!coHan && !HAN.test(van) && !HAN.test(daNoi ?? ''),
  },
  {
    ma: 'tong-quan-mot-yeu-to',
    ngay: '2027-01-01',
    loi: 'Tổng quan năm chỉ đọc Tứ Hoá, bỏ tiểu hạn, lưu niên đại vận và sao lưu',
    sai: [{ van: 'Năm 2027 bạn dễ chịu ở tiền. Tham Lang mang Hóa Lộc chiếu sang cung Tài Bạch, nên có khoản bất ngờ.', canh: { nam: 2027, tongQuan: true, coHan: true, coDauHieu: true } }],
    dung: [{ van: 'Năm 2027 bạn dễ chịu ở tiền. Tiểu hạn đi vào cung Tài Bạch gốc, nên đây cũng là chuyện nổi nhất năm.', canh: { nam: 2027, tongQuan: true, coHan: true, coDauHieu: true } }],
    vietLai: true,
    bat: (van, { tongQuan, coDauHieu }) => !!tongQuan && !!coDauHieu && !/tiểu hạn|lưu niên|(?<!\p{L})Lưu \p{Lu}/iu.test(van),
  },
  {
    ma: 'tong-quan-so-sai',
    ngay: '2027-01-01',
    loi: 'Hỏi tổng quan mà chỉ nói một hai chuyện',
    sai: [{ van: 'Năm 2027 bạn có người giúp đỡ. Tả Phù mang Hóa Khoa nên lúc nào cũng có người bên cạnh.', canh: { nam: 2027, tongQuan: true } }],
    dung: [{ van: 'Công việc chạy đều. Tiền có khoản bất ngờ. Hai người ít cãi nhau. Cha mẹ dễ đổi ý.', canh: { nam: 2027, tongQuan: true } }],
    vietLai: true,
    bat: (van, { tongQuan }) => !!tongQuan
      && [/công việc|chỗ làm|việc của bạn|tìm việc|cấp trên|sếp/iu, /tiền|khoản|thu nhập/iu, /người yêu|hai người|vợ|chồng|một mình|tình/iu, /cha mẹ|bố mẹ|gia đình|nhà/iu, /sức kho|mệt|ngủ|bệnh|đau|uể oải/iu].filter((re) => re.test(van)).length < 3,
  },
  {
    ma: 'lap-mot-y',
    ngay: '2027-01-01',
    loi: 'Ý "có người giúp" nhắc đi nhắc lại, không thêm điều gì mới',
    sai: [{ van: 'Năm nay bạn có người giúp đỡ. Lúc khó luôn có người giúp. Hữu Bật nên bạn bè cũng giúp bạn. Cứ nhờ người giúp là xong.' }],
    dung: [{ van: 'Lúc khó có người đi trước chỉ cho. Tiền thì đủ tiêu. Hai người ít cãi nhau.' }],
    bat: (van) => cauCua(van).filter((c) => /(?:có )?người (?:\p{L}+ ){0,3}(?:giúp|đỡ|chỉ cho|hỗ trợ)|giúp bạn|quý nhân/iu.test(c)).length > 3 || cauCua(van).filter((c) => /người (?:\p{L}+ ){0,2}giúp|giúp bạn/iu.test(c)).length >= 3,
  },
  {
    ma: 'thang-khong-ly-do',
    ngay: '2027-01-01',
    loi: 'Gọi tên một tháng tốt hay xấu nhất mà không nói vì sao là tháng đó',
    sai: [{ van: 'Năm nay công việc vẫn đều. Tháng 7 thuận nhất.' }],
    dung: [{ van: 'Tháng 7 thuận nhất cho công việc, vì Thái Dương mang Hóa Lộc của tháng 6 âm rơi đúng vào cung Quan Lộc.' }],
    bat: (van) => { const c = cauCua(van); return c.some((x, i) => /(?<!\p{L})tháng \d{1,2}(?!\d)[^.]{0,25}(?:thuận|tốt|hợp|khó|trục trặc|dễ thở|xấu)[^.]{0,20} nhất/iu.test(x) && !CO_LY_DO.test(`${x} ${c[i + 1] ?? ''}`)); },
  },
  {
    ma: 'chu-cua-may',
    ngay: '2026-12-28',
    loi: 'Chữ máy dùng để tính với nhau lọt ra lời nói: "năm nay yên", "điểm gỡ", "ở mức ngang"',
    sai: [{ van: 'Năm nay yên, công việc ở mức ngang, có điểm gỡ vào cuối năm.' }],
    dung: [{ van: 'Năm nay không có chuyện gì lớn, công việc vẫn như mọi năm.' }],
    bat: (van) => timNhan(van).length > 0,
  },
];

/** Mã các lỗi cũ mà đoạn này lại mắc */
export function timLoiCu(van: string, canh: CanhLoi = {}): string[] {
  return SO_LOI.filter((l) => l.bat(van, canh)).map((l) => l.ma);
}

export const CAN_VIET_LAI = new Set(SO_LOI.filter((l) => l.vietLai).map((l) => l.ma));
