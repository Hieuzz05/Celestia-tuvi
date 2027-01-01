/**
 * Chạy đường kể chuyện hạn (CELES-120): gọi model một lần, soát dữ kiện, sai thì gọi lại một lần, vẫn sai
 * hoặc model hỏng thì trả bài ghép từ chính các câu đã viết sẵn. Người hỏi luôn có câu trả lời đúng.
 *
 * Trả cùng hình với `chayFocused` để sổ kết luận, vết và giao diện dùng chung.
 */

import { quetKeNam, quetKeThang } from './quet-ke';
import { cuaSoAmCuaThangDuong } from './thang-am';
import type { KetQuaThang } from './quet-thang';
import { goiVoiFallback } from '@/lib/ai/fallback';
import { VuotNganSachError } from '@/lib/ai/ngan-sach-thu';
import { CUNG_CUA_NHOM, KHO, type NhomChuyen } from '@/lib/tuvi/nghia-sao-hoa';
import type { ChangDoc } from './chang-van';
import type { TinNhan } from '@/lib/ai/prompt';
import type { LaSo } from '@/lib/tuvi/ansao';
import { datMienTruTamLy, type MucAnToan } from '../an-toan';
import type { ChuDe } from '../planner';
import { boMarkdown } from '../sua-chua';
import { chacChanGia, chacThang, cumLoMa, cumLoNguon, PHAN_TRAM } from './kiem';
import { HAN_CHOT_LUOT_MS, type KetQuaChayFocused, type VetFocused } from './chay';
import type { DoiTuongCauHoi } from './doi-tuong';
import { dungDeKeHan, baiGhepSan, HOI_VI_SAO, loiGoiKeHan, nhomCuaCau, TEN_CHUYEN, type DauVaoKeHan, type DeKeHan } from './ke-han';
import type { BoiCanhThoiGian, Khuon } from './phan-loai';
import { timLinhVuc } from './linh-vuc';
import { cacChuyenHoi, coTenChuyen, type MucHoi } from './nhieu-chuyen';
import { laCauSuaY } from '../van-han-qua-luot';
import { NET_CHINH_TINH } from './net-chinh-tinh';
import { noiCanCu } from './noi-can-cu';
import { CAN_VIET_LAI, SO_LOI, timLoiCu, type CanhLoi } from '../so-loi';
import type { LanGoiVet } from './vet';

const MAX_TOKENS_KE = 2500;
const TOI_THIEU_GOI_LAI_MS = 8_000;

const QUA_KHU = /(?<![\p{L}])(?:năm nay|vừa qua|vừa rồi|gần đây|trước giờ)(?![\p{L}])/iu;
const VE_SAU = /(?<![\p{L}])(?:tới|sau này|về sau|tương lai|sắp tới)(?![\p{L}])/iu;

/** "Vì sao lại vậy?" không nói quãng nào: lấy câu hỏi gần nhất có nói */
const cauCoQuang = (cauHoi: string, lichSu: readonly TinNhan[]) =>
  [cauHoi, ...lichSu.filter((t) => t.vaiTro === 'nguoi-dung').map((t) => t.noiDung).reverse()].find((c) => QUA_KHU.test(c) || VE_SAU.test(c)) ?? cauHoi;

