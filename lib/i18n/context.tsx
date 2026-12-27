'use client';

import { vi, type TuDien } from './vi';

/**
 * Chữ giao diện. Celes chỉ có tiếng Việt (chủ dự án quyết 29/11/2026), nên đây chỉ là chỗ
 * lấy từ điển, không còn nút đổi, không nhớ lựa chọn, không đoán theo thiết bị.
 */

export type NgonNgu = 'vi';

const HANG: { ngonNgu: NgonNgu; t: TuDien } = { ngonNgu: 'vi', t: vi };

export function useNgonNgu(): { ngonNgu: NgonNgu; t: TuDien } {
  return HANG;
}

/** Lấy thẳng từ điển — dùng khi component chỉ cần đọc chữ */
export function useT(): TuDien {
  return vi;
}

/** Thay {khoa} trong chuỗi bằng giá trị thật */
export function dien(mau: string, gt: Record<string, string | number>): string {
  return mau.replace(/\{(\w+)\}/g, (_, k) => String(gt[k] ?? `{${k}}`));
}
