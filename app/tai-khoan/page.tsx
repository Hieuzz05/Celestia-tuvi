'use client';

import { useEffect, useState } from 'react';
import { Field } from '@/components/FormSinh';
import { datTenHienThi, taiTaiKhoan, type HoSoTaiKhoan } from '@/lib/store/profile';
import { supabaseDaCauHinh } from '@/lib/supabase/config';
import { LichSuUngHo } from '@/components/support/LichSuUngHo';
import { TheSupporter } from '@/components/support/TheSupporter';
import { Shell } from '@/components/ui';
import Link from 'next/link';
import { useT } from '@/lib/i18n/context';
import { useQuyen } from '@/lib/support/useQuyen';
import { CelesMascot } from '@/components/CelesMascot';

export default function TaiKhoanPage() {
  const t = useT();
  const { quyen } = useQuyen();
  const [taiKhoan, setTaiKhoan] = useState<HoSoTaiKhoan | null>(null);
  const [ten, setTen] = useState('');
  const [dangLuu, setDangLuu] = useState(false);
  const [thongBao, setThongBao] = useState<{ loai: 'loi' | 'ok'; noiDung: string } | null>(null);
  const [daTai, setDaTai] = useState(false);

  useEffect(() => {
    taiTaiKhoan().then((tk) => {
      setTaiKhoan(tk);
      setTen(tk?.tenHienThi ?? '');
      setDaTai(true);
    });
  }, []);

  const luu = async (e: React.FormEvent) => {
    e.preventDefault();
    setDangLuu(true);
    setThongBao(null);
    try {
      await datTenHienThi(ten);
      setTaiKhoan((tk) => (tk ? { ...tk, tenHienThi: ten.trim() } : tk));
      setThongBao({ loai: 'ok', noiDung: t.taiKhoan.daLuu });
    } catch (err) {
      setThongBao({ loai: 'loi', noiDung: err instanceof Error ? err.message : t.taiKhoan.coLoi });
    } finally {
      setDangLuu(false);
    }
  };

  if (!supabaseDaCauHinh) {
    return (
      <Shell className="py-[60px]">
        <h1 className="heading">{t.taiKhoan.chuaBat}</h1>
        <p className="body-text mt-[18px]" style={{ color: 'var(--fg-muted)' }}>
          {t.taiKhoan.canSupabase}
        </p>
      </Shell>
    );
  }

  if (daTai && !taiKhoan) {
    return (
      <Shell className="py-[60px]">
        <h1 className="heading">{t.taiKhoan.chuaDangNhap}</h1>
        <p className="body-text mt-[18px]" style={{ color: 'var(--fg-muted)' }}>
          {t.taiKhoan.moiDangNhap}
        </p>
        <a href="/dang-nhap" className="btn-primary mt-[24px] inline-block">
          {t.taiKhoan.dangNhap}
        </a>
      </Shell>
    );
  }

  return (
    <Shell className="py-[24px]">
      <div className="flex max-w-[620px] flex-col gap-[24px]">
      <div className="flex items-center gap-[16px]">
        <CelesMascot cho="dau-trang" minhHoa="using-laptop" cao={64} caoNho={56} ngay />
        <div className="min-w-0">
          <h1 className="heading">{t.taiKhoan.tieuDe}</h1>
        </div>
      </div>

      <div
        className="flex flex-col gap-[8px] rounded-[var(--radius-cards)] border p-[18px]"
        style={{ borderColor: 'var(--line)', background: 'var(--surface-card)' }}
      >
        <span className="text-[12px]" style={{ color: 'var(--fg-muted)' }}>
          {t.taiKhoan.email}
        </span>
        <span className="text-[15px]">{taiKhoan?.email ?? '—'}</span>
      </div>

      <form onSubmit={luu} className="flex flex-col gap-[16px]">
        <Field label={t.taiKhoan.tenHienThi}>
          <input
            value={ten}
            onChange={(e) => setTen(e.target.value)}
            maxLength={60}
            placeholder={t.taiKhoan.goiYTen}
            className="field-input"
          />
        </Field>

        {thongBao && (
          <p
            className="text-[13px]"
            style={{ color: thongBao.loai === 'loi' ? 'var(--chart-hung)' : 'var(--chart-cat)' }}
          >
            {thongBao.noiDung}
          </p>
        )}

        <button type="submit" disabled={dangLuu} className="btn-primary self-start">
          {dangLuu ? t.taiKhoan.dangLuu : t.taiKhoan.luu}
        </button>
      </form>

      {/* Ủng hộ Celes — chỉ khi đang nhận tiền (CELES-52); lúc đó lối này luôn có mặt
          chứ không chỉ hiện khi hết lượt. */}
      <TheSupporter />

      {quyen?.cauHinh?.nhanUngHo && (
        <div className="flex flex-col gap-[12px]">
          <p className="body-sm" style={{ color: 'var(--fg-muted)' }}>
            {t.ungHo.cong.voluntary.moTa}
          </p>
          <Link href="/support" className="btn-outline btn-sm self-start">
            {t.ungHo.ten}
          </Link>
        </div>
      )}

      <LichSuUngHo />
      </div>
    </Shell>
  );
}
