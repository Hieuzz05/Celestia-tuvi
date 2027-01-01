import { NextResponse } from 'next/server';
import { canDangNhap } from '@/lib/auth/cong';
import { taoSupabaseAdmin } from '@/lib/supabase/admin';
import { chuanHoaPhanHoi, laUuid } from '@/lib/rag/phan-hoi';

/**
 * POST { requestId, phanHoi: 'huu_ich' | 'khong_dung', lyDo?, guiKem?: { cauHoi, traLoi } } — 👍👎 trên một lượt Celes (CEL-195).
 *
 * Chỉ người đã đăng nhập, chỉ lượt của chính mình: lệnh ghi lọc cả request_id lẫn user_id, nên lượt
 * người khác và lượt không tồn tại cùng trả 404 (không lộ lượt nào có thật). Bấm lại thì ghi đè.
 *
 * `guiKem` chỉ có khi người dùng tự đánh dấu đồng ý (CELES-125). Lưu hỏng thì phản hồi vẫn tính là đã ghi, nhưng trả
 * `daGuiKem: false` để màn hình không nói là đã nhận câu hỏi.
 */
export async function POST(req: Request) {
  const cong = await canDangNhap('phan-hoi');
  if (!cong.duocPhep) return cong.chan!;
  // Không có userId (máy chưa cấu hình Supabase) thì không kiểm được chủ lượt → không ghi.
  if (!laUuid(cong.userId)) return NextResponse.json({ loi: 'Chưa ghi được phản hồi.' }, { status: 503 });

  const b = await req.json().catch(() => null);
  const kq = chuanHoaPhanHoi(b);
  if (!kq.ok) return NextResponse.json({ loi: 'Phản hồi không hợp lệ.' }, { status: 400 });

  const db = taoSupabaseAdmin();
  if (!db) return NextResponse.json({ loi: 'Chưa ghi được phản hồi.' }, { status: 503 });

  const u = await db
    .from('ai_requests')
    .update({ phan_hoi: kq.phanHoi, ly_do_phan_hoi: kq.lyDo })
    .eq('request_id', kq.requestId)
    .eq('user_id', cong.userId)
    .select('id');
  if (u.error) return NextResponse.json({ loi: 'Chưa ghi được phản hồi.' }, { status: 500 });
  if (!u.data?.length) return NextResponse.json({ loi: 'Không tìm thấy lượt này.' }, { status: 404 });
  if (!kq.guiKem || !kq.lyDo) return NextResponse.json({ ok: true });

  const g = await db.from('gop_y_luot').upsert({
    request_id: kq.requestId,
    user_id: cong.userId,
    ly_do: kq.lyDo,
    cau_hoi: kq.guiKem.cauHoi,
    tra_loi: kq.guiKem.traLoi,
  });
  return NextResponse.json({ ok: true, daGuiKem: !g.error });
}
