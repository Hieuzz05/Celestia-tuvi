/**
 * Đếm phiếu chấm mù CELES-99 (phương án ở D:\Celestia\CELES-99-phuong-an.md, mục 4.3).
 *
 *   npx tsx scripts/dem-phieu-ab.ts [--thu-muc D:/Celestia]
 *
 * Đọc tệp chấm đã đánh x và tệp đáp án do `eval-mu-focused.ts --ab` sinh ra, in kết luận luật 1
 * (độ tự nhiên), rồi in số máy đếm và luật 4–5. Số theo từng bản chỉ in ở đây, SAU khi chấm, để
 * người chấm không đoán được bài nào thuộc bản nào. Không gọi model, không đọc khoá.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { bangMay, demPhieu, docPhieu, luatMay, TEP_DAP_AN, TEP_MU, type BaiAB, type CapMu, type KetLuanLuat } from './ab-mu';

const arg = (k: string) => {
  const i = process.argv.indexOf(k);
  return i !== -1 ? process.argv[i + 1] : null;
};
const thuMuc = arg('--thu-muc') ?? 'D:/Celestia';
const tepMu = join(thuMuc, TEP_MU);
const tepDapAn = join(thuMuc, TEP_DAP_AN);
for (const t of [tepMu, tepDapAn]) {
  if (!existsSync(t)) {
    console.error(`Không thấy ${t}. Chạy đo trước: npx tsx scripts/eval-mu-focused.ts --ab (xem đầu tệp đó).`);
    process.exit(2);
  }
}

interface DapAn {
  cap: CapMu[];
  bai: BaiAB[];
  boCap?: { la: string; cauSo: number }[];
  dungTai?: string | null;
  saiCauHinh?: string[];
  khongNoi?: string[];
}
const dapAn = JSON.parse(readFileSync(tepDapAn, 'utf8')) as DapAn;
if (!Array.isArray(dapAn.cap) || !Array.isArray(dapAn.bai)) {
  console.error(`${tepDapAn} sai dạng: thiếu "cap" hoặc "bai".`);
  process.exit(2);
}

const md = readFileSync(tepMu, 'utf8');
const phieu = docPhieu(md);
if (phieu.size !== dapAn.cap.length) {
  console.error(`Tệp chấm có ${phieu.size} cặp, tệp đáp án có ${dapAn.cap.length}: hai tệp không cùng một lần đo.`);
  process.exit(2);
}

const kq = demPhieu(phieu, dapAn.cap);
const KET_LUAN: Record<typeof kq.ketLuan, string> = {
  dat: 'ĐẠT',
  truot: 'TRƯỢT',
  'chua-ket-luan': 'CHƯA KẾT LUẬN ĐƯỢC (dưới 20 cặp có thắng thua: cần đo thêm)',
  'chua-cham-xong': 'CHƯA CHẤM XONG',
};
const so = (ds: number[]) => ds.map((n) => String(n).padStart(2, '0')).join(', ');
const nhan = (l: KetLuanLuat) => (l.dat === null ? 'CHƯA ĐỦ SỐ LIỆU' : l.dat ? 'ĐẠT' : 'TRƯỢT');

console.log(`Chấm mù CELES-99: ${tepMu}\n`);
console.log(`Luật 1 (đọc tự nhiên hơn): ${KET_LUAN[kq.ketLuan]}`);
console.log(`  Bản gọn thắng ${kq.bThang}, bản đang chạy thắng ${kq.aThang}, ngang ${kq.ngang} (trên ${dapAn.cap.length} cặp).`);
if (kq.can !== null)
  console.log(`  ${kq.coThangThua} cặp có thắng thua: bản gọn phải thắng từ ${kq.can} cặp trở lên thì mới chắc không phải do may rủi.`);
if (kq.chuaCham.length) console.log(`  Cặp chưa đánh ô nào: ${so(kq.chuaCham)}`);
if (kq.chamNhieu.length) console.log(`  Cặp đánh hơn một ô: ${so(kq.chamNhieu)}`);

const { luat4, luat5 } = luatMay(dapAn.bai);
console.log(`\nLuật 4 (phải viết lại): ${nhan(luat4)} · ${luat4.chiTiet}`);
console.log(`Luật 5 (lỗi, tốc độ): ${nhan(luat5)} · ${luat5.chiTiet}`);
console.log('Luật 2–3 (đúng sai về Tử Vi): chưa chấm ở đây. Báo Claude để chạy bước chấm chuyên môn riêng trên tệp chấm.');

console.log('\n=== SỐ MÁY ĐẾM ===');
for (const d of bangMay(dapAn.bai)) console.log(d);
if (dapAn.boCap?.length) console.log(`Cặp không đưa vào tệp chấm: ${dapAn.boCap.length}`);
if (dapAn.dungTai) console.log(`Lần đo dừng sớm: ${dapAn.dungTai}`);
if (dapAn.saiCauHinh?.length) console.log(`CẤU HÌNH SAI, kết quả không dùng được:\n  ${dapAn.saiCauHinh.join('\n  ')}`);
if (dapAn.khongNoi?.length) console.log(`Câu "vì sao" không nhận được phiếu lượt trước: ${dapAn.khongNoi.join('; ')}`);

const datHet = kq.ketLuan === 'dat' && luat4.dat === true && luat5.dat === true && !dapAn.saiCauHinh?.length;
process.exit(datHet ? 0 : kq.ketLuan === 'chua-cham-xong' || kq.ketLuan === 'chua-ket-luan' ? 3 : 1);
