import { vi, type TuDienApp } from './vi';

/** Chữ trong app. Celes chỉ có tiếng Việt (chủ dự án quyết 29/11/2026): không còn nút đổi ngôn ngữ. */

export type NgonNgu = 'vi';

const HANG: { ngonNgu: NgonNgu; t: TuDienApp } = { ngonNgu: 'vi', t: vi };

export function useNgonNgu(): { ngonNgu: NgonNgu; t: TuDienApp } {
  return HANG;
}

export function useT(): TuDienApp {
  return vi;
}

/** Thay {khoa} trong chuỗi bằng giá trị thật */
export function dien(mau: string, gt: Record<string, string | number>): string {
  return mau.replace(/\{(\w+)\}/g, (_, k) => String(gt[k] ?? `{${k}}`));
}
