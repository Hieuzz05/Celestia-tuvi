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
  /** Hoá Kỵ của lớp đang hỏi xung cung Mệnh của lớp trên, làm mọi chuyện khó hơn một bậc */
  xungMenh: HoaLop | null;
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

/**
 * Mỗi câu hỏi xét đúng hai lớp hoá: lớp đang hỏi (`duoi`) và lớp chứa nó (`tren`). Đọc trên bàn của lớp trên
 * trước (tập 1, dòng 9070). Bàn phụ chỉ tính khi hoá lớp trên đã chạm cung ấy trên chính bàn đó; ba bàn
 * không bao giờ cộng vào nhau (tập 1, dòng 8697).
 */
const CACH_DOC: Record<CapHoi, { duoi: Lop; tren: Lop; banChinh: Lop; banPhu?: Lop }> = {
  thang: { duoi: 'thang', tren: 'nam', banChinh: 'nam', banPhu: 'dai-van' },
  nam: { duoi: 'nam', tren: 'dai-van', banChinh: 'dai-van', banPhu: 'goc' },
  'dai-van': { duoi: 'dai-van', tren: 'goc', banChinh: 'goc' },
};

/** Chỉ để xếp chuyện nào kể trước, không tham gia kết luận. Kỵ xung nặng nhất (tập 1, dòng 9110) */
const DO_NANG: Record<QuanHe, { ky: number; khac: number }> = {
  'ngay-cung': { ky: 1, khac: 1 },
  'doi-cung': { ky: 1.15, khac: 0.7 },
  'tam-hop': { ky: 0.25, khac: 0.25 },
};
const NANG_LOP = { duoi: 1, tren: 0.8, banPhu: 0.6 } as const;

/** Bậc sao để so Khoa với Kỵ (tập 1, dòng 953 và 1011): Khoa ở sao bậc cao hơn thì gỡ được một bậc */
const BAC_SAO: Record<string, number> = {
  'Tử Vi': 6, 'Thiên Phủ': 6, 'Thái Dương': 5, 'Thái Âm': 5, 'Vũ Khúc': 4, 'Thất Sát': 3, 'Phá Quân': 3, 'Tham Lang': 3,
  'Thiên Cơ': 2, 'Liêm Trinh': 2, 'Thiên Lương': 2, 'Thiên Đồng': 2, 'Thiên Tướng': 2, 'Cự Môn': 2,
  'Văn Xương': 1, 'Văn Khúc': 1, 'Tả Phù': 1, 'Hữu Bật': 1,
};
const bac = (sao: string) => BAC_SAO[sao] ?? 0;

/** Quyền của ba sao này nằm ở Tật Ách là dấu xấu cho sức khoẻ (tập 2, dòng 6024, 6049, 6188) */
const QUYEN_HAI_SUC_KHOE = ['Vũ Khúc', 'Thiên Đồng', 'Tham Lang'];

const THANG_BAC: MaHan[] = ['xau-ro', 'xau', 'hai-mat', 'tot', 'tot-ro'];
/** Nhích kết luận một bậc; kết luận không thuộc thang tốt xấu thì giữ nguyên */
function nhich(ma: MaHan, buoc: 1 | -1): MaHan {
  const i = THANG_BAC.indexOf(ma);
  return i < 0 ? ma : THANG_BAC[Math.min(4, Math.max(0, i + buoc))];
}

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

/** Xét theo CẶP hai lớp (tập 1, dòng 8748-8750, 9098, 9108; Tinh thành tập 2, dòng 119), không trừ điểm. `chong`: hai lớp chồng
 * lên nhau trên CÙNG bàn chính thì mới được nói mức mạnh nhất. */
function maCua(co: (hoa: TenHoa, o: 'duoi' | 'tren') => boolean, chong: (a: TenHoa, b: TenHoa) => boolean): MaHan {
  const ky = { duoi: co('Hóa Kỵ', 'duoi'), tren: co('Hóa Kỵ', 'tren') };
  const loc = { duoi: co('Hóa Lộc', 'duoi'), tren: co('Hóa Lộc', 'tren') };
  const quyen = { duoi: co('Hóa Quyền', 'duoi'), tren: co('Hóa Quyền', 'tren') };
  const khoa = { duoi: co('Hóa Khoa', 'duoi'), tren: co('Hóa Khoa', 'tren') };
  if (ky.duoi && ky.tren) return loc.duoi && loc.tren ? 'hai-mat' : loc.duoi || loc.tren || !chong('Hóa Kỵ', 'Hóa Kỵ') ? 'xau' : 'xau-ro';
  if (ky.duoi) return loc.duoi ? 'hai-mat' : 'xau';
  if (ky.tren) {
    if (loc.duoi || loc.tren) return 'hai-mat';
    return quyen.duoi ? 'tu-lam' : khoa.duoi ? 'co-nguoi-giup' : 'xau';
  }
  if (loc.duoi || loc.tren) return chong('Hóa Lộc', 'Hóa Lộc') || chong('Hóa Lộc', 'Hóa Quyền') || chong('Hóa Quyền', 'Hóa Lộc') ? 'tot-ro' : 'tot';
  if (quyen.duoi || quyen.tren) return khoa.duoi && !quyen.duoi ? 'co-nguoi-giup' : 'tu-lam';
  return khoa.duoi || khoa.tren ? 'co-nguoi-giup' : 'khong-dong';
}

