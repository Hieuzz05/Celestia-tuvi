/**
 * Đọc hạn bằng Tứ Hoá theo LỚP (CELES-120). Hàm thuần: chỉ trả về mã và vị trí, KHÔNG có chữ
 * nào dành cho người đọc. Câu chữ nằm ở `nghia-sao-hoa.ts`.
 *
 * Mỗi lớp thời gian có một MỆNH RIÊNG, từ Mệnh đó đếm ra đủ mười hai cung riêng của lớp:
 *  - gốc: cung Mệnh của lá số;
 *  - mười năm: cung đại vận đang đi (*Tứ Hoá Phái* tập 1, dòng 841);
 *  - năm: cung có địa chi của năm xem, tức cung Thái Tuế (tập 1, dòng 836 và 9014-9031;
 *    *Giáo trình phi tinh lương phái*, dòng 516). Không dùng tiểu hạn;
 *  - tháng: đếm từ Đẩu Quân của năm (tập 1, dòng 810-814; phi tinh, dòng 517).
 *
 * Mỗi lớp cũng có bộ bốn hoá riêng theo can của nó: can năm sinh, can cung đại vận, can năm xem,
 * can tháng (phi tinh, dòng 520).
 *
 * Đọc ở đâu, theo tập 1 dòng 9070: hỏi NĂM thì lấy hoá của mười năm và của năm, tìm đáp án trên bàn
 * mười năm; hỏi THÁNG thì lấy hoá của năm và của tháng, tìm đáp án trên bàn năm.
 */

import { cungDaiVan, type LaSo } from './ansao';
import { CAN, CAN_CUNG_DAN } from './constants';
import { canCuaNam, tuHoaTheoCan, type TenHoa } from './tu-hoa-han';

export type Lop = 'goc' | 'dai-van' | 'nam' | 'thang';
/** Hỏi về quãng nào */
export type CapHoi = 'dai-van' | 'nam' | 'thang';
export type QuanHe = 'ngay-cung' | 'doi-cung' | 'tam-hop';

export const MUOI_HAI_CUNG = [
  'Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Điền Trạch', 'Quan Lộc', 'Nô Bộc',
  'Thiên Di', 'Tật Ách', 'Tài Bạch', 'Tử Tức', 'Phu Thê', 'Huynh Đệ',
] as const;
export type TenCungLop = (typeof MUOI_HAI_CUNG)[number];

/** Kết quả đọc một cung. Đây là MÃ của máy, không bao giờ được đi vào câu gửi cho model hay người đọc. */
export type MaHan = 'tot-ro' | 'tot' | 'hai-mat' | 'tu-lam' | 'co-nguoi-giup' | 'khong-dong' | 'xau' | 'xau-ro';

export interface HoaLop {
  hoa: TenHoa;
  sao: string;
  /** Hoá này của lớp nào */
  lop: Lop;
  /** Vị trí sao nhận hoá trên lá số (0 = Tý) */
  chiIndex: number;
}

/** Một hoá chạm vào cung đang hỏi trên một bàn */
export interface Cham extends HoaLop {
  ban: Lop;
  quanHe: QuanHe;
  diem: number;
}

/** Cùng một hoá chạm trên nhiều bàn thì gom lại: kể chuyện một lần thôi */
export interface ChamGom extends HoaLop {
  diem: number;
  /** Chỗ chạm nặng nhất */
  chinh: Cham;
  moi: Cham[];
}

export interface BanLop {
  namXem: number;
  thangAm: number | null;
  tuoiAm: number;
  /** Vị trí cung Mệnh của từng lớp; null khi chưa vào vận hoặc không hỏi tháng */
  menh: Record<Lop, number | null>;
  daiVan: { tuTuoi: number; denTuoi: number } | null;
  hoa: HoaLop[];
}

export interface DocCung {
  cung: TenCungLop;
  cap: CapHoi;
  ma: MaHan;
  loc: number;
  quyen: number;
  khoa: number;
  /** Đã trừ phần Khoa làm nhẹ */
  ky: number;
  cham: ChamGom[];
}

const mod = (n: number, m: number) => ((n % m) + m) % m;

/** Can của tháng âm trong một năm: tháng Giêng khởi từ can cung Dần, như an can mười hai cung */
export function canCuaThang(nam: number, thangAm: number): number {
  return mod(CAN_CUNG_DAN[canCuaNam(nam) % 5] + thangAm - 1, 10);
}

/** Địa chi của năm: cung Mệnh của lớp năm */
export const menhCuaNam = (nam: number): number => mod(nam - 4, 12);

/**
 * Cung Mệnh của lớp tháng. Đẩu Quân: từ cung của năm đếm nghịch tới tháng sinh, rồi thuận tới giờ
 * sinh, được tháng Giêng. Mệnh gốc = Dần + (tháng sinh - 1) - giờ sinh, nên cả hai bước ấy gộp lại
 * đúng bằng khoảng lệch từ Mệnh gốc tới cung Dần.
 */
