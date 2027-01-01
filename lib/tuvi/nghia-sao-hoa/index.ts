/**
 * Cửa vào kho chuyện sao và hoá (CELES-120). Hàm thuần, app dùng được.
 */

import type { TenHoa } from '../tu-hoa-han';
import type { TenCungLop } from '../tu-hoa-lop';
import type { KhoChuyen, NhomChuyen } from './kieu';
import { CHUYEN_LOC } from './loc';
import { CHUYEN_QUYEN } from './quyen';
import { CHUYEN_KHOA } from './khoa';
import { CHUYEN_KY } from './ky';

export { NHOM_CHUYEN } from './kieu';
export type { NhomChuyen, ChuyenSaoHoa, DongSach } from './kieu';
export { TRA_LOI, cauTraLoi } from './tra-loi';
export { TRA_LOI_KHAC } from './tra-loi-khac';
export { VIEC_LUC_TIM_VIEC } from './tim-viec';
export { saoCoi, SAO_COI } from './sao-lo-gi';
export { cauCapGoc, cauCapHoa, CAP_HOA } from './cap-hoa';

export const KHO: KhoChuyen = {
  'Hóa Lộc': CHUYEN_LOC,
  'Hóa Quyền': CHUYEN_QUYEN,
  'Hóa Khoa': CHUYEN_KHOA,
  'Hóa Kỵ': CHUYEN_KY,
};

/** Cung chính để đọc từng nhóm chuyện */
export const CUNG_CUA_NHOM: Record<NhomChuyen, TenCungLop> = {
  minh: 'Mệnh',
  viec: 'Quan Lộc',
  hoc: 'Quan Lộc',
  tien: 'Tài Bạch',
  tinh: 'Phu Thê',
  duyen: 'Phu Thê',
  nha: 'Điền Trạch',
  khoe: 'Tật Ách',
  chaMe: 'Phụ Mẫu',
  sep: 'Phụ Mẫu',
  con: 'Tử Tức',
  hun: 'Tử Tức',
  ban: 'Nô Bộc',
  anhEm: 'Huynh Đệ',
  di: 'Thiên Di',
  long: 'Phúc Đức',
};

/** Chuyện hay gặp khi `sao` mang `hoa` rơi vào nhóm này; null khi can không bao giờ sinh ra cặp đó */
export function chuyenCua(sao: string, hoa: TenHoa, nhom: NhomChuyen): string | null {
  return KHO[hoa][sao]?.[nhom] ?? null;
}
