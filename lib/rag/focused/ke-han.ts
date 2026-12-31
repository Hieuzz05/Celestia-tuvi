/**
 * KỂ CHUYỆN HẠN (CELES-120, CEL-211): đường trả lời riêng cho câu hỏi về vận, năm, tháng.
 *
 * Mã tính xong kết quả bằng Tứ Hoá theo lớp (`tu-hoa-lop.ts`) và lấy sẵn chuyện hay gặp (`nghia-sao-hoa`).
 * Model chỉ kể lại bằng giọng Celes. Mọi chuỗi tới model đều là câu nói thường: mã `MaHan` không bao giờ
 * thành chữ, vì model rẻ chép lại đúng chữ nó thấy ("năm nay yên" sinh ra từ đó).
 */

import { cungDaiVan, type LaSo } from '@/lib/tuvi/ansao';
import { canChiCuaNam } from '@/lib/tuvi/bay-gio';
import {
  chonChuyen,
  docCungTheoLop,
  dungBanLop,
  PHIA,
  type BanLop,
  type CapHoi,
  type ChamGom,
  type DocCung,
  type Lop,
  hangCua,
} from '@/lib/tuvi/tu-hoa-lop';
import { cauTraLoi, chuyenCua, CUNG_CUA_NHOM, NHOM_CHUYEN, type NhomChuyen } from '@/lib/tuvi/nghia-sao-hoa';
import type { TinNhan } from '@/lib/ai/prompt';
import type { ChuDe } from '../planner';
import type { VaiNguoi } from './doi-tuong';
import { canhCuaCau, cauTheoCanh, laCaiNhau } from './cau-theo-canh';
import { chonMau, kieuHoi, LOI_DAN_KE_HAN, type MauKe } from './giong-ke-han';
import { netCuaSao } from './net-chinh-tinh';
import { cauQuetKe, dauHieuCuoi, laHoiCuoi, type QuetKe } from './quet-ke';
import type { CuaSoAm } from './thang-am';

/** Việc nhận ra trong câu hỏi (`LINH_VUC`) thuộc nhóm chuyện nào */
const NHOM_CUA_VIEC: Record<string, NhomChuyen> = {
  'nha-chong': 'chaMe', 'hon-nhan': 'tinh', 'tinh-cam': 'tinh', 'kien-tung': 'viec', 'thua-ke': 'nha',
  'hun-von': 'hun', 'doi-nha': 'nha', 'mua-xe': 'nha', 'nha-dat': 'nha', 'dau-tu': 'tien', 'thua-lo': 'tien',
  'vay-no': 'tien', 'giu-tien': 'tien', 'di-xa': 'di', 'con-cai': 'con', 'hoc-thi': 'hoc', 'kinh-doanh': 'viec',
  'doi-viec': 'viec', 'thang-chuc': 'viec', 'kiem-tien': 'tien', sep: 'sep', 'khach-hang': 'ban',
  'dong-nghiep': 'ban', 'thi-phi': 'ban', 'tieu-nhan': 'ban', 'danh-tieng': 'minh', 'quy-nhan': 'minh',
  'phuc-phan': 'long', 'tai-nan': 'di', 'suc-khoe': 'khoe', 'ban-be': 'ban', 'cha-me': 'chaMe',
  'anh-em': 'anhEm', 'gia-dinh': 'nha', 'tinh-than': 'long',
};

const NHOM_CUA_VAI: Record<VaiNguoi, NhomChuyen> = {
  'vo-chong': 'tinh', 'nguoi-yeu': 'tinh', con: 'con', 'bo-me': 'chaMe', 'anh-chi-em': 'anhEm', 'ban-be': 'ban', 'cap-tren': 'sep',
};

const NHOM_CUA_CHU_DE: Record<ChuDe, NhomChuyen | null> = {
  'su-nghiep': 'viec', 'tai-chinh': 'tien', 'tinh-cam': 'tinh', 'gia-dao': 'nha', 'suc-khoe': 'khoe', 'tong-quan': null,
};

/** Người hỏi còn một mình, hoặc đang chờ một người mới */
const CON_MOT_MINH =
  /(?:lấy|có|gặp|tìm|kiếm)\s+(?:được\s+)?(?:chồng|vợ|người yêu|người mới|bạn trai|bạn gái|ai|một nửa)|(?:kết hôn|cưới|độc thân|ế|hết cô đơn|có đôi)(?![\p{L}])/iu;

export const TEN_CHUYEN: Record<NhomChuyen, string> = {
  minh: 'chính bạn', viec: 'công việc', hoc: 'học hành', tien: 'tiền bạc', tinh: 'chuyện hai người', duyen: 'tình duyên',
  nha: 'nhà cửa', khoe: 'sức khoẻ', chaMe: 'cha mẹ', sep: 'cấp trên', con: 'con cái', hun: 'chuyện hùn vốn',
  ban: 'bạn bè, đồng nghiệp', anhEm: 'anh chị em', di: 'chuyện đi xa', long: 'tinh thần',
};