export function menhCuaThang(menhGoc: number, nam: number, thangAm: number): number {
  return mod(menhCuaNam(nam) + (2 - menhGoc) + thangAm - 1, 12);
}

function datHoa(laSo: LaSo, canIndex: number, lop: Lop): HoaLop[] {
  return tuHoaTheoCan(canIndex).flatMap(({ hoa, sao }) => {
    const cung = laSo.cungs.find((c) => c.sao.some((s) => s.ten === sao));
    return cung ? [{ hoa, sao, lop, chiIndex: cung.chiIndex }] : [];
  });
}

/** Mệnh và tứ hoá của mọi lớp ở một thời điểm */
export function dungBanLop(laSo: LaSo, namXem: number, thangAm?: number | null): BanLop {
  const tuoiAm = namXem - laSo.thongTin.amLich.nam + 1;
  const goc = laSo.cungs.find((c) => c.tenCung === 'Mệnh')!.chiIndex;
  const dv = cungDaiVan(laSo, tuoiAm);
  const canDv = dv ? (CAN as readonly string[]).indexOf(dv.can) : -1;
  return {
    namXem,
    thangAm: thangAm ?? null,
    tuoiAm,
    menh: {
      goc,
      'dai-van': dv?.chiIndex ?? null,
      nam: menhCuaNam(namXem),
      thang: thangAm ? menhCuaThang(goc, namXem, thangAm) : null,
    },
    daiVan: dv?.daiVan ? { tuTuoi: dv.daiVan.tuTuoi, denTuoi: dv.daiVan.denTuoi } : null,
    hoa: [
      ...datHoa(laSo, laSo.canNamIndex, 'goc'),
      ...(canDv >= 0 ? datHoa(laSo, canDv, 'dai-van') : []),
      ...datHoa(laSo, canCuaNam(namXem), 'nam'),
      ...(thangAm ? datHoa(laSo, canCuaThang(namXem, thangAm), 'thang') : []),
    ],
  };
}

/** Tên cung tại một vị trí, tính trên bàn của một lớp */
export function tenCungTrenBan(b: BanLop, lop: Lop, chiIndex: number): TenCungLop | null {
  const m = b.menh[lop];
  return m === null ? null : MUOI_HAI_CUNG[mod(chiIndex - m, 12)];
}

/** Vị trí của một cung trên bàn của một lớp */
export function viTriCung(b: BanLop, lop: Lop, cung: TenCungLop): number | null {
  const m = b.menh[lop];
  return m === null ? null : mod(m + MUOI_HAI_CUNG.indexOf(cung), 12);
}

/** Hoá lớp nào được xét và nặng bao nhiêu; đọc trên bàn nào và nặng bao nhiêu (tập 1, dòng 9070) */
const CACH_DOC: Record<CapHoi, { hoa: Partial<Record<Lop, number>>; ban: Partial<Record<Lop, number>> }> = {
  thang: { hoa: { thang: 1, nam: 0.5 }, ban: { nam: 3, goc: 2, thang: 1 } },
  nam: { hoa: { nam: 1, 'dai-van': 0.5 }, ban: { 'dai-van': 3, goc: 2, nam: 1 } },
  'dai-van': { hoa: { 'dai-van': 1, goc: 0.5 }, ban: { goc: 3, 'dai-van': 2 } },
};

/** Kỵ xung từ cung đối nặng hơn Kỵ nằm ngay trong cung (tập 1, dòng 8960-8964 và 9110) */
const DO_NANG: Record<QuanHe, { ky: number; khac: number }> = {
  'ngay-cung': { ky: 1, khac: 1 },
  'doi-cung': { ky: 1.15, khac: 0.7 },
  'tam-hop': { ky: 0.25, khac: 0.25 },
};

/** Khoa chỉ làm nhẹ Kỵ, không xoá được Kỵ */
const KHOA_GIAM_TOI_DA = 0.3;
export const NGUONG = { dangKe: 1.5, lech: 0.75, ro: 2.5 } as const;

function quanHeVoi(chiSao: number, chiCung: number): QuanHe | null {
  const d = mod(chiSao - chiCung, 12);
  return d === 0 ? 'ngay-cung' : d === 6 ? 'doi-cung' : d === 4 || d === 8 ? 'tam-hop' : null;
}

function gom(cham: Cham[]): ChamGom[] {
  const theo = new Map<string, Cham[]>();
  for (const c of cham) {
    const khoa = `${c.lop}|${c.hoa}`;
    theo.set(khoa, [...(theo.get(khoa) ?? []), c]);
  }
  return [...theo.values()]
    .map((moi) => {
      const xep = [...moi].sort((a, b) => b.diem - a.diem);
      const { hoa, sao, lop, chiIndex } = xep[0];
      return { hoa, sao, lop, chiIndex, diem: moi.reduce((t, c) => t + c.diem, 0), chinh: xep[0], moi: xep };
    })
    .sort((a, b) => b.diem - a.diem);
}