/** Gọi tên từng quãng bằng lời thường: "từ giờ tới năm 2031", "từ năm 2032 trở đi" */
export function quangCua(c: ChangDoc, cauHoi: string, namNay: number): Pick<DauVaoKeHan, 'cacQuang' | 'mocChung'> & { cacQuang: { namXem: number; moc: string }[] } {
  const { chinh, khac } = c;
  if (c.cap === 'nam') {
    const goi = (n: number) => (n === namNay ? 'năm nay' : `năm ${n}`);
    return {
      cacQuang: [{ namXem: c.namDoc, moc: goi(c.namDoc) }, ...(khac ? [{ namXem: khac.tuNam, moc: goi(khac.tuNam) }] : [])],
      mocChung: khac?.viTri === 'truoc' ? 'hai năm nay' : 'hai năm tới',
    };
  }
  if (chinh.denNam < c.nay) {
    return {
      cacQuang: [{ namXem: c.namDoc, moc: `tới hết năm ${chinh.denNam}` }, ...(khac ? [{ namXem: c.nay, moc: `từ năm ${khac.tuNam} tới giờ` }] : [])],
      mocChung: 'mấy năm nay',
    };
  }
  if (khac?.viTri === 'truoc') {
    return { cacQuang: [{ namXem: c.namDoc, moc: `từ năm ${chinh.tuNam} tới giờ` }, { namXem: khac.denNam, moc: `trước năm ${chinh.tuNam}` }], mocChung: 'mấy năm nay' };
  }
  if (c.hetNam) return { cacQuang: [{ namXem: c.namDoc, moc: `từ năm ${chinh.tuNam} trở đi` }] };
  if (khac) {
    const chu = /(?<![\p{L}\d])((?:\d{1,2}|mười|chục|vài|mấy|ba|bốn|năm|sáu|bảy|tám|chín) năm (?:tới|nữa))(?![\p{L}])/iu.exec(cauHoi)?.[1].toLowerCase().replace('nữa', 'tới');
    return { cacQuang: [{ namXem: c.namDoc, moc: `từ giờ tới năm ${chinh.denNam}` }, { namXem: khac.tuNam, moc: `từ năm ${khac.tuNam} trở đi` }], mocChung: chu ?? 'mười năm tới' };
  }
  return { cacQuang: [{ namXem: c.namDoc, moc: QUA_KHU.test(cauHoi) ? 'mấy năm nay' : VE_SAU.test(cauHoi) ? `từ giờ tới năm ${chinh.denNam}` : 'mười năm này' }] };
}

/** Lượt nào đi đường kể chuyện hạn. Trả null là lượt ấy vẫn đi đường cũ */
const HOI_KY = /(?<!\p{L})(?:rõ|kỹ|chi tiết|cụ thể|sâu)(?!\p{L})/iu;

/** Vừa hỏi mọi chuyện rồi nhắn "nói rõ hơn đi" là muốn nghe rõ hơn mọi chuyện, không phải chuyện đầu tiên */
function tiepNhieuChuyen(cauHoi: string, lichSu: readonly TinNhan[]): MucHoi[] | null {
  if (!laCauSuaY(cauHoi) || coTenChuyen(cauHoi)) return null;
  const truoc = [...lichSu].reverse().find((t) => t.vaiTro === 'nguoi-dung');
  return truoc ? cacChuyenHoi(truoc.noiDung) : null;
}

