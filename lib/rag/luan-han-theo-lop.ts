import { khungLuanHan, type CapLuanHan, type HuongQuang, type LuanHan, type YeuTo } from '@/lib/tuvi/luan-han';
import type { NgonNguDoc } from '@/lib/tuvi/quick-read-noi-dung';
import type { LaSo } from '@/lib/tuvi/ansao';
import { chonBoiCanh, type DuKienLaSo } from './boi-canh-la-so';
import { lopHanBat } from './co-lop-han';
import { boMocDau, docQuang, huongQuang, type ChuyenQuang, type DocQuang } from './focused/doc-han-cap';
import { TEN_CHUYEN } from './focused/ke-han';
import type { KeHoachTruyVan, LopHan } from './planner';

/**
 * Luận hạn của Hành trình, đọc bằng CÙNG phép mà Hỏi Celes dùng (CELES-29, CELES-120).
 *
 * Kết luận, câu trả lời và chuyện kể đều lấy từ Tứ Hoá của quãng đang xem (`docQuang`), nên trang này và
 * chat không thể nói hai đằng về cùng một năm. Khung trang (căn cứ, câu hỏi gợi ý) vẫn do `khungLuanHan` dựng.
 */

/** Nằm trong khoá đệm của MỌI bề mặt viết chữ (`phien-ban-chu.ts`): chỉ tăng khi cách tính chung đổi */
export const PHIEN_BAN_NHIP = '2026.12.1';
/** Riêng hai trang nhịp (`/api/nhip`, `/api/luan-han`): tăng khi cách đọc hạn hay chuyện kể đổi, bài luận sâu không phải viết lại */
export const PHIEN_BAN_KE_HAN = '2027.01.01';

/** Các lớp hạn mà một trang nhịp được đọc; trang 10 năm không đọc năm hay tháng nào */
export const LOP_THEO_CAP: Record<CapLuanHan, LopHan[]> = {
  'giai-doan': ['dai-van'],
  nam: ['dai-van', 'luu-nien'],
  thang: ['dai-van', 'luu-nien', 'nguyet-han'],
};

/** Chiều của cả quãng (`cung` = null) hoặc của riêng một cung trong quãng ấy */
export function huongCuaQuang(
  laSo: LaSo,
  cap: CapLuanHan,
  nam: number,
  thang: number,
  cung: string | null
): HuongQuang | null {
  return huongQuang(laSo, cap, nam, thang, cung);
}

const TEN_LOP = (l: ChuyenQuang['lop'], nam: number, thang: number): string =>
  ({ goc: 'lá số gốc', 'dai-van': 'vận mười năm', nam: `năm ${nam}`, thang: `tháng ${thang} âm` })[l];

/** Dòng tận dụng / lưu ý: chuyện của những phần cùng chiều, mỗi sao mỗi hoá một lần, tối đa ba */
function chonDong(q: DocQuang, nam: number, thang: number, ky: boolean): YeuTo[] {
  const phan = [ky ? q.xau : q.tot, ...Object.values(q.linhVuc)].filter((x) => x && (ky ? !x.huong.startsWith('thuan') : x.huong !== 'can-nhe' && x.huong !== 'can-ro'));
  const daCo = new Set<string>();
  const ra: YeuTo[] = [];
  for (const c of [...phan.flatMap((x) => x!.chuyen.filter((c) => c.nhom !== 'minh')), ...(ky && q.veMinh ? [q.veMinh] : [])]) {
    if ((c.hoa === 'Hóa Kỵ') !== ky || daCo.has(c.sao + c.hoa) || ra.length === 3) continue;
    // Hoá Quyền ngoài công việc thường là chuyện giành quyền quyết, không phải điều để tận dụng
    if (c.hoa === 'Hóa Quyền' && c.nhom !== 'viec' && c.nhom !== q.tot?.nhom) continue;
    daCo.add(c.sao + c.hoa);
    ra.push({ sao: c.sao, cung: c.cung, lop: TEN_LOP(c.lop, nam, thang), cau: c.cau });
  }
  return ra;
}

