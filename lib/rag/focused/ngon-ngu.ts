/** Celes chỉ có tiếng Việt (chủ dự án quyết 29/11/2026). Kiểu giữ lại vì còn nằm trong khoá bộ nhớ đệm. */
export type NgonNgu = 'vi';

/** Câu hỏi gợi ý dự phòng, khi model không cho câu nào dùng được. */
export const CHIP_DU_PHONG: Record<NgonNgu, string[]> = {
  vi: ['Sang năm thì sao?', 'Tháng này thì sao?', 'Năm nay thì sao?'],
};