export function xetKeHan(v: {
  laSo: LaSo;
  cauHoi: string;
  /** Câu mang chủ đề khi lượt này chỉ hỏi "vì sao" */
  cauChuDe?: string;
  lichSu: readonly TinNhan[];
  khuon: Khuon;
  keHoach: { chuDe: ChuDe; lopHan: readonly string[] };
  maViec?: string;
  doiTuong: DoiTuongCauHoi | null;
  thoiGian: BoiCanhThoiGian;
  namXem: number;
  namNay: number;
  homNay: string;
  /** Đang ở quãng từ 1/1 tới Tết */
  chuaTet: boolean;
  mucAnToan: MucAnToan;
  /** Hỏi nhiều năm, không phải lượt chấm từng năm */
  nhieuNam?: ChangDoc | null;
  haiVe?: [string, string];
  /** Các tháng đã chấm khi hỏi "tháng nào" */
  thangQuet?: KetQuaThang | null;
}): DauVaoKeHan | null {
  // D hỏi "bao giờ" mà không có mốc nào được chấm, G hỏi việc ngoài lá số: trả lời theo cách khác
  const quet = v.thangQuet ? quetKeThang(v.thangQuet, Number(v.homNay.slice(0, 4))) : v.nhieuNam?.quet ? quetKeNam(v.nhieuNam.quet) : null;
  if ((v.khuon === 'D' && !quet && !v.thoiGian.thang) || v.khuon === 'G' || v.doiTuong?.loai === 'van-rieng') return null;
  const lop = v.keHoach.lopHan.filter((l) => l !== 'ban-menh');
  if (!lop.length) return null;

  const thang = quet ? undefined : v.thoiGian.thang;
  const chonThang = v.thangQuet?.chon;
  const nhieu = v.nhieuNam && !quet && !thang ? quangCua(v.nhieuNam, cauCoQuang(v.cauHoi, v.lichSu), v.namNay) : null;
  const cap = quet ? (chonThang ? 'thang' : 'nam') : nhieu ? v.nhieuNam!.cap : thang ? 'thang' : lop.every((l) => l === 'dai-van') ? 'dai-van' : 'nam';
  const kemNam = (nam: number) => (nam === v.namNay ? '' : ` năm ${nam}`);
  const moc = quet ? quet.chon.ten : nhieu ? nhieu.cacQuang[0].moc : !thang
    ? cap === 'dai-van' ? 'mười năm này' : v.namXem === v.namNay ? 'năm nay' : `năm ${v.namXem}`
    : thang.trangThai === 'dang' ? 'tháng này'
    : thang.muc.loai === 'thang-duong' ? `tháng ${thang.muc.thang}${kemNam(thang.muc.nam)}`
    : `tháng ${thang.muc.thangAm} âm${kemNam(thang.muc.namAm)}`;
  const cauChuDe = v.cauChuDe ?? v.cauHoi;
  const chu = { cauHoi: cauChuDe, vai: v.doiTuong?.vai, chuDe: v.keHoach.chuDe, lichSu: v.lichSu };
  const phu = v.doiTuong ? undefined : timLinhVuc(cauChuDe, v.keHoach.chuDe)?.phu[0];
  return {
    laSo: v.laSo,
    cauHoi: v.cauHoi,
    cauChuDe,
    gioiTinh: v.laSo.thongTin.gioiTinh === 'nam' ? 'nam' : 'nữ',
    nhom: nhomCuaCau({ ...chu, maViec: v.maViec }),
    nhomKem: phu ? nhomCuaCau({ ...chu, maViec: phu.ma }) : null,
    cap,
    namXem: chonThang ? chonThang.nam : quet ? v.nhieuNam!.quet!.chon.nam : nhieu ? v.nhieuNam!.nay : v.namXem,
    ...(nhieu ?? {}),
    ...(thang ? { cuaSo: thang.cuaSo, daQua: thang.trangThai === 'da-qua', homNay: v.homNay } : {}),
    ...(quet ? { quet } : {}),
    ...(chonThang ? { cuaSo: cuaSoAmCuaThangDuong(chonThang.nam, chonThang.thang, new Date(v.homNay)), homNay: v.homNay } : {}),
    ...(v.haiVe && !nhieu && !quet ? { haiVe: v.haiVe } : {}),
    ...(!v.haiVe && !nhieu && !quet && !v.doiTuong && !HOI_VI_SAO.test(v.cauHoi) ? { cacChuyen: cacChuyenHoi(cauChuDe) ?? tiepNhieuChuyen(v.cauHoi, v.lichSu) } : {}),
    ...(!nhieu && !thang && cap === 'nam' && v.chuaTet && (quet ? v.nhieuNam!.quet!.chon.nam : v.namXem) === v.namNay ? { chuaTet: true } : {}),
    moc,
    ...(v.lichSu.length && HOI_KY.test(v.cauHoi) ? { ky: true } : {}),
    nang: v.mucAnToan === 'SENSITIVE',
    lichSu: v.lichSu,
  };
}

/** Mọi tên sao có thể lọt vào câu trả lời; dài trước ngắn để "Thiên Phủ" không bị đọc thành "Phủ" */
const TEN_SAO = [...new Set([...Object.keys(NET_CHINH_TINH), ...Object.values(KHO).flatMap((k) => Object.keys(k)), 'Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Địa Kiếp', 'Thiên Mã', 'Lộc Tồn', 'Thái Tuế', 'Bạch Hổ', 'Tang Môn', 'Đào Hoa', 'Hồng Loan', 'Thiên Hỷ', 'Thiên Khôi', 'Thiên Việt'])]
  .sort((a, b) => b.length - a.length);

export type LoiKe = 'rong' | 'sao-la' | 'hoa-sai' | 'nam-la' | 'tieng-la' | 'thang-la' | 'qua-chac' | 'lo-nguon' | 'lo-ma';

/**
 * Soát đúng những thứ sai là hại người đọc: sao không có trong đề, sao gắn nhầm hoá, năm bịa, chữ nước ngoài.
 * Chat và trang Hành trình dùng chung; `biet` là mọi chữ đã đưa cho model.
 */
