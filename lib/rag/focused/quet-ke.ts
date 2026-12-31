/**
 * "Bao giờ", "năm nào", "tháng nào" trên đường kể chuyện hạn (CELES-120).
 *
 * Từng năm, từng tháng được đọc bằng Tứ Hoá theo lớp như mọi câu hỏi về hạn, rồi mã chọn một mốc và nói ra
 * thành câu. Cung hỏi thuận chưa đủ để gọi là năm cưới hay năm mua nhà: có dấu hiệu riêng của việc ấy thì năm
 * đó được ưu tiên. Không năm nào thuận thì nói thẳng là chưa thấy.
 */
import type { LaSo } from '@/lib/tuvi/ansao';
import { docCungTheoLop, dungBanLop, hangCua, PHIA, viTriCung, type BanLop, type CapHoi, type DocCung, type HoaLop } from '@/lib/tuvi/tu-hoa-lop';
import { cauTraLoi, CUNG_CUA_NHOM, type NhomChuyen } from '@/lib/tuvi/nghia-sao-hoa';
import type { HuongNghieng } from '../nghieng-ve';
import type { KetQuaQuet, KieuQuet, NamQuet } from './quet-nam';
import type { KetQuaThang, ThangQuet } from './quet-thang';

type MaHan = DocCung['ma'];

/** Một năm hay một phần tháng, đã đọc */
export interface DiemQuet {
  huong: HuongNghieng;
  hon: number;
  ma: MaHan;
  /** Có dấu hiệu riêng của việc đang hỏi, không chỉ là một năm dễ chịu */
  dauHieu?: true;
}

export type ChamQuet = (nam: number, thangAm?: number) => DiemQuet;

export const HUONG_CUA_MA: Record<MaHan, HuongNghieng> = {
  'tot-ro': 'thuan-ro', tot: 'thuan-nhe', 'hai-mat': 'can-bang', 'tu-lam': 'can-bang', 'co-nguoi-giup': 'can-bang',
  'khong-dong': 'can-bang', xau: 'can-nhe', 'xau-ro': 'can-ro',
};

const HOI_CUOI = /(?<![\p{L}])(?:cưới|kết hôn|lấy (?:được )?(?:chồng|vợ)|lập gia đình|lên xe hoa|có (?:chồng|vợ))(?![\p{L}])/iu;
const HOI_MUA_NHA = /(?<![\p{L}])(?:mua|tậu|sắm|có|xây|cất)\s+(?:\p{L}+\s+){0,2}(?:nhà|đất|căn hộ|chung cư)(?![\p{L}])/iu;

const lay = (b: BanLop, hoa: HoaLop['hoa']) => b.hoa.find((h) => h.lop === 'nam' && h.hoa === hoa);
/** Cùng tam hợp, tính cả chính cung ấy */
const cungNhom = (a: number, b: number) => (a - b + 12) % 4 === 0;

/**
 * Dấu hiệu năm cưới: Hoá Lộc của năm vào nhóm ba cung của Phu Thê trong lúc Hoá Kỵ của năm vào Tật Ách hoặc
 * Điền Trạch (tập 1, dòng 9481); hoặc Mệnh của năm gặp Liêm Trinh Hoá Lộc (Tinh thành tập 2, dòng 422).
 */
export function dauHieuCuoi(b: BanLop): { loc: HoaLop; ky?: HoaLop } | null {
  const loc = lay(b, 'Hóa Lộc');
  const ky = lay(b, 'Hóa Kỵ');
  if (!loc) return null;
  if (loc.sao === 'Liêm Trinh' && loc.chiIndex === b.menh.nam) return { loc };
  const phuThe = viTriCung(b, 'goc', 'Phu Thê');
  if (!ky || phuThe === null || !cungNhom(loc.chiIndex, phuThe)) return null;
  return [viTriCung(b, 'goc', 'Tật Ách'), viTriCung(b, 'goc', 'Điền Trạch')].includes(ky.chiIndex) ? { loc, ky } : null;
}

/** Dấu hiệu năm mua nhà: Hoá Kỵ của năm vào Điền Trạch gốc, tiền dồn vào nhà (tập 2, dòng 7387; tập 1, dòng 9794) */
export function dauHieuMuaNha(b: BanLop): boolean {
  return lay(b, 'Hóa Kỵ')?.chiIndex === viTriCung(b, 'goc', 'Điền Trạch');
}

export function chamQuetCua(laSo: LaSo, nhomHoi: NhomChuyen | null, cauHoi: string): ChamQuet {
  const nhom = nhomHoi ?? 'minh';
  return (nam, thangAm) => {
    const b = dungBanLop(laSo, nam, thangAm);
    const cap: CapHoi = thangAm === undefined ? 'nam' : 'thang';
    const d = docCungTheoLop(b, cap, CUNG_CUA_NHOM[nhom]);
    const co = cap === 'nam' && PHIA[d.ma] >= 0
      && ((['duyen', 'tinh'].includes(nhom) && HOI_CUOI.test(cauHoi) && !!dauHieuCuoi(b)) || (nhom === 'nha' && HOI_MUA_NHA.test(cauHoi) && dauHieuMuaNha(b)));
    return { huong: co ? 'thuan-ro' : HUONG_CUA_MA[d.ma], hon: hangCua(d), ma: d.ma, ...(co ? { dauHieu: true as const } : {}) };
  };
}

