/**
 * ĐỌC MỘT QUÃNG CHO TRANG HÀNH TRÌNH (CELES-120, CEL-211), bằng đúng phép đọc mà chat dùng.
 *
 * Kết luận, câu trả lời và chuyện kể đi cùng nhau từ một lần đọc: đổi kết luận mà giữ lý do cũ (sao gốc của
 * từng cung) thì trang này nói một đằng, giải thích một nẻo.
 */

import { cungDaiVan, type LaSo } from '@/lib/tuvi/ansao';
import { cauTraLoi, CUNG_CUA_NHOM, type NhomChuyen } from '@/lib/tuvi/nghia-sao-hoa';
import { docCungTheoLop, dungBanLop, PHIA, type BanLop, type CapHoi, type DocCung, type MaHan } from '@/lib/tuvi/tu-hoa-lop';
import type { CapLuanHan, HuongQuang } from '@/lib/tuvi/luan-han';
import { docChung, keChuyen, laTreEm, type ChuyenKe } from './ke-han';
import { HUONG_CUA_MA } from './quet-ke';

/** Sáu ô "Luận theo lĩnh vực" của trang Hành trình */
export const NHOM_CUA_LINH_VUC: Record<string, NhomChuyen> = {
  'cong-viec': 'viec',
  'tai-chinh': 'tien',
  'tinh-cam': 'tinh',
  'gia-dinh': 'chaMe',
  'suc-khoe': 'khoe',
  'tinh-than': 'long',
};

/** Trẻ con không có ô tiền bạc và tình cảm; ô công việc đọc thành chuyện học */
const NHOM_TRE_EM: Record<string, NhomChuyen> = { 'cong-viec': 'hoc', 'gia-dinh': 'chaMe', 'suc-khoe': 'khoe', 'tinh-than': 'long' };

/** Một chuyện, kèm cung của lá số gốc mà sao ấy nằm (để trang ghi được căn cứ) */
export type ChuyenQuang = ChuyenKe & { cung: string };

export interface DocChuyen {
  nhom: NhomChuyen;
  ma: MaHan;
  huong: HuongQuang;
  traLoi: string;
  chuyen: ChuyenQuang[];
}

export interface DocQuang {
  /** Tên quãng nói lên được: "năm 2027", "tháng 3 âm năm 2027", "vận 33-42 tuổi" */
  moc: string;
  huong: HuongQuang;
  tot: DocChuyen | null;
  xau: DocChuyen | null;
  /** Có khi không chuyện nào hẳn tốt hay hẳn khó */
  dau: DocChuyen;
  linhVuc: Record<string, DocChuyen>;
  /** Hoá Kỵ chạm thẳng cung Mệnh: kể một lần cho cả quãng, không lặp trong từng lĩnh vực */
  veMinh: ChuyenQuang | null;
}

const hoiCuaCap = (cap: CapLuanHan): CapHoi => (cap === 'giai-doan' ? 'dai-van' : cap);

function mocCuaCap(laSo: LaSo, cap: CapLuanHan, nam: number, thang: number): string {
  if (cap === 'nam') return `năm ${nam}`;
  if (cap === 'thang') return `tháng ${thang} âm năm ${nam}`;
  const dv = cungDaiVan(laSo, nam - laSo.thongTin.amLich.nam + 1)?.daiVan;
  return dv ? `vận ${dv.tuTuoi}-${dv.denTuoi} tuổi` : 'mười năm này';
}

/** Quãng 10 năm chỉ đọc hoá gốc và hoá của vận, nên năm đang bấm không được đổi kết quả */
function banCuaCap(laSo: LaSo, cap: CapLuanHan, nam: number, thang: number): BanLop {
  return dungBanLop(laSo, nam, cap === 'thang' ? thang : undefined);
}

/**
 * Chiều của cả quãng, từ chuyện tốt nhất và chuyện khó nhất. Quãng nào cũng có cả hai thì xem bên nào rõ hơn;
 * ngang nhau thì để lẫn lộn, không cộng điểm các chuyện lại.
 */
function huongChung(tot: DocCung | null, xau: DocCung | null): HuongQuang {
  if (tot && !xau) return HUONG_CUA_MA[tot.ma];
  if (xau && !tot) return HUONG_CUA_MA[xau.ma];
  if (!tot || !xau) return 'can-bang';
  if (tot.ma === 'tot-ro' && xau.ma === 'xau') return 'thuan-nhe';
  if (xau.ma === 'xau-ro' && tot.ma === 'tot') return 'can-nhe';
  return 'can-bang';
}

