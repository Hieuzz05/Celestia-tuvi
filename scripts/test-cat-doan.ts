/**
 * Bộ cắt đoạn không được làm mất chữ — npx tsx scripts/test-cat-doan.ts
 *
 * Mỗi ca dưới đây là một lỗ có thật của bản cũ (CELES-25). Đoạn bị mất ở bước
 * này thì không bước truy hồi nào phía sau tìm lại được, và không ai thấy.
 */
import assert from 'node:assert/strict';
import { catThanhDoan } from '../lib/ai/chunk';

const tu = (s: string) => s.replace(/^ ?#{1,6} /gm, '').split(/\s+/).filter(Boolean);
/** Mọi từ của bản gốc phải còn, ít nhất đủ số lần; không từ lạ nào sinh ra do cắt đôi */
function baoToan(ten: string, goc: string) {
  const ds = catThanhDoan(goc);
  const dem = new Map<string, number>();
  for (const x of tu(ds.join('\n'))) dem.set(x, (dem.get(x) ?? 0) + 1);
  const can = new Map<string, number>();
  for (const x of tu(goc)) can.set(x, (can.get(x) ?? 0) + 1);
  for (const [x, n] of can) assert.ok((dem.get(x) ?? 0) >= n, `${ten}: mất "${x}"`);
  for (const x of dem.keys()) assert.ok(can.has(x), `${ten}: sinh ra từ lạ "${x}"`);
  for (const d of ds) assert.ok(d.length <= 1200, `${ten}: mảnh dài ${d.length}`);
  return ds;
}
const van = (n: number, tien = 'từ') => Array.from({ length: n }, (_, i) => `${tien}${i}`).join(' ');

// 1. Đề mục dính liền đoạn văn: bản cũ nuốt cả đoạn làm đề mục
{
  const ds = baoToan('đề mục dính đoạn', `# Sao Vũ Khúc\n${van(30)}.\n\n${van(30, 'sau')}.`);
  assert.equal(ds[0].split('\n')[0], 'Sao Vũ Khúc');
}
// 2. Đoạn ngắn dưới 40 chữ: bản cũ bỏ hẳn
baoToan('đoạn ngắn', `# Miếu địa\n\nDần Thân.\n\n# Hãm địa\n\nTỵ Hợi.`);
baoToan('cả tài liệu ngắn', 'Tử Vi ở Ngọ.');
// 3. Đề mục không có chữ bên dưới (Chương ngay trước Tiết): bản cũ mất tên Chương
{
  const ds = baoToan('chương trước tiết', `# Chương Một\n\n## Tiết Hai\n\n${van(40)}.\n\n# Phụ lục cuối`);
  assert.ok(ds[0].startsWith('Tiết Hai\nChương Một'));
}
// 4. Phần chồng lấn cắt giữa từ; 5. câu rất dài bị cắt giữa từ
baoToan('nhiều câu', Array.from({ length: 60 }, (_, i) => `Câu ${i} nói về ${van(8, `x${i}y`)}.`).join(' '));
baoToan('một câu dài', `# Mục\n\n${van(900)}`);
// 6. Đề mục cộng đoạn vượt trần; dấu # gắn nhầm vào cả đoạn văn
baoToan('sát trần', `# ${van(20, 'm')}\n\n${van(190)}.\n\n${van(150, 'b')}.`);
baoToan('văn gắn nhầm dấu thăng', `# ${van(120)}\n\n${van(20, 'c')}`);

// Ngẫu nhiên có hạt giống
let hat = 7;
const nn = (n: number) => ((hat = (hat * 48271) % 2147483647) % n);
for (let v = 0; v < 400; v++) {
  const khoi = Array.from({ length: 1 + nn(9) }, (_, i) =>
    nn(3) === 0 ? `${'#'.repeat(1 + nn(3))} Mục ${v}k${i}` : `${van(1 + nn(260), `v${i}t`)}${nn(2) ? '.' : ''}`
  );
  baoToan(`ngẫu nhiên ${v}`, khoi.join(nn(2) ? '\n\n' : '\n'));
}
console.log('✓ Bộ cắt đoạn: không mất chữ, không cắt đôi từ, không vượt trần');