/** Đọc một cung ở một quãng thời gian */
export function docCungTheoLop(b: BanLop, cap: CapHoi, cung: TenCungLop): DocCung {
  const { duoi, tren, banChinh, banPhu } = CACH_DOC[cap];
  // Trẻ chưa vào vận đầu: không có bàn mười năm, bàn gốc thay chỗ của nó.
  const chinhDung = b.menh[banChinh] !== null ? banChinh : 'goc';
  const tamHoa = b.hoa.filter((h) => h.lop === duoi || h.lop === tren);
  const heTren = (h: HoaLop, lop: Lop) => quanHeVoi(h.chiIndex, viTriCung(b, lop, cung)!);
  const thang = (q: QuanHe | null) => q === 'ngay-cung' || q === 'doi-cung';
  const dungPhu = !!banPhu && banPhu !== chinhDung && b.menh[banPhu] !== null && tamHoa.some((h) => h.lop === tren && thang(heTren(h, banPhu)));
  const banDung: Lop[] = dungPhu ? [chinhDung, banPhu!] : [chinhDung];
  const chamCa: Cham[] = tamHoa.flatMap((h) =>
    banDung.flatMap((lop) => {
      const quanHe = heTren(h, lop);
      if (!quanHe) return [];
      const nang = DO_NANG[quanHe][h.hoa === 'Hóa Kỵ' ? 'ky' : 'khac'];
      return [{ ...h, ban: lop, quanHe, diem: nang * (h.lop === duoi ? NANG_LOP.duoi : NANG_LOP.tren) * (lop === chinhDung ? 1 : NANG_LOP.banPhu) }];
    }),
  );
  // Hỏi mười năm mà hoá của vận không chạm thẳng vào cung thì hoá gốc cũng không tự làm nên chuyện:
  // nó có sẵn cả đời, chỉ nặng nhẹ thêm khi vận gọi tới (tập 1, dòng 9104).
  const chiCoGoc = cap === 'dai-van' && b.menh['dai-van'] !== null && !chamCa.some((c) => c.lop === duoi && thang(c.quanHe));
  const cham = chiCoGoc ? chamCa.filter((c) => c.lop === duoi) : chamCa;
  // Tam hợp một mình không quyết được gì (tập 1, dòng 9033): chỉ chạm thẳng mới vào kết luận
  const chamThang = cham.filter((c) => thang(c.quanHe));
  const cua = (hoa: TenHoa) => chamThang.filter((c) => c.hoa === hoa);
  const oBanChinh = (hoa: TenHoa, lop: Lop) => cua(hoa).some((c) => c.lop === lop && c.ban === chinhDung);
  let ma = maCua((hoa, o) => cua(hoa).some((c) => c.lop === (o === 'duoi' ? duoi : tren)), (a, b2) => oBanChinh(a, duoi) && oBanChinh(b2, tren));

  // Kỵ đứng yên trong Điền Trạch, không kèm hoá nào khác: tiền dồn vào nhà cửa, chưa phải chuyện xấu
  // (tập 1, dòng 1076-1077; tập 2, dòng 7387). Thái Âm Kỵ ở đây thì hao thật (tập 2, dòng 6151).
  if (cung === 'Điền Trạch' && ma === 'xau' && chamThang.every((c) => c.hoa === 'Hóa Kỵ' && c.quanHe === 'ngay-cung' && c.sao !== 'Thái Âm')) ma = 'hai-mat';
  if (cung === 'Tật Ách' && ma === 'tu-lam' && cua('Hóa Quyền').some((c) => c.quanHe === 'ngay-cung' && QUYEN_HAI_SUC_KHOE.includes(c.sao))) ma = 'xau';
  // Tử Vi Hóa Khoa ở Phu Thê: giữ thể diện với nhau chứ không hoà thuận hơn (tập 2, dòng 5941)
  if (cung === 'Phu Thê' && ma === 'co-nguoi-giup' && cua('Hóa Khoa').every((c) => c.sao === 'Tử Vi')) ma = 'khong-dong';

  // Khoa chỉ gỡ nổi MỘT Hoá Kỵ; hai Hoá Kỵ cùng vào thì không gỡ
  const bacKy = Math.max(0, ...cua('Hóa Kỵ').map((c) => bac(c.sao)));
  if (PHIA[ma] < 0 && new Set(cua('Hóa Kỵ').map((c) => c.lop)).size === 1 && cua('Hóa Khoa').some((c) => bac(c.sao) > bacKy)) ma = nhich(ma, 1);

  // Kỵ của lớp đang hỏi xung thẳng cung Mệnh của lớp trên: chuyện nào cũng khó hơn một bậc (tập 1, dòng 9091)
  const xungMenh = tamHoa.find((h) => h.lop === duoi && h.hoa === 'Hóa Kỵ' && quanHeVoi(h.chiIndex, b.menh[chinhDung]!) === 'doi-cung') ?? null;
  if (xungMenh && cung !== 'Mệnh') ma = nhich(ma, -1);

  return { cung, cap, ma, xungMenh: cung === 'Mệnh' ? null : xungMenh, cham: gom(cham) };
}

