/**
 * KỂ CHUYỆN HẠN (CELES-120, CEL-211): đường trả lời riêng cho câu hỏi về vận, năm, tháng.
 *
 * Mã tính xong kết quả bằng Tứ Hoá theo lớp (`tu-hoa-lop.ts`) và lấy sẵn chuyện hay gặp (`nghia-sao-hoa`).
 * Model chỉ kể lại bằng giọng Celes. Mọi chuỗi tới model đều là câu nói thường: mã `MaHan` không bao giờ
 * thành chữ, vì model rẻ chép lại đúng chữ nó thấy ("năm nay yên" sinh ra từ đó).
 */

import { cungDaiVan, type LaSo } from '@/lib/tuvi/ansao';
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
  canCuaThang,
  hangCua,
  hoaRiengNam,
  saoHaiHoa,
} from '@/lib/tuvi/tu-hoa-lop';
import { canCuaNam } from '@/lib/tuvi/tu-hoa-han';
import { cauCapGoc, cauCapHoa, cauTraLoi, chuyenCua, CUNG_CUA_NHOM, NHOM_CHUYEN, saoCoi, VIEC_LUC_TIM_VIEC, type NhomChuyen } from '@/lib/tuvi/nghia-sao-hoa';
import type { TinNhan } from '@/lib/ai/prompt';
import type { ChuDe } from '../planner';
import type { VaiNguoi } from './doi-tuong';
import { canhCuaHoiThoai, cauTheoCanh, laCaiNhau } from './cau-theo-canh';
import { tinhTrang, TRONG_NHA, type MucHoi } from './nhieu-chuyen';
import { chonMau, kieuHoi, LOI_DAN_KE_HAN, LOI_DAN_NHIEU_CHUYEN, MAU_NHIEU_CHUYEN, type MauKe } from './giong-ke-han';
import { cauQuetKe, dauHieuCuoi, laHoiCuoi, type QuetKe } from './quet-ke';
import { dauHieuNam, type HoaDaKe, type PhiaKe } from './ghep-dau-hieu';
import { cuaSoAmCuaThangDuong, type CuaSoAm } from './thang-am';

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
  /(?:lấy|có|gặp|tìm|kiếm)\s+(?:được\s+)?(?:chồng|vợ|người yêu|người mới|bạn trai|bạn gái|ai|một nửa)|(?<![\p{L}])(?:kết hôn|cưới|độc thân|ế|hết cô đơn|có đôi)(?![\p{L}])/iu;

export const TEN_CHUYEN: Record<NhomChuyen, string> = {
  minh: 'chính bạn', viec: 'công việc', hoc: 'học hành', tien: 'tiền bạc', tinh: 'chuyện hai người', duyen: 'tình duyên',
  nha: 'nhà cửa', khoe: 'sức khoẻ', chaMe: 'cha mẹ', sep: 'cấp trên', con: 'con cái', hun: 'chuyện hùn vốn',
  ban: 'bạn bè, đồng nghiệp', anhEm: 'anh chị em', di: 'chuyện đi xa', long: 'tinh thần',
};

export function nhomCuaCau(v: { cauHoi: string; maViec?: string; vai?: VaiNguoi | null; chuDe: ChuDe; lichSu?: readonly TinNhan[] }): NhomChuyen | null {
  if (laCaiNhau(v.cauHoi)) return 'tinh';
  const n = (v.vai ? NHOM_CUA_VAI[v.vai] : null) ?? (v.maViec ? NHOM_CUA_VIEC[v.maViec] : null) ?? NHOM_CUA_CHU_DE[v.chuDe];
  if (n !== 'tinh' || v.vai) return n ?? null;
  const tt = tinhTrang(v.cauHoi, v.lichSu ?? []);
  return tt === 'mot-minh' || CON_MOT_MINH.test(v.cauHoi) ? 'duyen' : 'tinh';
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
  /** Hỏi nhiều chuyện một lúc ("tổng quan", "công việc, tình cảm, gia đình"): kể đủ từng chuyện, theo thứ tự này */
  cacChuyen?: MucHoi[] | null;
  /** Đã nghe rồi, giờ muốn nghe rõ hơn */
  ky?: boolean;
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
  /** Câu đủ, đọc lên được: sao, hoá, rơi vào đâu, sao ấy coi việc gì, nên sinh ra chuyện gì */
  cau: string;
  /** Hoá của năm mà sao này mang thêm, đã kể nối trong cùng câu */
  them?: ChamGom['hoa'];
  /** Hoá sao này vốn mang trong lá số gốc, đã kể nối trong cùng câu */
  goc?: ChamGom['hoa'];
}