function maCua(loc: number, ky: number, quyen: number, khoa: number): MaHan {
  const hon = loc - ky;
  if (Math.max(loc, ky) < NGUONG.dangKe) {
    if (quyen >= NGUONG.dangKe && quyen >= khoa) return 'tu-lam';
    return khoa >= NGUONG.dangKe ? 'co-nguoi-giup' : 'khong-dong';
  }
  if (Math.abs(hon) < NGUONG.lech) return 'hai-mat';
  if (hon > 0) return hon >= NGUONG.ro ? 'tot-ro' : 'tot';
  return -hon >= NGUONG.ro ? 'xau-ro' : 'xau';
}

/** Đọc một cung ở một quãng thời gian */
export function docCungTheoLop(b: BanLop, cap: CapHoi, cung: TenCungLop): DocCung {
  const { hoa, ban } = CACH_DOC[cap];
  // Trẻ chưa vào vận đầu: không có bàn mười năm, bàn gốc thay chỗ của nó.
  const banDung = Object.entries(ban).filter(([lop]) => b.menh[lop as Lop] !== null) as [Lop, number][];
  const cham: Cham[] = b.hoa.flatMap((h) => {
    const heHoa = hoa[h.lop];
    if (!heHoa) return [];
    return banDung.flatMap(([lop, heBan]) => {
      const quanHe = quanHeVoi(h.chiIndex, viTriCung(b, lop, cung)!);
      if (!quanHe) return [];
      const nang = DO_NANG[quanHe][h.hoa === 'Hóa Kỵ' ? 'ky' : 'khac'];
      return [{ ...h, ban: lop, quanHe, diem: heBan * nang * heHoa }];
    });
  });
  // Tam hợp chỉ cộng thêm cho một hoá đã chạm thẳng (ngay cung hoặc đối cung). Một mình nó không quyết được
  // gì, nếu không thì có kết luận mà không có chuyện nào để kể.
  const tong = (t: TenHoa) => {
    const cua = cham.filter((c) => c.hoa === t);
    return cua.some((c) => c.quanHe !== 'tam-hop') ? cua.reduce((s, c) => s + c.diem, 0) : 0;
  };
  const loc = tong('Hóa Lộc');
  const quyen = tong('Hóa Quyền');
  const khoa = tong('Hóa Khoa');
  const kyGoc = tong('Hóa Kỵ');
  const ky = kyGoc - KHOA_GIAM_TOI_DA * Math.min(kyGoc, khoa);
  return { cung, cap, ma: maCua(loc, ky, quyen, khoa), loc, quyen, khoa, ky, cham: gom(cham) };
}

export const PHIA: Record<MaHan, 1 | 0 | -1> = {
  'tot-ro': 1, tot: 1, 'hai-mat': 0, 'tu-lam': 0, 'co-nguoi-giup': 0, 'khong-dong': 0, xau: -1, 'xau-ro': -1,
};

/**
 * Chọn chuyện để kể: chỗ chạm nặng nhất cùng phía với kết luận đứng trước, rồi tới phía bên kia nếu
 * đủ nặng để người đọc cần biết. Tối đa `toiDa` chuyện; tam hợp đứng một mình thì quá nhẹ để kể.
 */
export function chonChuyen(d: DocCung, toiDa = 3): ChamGom[] {
  const ke = d.cham.filter((c) => c.chinh.quanHe !== 'tam-hop');
  if (!ke.length) return [];
  const phia = PHIA[d.ma];
  const cungPhia = (c: ChamGom) => (phia < 0 ? c.hoa === 'Hóa Kỵ' : c.hoa !== 'Hóa Kỵ');
  if (phia === 0) return ke.slice(0, toiDa);
  const dau = ke.filter(cungPhia);
  const kia = ke.filter((c) => !cungPhia(c));
  if (!dau.length) return ke.slice(0, toiDa);
  // Chỉ kể một chuyện thì phải là chuyện sinh ra kết luận, không phải chuyện phía bên kia
  if (toiDa === 1) return [dau[0]];
  const kem = kia.filter((c) => c.diem >= 0.4 * dau[0].diem).slice(0, 1);
  return [...dau.slice(0, toiDa - kem.length), ...kem].sort((a, b) => (a === dau[0] ? -1 : b === dau[0] ? 1 : b.diem - a.diem));
}

/** Sao mang hai hoá khác nhau ở hai lớp của quãng đang hỏi: tập 1 dòng 850 dặn phải để ý riêng */
export function saoHaiHoa(b: BanLop, cap: CapHoi): { sao: string; chiIndex: number; tren: HoaLop; duoi: HoaLop }[] {
  const [tren, duoi]: [Lop, Lop] = cap === 'thang' ? ['nam', 'thang'] : cap === 'nam' ? ['dai-van', 'nam'] : ['goc', 'dai-van'];
  return b.hoa
    .filter((h) => h.lop === duoi)
    .flatMap((d) => b.hoa.filter((t) => t.lop === tren && t.sao === d.sao).map((t) => ({ sao: d.sao, chiIndex: d.chiIndex, tren: t, duoi: d })));
}