export function nhomCuaCau(v: { cauHoi: string; maViec?: string; vai?: VaiNguoi | null; chuDe: ChuDe }): NhomChuyen | null {
  if (laCaiNhau(v.cauHoi)) return 'tinh';
  const n = (v.vai ? NHOM_CUA_VAI[v.vai] : null) ?? (v.maViec ? NHOM_CUA_VIEC[v.maViec] : null) ?? NHOM_CUA_CHU_DE[v.chuDe];
  return n === 'tinh' && !v.vai && CON_MOT_MINH.test(v.cauHoi) ? 'duyen' : (n ?? null);
}

/** Câu hỏi chung thì soi những chuyện ai cũng quan tâm, rồi kể chuyện nổi nhất hai đầu */
const NHOM_HOI_CHUNG: NhomChuyen[] = ['viec', 'tien', 'tinh', 'nha', 'khoe', 'chaMe', 'ban', 'di', 'long'];

export interface DauVaoKeHan {
  laSo: LaSo;
  cauHoi: string;
  /** Câu mang chủ đề khi lượt này chỉ hỏi "vì sao" */
  cauChuDe?: string;
  gioiTinh: 'nam' | 'nữ';
  nhom: NhomChuyen | null;
  cap: CapHoi;
  namXem: number;
  /** Các tháng âm phủ tháng đang hỏi; rỗng khi hỏi năm hoặc vận */
  cuaSo?: readonly CuaSoAm[];
  /** Cách gọi quãng đang hỏi: "tháng này", "tháng 10", "năm nay", "năm 2027" */
  moc: string;
  daQua?: boolean;
  /** Hỏi về năm mới trong quãng từ 1/1 tới Tết: phải nói rõ năm ấy chưa bắt đầu (CELES-117) */
  chuaTet?: boolean;
  /** 'YYYY-MM-DD'; tháng đang chạy thì bỏ những ngày đã qua */
  homNay?: string;
  /** Việc thứ hai trong cùng câu hỏi ("vay tiền mở quán") */
  nhomKem?: NhomChuyen | null;
  /** Chuyện nặng (bệnh, mất mát, tan vỡ): kể nhẹ nhàng, không đùa */
  nang?: boolean;
  lichSu: readonly TinNhan[];
  /** Hỏi nhiều năm: từng quãng một, quãng trả lời chính đứng đầu */
  cacQuang?: { namXem: number; moc: string }[];
  /** Cách gọi cả quãng khi các quãng con cùng một kết quả: "hai năm tới" */
  mocChung?: string;
  /** "Bao giờ", "năm nào", "tháng nào": mốc đã chọn, `namXem` / `cuaSo` / `moc` là của mốc ấy */
  quet?: QuetKe;
  /** Hỏi chọn một trong hai: "ở lại chỗ cũ", "chuyển việc" */
  haiVe?: [string, string];
}

export interface ChuyenKe {
  sao: string;
  hoa: ChamGom['hoa'];
  lop: Lop;
  nhom: NhomChuyen;
  /** Câu đủ, đọc lên được: sao, hoá, rơi vào đâu, chuyện hay gặp */
  cau: string;
}

export interface DeKeHan {
  nhom: NhomChuyen | null;
  /** Mã kết quả, chỉ cho vết và phép đo */
  ma: DocCung['ma'][];
  /** 1 thuận, 0 lẫn lộn, -1 khó; dùng cho sổ kết luận */
  phia: 1 | 0 | -1;
  traLoi: string[];
  chuyen: ChuyenKe[];
  veNguoi: string | null;
  /** Câu nhắc năm mới qua Tết mới bắt đầu */
  nhacTet: string | null;
  noiTiep: boolean;
  /** Hỏi "vì sao" về câu vừa trả lời */
  hoiVi: boolean;
  nguoiHoi: string;
  /** Mẫu lời và câu gợi hỏi tiếp riêng của đề; thiếu thì lấy theo chuyện và quãng đang hỏi */
  mau?: MauKe[];
  chip?: string[];
}

const hoaDau = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const ngay = (iso: string) => `${Number(iso.slice(8, 10))}/${Number(iso.slice(5, 7))}`;

function tenCungGoc(laSo: LaSo, chi: number): string {
  return laSo.cungs.find((c) => c.chiIndex === chi)?.tenCung ?? '';
}

