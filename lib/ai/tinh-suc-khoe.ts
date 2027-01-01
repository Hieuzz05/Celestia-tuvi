import type { DongSuCo } from './su-co';

/**
 * AI đang chạy được hay cần người xử lý (CELES-125, 01/01/2027) — hàm thuần, kiểm ở scripts/test-suc-khoe-ai.ts.
 *
 * "Hỏng" là một trong ba:
 *  1. Lỗi không tự khỏi (hết credit, khoá hỏng) trong 26 giờ qua.
 *  2. Model chính không qua bài thử sáng gần nhất.
 *  3. Một model dự phòng trượt bài thử sáng ba ngày liền: một hai ngày thường là lỗi thoáng qua phía nhà cung cấp.
 * 26 giờ chứ không 24: giờ chạy của lịch hằng ngày xê dịch trong khoảng một tiếng.
 */
const GIO = 60 * 60 * 1000;
export const CUA_SO_GIO = 74;

export function tinhSucKhoe(dong: DongSuCo[], chinh: { provider: string; model: string } | null, bayGio: Date): 'tot' | 'hong' {
  if (!chinh) return 'hong';
  const tuoi = (d: DongSuCo) => (bayGio.getTime() - new Date(d.luc).getTime()) / GIO;
  const thu = dong.filter((d) => d.nguon === 'kiem-tra');
  if (dong.some((d) => d.nang && tuoi(d) <= 26)) return 'hong';
  if (thu.some((d) => d.provider === chinh.provider && d.model === chinh.model && tuoi(d) <= 26)) return 'hong';
  const ngayTruot = new Map<string, Set<string>>();
  for (const d of thu) {
    if (tuoi(d) > CUA_SO_GIO) continue;
    const k = `${d.provider}/${d.model}`;
    ngayTruot.set(k, (ngayTruot.get(k) ?? new Set()).add(d.luc.slice(0, 10)));
  }
  return [...ngayTruot.values()].some((s) => s.size >= 3) ? 'hong' : 'tot';
}
