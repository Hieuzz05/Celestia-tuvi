/**
 * Sổ token theo việc (CELES-123). Offline.
 *  1. Mọi lời gọi model trong lib/ đều khai `viec`: thiếu một chỗ là tiền chỗ đó biến mất khỏi sổ.
 *  2. Tên tham số trong mã khớp hàm SQL: lệch tên thì mã tưởng "chưa có hàm" rồi im lặng bỏ ghi.
 *  3. Gộp số: bỏ dòng lượt thử, việc tốn nhất đứng đầu.
 *
 * Chạy: npx tsx scripts/test-token-theo-viec.ts
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { VIEC_AI } from '../lib/ai/types';
import { gopTheoViec } from '../lib/ai/usage';

const goc = join(__dirname, '..');
let hong = 0;
const kiem = (dat: boolean, ten: string) => {
  console.log(`${dat ? '✓' : '✗'} ${ten}`);
  if (!dat) hong += 1;
};

const tep = (readdirSync(join(goc, 'lib'), { recursive: true }) as string[]).filter((t) => t.endsWith('.ts') && !/^ai[\\/]/.test(t));
const daDung = new Set<string>();
const thieu: string[] = [];
let soCho = 0;
for (const t of tep) {
  const ma = readFileSync(join(goc, 'lib', t), 'utf8');
  if (!ma.includes('goiVoiFallback')) continue;
  for (const m of ma.matchAll(/(?:goiVoiFallback\)?\(\s*(?=[\w{])|await goi\(\s*(?=\{))/g)) {
    const doan = ma.slice(m.index + m[0].length, m.index + m[0].length + 160);
    soCho += 1;
    if (!/^\{[^\n]*\bviec:/.test(doan)) thieu.push(`${t}: ${doan.slice(0, 60)}`);
  }
  for (const m of ma.matchAll(/viec: [^,\n]*/g)) for (const v of m[0].matchAll(/'([a-z-]+)'/g)) daDung.add(v[1]);
}
kiem(soCho >= 17 && !thieu.length, `${soCho} chỗ gọi model trong lib/ đều khai việc ${thieu.join(' | ')}`);
const boTrong = VIEC_AI.filter((v) => !daDung.has(v) && v !== 'hoi-dap-sua-cau');
kiem(!boTrong.length, `mọi tên việc đều có chỗ dùng ${boTrong.join(', ')}`);

const sql = readFileSync(join(goc, 'supabase', 'va-token-theo-viec.sql'), 'utf8');
const usage = readFileSync(join(goc, 'lib', 'ai', 'usage.ts'), 'utf8');
const thamSoSql = [...sql.slice(sql.indexOf('create or replace function'), sql.indexOf('returns void')).matchAll(/\b(p_\w+)/g)].map((m) => m[1]).sort();
const goiRpc = usage.slice(usage.indexOf("rpc('ghi_token_theo_viec'"));
const thamSoMa = [...goiRpc.slice(0, goiRpc.indexOf('});')).matchAll(/\b(p_\w+):/g)].map((m) => m[1]).sort();
kiem(thamSoSql.length === 7 && thamSoSql.join() === thamSoMa.join(), `tham số hàm SQL khớp mã: ${thamSoMa.join(', ')}`);

const dong = (viec: string, model: string, vao: number) => ({ viec, model, so_goi: 1, tokens_vao: vao, tokens_ra: 10, tokens_dem: 5 });
const gop = gopTheoViec([dong('the-ngan', 'm', 50), dong('luan-sau', 'm', 400), dong('luan-sau', 'm2', 100), dong('hoi-dap', 'm@test', 9000)]);
kiem(gop.map((g) => `${g.viec}:${g.soGoi}:${g.tokensVao}`).join() === 'luan-sau:2:500,the-ngan:1:50', 'gộp theo việc, bỏ lượt thử, tốn nhất đứng đầu');

console.log(hong ? `\n✗ ${hong} mục hỏng` : '\n✓ Đạt');
process.exit(hong ? 1 : 0);
