import { NextResponse } from 'next/server';
import { canDangNhap } from '@/lib/auth/cong';
import { chotBaiSau, datChoBaiSau, hoanBaiSau } from '@/lib/support/quota-bai-sau';
import { randomUUID } from 'node:crypto';
import { KhongCoModelError } from '@/lib/ai/fallback';
import { CHU_DE, type ChuDeId } from '@/lib/ai/prompt';
import { luanBaiDai } from '@/lib/rag/bai-dai';
import { ghiVetTraLoi } from '@/lib/rag/nhat-ky';
import { lapLaSo, type GioiTinh } from '@/lib/tuvi/ansao';
import { nhanPhuongPhap } from '@/lib/tuvi/phuong-phap';
import { namDuongHienTai, thangAmHienTai } from '@/lib/tuvi/bay-gio';
import { laNgayDuongCoThat } from '@/lib/tuvi/kiem-ngay';

export const maxDuration = 60;

interface Body {
  ngay?: number;
  thang?: number;
  nam?: number;
  gio?: number;
  gioiTinh?: string;
  hoTen?: string;
  chuDe?: string;
  namXem?: number;
  thangXem?: number;
  cauHoi?: string;
  model?: string;
}

export async function POST(req: Request) {
  // Ẩn nút ở giao diện không phải phân quyền — chặn thật phải ở đây
  const cong = await canDangNhap('deep_read');
  if (!cong.duocPhep) return cong.chan!;

  let body: Body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ loi: 'Body không phải JSON hợp lệ' }, { status: 400 });
  }

  const { ngay, thang, nam, gio, gioiTinh } = body;
  const soHopLe = (v: unknown, min: number, max: number) =>
    typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

  if (
    !laNgayDuongCoThat(ngay, thang, nam) ||
    !soHopLe(ngay, 1, 31) ||
    !soHopLe(thang, 1, 12) ||
    !soHopLe(nam, 1900, 2100) ||
    !soHopLe(gio, 0, 23) ||
    (gioiTinh !== 'nam' && gioiTinh !== 'nu')
  ) {
    return NextResponse.json({ loi: 'Thông tin ngày giờ sinh không hợp lệ' }, { status: 400 });
  }

  const chuDe = (body.chuDe ?? 'tong-quan') as ChuDeId;
  if (!CHU_DE[chuDe]) {
    return NextResponse.json({ loi: 'Chủ đề luận giải không hợp lệ' }, { status: 400 });
  }

  const namXem = soHopLe(body.namXem, 1900, 2100) ? body.namXem! : namDuongHienTai();
  // Tháng ÂM, không phải tháng dương — xem lib/tuvi/bay-gio.ts
  const thangXem = soHopLe(body.thangXem, 1, 12) ? body.thangXem! : thangAmHienTai();

  const laSo = lapLaSo({
    ngay: ngay!,
    thang: thang!,
    nam: nam!,
    gio: gio!,
    gioiTinh: gioiTinh as GioiTinh,
    hoTen: typeof body.hoTen === 'string' ? body.hoTen.slice(0, 80) : undefined,
  });

  const cauHoi = typeof body.cauHoi === 'string' ? body.cauHoi.slice(0, 500) : undefined;

  /*
   * Đặt chỗ TRƯỚC khi gọi model, không phải sau.
   *
   * Một bài sâu mất 25–45 giây. Trừ sau khi có bài thì trong khoảng ấy người
   * dùng mở thêm tab là qua được cổng. Trừ trước mà không hoàn thì họ mất lượt
   * duy nhất của ngày vì lỗi của mình — nên phải có cả hai chiều.
   */
  const requestId = randomUUID();
  const datCho = await datChoBaiSau(requestId);
  if (!datCho.duocPhep) return datCho.chan!;

  try {
    const kq = await luanBaiDai({
      laSo,
      chuDe,
      namXem,
      thangXem,
      cauHoiThem: cauHoi,
      requestId,
      uuTienModel: body.model,
    });

    // Ghi vết sau khi có bài: nhật ký hỏng không được làm mất bài.
    await ghiVetTraLoi({
      // PRIV-01: không ghi câu hỏi, không băm lá số vào ai_requests.
      requestId,
      tinhNang: 'luan-giai',
      runId: kq.runId,
      phienBan: kq.phienBan,
      provider: kq.provider,
      model: kq.model,
      kiemDuyet: kq.ngonNgu
        ? {
            dat: kq.kiemDuyet.dat && kq.ngonNgu.dat,
            loi: [
              ...kq.kiemDuyet.loi.map((m) => ({ ma: 'bai-dai', mucDo: 'chan' as const, moTa: m })),
              ...kq.ngonNgu.loi,
            ],
            phuSong: 0,
            phienBan: kq.phienBan.baiDai,
          }
        : undefined,
    });

    /*
     * Bài rỗng nghĩa là lớp dưới đã bỏ chữ (JSON gãy chẳng hạn). Lượt ấy phải
     * hoàn, vì người dùng không nhận được gì.
     */
    if (!kq.van.trim()) {
      await hoanBaiSau(datCho.nguon, requestId);
      return NextResponse.json(
        { loi: 'Celes chưa viết được bài này. Bạn thử lại giúp — lượt hôm nay chưa bị trừ.' },
        { status: 502 }
      );
    }

    await chotBaiSau(requestId, `${kq.provider}/${kq.model}`);

    return NextResponse.json({
      noiDung: kq.van,
      hanMuc: {
        nguon: datCho.nguon,
        daDung: datCho.daDung,
        hanMuc: datCho.hanMuc,
        soDuConLai: datCho.soDuConLai,
      },
      daThuHong: kq.daThuHong,
      // "Muốn biết vì sao không?" — chỉ dữ kiện lá số và mạch suy luận. Không tên
      // tài liệu, không điểm liên quan — xem ghi chú ở components/CanCu.tsx.
      canCu: {
        duKien: kq.goi.duKien.map((f) => ({ id: f.id, noiDung: f.noiDung })),
        cachNoi: kq.coCauTruc?.cachNoi ?? null,
        luongNguoc: kq.coCauTruc
          ? [kq.coCauTruc.cauTruc, ...kq.coCauTruc.diemManh, ...kq.coCauTruc.choDeKet]
              .map((y) => y.luongNguoc)
              .filter((x): x is string => !!x)
          : [],
        mucChacChan: kq.coCauTruc
          ? [kq.coCauTruc.cauTruc, ...kq.coCauTruc.diemManh, ...kq.coCauTruc.choDeKet].map((y) => ({
              tieuDe: y.tieuDe,
              muc: y.mucChacChan ?? null,
            }))
          : [],
        chuDe: kq.goi.chuDe,
        cungLienQuan: kq.goi.cungLienQuan,
        phuongPhap: nhanPhuongPhap(),
        coNguon: kq.goi.bangChung.length > 0,
      },
    });
  } catch (e) {
    // Hỏng ở phía mình thì trả lại lượt — người dùng chỉ có một bài mỗi ngày
    await hoanBaiSau(datCho.nguon, requestId);
    // Chi tiết (tên model, quota) chỉ ghi nhật ký máy chủ; người dùng nhận một câu chung (Q4)
    console.error('[luan-giai]', e);
    return NextResponse.json(
      {
        loi: 'Celes chưa viết được bài này. Lá số của bạn vẫn còn nguyên và lượt hôm nay chưa bị trừ, bạn thử lại sau ít phút.',
        ...(e instanceof KhongCoModelError ? { chuaCauHinh: true } : {}),
      },
      { status: e instanceof KhongCoModelError ? 503 : 502 }
    );
  }
}