/** "Chiếu vào cha mẹ" nghe như chiếu vào người: nói là vào chuyện cha mẹ */
const KHONG_THEM_CHUYEN = new Set<NhomChuyen>(['minh', 'viec', 'khoe', 'tinh', 'hun', 'di', 'long']);
const VAO_CHUYEN = (nhom: NhomChuyen) => (KHONG_THEM_CHUYEN.has(nhom) ? '' : nhom === 'sep' ? 'chuyện với ' : 'chuyện ') + TEN_CHUYEN[nhom];

function cuaLop(c: Pick<ChamGom, 'lop'>, b: BanLop, mocThang: string): string {
  if (c.lop === 'goc') return 'gốc trong lá số';
  if (c.lop === 'dai-van') return b.daiVan ? `của vận ${b.daiVan.tuTuoi}-${b.daiVan.denTuoi} tuổi` : 'của vận này';
  return c.lop === 'nam' ? `của năm ${b.namXem}` : `của ${mocThang}`;
}

/**
 * Rơi vào đâu. Chỉ gọi tên cung khi sao nằm ở cung GỐC mang tên ấy: cùng một ô trên bản năm mang tên khác,
 * gọi lẫn thì người mở lá số ra xem sẽ thấy Celes nói sai.
 */
function roiVao(c: ChamGom, laSo: LaSo, nhom: NhomChuyen): string {
  const cung = CUNG_CUA_NHOM[nhom];
  if (c.chinh.ban === 'goc') {
    return c.chinh.quanHe === 'ngay-cung'
      ? `nằm ngay cung ${cung}`
      : `nằm ở cung ${tenCungGoc(laSo, c.chiIndex)}, chiếu thẳng sang cung ${cung}`;
  }
  return `${c.chinh.quanHe === 'ngay-cung' ? 'rơi đúng vào' : 'chiếu thẳng vào'} ${VAO_CHUYEN(nhom)}`;
}

export function keChuyen(d: DocCung, b: BanLop, laSo: LaSo, nhom: NhomChuyen, mocThang: string, toiDa: number): ChuyenKe[] {
  return keCacCham(chonChuyen(d, toiDa), b, laSo, nhom, mocThang).concat(keXungMenh(d, b, mocThang, nhom, toiDa));
}

/** Chuyện đứng cùng phía với kết luận: xấu thì là Hoá Kỵ, không xấu thì là ba hoá còn lại */
const cungPhia = (d: DocCung) => (c: ChamGom) => PHIA[d.ma] === 0 || (PHIA[d.ma] < 0) === (c.hoa === 'Hóa Kỵ');

/** Quãng được chọn trong nhiều năm, nhiều tháng: chỉ kể chuyện sinh ra kết luận, chuyện trái phía làm câu chọn nghe vô lý */
function keQuangChon(d: DocCung, b: BanLop, laSo: LaSo, nhom: NhomChuyen, mocThang: string, toiDa: number): ChuyenKe[] {
  const ds = chonChuyen(d, 3);
  const cung = ds.filter(cungPhia(d));
  const ke = keCacCham((cung.length ? cung : ds).slice(0, toiDa), b, laSo, nhom, mocThang);
  return cung.length ? ke : ke.concat(keXungMenh(d, b, mocThang, nhom, PHIA[d.ma] < 0 ? 2 : 1));
}

/** Tháng dương có hai nửa khác nhau: mỗi nửa kể một chuyện riêng của nửa ấy, không kể một chuyện hai lần */
function keMoiNua(doc: readonly DocCung[], b: readonly BanLop[], laSo: LaSo, nhom: NhomChuyen, tenThang: (i: number) => string): ChuyenKe[] {
  const khoa = (c: ChamGom) => c.sao + c.hoa;
  const daKe = new Set<string>();
  return doc.flatMap((d, i) => {
    const kia = new Set(doc.flatMap((x, k) => (k === i ? [] : x.cham.map(khoa))));
    const hang = (c: ChamGom) => (cungPhia(d)(c) ? 4 : 0) + (kia.has(khoa(c)) ? 0 : 2) + (c.lop === 'thang' ? 1 : 0);
    const c = d.cham
      .filter((x) => x.chinh.quanHe !== 'tam-hop' && !daKe.has(khoa(x)) && chuyenCua(x.sao, x.hoa, nhom))
      .sort((x, y) => hang(y) - hang(x) || y.diem - x.diem)[0];
    if (!c || (PHIA[d.ma] !== 0 && !cungPhia(d)(c))) return [];
    daKe.add(khoa(c));
    return keCacCham([c], b[i], laSo, nhom, tenThang(i));
  });
}

