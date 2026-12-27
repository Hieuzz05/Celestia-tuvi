/** CEL-200: kiểm lời lớp hạn. Thuần; chỉ nhận bảng sự thật đã hiện trong prompt. */
import type { LaSo } from '@/lib/tuvi/ansao';
import { TU_HOA } from '@/lib/tuvi/constants';
import { lopHan, type HoaHan } from '@/lib/tuvi/tu-hoa-han';
import type { DuKienLaSo } from './boi-canh-la-so';
import { CUM_TIENG_LONG_CAM } from './chuan-ngon-ngu';
import { AN_DU_CAM } from './dau-an';
import { khoaTen, quetTen } from './focused/quet-ten';

export const PHIEN_BAN_VALIDATOR_LOP_HAN = '2026.12.6';
const chuan = (s: string) => s.normalize('NFC').toLowerCase().replaceAll('hoá', 'hóa');
const thoat = (s: string) => [...s].map((c) => '.*+?^${}()|[]'.includes(c) || c.charCodeAt(0) === 92 ? String.fromCharCode(92) + c : c).join('');
/** Lời kể về kho / tài liệu: model tự thuật tình trạng kho thay vì nói chuyện lá số (celes-domain P4, 13/12). */
const CUM_KHO = ['kho chưa có', 'không có tài liệu', 'không có nguồn', 'chưa có căn cứ trong kho'];
const cumCam = [...CUM_TIENG_LONG_CAM, 'chiếc xe', 'con đường', 'mặt đường', 'đường xấu', 'đường tốt', 'xe tốt', 'xe xấu', 'xe vững', 'xe yếu', 'chồng lớp', 'lớp nền', 'nền sẵn', 'lớp hạn', 'tín hiệu', 'lực cản', ...CUM_KHO];
/** "không có nguồn thu / nguồn vốn" là chuyện tiền bạc của người hỏi, không phải lời kể về kho. */
const mauCum = (c: string) => thoat(c)
  + (c.endsWith('nguồn') ? '(?!\\s+(?:thu|tiền|vốn|lực|hàng|khách|sống|lợi|cung|nước|điện|tin|nhân)(?![\\p{L}\\p{M}]))' : '');
const mauCam = (ds: readonly string[]) => new RegExp(`(?<![\\p{L}\\p{M}])(?:${ds.map(mauCum).join('|')})(?![\\p{L}\\p{M}])`, 'iu');
const CAM = mauCam(cumCam);
const KHO_RE = mauCam(CUM_KHO);
/**
 * "nền tảng" là từ thường, không phải ẩn dụ "nền": doiTenCung tự viết Điền Trạch thành
 * "phần chỗ ở và nền tảng" (sua-chua.ts), nên câu nhà cửa nào cũng dính. Đo 31/10.
 * "nhịp tim / nhịp thở / nhịp độ / nhịp nhàng" cũng là từ thường, không phải ẩn dụ "nhịp" (celes-domain P6, 13/12).
 */
const AN_DU_LOP_HAN = new RegExp(
  AN_DU_CAM.source.replace('nền|', 'nền(?!\\s+tảng)|').replace('nhịp|', 'nhịp(?!\\s+(?:tim|thở|độ|nhàng)(?![\\p{L}\\p{M}]))|'),
  AN_DU_CAM.flags,
);
/**
 * Danh sách chữ cấm IN RA CHO MODEL — dựng từ đúng hai mẫu mà máy soát dùng (CAM, AN_DU_LOP_HAN), để
 * lời dặn và bộ lọc không bao giờ lệch nhau (CELES-95, 21/11: lời dặn Focused không liệt kê gì, model
 * dùng "nhịp" rồi bị chặn). Thêm chữ vào `cumCam` / `AN_DU_CAM` là lời dặn tự có theo.
 */
export const CHU_CAM_LOP_HAN: readonly string[] = [
  ...cumCam,
  ...(AN_DU_CAM.source.match(/\(\?:([^)]*)\)/)?.[1].split('|') ?? []).map((c) => (c === 'nền' ? 'nền (trừ nền tảng)' : c)),
];
export function loiChuLopHan(van: string): string | null {
  return van.match(CAM)?.[0] ?? van.match(AN_DU_LOP_HAN)?.[0] ?? null;
}
/**
 * Câu CHỈ kể về kho / tài liệu ("Kho chưa có căn cứ cho phần này."), không nêu sao hay cung nào: không phải lời
 * luận nên bỏ được, kể cả khi có chữ rào. Câu vừa nêu dữ kiện vừa nhắc kho thì theo luật chữ cấm như thường.
 */
export function laCauKho(cau: string): boolean {
  if (!KHO_RE.test(cau) || quetTen(cau).length) return false;
  const chu = chuan(cau);
  return !TEN_CUNG.some((c) => new RegExp(`(?<![\\p{L}\\p{M}])${chuan(c)}(?![\\p{L}\\p{M}])`, 'u').test(chu));
}
/**
 * MỌI cụm cấm trong văn, không trùng. CELES-92 (20/11): báo mỗi cụm đầu tiên thì lượt viết lại bỏ
 * "nhịp" xong vẫn dính "nền", lượt hai trượt và cả lượt chat hỏng.
 */
export function cacChuLopHan(van: string): string[] {
  const ra = new Map<string, string>();
  for (const re of [CAM, AN_DU_LOP_HAN]) {
    for (const m of van.matchAll(new RegExp(re.source, re.flags + 'g'))) if (!ra.has(m[0].toLowerCase())) ra.set(m[0].toLowerCase(), m[0]);
  }
  return [...ra.values()];
}

/** Q-nguon: thu hẹp kết luận, không tự thuật tình trạng kho. Đường tắt giữ nguyên. */
export function chuNguonLopHan(s: string, bat = false): string {
  if (!bat) return s;
  return s
    .replaceAll('(Không có nguồn nào trong kho tri thức khớp với câu hỏi này.)', '(Chỉ nhận định trong phạm vi dữ kiện lá số đã xác nhận.)')
    .replaceAll('hãy nói thẳng là chưa đủ căn cứ và thu hẹp kết luận lại', 'hãy thu hẹp kết luận và nói với mức chắc chắn tương ứng; không nói về việc thiếu tài liệu hay nguồn')
    .replace(/LƯU Ý: không có nguồn tham chiếu nào[^\n]*/gu, 'Chỉ mô tả điều dữ kiện lá số xác nhận; thu hẹp nhận định, không tự bổ sung học thuyết và không kể về kho hay tài liệu.')
    .replace(/Không có nguồn tham chiếu[^\n]*/gu, 'Chỉ nói trong phạm vi dữ kiện xác nhận, với mức chắc chắn vừa phải; không tự bổ sung học thuyết.');
}

