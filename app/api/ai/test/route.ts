import { NextResponse } from 'next/server';
import { layApiKey } from '@/lib/ai/config';
import { giaiMa } from '@/lib/ai/ma-hoa';
import { testKetNoi } from '@/lib/ai/providers';
import { TEN_PROVIDER, type ProviderId } from '@/lib/ai/types';
import { LOI_CHUA_CAU_HINH, taoSupabaseAdmin } from '@/lib/supabase/admin';
import { canQuanTri } from '@/lib/rag/cong-quan-tri';

export const maxDuration = 60;

/**
 * Endpoint này nhận API key do quản trị viên dán vào để thử kết nối, nên chỉ mở
 * cho admin khi hệ thống đã có đăng nhập. Khi chưa cấu hình Supabase (giai đoạn
 * phát triển cục bộ) thì cho phép, vì lúc đó app chưa public.
 */
async function chanQuyen(): Promise<NextResponse | null> {
  const cong = await canQuanTri();
  if (cong.duocPhep) return null;
  // Trang gọi đọc `thongDiep`, không đọc `loi` như các route quản trị khác
  const { loi } = (await cong.chan.json()) as { loi: string };
  return NextResponse.json({ ok: false, thongDiep: loi }, { status: cong.chan.status });
}

async function testDongDaLuu(id: string): Promise<{ ok: boolean; thongDiep: string; doTre?: number }> {
  const supabase = taoSupabaseAdmin();
  if (!supabase) return { ok: false, thongDiep: LOI_CHUA_CAU_HINH };

  const { data, error } = await supabase
    .from('ai_model_configs')
    .select('provider, model, api_key_ma')
    .eq('id', id)
    .maybeSingle();

  if (error || !data) return { ok: false, thongDiep: 'Không tìm thấy model này' };

  const provider = data.provider as ProviderId;
  const apiKey = giaiMa(data.api_key_ma) ?? layApiKey(provider);
  if (!apiKey) {
    return {
      ok: false,
      thongDiep: data.api_key_ma
        ? 'Có key đã lưu nhưng không giải mã được — CONFIG_SECRET đã đổi? Nhập lại key.'
        : `Chưa có API key cho ${TEN_PROVIDER[provider]}`,
    };
  }

  return testKetNoi(provider, data.model, apiKey);
}

export async function POST(req: Request) {
  const chan = await chanQuyen();
  if (chan) return chan;

  let body: { provider?: string; model?: string; apiKey?: string; id?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, thongDiep: 'Body không hợp lệ' }, { status: 400 });
  }

  // Thử một dòng đã lưu: lấy key từ database chứ không bắt trình duyệt gửi lại.
  // Key đã vào database rồi thì không có lý do gì để nó quay ra ngoài nữa.
  if (body.id) {
    const kq = await testDongDaLuu(body.id);
    return NextResponse.json(kq, { status: kq.ok ? 200 : 400 });
  }

  const provider = body.provider as ProviderId;
  if (!provider || !TEN_PROVIDER[provider]) {
    return NextResponse.json({ ok: false, thongDiep: 'Nhà cung cấp không hợp lệ' }, { status: 400 });
  }
  const model = body.model?.trim();
  if (!model) {
    return NextResponse.json({ ok: false, thongDiep: 'Thiếu tên model' }, { status: 400 });
  }

  // Không truyền key thì dùng key đang cấu hình trong biến môi trường
  const apiKey = body.apiKey?.trim() || layApiKey(provider);
  if (!apiKey) {
    return NextResponse.json(
      { ok: false, thongDiep: `Chưa có API key cho ${TEN_PROVIDER[provider]}` },
      { status: 400 }
    );
  }

  const kq = await testKetNoi(provider, model, apiKey);
  return NextResponse.json(kq);
}
