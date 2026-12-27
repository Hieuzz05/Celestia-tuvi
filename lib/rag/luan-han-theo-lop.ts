import { luanHan, type CapLuanHan, type HuongQuang, type LuanHan } from '@/lib/tuvi/luan-han';
import type { NgonNguDoc } from '@/lib/tuvi/quick-read-noi-dung';
import type { LaSo } from '@/lib/tuvi/ansao';
import { chonBoiCanh, type DuKienLaSo } from './boi-canh-la-so';
import { lopHanBat } from './co-lop-han';
import { tinhNghiengVe } from './nghieng-ve';
import type { KeHoachTruyVan, LopHan } from './planner';

/**
 * Luận hạn của Hành trình, nhịp lấy từ CÙNG kết luận mà Hỏi Celes dùng (CELES-29).
 *
 * Trước đây trang Hành trình tự đếm số sao thuận / cản ở mấy cung rồi so hai con số. Đếm sao thì
 * một sao nặng nhất ngang một sao phụ, và trang này có thể ghi "Tiến" cho đúng cái năm mà hỏi
 * Celes lại nghe là vướng. Giờ cả hai đọc một phép cân: lớp hạn quyết chiều, cung gốc quyết mức.
 */

/** Tăng khi cách tính nhịp / chiều lĩnh vực đổi: bài đã đệm của hai trang nhịp viết lại khi mở */
export const PHIEN_BAN_NHIP = '2026.12.1';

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
  return (
    tinhNghiengVe({
      laSo,
      chuDe: 'tong-quan',
      lopHan: LOP_THEO_CAP[cap],
      namXem: nam,
      thangXem: thang,
      focused: true,
      lopHanMoi: true,
      ...(cung ? { cungChinh: cung } : { hoiChung: true }),
    })?.huong ?? null
  );
}

export function luanHanTheoLop(
  laSo: LaSo,
  cap: CapLuanHan,
  nam: number,
  thang: number,
  ngonNgu: NgonNguDoc = 'vi'
): LuanHan {
  return luanHan(laSo, cap, nam, thang, (cung) => huongCuaQuang(laSo, cap, nam, thang, cung), ngonNgu);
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
