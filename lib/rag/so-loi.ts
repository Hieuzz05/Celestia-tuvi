/**
 * SỔ LỖI CỦA CELES (CELES-127). Chủ dự án 01/01/2027: "tất cả những lỗi này phải có cách để lưu lại, và các lần luận giải sau
 * AI tránh được".
 *
 * Model không tự nhớ lỗi của lần trước. Thứ nhớ được là tệp này: mỗi lỗi chủ dự án chỉ ra là MỘT mục, có câu sai, câu đúng và
 * hàm bắt được đúng lỗi ấy. Ba chỗ dùng chung một sổ:
 *   1. lúc chạy thật, câu trả lời đi qua sổ trước khi gửi: lỗi có một cách sửa thì mã sửa luôn (`sua`), lỗi thiếu ý thì viết
 *      lại một lần (`vietLai`). Mục nào không có cách chặn thì bài kiểm đỏ: chỉ ghi lại mà vẫn gửi thì lần sau vẫn mắc;
 *   2. CI (`scripts/test-so-loi.ts`): câu sai cũ phải bị bắt, câu đúng phải qua, lời viết sẵn trên nhiều lá số không được mắc;
 *   3. máy chấm (`scripts/cham/loi-celes.ts`) đếm từng lỗi để biết lỗi nào còn hay gặp.
 *
 * Có lỗi mới thì THÊM MỤC Ở ĐÂY TRƯỚC (bài kiểm đỏ), rồi mới sửa. Không chép câu hỏi hay lá số thật của người dùng vào `sai`.
 * Lỗi cách nói không bao giờ làm mất câu trả lời: viết lại một lần mà vẫn mắc thì vẫn gửi bản ít lỗi hơn và ghi mã lỗi vào nhật ký.
 */

import { laCanCuDan, noiCanCu } from './focused/noi-can-cu';
import { timNhan } from './nhan-noi-bo';

export interface CanhLoi {
  /** Năm đang hỏi, chỉ có khi hỏi đúng một năm */
  nam?: number;
  /** Hỏi mọi mặt */
  tongQuan?: boolean;
  /** Đề có chuyện của hạn để kể */
  coHan?: boolean;
  /** Các câu về tiểu hạn, lưu niên đại vận, sao lưu có trong đề, xếp theo thứ tự nên kể */
  dauHieu?: string[];
  /** Các câu chỉ tháng thuận nhất, khó nhất trong đề, có kèm vì sao */
  cauThang?: string[];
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
  /** Lời nhắc khi viết lại, nếu `loi` có chữ không nên đưa cho model (model hay chép lại chữ của đề) */
  nhac?: string;
  /** Có đúng một cách sửa thì mã sửa luôn, khỏi gọi lại */
  sua?: (van: string, canh: CanhLoi) => string;
  bat: (van: string, canh: CanhLoi) => boolean;
}

const cauCua = (van: string) => van.split(/\n+|(?<=[.!?…])\s+/u).map((c) => c.trim()).filter(Boolean);
/** Đúng tên sao mới tính: "lưu ý" không phải sao lưu */
export const DAU_HIEU_HAN = /[Tt]iểu [Hh]ạn|[Ll]ưu [Nn]iên|(?<!\p{L})Lưu (?:Lộc Tồn|Thiên Mã|Kình Dương|Đà La|Thiên Khốc|Thiên Hư|Thái Tuế)/u;
const HOA = /[Hh][óo][aá] (?:Lộc|Quyền|Khoa|Kỵ)/u;
const HAN = { test: (van: string) => HOA.test(van) || DAU_HIEU_HAN.test(van) };
const soChuyen = (van: string) => [/công việc|chỗ làm|việc của bạn|tìm việc|cấp trên|sếp/iu, /tiền|khoản|thu nhập/iu, /người yêu|hai người|vợ|chồng|một mình|tình/iu, /cha mẹ|bố mẹ|gia đình|nhà/iu, /sức kho|mệt|ngủ|bệnh|đau|uể oải/iu].filter((re) => re.test(van)).length;
const CO_LY_DO = /(?<!\p{L})(?:vì|do|nhờ|bởi|nên)(?!\p{L})|H[óo][aá] (?:Lộc|Quyền|Khoa|Kỵ)/iu;