export const laHoiCuoi = (cauHoi: string) => HOI_CUOI.test(cauHoi);

/* ------------------------------------------------------------ nói ra thành câu */

/** Một mốc đã chấm, đủ để nói: "năm 2029", "tháng 3 năm 2027" */
export interface MocQuet {
  ten: string;
  tuoi?: number;
  /** Kết quả từng phần; tháng dương phủ hai tháng âm thì có hai */
  ma: MaHan[];
  dauHieu?: true;
}

export interface QuetKe {
  kieu: KieuQuet;
  loai: 'năm' | 'tháng';
  chon: MocQuet;
  kem?: MocQuet;
  honNua?: MocQuet;
  xa?: MocQuet;
  so: number;
  tu: string;
  den: string;
  neuSan?: true;
  sapHet?: true;
  /** Quét đủ mười hai tháng của một năm mà xét cả năm thì chuyện ấy thuận */
  namThuan?: true;
}

const phiaCua = (m: MocQuet): number => (m.dauHieu ? 1 : m.ma.every((x) => PHIA[x] === PHIA[m.ma[0]]) ? PHIA[m.ma[0]] : 0);

export function quetKeNam(k: KetQuaQuet): QuetKe | null {
  const moc = (n?: NamQuet): MocQuet | undefined => (n?.ma ? { ten: `năm ${n.nam}`, tuoi: n.tuoi, ma: [n.ma], ...(n.dauHieu ? { dauHieu: true as const } : {}) } : undefined);
  const chon = moc(k.chon);
  if (!chon) return null;
  return {
    kieu: k.kieu, loai: 'năm', chon, kem: moc(k.kem), honNua: moc(k.honNua), xa: moc(k.xa), so: k.ds.length,
    tu: `năm ${k.ds[0].nam}`, den: `năm ${k.ds[k.ds.length - 1].nam}`, neuSan: k.neuSan, sapHet: k.sapHet,
  };
}

export function quetKeThang(k: KetQuaThang, namNay: number): QuetKe | null {
  const ten = (t: ThangQuet) => `tháng ${t.thang}${t.nam === namNay ? '' : ` năm ${t.nam}`}`;
  const moc = (t?: ThangQuet): MocQuet | undefined => (t?.ma ? { ten: ten(t), ma: t.ma } : undefined);
  const chon = moc(k.chon);
  if (!chon) return null;
  return {
    kieu: k.kieu, loai: 'tháng', chon, kem: moc(k.kem), honNua: moc(k.honNua), so: k.ds.length,
    tu: ten(k.ds[0]), den: ten(k.ds[k.ds.length - 1]), neuSan: k.neuSan,
  };
}

/** Chuyện người ta tự chọn lúc làm; tình duyên hay tiền về thì không ai chọn được năm */
const TU_CHON = new Set<NhomChuyen>(['viec', 'hoc', 'nha', 'hun', 'di']);

const hoaDau = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Năm đã nói rồi thì tháng sau không nhắc lại: "tháng 3 năm 2027 …, tháng 5 …" */
function gonNam(cau: string[]): string[] {
  let nam: string | null = null;
  return cau.map((c) =>
    c.replace(/(?<![\p{L}])(tháng \d{1,2})(?: năm (\d{4}))?|năm (\d{4})/gu, (goc, thang?: string, cua?: string, rieng?: string) => {
      if (rieng) { nam = rieng; return goc; }
      if (!cua) { const khac = nam !== null; nam = null; return khac ? `${thang} năm nay` : goc; }
      if (cua === nam) return thang!;
      nam = cua;
      return goc;
    }),
  );
}

function khoang(tu: string, den: string): string {
  const a = /^tháng (\d+)(?: năm (\d+))?$/u.exec(tu);
  const b = /^tháng (\d+)(?: năm (\d+))?$/u.exec(den);
  if (!a || !b || a[2] !== b[2]) return `Từ ${tu} tới ${den}`;
  if (a[1] === '1' && b[1] === '12') return a[2] ? `Cả năm ${a[2]}` : 'Cả năm nay';
  return `Từ tháng ${a[1]} tới ${den}`;
}

/** Các câu trả lời thẳng, theo thứ tự nói: mốc nào, mốc ấy ra sao, còn mốc nào khác đáng nhắc */
export function cauQuetKe(q: QuetKe, nhomHoi: NhomChuyen | null, tenChuyen: string): string[] {
  const cau = cauTheoMoc(q, nhomHoi, tenChuyen);
  return q.loai === 'tháng' ? gonNam(cau) : cau;
}