function chuDeVaTieuDe(q: DocQuang): { chuDeChinh: string; tieuDe: string } {
  const [tot, xau] = [q.tot && TEN_CHUYEN[q.tot.nhom], q.xau && TEN_CHUYEN[q.xau.nhom]];
  const moc = q.moc[0].toUpperCase() + q.moc.slice(1);
  if (tot && xau) return { chuDeChinh: `${tot}, ${xau}`, tieuDe: `${moc}: tốt nhất là ${tot}, khó nhất là ${xau}` };
  if (tot) return { chuDeChinh: tot, tieuDe: `${moc}: tốt nhất là ${tot}` };
  if (xau) return { chuDeChinh: xau, tieuDe: `${moc}: khó nhất là ${xau}` };
  const dau = TEN_CHUYEN[q.dau.nhom];
  return { chuDeChinh: dau, tieuDe: `${moc}: đáng nói nhất là ${dau}` };
}

/** Dòng chữ lớn đầu trang, đọc xong là biết quãng này thế nào */
function noiGon(q: DocQuang): string {
  if (q.huong.startsWith('thuan')) return 'Chuyện tốt nhiều hơn chuyện khó';
  if (q.huong.startsWith('can-') && q.huong !== 'can-bang') return 'Chuyện khó nhiều hơn chuyện tốt';
  return q.tot && q.xau ? 'Có chuyện tốt, có chuyện khó' : 'Chưa có chuyện gì lớn';
}

export function luanHanTheoLop(
  laSo: LaSo,
  cap: CapLuanHan,
  nam: number,
  thang: number,
  ngonNgu: NgonNguDoc = 'vi'
): LuanHan {
  const khung = khungLuanHan(laSo, cap, nam, thang, ngonNgu);
  const q = docQuang(laSo, cap, nam, thang);
  const cauDau = q.tot && q.xau ? [q.tot.traLoi, boMocDau(q.xau.traLoi, q.moc)] : [(q.tot ?? q.xau ?? q.dau).traLoi];
  return {
    ...khung,
    ...chuDeVaTieuDe(q),
    nhip: { nhan: noiGon(q), mo: cauDau.join(' ') },
    tanDung: chonDong(q, nam, thang, false),
    luuY: chonDong(q, nam, thang, true),
    linhVuc: khung.linhVuc.flatMap((lv) => {
      const d = q.linhVuc[lv.id];
      if (!d) return [];
      return {
        ...lv,
        nhan: d.nhom === 'hoc' ? 'Học hành' : lv.nhan,
        chieu: d.huong,
        cau: [boMocDau(d.traLoi, q.moc), d.chuyen[0]?.cau].filter(Boolean).join(' '),
        thuan: d.chuyen.filter((c) => c.hoa !== 'Hóa Kỵ').map((c) => c.cau),
        can: d.chuyen.filter((c) => c.hoa === 'Hóa Kỵ').map((c) => c.cau),
      };
    }),
  };
}

/**
 * Dữ kiện cho bài viết của một quãng: cùng những thứ phép cân đã dùng để ra chiều (tứ hoá đại vận,
 * lưu tứ hoá, sao lưu chiếu tới). Thiếu chúng thì model chỉ còn sao gốc để giải thích một kết luận
 * đến từ vận, và phải tự nghĩ ra lý do.
 */
export function duKienTheoLop(laSo: LaSo, keHoach: KeHoachTruyVan, namXem: number, thangXem: number): DuKienLaSo[] {
  const { duKien } = chonBoiCanh({ laSo, keHoach, namXem, thangXem, focused: true, lopHanMoi: lopHanBat() });
  if (keHoach.lopHan.includes('luu-nien')) return duKien;
  // Bài 10 năm đệm chung cho cả đại vận: tứ hoá đại vận không đổi theo năm, nên bỏ chữ ghi năm đang bấm
  return duKien.map((d) => (d.loai === 'tu-hoa-dai-van' ? { ...d, noiDung: d.noiDung.replace(/, tại năm \d+/, '') } : d));
}
