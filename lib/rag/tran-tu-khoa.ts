/**
 * TRẦN CHỜ CỦA NHÁNH TÌM THEO TÊN SAO (CELES-128).
 *
 * Trần cũ là 1,5 giây cứng. Đo production 01/01/2027: hàm SQL chạy trung bình khoảng 2 giây khi chen
 * với nhánh vector, còn nhánh vector mất hơn 3 giây. Kết quả: 22/22 lượt gần nhất bị cắt nhánh này,
 * mà không nhanh thêm chút nào vì đằng nào cũng phải chờ vector.
 *
 * Trần mới đo theo nhánh vector: còn chờ vector thì cứ để nhánh này chạy; vector xong thì cho thêm
 * `choThemMs` rồi cắt. Không bao giờ cắt trước `toiThieuMs`, và không bao giờ quá `tranCungMs`.
 */
export interface TranTuKhoa {
  /** Được chạy ít nhất chừng này kể từ lúc bắt đầu */
  toiThieuMs: number;
  /** Nhánh vector xong rồi thì chờ thêm tối đa chừng này */
  choThemMs: number;
  /** Trần tuyệt đối kể từ lúc bắt đầu */
  tranCungMs: number;
}

export function taoTranTuKhoa(tran: TranTuKhoa): {
  signal: AbortSignal;
  /** Gọi khi nhánh vector xong */
  nhanhChinhXong: () => void;
  /** Gọi khi nhánh từ khoá xong, hoặc khi cả lượt tra bỏ giữa chừng */
  don: (cat?: boolean) => void;
} {
  const batDau = Date.now();
  const huy = new AbortController();
  const hen = [setTimeout(() => huy.abort(), tran.tranCungMs)];
  let xong = false;
  return {
    signal: huy.signal,
    nhanhChinhXong: () => {
      if (xong) return;
      const conToiThieu = tran.toiThieuMs - (Date.now() - batDau);
      hen.push(setTimeout(() => huy.abort(), Math.max(tran.choThemMs, conToiThieu)));
    },
    don: (cat = false) => {
      xong = true;
      hen.forEach(clearTimeout);
      if (cat) huy.abort();
    },
  };
}