export function soatChuyenKe(van: string, kho: { chuyen: readonly { sao: string; hoa: string; them?: string }[]; biet: string }): LoiKe[] {
  const { chuyen, biet } = kho;
  const loi = new Set<LoiKe>();
  const duoc = new Set(chuyen.map((c) => c.sao));
  for (const s of TEN_SAO) if (van.includes(s) && !duoc.has(s) && !biet.includes(s)) loi.add('sao-la');

  // Sao mang hoá của vận rồi năm đang hỏi mang thêm hoá khác thì cả hai cặp đều là thật
  const hop = new Set(chuyen.flatMap((c) => [`${c.sao}|${c.hoa}`, ...(c.them ? [`${c.sao}|${c.them}`] : [])]));
  const saoRe = new RegExp(`(${TEN_SAO.join('|')})\\s+(?:lại\\s+|còn\\s+|cũng\\s+|đang\\s+|vốn\\s+|đã\\s+|vốn đã\\s+)?(?:mang thêm\\s+)?(?:mang\\s+)?(?:Hóa|Hoá)\\s+(Lộc|Quyền|Khoa|Kỵ)`, 'gu');
  for (const m of van.matchAll(saoRe)) {
    if (!hop.has(`${m[1]}|Hóa ${m[2]}`) && !new RegExp(`${m[1]} (?:mang )?H[óo][aá] ${m[2]}`, 'u').test(biet)) loi.add('hoa-sai');
  }
  const namBiet = new Set(biet.match(/(?:19|20)\d{2}/g) ?? []);
  for (const n of van.match(/(?<!\d)(?:19|20)\d{2}(?!\d)/g) ?? []) if (!namBiet.has(n)) loi.add('nam-la');
  if (/[\p{Script=Han}\p{Script=Cyrillic}\p{Script=Hangul}\p{Script=Hiragana}]/u.test(van)) loi.add('tieng-la');
  return [...loi];
}

