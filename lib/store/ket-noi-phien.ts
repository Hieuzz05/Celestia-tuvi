/**
 * Giữ bài Kết nối vừa đọc trong phiên trình duyệt.
 *
 * Mỗi lần so là một lượt gọi model và (lúc miễn phí) trừ một câu Hỏi Celes. Trước đây kết quả chỉ nằm
 * trong state của trang: lỡ tải lại là mất bài, muốn đọc tiếp phải trả thêm một câu.
 *
 * Nằm trong sessionStorage, KHÔNG gửi lên máy chủ: bài có ngày giờ sinh của người thứ hai, người đó chưa
 * đồng ý để Celestia lưu. Đóng tab là mất. Gắn mã tài khoản để người khác đăng nhập trên cùng tab không
 * mở ra thấy bài của người trước.
 */
const KHOA = 'celestia:ket-noi-vua-doc';

export interface PhienKetNoi<F, K> {
  a: F;
  b: F;
  yDinh: string;
  cauHoi: string;
  ketQua: K;
}

type Kho = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const khoMacDinh = (): Kho | null => {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
};

export function ghiPhienKetNoi<F, K>(chu: string, p: PhienKetNoi<F, K>, kho: Kho | null = khoMacDinh()): void {
  try {
    kho?.setItem(KHOA, JSON.stringify({ chu, ...p }));
  } catch {
    // Chế độ riêng tư hoặc hết chỗ: bài vẫn hiện trên trang, chỉ là tải lại sẽ mất
  }
}

/** Bài của đúng tài khoản đang đăng nhập; của người khác thì xoá luôn và trả null. */
export function docPhienKetNoi<F, K>(chu: string, kho: Kho | null = khoMacDinh()): PhienKetNoi<F, K> | null {
  try {
    const tho = kho?.getItem(KHOA);
    if (!tho) return null;
    const x = JSON.parse(tho) as (PhienKetNoi<F, K> & { chu?: string }) | null;
    if (!x || x.chu !== chu || !x.a || !x.b || !x.ketQua) {
      kho?.removeItem(KHOA);
      return null;
    }
    return { a: x.a, b: x.b, yDinh: x.yDinh, cauHoi: x.cauHoi ?? '', ketQua: x.ketQua };
  } catch {
    return null;
  }
}