/** Câu chào cuối: câu hỏi lại hoặc câu nhắc Tết. Ý thêm vào phải đứng trước những câu này */
const CUOI = /(?:^|\s+)(?:[^.!?…\n]*\?|[^.!?…\n]*(?:qua Tết mới bắt đầu|Mình tính năm)[^.!?…\n]*[.!…])\s*$/u;

/** Đặt các câu của đề vào cuối bài, trước câu hỏi lại. "ở trên" mà bài chưa nhắc sao ấy thì bỏ chữ trỏ về */
function chem(van: string, cau: readonly string[]): string {
  let than = van.trimEnd();
  let cuoi = '';
  for (let m = CUOI.exec(than); m && m.index > 0; m = CUOI.exec(than)) {
    cuoi = than.slice(m.index) + cuoi;
    than = than.slice(0, m.index);
  }
  // Sao mang đúng Hoá ấy đã được kể trong bài thì câu chi tiết chỉ là kể lại
  const daKe = (c: string) => { const m = /(\p{Lu}\p{L}+ \p{Lu}\p{L}+) (?:mang )?(Hóa \p{Lu}\p{L}+)/u.exec(c); return !!m && new RegExp(`${m[1]}[^.;]{0,60}${m[2]}`, 'u').test(than); };
  const them = cau.filter((c) => DAU_HIEU_HAN.test(c) || !daKe(c)).map((c) => { const s = /^(?:Bù lại, )?[Cc]hính (\p{Lu}\p{L}+ \p{Lu}\p{L}+)|^(?:Bù lại, )?(\p{Lu}\p{L}+ \p{Lu}\p{L}+) H/u.exec(c); const sao = s?.[1] ?? s?.[2]; return sao && !than.includes(sao) ? c.replace(' ở trên', '') : c; }).join(' ');
  // Model đã nói "còn bận tâm chuyện con cái" mà quên nói vì sao: thay câu ấy bằng câu đủ, đừng để hai câu cùng ý
  if (/bận tâm/iu.test(them)) {
    const ve = (/chuyện ([^.]*?)(?:, vì| là chuyện| nữa|, (?=[^\s,]+ [^\s,]+ [^\s,]+)|[,.] Tiểu|$)/u.exec(them)?.[1] ?? '').split(/, | và |với /u).filter((x) => x.length > 3 && !/mọi năm/u.test(x));
    const nhacVe = new RegExp(`(?:^|[;,] )(?:nếu [^.;,]*? thì )?[^.;,]*(?:${ve.join('|') || '(?!)'})[^.;]*(?:phân tâm|bận lòng|chia trí|bận tâm)[^.;]*`, 'iu');
    than = suaTungCau(than, (c) => {
      if (than.indexOf(c) <= 0) return c;
      if (/bận tâm|(?:năm nay|năm này|trong năm|năm \d{4}) bạn còn (?:vướng|phải|lo)/iu.test(c)) return null;
      const gon = c.replace(nhacVe, '');
      return gon === c ? c : gon.replace(/[.!?…\s]/gu, '') ? gon : null;
    }).trimEnd();
  }
  return `${than}${than.includes('\n\n') ? '\n\n' : than.includes('\n') ? '\n' : ' '}${them}${cuoi}`;
}

const CUNG_CUA_CHU: [RegExp, string][] = [
  [/công việc/u, 'Quan Lộc'], [/tiền bạc/u, 'Tài Bạch'], [/tình cảm|tình duyên/u, 'Phu Thê'], [/sức kho[ẻe]/u, 'Tật Ách'],
  [/cha mẹ/u, 'Phụ Mẫu'], [/nhà cửa|gia đình/u, 'Điền Trạch'],
];
const ROI_VAO_VIEC = /([Hh][óo][aá] (?:Lộc|Quyền|Khoa|Kỵ)[^.;,]{0,40}?(?:rơi|chiếu|nằm|đi)[^.;,]{0,14}?(?:vào|sang|ở|tới) )((?:chuyện )?(?:công việc|tiền bạc|tình cảm|tình duyên|sức kho[ẻe]|gia đình|cha mẹ|nhà cửa))/u;

