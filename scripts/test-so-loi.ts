/**
 * Sổ lỗi của Celes (CELES-127): mỗi lỗi chủ dự án từng chỉ ra phải bị bắt lại, câu đúng phải qua,
 * lời viết sẵn trên nhiều lá số không được mắc lỗi nào trong sổ. Chạy: `npx tsx scripts/test-so-loi.ts`
 */
import { cungLuuDaiVan, lapLaSo, type LaSo } from '@/lib/tuvi/ansao';
import { goiTenThangDo } from '@/lib/rag/focused/nam-tran';
import { noiCanCu } from '@/lib/rag/focused/noi-can-cu';
import { canhSoLoi, chayKeHan } from '@/lib/rag/focused/chay-ke-han';
import { baiGhepSan, dungDeKeHan, type DauVaoKeHan } from '@/lib/rag/focused/ke-han';
import { cacChuyenHoi } from '@/lib/rag/focused/nhieu-chuyen';
import type { NhomChuyen } from '@/lib/tuvi/nghia-sao-hoa';
import { DAU_HIEU_HAN, SO_LOI, suaLoiCu, timLoiCu } from '@/lib/rag/so-loi';

let dat = 0;
const hong: string[] = [];
const kiem = (ten: string, ok: boolean, them = '') => { if (ok) dat += 1; else hong.push(`${ten}${them ? `: ${them}` : ''}`); };

/* ---- 1. Từng mục trong sổ */
for (const l of SO_LOI) {
  kiem(`${l.ma}: có câu sai và câu đúng`, l.sai.length > 0 && l.dung.length > 0);
  for (const s of l.sai) kiem(`${l.ma}: bắt được câu sai`, l.bat(s.van, s.canh ?? {}), s.van);
  for (const d of l.dung) kiem(`${l.ma}: câu đúng phải qua`, !l.bat(d.van, d.canh ?? {}), d.van);
  // Ghi vào sổ mà vẫn gửi đi thì lần sau vẫn mắc: mục nào cũng phải tự sửa được hoặc đòi viết lại
  kiem(`${l.ma}: có cách chặn`, !!l.sua || !!l.vietLai);
  if (l.sua) for (const s of l.sai) if (!l.vietLai) kiem(`${l.ma}: sửa xong thì hết lỗi`, !l.bat(l.sua(s.van, s.canh ?? {}), s.canh ?? {}), l.sua(s.van, s.canh ?? {}));
  if (l.sua) for (const d of l.dung) kiem(`${l.ma}: câu đúng qua bước sửa vẫn nguyên`, suaLoiCu(d.van, d.canh ?? {}) === d.van, suaLoiCu(d.van, d.canh ?? {}));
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
  kiem('nối xong vẫn còn tên sao và có chữ nối', /nên|vì|do/.test(ra), ra);
}
for (const d of DUOI.dung) kiem('câu đã liền thì giữ nguyên từng chữ', noiCanCu(d.van, chuyen) === d.van, noiCanCu(d.van, chuyen));
const MOC = 'Hợp nhất là năm 2032. Cũng năm 2032, Vũ Khúc mang Hóa Kỵ vào cung Tật Ách. Hai chuyện này cùng đến thì thường là năm cưới.';
kiem('mốc mở câu không phải một ý cụt', noiCanCu(MOC, chuyen) === MOC, noiCanCu(MOC, chuyen));
const mo = noiCanCu('Công việc khá hơn; Hữu Bật Hóa Khoa của vận ở cung Quan Lộc của vận cho thấy điều này. Cứ làm đều.', chuyen);
kiem('câu đầu bài vẫn là kết luận', mo.startsWith('Công việc khá hơn.') && mo.endsWith('Cứ làm đều.'), mo);

/* Lưu niên đại vận: đại vận bắt đầu 22 tuổi, mỗi năm đi theo Tử Vi khảo luận dòng 494, 500 */
for (const gioiTinh of ['nam', 'nu'] as const) {
  const la = lapLaSo({ ngay: 29, thang: 7, nam: 2000, gio: 8, gioiTinh });
  const dau = la.cungs.find((c) => c.daiVan && c.daiVan.tuTuoi <= 30 && c.daiVan.denTuoi >= 30)!;
  const t0 = dau.daiVan!.tuTuoi;
  const lech = [0, 1, 2, 3, 4, 5].map((k) => ((cungLuuDaiVan(la, t0 + k)! - dau.chiIndex + 18) % 12) - 6).map((x) => (x === -6 ? 6 : x));
  const chieu = Math.sign(lech[3] - lech[2] || 1);
  kiem(`lưu niên đại vận (${gioiTinh}): năm đầu ở chính cung, năm hai sang cung đối, rồi lùi một, rồi đi tiếp`, lech[0] === 0 && Math.abs(lech[1]) === 6 && lech[3] === 6 && Math.abs(lech[2]) === 5 && Math.abs(lech[4]) === 5 && Math.sign(lech[2]) !== Math.sign(lech[4]), `${lech.join(',')} ${chieu}`);
}

