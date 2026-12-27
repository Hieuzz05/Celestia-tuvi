import type { User } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { LOI_CHUA_CAU_HINH, taoSupabaseAdmin } from '@/lib/supabase/admin';
import { canQuanTri } from '@/lib/rag/cong-quan-tri';
import { laAdmin } from '@/lib/supabase/config';

const CO_TRANG = 1000;
/** Chặn vòng lặp vô tận nếu phía kia trả mãi một trang đầy */
const TRAN_TRANG = 50;

/** Đọc hết các trang: một lần gọi chỉ trả tối đa 1000 dòng và cắt phần dư mà không báo */
async function docHet<T>(doc: (tu: number, den: number) => PromiseLike<{ data: T[] | null }>): Promise<T[]> {
  const ra: T[] = [];
  for (let trang = 0; trang < TRAN_TRANG; trang++) {
    const { data } = await doc(trang * CO_TRANG, (trang + 1) * CO_TRANG - 1);
    ra.push(...(data ?? []));
    if ((data?.length ?? 0) < CO_TRANG) break;
  }
  return ra;
}

/**
 * Danh sách tài khoản kèm lá số của từng người — chỉ quản trị viên xem được.
 * Dữ liệu này rất nhạy cảm (ngày giờ sinh của người khác) nên chặn quyền ở đây
 * là bắt buộc, không chỉ ẩn ở giao diện.
 */
export async function GET() {
  const cong = await canQuanTri();
  if (!cong.duocPhep) return cong.chan;

  const supabase = taoSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ loi: LOI_CHUA_CAU_HINH, chuaCauHinh: true }, { status: 503 });
  }

  const dsTaiKhoan: User[] = [];
  for (let trang = 1; trang <= TRAN_TRANG; trang++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page: trang, perPage: CO_TRANG });
    if (error) {
      console.warn('[admin] Không đọc được danh sách tài khoản:', error.message);
      return NextResponse.json({ loi: 'Chưa đọc được danh sách tài khoản, thử lại sau ít phút' }, { status: 500 });
    }
    dsTaiKhoan.push(...data.users);
    if (data.users.length < CO_TRANG) break;
  }

  const [profiles, charts, readings] = await Promise.all([
    docHet((tu, den) => supabase.from('profiles').select('id, ten_hien_thi').order('id').range(tu, den)),
    docHet((tu, den) =>
      supabase.from('charts').select('*').order('tao_luc', { ascending: false }).order('id').range(tu, den)
    ),
    docHet((tu, den) => supabase.from('readings').select('user_id').order('id').range(tu, den)),
  ]);

  const tenTheoId = new Map(
    (profiles ?? []).map((p: { id: string; ten_hien_thi: string | null }) => [p.id, p.ten_hien_thi])
  );
  const soLuanGiai = new Map<string, number>();
  for (const r of (readings ?? []) as { user_id: string }[]) {
    soLuanGiai.set(r.user_id, (soLuanGiai.get(r.user_id) ?? 0) + 1);
  }

  const laSoTheoUser = new Map<string, unknown[]>();
  for (const c of (charts ?? []) as { user_id: string }[]) {
    if (!laSoTheoUser.has(c.user_id)) laSoTheoUser.set(c.user_id, []);
    laSoTheoUser.get(c.user_id)!.push(c);
  }

  const nguoiDung = dsTaiKhoan.map((u) => ({
    id: u.id,
    email: u.email ?? null,
    tenHienThi: tenTheoId.get(u.id) ?? null,
    taoLuc: u.created_at,
    dangNhapCuoi: u.last_sign_in_at ?? null,
    laQuanTri: laAdmin(u.email),
    soLuanGiai: soLuanGiai.get(u.id) ?? 0,
    laSo: (laSoTheoUser.get(u.id) ?? []).map((c) => {
      const d = c as {
        id: string;
        ho_ten: string;
        ngay: number;
        thang: number;
        nam: number;
        gio: number;
        gioi_tinh: string;
        tao_luc: string;
      };
      return {
        id: d.id,
        hoTen: d.ho_ten,
        ngay: d.ngay,
        thang: d.thang,
        nam: d.nam,
        gio: d.gio,
        gioiTinh: d.gioi_tinh,
        taoLuc: d.tao_luc,
      };
    }),
  }));

  return NextResponse.json({ nguoiDung, tongSo: nguoiDung.length });
}
