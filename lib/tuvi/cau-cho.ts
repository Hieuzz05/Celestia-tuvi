/**
 * Câu hiện ra khi một phần của bài luận chưa có lời. Web, app và bản xuất PDF / Excel cùng lấy ở đây,
 * để một phần trống không được gọi bằng ba kiểu chữ (CELES-39).
 */
/** Câu gốc; bản xuất dùng nguyên câu này vì tệp đã tải về thì không "mở lại" được */
export const CHUA_CO_LOI = 'Celes chưa có lời cho phần này.';
/** Viết hỏng: thử lại là có thể ra */
export const CHO_THU_LAI = `${CHUA_CO_LOI} Mở lại sau ít phút để thử lại.`;
/** Phần tạm ẩn vì nguồn vừa được gỡ: thử lại ngay cũng chưa có, nên không mời thử lại */
export const CHO_TAM_AN = `${CHUA_CO_LOI} Bạn xem các phần còn lại.`;
