/**
 * Chấm lời Celes phần máy đếm được: `npx tsx scripts/cham-loi-celes.ts <tệp.json> [--chi-tiet]`.
 * Tệp vào: `{ "<mã>": { "van": "…", "cau"?: "…" } }` (bản chạy `--prompt-tay`) hoặc tệp `giong-*.json` của bộ đo.
 * Không gọi model, không tốn tiền, không in ra gì ngoài màn hình.
 */
import { readFileSync } from 'node:fs';
import { chamMay } from './cham/loi-celes';

const tep = process.argv[2];
const chiTiet = process.argv.includes('--chi-tiet');
const vao = JSON.parse(readFileSync(tep, 'utf8')) as Record<string, { van?: string; cau?: string; cauHoi?: string }>;
const bai = Object.entries(vao).filter(([, b]) => typeof b?.van === 'string');

let coNhan = 0;
let tongNhan = 0;
const dem = new Map<string, number>();
for (const [ma, b] of bai) {
  const d = chamMay(b.van!);
  if (d.nhan.length) coNhan++;
  tongNhan += d.nhan.length;
  for (const x of d.nhan) dem.set(x.ten, (dem.get(x.ten) ?? 0) + 1);
  console.log(
    `${ma.padEnd(18)} câu ${d.soCau} · ${String(d.amTiet).padStart(3)} âm tiết · nhãn ${d.nhan.length} · hoá ${d.tenHoa} · rào đôi ${d.raoDoi} · câu dài ${d.cauDai}`,
  );
  if (chiTiet) for (const x of d.nhan) console.log(`    [${x.ten}] …${x.chep}…`);
}
console.log(`\n${bai.length} bài · ${coNhan} bài có chữ nhãn (${Math.round((100 * coNhan) / Math.max(1, bai.length))}%) · ${tongNhan} chỗ`);
for (const [k, v] of [...dem].sort((a, b) => b[1] - a[1])) console.log(`  ${String(v).padStart(3)}  ${k}`);
