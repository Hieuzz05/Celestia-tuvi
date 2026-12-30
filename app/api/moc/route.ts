import { NextResponse } from 'next/server';
import { canDangNhap } from '@/lib/auth/cong';
import { chuMocHanhTrinh } from '@/lib/rag/moc-hanh-trinh';
import { lapLaSo, type GioiTinh } from '@/lib/tuvi/ansao';
import { cacGiaiDoan, cacNam, cacThang, type LoaiMoc } from '@/lib/tuvi/hanh-trinh';
import type { NgonNguDoc } from '@/lib/tuvi/quick-read-noi-dung';
import { laNgayDuongCoThat } from '@/lib/tuvi/kiem-ngay';

/**
 * Chữ cho các mốc trên dòng thời gian, trả theo NHÓM (mười năm, năm, tháng).
 *
 * Danh sách mốc dựng ở máy chủ từ engine, không nhận từ trình duyệt. Câu lấy từ kết luận dùng
 * chung với bài chi tiết và chat, không gọi AI nên không cần đệm.
 */
export const dynamic = 'force-dynamic';

const soHopLe = (v: unknown, min: number, max: number) =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

export async function POST(req: Request) {
  const cong = await canDangNhap('moc_hanh_trinh');
  if (!cong.duocPhep) return cong.chan!;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ loi: 'Body không hợp lệ' }, { status: 400 });
  }

  if (
    !laNgayDuongCoThat(body.ngay, body.thang, body.nam) ||
    !soHopLe(body.ngay, 1, 31) ||
    !soHopLe(body.thang, 1, 12) ||
    !soHopLe(body.nam, 1900, 2100) ||
    !soHopLe(body.gio, 0, 23) ||
    (body.gioiTinh !== 'nam' && body.gioiTinh !== 'nu')
  ) {
    return NextResponse.json({ loi: 'Thông tin ngày giờ sinh không hợp lệ' }, { status: 400 });
  }
  if (!soHopLe(body.namXem, 1900, 2100)) {
    return NextResponse.json({ loi: 'Năm xem không hợp lệ' }, { status: 400 });
  }

  const loai: LoaiMoc =
    body.loai === 'giai-doan' || body.loai === 'nam' || body.loai === 'thang'
      ? body.loai
      : 'giai-doan';
  const ngonNgu: NgonNguDoc = 'vi';
  const namXem = body.namXem as number;

  const laSo = lapLaSo({
    ngay: body.ngay as number,
    thang: body.thang as number,
    nam: body.nam as number,
    gio: body.gio as number,
    gioiTinh: body.gioiTinh as GioiTinh,
  });

  const danhSach =
    loai === 'giai-doan'
      ? cacGiaiDoan(laSo, namXem, ngonNgu)
      : loai === 'nam'
        ? cacNam(laSo, namXem, namXem, ngonNgu)
        : cacThang(laSo, namXem, null, ngonNgu);

  return NextResponse.json({ moc: chuMocHanhTrinh(laSo, danhSach, namXem) });
}