/** Hỏi một năm mà mọi chuyện đều của cả vận, hỏi một tháng mà mọi chuyện đều của cả năm: nói rõ, kẻo tưởng riêng quãng ấy mới có */
function cauKeoDai(chuyen: readonly ChuyenKe[], cap: CapHoi, laSo: LaSo, namXem: number, moc: string): string[] {
  if (!chuyen.length || cap === 'dai-van' || chuyen.some((c) => c.lop === cap || c.lop === 'goc')) return [];
  if (chuyen.some((c) => c.lop === 'nam')) return [`Chuyện này kéo dài cả năm, không riêng gì ${moc}.`];
  const { daiVan } = cungDaiVan(laSo, namXem - laSo.thongTin.amLich.nam + 1) ?? {};
  return daiVan ? [`Chuyện này kéo dài suốt từ ${daiVan.tuTuoi} tới ${daiVan.denTuoi} tuổi, không riêng gì ${moc}.`] : [];
}

function keCacCham(ds: readonly ChamGom[], b: BanLop, laSo: LaSo, nhom: NhomChuyen, mocThang: string): ChuyenKe[] {
  const daKe = new Set<string>();
  return ds.flatMap((c) => {
    const chuyen = chuyenCua(c.sao, c.hoa, nhom);
    // Hai lớp cùng một sao một hoá thì chuyện giống hệt nhau, kể một lần
    if (!chuyen || daKe.has(c.sao + c.hoa)) return [];
    // Một sao mang hai hoá ở hai lớp: nói rõ là mang thêm, kẻo người đọc thấy hai câu chỏi nhau
    const them = [...daKe].some((k) => k.startsWith(c.sao)) ? 'còn mang thêm' : 'mang';
    daKe.add(c.sao + c.hoa);
    return [{ sao: c.sao, hoa: c.hoa, lop: c.lop, nhom, cau: `${c.sao} ${them} ${c.hoa} ${cuaLop(c, b, mocThang)}, ${roiVao(c, laSo, nhom)}: ${chuyen}.` }];
  });
}

/** Kết luận bị kéo xuống vì Hoá Kỵ xung cung Mệnh thì phải kể đúng Hoá Kỵ ấy, trừ khi nó đã có mặt trong chuyện */
function keXungMenh(d: DocCung, b: BanLop, mocThang: string, nhom: NhomChuyen, toiDa: number): ChuyenKe[] {
  const x = d.xungMenh;
  if (!x || nhom === 'minh' || toiDa < 2 || PHIA[d.ma] > 0 || d.cham.some((c) => c.sao === x.sao && c.lop === x.lop && c.chinh.quanHe !== 'tam-hop')) return [];
  const chuyen = chuyenCua(x.sao, x.hoa, 'minh');
  return chuyen ? [{ sao: x.sao, hoa: x.hoa, lop: x.lop, nhom: 'minh', cau: `Bản thân bạn cũng dễ mệt vì chuyện khác: ${x.sao} mang ${x.hoa} ${cuaLop(x, b, mocThang)}, chiếu thẳng vào ${TEN_CHUYEN.minh}, ${chuyen}.` }] : [];
}

/** Vì sao gọi là năm cưới: đúng hai chỗ rơi của Hoá Lộc và Hoá Kỵ trong năm ấy */
function keNamCuoi(b: BanLop, laSo: LaSo): ChuyenKe[] {
  const d = dauHieuCuoi(b);
  if (!d) return [];
  const { loc, ky } = d;
  const ke = (h: typeof loc, cau: string): ChuyenKe => ({ sao: h.sao, hoa: h.hoa, lop: h.lop, nhom: 'duyen', cau });
  const mang = (h: typeof loc) => `${h.sao} mang ${h.hoa}`;
  if (!ky) return [ke(loc, `${mang(loc)} của năm ${b.namXem} rơi đúng vào chính bạn: ai đang độc thân mà gặp năm như vậy thì hay có chuyện cưới hỏi.`)];
  const cungLoc = tenCungGoc(laSo, loc.chiIndex);
  return [
    ke(loc, `Cung ${cungLoc} năm ${b.namXem} có ${mang(loc)}${cungLoc === 'Phu Thê' ? '' : ', lợi cho cung Phu Thê'}: chuyện hai người được vun vào.`),
    ke(ky, `Cùng năm đó ${mang(ky)} vào cung ${tenCungGoc(laSo, ky.chiIndex)}. Hai chuyện này cùng đến thì thường là năm cưới.`),
  ];
}

/** Một nét của người hỏi, từ sao chính ở cung Mệnh; mượn sao cung đối thì bỏ qua cho khỏi phải giải thích */
function netNguoi(laSo: LaSo): string | null {
  const menh = laSo.cungs.find((c) => c.tenCung === 'Mệnh');
  for (const s of menh?.sao ?? []) {
    const n = netCuaSao(s.ten, s.doSang ?? undefined);
    if (n) return `Cung Mệnh của bạn có ${s.ten}: ${n.net}.`;
  }
  return null;
}



