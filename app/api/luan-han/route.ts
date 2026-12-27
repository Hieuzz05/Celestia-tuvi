import { NextResponse } from 'next/server';
import { canDangNhap } from '@/lib/auth/cong';
import { moDuoc, quyenHienTai } from '@/lib/support/entitlements';
import { cungDaiVan, lapLaSo, type GioiTinh } from '@/lib/tuvi/ansao';
import type { CapLuanHan } from '@/lib/tuvi/luan-han';
import { luanHanTheoLop } from '@/lib/rag/luan-han-theo-lop';
import type { NgonNguDoc } from '@/lib/tuvi/quick-read-noi-dung';
import { namDuongHienTai, thangAmHienTai } from '@/lib/tuvi/bay-gio';
import { sinhNhipHanhTrinh, type NhipHanhTrinh } from '@/lib/rag/be-mat-ngan';
import { bamLaSo } from '@/lib/rag/nhat-ky';
import { duocVietBaiNgan } from '@/lib/gioi-han-toc-do';
import { kyTheoNgay } from '@/lib/rag/noi-dung-ai';
import { layHoacSinh } from '@/lib/rag/noi-dung-ai';
import { tuoiAmTaiNam } from '@/lib/tuvi/hanh-trinh';
import { kyCoPhienBan } from '@/lib/rag/phien-ban-chu';
import { laNgayDuongCoThat } from '@/lib/tuvi/kiem-ngay';

/**
 * Luận hạn chi tiết cho một quãng / năm / tháng.
 *
 * Cùng lý do với bảng luận giải: đây là khả năng trả phí nên phải dựng ở máy
 * chủ. Chưa mở quyền thì vẫn nhận tiêu đề và chủ đề chính — đủ để biết bên
 * trong nói về cái gì — nhưng không nhận phần luận và căn cứ.
 */
export const dynamic = 'force-dynamic';
// Tuyến này giờ có thể phải chờ model viết bài. Không đặt thì hàm bị cắt ở mức
// mặc định và người dùng nhận lỗi cho một thứ vẫn đang chạy bình thường.
export const maxDuration = 60;

const soHopLe = (v: unknown, min: number, max: number) =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

export async function POST(req: Request) {
  const cong = await canDangNhap('journey_detail');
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

  const laSo = lapLaSo({
    ngay: body.ngay as number,
    thang: body.thang as number,
    nam: body.nam as number,
    gio: body.gio as number,
    gioiTinh: body.gioiTinh as GioiTinh,
    hoTen: typeof body.hoTen === 'string' ? body.hoTen.slice(0, 80) : undefined,
  });

  const cap: CapLuanHan =
    body.cap === 'giai-doan' || body.cap === 'thang' ? body.cap : 'nam';
  const namXem = soHopLe(body.namXem, 1900, 2100)
    ? (body.namXem as number)
    : namDuongHienTai();
  // Mặc định là tháng ÂM hiện tại, không phải tháng 1
  const thangXem = soHopLe(body.thangXem, 1, 12) ? (body.thangXem as number) : thangAmHienTai();
  const ngonNgu: NgonNguDoc = 'vi';

  const quyen = await quyenHienTai();
  const day = moDuoc(quyen, 'journeyDetail');
  const bai = luanHanTheoLop(laSo, cap, namXem, thangXem, ngonNgu);

  /*
   * Phần chữ do model viết, chỉ cho người đã mở quyền.
   *
   * Sinh một lần cho mỗi kỳ rồi cất: một quãng dài khoá theo khoảng tuổi chứ
   * không theo năm, nên bấm năm nào trong quãng cũng ra đúng bài của quãng ấy.
   * Không có nó thì trang vẫn đủ dùng — các lớp tất định bên dưới vẫn nguyên.
   */
  const giaiDoan = cungDaiVan(laSo, tuoiAmTaiNam(laSo, namXem));
  const khoaKy = kyCoPhienBan(
    cap === 'giai-doan'
      ? `giai-doan:${giaiDoan?.daiVan?.tuTuoi ?? '?'}-${giaiDoan?.daiVan?.denTuoi ?? '?'}`
      : cap === 'nam'
        ? `nam:${namXem}`
        : `thang:${namXem}-${String(thangXem).padStart(2, '0')}`
  );

  const ai = day
    ? await layHoacSinh<NhipHanhTrinh>(
        {
          chartHash: bamLaSo(
            body.ngay as number,
            body.thang as number,
            body.nam as number,
            body.gio as number,
            body.gioiTinh as GioiTinh
          ),
          beMat: 'luan-han-chi-tiet',
          khoaKy,
          ngonNgu,
        },
        async () => {
          if (cong.userId && quyen.tier === 'free' && !duocVietBaiNgan(cong.userId, kyTheoNgay())) return null;
          const kq = await sinhNhipHanhTrinh({
            laSo,
            cap,
            namXem,
            thangXem,
            nhip: bai.nhip.nhan,
            // Dữ kiện luật của sáu lĩnh vực, đi chung lượt gọi này. Không có nó
            // thì khối "Luận theo lĩnh vực" vẫn chạy bằng khuôn câu như trước.
            linhVuc: bai.linhVuc.map((lv) => ({
              id: lv.id,
              nhan: lv.nhan,
              cung: lv.cung,
              cham: lv.cham,
              chieu: lv.chieu,
              thuan: lv.thuan,
              can: lv.can,
            })),
          });
          return kq
            ? { noiDung: kq.noiDung, provider: kq.provider, model: kq.model, phienBan: kq.phienBan }
            : null;
        }
      )
    : null;

  return NextResponse.json(
    {
      day,
      ai: ai?.noiDung ?? null,
      bai: day
        ? bai
        : { ...bai, tanDung: [], luuY: [], linhVuc: [], canCu: [], nhip: { nhan: '', mo: '' } },
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
