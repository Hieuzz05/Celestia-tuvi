/**
 * Đọc hạn bằng Tứ Hoá theo lớp (CELES-120): `lib/tuvi/tu-hoa-lop.ts`.
 *   npx tsx scripts/test-tu-hoa-lop.ts
 * Ba ca tính tay theo sách, cộng các tính chất phải đúng với mọi lá số.
 */
import { lapLaSo } from '../lib/tuvi/ansao';
import {
  MUOI_HAI_CUNG, PHIA, chonChuyen, docCungTheoLop, dungBanLop, menhCuaNam, tenCungTrenBan, viTriCung,
  type CapHoi, type TenCungLop,
} from '../lib/tuvi/tu-hoa-lop';

let hong = 0;
function dat(ten: string, loi: string[]) {
  if (loi.length) hong++;
  console.log(`${loi.length ? 'TRUOT' : 'DAT'} ${ten}${loi.length ? `: ${loi.slice(0, 6).join(' | ')}` : ''}`);
}
const la = (ngay: number, thang: number, nam: number, gio: number, gioiTinh: 'nam' | 'nu') =>
  lapLaSo({ ngay, thang, nam, gio, gioiTinh } as Parameters<typeof lapLaSo>[0]);

// ----- 1. Ba ca tính tay
const CA: { ten: string; l: ReturnType<typeof la>; nam: number; thang?: number; cap: CapHoi; cung: TenCungLop; ma: string; dau: string }[] = [
  { ten: 'nữ 1994, tháng 11 âm 2026, Điền Trạch', l: la(12, 4, 1994, 7, 'nu'), nam: 2026, thang: 11, cap: 'thang', cung: 'Điền Trạch', ma: 'xau', dau: 'Thiên Đồng Hóa Kỵ thang' },
  { ten: 'nam 1999, năm 2027, Tài Bạch', l: la(30, 1, 1999, 2, 'nam'), nam: 2027, cap: 'nam', cung: 'Tài Bạch', ma: 'hai-mat', dau: 'Thái Âm Hóa Lộc nam' },
  { ten: 'nữ 1987, năm 2027, Phu Thê', l: la(7, 11, 1987, 18, 'nu'), nam: 2027, cap: 'nam', cung: 'Phu Thê', ma: 'hai-mat', dau: 'Thái Âm Hóa Lộc nam' },
];
for (const c of CA) {
  const d = docCungTheoLop(dungBanLop(c.l, c.nam, c.thang), c.cap, c.cung);
  const k = chonChuyen(d);
  const dau = k[0] ? `${k[0].sao} ${k[0].hoa} ${k[0].lop}` : 'không có';
  dat(`${c.ten}: ra ${c.ma}, chuyện đầu là ${c.dau}`, d.ma === c.ma && dau === c.dau ? [] : [`${d.ma}, ${dau}`]);
}
// chuyện của phía còn lại phải được kể khi nó đủ nặng (nam 1999, 2027: Thái Dương Kỵ của vận)
{
  const k = chonChuyen(docCungTheoLop(dungBanLop(CA[1].l, 2027), 'nam', 'Tài Bạch'));
  dat('năm khá mà có một Hoá Kỵ nặng thì Hoá Kỵ đó được kể', k.some((x) => x.sao === 'Thái Dương' && x.hoa === 'Hóa Kỵ') ? [] : k.map((x) => `${x.sao} ${x.hoa}`));
}