/** Trẻ con chưa có việc làm, tiền riêng hay chuyện vợ chồng, đọc những chuyện ấy ra là nói sai người */
const NHOM_TRE_EM: NhomChuyen[] = ['hoc', 'khoe', 'chaMe', 'ban', 'long'];

export function laTreEm(b: BanLop, cap: CapHoi): boolean {
  return cap === 'dai-van' ? (b.daiVan?.tuTuoi ?? 99) < 12 : b.tuoiAm < 16;
}

/** Hỏi chung về một quãng: chuyện tốt nhất và chuyện khó nhất. Trang Hành trình đọc cùng hàm này. */
export function docChung(b: BanLop, cap: CapHoi) {
  const doc = (nhom: NhomChuyen) => ({ nhom, d: docCungTheoLop(b, cap, CUNG_CUA_NHOM[nhom]) });
  const tre = laTreEm(b, cap);
  const ds = (tre ? NHOM_TRE_EM : NHOM_HOI_CHUNG).map(doc);
  const xep = [...ds].sort((x, y) => hangCua(y.d) - hangCua(x.d));
  const cuoi = xep[xep.length - 1];
  // Chuyện nổi nhất: chỗ bị chạm nặng nhất và có câu để kể, bất kể tốt xấu
  const nang = (x: (typeof ds)[number]) => chonChuyen(x.d, 1).reduce((t, c) => t + (chuyenCua(c.sao, c.hoa, x.nhom) ? c.diem : 0), 0);
  const nhat = (xs: typeof ds) => [...xs].sort((x, y) => nang(y) - nang(x))[0];
  const chung = nhat(ds);
  // Các chuyện hay hỏi đều không bị chạm thì tìm sang những chuyện còn lại
  const dau = nang(chung) > 0 || tre ? chung : nhat([chung, ...NHOM_CHUYEN.filter((n) => !NHOM_HOI_CHUNG.includes(n)).map(doc)]);
  return { cuoi, tot: PHIA[xep[0].d.ma] > 0 ? xep[0] : null, xau: PHIA[cuoi.d.ma] < 0 ? cuoi : null, dau };
}

/** Người hỏi đang than: kể chỗ khó nhất chứ không kể chỗ nổi nhất */
const THAN_XUI = /(?<![\p{L}])(?:hỏng|xui|đen đủi|thất bại|trắc trở|lận đận|khổ|không ra gì|không thành|chán)(?![\p{L}])/iu;
const co = (chu: string) => new RegExp(`(?<![\\p{L}])(?:${chu})(?![\\p{L}])`, 'iu');
/** Bỏ chỗ đang có để ra ngoài */
const RA_DI = co('chuyển|nghỉ|nhảy|đổi|ra đi|rời|bỏ|đi|ra riêng|ra ngoài');
/** Bỏ tiền hoặc gánh thêm một việc lớn */
const LAM_LON = co('mở|vay|mua|đầu tư|hùn|xây|ký|kinh doanh|làm riêng|bán|cưới|sinh|nhận|góp');
const GIU_YEN = co('ở lại|ở nhà|giữ|để dành|tiết kiệm|thuê|chờ|đợi|tiếp tục|làm thuê|để đó|thôi|ở yên|không');

/**
 * Hỏi chọn một trong hai. Ở lại hay đi: chỗ đang có xem ở chuyện đang hỏi, chỗ mới xem ở cung Thiên Di; chỉ so tốt hay
 * xấu, đi không khá hơn thì ở lại vì đi còn tốn công. Bỏ tiền hay giữ tiền: chuyện đang hỏi tốt thì bỏ ra được, chưa tốt
 * thì giữ lại. Lá số không thấy hai bên khác nhau thì nói vậy. Đây là cách cân của Celes, sách không có sẵn.
 */
export function canHaiVe(haiVe: [string, string], nhom: NhomChuyen, b: BanLop, cap: CapHoi, moc: string) {
  const [x, y] = haiVe.map((s) => s.trim().replace(/[?.!]+$/u, ''));
  const doc = (n: NhomChuyen) => ({ nhom: n, d: docCungTheoLop(b, cap, CUNG_CUA_NHOM[n]) });
  const chinh = doc(nhom);
  const hon = (a: string, k: string) => `${hoaDau(moc)} ${a} có lợi cho bạn hơn là ${k}.`;
  const ngang = `${hoaDau(moc)} ${x} hay ${y} thì với bạn cũng gần như nhau.`;
  const giu = [x, y].map((s) => GIU_YEN.test(s));
  if (giu[0] === giu[1]) return { cau: ngang, them: null, doc: chinh, chon: null };
  const [o, di] = giu[0] ? [x, y] : [y, x];
  if (nhom !== 'di' && !LAM_LON.test(di) && RA_DI.test(di)) {
    const [pc, pn] = [PHIA[chinh.d.ma], PHIA[doc('di').d.ma]];
    const them = pn > 0 ? (pc > 0 ? 'Ra ngoài thì bạn cũng có người giúp, chỉ là chỗ đang có đã tốt rồi.' : 'Ra ngoài lúc này bạn dễ gặp người giúp.')
      : pn < 0 ? 'Ra ngoài lúc này bạn dễ gặp trục trặc.' : null;
    const cau = pn > pc ? hon(di, o) : pn < pc || pc > 0 ? hon(o, di) : `${hoaDau(moc)} mình không thấy ${di} sẽ khá hơn ${o}.`;
    return { cau, them, doc: chinh, chon: pn > pc ? di : o };
  }
  const { ma } = chinh.d;
  const chon = PHIA[ma] > 0 ? di : ma === 'khong-dong' || ma === 'co-nguoi-giup' ? null : o;
  return { cau: chon ? hon(chon, chon === di ? o : di) : ngang, them: null, doc: chinh, chon };
}