export function huongQuang(laSo: LaSo, cap: CapLuanHan, nam: number, thang: number, cung: string | null): HuongQuang {
  const b = banCuaCap(laSo, cap, nam, thang);
  if (cung) return HUONG_CUA_MA[docCungTheoLop(b, hoiCuaCap(cap), cung as Parameters<typeof docCungTheoLop>[2]).ma];
  const { tot, xau } = docChung(b, hoiCuaCap(cap));
  return huongChung(tot?.d ?? null, xau?.d ?? null);
}

export function docQuang(laSo: LaSo, cap: CapLuanHan, nam: number, thang: number): DocQuang {
  const b = banCuaCap(laSo, cap, nam, thang);
  const hoi = hoiCuaCap(cap);
  const moc = mocCuaCap(laSo, cap, nam, thang);
  const cungCua = (c: ChuyenKe) => {
    const h = b.hoa.find((x) => x.sao === c.sao && x.hoa === c.hoa && x.lop === c.lop);
    return laSo.cungs.find((x) => x.chiIndex === h?.chiIndex)?.tenCung ?? '';
  };
  let veMinh: ChuyenQuang | null = null;
  const doc = (nhom: NhomChuyen, d: DocCung): DocChuyen => {
    const ke = keChuyen(d, b, laSo, nhom, `tháng ${thang} âm`, 2).map((c) => ({ ...c, cung: cungCua(c) }));
    veMinh ??= ke.find((c) => c.nhom === 'minh') ?? null;
    const rieng = ke.filter((c) => c.nhom !== 'minh');
    return {
      nhom,
      ma: d.ma,
      huong: HUONG_CUA_MA[d.ma],
      traLoi: cauTraLoi(nhom, d.ma, moc),
      // Kết luận khó chỉ vì Hoá Kỵ ở cung Mệnh thì vẫn phải kể nó, không thì câu khó đứng trơ không lý do
      chuyen: rieng.length || PHIA[d.ma] >= 0 ? rieng : ke,
    };
  };
  const { tot, xau, dau } = docChung(b, hoi);
  const ra = {
    moc,
    huong: huongChung(tot?.d ?? null, xau?.d ?? null),
    tot: tot && doc(tot.nhom, tot.d),
    xau: xau && doc(xau.nhom, xau.d),
    dau: doc(dau.nhom, dau.d),
    linhVuc: Object.fromEntries(
      Object.entries(laTreEm(b, hoi) ? NHOM_TRE_EM : NHOM_CUA_LINH_VUC).map(([id, nhom]) => [id, doc(nhom, docCungTheoLop(b, hoi, CUNG_CUA_NHOM[nhom]))])
    ),
  };
  return { ...ra, veMinh };
}

/** Một mặt đời bất kỳ của quãng, cùng phép đọc với docQuang. Trẻ con hỏi công việc thì đọc thành chuyện học */
export function docNhomQuang(laSo: LaSo, cap: CapLuanHan, nam: number, thang: number, nhom: NhomChuyen): DocChuyen {
  const b = banCuaCap(laSo, cap, nam, thang);
  const hoi = hoiCuaCap(cap);
  const n = nhom === 'viec' && laTreEm(b, hoi) ? 'hoc' : nhom;
  const d = docCungTheoLop(b, hoi, CUNG_CUA_NHOM[n]);
  const ke = keChuyen(d, b, laSo, n, `tháng ${thang} âm`, 2).map((c) => {
    const h = b.hoa.find((x) => x.sao === c.sao && x.hoa === c.hoa && x.lop === c.lop);
    return { ...c, cung: laSo.cungs.find((x) => x.chiIndex === h?.chiIndex)?.tenCung ?? '' };
  });
  const rieng = ke.filter((c) => c.nhom !== 'minh');
  return {
    nhom: n,
    ma: d.ma,
    huong: HUONG_CUA_MA[d.ma],
    traLoi: cauTraLoi(n, d.ma, mocCuaCap(laSo, cap, nam, thang)),
    chuyen: rieng.length || PHIA[d.ma] >= 0 ? rieng : ke,
  };
}

/** Tên quãng đã nói ở câu trước hoặc ở đầu trang thì câu sau vào thẳng chuyện */
export function boMocDau(cau: string, moc: string): string {
  const dau = moc[0].toUpperCase() + moc.slice(1);
  if (!cau.startsWith(dau)) return cau;
  const con = cau.slice(dau.length).replace(/^[\s,:]+/, '');
  return con[0].toUpperCase() + con.slice(1);
}
