/**
 * Hỏi chung "năm nay / tháng này / mười năm tới tôi thế nào" đọc cung hạn của đúng quãng ấy (CELES-102).
 * Chạy: npx tsx scripts/test-cung-han.ts (offline, không gọi model)
 */
import { lapLaSo } from '../lib/tuvi/ansao';
import { lopHan } from '../lib/tuvi/tu-hoa-han';
import { tinhNghiengVe, type NghiengVe } from '../lib/rag/nghieng-ve';
import { xetCungHan } from '../lib/rag/cung-han';
import { khoiKetLuanChat } from '../lib/rag/focused/loi-dan-chat';

let dat = 0; const truot: string[] = [];
const ok = (dk: unknown, ten: string) => { if (dk) dat++; else truot.push(ten); };

const NAM = ['ban-menh', 'dai-van', 'luu-nien'] as const;
const THANG = [...NAM, 'nguyet-han'] as const;
const DAI = ['ban-menh', 'dai-van'] as const;
type Lop = Parameters<typeof tinhNghiengVe>[0]['lopHan'];
type LaSo = ReturnType<typeof lapLaSo>;

const las: LaSo[] = [];
for (const gioiTinh of ['nam', 'nu'] as const)
  for (let nam = 1984; nam < 1996; nam++) las.push(lapLaSo({ ngay: 5 + (nam % 20), thang: 1 + (nam % 12), nam, gio: (nam * 5) % 24, gioiTinh }));

const doc = (laSo: LaSo, lop: readonly string[], namXem: number, them: object = {}): NghiengVe =>
  tinhNghiengVe({ laSo, chuDe: 'tong-quan', lopHan: [...lop] as Lop, namXem, thangXem: 3, focused: true, lopHanMoi: true, hoiChung: true, ...them })!;

for (const laSo of las) {
  const la = `${laSo.thongTin.gioiTinh} ${laSo.thongTin.amLich.nam}`;
  for (const nam of [2026, 2027, 2031]) {
    const lh = lopHan(laSo, nam, 3);

    // 1. Cung đang đọc là cung hạn của đúng quãng hỏi
    const n = doc(laSo, NAM, nam);
    ok(n.cung === laSo.cungs[lh.tieuHan].tenCung, `${la} ${nam}: hỏi năm phải đọc cung tiểu hạn`);
    const t = doc(laSo, THANG, nam);
    ok(lh.nguyetHan === null || t.cung === laSo.cungs[lh.nguyetHan].tenCung, `${la} ${nam}: hỏi tháng phải đọc cung nguyệt hạn`);
    const d = doc(laSo, DAI, nam);
    ok(lh.daiVan === null || d.cung === laSo.cungs[lh.daiVan].tenCung, `${la} ${nam}: hỏi mười năm phải đọc cung đại vận`);

    // 2. Dấu hiệu năm nào cũng gặp cung tiểu hạn thì không được tính cho riêng năm này
    const ten = n.dauMoc.filter((x) => !x.boSao).map((x) => x.ten);
    if (laSo.thongTin.gioiTinh === 'nam') {
      ok(!ten.includes('Lưu Thiên Hư'), `${la} ${nam}: Lưu Thiên Hư năm nào cũng gặp hạn của nam`);
      ok(!n.dauMoc.some((x) => !x.boSao && x.ten === 'Lưu Thiên Mã' && !x.toaThu), `${la} ${nam}: Lưu Thiên Mã chiếu năm nào cũng có`);
    }

    // 3. Hỏi riêng một việc thì cung đọc không đổi, và không bị bỏ dấu hiệu nào
    const viec = tinhNghiengVe({ laSo, chuDe: 'su-nghiep', lopHan: [...NAM] as Lop, namXem: nam, thangXem: 3, focused: true, lopHanMoi: true })!;
    ok(viec.cung === 'Quan Lộc' && !viec.hoiChung, `${la} ${nam}: hỏi công việc vẫn đọc Quan Lộc`);

    // 4. Đường bài luận dài (không phải ô chat) không nhận dấu cung hạn: nhận là phải viết lại mọi bài
    const bai = tinhNghiengVe({ laSo, chuDe: 'su-nghiep', lopHan: [...NAM] as Lop, namXem: nam, thangXem: 3, lopHanMoi: true });
    ok(!bai?.dauMoc.some((x) => x.cungHan), `${la} ${nam}: bài luận dài không được có dấu cung hạn`);

    // 5. Hai hạn vào một cung thì gộp một dòng, không cộng hai lần
    const gop = xetCungHan({ laSo, nguyetHan: lh.tieuHan, tieuHan: lh.tieuHan, daiVan: lh.tieuHan, namXem: nam });
    ok(gop.length === 1 && gop[0].vai.length === 3, `${la} ${nam}: ba hạn một cung phải gộp`);

    // 6. Chữ đưa cho model: nói mọi việc, nêu hạn vào cung nào, không viết "tháng này" cho tháng khác
    for (const [cap, x] of [['năm', n], ['tháng', t], ['mười năm', d]] as const) {
      const chu = khoiKetLuanChat(x);
      ok(/Đang đọc: .*mọi việc nói chung/.test(chu), `${la} ${nam} ${cap}: phải nói về mọi việc`);
      ok(chu.includes(`cung ${x.cung}, nên chuyện nổi lên nhất trong`), `${la} ${nam} ${cap}: thiếu câu chuyện nổi lên`);
      ok(!/tháng này|mười năm này được|undefined|null/.test(chu), `${la} ${nam} ${cap}: chữ chỉ quãng sai`);
      ok(!/\b(cỗ xe|lực cản|thế nền)\b/.test(chu), `${la} ${nam} ${cap}: lộ chữ thiết kế`);
    }
  }
}

// 7. Căn cứ hình học của mục 2: tính trên đủ 12 năm, không dựa vào lời ghi chú
for (const laSo of las) {
  let hu = 0, ma = 0;
  for (let nam = 2026; nam < 2038; nam++) {
    const b = lopHan(laSo, nam);
    const cach = (ten: string) => (b.luuTinh.find((s) => s.ten === ten)!.chiIndex - b.tieuHan + 12) % 12;
    if ([0, 4, 6, 8].includes(cach('Lưu Thiên Hư'))) hu++;
    if ([0, 4, 6, 8].includes(cach('Lưu Thiên Mã'))) ma++;
  }
  if (laSo.thongTin.gioiTinh === 'nam') ok(hu === 12 && ma === 12, `hình học nam ${laSo.thongTin.amLich.nam}: ${hu} ${ma}`);
  else ok(ma < 12, `hình học nữ ${laSo.thongTin.amLich.nam}: Mã không được cố định`);
}

console.log(`${dat}/${dat + truot.length} đạt`);
if (truot.length) { console.error([...new Set(truot)].slice(0, 12).join('\n')); process.exit(1); }