export function soatBaiKe(van: string, de: DeKeHan, v: DauVaoKeHan): LoiKe[] {
  // Model trả nguyên khối JSON của đường cũ thì cũng như chưa có câu trả lời
  if (van.trim().length < 60 || /^\s*(?:```|[{[])|"answer"\s*:/u.test(van)) return ['rong'];
  const biet = [...de.traLoi, ...de.chuyen.map((c) => c.cau), ...de.dauHieu, de.veNguoi ?? '', ...v.lichSu.map((t) => t.noiDung), v.cauHoi, de.nguoiHoi, v.moc, de.nhacTet ?? ''].join('\n');
  const loi = soatChuyenKe(van, { chuyen: de.chuyen, biet });
  // Tháng, ngày cụ thể mà đề không đưa là mốc model tự nghĩ ra
  const mocCua = (s: string) => [...s.matchAll(/(?<![\p{L}])tháng (\d{1,2})(?!\d)|(?<!\d)(\d{1,2}\/\d{1,2})(?!\d)/giu)].map((m) => m[1] ?? m[2]);
  const mocBiet = new Set(mocCua(biet));
  if (mocCua(van).some((m) => !mocBiet.has(m))) loi.push('thang-la');
  if ((v.cap === 'thang' ? chacThang(van) : chacChanGia(van)) || PHAN_TRAM.test(van)) loi.push('qua-chac');
  if (van.split(/(?<=[.!?])\s+/u).some((c) => cumLoNguon(c))) loi.push('lo-nguon');
  if (cumLoMa(van, {})) loi.push('lo-ma');
  return loi;
}

/** Tên cung giữ nguyên như trên lá số; model hay dịch luôn cả tên ("cung Cha Mẹ") */
const TEN_CUNG_BI_DICH: [RegExp, string][] = [
  [/cung (?:Cha Mẹ|Bố Mẹ)(?!\p{L})/giu, 'cung Phụ Mẫu'],
  [/cung (?:Vợ Chồng|Hôn Nhân)(?!\p{L})/giu, 'cung Phu Thê'],
  [/cung Con Cái(?!\p{L})/giu, 'cung Tử Tức'],
  [/cung (?:Sự Nghiệp|Công Việc)(?!\p{L})/giu, 'cung Quan Lộc'],
  [/cung (?:Tiền Bạc|Tài Chính)(?!\p{L})/giu, 'cung Tài Bạch'],
  [/cung (?:Nhà Cửa|Nhà Đất)(?!\p{L})/giu, 'cung Điền Trạch'],
  [/cung Sức Kho(?:ẻ|ẻ|ỏe)(?!\p{L})/giu, 'cung Tật Ách'],
  [/cung Anh (?:Chị )?Em(?!\p{L})/giu, 'cung Huynh Đệ'],
  [/cung (?:Bạn Bè|Bằng Hữu)(?!\p{L})/giu, 'cung Nô Bộc'],
];

/**
 * Hoá của năm hay của cả vận là căn cứ để tin câu trả lời, mà model hay lược mất. Lần đầu nhắc tới sao nào thì ghép lại
 * đúng chữ của đề; vận đã gọi đủ tuổi một lần thì lần sau gọi gọn.
 */
function ganLop(van: string, de: DeKeHan, daNoi: string): string {
  let ra = van;
  let daGoiVan = /của vận \d/u.test(van);
  // Lượt sau model hay nhắc lại một Hoá chỉ có ở câu trả lời trước, nên học lớp của nó từ chính câu ấy
  const cu = [...daNoi.matchAll(/(\p{Lu}\p{L}+ \p{Lu}\p{L}+) (?:lại |còn |cũng )?(?:mang )?(?:thêm )?(Hóa \p{L}+) của (năm \d{4}|vận \d+[-–]\d+ tuổi)/gu)]
    .map((m) => ({ sao: m[1], hoa: m[2], cau: `${m[1]} mang ${m[2]} của ${m[3]},` }))
    .filter((x, i, ds) => !de.chuyen.some((c) => c.sao === x.sao && c.hoa === x.hoa) && ds.every((y, j) => j === i || y.sao !== x.sao || y.hoa !== x.hoa || (y.cau === x.cau && j > i)));
  const them = de.chuyen.flatMap((c) => (c.them ? [{ sao: c.sao, hoa: c.them, cau: `${c.sao} mang ${c.them} của năm ${/Năm (\d{4})/u.exec(c.cau)?.[1]},` }] : []));
  const cho = [...de.chuyen, ...them, ...cu]
    .map((c) => ({ c, vi: ra.search(new RegExp(`${c.sao} (?:lại |còn |cũng )?(?:mang )?(?:thêm )?${c.hoa}`, 'u')) }))
    .filter((x) => x.vi >= 0)
    .sort((a, b) => a.vi - b.vi);
  for (const { c } of cho) {
    const cua = /H[óo]a \p{L}+ (của (?:năm|vận|tháng) [^,:]+),/u.exec(c.cau)?.[1];
    if (!cua) continue;
    // "Thái Dương và Cự Môn mang Hóa Kỵ": hai sao hai lớp khác nhau thì để nguyên, ghép vào là gán nhầm cho sao kia
    const re = new RegExp(`(?<!(?:và|cùng|với) )(${c.sao} (?:lại |còn |cũng )?(?:mang )?(?:thêm )?${c.hoa})(?! của| cả)`, 'u');
    if (new RegExp(`${c.sao}[^.;]{0,20}${c.hoa} của (?:cả )?(?:năm|vận|tháng)`, 'u').test(ra) || !re.test(ra)) continue;
    const vanNgan = cua.startsWith('của vận') && daGoiVan;
    // "Cung Thiên Di năm 2032 có Thiên Lương mang Hóa Lộc" đã nói năm nào rồi, thêm nữa là nhắc lại trong cùng một câu
    const dauCau = ra.slice(0, re.exec(ra)!.index).split(/[.!?\n]/u).at(-1)!.toLowerCase();
    if (dauCau.includes(cua.replace(/^của (?:cả )?/u, ''))) continue;
    ra = ra.replace(re, `$1 ${vanNgan ? 'của vận' : cua}`);
    if (cua.startsWith('của vận')) daGoiVan = true;
  }
  return ra;
}

/**
 * Sao chiếu sang mà model viết "rơi vào" là nói sai chỗ sao đứng: người mở lá số ra xem không thấy sao ấy trong cung.
 * Câu có sao khác xen giữa thì để nguyên, vì chữ "ở cung…" có thể là của sao kia.
 */
function giuChieu(van: string, de: DeKeHan): string {
  let ra = van;
  for (const c of de.chuyen) {
    const cung = CUNG_CUA_NHOM[c.nhom];
    if (!c.sao || !c.cau.includes(`chiếu thẳng sang cung ${cung}`)) continue;
    const khac = de.chuyen.filter((x) => x.sao && x.sao !== c.sao).map((x) => x.sao);
    if (de.chuyen.some((x) => x !== c && x.sao === c.sao && !x.cau.includes('chiếu thẳng sang'))) continue;
    ra = ra.replace(new RegExp(`(${c.sao} (?:mang )?${c.hoa}[^.;:]{0,60}?)(?:rơi (?:đúng |ngay |thẳng )?(?:vào|ở|tại)|nằm (?:ngay )?(?:(?:ở|tại|trong) )?|(?<![\\p{L}])(?:ở|tại|vào|trong)) ?(?=cung ${cung}(?![\\p{L}]))`, 'gu'),
      (m, dau: string) => (khac.some((s) => dau.includes(s)) || /chiếu/u.test(dau) ? m : `${dau.trimEnd()} chiếu sang `));
  }
  return ra;
}

/** Sửa bằng mã những chỗ chỉ có một cách sửa: gạch dài, tên cung bị dịch, cung của năm bị gọi như cung gốc, "năm đó" khi đang hỏi đích danh một năm */
export function chuotBaiKe(van: string, de: DeKeHan, moc?: string, daNoi = ''): string {
  let ra = boMarkdown(van).replace(/^\s*Celes(?: nhắn)?:\s*/u, '').replace(/\s*[—–]\s*(?=\p{L})/gu, (m, vi: number, ca: string) => (/\d\s*$/.test(ca.slice(0, vi)) ? m : ', '));
  // Bài kể nhiều chuyện thì mỗi chuyện một đoạn cho dễ tìm, bài thường liền một mạch
  ra = ra.replace(/\s*\n+\s*/g, de.nhieuChuyen ? '\n\n' : ' ').trim();
  for (const [dich, ten] of TEN_CUNG_BI_DICH) ra = ra.replace(dich, ten);
  // Cung Quan Lộc của năm nằm ở ô khác cung Quan Lộc gốc: model bỏ mất chữ "của năm" thì người mở lá số ra xem thấy Celes nói sai
  for (const c of de.chuyen) {
    const cung = CUNG_CUA_NHOM[c.nhom];
    const cua = new RegExp(`cung ${cung} của (vận|năm|tháng)(?![\\p{L}])`, 'u').exec(c.cau)?.[1];
    if (cua) ra = ra.replace(new RegExp(`(${c.sao}[^.;:]{0,60}?)(nằm ngay |nằm ở |nằm tại )?cung ${cung}(?![\\p{L}])( của| gốc)?`, 'u'), (m, dau: string, nam?: string, san?: string) => (san || dau.endsWith('lợi cho ') ? m : `${dau}${nam ? 'rơi vào ' : ''}cung ${cung} của ${cua}`));
  }
  ra = giuChieu(ra, de);
  ra = ganLop(ra, de, daNoi);
  if (moc) ra = ra.replace(/(?<![\p{L}])(năm|tháng) (?:đó|ấy)(?![\p{L}])/giu, (m, loai: string, vi: number, ca: string) => {
    if (!moc.toLowerCase().startsWith(loai.toLowerCase())) return m;
    // Câu ngay trước đã gọi đúng quãng ấy thì "tháng đó" là cách nói thường, chỉ sửa khi người đọc phải tự đoán
    const cau = ca.slice(0, vi).split(/[.!?]\s/u).slice(-2).join(' ');
    return cau.toLowerCase().includes(moc.toLowerCase()) ? m : /^\p{Lu}/u.test(m) ? moc.charAt(0).toUpperCase() + moc.slice(1) : moc;
  });
  // Lời nhắc này không được phép rơi mất: thiếu là người hỏi tưởng năm mới đã tính từ 1/1
  return de.nhacTet && !ra.includes('Tết') ? `${ra}${de.nhieuChuyen ? '\n\n' : ' '}${de.nhacTet}` : ra;
}

export const KE_BEN: Record<NhomChuyen, NhomChuyen[]> = {
  minh: ['viec', 'tinh'], viec: ['tien', 'sep'], hoc: ['viec', 'long'], tien: ['viec', 'nha'], tinh: ['con', 'nha'], duyen: ['viec', 'ban'],
  nha: ['tien', 'tinh'], khoe: ['long', 'viec'], chaMe: ['khoe', 'nha'], sep: ['viec', 'ban'], con: ['tinh', 'nha'], hun: ['tien', 'ban'],
  ban: ['viec', 'sep'], anhEm: ['nha', 'chaMe'], di: ['viec', 'khoe'], long: ['khoe', 'tinh'],
};

export const HOI: Record<NhomChuyen, string> = {
  minh: 'mình', viec: 'công việc của mình', hoc: 'chuyện học của mình', tien: 'tiền bạc của mình', tinh: 'chuyện tình cảm của mình',
  duyen: 'chuyện tình duyên của mình', nha: 'chuyện nhà cửa của mình', khoe: 'sức khoẻ của mình', chaMe: 'chuyện với bố mẹ', sep: 'chuyện với sếp',
  con: 'chuyện con cái', hun: 'chuyện hùn vốn', ban: 'chuyện bạn bè, đồng nghiệp', anhEm: 'chuyện anh chị em', di: 'chuyện đi xa', long: 'tinh thần của mình',
};

/** Câu gợi hỏi tiếp, viết sẵn: cùng chuyện ở quãng khác, rồi chuyện kế bên ở cùng quãng */
export function chipKeHan(de: DeKeHan, v: DauVaoKeHan, namNay: number): string[] {
  if (de.chip) return de.chip;
  const dau = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const n = de.nhom ?? de.chuyen[0]?.nhom ?? 'viec';
  const quangKhac = v.cap === 'thang' ? (v.namXem === namNay ? 'cả năm nay' : `cả năm ${v.namXem}`) : `năm ${v.namXem + 1}`;
  const da = new Set(v.lichSu.map((t) => t.noiDung.trim()));
  return [`${dau(quangKhac)} ${HOI[n]} thế nào?`, ...KE_BEN[n].map((k) => `${dau(v.moc)} ${HOI[k]} ra sao?`)]
    .filter((c) => !da.has(c) && c !== v.cauHoi)
    .slice(0, 3);
}

const saoTrongCau = (cau: string) => Object.keys(NET_CHINH_TINH).filter((s) => cau.includes(s));

/** Điều sổ lỗi cần biết về lượt này */
export function canhSoLoi(de: DeKeHan, v: DauVaoKeHan): CanhLoi {
  return {
    ...(v.cap === 'nam' && !v.cacQuang && !v.quet ? { nam: v.namXem } : {}),
    tongQuan: !!de.nhieuChuyen && (v.cacChuyen?.length ?? 0) >= 4,
    coHan: !de.hoiVi && de.chuyen.some((c) => c.lop !== 'goc'),
    coDauHieu: DAU_HIEU_NAM.test(de.traLoi.join('\n')),
    daNoi: v.lichSu.filter((t) => t.vaiTro === 'tro-ly').map((t) => t.noiDung).join('\n'),
  };
}

const DAU_HIEU_NAM = /tiểu hạn|lưu niên|(?<!\p{L})Lưu \p{Lu}/iu;

/** Tổng quan mà model bỏ mất dòng tiểu hạn, sao lưu: đặt lại câu của đề ngay sau câu kết luận, khỏi gọi lại */
export function vaTongQuan(van: string, de: DeKeHan, canh: CanhLoi): string {
  const cu = timLoiCu(van, canh);
  // Bài sơ sài thì phải viết lại, chêm một câu vào chỉ che lỗi đi
  if (!cu.includes('tong-quan-mot-yeu-to') || cu.includes('tong-quan-so-sai')) return van;
  const dong = de.traLoi.find((d) => DAU_HIEU_NAM.test(d));
  const cau = dong?.split(/(?<=[.!?])\s+/u).filter((c) => DAU_HIEU_NAM.test(c))[0];
  if (!cau) return van;
  const het = /[.!?](?=\s|$)/u.exec(van);
  return het ? `${van.slice(0, het.index + 1)} ${cau}${van.slice(het.index + 1)}` : `${van} ${cau}`;
}

export async function chayKeHan(v: {
  dauVao: DauVaoKeHan;
  de?: DeKeHan;
  mucAnToan: MucAnToan;
  namNay: number;
  /** Mã dữ kiện của lượt cho sổ căn cứ: mã đi kèm tên sao trong đề */
  maCanCu: (sao: string, hoa: string) => string[];
  batDau?: number;
  goi?: typeof goiVoiFallback;
}): Promise<KetQuaChayFocused | null> {
  const de = v.de ?? dungDeKeHan(v.dauVao);
  if (!de) return null;
  const goi = v.goi ?? goiVoiFallback;
  const batDau = v.batDau ?? Date.now();
  const vet: VetFocused = { lanGoi: 0, thuLai: null, loi: [], diemC: [], lan: [] };
  const loi = loiGoiKeHan(de, v.dauVao);

  const canh = canhSoLoi(de, v.dauVao);
  /** Bản đúng dữ kiện nhưng mắc lại lỗi cũ: giữ để không bao giờ mất câu trả lời */
  let tam: { van: string; loi: string[] } | null = null;
  let nhac = '';
  let van = '';
  let provider = '';
  let model = '';
  for (let k = 0; k < 2 && !van; k += 1) {
    const hanMs = batDau + HAN_CHOT_LUOT_MS - Date.now();
    if (k > 0 && hanMs < TOI_THIEU_GOI_LAI_MS) break;
    const t0 = Date.now();
    vet.lanGoi += 1;
    try {
      const kq = await goi({ ...loi, user: loi.user + nhac, maxTokens: MAX_TOKENS_KE, hanMs }, undefined, Math.max(hanMs, 1));
      const lan: LanGoiVet = { stt: k + 1, viec: k ? 'viet-lai' : 'viet', ms: Date.now() - t0, tokVao: kq.tokensIn, tokRa: kq.tokensOut, loi: [] };
      vet.lan.push(lan);
      ({ provider, model } = kq);
      const bai = vaTongQuan(noiCanCu(chuotBaiKe(kq.text, de, v.dauVao.quet || v.dauVao.cacQuang ? undefined : v.dauVao.moc, v.dauVao.lichSu.filter((t) => t.vaiTro === 'tro-ly').map((t) => t.noiDung).join('\n')), de.chuyen), de, canh);
      const sai = soatBaiKe(bai, de, v.dauVao);
      if (sai.length) {
        vet.thuLai = [vet.thuLai, ...sai].filter(Boolean).join(',');
        continue;
      }
      const cu = timLoiCu(bai, canh);
      if (!tam || cu.length < tam.loi.length) tam = { van: bai, loi: cu };
      const nang = cu.filter((m) => CAN_VIET_LAI.has(m));
      if (!nang.length || k > 0) van = tam.van;
      else {
        vet.thuLai = [vet.thuLai, ...nang.map((m) => `cu-${m}`)].filter(Boolean).join(',');
        nhac = `\n\nBản vừa viết bị lỗi: ${SO_LOI.filter((l) => nang.includes(l.ma)).map((l) => l.loi).join('; ')}. Viết lại cho khỏi lỗi ấy.`;
      }
    } catch (e) {
      if (e instanceof VuotNganSachError) throw e;
      vet.thuLai = [vet.thuLai, 'goi-hong'].filter(Boolean).join(',');
    }
  }
  if (!van && tam) van = tam.van;
  if (tam && van === tam.van && tam.loi.length) vet.loiCu = tam.loi;
  if (!van) {
    van = baiGhepSan(de);
    vet.ghepSan = true;
  }

  const huong = de.phia > 0 ? 'thuan' : de.phia < 0 ? 'vuong' : 'ngang';
  const chip = chipKeHan(de, v.dauVao, v.namNay);
  return {
    van: v.mucAnToan === 'SENSITIVE' ? datMienTruTamLy(van) : van,
    chip,
    banNhap: {
      answer: van,
      claims: [
        { claim: de.traLoi.join(' ').slice(0, 200), evidenceIds: [...new Set([...saoTrongCau(de.traLoi.join(' ')).flatMap((s) => v.maCanCu(s, '')), ...de.chuyen.flatMap((c) => v.maCanCu(c.sao, c.hoa))])], direction: huong },
        ...de.chuyen.map((c) => ({ claim: c.cau.slice(0, 200), evidenceIds: v.maCanCu(c.sao, c.hoa) })),
      ],
      suggestedQuestions: chip,
    },
    provider,
    model,
    doTreMs: Date.now() - batDau,
    vet,
  };
}
