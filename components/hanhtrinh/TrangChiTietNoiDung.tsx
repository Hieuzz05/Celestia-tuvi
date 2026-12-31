'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { CongDangNhap } from '@/components/auth/CongDangNhap';
import { CelesMascot } from '@/components/CelesMascot';
import { useTaiKhoan } from '@/components/auth/useTaiKhoan';
import { Eyebrow, NhanPill, NutVien, Section, Shell, The, TheTrangThaiCeles } from '@/components/ui';
import { ghiSuKien } from '@/lib/analytics';
import { dien, useNgonNgu } from '@/lib/i18n/context';
import { useBoiCanh } from '@/lib/store/boi-canh';
import { lapLaSo } from '@/lib/tuvi/ansao';
import { CongUngHo } from '@/components/support/CongUngHo';
import type { CapLuanHan, LuanHan } from '@/lib/tuvi/luan-han';
import { KHUON } from '@/lib/tuvi/quick-read-noi-dung';
import { namAmHienTai, thangAmHienTai } from '@/lib/tuvi/bay-gio';

/**
 * "Xem chi tiết" của Hành trình — tầng luận hạn đa lớp.
 *
 * Bố cục theo đúng thứ tự spec v4 mục 6: breadcrumb → tiêu đề đời thường →
 * tóm tắt điều hành → luận theo lĩnh vực → căn cứ (mặc định đóng) → CTA sang
 * Hỏi Celes mang theo nguyên bối cảnh.
 *
 * Thuật ngữ Tử Vi không xuất hiện ở dòng đầu. Nó nằm trong phần căn cứ, và ở
 * đó thì hiện đầy đủ — người muốn kiểm chứng phải kiểm chứng được.
 */
interface ChuyenDongAi {
  tieuDe: string;
  noiDung: string;
}

interface NhipChiTietAi {
  dangMo: ChuyenDongAi;
  dangCang: ChuyenDongAi;
  canCho: ChuyenDongAi;
  ghepLai: string;
  /** id lĩnh vực -> đoạn văn model viết. Thiếu id nào thì ô đó dùng khuôn cũ. */
  linhVuc?: Record<string, string>;
}

