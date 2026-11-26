'use client';

import { useState } from 'react';
import { ghiSuKien } from '@/lib/analytics';
import { useT } from '@/lib/i18n/context';

// Tách sang tệp riêng (CEL-188) để tệp bài luận này không bao giờ import linh
// vật — bài kiểm chỗ đặt cấm tệp này. Giữ xuất lại cho nơi gọi cũ.
export { DangDocV3 } from './DangDocV3';

export interface CauV3 {
  id: string;
  cauHoi: string;
  luanGiai: string;
  viSao: string;
  doRo: 'Rõ' | 'Khá rõ' | 'Gợi ý';
  chuaViet: boolean;
  /** Câu tạm ẩn vì phần tri thức nó dựa vào vừa được gỡ, chưa viết lại được (X3) — không phải lỗi */
  tamAn?: boolean;
  /** Gợi ý tách khỏi bài luận — gom ở GoiYCeles, không hiện trong câu trả lời */
  goiY?: string;
}

/**
 * Một câu hỏi của luận giải v3: câu hỏi → bài luận liền mạch → "Muốn biết vì
 * sao không?" (ẩn mặc định).
 *
 * Phần vì sao ẨN vì nó viết bằng tên sao, tên cung — ngôn ngữ của người biết
 * Tử Vi. Người mới đọc bài luận là đủ; người muốn kiểm thì bấm mở.
 *
 * Nhãn "Độ rõ" đã bỏ khỏi giao diện theo yêu cầu chủ dự án (24/09/2026). Trường
 * `doRo` vẫn nằm trong dữ liệu để đo và để dùng lại khi cần.
 */
export function CauTraLoiV3({ cau, so }: { cau: CauV3; so?: number }) {
  const t = useT();
  const [mo, setMo] = useState(false);

  const tieuDe = (
    <h3 className="flex items-start gap-[12px] text-[19px] font-semibold leading-snug" style={{ color: 'var(--fg)' }}>
      {so !== undefined && (
        <span
          className="mt-[2px] inline-flex h-[26px] min-w-[26px] shrink-0 items-center justify-center rounded-full text-[13px] font-semibold"
          style={{ background: 'var(--accent)', color: 'var(--action-fg)' }}
          aria-hidden
        >
          {so}
        </span>
      )}
      <span>{cau.cauHoi}</span>
    </h3>
  );

  if (cau.chuaViet) {
    return (
      <article className="flex flex-col gap-[8px]">
        {tieuDe}
        <p className="body-sm" style={{ color: 'var(--fg-muted)' }}>
          {cau.tamAn ? t.docSau.cauTamAn : t.docSau.cauChuaViet}
        </p>
      </article>
    );
  }

  const doan = cau.luanGiai.split(/\n\s*\n/).filter((x) => x.trim());

  return (
    <article className="flex flex-col gap-[12px]">
      {tieuDe}
      {doan.map((d, i) => (
        <p key={i} className="body-text" style={{ color: 'var(--fg)' }}>
          {d}
        </p>
      ))}
      <button
        type="button"
        className="no-print link-text link-action inline-flex min-h-[44px] items-center self-start text-[14px] sm:min-h-[32px]"
        aria-expanded={mo}
        onClick={() => {
          if (!mo) ghiSuKien('why_opened', { cau: cau.id });
          setMo(!mo);
        }}
      >
        {mo ? t.docSau.thuGon : t.docSau.viSao}
      </button>
      {/* Đang gập thì vẫn vẽ nhưng chỉ hiện khi in (CEL-074) — Lưu PDF không mất phần căn cứ */}
      <div
        className={`flex flex-col gap-[8px] pl-[16px]${mo ? '' : ' chi-khi-in'}`}
        style={{ borderLeft: '2px solid var(--accent)' }}
      >
        <p className="eyebrow">{t.docSau.canCu}</p>
        <p className="body-sm" style={{ color: 'var(--fg-muted)' }}>
          {cau.viSao}
        </p>
      </div>
    </article>
  );
}