/** Tháng dương phủ hai tháng âm: tháng âm chiếm nhiều ngày hơn */
function thangDai(cuaSo: readonly CuaSoAm[]): number {
  const dai = (w: CuaSoAm) => Date.parse(w.denNgay) - Date.parse(w.tuNgay);
  return cuaSo.reduce((g, w, k) => (dai(w) > dai(cuaSo[g]) ? k : g), 0);
}

/** Đề kể cho một quãng; null khi không có gì để kể (đường cũ trả lời) */
export const HOI_VI_SAO = /(?<![\p{L}])(?:vì sao|tại sao|sao lại|sao (?:bạn|celes) (?:nói|biết|nghĩ)|dựa vào đâu|căn cứ (?:vào )?đâu)(?![\p{L}])/iu;

export function dungDeKeHan(v: DauVaoKeHan): DeKeHan | null {
  const { laSo, cap, nhom, moc } = v;
  const cuaSoDu = cap === 'thang' ? (v.cuaSo ?? []) : [];
  const conLai = v.homNay ? cuaSoDu.filter((w) => w.denNgay >= v.homNay!) : cuaSoDu;
  const cuaSo = conLai.length ? conLai : cuaSoDu;
  if (cap === 'thang' && !cuaSo.length) return null;
  const cacQuang = v.cacQuang?.length ? v.cacQuang : null;
  const ban = cuaSo.length
    ? cuaSo.map((w) => dungBanLop(laSo, w.namAm, w.thangAm))
    : (cacQuang ?? [v]).map((q) => dungBanLop(laSo, q.namXem));

  const traLoi: string[] = [];
  const chuyen: ChuyenKe[] = [];
  const ma: DocCung['ma'][] = [];
  const canh = canhCuaCau(v.cauChuDe ?? v.cauHoi, nhom);
  const caiNhau = laCaiNhau(v.cauChuDe ?? v.cauHoi);
  const ketLuan = (n: NhomChuyen, m: DocCung['ma'], q: string) => (canh && n === nhom ? cauTheoCanh(canh, m, q) : cauTraLoi(n, m, q));

  if (v.quet) {
    const n = nhom ?? 'minh';
    const doc = ban.map((b) => docCungTheoLop(b, cap, CUNG_CUA_NHOM[n]));
    // Câu chọn nói theo nửa tháng khó hơn thì chuyện cũng phải lấy ở nửa ấy
    const dai = thangDai(cuaSo);
    const i = doc.reduce((g, d, k) => (PHIA[d.ma] < PHIA[doc[g].ma] ? k : g), dai);
    ma.push(...doc.map((d) => d.ma));
    traLoi.push(...cauQuetKe(v.quet, nhom, TEN_CHUYEN[n]));
    if (v.quet.chon.dauHieu && laHoiCuoi(v.cauChuDe ?? v.cauHoi)) chuyen.push(...keNamCuoi(ban[0], laSo));
    chuyen.push(...keQuangChon(doc[i], ban[i], laSo, n, cuaSo[i] ? `tháng ${cuaSo[i].thangAm} âm` : moc, chuyen.length ? 1 : 2));
  } else if (cacQuang) {
    const doc = ban.map((b) => (nhom ? { nhom, d: docCungTheoLop(b, cap, CUNG_CUA_NHOM[nhom]) } : null));
    // Hỏi chung thì mỗi quãng lấy chuyện nổi nhất của nó
    const ds = doc.map((x, i) => x ?? docChung(ban[i], cap)[THAN_XUI.test(v.cauHoi) ? 'cuoi' : 'dau']);
    const motLoi = ds.length > 1 && ds.every((x) => x.nhom === ds[0].nhom && x.d.ma === ds[0].d.ma);
    ds.forEach((x, i) => {
      ma.push(x.d.ma);
      if (!motLoi || i === 0) traLoi.push(ketLuan(x.nhom, x.d.ma, motLoi ? (v.mocChung ?? moc) : cacQuang[i].moc));
      chuyen.push(...keChuyen(x.d, ban[i], laSo, x.nhom, cacQuang[i].moc, i === 0 ? 2 : 1).filter((c) => !chuyen.some((k) => k.cau === c.cau)));
    });
    // Hỏi chung quãng dài: quãng đầu nói thêm chỗ tốt nhất hoặc khó nhất
    if (!nhom && ds.length === 1) {
      const { tot, xau } = docChung(ban[0], cap);
      for (const x of [tot, xau]) if (x && x.nhom !== ds[0].nhom) traLoi.push(cauTraLoi(x.nhom, x.d.ma, cacQuang[0].moc));
    }
  } else if (nhom && v.haiVe) {
    const i = thangDai(cuaSo);
    const b = ban[i];
    const mocChuyen = cuaSo[i] ? `tháng ${cuaSo[i].thangAm} âm` : moc;
    const c = canHaiVe(v.haiVe, nhom, b, cap, moc);
    ma.push(c.doc.d.ma);
    traLoi.push(c.cau, cauTraLoi(nhom, c.doc.d.ma, moc), ...(c.them ? [c.them] : []));
    chuyen.push(...keChuyen(c.doc.d, b, laSo, nhom, mocChuyen, 2));
  } else if (nhom) {
    const doc = ban.map((b) => docCungTheoLop(b, cap, CUNG_CUA_NHOM[nhom]));
    const doiChieu = doc.length > 1 && doc.some((d) => PHIA[d.ma] !== PHIA[doc[0].ma]);
    if (doiChieu) {
      doc.forEach((d, i) => {
        const w = cuaSo[i];
        const quang = `từ ${ngay(w.tuNgay)} tới ${ngay(w.denNgay)}`;
        ma.push(d.ma);
        traLoi.push(ketLuan(nhom, d.ma, quang));
      });
      chuyen.push(...keMoiNua(doc, ban, laSo, nhom, (i) => `tháng ${cuaSo[i].thangAm} âm`));
    } else {
      // Hai tháng âm cùng một phía: kể tháng phủ nhiều ngày hơn là đủ
      const i = thangDai(cuaSo);
      ma.push(doc[i].ma);
      const ke = keChuyen(doc[i], ban[i], laSo, nhom, cuaSo[i] ? `tháng ${cuaSo[i].thangAm} âm` : moc, 3);
      traLoi.push(ketLuan(nhom, doc[i].ma, moc), ...cauKeoDai(ke, cap, laSo, v.namXem, moc));
      chuyen.push(...ke);
    }
  } else {
    const i = thangDai(cuaSo);
    const { tot, xau, dau } = docChung(ban[i], cap);
    const mocThang = cuaSo[i] ? `tháng ${cuaSo[i].thangAm} âm` : moc;
    // Người ta hỏi chuyện xấu thì nói chuyện xấu trước
    for (const x of kieuHoi(v.cauHoi) === 'chuyen-xau' ? [xau, tot] : [tot, xau]) {
      if (!x) continue;
      ma.push(x.d.ma);
      traLoi.push(cauTraLoi(x.nhom, x.d.ma, moc));
      chuyen.push(...keChuyen(x.d, ban[i], laSo, x.nhom, mocThang, tot && xau ? 1 : 2));
    }
    if (!ma.length) {
      // Chỉ nói không có chuyện gì lớn khi thật sự không hoá nào chạm tới (tập 1, dòng 8466)
      ma.push(dau.d.ma);
      traLoi.push(dau.d.ma === 'khong-dong' ? cauTraLoi('minh', 'khong-dong', moc) : cauTraLoi(dau.nhom, dau.d.ma, moc));
      chuyen.push(...keChuyen(dau.d, ban[i], laSo, dau.nhom, mocThang, 2));
    }
  }

  if (nhom && v.nhomKem && v.nhomKem !== nhom) {
    const b = ban[ban.length - 1];
    const d = docCungTheoLop(b, cap, CUNG_CUA_NHOM[v.nhomKem]);
    const w = cuaSo[cuaSo.length - 1];
    if (chuyen.length > 2) chuyen.length = 2;
    chuyen.push(...keChuyen(d, b, laSo, v.nhomKem, w ? `tháng ${w.thangAm} âm` : moc, 1));
  }

  // Chuyện người ta hỏi không có gì mới: nói thẳng như vậy, rồi chỉ sang chuyện đáng để ý nhất của quãng này
  if (nhom && !chuyen.length && caiNhau) {
    // Đưa chuyện của cung khác vào đây là model gán nó thành lý do hai người cãi nhau
    traLoi.push(`${hoaDau(moc)} lá số không thấy có gì mới khiến hai người cãi nhau, phần nhiều là từ việc hằng ngày trong nhà mà ra.`);
  } else if (nhom && !chuyen.length && !v.quet) {
    const { dau } = docChung(ban[0], cap);
    const w = cuaSo[0];
    const ke = keChuyen(dau.d, ban[0], laSo, dau.nhom, w ? `tháng ${w.thangAm} âm` : moc, 1);
    if (ke.length) traLoi.push(`Chuyện đáng để ý hơn ${moc} là ${TEN_CHUYEN[dau.nhom]}.`);
    chuyen.push(...ke);
  }

  // Lượt sau: chuyện nào Celes kể rồi thì nhường chỗ cho chuyện chưa kể
  const daKe = v.lichSu.filter((t) => t.vaiTro === 'tro-ly').map((t) => t.noiDung).join('\n');
  const moi = chuyen.filter((c) => !(daKe.includes(c.sao) && daKe.includes(c.hoa)));
  const hoiVi = !!daKe && HOI_VI_SAO.test(v.cauHoi);
  const noiTiep = !!daKe && !hoiVi && moi.length < chuyen.length;

  const tuoi = v.namXem - laSo.thongTin.amLich.nam + 1;
  const { daiVan } = cungDaiVan(laSo, tuoi) ?? {};
  const van = daiVan ? `, đang ở vận ${daiVan.tuTuoi}-${daiVan.denTuoi} tuổi` : '';
  const phiaDs = ma.map((m) => PHIA[m]);
  return {
    nhom,
    ma,
    phia: phiaDs.every((p) => p === phiaDs[0]) ? phiaDs[0] : 0,
    traLoi,
    chuyen: noiTiep && moi.length ? moi : chuyen,
    // Nét người chỉ nói khi hỏi chung hoặc hỏi về chính mình; kèm vào mọi câu là model suy ra tính cách không có trong lá số
    veNguoi: daKe || (nhom && nhom !== 'minh') ? null : netNguoi(laSo),
    nhacTet: v.chuaTet && !daKe.includes('Tết') ? `Năm ${canChiCuaNam(v.namXem)} qua Tết mới bắt đầu, từ giờ tới đó vẫn còn trong năm cũ.` : null,
    noiTiep,
    hoiVi,
    nguoiHoi: `${v.gioiTinh}, năm ${v.namXem} là ${tuoi} tuổi (tuổi ta)${van}`,
  };
}