export function TrangChiTietNoiDung() {
  const { t, ngonNgu } = useNgonNgu();
  const { duocVao, dangDoc } = useTaiKhoan();
  const boiCanh = useBoiCanh();
  const params = useSearchParams();
  const [moCanCu, setMoCanCu] = useState(false);
  // Nhãn của các khối nằm cùng chỗ với chữ đã sinh ra nội dung, để sửa một lần
  const k = KHUON[ngonNgu].luanHan;

  const cap = (params.get('cap') as CapLuanHan) ?? 'nam';
  const nam = Number(params.get('nam')) || namAmHienTai();
  // Thiếu tham số thì lấy năm và tháng ÂM hiện tại (đầu năm dương vẫn là năm âm cũ). Mặc định cũ là tháng 1, nên mọi
  // liên kết thiếu `thang` đều đọc nguyệt hạn tháng Giêng — sai lặng lẽ.
  const thang = Number(params.get('thang')) || thangAmHienTai();

  const hoSo =
    boiCanh.hoSoDangXem ?? boiCanh.hoSos.find((h) => h.id === boiCanh.idMacDinh) ?? null;

  const laSo = useMemo(() => {
    if (!hoSo) return null;
    try {
      return lapLaSo({
        ngay: hoSo.ngay,
        thang: hoSo.thang,
        nam: hoSo.nam,
        gio: hoSo.gio,
        gioiTinh: hoSo.gioiTinh,
        hoTen: hoSo.hoTen,
      });
    } catch {
      return null;
    }
  }, [hoSo]);

  // Bài luận dựng ở MÁY CHỦ: đây là khả năng trả phí, dựng trong trình duyệt
  // thì mở devtools là đọc được hết.
  const [bai, setBai] = useState<LuanHan | null>(null);
  const [day, setDay] = useState(true);
  /*
   * Phần chữ do model viết. Các lớp tất định bên dưới — nhịp, yếu tố thuận/cản,
   * luận theo lĩnh vực, căn cứ — vẫn giữ nguyên và vẫn là thứ chứng minh kết
   * luận. Model viết phần mà luật không viết được, không thay chỗ của luật.
   */
  const [ai, setAi] = useState<NhipChiTietAi | null>(null);
  const [moCong, setMoCong] = useState(false);
  /*
   * Lỗi gắn với KHOÁ của lần hỏi, không phải một cờ chung: đổi tháng / đổi lá
   * số / bấm thử lại là khoá mới, lỗi cũ tự hết hiệu lực mà không cần setState
   * đồng bộ trong effect.
   */
  const [lanThu, setLanThu] = useState(0);
  const [khoaLoi, setKhoaLoi] = useState<string | null>(null);
  const khoaHoi = laSo ? `${laSo.thongTin.ngay}-${laSo.thongTin.thang}-${laSo.thongTin.nam}-${laSo.thongTin.gio}-${cap}-${nam}-${thang}-${ngonNgu}-${lanThu}` : null;
  const loiTai = khoaHoi !== null && khoaLoi === khoaHoi;

  useEffect(() => {
    if (!laSo) return;
    let huy = false;
    const khoa = khoaHoi;
    fetch('/api/luan-han', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ngay: laSo.thongTin.ngay,
        thang: laSo.thongTin.thang,
        nam: laSo.thongTin.nam,
        gio: laSo.thongTin.gio,
        gioiTinh: laSo.thongTin.gioiTinh,
        hoTen: laSo.thongTin.hoTen,
        cap,
        namXem: nam,
        thangXem: thang,
        ngonNgu,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (huy) return;
        if (!d?.bai) {
          setKhoaLoi(khoa);
          return;
        }
        setBai(d.bai);
        setDay(Boolean(d.day));
        setAi((d.ai as NhipChiTietAi | null) ?? null);
      })
      // Trước CEL-188 nhánh này thiếu: mất mạng là màn treo ở "chưa có lá số".
      .catch(() => {
        if (!huy) setKhoaLoi(khoa);
      });
    return () => {
      huy = true;
    };
    // khoaHoi gói đủ cap/nam/thang/ngonNgu/lanThu và ngày giờ sinh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [laSo, khoaHoi]);

  if (!dangDoc && !duocVao) {
    return (
      <Section gon>
        <Shell>
          <CongDangNhap nguon="journey" toanTrang />
        </Shell>
      </Section>
    );
  }

  /*
   * Ba nhánh trước khi có bài (CEL-188). Trước đây "đang tải" và "chưa có lá
   * số" dùng chung một màn, nên mọi lần mở đều chớp chữ "chưa có lá số".
   */
  const chuaCoLaSo = !laSo && !dangDoc && !boiCanh.dangTai;
  if (chuaCoLaSo || loiTai || !bai) {
    return (
      <Section gon>
        <Shell className="flex flex-col gap-[16px]">
          {chuaCoLaSo ? (
            <>
              <h1 className="heading-sm">{t.chiTietHan.chuaCoLaSo}</h1>
              <TheTrangThaiCeles
                linhVat={<CelesMascot cho="rong" minhHoa="curious" cao={80} caoNho={64} ngay />}
                moTa={t.chiTietHan.chuaCoLaSoMo}
              >
                <Link href="/la-so" className="btn-primary">
                  {t.hanhTrinh.lapBanDo}
                </Link>
              </TheTrangThaiCeles>
            </>
          ) : loiTai ? (
            <TheTrangThaiCeles
              linhVat={<CelesMascot cho="loi" minhHoa="concerned" cao={80} caoNho={64} ngay />}
              moTa={t.chiTietHan.loiTai}
            >
              <NutVien nho onClick={() => setLanThu((n) => n + 1)}>
                {t.chiTietHan.thuLai}
              </NutVien>
            </TheTrangThaiCeles>
          ) : (
            // Chờ máy chủ dựng bài (có phần model viết) — hiện trễ 1 giây để
            // bài đệm về nhanh không chớp linh vật.
            <div className="celes-tre">
              <TheTrangThaiCeles
                linhVat={<CelesMascot cho="cho" trangThai="thinking" cao={80} caoNho={64} ngay />}
                moTa={t.chiTietHan.dangTai}
              />
            </div>
          )}
        </Shell>
      </Section>
    );
  }

  const duongHoi = `/hoi-dap?q=${encodeURIComponent(bai.cauHoiGoiY)}`;

  return (
    <Section gon>
      <Shell className="flex flex-col gap-[32px]">
        {/* A. Header — breadcrumb, lá số đang xem, tiêu đề đời thường */}
        <div className="flex flex-col gap-[12px]">
          <nav className="flex flex-wrap items-center gap-[8px] text-[13px]">
            <Link href="/hanh-trinh" className="link-text link-action">
              {t.chiTietHan.quayLai}
            </Link>
            <span style={{ color: 'var(--fg-subtle)' }}>›</span>
            <span style={{ color: 'var(--fg-muted)' }}>{nam}</span>
            {cap === 'thang' && (
              <>
                <span style={{ color: 'var(--fg-subtle)' }}>›</span>
                <span style={{ color: 'var(--fg-muted)' }}>
                  {dien(KHUON[ngonNgu].hanhTrinh.thangNhan, { thang })}
                </span>
              </>
            )}
          </nav>

          {/* Breadcrumb ngay trên đã nói "Hành trình" — không lặp lại ở eyebrow */}
          <div className="flex flex-wrap items-center gap-[12px]">
            {hoSo && (
              <NhanPill>
                {hoSo.hoTen?.trim() || `${hoSo.ngay}/${hoSo.thang}/${hoSo.nam}`}
                {hoSo.id === boiCanh.idMacDinh ? ` · ${t.danhSach.laSoCuaToi}` : ''}
              </NhanPill>
            )}
          </div>

          <h1 className="heading-sm">{bai.tieuDe}</h1>
          <p className="body-sm max-w-[640px]" style={{ color: 'var(--fg-muted)' }}>
            {bai.subline}
          </p>
        </div>

        {/* Chưa mở quyền: giữ tiêu đề và chủ đề chính để biết bên trong nói gì */}
        {!day && (
          <The className="flex flex-col gap-[12px]">
            <Eyebrow>{t.ungHo.ten}</Eyebrow>
            <h2 className="text-[20px] font-semibold" style={{ color: 'var(--fg)' }}>
              {t.ungHo.cong.journey_detail.tieuDe}
            </h2>
            <p className="body-sm" style={{ color: 'var(--fg-muted)' }}>
              {t.ungHo.cong.journey_detail.moTa}
            </p>
            <button onClick={() => setMoCong(true)} className="btn-primary self-start">
              {t.ungHo.cong.journey_detail.cta}
            </button>
            <p className="caption">{t.ungHo.khongPhuThuocSoTien}</p>
          </The>
        )}

        {moCong && (
          <CongUngHo
            lyDo="journey_detail"
            onDong={() => setMoCong(false)}
            quayLai={{
              path: `/hanh-trinh/chi-tiet?cap=${cap}&nam=${nam}&thang=${thang}`,
              profileId: hoSo?.id ?? null,
              year: nam,
              month: thang,
            }}
          />
        )}

        {/* A2. Ba chuyển động — phần chữ do model viết, theo §11.4 của khung luận.
            Đặt trên phần tóm tắt vì đây mới là thứ người đọc cần trước; các lớp
            đếm được ở dưới là chỗ để họ lần xuống khi muốn biết vì sao. */}
        {day && ai && (
          <div className="flex flex-col gap-[12px]">
            {(
              [
                [t.hanhTrinh.dangMo, ai.dangMo],
                [t.hanhTrinh.dangCang, ai.dangCang],
                [t.hanhTrinh.canCho, ai.canCho],
              ] as const
            ).map(([nhan, cd]) => (
              <The key={nhan} className="flex flex-col gap-[8px]">
                <Eyebrow>{nhan}</Eyebrow>
                {cd.tieuDe && (
                  <p className="text-[17px] font-semibold" style={{ color: 'var(--fg)' }}>
                    {cd.tieuDe}
                  </p>
                )}
                <p className="body-sm" style={{ color: 'var(--fg-muted)' }}>
                  {cd.noiDung}
                </p>
              </The>
            ))}
            <The className="flex flex-col gap-[8px]">
              <Eyebrow>{k.nhomTongHop}</Eyebrow>
              <p className="body-text" style={{ color: 'var(--fg)' }}>
                {ai.ghepLai}
              </p>
            </The>
          </div>
        )}

        {/* B. Tóm tắt điều hành */}
        {day && (
        <div className="grid gap-[16px] md:grid-cols-2">
          <The className="flex flex-col gap-[8px]">
            <Eyebrow>{k.chuDeChinh}</Eyebrow>
            <p className="body-text" style={{ color: 'var(--fg)' }}>
              {bai.chuDeChinh}
            </p>
          </The>

          <The className="flex flex-col gap-[8px]">
            <Eyebrow>{k.nhipHanhDong}</Eyebrow>
            <p className="text-[20px] font-semibold" style={{ color: 'var(--fg)' }}>
              {bai.nhip.nhan}
            </p>
            <p className="body-sm" style={{ color: 'var(--fg-muted)' }}>
              {bai.nhip.mo}
            </p>
          </The>

          <The className="flex flex-col gap-[12px]">
            <Eyebrow>{k.tanDung}</Eyebrow>
            {bai.tanDung.length ? (
              <ul className="flex flex-col gap-[8px]">
                {bai.tanDung.map((y, i) => (
                  <li key={i} className="body-sm" style={{ color: 'var(--fg-muted)' }}>
                    {y.cau}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="body-sm" style={{ color: 'var(--fg-muted)' }}>
                {k.tanDungTrong}
              </p>
            )}
          </The>

          <The className="flex flex-col gap-[12px]">
            <Eyebrow>{k.luuY}</Eyebrow>
            {bai.luuY.length ? (
              <ul className="flex flex-col gap-[8px]">
                {bai.luuY.map((y, i) => (
                  <li key={i} className="body-sm" style={{ color: 'var(--fg-muted)' }}>
                    {y.cau}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="body-sm" style={{ color: 'var(--fg-muted)' }}>
                {k.luuYTrong}
              </p>
            )}
          </The>
        </div>
        )}

        {/* C. Luận theo lĩnh vực */}
        {day && (
        <div className="flex flex-col gap-[16px]">
          <h2 className="text-[20px] font-semibold" style={{ color: 'var(--fg)' }}>
            {t.chiTietHan.theoLinhVuc}
          </h2>
          <div className="grid gap-[12px] md:grid-cols-2">
            {bai.linhVuc.map((lv) => (
              <The key={lv.id} className="flex flex-col gap-[8px]">
                <span className="text-[16px] font-semibold" style={{ color: 'var(--fg)' }}>
                  {lv.nhan}
                </span>
                {/* Model viết nếu có; không thì rơi về khuôn câu của lớp luật */}
                <p className="body-sm" style={{ color: 'var(--fg-muted)' }}>
                  {ai?.linhVuc?.[lv.id] ?? lv.cau}
                </p>
              </The>
            ))}
          </div>
          <p className="caption">{k.khongThayTheYTe}</p>
        </div>
        )}

        {/* D. Căn cứ — mặc định đóng, mở ra là có cấu trúc chứ không phải dữ liệu thô */}
        {day && (
        <div className="flex flex-col gap-[12px]">
          <button
            onClick={() => {
              const moi = !moCanCu;
              setMoCanCu(moi);
              if (moi) ghiSuKien('why_opened', { man: 'luan-han', cap });
            }}
            className="link-text self-start"
            aria-expanded={moCanCu}
          >
            {moCanCu ? t.chiTietHan.viSaoDong : t.chiTietHan.viSao}
          </button>

          {moCanCu && (
            <The className="flex flex-col gap-[16px]">
              {bai.canCu.map((nhom) => (
                <div key={nhom.nhan} className="flex flex-col gap-[8px]">
                  <Eyebrow>{nhom.nhan}</Eyebrow>
                  <ul className="flex flex-col gap-[4px]">
                    {nhom.dong.map((d, i) => (
                      <li key={i} className="body-sm" style={{ color: 'var(--fg-muted)' }}>
                        {d}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </The>
          )}
        </div>
        )}

        {/* E. CTA cuối bài — mang nguyên bối cảnh sang Hỏi Celes */}
        <The className="flex flex-col gap-[12px]">
          <h2 className="text-[20px] font-semibold" style={{ color: 'var(--fg)' }}>
            {t.chiTietHan.ctaTieuDe}
          </h2>
          <Link href={duongHoi} className="btn-primary self-start">
            {t.chiTietHan.ctaNut}
          </Link>
        </The>
      </Shell>
    </Section>
  );
}