export interface HoaTrongPrompt extends HoaHan {
  nam: number;
  ma: string;
  cuaSo: string[];
  /** Hoá đại vận: khoảng tuổi của đại vận ấy ("45-54"), đọc từ chính dữ kiện */
  tuoi?: string;
}
/** "đại vận 45–54 tuổi" thành "45-54" */
const khoangTuoi = (s: string) => {
  const m = /(?<!\d)(\d{1,3})\s*[–—-]\s*(\d{1,3})\s*tuổi/u.exec(s);
  return m ? `${m[1]}-${m[2]}` : undefined;
};
export interface BangHoaLoi {
  hoa: HoaTrongPrompt[];
  nam: number[];
  cuaSo: Record<string, string[]>;
  /** Tên cung → chi (Tý = 0) của lá số, để kiểm quan hệ xung / chiếu / giáp giữa hai cung (celes-domain P2, 13/12). */
  cungChi?: Record<string, number>;
}
/** Không lấy d.sao làm bằng chứng: cặp phải xuất hiện nguyên văn trong noiDung. */
export function bangHoaChoLoi(laSo: LaSo, duKien: readonly DuKienLaSo[], nam: number[], cuaSo: Record<string, string[]> = {}): BangHoaLoi {
  const hoa: HoaTrongPrompt[] = [];
  for (const n of new Set(nam)) {
    const b = lopHan(laSo, n);
    const tuoi = laSo.cungs.find((c) => c.chiIndex === b.daiVan)?.daiVan;
    for (const [loai, ds] of [['tu-hoa-goc', b.tuHoaGoc], ['quan-he', b.tuHoaGoc], ['luu-tu-hoa', b.luuTuHoa], ['tu-hoa-dai-van', b.tuHoaDaiVan]] as const) {
      const laGoc = loai === 'tu-hoa-goc' || loai === 'quan-he';
      for (const d of duKien.filter((x) => x.loai === loai)) {
        // Lượt hỏi nhiều năm không ghi "tại năm …" cho tứ hoá của đại vận: nhận theo khoảng tuổi (CEL-200 #18)
        const theoTuoi = loai === 'tu-hoa-dai-van' && !!tuoi && !/ năm \d{4}:/.test(d.noiDung) && d.noiDung.startsWith(`Đại vận ${tuoi.tuTuoi}–${tuoi.denTuoi} tuổi `);
        if (!laGoc && !theoTuoi && !d.noiDung.startsWith(`Năm ${n} `) && !d.noiDung.includes(`năm ${n}:`)) continue;
        for (const h of ds) {
          // Câu quan hệ sao gốc (CEL-200 #17) nêu hoá theo dạng "Văn Xương có Hóa Khoa gốc (cung Quan Lộc)"
          const cap = loai === 'quan-he' ? `${h.sao} có ${h.hoa} gốc (cung ${h.tenCung})` : `${h.hoa} vào ${h.sao} (cung ${h.tenCung})`;
          if (!chuan(d.noiDung).includes(chuan(cap))) continue;
          hoa.push({
            ...h, nam: n, ma: d.id, cuaSo: Object.keys(cuaSo).filter((w) => laGoc || cuaSo[w].includes(d.id)),
            ...(loai === 'tu-hoa-dai-van' ? { tuoi: khoangTuoi(d.noiDung) } : {}),
          });
        }
      }
    }
  }
  return { hoa, nam: [...new Set(nam)], cuaSo, cungChi: Object.fromEntries(laSo.cungs.map((c) => [c.tenCung, c.chiIndex])) };
}

const HOA_RE = /(?<![\p{L}\p{M}])(?:lưu\s+)?hóa\s+(?:lộc|quyền|khoa|kỵ)(?![\p{L}\p{M}])/giu;
const TEN_CUNG = ['Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Điền Trạch', 'Quan Lộc', 'Nô Bộc', 'Thiên Di', 'Tật Ách', 'Tài Bạch', 'Tử Tức', 'Phu Thê', 'Huynh Đệ'];
/**
 * Ranh giới vế giữa HAI hoá trong cùng câu (CELES-111, 13/12): mỗi hoá chỉ lấy cung / năm / lớp ở vế của
 * chính nó. Trước đó hoá sau mượn cung của vế trước: "Lưu Hóa Lộc vào Thiên Đồng ở Thiên Di, còn lưu Hóa Kỵ
 * vào Liêm Trinh ở Điền Trạch" bị chặn vì Hóa Kỵ "ở cả Thiên Di". Lấy ranh CUỐI giữa hai hoá: cung của hoá
 * trước hay đứng sau tên sao của nó. Không cắt ở "(": "(cung Điền Trạch)" là của hoá đứng trước nó.
 */
const RANH_VE = /[,:]|\s[–—-]\s|(?<![\p{L}\p{M}])(?:còn|và|nhưng|trong khi|đồng thời|riêng)(?![\p{L}\p{M}])/gu;
/**
 * Vế hệ quả sau hoá ("…ở Điền Trạch, nên việc ở Quan Lộc chậm lại"): cung / năm / lớp trong đó là chuyện đời
 * bị ảnh hưởng, không phải chỗ hoá đứng (CELES-111). KHÔNG cắt ở "nhưng", ", tại", ", ở": "vào X nhưng nằm
 * ở cung Mệnh" vẫn là lời về chỗ hoá đứng.
 */
const VE_HE_QUA = /,\s*(?:nên|khiến|còn|trong khi|vì vậy|do đó|từ đó|nhờ đó)(?![\p{L}\p{M}])|\s(?:nên|khiến|làm cho)\s/u;
const docLop = (s: string): HoaHan['nguon'] | undefined =>
  /đại vận|major period|decade/u.test(s) ? 'dai-van'
  : /(?:lá số )?gốc|năm sinh|natal|birth/u.test(s) ? 'goc'
  : /lưu niên|annual|yearly|(?:của|theo|thuộc)\s+(?:can\s+)?năm/u.test(s) ? 'nam' : undefined;
