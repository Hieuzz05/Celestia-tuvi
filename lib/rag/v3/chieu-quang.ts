import type { LaSo } from '@/lib/tuvi/ansao';
import type { NhomChuyen } from '@/lib/tuvi/nghia-sao-hoa';
import type { HuongQuang } from '@/lib/tuvi/luan-han';
import { boMocDau, docNhomQuang, docQuang, type DocChuyen } from '../focused/doc-han-cap';

/**
 * CHIỀU CỦA MỘT QUÃNG cho Chuyên sâu (01/01/2027).
 *
 * Trước đây dòng "chuỗi đại vận" chỉ có sao gốc của cung và nền cung, nên bài "khi nào lên, khi nào chững" chấm
 * từng chặng bằng sao tĩnh, và nói ngược trang Hành trình trên cùng một lá số. Ở đây đọc lại đúng phép mà Hành
 * trình và Hỏi Celes đang dùng (hoá của vận, của năm, đặt lên nền gốc): lớp hạn quyết chiều, nền cung chỉ quyết mức.
 */

/** Cung câu hỏi lấy làm gốc → mặt đời để đọc riêng. Mệnh không có ở đây: câu ấy hỏi cả quãng */
const NHOM_CUA_CUNG: Record<string, NhomChuyen> = {
  'Quan Lộc': 'viec',
  'Tài Bạch': 'tien',
  'Phu Thê': 'tinh',
  'Điền Trạch': 'nha',
  'Tật Ách': 'khoe',
  'Phụ Mẫu': 'chaMe',
  'Tử Tức': 'con',
  'Nô Bộc': 'ban',
  'Huynh Đệ': 'anhEm',
  'Thiên Di': 'di',
  'Phúc Đức': 'long',
};

export const LOI_CHIEU: Record<HuongQuang, string> = {
  'thuan-ro': 'thuận lợi',
  'thuan-nhe': 'khá thuận',
  'can-bang': 'có được có khó',
  'can-nhe': 'hơi khó',
  'can-ro': 'vất vả',
};

const TEN_LOP = { goc: 'gốc', 'dai-van': 'của vận', nam: 'của năm', thang: 'của tháng' } as const;

/** Một dòng căn cứ. Không viết dạng "Hóa X vào Sao (Cung)": truy-hoi-v3 bóc dạng ấy ra để tra thêm sách */
const canCu = (d: DocChuyen) =>
  d.chuyen
    .slice(0, 2)
    .map((c) => `${c.sao} mang ${c.hoa} ${TEN_LOP[c.lop as keyof typeof TEN_LOP] ?? ''} ở cung ${c.cung}`.replace(/\s+/gu, ' '))
    .join(', ');

const ke = (nhan: string, d: DocChuyen, moc: string) => {
  const cu = canCu(d);
  return `${nhan}: ${boMocDau(d.traLoi, moc).replace(/[.\s]+$/u, '')}${cu ? ` (vì ${cu})` : ''}`;
};

export function chieuQuang(
  laSo: LaSo,
  cap: 'giai-doan' | 'nam',
  nam: number,
  cungGoc: string | undefined
): { huong: HuongQuang; loi: string; sao: string[] } {
  const nhom = cungGoc ? NHOM_CUA_CUNG[cungGoc] : undefined;
  const q = docQuang(laSo, cap, nam, 1);
  const rieng = nhom ? docNhomQuang(laSo, cap, nam, 1, nhom) : null;
  const dung = rieng ? [rieng] : [q.tot, q.xau].filter((x): x is DocChuyen => !!x);
  const phan = rieng
    ? [ke('chuyện đang hỏi', rieng, q.moc)]
    : [q.tot && ke('được', q.tot, q.moc), q.xau && ke('khó', q.xau, q.moc)].filter(Boolean);
  const huong = rieng?.huong ?? q.huong;
  return {
    huong,
    loi: `Nhìn chung: ${LOI_CHIEU[huong]}${phan.length ? `; ${phan.join('; ')}` : ''}.`,
    sao: [...new Set(dung.flatMap((d) => d.chuyen.slice(0, 2).flatMap((c) => [c.sao, c.hoa as string])))],
  };
}
