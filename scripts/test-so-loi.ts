/**
 * Sổ lỗi của Celes (CELES-127): mỗi lỗi chủ dự án từng chỉ ra phải bị bắt lại, câu đúng phải qua,
 * lời viết sẵn trên nhiều lá số không được mắc lỗi nào trong sổ. Chạy: `npx tsx scripts/test-so-loi.ts`
 */
import { lapLaSo, type LaSo } from '@/lib/tuvi/ansao';
import { noiCanCu } from '@/lib/rag/focused/noi-can-cu';
import { canhSoLoi, chayKeHan, vaTongQuan } from '@/lib/rag/focused/chay-ke-han';
import { baiGhepSan, dungDeKeHan, type DauVaoKeHan } from '@/lib/rag/focused/ke-han';
import { cacChuyenHoi } from '@/lib/rag/focused/nhieu-chuyen';
import { SO_LOI, timLoiCu } from '@/lib/rag/so-loi';

let dat = 0;
const hong: string[] = [];
const kiem = (ten: string, ok: boolean, them = '') => { if (ok) dat += 1; else hong.push(`${ten}${them ? `: ${them}` : ''}`); };

/* ---- 1. Từng mục trong sổ */
for (const l of SO_LOI) {
  kiem(`${l.ma}: có câu sai và câu đúng`, l.sai.length > 0 && l.dung.length > 0);
  for (const s of l.sai) kiem(`${l.ma}: bắt được câu sai`, l.bat(s.van, s.canh ?? {}), s.van);
  for (const d of l.dung) kiem(`${l.ma}: câu đúng phải qua`, !l.bat(d.van, d.canh ?? {}), d.van);
}
kiem('mã lỗi không trùng', new Set(SO_LOI.map((l) => l.ma)).size === SO_LOI.length);

/* ---- 2. Căn cứ dán đuôi thì mã nối lại thành câu liền */
const chuyen = [
  { sao: 'Tham Lang', hoa: 'Hóa Lộc', nhom: 'tien' as const, cau: 'Tham Lang mang Hóa Lộc của vận chiếu sang cung Tài Bạch. Đây là sao của tiền tới bất ngờ, nên có khoản ngoài lương.' },
  { sao: 'Hữu Bật', hoa: 'Hóa Khoa', nhom: 'viec' as const, cau: 'Hữu Bật mang Hóa Khoa của vận rơi đúng vào cung Quan Lộc, nên có người chỉ cho.' },
];
const DUOI = SO_LOI.find((l) => l.ma === 'can-cu-dan-duoi')!;
for (const s of DUOI.sai) {
  const ra = noiCanCu(s.van, chuyen);
  kiem('nối xong không còn đuôi cụt', !DUOI.bat(ra, {}), ra);
  kiem('nối xong vẫn còn tên sao và có chữ "nên" hoặc "vì"', /nên|vì/.test(ra), ra);
}
for (const d of DUOI.dung) kiem('câu đã liền thì giữ nguyên từng chữ', noiCanCu(d.van, chuyen) === d.van, noiCanCu(d.van, chuyen));
const MOC = 'Hợp nhất là năm 2032. Cũng năm 2032, Vũ Khúc mang Hóa Kỵ vào cung Tật Ách. Hai chuyện này cùng đến thì thường là năm cưới.';
kiem('mốc mở câu không phải một ý cụt', noiCanCu(MOC, chuyen) === MOC, noiCanCu(MOC, chuyen));
const mo = noiCanCu('Công việc khá hơn; Hữu Bật Hóa Khoa của vận ở cung Quan Lộc của vận cho thấy điều này. Cứ làm đều.', chuyen);
kiem('câu đầu bài vẫn là kết luận', mo.startsWith('Công việc khá hơn.') && mo.endsWith('Cứ làm đều.'), mo);