/** "Hóa Kỵ năm 2026 vào…", "Hóa Kỵ (năm nay)": năm đứng SÁT hoá là gọi hoá của năm, không phải hoá gốc hay đại vận. */
const NAM_SAT = /^\s*\(?\s*(?:(?:của|trong)\s+)?năm\s+(?:nay|sau|tới|\d{4})(?![\p{L}\p{M}\d])/u;
/** "từ năm âm 2019 đến hết 2028", "2019–2028" */
const KHOANG_NAM = /(?<!\d)((?:19|20)\d{2})\s*(?:[–—-]|(?:đến|tới)(?:\s+(?:hết|năm|âm|cuối|đầu))*)\s*((?:19|20)\d{2})(?!\d)/gu;
/**
 * Năm nêu trong câu. Khoảng năm của cả đại vận ("từ 2019 đến hết 2028") là các năm ĐANG ĐỌC nằm trong khoảng ấy, không
 * phải riêng năm đầu và năm cuối: đọc theo hai đầu thì câu đúng nào nhắc quãng mười năm cũng bị chặn (đo 27/12).
 */
const docNam = (s: string, dangDoc: readonly number[] = []) => {
  const trong: number[] = [];
  const con = s.replace(KHOANG_NAM, (cum: string, a: string, b: string) => {
    const ds = dangDoc.filter((n) => n >= +a && n <= +b);
    if (!ds.length) return cum;
    trong.push(...ds);
    return ' ';
  });
  return [...new Set([...trong, ...[...con.matchAll(/(?<!\d)(?:19|20)\d{2}(?!\d)/gu)].map((x) => +x[0])])];
};
/**
 * "Thái Dương vốn có Hóa Lộc gốc, năm nay nhận thêm Hóa Kỵ": vế sau không nhắc lại sao, chữ "thêm" cho biết vẫn là
 * sao của hoá liền trước, còn lớp thì khác lớp ấy (CELES-104). Trả lớp đọc được ở vế, không mượn lớp của hoá trước.
 */
const NHAN_THEM = /(?<![\p{L}\p{M}])(?:có|mang|nhận|được|gặp)\s+thêm\s+$/u;
const lopNhanThem = (s: string): HoaHan['nguon'] | undefined =>
  docLop(s) ?? (/mười năm (?:này|nay)/u.test(s) ? 'dai-van' : /năm (?:này|nay|ấy|đó|sau|tới|\d{4})/u.test(s) ? 'nam' : undefined);
const catHeQua = (s: string) => s.slice(0, VE_HE_QUA.exec(s)?.index ?? s.length);
const laSao = (s: string) => quetTen(s).filter((t) => t.loai === 'sao' && !t.ten.startsWith('Hóa '));
/** Như laSao, thêm sao lưu của năm và Tuần, Triệt: không nhận hoá, nhưng có cung đứng riêng trong câu. */
const coChoDung = (s: string) => quetTen(s).filter((t) => (t.loai === 'sao' || t.loai === 'luu' || t.loai === 'tuan-triet') && !t.ten.startsWith('Hóa '));
/**
 * Quan hệ giữa hai cung (celes-domain P2, 13/12). Cung nêu qua quan hệ ("…ở Phu Thê, xung chiếu Quan Lộc") là cung
 * KHÁC chỗ hoá đứng: không được lấy làm cung của hoá, mà phải đúng quan hệ ấy với cung sao đứng.
 * Loại từ thường: "xung đột", "xung quanh", "giáp Tết", "giáp ranh", "năm xung", "tuổi xung", "đối chiếu", "soi chiếu".
 */
const QUAN_HE = /(?<![\p{L}\p{M}])(?<!(?:đối|tham|soi|phản|năm|can|tuổi|sinh|người)\s+)(?:xung chiếu|(?:tam )?hợp chiếu|chiếu|xung(?!\s+(?:đột|quanh|phong|kích|khắc|lực|yếu))|giáp(?!\s+(?:tý|sửu|dần|mão|mẹo|thìn|tỵ|tị|ngọ|mùi|thân|dậu|tuất|hợi|tết|mặt|ranh|năm))|tam hợp|tam phương|nhị hợp|lục hợp|đối cung)(?![\p{L}\p{M}])/gu;
/** Chữ đệm giữa quan hệ và tên cung ("chiếu thẳng sang cung Quan Lộc"), và chữ nối giữa hai cung cùng chịu một quan hệ. */
const DEM_QH = /^(?:\s+(?:là|với|sang|tới|đến|lên|vào|qua|về|cả|thẳng|hai|ba|các|cung)(?![\p{L}\p{M}]))*\s*/u;
const NOI_QH = /^\s*(?:,|(?:và|với|cùng)(?![\p{L}\p{M}]))\s*(?:cung\s+)?/u;
/** "Quan Lộc BỊ lưu Hóa Kỵ ở Phu Thê xung chiếu": cung đứng trước là cung chịu quan hệ, không phải chỗ hoá đứng. */
const BI_DONG = /(?<![\p{L}\p{M}])(?:bị|chịu|được|nhận)(?![\p{L}\p{M}])/u;

/**
 * Tách cung trong một đoạn thành `loc` (cung nêu thẳng, là chỗ hoá đứng) và `dich` (cung nêu qua quan hệ).
 * `treo`: quan hệ viết ra mà không có cung nào theo sau ("…ở Phu Thê xung chiếu").
 */
function tachQuanHe(s: string): { loc: string[]; dich: { cung: string; qh: string }[]; treo: string | null } {
  const dich: { cung: string; qh: string }[] = [];
  const buoc = new Set<number>(); // vị trí tên cung đã thuộc về một quan hệ
  let treo: string | null = null;
  for (const q of s.matchAll(QUAN_HE)) {
    let vt = q.index! + q[0].length;
    let co = false;
    for (;;) {
      vt += DEM_QH.exec(s.slice(vt))![0].length;
      const c = TEN_CUNG.find((t) => s.startsWith(chuan(t), vt) && !/[\p{L}\p{M}]/u.test(s[vt + chuan(t).length] ?? ''));
      if (!c) break;
      dich.push({ cung: c, qh: q[0] });
      buoc.add(vt);
      co = true;
      vt += chuan(c).length;
      const noi = NOI_QH.exec(s.slice(vt));
      if (!noi) break;
      vt += noi[0].length;
    }
    if (!co) treo ??= q[0];
  }
  const loc = TEN_CUNG.filter((c) => [...s.matchAll(new RegExp(`(?<![\\p{L}\\p{M}])${chuan(c)}(?![\\p{L}\\p{M}])`, 'gu'))]
    .some((x) => !buoc.has(x.index!)));
  return { loc, dich, treo };
}

/**
 * Cung chi `b` có đứng đúng quan hệ `qh` với cung chi `a` (chỗ sao nhận hoá) không. "xung", "xung chiếu", "đối cung"
 * giữ chặt cung đối. "chiếu" trơn nhận cả chính cung ấy: model hay viết "chiếu vào" cho cung hoá đứng, câu đó
 * không sai về cung chịu hoá.
 */
function dungQuanHe(qh: string, a: number, b: number): boolean {
  const d = (b - a + 12) % 12;
  if (/^(?:xung|xung chiếu|đối cung)$/u.test(qh)) return d === 6;
  if (/hợp chiếu$|^tam hợp$/u.test(qh)) return d === 4 || d === 8;
  if (qh === 'chiếu' || qh === 'tam phương') return [0, 4, 6, 8].includes(d);
  if (qh === 'giáp') return d === 1 || d === 11;
  if (qh === 'nhị hợp' || qh === 'lục hợp') return (a + b) % 12 === 1;
  return true;
}

/** Cung viết ngay sau tên sao: "Linh Tinh (cung Phu Thê)", "Linh Tinh ở Phu Thê", "Linh Tinh đứng bên cung Phu Thê". */
const SAU_SAO = /^\s*(?:\(\s*(?:cung\s+)?|(?:(?:nằm|đứng|ngồi|đóng)\s+)?(?:ở|tại|bên|trong)\s+(?:cung\s+)?)/u;
/** Giữa hai tên sao chỉ có chữ nối thì hai sao chung một cung: "Liêm Trinh cùng Thiên Tướng ở Quan Lộc". */
const CHI_NOI = /^(?:[\s,]|(?<![\p{L}\p{M}])(?:và|cùng|với|gặp|hội|kèm|đi|đứng|đồng|cung|sao|có|cả|thêm|gốc|vào|nhập)(?![\p{L}\p{M}]))*$/u;

/**
 * Bỏ cung của SAO KHÁC khỏi đoạn trước khi tìm cung của hoá (CEL-200 #17, 26/12). "Văn Xương có Hóa Khoa gốc ở
 * Quan Lộc kìm bớt Linh Tinh ở Phu Thê" là hai sao hai cung; trước đó Phu Thê bị tính là chỗ Hóa Khoa đứng và
 * câu đúng bị chặn. Sao khác nối thẳng vào sao nhận hoá bằng chữ nối thì vẫn chung cung, vẫn tính như cũ.
 * Sao lưu của năm cũng là sao khác: "Hóa Lộc của năm 2026 vào Thiên Đồng ở Điền Trạch và Lưu Lộc Tồn ở Quan Lộc"
 * đúng cả hai vế mà bị chặn, mất trắng câu trả lời "năm nay của tôi thế nào" (đo 26/12, CELES-102).
 * `sauHoa`: đoạn này đứng sau hoá (true) hay đứng trước hoá (false). `caNoiLien`: bỏ cả sao nối liền, dùng khi
 * đoạn là vế của một hoá khác.
 */
function boCungSaoKhac(s: string, saoHoa: string | null, sauHoa: boolean, caNoiLien = false): string {
  let ra = s;
  const xoa = (a: number, b: number) => { ra = ra.slice(0, a) + ' '.repeat(b - a) + ra.slice(b); };
  for (const v of saoCungRieng(s, saoHoa, sauHoa, caNoiLien)) {
    // "xung chiếu Thái Dương ở Quan Lộc": Quan Lộc là cung CHỊU quan hệ, giữ lại cho phần kiểm quan hệ
    if ([...s.slice(0, v.dau).matchAll(QUAN_HE)].some((q) => !s.slice(q.index! + q[0].length, v.dau).trim())) xoa(v.dau, v.tu);
    else xoa(v.tu, v.het);
  }
  return ra;
}

/** Sao có thể nhận tứ hoá ở ít nhất một can. Lộc Tồn, Kình Dương, Thiên Phủ… không bao giờ nhận hoá. */
const SAO_NHAN_HOA = new Set(TU_HOA.flat().map(khoaTen));

/** Vị trí từng tên sao trong đoạn, theo thứ tự đứng; "lộc tồn" nằm trong "lưu lộc tồn" không tính riêng. */
function viTriSao(s: string): { ten: string; dau: number; het: number }[] {
  const cho = [...new Set(coChoDung(s).map((t) => khoaTen(t.ten)))]
    .flatMap((t) => [...s.matchAll(new RegExp(`(?<![\\p{L}\\p{M}])${thoat(t)}(?![\\p{L}\\p{M}])`, 'gu'))]
      .map((m) => ({ ten: t, dau: m.index!, het: m.index! + t.length })));
  return cho.filter((a) => !cho.some((b) => b !== a && b.dau <= a.dau && b.het >= a.het)).sort((a, b) => a.dau - b.dau);
}
const cungTai = (s: string, tu: number) =>
  TEN_CUNG.find((c) => s.startsWith(chuan(c), tu) && !/[\p{L}\p{M}]/u.test(s[tu + chuan(c).length] ?? ''));

/** Động từ nối sao với hoá đứng sau nó: "có", "cũng mang", "được thêm". */
const CO_HOA = /\s*,?\s*(?:(?:cũng|vẫn|lại|đều|còn|đang|vừa)\s+)?(?:có|mang|nhận|kèm|được)\s+(?:thêm\s+)?(?:cả\s+)?$/u;
/** Miếu hãm viết sát tên sao, đứng trước chỗ đứng: "Thiên Đồng hãm địa ở cung Điền Trạch". */
const MIEU_HAM = /^\s*,?\s*\(?\s*(?:(?:đứng\s+chỗ|ở\s+thế)\s+)?(?:miếu|vượng|đắc|hãm|bình)(?:\s+(?:địa|vượng|hòa))?\s*\)?/u;
const CHO_DUNG = /^\s*,?\s*(?:\(\s*(?:cung\s+)?|(?:(?:nằm|đứng|ngồi|đóng)\s+)?(?:ở|tại|bên|trong)\s+(?:cung\s+)?)/u;
/** Cung viết ngay sau vị trí `tu` (cho chen miếu hãm và dấu phẩy); không có thì null. */
function cungNgaySau(s: string, tu: number): string | null {
  const sau = s.slice(tu);
  const ham = MIEU_HAM.exec(sau)?.[0].length ?? 0;
  const noi = CHO_DUNG.exec(sau.slice(ham));
  return noi ? cungTai(s, tu + ham + noi[0].length) ?? null : null;
}

/**
 * Sao đứng trước và "có / mang / nhận" hoá, kể cả khi chen chỗ đứng: "Thái Âm ở cung Tật Ách có Hóa Lộc gốc,
 * còn Thiên Đồng ở cung Điền Trạch có Hóa Quyền gốc". Đây là lối viết tự nhiên nhất khi nhắc hai hoá; trước 26/12
 * hoá thứ nhất bị gắn sang sao của hoá thứ hai, câu đúng dữ kiện bị chặn (quét 678 câu đúng: chặn cả 678).
 */
function saoCoHoa(truoc: string): { ten: string; cung: string | null } | null {
  const dt = CO_HOA.exec(truoc);
  const s = dt && truoc.slice(0, dt.index);
  const v = s ? viTriSao(s).at(-1) : undefined;
  if (!s || !v) return null;
  const cung = cungNgaySau(s, v.het);
  let giua = s.slice(v.het);
  if (cung) giua = giua.replace(chuan(cung), ' ').replace(/^\s*,/u, ' ');
  if (giua.search(RANH_VE) >= 0) return null; // search không đụng lastIndex của biểu thức có cờ g
  // Nhiều sao nối nhau cùng ngồi một cung ("Thái Âm và Thiên Cơ ở cung Tật Ách có Hóa Lộc"): câu nói về cả cung,
  // để saoTheoCung chọn đúng sao nhận hoá.
  const kia = viTriSao(s).at(-2);
  if (cung && kia && CHI_NOI.test(s.slice(kia.het, v.dau))) return null;
  return { ten: v.ten, cung };
}

/** Tên lớp viết ngay sau hoá: "gốc", "của năm 2026", "(đại vận 25–34 tuổi)". */
const LOP_SAU = /^\s*\(?\s*(?:(?:của|trong)\s+)?(?:đại vận|lưu niên|năm sinh|năm(?:\s+(?:nay|sau|tới|\d{4}))?|(?:lá số\s+)?gốc)\s*\)?(?:\s*\(?\s*(?:từ\s+)?(?:tuổi\s+)?\d{1,3}\s*(?:[–—-]|đến)\s*\d{1,3}(?:\s*tuổi)?\s*\)?)?/u;
/**
 * Cung viết ngay trước sao hay hoá: "cung Tật Ách có [Thái Âm]", "ở cung Tật Ách, [Thái Âm]". `quaPhay` = false: chỉ
 * nhận cung nối liền. "Ở Quan Lộc, lưu Hóa Kỵ vào Liêm Trinh (cung Điền Trạch)" đã ghi chỗ đứng ngay sau sao, nên
 * Quan Lộc đầu câu là chuyện đang bàn.
 */
function cungNgayTruoc(s: string, quaPhay: boolean): string | null {
  const c = TEN_CUNG.find((t) => new RegExp(`(?<![\\p{L}\\p{M}])${chuan(t)}${quaPhay ? '(?:\\s*[,:])?' : ''}\\s*(?:(?:thì|cũng|lại|vẫn|đang)\\s+)?(?:(?:có|gồm|nhận|mang|được|chứa)\\s+)?(?:thêm\\s+)?(?:sao\\s+)?$`, 'u').test(s));
  return c && tachQuanHe(s).loc.includes(c) ? c : null;
}

/** Sao khác (không phải sao nhận hoá) viết kèm cung đứng của chính nó, trừ sao nối thẳng vào sao nhận hoá. */
function saoCungRieng(s: string, saoHoa: string | null, sauHoa: boolean, caNoiLien = false): { ten: string; dau: number; tu: number; het: number }[] {
  const H = saoHoa && khoaTen(saoHoa);
  const ten = [...coChoDung(s).map((t) => khoaTen(t.ten)), 'tuần', 'triệt'];
  const cho = ten.flatMap((t) => [...s.matchAll(new RegExp(`(?<![\\p{L}\\p{M}])${thoat(t)}(?![\\p{L}\\p{M}])`, 'gu'))]
    .map((m) => ({ ten: t, dau: m.index!, het: m.index! + t.length })));
  const ra: { ten: string; dau: number; tu: number; het: number }[] = [];
  for (const v of cho.filter((x) => x.ten !== H)) {
    const noi = SAU_SAO.exec(s.slice(v.het));
    if (!noi) continue;
    const tu = v.het + noi[0].length;
    const cung = TEN_CUNG.find((c) => s.startsWith(chuan(c), tu) && !/[\p{L}\p{M}]/u.test(s[tu + chuan(c).length] ?? ''));
    if (!cung) continue;
    const het = tu + chuan(cung).length;
    const giua = sauHoa
      ? s.slice(cho.filter((x) => x.ten === H && x.het <= v.dau).at(-1)?.het ?? 0, v.dau)
      : s.slice(het, cho.find((x) => x.ten === H && x.dau >= het)?.dau ?? s.length);
    if (!caNoiLien && CHI_NOI.test(ten.reduce((a, t) => a.replaceAll(t, ' '), giua))) continue;
    ra.push({ ten: v.ten, dau: v.dau, tu, het });
  }
  return ra;
}

/**
 * Đọc từng hoá trong MỘT câu (đã chuẩn hoá): gắn sao nào, lớp nào viết ra, cung / năm nào kèm theo.
 * Cung / năm / lớp lấy ở vế RIÊNG của hoá (phần dẫn sau ranh vế + phần đuôi đã cắt vế hệ quả); vế riêng
 * không nêu thì mới dùng phần đầu câu (trước hoá thứ nhất): "Ở Quan Lộc, lưu Hóa Kỵ vào Liêm Trinh" vẫn là
 * lời "Hóa Kỵ ở Quan Lộc". Năm thì mang sang hoá sau trong câu ("Năm 2026 lưu Hóa Lộc…, còn lưu Hóa Kỵ…").
 * Cung tách hai loại: `cung` là chỗ hoá đứng, `dich` là cung nêu qua quan hệ xung / chiếu / giáp (tachQuanHe).
 */
function docHoa(cau: string, dangDoc: readonly number[] = []) {
  const ds = [...cau.matchAll(HOA_RE)];
  // ranh[i]: ranh vế cuối nằm giữa hoá i-1 và hoá i
  const ranh = ds.map((m, i) => {
    if (!i) return null;
    const tu = ds[i - 1].index! + ds[i - 1][0].length;
    const cuoi = [...cau.slice(tu, m.index!).matchAll(RANH_VE)].at(-1);
    return cuoi ? { dau: tu + cuoi.index!, het: tu + cuoi.index! + cuoi[0].length } : null;
  });
  const dauCau = ds.length ? cau.slice(0, ds[0].index!) : '';
  const lopDau = docLop(dauCau);
  const qhDau = tachQuanHe(dauCau);
  let namGan = docNam(dauCau, dangDoc);
  let lopKeThua: HoaHan['nguon'] | undefined;
  let saoLienTruoc: string | null = null;
  const ra = ds.map((m, i) => {
    const tu = m.index!;
    const den = tu + m[0].length;
    const truoc = cau.slice(i ? ds[i - 1].index! + ds[i - 1][0].length : 0, tu);
    const sau = cau.slice(den, ds[i + 1]?.index ?? cau.length);
    const dan = i && ranh[i] ? cau.slice(ranh[i]!.het, tu) : '';
    const duoi = catHeQua(cau.slice(den, ranh[i + 1]?.dau ?? ds[i + 1]?.index ?? cau.length));
    const rieng = dan + ' ' + duoi;
    const saoSau = laSao(sau);
    const saoTruoc = laSao(truoc);
    // Chọn hướng có quan hệ được viết rõ; không đoán sao từ tên hoá.
    // Cho phép tên lớp chen giữa ("Hóa Quyền đại vận vào Thái Âm"): đo 31/10 bắt nhầm câu đúng dữ kiện.
    // Tên lớp vẫn nằm trong `ve` nên phần nhận lớp bên dưới không đổi.
    // Sau tên lớp cho chen khoảng tuổi ("của đại vận 25–34 tuổi vào Thái Dương", "đại vận (25-34 tuổi)"):
    // CELES-92, 20/11 production trả lỗi cho câu đúng dữ kiện vì không thấy sao sau khoảng tuổi.
    // Động từ "nhập / đi vào" là cách nói chuẩn của tử vi ("Hóa Kỵ nhập Văn Xương"): đo 20/11, kiểu bị
    // chặn nhầm nhiều nhất (12 câu hỏi thật, 6 lượt hỏng).
    // Trạng từ trước động từ ("Hóa Kỵ gốc cũng vào Thái Âm") cũng là cách nói đúng (CELES-92).
    // Tên sao trong ngoặc, sau hai chấm hay gạch ngay sau hoá ("Lưu Hóa Kỵ (Liêm Trinh) làm…"), tên lớp trong
    // ngoặc ("Hóa Kỵ (đại vận) vào Thiên Cơ"): CELES-111.
    const sauRo = /^\s*(?:\(?\s*(?:của\s+)?(?:đại vận|lưu niên|năm sinh|năm(?:\s+(?:nay|sau|tới|\d{4}))?|(?:lá số\s+)?gốc)\s*\)?(?:\s*\(?\s*(?:từ\s+)?(?:tuổi\s+)?\d{1,3}\s*(?:[–—-]|đến)\s*\d{1,3}(?:\s*tuổi)?\s*\)?)?\s*,?\s+)?(?:(?:cũng|vẫn|lại|đều|còn|đang)\s+)?(?:(?:nhập vào|nhập|đi vào|rơi vào|vào|trên|của|tại|ở|gắn với|ứng với|on|to|in|of)\s+|[(（:–—-]\s*)?(?:sao\s+)?/u.exec(sau)?.[0].length ?? 0;
    // "Hóa Lộc … vào Thiên Đồng": có động từ là gắn chắc chắn. Chỉ đứng cạnh nhau, nhất là cách dấu phẩy ("Hóa Lộc
    // gốc, còn Thiên Đồng ở…"), thì sao ấy thường thuộc vế sau: chỉ nhận khi không còn cách đọc nào khác.
    const cumSau = sau.slice(0, sauRo);
    const coVao = /(?<![\p{L}\p{M}])(?:nhập|vào|trên|của|tại|ở|gắn với|ứng với|on|to|in|of)\s+(?:sao\s+)?$/u.test(cumSau);
    const quaVe = /,|(?<![\p{L}\p{M}])còn\s+(?:sao\s+)?$/u.test(cumSau);
    const tenKeSau = saoSau[0] && chuan(sau).slice(sauRo).startsWith(khoaTen(saoSau[0].ten)) ? saoSau[0].ten : null;
    // Sao đứng SÁT trước và "có / mang / nhận / kèm" hoá ("Thái Âm có Hóa Khoa"): sao nhận hoá được viết rõ
    // dù câu còn sao khác phía trước. "gặp / cùng / đi cùng" không tính: đó là sao hội, không phải sao nhận hoá.
    // quetTen trả mỗi tên một lần (theo lần xuất hiện đầu), nên dò từng sao chứ không lấy phần tử cuối.
    const tenTruocSat = saoTruoc.find((t) => new RegExp(`${thoat(khoaTen(t.ten))}\\s*,?\\s*(?:(?:cũng|vẫn|lại|đều|còn)\\s+)?(?:có|mang|nhận|kèm|được)\\s+(?:thêm\\s+)?(?:cả\\s+)?$`, 'u').test(chuan(truoc)))?.ten ?? null;
    const coHoa = saoCoHoa(chuan(truoc));
    // Một sao duy nhất phía trước: hoá sau đã qua ranh vế thì chỉ xét phần dẫn của nó, không mượn sao ở vế
    // của hoá trước. Cùng vế ("vào Thái Âm cùng Hóa Kỵ gốc") thì vẫn như cũ.
    const saoTruocRieng = i && ranh[i] ? laSao(dan) : saoTruoc;
    const motTruoc = saoTruocRieng.filter((t) => SAO_NHAN_HOA.has(khoaTen(t.ten)));
    const tenSau = coVao || (!quaVe && !coHoa && !tenTruocSat) ? tenKeSau : null;
    const tenTruoc = tenTruocSat ?? (coHoa ? saoTruoc.find((t) => khoaTen(t.ten) === coHoa.ten)?.ten ?? null : null);
    const nhanThem = !!ranh[i] && !tenSau && !laSao(dan).length && NHAN_THEM.test(dan);
    const sao: string | null = tenSau ?? tenTruoc ?? (motTruoc.length === 1 ? motTruoc[0].ten : null) ?? tenKeSau ?? (nhanThem ? saoLienTruoc : null);
    saoLienTruoc = sao;
    // Lớp VIẾT RA: ở vế riêng, không thì ở đầu câu. Lớp chỉ kế thừa từ hoá trước trong câu không tính là viết
    // ra: kiểm vẫn đọc theo lớp ấy (người đọc cũng hiểu vậy), còn ghiLopHoa được ghi lớp đúng bảng.
    const lopViet: HoaHan['nguon'] | undefined = m[0].startsWith('lưu') || NAM_SAT.test(sau) ? 'nam' : docLop(rieng) ?? lopDau;
    const nguon = lopViet ?? (nhanThem ? lopNhanThem(dan) : lopKeThua);
    if (nguon) lopKeThua = nguon;
    // Vế riêng nêu cung thì lấy cung ở đó, không thì lấy đầu câu. Bị động ("Quan Lộc bị lưu Hóa Kỵ ở Phu Thê
    // xung chiếu"): cung đứng trước là cung chịu quan hệ, cung sau "ở" mới là chỗ hoá đứng.
    const duoiHoa = boCungSaoKhac(duoi, sao, true);
    const S = tachQuanHe(duoiHoa);
    const T = i ? tachQuanHe(dan) : qhDau;
    const R = tachQuanHe(boCungSaoKhac(dan, sao, false) + ' ' + duoiHoa);
    // Từ hoá thứ hai, sao kèm cung ở đầu câu là của hoá thứ nhất, trừ khi chính sao này đứng ở đó.
    const D = tachQuanHe(boCungSaoKhac(dauCau, sao, false, i > 0 && !!sao && !viTriSao(dauCau).some((t) => t.ten === khoaTen(sao))));
    // Cung viết sát sao nhận hoá hay sát hoá là chỗ hoá đứng; cung khác trong câu thuộc chuyện khác. Viết hai nơi thì cả
    // hai đều phải đúng.
    const ketLop = LOP_SAU.exec(sau)?.[0].length ?? 0;
    const viSao = tenSau ? null : viTriSao(truoc).findLast((t) => !!sao && t.ten === khoaTen(sao)) ?? null;
    const satSau = [
      tenSau ? cungNgaySau(sau, sauRo + khoaTen(tenSau).length) : tenTruoc ? coHoa?.cung ?? null : null,
      tenSau ? null : cungNgaySau(sau, ketLop),
    ].filter((c) => c !== null);
    const satTruoc = cungNgayTruoc(viSao ? truoc.slice(0, viSao.dau) : truoc, !satSau.length);
    const cungSat = [...new Set(satTruoc ? [...satSau, satTruoc] : satSau)];
    const biDong = !!S.treo && T.loc.length > 0 && BI_DONG.test(i ? dan : dauCau);
    const { cung, dich } = biDong ? { cung: S.loc, dich: [...T.loc.map((c) => ({ cung: c, qh: S.treo! })), ...T.dich, ...S.dich] }
      : cungSat.length ? { cung: cungSat, dich: i ? R.dich : [...D.dich, ...R.dich] }
      : R.loc.length ? { cung: R.loc, dich: R.dich } : { cung: D.loc, dich: [...D.dich, ...R.dich] };
    const namRieng = docNam(rieng, dangDoc);
    const namTrongVe = namRieng.length ? namRieng : namGan;
    if (namRieng.length) namGan = namRieng;
    // Tên lớp đứng SÁT hoá ("lưu Hóa Kỵ đại vận"), khác chữ "đại vận" nói về sao khác cùng câu
    // Có dấu phẩy ở giữa là hết cụm: "Trong đại vận, lưu Hóa Kỵ vào Liêm Trinh" nói đúng (celes-domain P3, 13/12).
    const lopSat = sau.slice(0, sauRo) + ' ' + (/(?:đại vận|lưu niên|gốc)\s*$/u.exec(truoc)?.[0] ?? '');
    return { m, tu, den, sau, lopSat, saoSau, saoTruoc, tenSau, tenTruoc, sao, nguon, lopViet, cung, dich, namTrongVe, boQua: null as string | null };
  });
  // Sao đứng sát trước hoá SAU và "có" hoá ấy ("…, còn Liêm Trinh có lưu Hóa Kỵ") là sao của hoá sau, không
  // phải sao thứ hai của hoá trước (CELES-111). "và Thiên Cơ cùng Hóa Lộc" thì không gắn rõ, vẫn tính.
  for (let i = 0; i + 1 < ra.length; i++) ra[i].boQua = ra[i + 1].tenTruoc;
  return ra;
}

/**
 * Hoá không kèm tên sao nhưng nêu đúng MỘT cung ("Lưu Hóa Lộc ở Thiên Di năm nay"): lời vẫn kiểm được.
 * Lấy sao từ bảng khi chỉ một sao nhận hoá ấy ở cung ấy (đúng lớp và căn cứ nếu có); sai cung thì không có
 * sao nào, vẫn chặn. Không cung, hay nhiều cung, thì không suy (CELES-111, 13/12).
 */
function saoTheoCung(hoa: string, cung: readonly string[], bang: BangHoaLoi, nguon?: HoaHan['nguon'], hop: (x: HoaTrongPrompt) => boolean = () => true): string | null {
  if (cung.length !== 1) return null;
  const ds = new Map(bang.hoa.filter((x) => chuan(x.hoa) === hoa && x.tenCung === cung[0] && (!nguon || x.nguon === nguon) && hop(x))
    .map((x) => [khoaTen(x.sao), x.sao]));
  return ds.size === 1 ? [...ds.values()][0] : null;
}

/**
 * Một hoá gắn nhiều sao ("Hóa Kỵ vào Liêm Trinh và Tử Vi"). Sao đứng sau "cùng / gặp / với" mà không
 * nhận hoá nào trong bảng là sao đi kèm, không tính. Đo 31/10 lần 6: "lưu Hóa Kỵ vào Liêm Trinh cùng
 * Kình Dương" bị chặn dù Kình Dương không nhận hoá. Sao có cung đứng riêng ("… và Lộc Tồn ở Quan Lộc") cũng vậy.
 */
function ganNhieuSao(h: ReturnType<typeof docHoa>[number], bang: BangHoaLoi): boolean {
  const sau = chuan(h.sau);
  const rieng = new Set(saoCungRieng(sau, h.sao, true).map((v) => v.ten));
  return !!h.tenSau && h.saoSau.slice(1).filter((t) => !h.boQua || khoaTen(t.ten) !== khoaTen(h.boQua))
    .some((t) => bang.hoa.some((x) => khoaTen(x.sao) === khoaTen(t.ten))
    || !(rieng.has(khoaTen(t.ten)) || new RegExp(`(?:cùng|gặp|với)\\s+(?:sao\\s+)?${khoaTen(t.ten)}`, 'u').test(sau)));
}

/**
 * Hóa không ghi lớp mà khớp đúng MỘT lớp trong bảng thì tự ghi lớp: "lưu Hóa Kỵ", "Hóa Kỵ đại vận",
 * "Hóa Quyền gốc". Tất định, không gọi model. Đo 31/10: 27/64 lần nhắc Hóa không ghi lớp, nên hoá
 * gốc, lưu năm và đại vận đứng cạnh nhau cùng một kiểu chữ, người đọc không tách được.
 * Khớp nhiều lớp hoặc không khớp thì để nguyên cho loiHoaLopHan xử.
 */
export function ghiLopHoa(van: string, bang: BangHoaLoi): string {
  const goc = van.normalize('NFC');
  const chu = chuan(goc); // giữ nguyên độ dài nên vị trí áp thẳng vào `goc`
  const chen: [number, string][] = [];
  for (const c of chu.matchAll(/[^.!?;\n]+/gu)) {
    for (const h of docHoa(c[0])) {
      // Lớp viết ra thì giữ. Lớp chỉ kế thừa từ hoá trước trong câu thì vẫn ghi lớp đúng bảng (CELES-111):
      // "Hóa Quyền đại vận vào Thái Âm, còn Hóa Kỵ vào Liêm Trinh" → "…, còn lưu Hóa Kỵ vào Liêm Trinh".
      if (h.lopViet || ganNhieuSao(h, bang)) continue;
      const sao = h.sao ?? saoTheoCung(h.m[0], h.cung, bang);
      if (!sao) continue;
      const lop = new Set(bang.hoa.filter((x) => chuan(x.hoa) === h.m[0] && khoaTen(x.sao) === khoaTen(sao)
        && (!h.cung.length || h.cung.every((cg) => cg === x.tenCung))).map((x) => x.nguon));
      if (lop.size !== 1) continue;
      const vt = c.index! + h.tu;
      const [n] = lop;
      if (n === 'nam') chen.push([vt, /(?:^|[.!?:\n])[\s#>*+-]*$/u.test(goc.slice(0, vt)) ? 'Lưu ' : 'lưu ']);
      else chen.push([c.index! + h.den, n === 'dai-van' ? ' đại vận' : ' gốc']);
    }
  }
  let ra = goc;
  for (const [vt, them] of chen.sort((a, b) => b[0] - a[0])) ra = ra.slice(0, vt) + them + ra.slice(vt);
  return ra;
}

/** Lớp viết SÁT sau tên hoá: "Hóa Quyền đại vận", "Hóa Kỵ (gốc)", "Hóa Lộc của năm 2026". */
const LOP_SAT = /^\s*\(?\s*(?:(?:của|trong|thuộc|theo)\s+)?(?:đại vận(?:\s+(?:này|hiện tại|\d+\s*[–—-]\s*\d+(?:\s+tuổi)?))?|năm\s+(?:này|nay|sau|tới|sinh|\d{4})|lưu niên|(?:lá số\s+)?gốc)\s*\)?(?![\p{L}\p{M}\d])/u;
/**
 * Lượt đọc trải qua hai đại vận hay hai năm thì hoá phải nêu thời điểm. Bảng chỉ có MỘT thời điểm cho cặp hoá + sao
 * ấy thì mã ghi vào được: "Hóa Kỵ đại vận" → "Hóa Kỵ đại vận 33–42 tuổi". Đo 27/12 thiếu chữ này làm mất cả câu.
 */
function thoiDiemThieu(mau: readonly HoaTrongPrompt[], lop: HoaHan['nguon'], bang: BangHoaLoi): string {
  if (lop === 'goc' || bang.nam.every((n) => mau.some((x) => x.nam === n))) return '';
  const moc = [...new Set(mau.map((x) => (lop === 'dai-van' ? x.tuoi : `${x.nam}`)))];
  if (moc.length !== 1 || !moc[0]) return '';
  return lop === 'dai-van' ? ` ${moc[0].replace(/\s*[-–—]\s*/u, '–')} tuổi` : ` năm ${moc[0]}`;
}
/** Hoá gốc theo cả đời, hoá đại vận theo mười năm, lưu hoá một năm. */
const BE_RONG: Record<HoaHan['nguon'], number> = { nam: 0, 'dai-van': 1, goc: 2 };
const NOI_LAU = /cả đời|suốt đời|bẩm sinh|trời sinh|từ nhỏ|mười năm|chục năm|(?<!\d)10 năm/u;

/**
 * Model gọi đúng hoá, đúng sao mà ghi nhầm lớp: "Hóa Quyền đại vận vào Thiên Đồng" khi Thiên Đồng chỉ có Hóa Quyền
 * gốc. Đo 27/12 lỗi này làm mất cả câu trả lời sau hai lượt viết. Cặp hoá + sao (+ cung) chỉ có MỘT lớp trong bảng
 * thì ghi lại lớp ấy. Chỉ đụng câu đang phạm, và chỉ nhận khi câu sửa xong qua được bộ kiểm; câu nói chuyện lâu dài
 * thì không hạ lớp xuống hẹp hơn, vì khi đó ý của câu cũng sai theo.
 */
export function suaLopHoa(van: string, bang: BangHoaLoi): string {
  const goc = van.normalize('NFC');
  const chu = chuan(goc);
  let ra = goc;
  for (const c of [...chu.matchAll(/[^.!?;\n]+/gu)].reverse()) {
    const cu = goc.slice(c.index!, c.index! + c[0].length);
    if (!loiHoaLopHan(cu, bang)) continue;
    let moi = cu;
    for (const h of docHoa(c[0], bang.nam).reverse()) {
      if (!h.lopViet || ganNhieuSao(h, bang)) continue;
      const ten = h.m[0].replace(/^lưu\s+/u, '');
      const sao = h.sao ?? saoTheoCung(ten, h.cung, bang, h.lopViet);
      if (!sao) continue;
      const mau = bang.hoa.filter((x) => chuan(x.hoa) === ten && khoaTen(x.sao) === khoaTen(sao)
        && (!h.cung.length || h.cung.every((cg) => cg === x.tenCung)));
      const lop = new Set(mau.map((x) => x.nguon));
      const dung = lop.has(h.lopViet) ? h.lopViet : lop.size === 1 ? [...lop][0] : undefined;
      if (!dung) continue;
      const moc = h.namTrongVe.length || khoangTuoi(c[0]) ? '' : thoiDiemThieu(mau.filter((x) => x.nguon === dung), dung, bang);
      if (dung === h.lopViet && !moc) continue;
      if (BE_RONG[dung] < BE_RONG[h.lopViet] && NOI_LAU.test(c[0])) continue;
      const boSau = LOP_SAT.exec(c[0].slice(h.den))?.[0].length ?? 0;
      const tenGoc = cu.slice(h.den - ten.length, h.den);
      const thay = dung === 'nam' ? `${cu.slice(0, h.tu).trim() ? 'lưu' : 'Lưu'} ${tenGoc}${moc}` : `${tenGoc} ${dung === 'dai-van' ? 'đại vận' : 'gốc'}${moc}`;
      moi = moi.slice(0, h.tu) + thay + moi.slice(h.den + boSau);
    }
    if (moi !== cu && !loiHoaLopHan(moi, bang)) ra = ra.slice(0, c.index!) + moi + ra.slice(c.index! + c[0].length);
  }
  return ra;
}

/** Kiểm từng vế có hoá; mơ hồ thì viết lại, không ghép chéo hai cặp đúng riêng lẻ. */
export function loiHoaLopHan(van: string, bang: BangHoaLoi, canCu?: readonly string[], timeRefs?: readonly string[]): string | null {
  return cacLoiHoaLopHan(van, bang, canCu, timeRefs)[0]?.loi ?? null;
}

/**
 * MỌI câu phạm (mỗi câu một lỗi đầu tiên), kèm nguyên văn câu để lượt viết lại biết sửa chỗ nào.
 * CELES-92 (20/11): chỉ báo lỗi đầu tiên, không kèm câu, nên lượt viết lại sửa một câu rồi trượt ở câu
 * sau; production hỏng khoảng nửa số lượt hỏi về năm.
 */
export function cacLoiHoaLopHan(van: string, bang: BangHoaLoi, canCu?: readonly string[], timeRefs?: readonly string[]): { loi: string; cau: string }[] {
  const goc = van.normalize('NFC');
  const chu = chuan(goc); // cùng độ dài với `goc`
  const ra: { loi: string; cau: string }[] = [];
  // Hoá đã gắn đúng MỘT sao ở câu trước: câu sau nhắc lại hoá mà không nêu sao nào thì hiểu là hoá ấy
  // ("…Hóa Khoa đại vận vào Thái Âm. Hóa Khoa cũng làm việc giấy tờ dễ hơn."). Câu có sao khác thì không
  // kế thừa, tránh gắn nhầm. null = cùng tên hoá đã gắn hai sao khác nhau, không kế thừa được.
  const daGan = new Map<string, { sao: string; nguon?: HoaHan['nguon'] } | null>();
  for (const k of chu.matchAll(/[^.!?;\n]+/gu)) {
    const loi = loiMotCau(k[0], bang, daGan, canCu, timeRefs);
    if (loi) ra.push({ loi, cau: goc.slice(k.index!, k.index! + k[0].length).trim() });
  }
  return ra;
}

/** Chữ được giữ khi ghi khuôn câu hoá bị chặn: tên hoá, lớp, từ nối. Chữ nào ngoài bộ này thành "…". */
const TU_KHUON = new Set(('hóa lộc quyền khoa kỵ kị lưu đại vận gốc năm nay sau tới trước sinh lá số tuổi từ đến tháng '
  + 'vào nhập đi rơi trên của tại ở gắn với ứng có mang nhận kèm được thêm nằm đóng thuộc theo cũng vẫn lại đều còn đang '
  + 'và nhưng trong khi đồng thời riêng nên khiến làm cho vì vậy do đó nhờ chiếu xung giáp tam hợp cung sao cùng gặp hội '
  + 'phương nhị lục đối bị chịu '
  + 'chính phụ tinh annual yearly natal birth major period decade on to in of the and').split(' '));
const MA_LOI_HOA: [RegExp, string][] = [
  [/can tháng\/ngày/u, 'can-thang-ngay'], [/tiểu hạn/u, 'tieu-han'], [/gắn nhiều sao/u, 'nhieu-sao'],
  [/và cung .+ phải khớp/u, 'cung'], [/không suy tên sao/u, 'thieu-sao'], [/Phân biệt lưu/u, 'lop-lan'],
  [/cả lá số gốc lẫn hạn/u, 'nhieu-lop'], [/phải đúng cung, đúng năm/u, 'sai-cap'], [/chỉ rõ thời điểm/u, 'hai-nam'],
  [/với cung sao đứng/u, 'quan-he'],
];

/**
 * Khuôn của các câu hoá bị chặn, để log phân loại lượt mất bài mà không lộ gì của người dùng (CELES-111).
 * Trước đây đường 502 chỉ ghi mã lỗi, nên không biết bao nhiêu lượt mất bài vì bộ kiểm chặn nhầm câu đúng.
 * Sao, cung, năm, số thành chỗ trống; chữ ngoài TU_KHUON thành "…". Văn ra chỉ gồm chữ của bộ từ cố
 * định, như `chuBat` (CELES-95), nên không chứa chuyện riêng người dùng kể hay tên sao của lá số.
 * Ví dụ: "Lưu Hóa Kỵ vào Liêm Trinh khiến chuyện mẹ bạn thêm căng." → "nhieu-sao: Lưu Hóa Kỵ vào ⟨sao⟩ khiến …".
 */
export function khuonLoiHoa(ds: readonly { loi: string; cau: string }[]): string[] {
  return [...new Set(ds.map(({ loi, cau }) => {
    let s = cau.normalize('NFC').replace(/([Hh])oá/gu, '$1óa');
    const ten = quetTen(s).filter((t) => t.loai !== 'luu-hoa' && !t.ten.startsWith('Hóa '))
      .map((t) => [t.ten, t.loai === 'cung' ? '⟨cung⟩' : '⟨sao⟩'] as const);
    for (const [t, cho] of [...ten, ...TEN_CUNG.map((c) => [c, '⟨cung⟩'] as const)].sort((a, b) => b[0].length - a[0].length)) {
      s = s.replace(new RegExp(`(?<![\\p{L}\\p{M}])${t}(?![\\p{L}\\p{M}])`, 'giu'), cho);
    }
    s = s.replace(/(?<!\d)(?:19|20)\d{2}(?!\d)/gu, '⟨năm⟩').replace(/\d+/gu, '⟨số⟩')
      .replace(/⟨[^⟩]*⟩|[\p{L}\p{M}]+|\S/gu, (w) => w.startsWith('⟨') || /^[,.:;()–—-]$/u.test(w) || TU_KHUON.has(w.toLowerCase()) ? w : '…')
      .replace(/…(?:\s*…)+/gu, '…').trim();
    return `${MA_LOI_HOA.find(([r]) => r.test(loi))?.[1] ?? 'khac'}: ${s.slice(0, 160)}`;
  }))].slice(0, 6);
}

function loiMotCau(
  cau: string,
  bang: BangHoaLoi,
  daGan: Map<string, { sao: string; nguon?: HoaHan['nguon'] } | null>,
  canCu?: readonly string[],
  timeRefs?: readonly string[],
): string | null {
  const ds = docHoa(cau, bang.nam);
  if (ds.length && /(?:theo|của|thuộc)\s+(?:can\s+)?(?:tháng|ngày)/u.test(cau)) return 'Không có bảng tứ hoá theo can tháng/ngày trong dữ kiện.';
  if (ds.length && /(?:của|theo|thuộc|tứ hóa)\s*(?:tứ hóa\s*)?(?:tiểu hạn|nguyệt hạn)/u.test(cau)) return 'Không có bảng tứ hoá riêng của tiểu hạn/nguyệt hạn; chỉ dùng hoá gốc, năm hoặc đại vận.';
  const khongSaoKhac = ds.every((h) => !h.saoSau.length && !h.saoTruoc.length);
  for (const h of ds) {
    const { m, lopSat, cung, namTrongVe } = h;
    const khoa = m[0].replace(/^lưu\s+/u, '');
    const maW = timeRefs?.filter((w) => w !== 'nam') ?? [];
    // Hoá đã ghi rõ lớp thì phải đúng ở MỌI năm câu ấy nêu: hoá gốc theo cả đời, hoá đại vận theo các năm của nó.
    const dungNam = (x: HoaTrongPrompt) => !namTrongVe.length || namTrongVe.every((n) => n === x.nam)
      || (h.nguon === 'goc' && x.nguon === 'goc')
      || (!!h.nguon && namTrongVe.every((n) => bang.hoa.some((y) => y.nam === n && y.nguon === x.nguon && y.hoa === x.hoa && y.sao === x.sao && y.tenCung === x.tenCung)));
    const hop = (x: HoaTrongPrompt) => (!canCu || canCu.includes(x.ma)) && (!maW.length || maW.every((w) => x.cuaSo.includes(w))) && dungNam(x);
    // Không tên sao mà nêu đúng một cung: lấy sao duy nhất nhận hoá ấy ở cung ấy (CELES-111).
    const saoCung = h.sao ? null : saoTheoCung(khoa, cung, bang, h.nguon, hop);
    const keThua = !h.sao && !saoCung && khongSaoKhac ? daGan.get(khoa) : undefined;
    const sao = h.sao ?? saoCung ?? keThua?.sao ?? null;
    const nguon = h.nguon ?? keThua?.nguon;
    if (ganNhieuSao(h, bang)) return 'Một hoá đang gắn nhiều sao hoặc dùng quan hệ không định danh lại; viết rõ từng cặp đúng dữ kiện.';
    if (!sao) {
      return cung.length === 1 ? `${m[0]} và cung ${cung[0]} phải khớp căn cứ đang dẫn; nêu rõ sao nhận hoá.`
        : `Nêu ${m[0]} phải gắn đúng sao như dữ kiện, không suy tên sao từ hoá.`;
    }
    if (m[0].startsWith('lưu') && /đại vận/u.test(lopSat)) return 'Phân biệt lưu tứ hoá của năm với tứ hoá đại vận.';
    // Khoảng tuổi viết kèm hoá đại vận phải đúng đại vận ấy: tháng vắt qua Tết có khi sang luôn đại vận mới.
    const tuoi = khoangTuoi(lopSat) ?? (nguon === 'dai-van' ? khoangTuoi(cau) : undefined);
    const mau = bang.hoa.filter((x) => chuan(x.hoa) === khoa && khoaTen(x.sao) === khoaTen(sao)
      && (!nguon || x.nguon === nguon) && (!cung.length || cung.every((c) => c === x.tenCung)) && hop(x)
      && (!tuoi || !x.tuoi || x.tuoi === tuoi));
    if (!nguon && new Set(mau.map((x) => x.nguon)).size > 1) return 'Hoá này có ở cả lá số gốc lẫn hạn: nói rõ là hoá gốc, hoá của năm hay hoá của đại vận, đúng như căn cứ.';
    if (!mau.length) return `${m[0]} và ${sao} phải đúng cung, đúng năm hay đại vận như trong căn cứ đang dẫn.`;
    // Câu không chỉ năm trong tháng qua Tết phải đúng ở mọi năm đang đọc. Nêu đúng khoảng tuổi của đại vận là
    // đã chỉ rõ thời điểm: "Hóa Khoa của đại vận 45–54 tuổi" không ai đọc nhầm sang đại vận sau (CELES-102).
    if (!namTrongVe.length && !maW.length && !(tuoi && mau.every((x) => x.tuoi === tuoi))
      && bang.nam.some((n) => !mau.some((x) => x.nam === n))) {
      return `${m[0]} và ${sao} cần chỉ rõ thời điểm; không dùng quan hệ của một năm cho cả hai năm.`;
    }
    // Cung nêu qua quan hệ phải đúng quan hệ ấy với cung sao đứng (celes-domain P2, 13/12): "lưu Hóa Kỵ vào Liêm
    // Trinh xung chiếu Quan Lộc" chỉ đúng khi Liêm Trinh ở cung đối của Quan Lộc.
    const chi = bang.cungChi;
    const lech = chi && h.dich.find((q) => chi[q.cung] !== undefined
      && !mau.some((x) => x.chiIndex < 0 || dungQuanHe(q.qh, x.chiIndex, chi[q.cung])));
    if (lech) return `${m[0]} và ${sao}: cung ${lech.cung} không ${lech.qh} với cung sao đứng; sửa quan hệ hoặc bỏ cung ấy.`;
    if (h.sao || saoCung) {
      const cu = daGan.get(khoa);
      daGan.set(khoa, cu === undefined || (cu && khoaTen(cu.sao) === khoaTen(sao) && cu.nguon === nguon) ? { sao, nguon } : null);
    }
  }
  return null;
}
