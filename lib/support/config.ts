/**
 * Cấu hình thương mại của Support Celes.
 *
 * Spec yêu cầu mọi con số ở đây phải chỉnh được từ xa và KHÔNG được rải cứng
 * khắp các component. Dự án chạy ngân sách 0 nên chưa có dịch vụ remote config;
 * biến môi trường là thứ gần nhất đạt yêu cầu đó — đổi giá trị trên Vercel rồi
 * redeploy là xong, không phải sửa mã.
 *
 * Giá trị mặc định lấy đúng theo mục 3 và 37 của spec.
 */

function so(ten: string, macDinh: number): number {
  const v = Number(process.env[ten]);
  return Number.isFinite(v) && v > 0 ? v : macDinh;
}

function bat(ten: string, macDinh: boolean): boolean {
  const v = process.env[ten]?.trim().toLowerCase();
  if (v === undefined || v === '') return macDinh;
  return v === '1' || v === 'true';
}

export const CAU_HINH_UNG_HO = {
  /**
   * Có đang NHẬN TIỀN không (CELES-52). Mặc định TẮT: gói máy chủ miễn phí không
   * cho dùng vào việc thương mại, mà quyền đổi lấy tiền là thương mại. Tắt thì:
   * không tạo được đơn mới, không hiện nút trả tiền, các phần từng khoá mở cho mọi
   * tài khoản trong lượt miễn phí của ngày. Đơn đã tạo và quyền đã mua vẫn chạy.
   * Bật lại: HUONG-DAN mục 5b.
   */
  nhanUngHo: bat('SUPPORT_NHAN_TIEN', false),
  /** Số câu Hỏi Celes miễn phí mỗi ngày cho tài khoản thường */
  freeAskDailyLimit: so('FREE_ASK_DAILY_LIMIT', 5),
  /**
   * Số BÀI LUẬN GIẢI SÂU miễn phí mỗi ngày.
   *
   * Một, không phải năm như Hỏi Celes. Một bài sâu tốn 25–45 giây máy chủ và
   * gấp nhiều lần token của một câu chat, nên nó là thứ đắt nhất sản phẩm cho
   * không. Mở rộng tay thì hoặc cạn tiền, hoặc phải hạ chất lượng — cả hai đều
   * tệ hơn là nói thẳng rằng mỗi ngày một bài.
   */
  freeDeepReadDailyLimit: so('FREE_DEEP_READ_DAILY_LIMIT', 1),
  /** Mỗi lần ủng hộ mở quyền trong bao lâu */
  supporterDurationHours: so('SUPPORTER_DURATION_HOURS', 24),
  supporterAskQuotaPerPayment: so('SUPPORTER_ASK_QUOTA_PER_PAYMENT', 30),
  supporterLongReportsPerPayment: so('SUPPORTER_LONG_REPORTS_PER_PAYMENT', 1),

  /** Mức gợi ý trên giao diện — chỉ là điểm neo, không phải bậc giá */
  suggestedAmounts: (process.env.SUPPORT_SUGGESTED_AMOUNTS ?? '19000,39000,79000')
    .split(',')
    .map((x) => Number(x.trim()))
    .filter((x) => Number.isFinite(x) && x > 0),
  minSupportAmount: so('MIN_SUPPORT_AMOUNT_VND', 10000),
  maxSupportAmount: so('MAX_SUPPORT_AMOUNT_VND', 5000000),

  /** Chưa áp ở đâu, và giao diện KHÔNG hứa con số này: gói và giá do chủ dự án quyết (CELES-125). */
  profileLimitFree: so('FREE_PROFILE_LIMIT', 1),
  profileLimitSupporter: so('SUPPORTER_PROFILE_LIMIT', 5),

  /** Phiên thanh toán sống bao lâu trước khi phải tạo mã mới */
  paymentTtlMinutes: so('SUPPORT_PAYMENT_TTL_MINUTES', 15),
} as const;

export type LyDoUngHo =
  | 'ask_quota'
  | 'deep_map'
  | 'journey_detail'
  | 'connection_full'
  | 'long_report'
  | 'voluntary';

const LY_DO_HOP_LE: LyDoUngHo[] = [
  'ask_quota',
  'deep_map',
  'journey_detail',
  'connection_full',
  'long_report',
  'voluntary',
];

export function lyDoHopLe(v: unknown): v is LyDoUngHo {
  return typeof v === 'string' && (LY_DO_HOP_LE as string[]).includes(v);
}

/**
 * Chỉ nhận đường dẫn nội bộ cho chỗ quay lại.
 *
 * Nếu để lọt một URL tuyệt đối vào đây thì trang thanh toán trở thành cầu
 * chuyển hướng mở — người khác gửi link "ủng hộ" rồi đá nạn nhân sang site của
 * họ, mà thanh địa chỉ vẫn là celestia trước đó.
 */
export function duongDanNoiBo(v: unknown): string | null {
  // Trình duyệt coi "/\evil.com" như "//evil.com" nên chặn mọi dấu gạch ngược (rà soát 11/11, A4).
  if (typeof v !== 'string' || !v.startsWith('/') || v.startsWith('//') || v.includes('\\')) return null;
  return v.slice(0, 300);
}
