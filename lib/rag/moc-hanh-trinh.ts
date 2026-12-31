import type { LaSo } from '@/lib/tuvi/ansao';
import type { MocHanhTrinh } from '@/lib/tuvi/hanh-trinh';
import { boMocDau, docQuang } from './focused/doc-han-cap';

/**
 * Câu nằm cạnh từng mốc trên dòng thời gian Hành trình (CELES-120).
 *
 * Trước đây AI viết từ chính tinh của cung mà mốc rơi vào, nên mốc nói một đằng còn bài mở ra khi
 * bấm vào mốc nói một nẻo. Giờ mốc lấy thẳng chuyện tốt nhất và chuyện khó nhất của đúng quãng ấy,
 * cùng chỗ mà bài chi tiết và chat đọc. Không gọi AI, không cần đệm.
 */
export function chuMocHanhTrinh(laSo: LaSo, ds: readonly MocHanhTrinh[], namXem: number): Record<string, string> {
  const namSinh = laSo.thongTin.amLich.nam;
  return Object.fromEntries(
    ds.map((m) => {
      const so = Number(m.id.split('-').pop());
      const nam = m.loai === 'giai-doan' ? namSinh + so - 1 : m.loai === 'nam' ? so : namXem;
      const q = docQuang(laSo, m.loai, nam, m.loai === 'thang' ? so : 1);
      const doc = q.tot || q.xau ? [q.tot, q.xau] : [q.dau];
      return [m.id, doc.flatMap((d) => (d ? [`${boMocDau(d.traLoi, q.moc)}.`.replace(/([.!?])\.$/, '$1')] : [])).join(' ')];
    })
  );
}