export interface DeKeHan {
  nhom: NhomChuyen | null;
  /** Mã kết quả, chỉ cho vết và phép đo */
  ma: DocCung['ma'][];
  /** 1 thuận, 0 lẫn lộn, -1 khó; dùng cho sổ kết luận */
  phia: 1 | 0 | -1;
  traLoi: string[];
  chuyen: ChuyenKe[];
  /** Tiểu hạn, lưu niên đại vận và sao lưu của năm, đã nối với điều đang hỏi */
  dauHieu: string[];
  /** Hoá được nhắc trong lời đọc tiểu hạn mà không nằm ở `chuyen` */
  hoaThem?: HoaDaKe[];
  veNguoi: string | null;
  /** Câu nhắc năm mới qua Tết mới bắt đầu */
  nhacTet: string | null;
  /** Năm mà câu nhắc Tết nói tới */
  namTet?: number;
  noiTiep: boolean;
  /** Bài kể đủ nhiều chuyện, được dài hơn một câu hỏi thường */
  nhieuChuyen?: boolean;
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

function cuaLop(c: Pick<ChamGom, 'lop'>, b: BanLop, mocThang: string): string {
  if (c.lop === 'goc') return 'gốc trong lá số';
  if (c.lop === 'dai-van') return b.daiVan ? `của vận ${b.daiVan.tuTuoi}-${b.daiVan.denTuoi} tuổi` : 'của vận này';
  return c.lop === 'nam' ? `của năm ${b.namXem}` : `của ${mocThang}`;
}

/**
 * Rơi vào đâu: luôn gọi tên cung rồi nói ngay cung ấy lo chuyện gì. "Rơi vào công việc" thì người đọc không biết là
 * rơi vào đâu. Cung của năm khác chỗ với cung gốc cùng tên, nên phải nói rõ là cung của năm hay của vận, kẻo người mở
 * lá số ra xem thấy Celes nói sai.
 */
function roiVao(c: ChamGom, b: BanLop, laSo: LaSo, nhom: NhomChuyen, mocThang: string): string {
  const nghia = `(${TEN_CHUYEN[nhom]})`;
  const cung = CUNG_CUA_NHOM[nhom];
  const { ban, quanHe } = c.chinh;
  if (ban === 'goc') {
    return quanHe === 'ngay-cung'
      ? `nằm ngay cung ${cung} ${nghia}`
      : `nằm ở cung ${tenCungGoc(laSo, c.chiIndex)}, chiếu thẳng sang cung ${cung} ${nghia}`;
  }
  const cua = ban !== c.lop ? cuaLop({ lop: ban }, b, mocThang) : ban === 'dai-van' ? 'của vận ấy' : ban === 'nam' ? 'của năm' : 'của tháng';
  return `${quanHe === 'ngay-cung' ? 'rơi đúng vào' : 'chiếu thẳng sang'} cung ${cung} ${cua} ${nghia}`;
}

export function keChuyen(d: DocCung, b: BanLop, laSo: LaSo, nhom: NhomChuyen, mocThang: string, toiDa: number): ChuyenKe[] {
  return keCacCham(chonChuyen(d, toiDa), b, laSo, nhom, mocThang, d.cap).concat(keXungMenh(d, b, mocThang, nhom, toiDa));
}

/** Chuyện đứng cùng phía với kết luận: xấu thì là Hoá Kỵ, không xấu thì là ba hoá còn lại */
const cungPhia = (d: DocCung) => (c: ChamGom) => PHIA[d.ma] === 0 || (PHIA[d.ma] < 0) === (c.hoa === 'Hóa Kỵ');

/** Quãng được chọn trong nhiều năm, nhiều tháng: chỉ kể chuyện sinh ra kết luận, chuyện trái phía làm câu chọn nghe vô lý */
function keQuangChon(d: DocCung, b: BanLop, laSo: LaSo, nhom: NhomChuyen, mocThang: string, toiDa: number): ChuyenKe[] {
  const ds = chonChuyen(d, 3);
  const cung = ds.filter(cungPhia(d));
  const ke = keCacCham((cung.length ? cung : ds).slice(0, toiDa), b, laSo, nhom, mocThang, d.cap);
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

/** Chuyện có phần của riêng năm (hay tháng) đang hỏi */
const cuaRieng = (c: ChuyenKe, cap: CapHoi) => c.lop === cap || (cap === 'nam' && !!c.them);

/** Hỏi một năm mà mọi chuyện đều của cả vận, hỏi một tháng mà mọi chuyện đều của cả năm: nói rõ, kẻo tưởng riêng quãng ấy mới có */
function cauKeoDai(chuyen: readonly ChuyenKe[], cap: CapHoi, laSo: LaSo, namXem: number, moc: string): string[] {
  if (!chuyen.length || cap === 'dai-van' || chuyen.some((c) => cuaRieng(c, cap) || c.lop === 'goc')) return [];
  if (chuyen.some((c) => c.lop === 'nam')) return [`Chuyện này kéo dài cả năm, không riêng gì ${moc}.`];
  const { daiVan } = cungDaiVan(laSo, namXem - laSo.thongTin.amLich.nam + 1) ?? {};
  return daiVan ? [`Chuyện này kéo dài suốt từ ${daiVan.tuTuoi} tới ${daiVan.denTuoi} tuổi, không riêng gì ${moc}.`] : [];
}

/**
 * Hỏi một năm mà mọi chuyện đều của cả vận thì năm nào nghe cũng giống năm nào. Tháng thì mỗi năm một khác: chỉ ra
 * tháng thuận nhất và tháng khó nhất cho đúng chuyện đang hỏi, để người ta biết lúc nào mà làm, lúc nào mà tránh.
 * Tháng nào không có hoá của chính tháng ấy chạm tới thì không gọi tên, vì không chỉ ra được vì sao lại là tháng đó.
 */
function cauThangTrongNam(laSo: LaSo, nhom: NhomChuyen, namXem: number, homNay?: string): string[] {
  const thang = Array.from({ length: 12 }, (_, i) => i + 1).flatMap((so) => {
    const w = cuaSoAmCuaThangDuong(namXem, so).filter((x) => !homNay || x.denNgay >= homNay);
    if (!w.length || w.some((x) => x.namAm !== namXem)) return [];
    const doc = w.map((x) => docCungTheoLop(dungBanLop(laSo, x.namAm, x.thangAm), 'thang', CUNG_CUA_NHOM[nhom]));
    const phia = doc.map((d) => PHIA[d.ma]);
    if (phia[0] === 0 || phia.some((p) => p !== phia[0])) return [];
    // Lý do phải là của tháng âm phủ gần hết tháng dương ấy, không lấy của mấy ngày đầu tháng
    const i = thangDai(w);
    const c = doc[i].cham.find((x) => x.lop === 'thang' && x.chinh.quanHe !== 'tam-hop' && cungPhia(doc[i])(x));
    if (!c) return [];
    const can = { c, i };
    const mocThang = `tháng ${w[can.i].thangAm} âm`;
    const b = dungBanLop(laSo, w[can.i].namAm, w[can.i].thangAm);
    const vi = `vì ${can.c.sao} mang ${can.c.hoa} ${cuaLop(can.c, b, mocThang)} ${roiVao(can.c, b, laSo, nhom, mocThang).replace(/ \([^)]*\)$/u, '')}`;
    return [{ so, vi, chongNam: canCuaThang(w[i].namAm, w[i].thangAm) === canCuaNam(w[i].namAm), phia: phia[0], hang: doc.reduce((t, d) => t + hangCua(d), 0) / doc.length }];
  });
  // Tháng cùng can với năm thì Hoá Kỵ của nó chồng đúng lên Hoá Kỵ của năm, không gọi là tháng thuận nhất được
  const nhat = thang.filter((t) => t.phia > 0 && !t.chongNam).sort((a, b) => b.hang - a.hang || a.so - b.so)[0];
  const bet = thang.filter((t) => t.phia < 0).sort((a, b) => a.hang - b.hang || a.so - b.so)[0];
  const chuyen = nhom === 'minh' ? 'bạn' : TEN_CHUYEN[nhom];
  const cau = [
    ...(nhat ? [`Trong năm, tháng ${nhat.so} thuận nhất cho ${chuyen}, ${nhat.vi}.`] : []),
    ...(bet ? [`Tháng ${bet.so} thì ${chuyen} dễ trục trặc nhất, ${bet.vi}.`] : []),
  ].join(' ');
  return cau ? [hoaDau(cau)] : [];
}

/** Sao mang hoá gì, rơi vào đâu, sao ấy coi việc gì, NÊN sinh ra chuyện gì. Thiếu khúc giữa thì tên sao thành cái đuôi dán vào. */
function cauLyDo(sao: string, dau: string, nhom: NhomChuyen, chuyen: string): string {
  const coi = saoCoi(sao, nhom);
  return coi ? `${dau}. Đây là sao của ${coi}, nên ${chuyen}.` : `${dau}, nên ${chuyen}.`;
}

/** Sao đã mang một hoá của vận mà năm đang hỏi mang thêm hoá khác. Mới vào vận chưa tới hai năm thì chưa có "mấy năm trước". */
function capCuaNam(sao: string, b: BanLop) {
  if (b.menh.thang !== null || !b.daiVan || b.tuoiAm - b.daiVan.tuTuoi < 2) return undefined;
  return saoHaiHoa(b, 'nam').find((x) => x.sao === sao);
}

function keCacCham(cham: readonly ChamGom[], b: BanLop, laSo: LaSo, nhom: NhomChuyen, mocThang: string, hoi: CapHoi = 'nam'): ChuyenKe[] {
  const daKe = new Set<string>();
  // Sao mang hai hoá thì kể từ hoá của vận (có trước) rồi nối sang hoá của năm
  const ds = cham.map((c) => {
    const cap = c.lop === 'nam' && c.chinh.ban !== 'nam' && hoi === 'nam' ? capCuaNam(c.sao, b) : undefined;
    return cap && cap.duoi.hoa === c.hoa && chuyenCua(c.sao, cap.tren.hoa, nhom) ? { ...c, ...cap.tren, chinh: { ...c.chinh, ...cap.tren } } : c;
  });
  let daNoiGoc = false;
  return ds.flatMap((c) => {
    const chuyen = chuyenCua(c.sao, c.hoa, nhom);
    // Hai lớp cùng một sao một hoá thì chuyện giống hệt nhau, kể một lần
    if (!chuyen || daKe.has(c.sao + c.hoa)) return [];
    // Một sao mang hai hoá ở hai lớp: nói rõ là mang thêm, kẻo người đọc thấy hai câu chỏi nhau
    const them = [...daKe].some((k) => k.startsWith(c.sao)) ? 'còn mang thêm' : 'mang';
    daKe.add(c.sao + c.hoa);
    const cau = cauLyDo(c.sao, `${c.sao} ${them} ${c.hoa} ${cuaLop(c, b, mocThang)}, ${roiVao(c, b, laSo, nhom, mocThang)}`, nhom, chuyen);
    const cap = c.lop === 'dai-van' && hoi === 'nam' ? capCuaNam(c.sao, b) : undefined;
    const noi = cap && cap.tren.hoa === c.hoa ? cauCapHoa(cap.tren.hoa, cap.duoi.hoa, nhom) : null;
    if (!cap || !noi) {
      const goc = hoi === 'nam' && !daNoiGoc && (c.lop === 'nam' || c.lop === 'dai-van') ? b.hoa.find((h) => h.lop === 'goc' && h.sao === c.sao) : undefined;
      const noiGoc = goc ? cauCapGoc(goc.hoa, c.hoa, c.lop === 'nam' ? `năm ${b.namXem}` : 'mấy năm này') : null;
      if (!goc || !noiGoc) return [{ sao: c.sao, hoa: c.hoa, lop: c.lop, nhom, cau }];
      daNoiGoc = true;
      return [{ sao: c.sao, hoa: c.hoa, lop: c.lop, nhom, goc: goc.hoa, cau: `${cau} Trong lá số gốc ${c.sao} vốn mang ${goc.hoa}, nên ${noiGoc}.` }];
    }
    daKe.add(c.sao + cap.duoi.hoa);
    return [{ sao: c.sao, hoa: c.hoa, lop: c.lop, nhom, them: cap.duoi.hoa, cau: `${cau} Năm ${b.namXem} ${c.sao} mang thêm ${cap.duoi.hoa}, nên ${noi}.` }];
  });
}

/** Kết luận bị kéo xuống vì Hoá Kỵ xung cung Mệnh thì phải kể đúng Hoá Kỵ ấy, trừ khi nó đã có mặt trong chuyện */
function keXungMenh(d: DocCung, b: BanLop, mocThang: string, nhom: NhomChuyen, toiDa: number): ChuyenKe[] {
  const x = d.xungMenh;
  if (!x || nhom === 'minh' || toiDa < 2 || PHIA[d.ma] > 0 || d.cham.some((c) => c.sao === x.sao && c.lop === x.lop && c.chinh.quanHe !== 'tam-hop')) return [];
  const chuyen = chuyenCua(x.sao, x.hoa, 'minh');
  return chuyen ? [{ sao: x.sao, hoa: x.hoa, lop: x.lop, nhom: 'minh', cau: `Bản thân bạn cũng dễ mệt vì chuyện khác: ${cauLyDo(x.sao, `${x.sao} mang ${x.hoa} ${cuaLop(x, b, mocThang)}, chiếu thẳng sang cung Mệnh (${TEN_CHUYEN.minh})`, 'minh', chuyen)}` }] : [];
}

/** Vì sao gọi là năm cưới: đúng hai chỗ rơi của Hoá Lộc và Hoá Kỵ trong năm ấy */
function keNamCuoi(b: BanLop, laSo: LaSo): ChuyenKe[] {
  const d = dauHieuCuoi(b);
  if (!d) return [];
  const { loc, ky } = d;
  const ke = (h: typeof loc, cau: string): ChuyenKe => ({ sao: h.sao, hoa: h.hoa, lop: h.lop, nhom: 'duyen', cau });
  const mang = (h: typeof loc) => `${h.sao} mang ${h.hoa}`;
  if (!ky) return [ke(loc, `${mang(loc)} của năm ${b.namXem} rơi đúng vào cung Mệnh (chính bạn): ai đang độc thân mà gặp năm như vậy thì hay có chuyện cưới hỏi.`)];
  const cungLoc = tenCungGoc(laSo, loc.chiIndex);
  return [
    ke(loc, `Cung ${cungLoc} năm ${b.namXem} có ${mang(loc)}${cungLoc === 'Phu Thê' ? '' : ', lợi cho cung Phu Thê'}: chuyện hai người được vun vào.`),
    ke(ky, `Cũng năm ${b.namXem}, ${mang(ky)} vào cung ${tenCungGoc(laSo, ky.chiIndex)}. Hai chuyện này cùng đến thì thường là năm cưới.`),
  ];
}

/** Chuyện đang hỏi còn dính tới những cung nào: việc với lương và chuyện ra ngoài, tiền với nơi làm ra tiền... */
const CUNG_LIEN_QUAN: Partial<Record<NhomChuyen, NhomChuyen[]>> = {
  viec: ['tien', 'sep', 'di', 'minh'], hoc: ['minh', 'di'], tien: ['viec', 'nha', 'minh'], tinh: ['minh', 'di', 'long'],
  duyen: ['di', 'minh', 'long'], nha: ['tien', 'chaMe', 'minh'], khoe: ['minh', 'long'], hun: ['tien', 'ban', 'minh'],
};
const MOI_CUNG: NhomChuyen[] = ['viec', 'tien', 'nha', 'chaMe', 'khoe', 'long', 'ban', 'di', 'minh'];

/**
 * Hỏi một năm mà mọi chuyện kể ra đều của cả vận thì năm nào nghe cũng như năm nào. Kể thêm một hoá của RIÊNG năm (hay
 * tháng) ấy, ở cung gần với chuyện đang hỏi nhất, và chỉ khi nó cùng phía với kết quả của cung nó rơi vào.
 */
function keRieng(b: BanLop, laSo: LaSo, nhom: NhomChuyen | null, cap: CapHoi, mocThang: string, daCo: readonly ChuyenKe[]): ChuyenKe[] {
  if (cap === 'dai-van' || !daCo.length || laTreEm(b, cap)) return [];
  // Đã có phần của riêng năm rồi thì chỉ thêm lời dặn: Hoá Kỵ của năm rơi vào chỗ dính tới chuyện đang hỏi
  const chiKy = daCo.some((c) => cuaRieng(c, cap));
  if (chiKy && (!nhom || cap !== 'nam' || daCo.some((c) => cuaRieng(c, cap) && (c.them ?? c.hoa) === 'Hóa Kỵ'))) return [];
  const ds = (nhom ? (CUNG_LIEN_QUAN[nhom] ?? ['minh']) : MOI_CUNG).flatMap((n, thu) => {
    const d = docCungTheoLop(b, cap, CUNG_CUA_NHOM[n]);
    return d.cham
      .filter((c) => c.lop === cap && c.chinh.quanHe !== 'tam-hop' && cungPhia(d)(c) && (!chiKy || (c.hoa === 'Hóa Kỵ' && PHIA[d.ma] < 0)) && !daCo.some((k) => k.sao === c.sao) && chuyenCua(c.sao, c.hoa, n))
      .map((c) => ({ c, n, hang: (c.chinh.quanHe === 'ngay-cung' ? 0 : 100) + thu }));
  });
  const x = ds.sort((a, k) => a.hang - k.hang)[0];
  const [ke] = x ? keCacCham([x.c], b, laSo, x.n, mocThang, cap) : [];
  return ke ? [{ ...ke, cau: `${chiKy ? `Điều phải để ý trong năm ${b.namXem}` : `Còn phần riêng của ${cap === 'nam' ? `năm ${b.namXem}` : mocThang}`}: ${ke.cau}` }] : [];
}

/**
 * Hỏi về một năm thì phải kể được năm ấy khác các năm khác ở đâu. Bàn của vận không có hoá nào của năm chạm tới chuyện
 * đang hỏi thì đọc thêm trên bàn của năm (`hoaRiengNam`). Cùng phía với kết luận thì đứng đầu, trái phía thì đứng sau và
 * nói rõ là chỗ khác đi của riêng năm; kết luận không đổi.
 */
function themPhanCuaNam(ke: ChuyenKe[], d: DocCung, b: BanLop, laSo: LaSo, nhom: NhomChuyen, moc: string): ChuyenKe[] {
  if (laTreEm(b, 'nam') || ke.some((c) => cuaRieng(c, 'nam'))) return ke;
  const x = keCacCham(hoaRiengNam(b, CUNG_CUA_NHOM[nhom]), b, laSo, nhom, moc).find((c) => !ke.some((k) => k.sao === c.sao));
  if (!x) return ke;
  const kho = x.hoa === 'Hóa Kỵ';
  const trai = kho ? PHIA[d.ma] >= 0 : PHIA[d.ma] < 0 || d.ma === 'khong-dong';
  if (!trai) return [x, ...ke.slice(0, 1)];
  return [...ke.slice(0, 1), { ...x, cau: `Riêng năm ${b.namXem} có một chỗ ${kho ? 'phải để ý' : 'dễ hơn'}: ${x.cau}` }];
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

/** Tên gọi trong câu mở của bài nhiều chuyện: "tình cảm" chứ không "chuyện hai người", vì chưa biết họ có ai chưa */
const TEN_MO: Partial<Record<NhomChuyen, string>> = { tinh: 'tình cảm', chaMe: 'gia đình' };
const tenMo = (n: NhomChuyen) => TEN_MO[n] ?? TEN_CHUYEN[n];

const moiHoa = (c: ChuyenKe): HoaDaKe[] => [{ sao: c.sao, hoa: c.hoa }, ...(c.them ? [{ sao: c.sao, hoa: c.them }] : [])];

/**
 * Hỏi nhiều chuyện một lúc: một câu cho cả quãng, rồi mỗi chuyện một kết quả và một điều dễ xảy ra. Hai chuyện
 * cùng sinh ra từ một sao thì sao ấy kể một lần, ở chuyện được hỏi trước.
 */
function keNhieuChuyen(v: DauVaoKeHan, cac: readonly MucHoi[], b: BanLop, moc: string, mocThang: string, timViec: boolean, ketLuan: (n: NhomChuyen, m: DocCung['ma'], q: string) => string) {
  const doc = (nhom: NhomChuyen, trongNha = false) => ({ nhom, trongNha, d: docCungTheoLop(b, v.cap, CUNG_CUA_NHOM[nhom]) });
  const ten = (x: ReturnType<typeof doc>) => (x.trongNha ? 'gia đình' : tenMo(x.nhom));
  const tt = tinhTrang(v.cauHoi, v.lichSu);
  const ds = cac.map((m) => {
    if (m !== 'gia-dinh') return doc(m === 'tinh' && tt === 'mot-minh' ? 'duyen' : m);
    const [chaMe, nha] = [doc('chaMe'), doc('nha', true)];
    return Math.abs(PHIA[nha.d.ma]) > Math.abs(PHIA[chaMe.d.ma]) || chaMe.d.ma === 'khong-dong' ? nha : chaMe;
  });
  // Sức khoẻ không ai hỏi tới, nhưng lá số báo khó thì phải nói
  const khoe = doc('khoe');
  if (ds.length < 5 && !cac.includes('khoe') && PHIA[khoe.d.ma] < 0) ds.push(khoe);

  // Chưa biết họ có ai chưa thì không lấy chuyện tình cảm làm chuyện nặng nhất, nhẹ nhất của cả năm
  const coDoi = tt !== null;
  // Ngang mức nhau thì chuyện nào có Hoá Lộc, Hoá Kỵ của chính năm ấy chạm tới mới là chuyện nổi nhất
  const cuaNam = (x: ReturnType<typeof doc>) => {
    if (v.cap !== 'nam') return 0;
    const ds = [...x.d.cham.filter((c) => c.lop === 'nam' && c.chinh.quanHe !== 'tam-hop'), ...hoaRiengNam(b, CUNG_CUA_NHOM[x.nhom])];
    return (ds.some((c) => c.hoa === 'Hóa Lộc') ? 4 : 0) - (ds.some((c) => c.hoa === 'Hóa Kỵ') ? 4 : 0);
  };
  const hang = (x: ReturnType<typeof doc>) => hangCua(x.d) + cuaNam(x);
  const xep = ds.filter((x) => coDoi || x.nhom !== 'tinh').sort((x, y) => hang(y) - hang(x));
  const [nhat, bet] = [xep[0], xep[xep.length - 1]];
  const Moc = hoaDau(moc);
  const mo =
    PHIA[nhat.d.ma] > 0 && PHIA[bet.d.ma] < 0 ? `${Moc} bạn dễ chịu nhất ở chuyện ${ten(nhat)}, vất vả nhất ở chuyện ${ten(bet)}.`
    : PHIA[bet.d.ma] < 0 ? `${Moc} bạn phải lo nhiều nhất ở chuyện ${ten(bet)}.`
    : PHIA[nhat.d.ma] > 0 ? `${Moc} chuyện ${ten(nhat)} của bạn tốt lên rõ nhất.`
    : ds.every((x) => x.d.ma === 'khong-dong') ? cauTraLoi('minh', 'khong-dong', moc)
    : cauTraLoi('minh', nhat.d.ma, moc);

  const daNoi = v.lichSu.filter((t) => t.vaiTro === 'tro-ly').map((t) => t.noiDung).join('\n');
  // Hoá Kỵ là lời dặn, nhắc lại cũng được; chuyện vui kể rồi thì nhường chỗ
  const daKe = (c: ChuyenKe) => c.hoa !== 'Hóa Kỵ' && daNoiSao(daNoi, c);
  // Quãng đang hỏi đã nói ở câu mở, năm câu liền cùng bắt đầu "Năm 2027" thì không ai nói chuyện như vậy
  const boMoc = (c: string) => (c.toLowerCase().startsWith(`${moc.toLowerCase()} `) ? c.slice(moc.length + 1) : c);
  const traLoi = [mo];
  const chuyen: ChuyenKe[] = [];
  const cungSao = (c: ChuyenKe) => (k: ChuyenKe) => k.sao === c.sao && (k.hoa === c.hoa || k.them === c.hoa);
  for (const x of ds) {
    const ket = x.trongNha ? `${TRONG_NHA[x.d.ma]}.` : boMoc(ketLuan(x.nhom, x.d.ma, moc));
    const tatCa = keQuangChon(x.d, b, v.laSo, x.nhom, mocThang, 3).filter((c) => c.nhom === x.nhom);
    const ke = tatCa.filter((c) => !chuyen.some(cungSao(c)));
    // Hỏi một năm thì chuyện của chính năm ấy đứng trước chuyện của cả vận
    const rieng = v.cap === 'nam' ? keCacCham(hoaRiengNam(b, CUNG_CUA_NHOM[x.nhom]), b, v.laSo, x.nhom, mocThang).filter((c) => !chuyen.some(cungSao(c)) && !ke.some((k) => k.sao === c.sao)) : [];
    const hop = rieng.filter((c) => (PHIA[x.d.ma] < 0 ? c.hoa === 'Hóa Kỵ' : PHIA[x.d.ma] > 0 ? c.hoa !== 'Hóa Kỵ' : x.d.ma !== 'khong-dong'));
    const xepKe = [...ke.filter((c) => cuaRieng(c, v.cap)), ...hop, ...ke.filter((c) => !cuaRieng(c, v.cap))];
    const c = xepKe.find((k) => !daKe(k)) ?? xepKe[0];
    // Kết quả "vào được mà ra cũng nhanh" thì phải kể đủ hai chiều, kể mỗi chiều vào là hai câu nói ngược nhau
    const nguocChieu = (k: ChuyenKe) => (k.hoa === 'Hóa Kỵ') !== (c?.hoa === 'Hóa Kỵ');
    const kia = (x.d.ma === 'hai-mat' && !c?.them) || v.ky
      ? keCacCham(chonChuyen(x.d, 3), b, v.laSo, x.nhom, mocThang, v.cap).find((k) => k.sao !== c?.sao && !chuyen.some(cungSao(k)) && (v.ky || nguocChieu(k)))
      : undefined;
    // Kết quả và lý do đứng liền nhau: tách kết quả một nơi, sao một nơi là lời kể thành cái đuôi dán vào
    const dong = [x.nhom === 'tinh' && !coDoi ? neuDangCoAi(ket) : hoaDau(ket)];
    for (const k of [c, kia]) {
      if (!k) continue;
      const nha = x.trongNha ? { ...k, cau: k.cau.replace('(nhà cửa)', '(chuyện trong nhà)') } : k;
      const y = timViec ? doiChuyenTimViec(nha) : nha;
      chuyen.push(y);
      dong.push(y.cau);
    }
    // Căn cứ của chuyện này đã kể ở chuyện trước thì chỉ về đó, đừng để kết quả đứng trơ
    if (!c && tatCa[0]) {
      const m = /(\p{Lu}\p{L}+ \p{Lu}\p{L}+ mang Hóa [^,]+), (.+?)(?:\. Đây là|, nên )/u.exec(tatCa[0].cau);
      if (m) dong[0] = `${dong[0].replace(/\.$/u, '')}, cũng vì ${m[1]} đã nói ở trên ${m[2].startsWith('nằm') ? 'còn ' : ''}${m[2].replace(/^nằm .*?, chiếu/u, 'chiếu')}.`;
    }
    // Hoá Kỵ của năm ở cung Phụ Mẫu là chuyện cha mẹ, mà cũng là chuyện cấp trên
    if (x.nhom === 'viec' && !timViec && v.cap === 'nam') {
      const ky = docCungTheoLop(b, v.cap, CUNG_CUA_NHOM.sep).cham.filter((k) => k.lop === 'nam' && k.hoa === 'Hóa Kỵ' && k.chinh.quanHe !== 'tam-hop');
      const sep = keCacCham(ky, b, v.laSo, 'sep', mocThang).find((k) => !chuyen.some((n) => n.sao === k.sao));
      if (sep) {
        chuyen.push(sep);
        dong.push(`Riêng với cấp trên thì phải để ý: ${sep.cau}`);
      }
    }
    if (v.cap === 'nam' && (x === nhat || x === bet)) {
      const { luu } = dauHieuNam(v.laSo, v.namXem, x.nhom, PHIA[x.d.ma] as PhiaKe);
      if (luu) dong.push(luu);
    }
    traLoi.push(dong.join(' '));
  }
  // Tiểu hạn đứng cuối để nối về những hoá đã kể ở trên: cùng một sao mà chạm cả chuyện này lẫn chuyện kia
  const han = v.cap === 'nam' && !laTreEm(b, 'nam') ? dauHieuNam(v.laSo, v.namXem, null, 0, chuyen.flatMap(moiHoa)) : null;
  if (han?.han) traLoi.push(han.han);
  return { traLoi, chuyen, ma: ds.map((x) => x.d.ma), hoaThem: han?.hoa ?? [] };
}

/** Celes đã kể đúng sao này với đúng hoá này chưa: phải đứng cạnh nhau, chứ sao một câu, hoá của sao khác một câu thì chưa phải */
function daNoiSao(daNoi: string, c: Pick<ChuyenKe, 'sao' | 'hoa' | 'nhom'>): boolean {
  const re = new RegExp(`${c.sao}[^.;]{0,20}${c.hoa}`, 'u');
  // Cùng sao ấy mà kể ở cung khác là chuyện khác: bỏ đi thì kết luận của chuyện đang hỏi mất luôn căn cứ
  return daNoi.split(/(?<=[.;!?])\s+|\n/u).some((x) => re.test(x) && (!/cung \p{Lu}/u.test(x) || x.includes(`cung ${CUNG_CUA_NHOM[c.nhom]}`)));
}

const thuongDau = (c: string) => `${c.charAt(0).toLowerCase()}${c.slice(1)}`;
const neuDangCoAi = (cau: string) => `Nếu bạn đang có người yêu hoặc đã có gia đình thì ${thuongDau(cau)}`;

/** Người đang tìm việc nghe chuyện đi tìm việc, không nghe chuyện ở chỗ làm: cùng sao, cùng hoá, cùng nghĩa */
function doiChuyenTimViec(c: ChuyenKe): ChuyenKe {
  const cu = c.nhom === 'viec' ? chuyenCua(c.sao, c.hoa, 'viec') : null;
  const moi = VIEC_LUC_TIM_VIEC[c.hoa][c.sao];
  return cu && moi ? { ...c, cau: c.cau.replace(cu, moi) } : c;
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
  const { laSo, cap, moc } = v;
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
  // Trẻ nhỏ có bộ chuyện riêng của tuổi ấy, xem `docChung`
  const cacChuyen = !v.quet && !cacQuang && !v.haiVe && v.cacChuyen?.length && !laTreEm(ban[0], cap) ? v.cacChuyen : null;
  const nhom = cacChuyen ? null : v.nhom;
  const canh = canhCuaHoiThoai(v.cauChuDe ?? v.cauHoi, nhom, v.lichSu);
  const caiNhau = laCaiNhau(v.cauChuDe ?? v.cauHoi);
  const ketLuan = (n: NhomChuyen, m: DocCung['ma'], q: string) => (canh && (n === nhom || (canh === 'mat-viec' && n === 'viec')) ? cauTheoCanh(canh, m, q) : cauTraLoi(n, m, q));

  if (v.quet) {
    const n = nhom ?? 'minh';
    const doc = ban.map((b) => docCungTheoLop(b, cap, CUNG_CUA_NHOM[n]));
    // Câu chọn nói theo nửa tháng khó hơn thì chuyện cũng phải lấy ở nửa ấy
    const dai = thangDai(cuaSo);
    const i = doc.reduce((g, d, k) => (PHIA[d.ma] < PHIA[doc[g].ma] ? k : g), dai);
    ma.push(...doc.map((d) => d.ma));
    const caNam = v.quet.loai === 'tháng' && v.quet.so === 12 && PHIA[docCungTheoLop(dungBanLop(laSo, v.namXem), 'nam', CUNG_CUA_NHOM[n]).ma] > 0;
    traLoi.push(...cauQuetKe(caNam ? { ...v.quet, namThuan: true } : v.quet, nhom, TEN_CHUYEN[n]));
    if (v.quet.chon.dauHieu && laHoiCuoi(v.cauChuDe ?? v.cauHoi)) chuyen.push(...keNamCuoi(ban[0], laSo));
    chuyen.push(...keQuangChon(doc[i], ban[i], laSo, n, cuaSo[i] ? `tháng ${cuaSo[i].thangAm} âm` : moc, chuyen.length ? 1 : 2));
  } else if (cacChuyen) {
    const i = thangDai(cuaSo);
    const ke = keNhieuChuyen(v, cacChuyen, ban[i], moc, cuaSo[i] ? `tháng ${cuaSo[i].thangAm} âm` : moc, canh === 'mat-viec', ketLuan);
    ma.push(...ke.ma);
    traLoi.push(...ke.traLoi);
    chuyen.push(...ke.chuyen);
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
      const keVan = keChuyen(doc[i], ban[i], laSo, nhom, cuaSo[i] ? `tháng ${cuaSo[i].thangAm} âm` : moc, 3);
      const ke = cap === 'nam' && !caiNhau ? themPhanCuaNam(keVan, doc[i], ban[i], laSo, nhom, moc) : keVan;
      // Bàn vận không có hoá của riêng năm thì chỉ thêm tháng nào nên làm, tháng nào nên tránh
      const keoDai = cauKeoDai(ke, cap, laSo, v.namXem, moc);
      traLoi.push(ketLuan(nhom, doc[i].ma, moc), ...keoDai, ...(cap === 'nam' && cauKeoDai(keVan, cap, laSo, v.namXem, moc).length ? cauThangTrongNam(laSo, nhom, v.namXem, v.homNay) : []));
      chuyen.push(...ke);
      // Chưa biết họ có ai chưa: nói cho cả hai trường hợp, mỗi bên một điều, chứ không đoán hộ
      if (nhom === 'tinh' && !caiNhau && tinhTrang(v.cauHoi, v.lichSu) === null) {
        const d = docCungTheoLop(ban[i], cap, CUNG_CUA_NHOM.duyen);
        const cau = thuongDau(cauTraLoi('duyen', d.ma, moc));
        const boMoc = cau.startsWith(`${moc.toLowerCase()} `) ? cau.slice(moc.length + 1) : cau;
        traLoi[0] = neuDangCoAi(traLoi[0]);
        traLoi.push(`Còn nếu đang một mình thì ${boMoc}`);
        // Chuyện của riêng năm đứng thứ hai (trái phía với kết luận) thì vẫn giữ
        chuyen.splice(cap === 'nam' && chuyen[1] && cuaRieng(chuyen[1], cap) && !cuaRieng(chuyen[0], cap) ? 2 : 1);
        chuyen.push(...keChuyen(d, ban[i], laSo, 'duyen', cuaSo[i] ? `tháng ${cuaSo[i].thangAm} âm` : moc, 3).filter((c) => !chuyen.some((k) => k.sao === c.sao)).slice(0, 1));
      }
    }
  } else {
    const i = thangDai(cuaSo);
    const { tot, xau, dau } = docChung(ban[i], cap);
    const mocThang = cuaSo[i] ? `tháng ${cuaSo[i].thangAm} âm` : moc;
    // Người ta hỏi chuyện xấu thì nói chuyện xấu trước
    for (const x of kieuHoi(v.cauHoi) === 'chuyen-xau' ? [xau, tot] : [tot, xau]) {
      if (!x) continue;
      ma.push(x.d.ma);
      traLoi.push(ketLuan(x.nhom, x.d.ma, moc));
      chuyen.push(...keChuyen(x.d, ban[i], laSo, x.nhom, mocThang, tot && xau ? 1 : 2));
    }
    if (!ma.length) {
      // Chỉ nói không có chuyện gì lớn khi thật sự không hoá nào chạm tới (tập 1, dòng 8466)
      ma.push(dau.d.ma);
      traLoi.push(dau.d.ma === 'khong-dong' ? cauTraLoi('minh', 'khong-dong', moc) : ketLuan(dau.nhom, dau.d.ma, moc));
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

  // Chuyện nào cũng của cả vận hay cả năm: nói thêm phần của riêng quãng đang hỏi
  if (chuyen.length && !cacQuang && !v.haiVe && !v.quet && !v.nhomKem && !(cacChuyen && cap === 'nam')) {
    const i = thangDai(cuaSo);
    const rieng = keRieng(ban[i], laSo, nhom, cap, cuaSo[i] ? `tháng ${cuaSo[i].thangAm} âm` : moc, chuyen);
    if (rieng.length && nhom && chuyen.length > 2) chuyen.length = 2;
    chuyen.push(...rieng);
    if (cacChuyen) traLoi.push(...rieng.map((c) => c.cau));
  }

  // Hỏi đúng một năm: ghép thêm tiểu hạn, lưu niên đại vận và sao lưu của năm ấy
  const dauHieu: string[] = [];
  const hoaThem: HoaDaKe[] = [];
  if (cap === 'nam' && !cacQuang && !cacChuyen && !v.haiVe && !v.quet && !caiNhau && !laTreEm(ban[0], cap)) {
    const dh = dauHieuNam(laSo, v.namXem, nhom, nhom ? (PHIA[ma[0]] as PhiaKe) : 0, chuyen.flatMap(moiHoa));
    const daNoi = v.lichSu.filter((t) => t.vaiTro === 'tro-ly').map((t) => t.noiDung).join('\n');
    // Sao lưu nói tiếp về chuyện đang hỏi nên đứng trước, rồi mới sang cung tiểu hạn
    if (dh.luu) dauHieu.push(dh.luu);
    if (dh.han && !/tiểu hạn/iu.test(daNoi)) {
      dauHieu.push(dh.han);
      hoaThem.push(...dh.hoa);
    } else if (dh.noi && !new RegExp(`(?:hạn|lưu niên đại vận|nhìn thẳng)[^.]*cung ${CUNG_CUA_NHOM[nhom!]}`, 'u').test(daNoi)) dauHieu.push(dh.noi);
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
  const moi = chuyen.filter((c) => !daNoiSao(daKe, c));
  const hoiVi = !!daKe && HOI_VI_SAO.test(v.cauHoi);
  // Còn lại mỗi chuyện "bản thân bạn cũng dễ mệt" thì câu trả lời mất căn cứ của chính điều đang hỏi: để đủ như cũ
  const conCanCu = moi.some((c) => c.nhom !== 'minh' || nhom === 'minh');
  const noiTiep = !!daKe && !hoiVi && !cacChuyen && moi.length < chuyen.length;

  const tuoi = v.namXem - laSo.thongTin.amLich.nam + 1;
  const { daiVan } = cungDaiVan(laSo, tuoi) ?? {};
  const van = daiVan ? `, đang ở vận ${daiVan.tuTuoi}-${daiVan.denTuoi} tuổi` : '';
  const phiaDs = ma.map((m) => PHIA[m]);
  const giu = (noiTiep && conCanCu ? moi : chuyen).map((c, i, ds) => (ds.slice(0, i).some((x) => x.sao === c.sao) ? c : { ...c, cau: c.cau.replace(`${c.sao} còn mang thêm`, `${c.sao} mang`) }));
  // Sao đã gặp ở chuyện trước nay lại chạm chuyện này: nói rõ là vẫn nó, để hai câu trả lời nối vào nhau
  const gapLai = (c: ChuyenKe) => (new RegExp(`${c.sao}[^.;]{0,20}${c.hoa}`, 'u').test(daKe) && !daNoiSao(daKe, c) && c.cau.startsWith(c.sao) ? { ...c, cau: `Vẫn là ${c.cau}` } : c);
  return {
    nhom,
    ma,
    phia: phiaDs.every((p) => p === phiaDs[0]) ? phiaDs[0] : 0,
    traLoi,
    chuyen: giu.map(gapLai).map((c) => (canh === 'mat-viec' ? doiChuyenTimViec(c) : c)),
    ...(cacChuyen ? { nhieuChuyen: true, mau: MAU_NHIEU_CHUYEN } : {}),
    dauHieu,
    hoaThem,
    // Tính người theo sao chính ở cung Mệnh là chuyện cả đời, không phải căn cứ của năm hay tháng đang hỏi
    veNguoi: null,
    nhacTet: v.chuaTet && !daKe.includes('Tết') ? `Mình tính năm ${v.namXem} từ sau Tết, còn bây giờ vẫn là năm cũ.` : null,
    namTet: v.namXem,
    noiTiep,
    hoiVi,
    nguoiHoi: `${v.gioiTinh}, năm ${v.namXem} là ${tuoi} tuổi (tuổi ta)${van}`,
  };
}

/**
 * Nhắc năm âm bắt đầu từ Tết, thiếu là người hỏi tưởng năm mới tính từ 1/1. Gài vào chỗ gọi tên năm đầu tiên ("Năm 2027, tính từ
 * sau Tết, ..."); bài không mở bằng tên năm thì mới thêm một câu riêng, và luôn đứng trước câu hỏi lại.
 */
export function chenTet(van: string, nhac: string | null | undefined, nam: number | undefined, ngan = ' '): string {
  if (!nhac || van.includes('Tết')) return van;
  const dau = new RegExp(`^((?:[^.!?\\n]*[.!?]\\s+)?(?:Năm (?:nay|sau|${nam ?? 'nay'})|Sang năm))(?:, | )(?=\\p{Ll})(?!(?:của|là|âm|thì|này|cũng|tới) )`, 'u');
  if (dau.test(van)) return van.replace(dau, '$1, tính từ sau Tết, ');
  const hoi = /\s+[^.!?…\n]*\?\s*$/u.exec(van);
  return hoi && hoi.index > 0 ? `${van.slice(0, hoi.index)}${ngan}${nhac}${hoi[0]}` : `${van}${ngan}${nhac}`;
}

/** Bài do mã ghép khi model hỏng hoặc kể sai dữ kiện: kết quả trước, rồi chuyện */
export function baiGhepSan(de: DeKeHan): string {
  if (de.nhieuChuyen) return chenTet(de.traLoi.join('\n'), de.nhacTet, de.namTet, '\n');
  return chenTet([...de.traLoi, ...de.chuyen.slice(0, 2).map((c) => hoaDau(c.cau)), ...de.dauHieu].join(' '), de.nhacTet, de.namTet);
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
    // Bài nhiều chuyện đã có lý do ngay trong dòng của từng chuyện
    ...(de.nhieuChuyen ? [] : de.chuyen.map((c) => `- ${c.cau}`)),
    ...de.dauHieu.map((c) => `- ${c}`),
    ...(de.veNguoi ? [`- ${de.veNguoi}`] : []),
    '',
    ...(de.noiTiep && !v.ky ? ['Những điều vừa nói ở trên thì đừng kể lại, đi thẳng vào điều mới hỏi.'] : []),
    ...(v.ky ? ['Người hỏi muốn nghe rõ hơn lần trước: kể cụ thể từng chuyện sẽ diễn ra thế nào.'] : de.nhieuChuyen && truoc.length ? ['Điều nào vừa nói ở trên thì lần này chỉ nhắc lại bằng một câu ngắn.'] : []),
    ...(de.hoiVi ? ['Người hỏi muốn biết vì sao mình nói vậy. Giải thích sao nào mang gì, ở cung nào, nên mới ra chuyện ấy, nói khác lần trước.'] : []),
    'Celes nhắn:',
  ].join('\n');
  return { system: `${de.nhieuChuyen ? LOI_DAN_NHIEU_CHUYEN : LOI_DAN_KE_HAN}\n\nVài lần Celes đã trả lời người khác:\n\n${mau.join('\n\n')}`, user };
}