// ----- 2. Tính chất chung trên nhiều lá số
const mau: ReturnType<typeof la>[] = [];
for (let i = 0; i < 60; i++) mau.push(la(1 + ((i * 7) % 28), 1 + ((i * 5) % 12), 1962 + ((i * 11) % 44), (i * 5) % 24, i % 2 ? 'nam' : 'nu'));
const loi = { ma: [] as string[], chon: [] as string[], ban: [] as string[], lop: [] as string[], lap: [] as string[] };
const dem: Record<string, number> = {};
let tong = 0;
for (const [i, l] of mau.entries()) for (const nam of [2026, 2027]) for (const thang of [undefined, 3, 11]) {
  const cap: CapHoi = thang ? 'thang' : 'nam';
  const b = dungBanLop(l, nam, thang);
  const nhan = `lá ${i} ${nam}/${thang ?? '-'}`;
  if (b.menh.nam !== menhCuaNam(nam)) loi.ban.push(nhan);
  if (b.hoa.some((h) => h.chiIndex < 0 || h.chiIndex > 11)) loi.ban.push(`${nhan} vị trí`);
  for (const cung of MUOI_HAI_CUNG) {
    const vt = viTriCung(b, 'nam', cung);
    if (vt === null || tenCungTrenBan(b, 'nam', vt) !== cung) loi.ban.push(`${nhan} ${cung}`);
    const d = docCungTheoLop(b, cap, cung);
    tong++;
    dem[d.ma] = (dem[d.ma] ?? 0) + 1;
    const co = (hoa: string) => d.cham.some((x) => x.hoa === hoa && x.chinh.quanHe !== 'tam-hop');
    if (PHIA[d.ma] > 0 && (co('Hóa Kỵ') || !co('Hóa Lộc'))) loi.ma.push(`${nhan} ${cung} ${d.ma}`);
    if (PHIA[d.ma] < 0 && !co('Hóa Kỵ') && !d.xungMenh && !(cung === 'Tật Ách' && co('Hóa Quyền'))) loi.ma.push(`${nhan} ${cung} ${d.ma}`);
    if (d.ma === 'khong-dong' && ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'].some(co)) loi.ma.push(`${nhan} ${cung} có hoá mà bảo không có gì`);
    const k = chonChuyen(d);
    if (k.length > 3 || k.some((x) => x.chinh.quanHe === 'tam-hop')) loi.chon.push(`${nhan} ${cung}`);
    if (k.length && PHIA[d.ma] < 0 && k[0].hoa !== 'Hóa Kỵ' && k.some((x) => x.hoa === 'Hóa Kỵ')) loi.chon.push(`${nhan} ${cung} đầu ${k[0].hoa}`);
    // hỏi tháng thì lý do phải là tứ hoá của tháng hoặc của năm, hỏi năm thì của năm hoặc của vận: không phải sao gốc
    if (k.some((x) => x.lop === 'goc' || (cap === 'thang' && x.lop === 'dai-van') || (cap === 'nam' && x.lop === 'thang'))) loi.lop.push(`${nhan} ${cung}`);
    if (new Set(k.map((x) => `${x.sao}${x.hoa}${x.lop}`)).size !== k.length) loi.lap.push(`${nhan} ${cung}`);
  }
}
dat('kết luận tốt phải có Lộc và không có Kỵ, kết luận xấu phải có Kỵ, có hoá thì không được bảo là không có gì', loi.ma);
dat('bàn của năm đặt Mệnh ở chi của năm, đủ mười hai cung', loi.ban);
dat('không kể quá ba chuyện, không lấy tam hợp làm lý do, kết luận xấu thì kể Hoá Kỵ trước', loi.chon);
dat('lý do của tháng, của năm là tứ hoá của hạn, không phải tứ hoá gốc', loi.lop);
dat('không kể trùng một hoá hai lần', loi.lap);
const tyLe = Object.entries(dem).map(([k, v]) => [k, v / tong] as const);
dat('tám kết luận đều xảy ra và không cái nào quá 40%', [
  ...(tyLe.length < 8 ? [`chỉ có ${tyLe.length}`] : []), ...tyLe.filter(([, v]) => v > 0.4).map(([k, v]) => `${k} ${v}`),
]);
// Cùng lá số, khác năm thì cách đọc phải đổi
const doi = mau.filter((l) => MUOI_HAI_CUNG.some((c) => docCungTheoLop(dungBanLop(l, 2026), 'nam', c).ma !== docCungTheoLop(dungBanLop(l, 2027), 'nam', c).ma)).length;
dat('đổi năm thì kết luận có đổi, ở mọi lá số', doi === mau.length ? [] : [`${doi}/${mau.length}`]);
console.log(tyLe.map(([k, v]) => `${k} ${(v * 100).toFixed(0)}%`).join(', '));
if (hong) { console.log(`${hong} mục trượt`); process.exit(1); }
console.log('Tất cả đạt');