/** Bài do mã ghép khi model hỏng hoặc kể sai dữ kiện: kết quả trước, rồi chuyện */
export function baiGhepSan(de: DeKeHan): string {
  return [...de.traLoi, ...de.chuyen.slice(0, 2).map((c) => hoaDau(c.cau)), ...(de.nhacTet ? [de.nhacTet] : [])].join(' ');
}

/** Lời gửi model: giọng và hai mẫu ở `system`, đề kể ở `user` */
export function loiGoiKeHan(de: DeKeHan, v: DauVaoKeHan): { system: string; user: string } {
  const mau = (de.mau ?? chonMau(de.nhom, v.cauHoi)).map((m) => `Người ta hỏi: ${m.hoi}\nCeles nhắn: ${m.dap}`);
  const truoc = v.lichSu.slice(-3).map((t) => `${t.vaiTro === 'tro-ly' ? 'Celes' : 'Người hỏi'}: ${t.noiDung.slice(0, 500)}`);
  const user = [
    ...(truoc.length ? [`Vừa nói với nhau:\n${truoc.join('\n')}\n`] : []),
    `Người hỏi: ${de.nguoiHoi}.`,
    `Câu hỏi: ${v.cauHoi}`,
    ...(v.daQua ? [`${hoaDau(v.moc)} đã qua rồi, nên kể như chuyện đã xảy ra.`] : []),
    ...(v.nang ? ['Người hỏi đang mệt vì chuyện này. Nói nhẹ nhàng, không đùa.'] : []),
    '',
    'Mình đã xem lá số:',
    ...de.traLoi,
    ...de.chuyen.map((c) => `- ${c.cau}`),
    ...(de.veNguoi ? [`- ${de.veNguoi}`] : []),
    ...(de.nhacTet ? [`- ${de.nhacTet}`] : []),
    '',
    ...(de.noiTiep ? ['Những điều vừa nói ở trên thì đừng kể lại, đi thẳng vào điều mới hỏi.'] : []),
    ...(de.hoiVi ? ['Người hỏi muốn biết vì sao mình nói vậy. Giải thích sao nào mang gì, ở cung nào, nên mới ra chuyện ấy, nói khác lần trước.'] : []),
    'Celes nhắn:',
  ].join('\n');
  return { system: `${LOI_DAN_KE_HAN}\n\nVài lần Celes đã trả lời người khác:\n\n${mau.join('\n\n')}`, user };
}