/* ---- 3. Lời viết sẵn trên nhiều lá số */
const LA: LaSo[] = [];
for (let i = 0; i < 40; i += 1) {
  LA.push(lapLaSo({ ngay: 1 + ((i * 7) % 28), thang: 1 + ((i * 5) % 12), nam: 1965 + ((i * 11) % 40), gio: (i * 2) % 24, gioiTinh: i % 2 ? 'nam' : 'nu' }));
}
const CAU = ['chuyện tình cảm năm 2027 của tôi thế nào', 'năm 2027 công việc của tôi thế nào', 'tiền bạc năm 2027 ra sao', 'sức khoẻ năm 2027 thế nào', 'xem tổng quan năm 2027 cho tôi'];
const NHOM: Record<string, NhomChuyen | null> = { [CAU[0]]: 'tinh', [CAU[1]]: 'viec', [CAU[2]]: 'tien', [CAU[3]]: 'khoe', [CAU[4]]: null };
const vao = (laSo: LaSo, cauHoi: string): DauVaoKeHan => ({
  laSo, cauHoi, nhom: NHOM[cauHoi], cap: 'nam', namXem: 2027, cuaSo: [], moc: 'năm 2027', lichSu: [], homNay: '2027-01-01',
  ...(/tổng quan/.test(cauHoi) ? { cacChuyen: cacChuyenHoi(cauHoi) } : {}),
}) as never;

/** In đúng câu bị đổi cho dễ thấy */
const khac = (a: string, b: string) => { const x = new Set(b.split(/(?<=[.!?])\s+/u)); return a.split(/(?<=[.!?])\s+/u).filter((c) => !x.has(c)).join(' / '); };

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
      kiem(`lá ${i}, "${c}": nối căn cứ không đụng lời đã liền`, noiCanCu(bai, de.chuyen) === bai, khac(bai, noiCanCu(bai, de.chuyen)));
    }

  /* ---- 4. Lúc chạy thật */
  const v = vao(LA[0], CAU[4]);
  const de = dungDeKeHan(v)!;
  const canh = canhSoLoi(de, v);
  const dauHieu = de.traLoi.findIndex((d) => DAU_HIEU_HAN.test(d));
  if (dauHieu >= 0) {
    const thieu = de.traLoi.filter((d) => !DAU_HIEU_HAN.test(d)).join('\n');
    kiem('tổng quan thiếu tiểu hạn thì mã đặt lại', !timLoiCu(suaLoiCu(thieu, canh), canh).includes('tong-quan-mot-yeu-to'));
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

  // Hỏi "tháng đó" sau câu chọn tháng tốt nhất: mốc là tháng Celes vừa nói, không phải cả năm
  const MOC_NAM = { loai: 'nam', nam: 2027 };
  const T10 = 'Tháng 10 là tháng tốt nhất. Thái Dương mang Hóa Lộc của tháng 9 âm nằm ở cung Quan Lộc của năm.';
  kiem('"tháng đó" trỏ về tháng vừa nói', goiTenThangDo('vậy tháng đó nên làm gì', MOC_NAM, T10) === 'vậy tháng 10 năm 2027 nên làm gì');
  kiem('kể hai tháng thì không đoán', goiTenThangDo('tháng đó sao', MOC_NAM, 'Tháng 3 tốt, tháng 9 khó.') === 'tháng đó sao');
  const lap = noiCanCu('Năm nay ổn. Hai người dễ cãi nhau vì một người bạn khác giới; Tham Lang Hóa Kỵ của vận chiếu cung Phu Thê.', [{ nhom: 'tinh', sao: 'Tham Lang', hoa: 'Hóa Kỵ', cau: 'Tham Lang mang Hóa Kỵ của vận, chiếu thẳng sang cung Phu Thê, nên một người bạn khác giới làm hai người cãi nhau.' } as never]);
  kiem('nối căn cứ không kể lại chuyện vừa kể', (lap.match(/khác giới/gu) ?? []).length === 1, lap);

  // Model tự nhắc chuyện của tiểu hạn mà không nói vì sao: thay bằng câu đủ, không để hai câu cùng ý
  const TIEU = 'Tiểu hạn năm 2027 đi vào cung Tử Tức gốc, nên nếu bạn có con thì bạn còn bận tâm về chuyện con cái, giờ làm phải xếp theo con.';
  const TIEU_CHA = 'Tiểu hạn năm 2027 đi vào cung Phụ Mẫu gốc, nên bạn còn bận tâm về chuyện với cha mẹ, cấp trên, lịch làm việc nên chừa chỗ cho việc nhà.';
  const canhNam = (d: string[]) => ({ nam: 2027, coHan: true, dauHieu: d });
  const con = suaLoiCu('Năm 2027 việc đến chậm. Bạn nên tính sẵn tiền cho vài tháng; nếu có con thì chuyện con cái cũng sẽ làm bạn phân tâm khi tìm việc.', canhNam([TIEU]));
  kiem('chuyện con cái chỉ nói một lần', (con.match(/con cái/gu) ?? []).length === 1 && con.includes('tính sẵn tiền cho vài tháng.'), con);
  const cha = suaLoiCu('Năm 2027 chưa nên mở quán. Năm này bạn còn vướng chuyện với cha mẹ hoặc cấp trên, nên khó dồn toàn tâm. Nên thử mô hình nhỏ trước.', canhNam([TIEU_CHA]));
  kiem('chuyện cha mẹ chỉ nói một lần', (cha.match(/cha mẹ/gu) ?? []).length === 1 && cha.includes('mô hình nhỏ'), cha);
  const vk = suaLoiCu('Năm 2027 việc đến chậm. Nếu bạn có con, Vũ Khúc Hóa Khoa cho thấy con biết giữ lời.', canhNam([TIEU, 'Cung Tử Tức được Vũ Khúc mang Hóa Khoa của vận chiếu sang, nên con biết giữ lời.']));
  kiem('sao đã kể thì không kể lại', (vk.match(/Vũ Khúc/gu) ?? []).length === 1 && vk.includes('iểu hạn'), vk);

  if (hong.length) {
    console.log(`HỎNG ${hong.length}, đạt ${dat}`, JSON.stringify(dem));
    hong.slice(0, 12).forEach((h) => console.log(`- ${h}`));
    process.exit(1);
  }
  console.log(`ĐẠT ${dat}/${dat}`);
}
void chay();
