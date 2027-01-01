/**
 * Trần chờ của nhánh tìm theo tên sao (CELES-128): không được cắt khi nhánh vector còn chạy.
 *   npx tsx scripts/test-tran-tu-khoa.ts
 */
import { readFileSync } from 'node:fs';
import { taoTranTuKhoa } from '../lib/rag/tran-tu-khoa';

let dat = 0;
let truot = 0;
const kiem = (ten: string, ok: boolean) => {
  if (ok) dat++;
  else {
    truot++;
    console.log(`  TRƯỢT  ${ten}`);
  }
};
const ngu = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const T = { toiThieuMs: 100, choThemMs: 80, tranCungMs: 1500 };

  const a = taoTranTuKhoa(T);
  await ngu(300);
  kiem('vector còn chạy, đã quá mức tối thiểu: KHÔNG cắt', !a.signal.aborted);
  a.nhanhChinhXong();
  kiem('vector vừa xong: cho thêm một nhịp, chưa cắt ngay', !a.signal.aborted);
  await ngu(300);
  kiem('hết nhịp chờ thêm: cắt', a.signal.aborted);

  const b = taoTranTuKhoa({ toiThieuMs: 500, choThemMs: 10, tranCungMs: 3000 });
  b.nhanhChinhXong();
  await ngu(150);
  kiem('vector xong sớm: vẫn được chạy đủ mức tối thiểu', !b.signal.aborted);
  await ngu(700);
  kiem('hết mức tối thiểu: cắt', b.signal.aborted);

  const c = taoTranTuKhoa({ toiThieuMs: 50, choThemMs: 10, tranCungMs: 150 });
  await ngu(400);
  kiem('vector treo: trần cứng vẫn cắt', c.signal.aborted);

  const d = taoTranTuKhoa({ toiThieuMs: 50, choThemMs: 10, tranCungMs: 150 });
  d.don();
  d.nhanhChinhXong();
  await ngu(400);
  kiem('nhánh từ khoá đã xong: không cắt muộn', !d.signal.aborted);

  const e = taoTranTuKhoa(T);
  e.don(true);
  kiem('bỏ lượt tra giữa chừng: cắt luôn', e.signal.aborted);

  const ma = readFileSync('lib/rag/truy-hoi.ts', 'utf8');
  kiem('nhánh từ khoá chạy trước bước sinh vector', ma.indexOf('= timTheoTuKhoa(') > 0 && ma.indexOf('= timTheoTuKhoa(') < ma.indexOf('await embedTruyVan('));

  console.log(`\n${dat} đạt, ${truot} trượt`);
  if (truot) process.exit(1);
}
void main();
