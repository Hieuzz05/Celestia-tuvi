/**
 * Hàng đợi tra sách (CELES-129) — npx tsx scripts/test-hang-doi-tra.ts
 * Nhóm 5 câu chuyên sâu từng gửi 34 lượt tra cùng một nhịp, nửa số trùng nhau, và tất cả quá giờ.
 */
import { taoCong, taoDungChung } from '../lib/rag/hang-doi-tra';

let truot = 0;
const kiem = (ten: string, dat: boolean) => {
  if (!dat) truot++;
  console.log(`${dat ? 'đạt  ' : 'TRƯỢT'} ${ten}`);
};
const nghi = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const cong = taoCong(3);
  let dang = 0;
  let dinh = 0;
  const thuTu: number[] = [];
  const kq = await Promise.all(
    Array.from({ length: 12 }, (_, i) =>
      cong(async () => {
        dinh = Math.max(dinh, ++dang);
        thuTu.push(i);
        await nghi(5);
        dang--;
        return i;
      })
    )
  );
  kiem('nhiều nhất 3 lượt cùng lúc', dinh === 3);
  kiem('ai tới trước vào trước', thuTu.join() === Array.from({ length: 12 }, (_, i) => i).join());
  kiem('trả đúng kết quả cho từng người gọi', kq.join() === Array.from({ length: 12 }, (_, i) => i).join());

  const hong = await Promise.allSettled([1, 2, 3, 4].map(() => cong(async () => { throw new Error('hỏng'); })));
  kiem('lượt hỏng ném lỗi ra ngoài', hong.every((h) => h.status === 'rejected'));
  kiem('lượt hỏng vẫn nhả chỗ', (await Promise.race([cong(async () => 'chạy'), nghi(200).then(() => 'kẹt')])) === 'chạy');

  let goi = 0;
  const chung = taoDungChung<{ loi: boolean }>({ hanMs: 1000, tran: 2, dung: (k) => !k.loi });
  const tot = async () => { goi++; await nghi(5); return { loi: false }; };
  await Promise.all([chung('a', tot), chung('a', tot), chung('a', tot)]);
  kiem('ba lượt trùng chỉ hỏi database một lần', goi === 1);
  await chung('a', tot);
  kiem('lượt sau dùng lại kết quả', goi === 1);

  goi = 0;
  const xau = async () => { goi++; return { loi: true }; };
  await chung('b', xau);
  await nghi(1);
  await chung('b', xau);
  kiem('kết quả hỏng không được giữ lại', goi === 2);
  const nem = async (): Promise<{ loi: boolean }> => { goi++; throw new Error('đứt mạng'); };
  await chung('c', nem).catch(() => 0);
  await chung('c', nem).catch(() => 0);
  kiem('lượt ném lỗi cũng không được giữ lại', goi === 4);

  goi = 0;
  for (const k of ['x', 'y', 'z', 'x']) await chung(k, tot);
  kiem('đệm đầy thì bỏ mục cũ nhất', goi === 4);

  console.log(truot ? `\nTRƯỢT ${truot}` : '\nĐẠT HẾT');
  if (truot) process.exit(1);
}
main();