const laThangTron = (x: string, sau = '') => /(?<!\p{L})tháng \d{1,2}(?!\d)[^.]{0,25}(?:thuận|tốt|hợp|khó|trục trặc|dễ thở|xấu)[^.]{0,20} nhất/iu.test(x) && !CO_LY_DO.test(`${x} ${sau}`);
const suaTungCau = (van: string, f: (c: string, i: number, ds: string[]) => string | null) => van.split('\n').map((d) => { const ds = d.split(/(?<=[.!?…])\s+/u); return ds.map((c, i) => f(c, i, ds)).filter((c) => c !== null).join(' ') || (d.trim() ? null : ''); }).filter((d) => d !== null).join('\n').replace(/\n{3,}/g, '\n\n');
const NOI_NHAT = /nổi (?:bật )?nhất|bận tâm (?:nhiều )?nhất|đáng để ý nhất|tâm trí bạn nhất/iu;
/** Hai câu trong cùng một đoạn trùng sáu chữ liền về chuyện đời; tên sao, cung, mốc thì được nhắc lại */
const SAU_CAU_HOI = /(\s+)([^.!?…\n]*\?)((?:\s+)(?:Năm [^.!?…\n]*qua Tết mới bắt đầu|Mình tính năm)[^.!?…\n]*\.)\s*$/u;
const HAI_HOA_CUT = /(H[óo][aá] (?:Lộc|Quyền|Khoa|Kỵ) của vận(?: \d+[-–]\d+ tuổi)?) rồi (?:mang (?:thêm )?)?(H[óo][aá] (?:Lộc|Quyền|Khoa|Kỵ)),? (?!của )/u;
const HOI_DINH = /(?:, nên(?= bạn )|;) ([^.,;!?…\n]*\?)\s*$/u;
const TIEU_HAN_BO_DO = /Ngoài [^.,;]{2,40}, (nếu [^.;,]{2,30} thì )?(?:trong năm )?bạn còn bận tâm nhiều về ([^.;]{2,60}), vì t(iểu hạn[^.;]*gốc)\./u;
const MAY_DOC = /^(?:hóa|hoá|cung|năm|vận|tuổi|sao|tháng|mang|chiếu|nằm|gốc|âm|nếu|cấp|phu)$/u;
function keHaiLan(van: string): boolean {
  return van.split('\n').some((d) => {
    const thay = new Set<string>();
    return d.split(/(?<=[.!?…])\s+/u).some((c) => {
      const x = c.replace(/(?:,|Đây) là sao của[^.]*?, nên|, sao của[^.]*?, (?=mang|nên)|chuyện hay gặp là/gu, ' sao ').toLowerCase().match(/[\p{L}\d]+/gu) ?? [];
      const bo = x.flatMap((_, i) => { const n = x.slice(i, i + 6); return n.length === 6 && !n.some((w) => MAY_DOC.test(w)) ? [n.join(' ')] : []; });
      const trung = bo.some((n) => thay.has(n));
      bo.forEach((n) => thay.add(n));
      return trung;
    });
  });
}
const lapNhat = (ds: string[], i: number) => i > 0 && NOI_NHAT.test(ds[i]) && NOI_NHAT.test(ds[i - 1]);

