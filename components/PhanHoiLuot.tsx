'use client';

import { useState } from 'react';
import { useT } from '@/lib/i18n/context';
import { IconHuuIch, IconKhongDung } from '@/components/ui/icons';
import { LY_DO_PHAN_HOI, type LyDoPhanHoi } from '@/lib/rag/phan-hoi';

/**
 * Nút hữu ích / không đúng dưới một lượt Celes (CEL-195). Nút không đúng mở danh sách lý do ĐÓNG — không có ô chữ tự do, để người
 * dùng không gõ lại ngày sinh hay chuyện riêng vào một nơi chỉ cần một nhãn.
 * Ô "gửi kèm" (CELES-125) mặc định TẮT: câu hỏi và câu trả lời chỉ rời khỏi khung chat khi người dùng tự đánh dấu.
 */
export function PhanHoiLuot({ requestId, cauHoi, traLoi }: { requestId: string; cauHoi?: string; traLoi?: string }) {
  const t = useT().hoiCeles.phanHoi;
  const [trangThai, setTrangThai] = useState<'chua' | 'hoi-ly-do' | 'da-gui' | 'loi'>('chua');
  const [dangGui, setDangGui] = useState(false);
  const [dongY, setDongY] = useState(false);

  async function gui(phanHoi: 'huu_ich' | 'khong_dung', lyDo?: LyDoPhanHoi) {
    setDangGui(true);
    try {
      const res = await fetch('/api/hoi-dap/phan-hoi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId, phanHoi, ...(lyDo ? { lyDo } : {}), ...(lyDo && dongY && cauHoi && traLoi ? { guiKem: { cauHoi, traLoi } } : {}) }),
      });
      setTrangThai(res.ok ? 'da-gui' : 'loi');
    } catch {
      setTrangThai('loi');
    } finally {
      setDangGui(false);
    }
  }

  const nut = 'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] px-[10px] text-[13px]';
  const mo = { color: 'var(--fg-muted)' };

  if (trangThai === 'da-gui') return <p className="text-[13px]" style={mo}>{t.camOn}</p>;
  if (trangThai === 'loi') return <p className="text-[13px]" style={mo}>{t.loi}</p>;

  if (trangThai === 'hoi-ly-do')
    return (
      <div className="flex flex-col gap-[8px]">
        <p className="text-[13px]" style={mo}>{t.hoiLyDo}</p>
        {cauHoi && traLoi && (
          <label className="flex min-h-[44px] cursor-pointer items-center gap-[12px] text-[13px]" style={mo}>
            <input type="checkbox" className="h-[18px] w-[18px] shrink-0" checked={dongY} disabled={dangGui} onChange={(e) => setDongY(e.target.checked)} />
            <span>{t.guiKem}</span>
          </label>
        )}
        <div className="flex flex-wrap gap-[8px]">
          {LY_DO_PHAN_HOI.map((l) => (
            <button key={l} className="pill-tag min-h-[44px]" disabled={dangGui} onClick={() => gui('khong_dung', l)}>
              {t.lyDo[l]}
            </button>
          ))}
        </div>
      </div>
    );

  return (
    <div className="flex items-center gap-[4px]" style={mo}>
      <button className={nut} disabled={dangGui} onClick={() => gui('huu_ich')} aria-label={t.huuIch} title={t.huuIch}>
        <IconHuuIch size={20} />
      </button>
      <button className={nut} disabled={dangGui} onClick={() => setTrangThai('hoi-ly-do')} aria-label={t.khongDung} title={t.khongDung}>
        <IconKhongDung size={20} />
      </button>
    </div>
  );
}