function cauTheoMoc(q: QuetKe, nhomHoi: NhomChuyen | null, tenChuyen: string): string[] {
  const nhom = nhomHoi ?? 'minh';
  const { chon, kem, honNua, xa, loai } = q;
  const tuoi = (m: MocQuet) => (m.tuoi ? `, lúc bạn ${m.tuoi} tuổi` : '');
  // Tháng dương có hai nửa khác phía thì nói theo nửa khó hơn, để không hứa quá
  const ketQua = (m: MocQuet, moc: string) => cauTraLoi(nhom, [...m.ma].sort((a, b) => PHIA[a] - PHIA[b])[0], moc);
  const cho = nhom === 'minh' ? 'cho bạn' : `cho ${tenChuyen}`;
  const giua = q.so === 2 ? `Giữa hai ${loai}` : `Trong mấy ${loai} đó`;
  const doi = kem && kem.ma[0] !== chon.ma[0] ? [ketQua(kem, kem.ten)] : [];
  const het = q.sapHet ? [`Có điều ${chon.ten} chỉ còn vài tuần là hết.`] : [];

  if (q.kieu === 'xau') {
    if (phiaCua(chon) < 0) {
      const dau = q.neuSan ? `${giua} thì ${chon.ten} đáng lo hơn.` : `${hoaDau(loai)} cần để ý nhất là ${chon.ten}${tuoi(chon)}.`;
      return [dau, ketQua(chon, `${loai} đó`), ...(q.neuSan ? doi : kem ? [`Qua ${kem.ten} thì dễ chịu hơn.`] : []), ...het];
    }
    const dau = q.neuSan ? `${q.so === 2 ? 'Hai' : 'Mấy'} ${loai} đó không ${loai} nào đáng lo ${cho}.` : `${khoang(q.tu, q.den)} mình không thấy ${loai} nào đáng lo ${cho}.`;
    return [dau, `Nếu phải chọn một ${loai} để cẩn thận hơn thì là ${chon.ten}.`, ketQua(chon, `${loai} đó`), ...het];
  }

  if (q.neuSan) {
    const dau = kem && !chon.dauHieu && kem.ma[0] === chon.ma[0]
      ? `${q.so === 2 ? `Hai ${loai} này` : `Mấy ${loai} đó`} gần như nhau, phải chọn thì mình chọn ${chon.ten}.`
      : `${giua} thì ${chon.ten} dễ hơn.`;
    return [dau, ketQua(chon, chon.ten), ...doi, ...het];
  }

  if (phiaCua(chon) > 0) {
    // Sức khoẻ không có mốc "khỏi bệnh": chỉ nói quãng nào người dễ chịu hơn
    const mo = q.kieu === 'mo' && nhom !== 'khoe' && !chon.dauHieu;
    const dau = `${mo ? 'Sớm nhất là' : nhom === 'khoe' ? 'Dễ chịu nhất là' : 'Hợp nhất là'} ${chon.ten}${tuoi(chon)}.`;
    const truoc = kem && q.kieu === 'mo'
      ? [phiaCua(kem) > 0 ? `Trước đó, ${kem.ten} cũng được, nhưng chưa chắc bằng.` : `Còn ${kem.ten} thì chưa mong được nhiều.`]
      : kem ? [`Kém hơn một chút là ${kem.ten}.`] : [];
    return [dau, ketQua(chon, `${loai} đó`), ...(honNua ? [`Đợi được tới ${honNua.ten} thì còn dễ hơn nữa.`] : truoc), ...het];
  }

  // Quãng ít khó nhất lại là quãng không có gì xảy ra: khen nó "đỡ khó" là chưa nói cho người ta biết phải làm sao
  const trong = TU_CHON.has(nhom) && chon.ma.every((m) => m === 'khong-dong');
  if (trong) {
    return [
      `${khoang(q.tu, q.den)} mình chưa thấy ${loai} nào dễ ${cho}.`,
      ...(xa ? [`Phải tới ${xa.ten}${tuoi(xa)} mới dễ hơn.`] : []),
      `Nếu vẫn muốn làm trong quãng này thì ${chon.ten} đỡ khó nhất: không có gì cản, nhưng cũng không có ai đỡ, việc gì bạn cũng phải tự lo.`,
      ...het,
    ];
  }
  // Vừa nói cả năm tốt mà giờ bảo không tháng nào dễ là nghe ngược nhau: nói luôn vì sao cả hai cùng đúng
  if (q.namThuan) {
    return [
      `${khoang(q.tu, q.den)} ${nhom === 'minh' ? 'bạn' : tenChuyen} vẫn thuận, nhưng tách riêng ra thì không tháng nào nhẹ hẳn.`,
      `Phải chọn một tháng thì mình chọn ${chon.ten}.`,
      ketQua(chon, `${loai} đó`),
    ];
  }
  return [
    `${khoang(q.tu, q.den)} mình chưa thấy ${loai} nào dễ ${cho}.`,
    ...(xa ? [`Phải tới ${xa.ten}${tuoi(xa)} mới dễ hơn.`] : []),
    TU_CHON.has(nhom)
      ? `Nếu cần làm sớm thì chọn ${chon.ten}, đỡ khó hơn mấy ${loai} còn lại.`
      : `So mấy ${loai} với nhau thì ${chon.ten} khá hơn cả.`,
    ketQua(chon, `${loai} đó`),
    ...het,
  ];
}
