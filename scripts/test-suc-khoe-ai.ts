/** CELES-125 — khi nào báo "AI hỏng". Offline: npx tsx scripts/test-suc-khoe-ai.ts */
import { readFileSync } from 'node:fs';
import type { DongSuCo } from '../lib/ai/su-co';
import { tinhSucKhoe } from '../lib/ai/tinh-suc-khoe';

let hong = 0;
const kiem = (dk: boolean, ten: string) => {
  if (!dk) hong++;
  console.log(`  ${dk ? '✓' : '✗'} ${ten}`);
};
const NAY = new Date('2027-01-10T03:00:00Z');
const chinh = { provider: 'a', model: 'chinh' };
const d = (gioTruoc: number, them: Partial<DongSuCo> = {}): DongSuCo => ({
  nguon: 'kiem-tra', provider: 'b', model: 'phu', loai: 'server', nang: false, thong_diep: '',
  luc: new Date(NAY.getTime() - gioTruoc * 3600_000).toISOString(), ...them,
});
kiem(tinhSucKhoe([], chinh, NAY) === 'tot', 'không có sự cố là tốt');
kiem(tinhSucKhoe([], null, NAY) === 'hong', 'không còn model nào là hỏng');
kiem(tinhSucKhoe([d(2, { provider: 'a', model: 'chinh' })], chinh, NAY) === 'hong', 'model chính trượt sáng nay là hỏng');
kiem(tinhSucKhoe([d(50, { provider: 'a', model: 'chinh' })], chinh, NAY) === 'tot', 'model chính trượt hôm kia, nay đã qua là tốt');
kiem(tinhSucKhoe([d(2), d(26)], chinh, NAY) === 'tot', 'dự phòng trượt hai ngày chưa báo');
kiem(tinhSucKhoe([d(2), d(26), d(50)], chinh, NAY) === 'hong', 'dự phòng trượt ba ngày liền thì báo');
kiem(tinhSucKhoe([d(1), d(1.2), d(1.5)], chinh, NAY) === 'tot', 'nhiều dòng trong một ngày chỉ tính một ngày');
kiem(tinhSucKhoe([d(5, { nguon: 'chat', loai: 'quota', nang: true })], chinh, NAY) === 'hong', 'hết credit thì báo ngay');
kiem(tinhSucKhoe([d(5, { nguon: 'truy-hoi' })], chinh, NAY) === 'tot', 'lỗi nhẹ lúc đang chạy không báo');
const route = readFileSync('app/api/suc-khoe/route.ts', 'utf8');
kiem(!/thong_diep/.test(route) && /json\(\{ tinhTrang \}/.test(route), 'tuyến công khai chỉ trả một chữ tình trạng');
if (hong) { console.log(`${hong} mục hỏng`); process.exit(1); }