/** Thứ hạng để so các chuyện với nhau khi người ta hỏi chung: bậc kết luận trước, chỗ chạm nặng sau */
export function hangCua(d: DocCung): number {
  const i = THANG_BAC.indexOf(d.ma);
  const nang = d.cham.reduce((t, c) => t + (c.chinh.quanHe === 'tam-hop' ? 0 : c.hoa === 'Hóa Kỵ' ? -c.diem : c.hoa === 'Hóa Lộc' ? c.diem : 0), 0);
  return (i < 0 ? 0 : i - 2) * 10 + nang;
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
  const dau = ke.filter(cungPhia);
  // Hai Hoá Kỵ cùng vào một chỗ thì cả hai phải được kể (tập 1, dòng 9098)
  const songKy = ke.filter((c) => c.hoa === 'Hóa Kỵ');
  if (toiDa > 1 && songKy.length > 1 && phia <= 0) return [...songKy, ...ke.filter((c) => c.hoa !== 'Hóa Kỵ')].slice(0, toiDa);
  const kia = ke.filter((c) => !cungPhia(c));
  if (phia === 0) {
    // Vừa được vừa mất thì mỗi bên phải có một chuyện
    const loc = ke.find((c) => c.hoa === 'Hóa Lộc');
    const hai = d.ma === 'hai-mat' && toiDa > 1 && loc && songKy.length ? [loc, songKy[0]].sort((a, b) => b.diem - a.diem) : [];
    return [...hai, ...ke.filter((c) => !hai.includes(c))].slice(0, toiDa);
  }
  if (!dau.length) return ke.slice(0, toiDa);
  // Chỉ kể một chuyện thì phải là chuyện sinh ra kết luận, không phải chuyện phía bên kia
  if (toiDa === 1) return [dau[0]];
  const kem = kia.filter((c) => c.diem >= 0.4 * dau[0].diem).slice(0, 1);
  return [...dau.slice(0, toiDa - kem.length), ...kem].sort((a, b) => (a === dau[0] ? -1 : b === dau[0] ? 1 : b.diem - a.diem));
}

/**
 * Hoá của riêng năm rơi vào cung đang hỏi TRÊN BÀN CỦA NĂM. Bàn của vận vẫn quyết mức (Tinh thành tập 2, dòng 212);
 * chỗ này chỉ cho biết năm nay khác các năm khác ở đâu (tập 1, dòng 9108), nên không đụng tới `ma`.
 */
export function hoaRiengNam(b: BanLop, cung: TenCungLop): ChamGom[] {
  const chi = viTriCung(b, 'nam', cung);
  if (chi === null) return [];
  return b.hoa
    .filter((h) => h.lop === 'nam')
    .flatMap((h) => {
      const quanHe = quanHeVoi(h.chiIndex, chi);
      if (quanHe !== 'ngay-cung' && quanHe !== 'doi-cung') return [];
      const chinh: Cham = { ...h, ban: 'nam', quanHe, diem: DO_NANG[quanHe][h.hoa === 'Hóa Kỵ' ? 'ky' : 'khac'] };
      return [{ ...h, diem: chinh.diem, chinh, moi: [chinh] }];
    })
    .sort((x, y) => Number(x.chinh.quanHe !== 'ngay-cung') - Number(y.chinh.quanHe !== 'ngay-cung') || y.diem - x.diem);
}

/** Sao mang hai hoá khác nhau ở hai lớp của quãng đang hỏi: tập 1 dòng 850 dặn phải để ý riêng */
export function saoHaiHoa(b: BanLop, cap: CapHoi): { sao: string; chiIndex: number; tren: HoaLop; duoi: HoaLop }[] {
  const [tren, duoi]: [Lop, Lop] = cap === 'thang' ? ['nam', 'thang'] : cap === 'nam' ? ['dai-van', 'nam'] : ['goc', 'dai-van'];
  return b.hoa
    .filter((h) => h.lop === duoi)
    .flatMap((d) => b.hoa.filter((t) => t.lop === tren && t.sao === d.sao && t.hoa !== d.hoa).map((t) => ({ sao: d.sao, chiIndex: d.chiIndex, tren: t, duoi: d })));
}
