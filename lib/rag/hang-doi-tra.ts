/**
 * HÀNG ĐỢI TRA SÁCH (CELES-129, 01/01/2027).
 *
 * Đo trên máy thật: nhóm 5 câu chuyên sâu gửi 34 lượt tìm theo tên sao cùng một nhịp, trong đó 16 lượt
 * trùng nhau y hệt. Database nghẽn, cả 34 lượt đều quá trần 7 giây, và bài viết mất hẳn nhánh tìm theo
 * tên sao. Chạy lẻ thì mỗi lượt chỉ 0,2–0,5 giây.
 *
 * Hai việc, đều là hàm thuần để kiểm được:
 *  - `taoCong(n)`: nhiều nhất n lượt chạm database cùng lúc, ai tới trước vào trước.
 *  - `taoDungChung()`: lượt trùng khoá dùng chung một kết quả. Kết quả hỏng không được giữ lại.
 */
export function taoCong(toiDa: number): <T>(viec: () => PromiseLike<T>) => Promise<T> {
  let dangChay = 0;
  const cho: (() => void)[] = [];
  return async (viec) => {
    // Người xếp hàng nhận thẳng chỗ của người vừa xong, nên `dangChay` không đổi lúc trao chỗ
    if (dangChay >= toiDa) await new Promise<void>((r) => cho.push(r));
    else dangChay++;
    try {
      return await viec();
    } finally {
      const ke = cho.shift();
      if (ke) ke();
      else dangChay--;
    }
  };
}

export function taoDungChung<T>(tuyChon: { hanMs: number; tran: number; dung: (kq: T) => boolean }): (
  khoa: string,
  viec: () => Promise<T>
) => Promise<T> {
  const dem = new Map<string, { luc: number; p: Promise<T> }>();
  return (khoa, viec) => {
    const co = dem.get(khoa);
    if (co && Date.now() - co.luc < tuyChon.hanMs) return co.p;
    const p = viec();
    dem.set(khoa, { luc: Date.now(), p });
    if (dem.size > tuyChon.tran) {
      const cu = dem.keys().next().value;
      if (cu !== undefined) dem.delete(cu);
    }
    const bo = () => {
      if (dem.get(khoa)?.p === p) dem.delete(khoa);
    };
    p.then((kq) => { if (!tuyChon.dung(kq)) bo(); }, bo);
    return p;
  };
}
