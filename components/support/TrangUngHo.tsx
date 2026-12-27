'use client';

import { useState } from 'react';
import { CongUngHo } from '@/components/support/CongUngHo';
import { TheSupporter } from '@/components/support/TheSupporter';
import { Eyebrow, NutChinh, Section, Shell, The } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { CelesMascot } from '@/components/CelesMascot';
import { useQuyen } from '@/lib/support/useQuyen';

/**
 * Trang ủng hộ chung.
 *
 * Khác với cổng bật lên giữa luồng, đây là chỗ người dùng tự tìm tới. Vì vậy
 * không có câu nào nói về hạn mức hay chuyện bị chặn — chỉ nói sản phẩm cần gì
 * và một lời ủng hộ mở ra điều gì.
 */
export function TrangUngHo() {
  const t = useT();
  const { quyen } = useQuyen();
  const [mo, setMo] = useState(false);

  // Đang tắt nhận tiền: trang vẫn mở (link cũ, đơn cũ) nhưng không mời trả tiền
  if (!quyen?.cauHinh?.nhanUngHo) {
    return (
      <Section gon>
        <Shell className="flex flex-col gap-[24px]">
          <div>
            <h1 className="heading-sm">{t.ungHo.chuaNhan.tieuDe}</h1>
            <p className="body-sm mt-[10px] max-w-[620px]" style={{ color: 'var(--fg-muted)' }}>
              {t.ungHo.chuaNhan.moTa}
            </p>
          </div>
          <TheSupporter />
        </Shell>
      </Section>
    );
  }

  return (
    <Section gon>
      <Shell className="flex flex-col gap-[24px]">
        <div>
          {/* Chỉ ở đầu trang. KHÔNG cạnh số tiền, nút ủng hộ hay modal 402 —
              linh vật không được dùng để ép trả tiền (mục 12). */}
          <CelesMascot cho="dau-trang" minhHoa="tiny-smile" cao={80} caoNho={64} ngay className="mb-[16px] block" />
          <Eyebrow className="mb-[12px]">{t.ungHo.ten}</Eyebrow>
          <h1 className="heading-sm">{t.ungHo.moiLyCaPhe}</h1>
          <p className="body-sm mt-[10px] max-w-[620px]" style={{ color: 'var(--fg-muted)' }}>
            {t.ungHo.cong.voluntary.moTa}
          </p>
        </div>

        <TheSupporter />

        <The className="flex flex-col gap-[12px]">
          <span className="eyebrow">{t.ungHo.banNhanDuoc}</span>
          <ul className="flex flex-col gap-[8px]">
            {t.ungHo.nhan.map((n) => (
              <li key={n} className="body-sm" style={{ color: 'var(--fg-muted)' }}>
                · {n}
              </li>
            ))}
          </ul>
          <NutChinh onClick={() => setMo(true)} className="self-start">
            {quyen?.tier === 'supporter' ? t.ungHo.ungHoThem : t.ungHo.cong.voluntary.cta}
          </NutChinh>
          <p className="caption">{t.ungHo.khongPhuThuocSoTien}</p>
        </The>

        {mo && (
          <CongUngHo lyDo="voluntary" onDong={() => setMo(false)} quayLai={{ path: '/support' }} />
        )}
      </Shell>
    </Section>
  );
}