/* ---- 3. Lời viết sẵn trên nhiều lá số */
const LA: LaSo[] = [];
for (let i = 0; i < 40; i += 1) {
  LA.push(lapLaSo({ ngay: 1 + ((i * 7) % 28), thang: 1 + ((i * 5) % 12), nam: 1965 + ((i * 11) % 40), gio: (i * 2) % 24, gioiTinh: i % 2 ? 'nam' : 'nu' }));
}
const CAU = ['chuyện tình cảm năm 2027 của tôi thế nào', 'năm 2027 công việc của tôi thế nào', 'tiền bạc năm 2027 ra sao', 'sức khoẻ năm 2027 thế nào', 'xem tổng quan năm 2027 cho tôi'];
const vao = (laSo: LaSo, cauHoi: string): DauVaoKeHan => ({
  laSo, cauHoi, cap: 'nam', namXem: 2027, cuaSo: [], moc: 'Năm 2027', lichSu: [], homNay: '2027-01-01',
  ...(/tổng quan/.test(cauHoi) ? { cacChuyen: cacChuyenHoi(cauHoi) } : {}),
}) as never;

async function chay() {
  const dem: Record<string, number> = {};
  for (const [i, laSo] of LA.entries())
    for (const c of CAU) {
      const v = vao(laSo, c);
      const de = dungDeKeHan(v);
      kiem(`lá ${i}, "${c}": có đề`, !!de);
      if (!de) continue;
      const bai = baiGhepSan(de);
      const cu = timLoiCu(bai, canhSoLoi(de, v));
      cu.forEach((m) => (dem[m] = (dem[m] ?? 0) + 1));
      kiem(`lá ${i}, "${c}": lời viết sẵn không mắc lỗi cũ`, !cu.length, `${cu.join(',')} | ${bai.slice(0, 420)}`);
      kiem(`lá ${i}, "${c}": nối căn cứ không đụng lời đã liền`, noiCanCu(bai, de.chuyen) === bai);
    }

  /* ---- 4. Lúc chạy thật */
  const v = vao(LA[0], CAU[4]);
  const de = dungDeKeHan(v)!;
  const canh = canhSoLoi(de, v);
  const dauHieu = de.traLoi.findIndex((d) => /tiểu hạn|lưu niên|Lưu \p{Lu}/iu.test(d));
  if (dauHieu >= 0) {
    const thieu = de.traLoi.filter((d) => !/tiểu hạn|lưu niên|Lưu \p{Lu}/iu.test(d)).join('\n');
    kiem('tổng quan thiếu tiểu hạn thì mã đặt lại', !timLoiCu(vaTongQuan(thieu, de, canh), canh).includes('tong-quan-mot-yeu-to'));
  }
  const chung = 'Năm 2027 mọi chuyện của bạn đều ổn, cứ làm tốt phần của mình rồi sẽ thấy nhẹ hơn nhiều, không có gì phải lo cả.';
  const tot = baiGhepSan(de);
  const nhac: string[] = [];
  const gia = (ds: string[]) => (async (g: { user: string }) => { nhac.push(g.user); return { text: ds.shift()!, provider: 'x', model: 'x', tokensIn: 1, tokensOut: 1 }; }) as never;
  const chayGia = (ds: string[]) => chayKeHan({ dauVao: v, mucAnToan: 'NORMAL' as never, namNay: 2027, maCanCu: () => [], goi: gia(ds) });
  const a = await chayGia([chung, tot]);
  kiem('mắc lỗi cũ thì viết lại một lần', a!.vet.lanGoi === 2 && !a!.vet.loiCu, JSON.stringify(a!.vet.loiCu));
  kiem('lần viết lại có nói rõ lỗi gì', nhac[1].includes('Bản vừa viết bị lỗi') && !nhac[0].includes('Bản vừa viết bị lỗi'));
  const b = await chayGia([chung, chung]);
  kiem('vẫn mắc thì vẫn trả lời, ghi mã lỗi', b!.van.length > 60 && !b!.vet.ghepSan && !!b!.vet.loiCu?.length);

  if (hong.length) {
    console.log(`HỎNG ${hong.length}, đạt ${dat}`, JSON.stringify(dem));
    hong.slice(0, 12).forEach((h) => console.log(`- ${h}`));
    process.exit(1);
  }
  console.log(`ĐẠT ${dat}/${dat}`);
}
void chay();