/** "Các sách cũng ghi…", "nguồn cổ luận…": người xem lá số nói thẳng điều mình thấy, không kể mình đọc ở đâu */
const NGUON_SACH = '(?:(?:các|những|một số|nhiều) )?(?:(?:đoạn|nguồn|tài liệu) (?:sách|cổ|tham khảo|tham chiếu|tử vi)(?: cổ| tử vi)?|sách (?:cổ|xưa|tử vi)|cổ thư)';
const SACH_NOI = new RegExp(`(?<!\\p{L})(?:${NGUON_SACH}(?: về [^,.;]{2,40}?)?|(?:các|những|nhiều) sách(?: về [^,.;]{2,40}?)?)(?: cũng| đều)* (?:nói|ghi|luận|viết|cho rằng|cho biết|cho thấy|nhắc)(?: rằng| là)? (?=\\p{L})`, 'giu');
const SACH_NGHIENG = new RegExp(`(?<!\\p{L})(?:${NGUON_SACH}|các sách)(?: về ([^.;]{2,60}?))?((?: cũng| đều)* (?:nghiêng về|thiên về))`, 'giu');
const SACH_KEM = new RegExp(` và ${NGUON_SACH}(?! (?:cũng|đều|nói|ghi|luận|viết|cho|về|nghiêng|thiên))|(?<=^|[.;,!?\\n] ?)(?:theo|trong) (?:${NGUON_SACH}|(?:các )?sách)(?: về [^,.;]{2,40}?)?, ?`, 'giu');
/** "Nguồn về Vũ Khúc … cho biết", ", còn cho rằng …": cùng lỗi kể mình đọc ở đâu, nhưng chữ "sách" đã rụng */
const NGUON_TRO = /(?<!\p{L})(?:(?:các|những|một số|nhiều|đoạn) )?nguồn(?: về [^,.;]{2,40}?)?(?: cũng| đều)* (?:nói|ghi|luận|viết|cho rằng|cho biết|cho thấy|nhắc)(?: rằng| là)? (?=\p{L})|(?<=, còn )(?:cho rằng|ghi rằng|nói rằng) (?=\p{L})/giu;
/** Celes xưng "mình", không xưng "tôi" */
const XUNG_TOI = /(?<!\p{L})tôi (?=(?:đọc|thấy|nghiêng|hiểu|luận|xem|đánh giá|cho rằng|không thấy|chưa thấy)(?!\p{L}))/giu;
const CO_NHAC_SACH = (van: string) => [SACH_NOI, SACH_NGHIENG, SACH_KEM, NGUON_TRO, XUNG_TOI].some((r) => van.search(r) >= 0);
export function boNhacSach(van: string): string {
  if (!CO_NHAC_SACH(van)) return van;
  return van
    .replace(SACH_KEM, '')
    .replace(SACH_NOI, '')
    .replace(NGUON_TRO, '')
    .replace(XUNG_TOI, 'mình ')
    .replace(SACH_NGHIENG, (_, ve: string | undefined, duoi: string) => `${ve ? ve.replace(/ (?:ở|tại) cung này$/u, '').replace(/, (?=[^,]*$)/u, ' và ') : 'lá số'}${duoi}`)
    .replace(/(^|[.!?…]\s+|\n)(\p{Ll})/gu, (_, dau: string, chu: string) => dau + chu.toUpperCase());
}

