import { NextResponse } from 'next/server';
import { modelKhaDungThuc } from '@/lib/ai/nguon-cau-hinh';
import type { DongSuCo } from '@/lib/ai/su-co';
import { CUA_SO_GIO, tinhSucKhoe } from '@/lib/ai/tinh-suc-khoe';
import { taoSupabaseAdmin } from '@/lib/supabase/admin';

/**
 * Celes có đang trả lời được không — công khai, CHỈ một chữ: tot | hong | khong-ro (CELES-125).
 *
 * `.github/workflows/suc-khoe.yml` gọi mỗi sáng; khác "tot" thì lượt chạy đỏ và GitHub gửi thư cho chủ dự án.
 * Không trả tên model, nhà cung cấp hay nội dung lỗi: chi tiết nằm ở trang quản trị.
 */
export const dynamic = 'force-dynamic';

export async function GET() {
  const tra = (tinhTrang: 'tot' | 'hong' | 'khong-ro') =>
    NextResponse.json({ tinhTrang }, { headers: { 'Cache-Control': 'public, s-maxage=300' } });
  const db = taoSupabaseAdmin();
  if (!db) return tra('khong-ro');
  const { data, error } = await db
    .from('su_co_ai')
    .select('nguon, provider, model, loai, nang, luc')
    .gte('luc', new Date(Date.now() - CUA_SO_GIO * 3600_000).toISOString())
    .order('luc', { ascending: false })
    .limit(500);
  if (error || !data) return tra('khong-ro');
  const [chinh] = await modelKhaDungThuc();
  return tra(tinhSucKhoe(data as DongSuCo[], chinh ?? null, new Date()));
}