export const SO_LOI: LoiDaGap[] = [
  {
    ma: 'nhac-sach',
    ngay: '2027-01-01',
    loi: 'Kể rằng sách hay nguồn cổ nói thế này, thay vì nói thẳng điều lá số cho thấy',
    sai: [
      { van: 'Tiền của bạn đủ dùng. Các sách về Tài Bạch cũng ghi Tử Vi là dấu hiệu kho tiền có nền.' },
      { van: 'Tiền bạc có nền đủ dùng; các đoạn sách về Tử Vi, Thiên Tướng ở cung này cũng nghiêng về đủ dùng, không phải dư dả vô hạn.' },
      { van: 'Nguồn sách cũng nghiêng về khả năng phát triển trong việc buôn bán.' },
      { van: 'Nguồn cổ luận Vũ Phủ ở Quan Lộc gắn với những chức vụ giữ tiền.' },
      { van: 'Đây là điều được các dấu hiệu ở phần sức khỏe và nguồn tham khảo nhắc tới.' },
      { van: 'Theo sách cổ, Thiên Phủ hợp việc giữ kho.' },
      { van: 'Các sách về cung này cũng cho rằng Thiên Phủ thiên về no đủ.' },
      { van: 'Nguồn về Vũ Khúc gặp Thiên Phủ cho biết hôn nhân thường chậm lại trước khi bền chặt.' },
      { van: 'Chuyện cưới xin cần thời gian, nên tôi đọc thành xu hướng yêu lâu rồi mới ổn định.' },
      { van: 'Bộ sao này làm mạnh các khúc quanh, còn cho rằng Tham Lang gặp Hỏa Tinh dễ tạo phú quý.' },
    ],
    dung: [
      { van: 'Bạn hợp việc quản ngân sách, viết sách hoặc làm chính sách. Nguồn tiền chính đến từ lương.' },
      { van: 'Bạn nên đọc sách ghi chép chi tiêu. Bạn hợp nghề viết sách nói về lịch sử.' },
      { van: 'Thiên Phủ ở cung Tài Bạch cho thấy bạn giữ được tiền. Nguồn thu nói chung đều đặn.' },
      { van: 'Mình đọc lá số này thấy bạn hay nghĩ "tôi phải tự làm hết".' },
    ],
    bat: CO_NHAC_SACH,
    sua: boNhacSach,
  },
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
    sua: (van) => noiCanCu(van, []),
  },
  {
    ma: 'sao-roi-vao-viec',
    ngay: '2027-01-01',
    loi: 'Nói sao "rơi vào công việc" thay vì rơi vào cung nào, người đọc không hiểu',
    sai: [{ van: 'Hữu Bật mang Hóa Khoa của vận 25-34 tuổi rơi vào công việc, nên có người chỉ cho.' }],
    dung: [{ van: 'Hữu Bật mang Hóa Khoa rơi đúng vào cung Quan Lộc là cung công việc, nên có người chỉ cho.' }],
    bat: (van) => ROI_VAO_VIEC.test(van),
    sua: (van) => van.replace(new RegExp(ROI_VAO_VIEC.source, 'gu'), (_, truoc: string, chu: string) => `${truoc}cung ${CUNG_CUA_CHU.find(([re]) => re.test(chu))![1]} (${chu.replace('chuyện ', '')})`),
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
    sua: (van, { nam }) => van.replace(/(?<!\p{L})([Nn]ăm) (?:đó|ấy)(?!\p{L})/u, `$1 ${nam}`),
  },
  {
    ma: 'hai-ten-nam',
    ngay: '2027-01-01',
    loi: 'Gọi một năm bằng hai tên liền nhau: "năm 2027 năm sau"',
    sai: [{ van: 'Tiền khó giữ. Cự Môn Hóa Kỵ của năm 2027 năm sau báo rằng phải nói qua lại nhiều lần.' }],
    dung: [{ van: 'Năm 2027, năm sau của bạn, dễ thở hơn. Thiên Cơ Hóa Khoa của năm 2027 giúp bạn.' }],
    bat: (van) => /năm \d{4} năm (?:sau|nay|tới)(?!\p{L})/iu.test(van),
    sua: (van) => van.replace(/(năm \d{4}) năm (?:sau|nay|tới)(?!\p{L})/giu, '$1'),
  },
  {
    ma: 'lac-nam',
    ngay: '2027-01-01',
    loi: 'Đang nói về một năm mà câu mở lại nói sang năm khác',
    sai: [{ van: 'Năm 2026 bạn dễ chịu nhất ở chuyện tiền. Hóa Lộc nằm ngay cung Tài Bạch.', canh: { nam: 2027 } }],
    dung: [
      { van: 'Năm 2027 bạn dễ chịu nhất ở chuyện tiền, khác hẳn năm 2026.', canh: { nam: 2027 } },
      { van: 'So với năm 2026, năm nay bạn dễ thở hơn ở chuyện tiền.', canh: { nam: 2027 } },
    ],
    vietLai: true,
    bat: (van, { nam }) => {
      const so: string[] = (cauCua(van)[0] ?? '').match(/(?<!\d)20\d{2}(?!\d)/gu) ?? [];
      return !!nam && so.length > 0 && !so.includes(String(nam)) && !/^(?:So với|Khác|Qua|Sau) /u.test(van.trim());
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
    nhac: 'Chưa kể sao nào làm nên chuyện, phải lấy chính những sao đã xem ở trên ra mà kể',
    bat: (van, { coHan, daNoi }) => !!coHan && !HAN.test(van) && !HAN.test(daNoi ?? ''),
  },
  {
    ma: 'tong-quan-mot-yeu-to',
    ngay: '2027-01-01',
    loi: 'Tổng quan năm chỉ đọc Tứ Hoá, bỏ tiểu hạn, lưu niên đại vận và sao lưu',
    sai: [{ van: 'Năm 2027 bạn dễ chịu ở tiền. Tham Lang mang Hóa Lộc chiếu sang cung Tài Bạch, nên có khoản bất ngờ.', canh: { nam: 2027, tongQuan: true, coHan: true, dauHieu: ['Tiểu hạn năm 2027 đi vào cung Tài Bạch gốc.'] } }],
    dung: [{ van: 'Năm 2027 bạn dễ chịu ở tiền. Tiểu hạn đi vào cung Tài Bạch gốc, nên đây cũng là chuyện nổi nhất năm.', canh: { nam: 2027, tongQuan: true, coHan: true, dauHieu: ['Tiểu hạn năm 2027 đi vào cung Tài Bạch gốc.'] } }],
    vietLai: true,
    // Bài sơ sài thì phải viết lại, chêm một câu vào chỉ che lỗi đi
    sua: (van, { dauHieu = [] }) => (soChuyen(van) < 3 ? van : chem(van, dauHieu.slice(0, 2))),
    bat: (van, { tongQuan, dauHieu }) => !!tongQuan && !!dauHieu?.length && !DAU_HIEU_HAN.test(van),
  },
  {
    ma: 'bo-dau-hieu-han',
    ngay: '2027-01-01',
    loi: 'Hỏi hạn một chuyện mà chỉ kể Tứ Hoá, bỏ tiểu hạn và sao lưu đã có trong đề: luận sơ sài, không xâu chuỗi',
    sai: [{ van: 'Năm 2027 công việc khá hơn. Thái Âm mang Hóa Lộc của năm rơi vào cung Quan Lộc, nên việc chạy đều. Bạn đang làm ở chỗ nào vậy?', canh: { nam: 2027, coHan: true, dauHieu: ['Thêm vào đó, Lưu Lộc Tồn đứng ngay ở cung Quan Lộc gốc, nên có lương thưởng chắc chắn.'] } }],
    dung: [{ van: 'Năm 2027 công việc khá hơn. Lưu Lộc Tồn đứng ở cung Quan Lộc, nên có lương thưởng chắc chắn. Bạn cần lưu ý giấy tờ.', canh: { nam: 2027, coHan: true, dauHieu: ['Lưu Lộc Tồn đứng ngay ở cung Quan Lộc gốc.'] } }],
    sua: (van, { dauHieu = [] }) => chem(van, dauHieu.slice(0, 3)),
    bat: (van, { tongQuan, dauHieu }) => !tongQuan && !!dauHieu?.length && !DAU_HIEU_HAN.test(van),
  },
  {
    ma: 'tong-quan-so-sai',
    ngay: '2027-01-01',
    loi: 'Hỏi tổng quan mà chỉ nói một hai chuyện',
    sai: [{ van: 'Năm 2027 bạn có người giúp đỡ. Tả Phù mang Hóa Khoa nên lúc nào cũng có người bên cạnh.', canh: { nam: 2027, tongQuan: true } }],
    dung: [{ van: 'Công việc chạy đều. Tiền có khoản bất ngờ. Hai người ít cãi nhau. Cha mẹ dễ đổi ý.', canh: { nam: 2027, tongQuan: true } }],
    vietLai: true,
    bat: (van, { tongQuan }) => !!tongQuan && soChuyen(van) < 3,
  },
  {
    ma: 'lap-mot-y',
    ngay: '2027-01-01',
    loi: 'Ý "có người giúp" nhắc đi nhắc lại, không thêm điều gì mới',
    sai: [{ van: 'Năm nay bạn có người giúp đỡ. Lúc khó luôn có người giúp. Hữu Bật nên bạn bè cũng giúp bạn. Cứ nhờ người giúp là xong.' }],
    vietLai: true,
    dung: [{ van: 'Lúc khó có người đi trước chỉ cho. Tiền thì đủ tiêu. Hai người ít cãi nhau.' }],
    bat: (van) => cauCua(van).filter((c) => /(?:có )?người (?:\p{L}+ ){0,3}(?:giúp|đỡ|chỉ cho|hỗ trợ)|giúp bạn|quý nhân/iu.test(c)).length > 3 || cauCua(van).filter((c) => /người (?:\p{L}+ ){0,2}giúp|giúp bạn/iu.test(c)).length >= 3,
  },
  {
    ma: 'ke-hai-lan',
    ngay: '2027-01-01',
    loi: 'Cùng một chuyện kể hai lần trong một đoạn, lần sau gần như chép lại lần trước',
    nhac: 'Một chuyện đang được kể hai lần. Gộp lại thành một, nói luôn sao nào sinh ra chuyện đó.',
    sai: [{ van: 'Hai người vẫn nói chuyện được, nhưng một người bạn khác giới dễ khiến hai bên cãi nhau. Tham Lang mang Hóa Kỵ của vận chiếu sang cung Phu Thê, nên một người bạn khác giới dễ làm hai người giận nhau.' }],
    dung: [{ van: 'Hai người vẫn nói chuyện được. Tham Lang mang Hóa Kỵ của vận chiếu sang cung Phu Thê, nên một người bạn khác giới dễ làm hai người giận nhau.' }],
    vietLai: true,
    bat: keHaiLan,
  },
  {
    ma: 'thang-khong-ly-do',
    ngay: '2027-01-01',
    loi: 'Gọi tên một tháng tốt hay xấu nhất mà không nói vì sao là tháng đó',
    sai: [{ van: 'Năm nay công việc vẫn đều. Tháng 7 thuận nhất.' }],
    dung: [{ van: 'Tháng 7 thuận nhất cho công việc, vì Thái Dương mang Hóa Lộc của tháng 6 âm rơi đúng vào cung Quan Lộc.' }],
    bat: (van) => { const c = cauCua(van); return c.some((x, i) => laThangTron(x, c[i + 1])); },
    sua: (van, { cauThang = [] }) => suaTungCau(van, (x, i, ds) => {
      if (!laThangTron(x, ds[i + 1])) return x;
      const so = /tháng (\d{1,2})/iu.exec(x)![1];
      return cauThang.find((c) => new RegExp(`tháng ${so}(?!\\d)`, 'iu').test(c)) ?? null;
    }),
  },
  {
    ma: 'chu-cua-may',
    ngay: '2026-12-28',
    loi: 'Chữ máy dùng để tính với nhau lọt ra lời nói: "năm nay yên", "điểm gỡ", "ở mức ngang"',
    sai: [{ van: 'Năm nay yên, công việc ở mức ngang, có điểm gỡ vào cuối năm.' }],
    vietLai: true,
    nhac: 'Có chữ khó hiểu, phải nói như nhắn cho một người bạn',
    dung: [{ van: 'Năm nay không có chuyện gì lớn, công việc vẫn như mọi năm.' }],
    bat: (van) => timNhan(van).length > 0,
  },
  {
    ma: 'noi-nhat-lap',
    ngay: '2027-01-01',
    loi: 'Hai câu liền nhau cùng nói một chuyện là chuyện nổi nhất',
    sai: [{ van: 'Năm 2032 chuyện nổi nhất là sức khoẻ. Tiểu hạn đi vào cung Tật Ách gốc, nên sức khoẻ là chuyện bạn bận tâm nhiều nhất trong năm. Nên đi khám sớm.' }],
    dung: [{ van: 'Năm 2032 bạn nên giữ sức. Tiểu hạn đi vào cung Tật Ách gốc, nên sức khoẻ là chuyện bạn bận tâm nhiều nhất trong năm.' }],
    bat: (van) => van.split('\n').some((d) => { const c = cauCua(d); return c.some((_, i) => lapNhat(c, i)); }),
    // Giữ câu có căn cứ; cả hai như nhau thì giữ câu đứng trước
    sua: (van) => suaTungCau(van, (x, i, ds) => ((lapNhat(ds, i) && (HAN.test(ds[i - 1]) || !HAN.test(x))) || (i + 1 < ds.length && lapNhat(ds, i + 1) && !HAN.test(x) && HAN.test(ds[i + 1])) ? null : x)),
  },
  {
    ma: 'sau-cau-hoi',
    ngay: '2027-01-01',
    loi: 'Hỏi lại người ta xong còn dán thêm câu nhắc Tết vào đuôi, lượt nào cũng một câu y hệt',
    sai: [{ van: 'Năm 2027 công việc khá hơn. Bạn đang làm ở đâu vậy? Năm Đinh Mùi qua Tết mới bắt đầu, từ giờ tới đó vẫn còn trong năm cũ.' }],
    dung: [{ van: 'Năm 2027, tính từ sau Tết, công việc khá hơn. Bạn đang làm ở đâu vậy?' }],
    bat: (van) => SAU_CAU_HOI.test(van),
    sua: (van) => van.replace(SAU_CAU_HOI, '$1$3$2'),
  },
  {
    ma: 'tieu-han-bo-do',
    ngay: '2027-01-01',
    loi: 'Kể tiểu hạn đi vào cung khác rồi bỏ đó, không nói nó kéo theo chuyện đang hỏi ra sao',
    sai: [{ van: 'Công việc khá hơn. Ngoài công việc, trong năm bạn còn bận tâm nhiều về sức khoẻ, vì tiểu hạn năm 2027 đi vào cung Tật Ách gốc.' }],
    dung: [{ van: 'Công việc khá hơn. Tiểu hạn năm 2027 đi vào cung Tật Ách gốc, nên bạn còn bận tâm về sức khoẻ, nhận việc gì cũng nên chừa sức.' }],
    bat: (van) => TIEU_HAN_BO_DO.test(van),
    sua: (van) => van.replace(new RegExp(TIEU_HAN_BO_DO.source, 'gu'), 'T$3, nên $1bạn còn bận tâm về $2.'),
  },
  {
    ma: 'hai-hoa-cut',
    ngay: '2027-01-01',
    loi: 'Kể một sao mang hai Hoá mà nói cụt "Cự Môn Hóa Quyền của vận rồi Hóa Kỵ", không biết Hoá sau từ đâu ra',
    sai: [{ van: 'Hai người dễ cãi nhau. Cự Môn Hóa Quyền của vận rồi Hóa Kỵ khiến bạn dễ tranh hơn thua.', canh: { nam: 2027 } }],
    dung: [{ van: 'Hai người dễ cãi nhau. Cự Môn Hóa Quyền của vận, tới năm 2027 lại mang thêm Hóa Kỵ, khiến bạn dễ tranh hơn thua.', canh: { nam: 2027 } }],
    bat: (van) => HAI_HOA_CUT.test(van),
    sua: (van, { nam }) => van.replace(new RegExp(HAI_HOA_CUT.source, 'gu'), (_, a: string, b: string) => `${a}, ${nam ? `tới năm ${nam}` : 'tới năm đang hỏi'} lại mang thêm ${b}, `),
  },
  {
    ma: 'hoi-dinh-vao-y',
    ngay: '2027-01-01',
    loi: 'Câu hỏi lại dính vào đuôi một ý bằng chữ "nên", đọc không ra là đang kể hay đang hỏi',
    sai: [{ van: 'Tiền của bạn vào đều. Cái dư dả đến chậm, nên bạn đang có khoản nào dễ tiêu mất không?' }, { van: 'Việc đã xong vẫn bị bắt giải thích lại; năm nay bạn có đang lo tiền cho ai không?' }],
    dung: [{ van: 'Cái dư dả đến chậm. Bạn đang có khoản nào dễ tiêu mất không?' }, { van: 'Bạn đang phân vân có nên đổi việc không?' }],
    bat: (van) => HOI_DINH.test(van),
    sua: (van) => van.replace(HOI_DINH, (_, c: string) => `. ${c[0].toUpperCase()}${c.slice(1)}`),
  },
];

/** Mã các lỗi cũ mà đoạn này lại mắc */
export function timLoiCu(van: string, canh: CanhLoi = {}): string[] {
  return SO_LOI.filter((l) => l.bat(van, canh)).map((l) => l.ma);
}

/** Lỗi nào có đúng một cách sửa thì sửa ngay, không gọi lại model */
export function suaLoiCu(van: string, canh: CanhLoi = {}): string {
  return SO_LOI.reduce((v, l) => (l.sua && l.bat(v, canh) ? l.sua(v, canh) : v), van);
}

export const CAN_VIET_LAI = new Set(SO_LOI.filter((l) => l.vietLai).map((l) => l.ma));
