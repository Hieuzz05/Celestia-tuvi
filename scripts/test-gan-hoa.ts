/**
 * Bộ kiểm tứ hoá phải đọc đúng câu tự nhiên (CELES-102, 27/12). Đo 26/12: "sao A ở cung X có Hóa Lộc gốc, còn sao B
 * ở cung Y có Hóa Quyền gốc" bị chặn 678/678 lần dù đúng cả hai vế, nên câu "Năm nay của tôi thế nào?" mất trắng.
 * Bài này dựng câu ĐÚNG theo nhiều khuôn từ một bảng hoá thật: không câu nào được bị chặn; rồi đổi cung, đổi sao: câu
 * SAI nào cũng phải bị bắt. Chạy: npx tsx scripts/test-gan-hoa.ts
 */
import { cacLoiHoaLopHan, suaLopHoa, type BangHoaLoi } from '../lib/rag/kiem-lop-han';
import { chonBoiCanh, saoChinhTheoCung } from '../lib/rag/boi-canh-la-so';
import { lapKeHoach } from '../lib/rag/planner';
import { lapLaSo } from '../lib/tuvi/ansao';
import { tuHoaGoc } from '../lib/tuvi/tu-hoa-han';

const CHI: Record<string, number> = {
  'Huynh Đệ': 0, 'Mệnh': 1, 'Phụ Mẫu': 2, 'Phúc Đức': 3, 'Điền Trạch': 4, 'Quan Lộc': 5, 'Nô Bộc': 6, 'Thiên Di': 7,
  'Tật Ách': 8, 'Tài Bạch': 9, 'Tử Tức': 10, 'Phu Thê': 11,
};
const CUNG = Object.keys(CHI);
type Hoa = { hoa: string; sao: string; cung: string; lop: 'goc' | 'nam' | 'dai-van'; ma: string };
/** Bảng hoá của một lá thật (nữ, 7/11/1987, giờ Dậu), năm 2026, đại vận 33–42. */
const HOA: Hoa[] = ([
  ['Hóa Lộc', 'Thái Âm', 'Tật Ách', 'goc', 'F013'], ['Hóa Quyền', 'Thiên Đồng', 'Điền Trạch', 'goc', 'F013'],
  ['Hóa Khoa', 'Thiên Cơ', 'Tật Ách', 'goc', 'F013'], ['Hóa Kỵ', 'Cự Môn', 'Tử Tức', 'goc', 'F013'],
  ['Hóa Lộc', 'Thiên Đồng', 'Điền Trạch', 'nam', 'F015'], ['Hóa Quyền', 'Thiên Cơ', 'Tật Ách', 'nam', 'F015'],
  ['Hóa Khoa', 'Văn Xương', 'Mệnh', 'nam', 'F015'], ['Hóa Kỵ', 'Liêm Trinh', 'Mệnh', 'nam', 'F015'],
  ['Hóa Lộc', 'Liêm Trinh', 'Mệnh', 'dai-van', 'F016'], ['Hóa Quyền', 'Phá Quân', 'Quan Lộc', 'dai-van', 'F016'],
  ['Hóa Khoa', 'Vũ Khúc', 'Quan Lộc', 'dai-van', 'F016'], ['Hóa Kỵ', 'Thái Dương', 'Nô Bộc', 'dai-van', 'F016'],
] as const).map(([hoa, sao, cung, lop, ma]) => ({ hoa, sao, cung, lop, ma }));
const BANG: BangHoaLoi = {
  nam: [2026], cuaSo: {}, cungChi: CHI,
  hoa: HOA.map((h) => ({
    hoa: h.hoa, sao: h.sao, tenCung: h.cung, nguon: h.lop, ma: h.ma, nam: 2026, cuaSo: [], chiIndex: CHI[h.cung],
    ...(h.lop === 'dai-van' ? { tuoi: '33-42' } : {}),
  })) as unknown as BangHoaLoi['hoa'],
};
/** Sao không nhận hoá, có cung riêng trong câu: cả sao lưu của năm và Triệt. */
const SAO_KHAC: [string, string][] = [
  ['Lộc Tồn', 'Quan Lộc'], ['Lưu Lộc Tồn', 'Quan Lộc'], ['Kình Dương', 'Nô Bộc'], ['Địa Không', 'Tử Tức'],
  ['Lưu Kình Dương', 'Thiên Di'], ['Tả Phù', 'Tài Bạch'], ['Triệt', 'Tử Tức'], ['Thất Sát', 'Phu Thê'],
];
const LOP = {
  goc: ['gốc'], nam: ['của năm 2026', 'năm 2026', 'năm nay'], 'dai-van': ['của đại vận 33–42 tuổi', 'đại vận', 'của đại vận'],
};
const MOT_HOA: Record<string, (a: Hoa, la: string) => string> = {
  'sao ở cung có hoá': (a, la) => `${a.sao} ở cung ${a.cung} có ${a.hoa} ${la} nên việc này dễ có kết quả.`,
  'hoá vào sao ở cung': (a, la) => `${a.hoa} ${la} vào ${a.sao} ở cung ${a.cung} làm việc này dễ vướng.`,
  'cung có sao mang hoá': (a, la) => `Cung ${a.cung} có ${a.sao} mang ${a.hoa} ${la}, nên cần để ý.`,
  'ở cung, sao nhận hoá': (a, la) => `Ở cung ${a.cung}, ${a.sao} nhận ${a.hoa} ${la}.`,
  'sao có hoá, ở cung': (a, la) => `${a.sao} có ${a.hoa} ${la}, ở cung ${a.cung}, cho thấy việc dễ chậm.`,
};
const HAI_HOA: Record<string, (a: Hoa, la: string, b: Hoa, lb: string) => string> = {
  'hai vế "còn"': (a, la, b, lb) => `${a.sao} ở cung ${a.cung} có ${a.hoa} ${la}, còn ${b.sao} ở cung ${b.cung} có ${b.hoa} ${lb}.`,
  'hai vế phẩy': (a, la, b, lb) => `${a.sao} ở cung ${a.cung} có ${a.hoa} ${la}, ${b.sao} ở cung ${b.cung} có ${b.hoa} ${lb}, nên hai việc kéo nhau.`,
  'hai hoá vào hai sao': (a, la, b, lb) => `${a.hoa} ${la} vào ${a.sao} ở cung ${a.cung}, nhưng ${b.hoa} ${lb} vào ${b.sao} ở cung ${b.cung}.`,
  'hai sao, không cung': (a, la, b, lb) => `${a.sao} có ${a.hoa} ${la} và ${b.sao} có ${b.hoa} ${lb}, nên vừa có việc vừa có vướng.`,
  'dù … vẫn': (a, la, b, lb) => `Dù ${a.sao} ở cung ${a.cung} có ${a.hoa} ${la}, ${b.hoa} ${lb} vào ${b.sao} vẫn kéo chậm.`,
};
const HOA_VA_SAO: Record<string, (a: Hoa, la: string, k: string, ck: string) => string> = {
  'và sao khác ở cung khác': (a, la, k, ck) => `${a.hoa} ${la} vào ${a.sao} ở cung ${a.cung} và ${k} ở cung ${ck} giúp công việc vẫn có đường tiến.`,
  'sao khác đứng trước': (a, la, k, ck) => `${k} ở cung ${ck} và ${a.sao} ở cung ${a.cung} có ${a.hoa} ${la} đều có mặt.`,
  'nhưng sao khác': (a, la, k, ck) => `${a.sao} ở cung ${a.cung} có ${a.hoa} ${la}, nhưng ${k} ở cung ${ck} làm việc khó trọn.`,
  'sao khác, còn hoá': (a, la, k, ck) => `${k} đứng ở cung ${ck}, còn ${a.hoa} ${la} vào ${a.sao} ở cung ${a.cung}.`,
  'hai cung hai sao': (a, la, k, ck) => `Cung ${ck} có ${k}, cung ${a.cung} có ${a.sao} mang ${a.hoa} ${la}.`,
  'hoá không nêu cung': (a, la, k, ck) => `${a.hoa} ${la} vào ${a.sao}, còn ${k} ở cung ${ck} thì ngược lại.`,
};

let so = 0;
const hong: string[] = [];
const kiem = (cau: string, phaiBat: boolean, khuon: string) => {
  so += 1;
  if (cacLoiHoaLopHan(cau, BANG).length > 0 !== phaiBat) hong.push(`${phaiBat ? 'BỎ LỌT câu sai' : 'BẮT OAN câu đúng'} [${khuon}]: ${cau}`);
};

// CELES-104: vế sau "nhận thêm" không nhắc lại sao, vẫn phải đọc ra đúng sao và đúng lớp của vế ấy.
for (const goc of HOA.filter((h) => h.lop === 'goc')) for (const lop of ['nam', 'dai-van'] as const) for (const hoa of ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ']) {
  const dung = HOA.some((h) => h.lop === lop && h.sao === goc.sao && h.hoa === hoa);
  for (const khi of lop === 'nam' ? ['năm này', 'năm nay', 'năm 2026'] : ['mười năm này', 'đại vận này']) {
    for (const cau of [
      `${goc.sao} vốn có ${goc.hoa} gốc, ${khi} nhận thêm ${hoa}: việc đổi khác.`,
      `${goc.sao} ở cung ${goc.cung} vốn mang ${goc.hoa} gốc, ${khi} có thêm ${hoa} nên việc đổi khác.`,
    ]) kiem(cau, !dung, `nhận thêm (${lop})`);
  }
}

for (const a of HOA) for (const la of LOP[a.lop]) {
  for (const [k, f] of Object.entries(MOT_HOA)) kiem(f(a, la), false, k);
  for (const b of HOA) if (b.sao !== a.sao) for (const lb of LOP[b.lop]) for (const [k, f] of Object.entries(HAI_HOA)) kiem(f(a, la, b, lb), false, k);
  for (const [s, c] of SAO_KHAC) for (const [k, f] of Object.entries(HOA_VA_SAO)) kiem(f(a, la, s, c), false, k);

  // Đổi cung, rồi đổi sao (sao không nhận đúng hoá đó ở lớp đó): câu nào cũng phải bị bắt.
  const saiCung = { ...a, cung: CUNG[(CUNG.indexOf(a.cung) + 5) % 12] };
  const khac = HOA.find((x) => x.sao !== a.sao && !HOA.some((y) => y.sao === x.sao && y.hoa === a.hoa && y.lop === a.lop))!;
  const saiSao = { ...a, sao: khac.sao, cung: khac.cung };
  for (const [k, f] of Object.entries(MOT_HOA)) { kiem(f(saiCung, la), true, k); kiem(f(saiSao, la), true, k); }
  for (const b of HOA) if (b.sao !== a.sao && b.sao !== khac.sao) for (const [k, f] of Object.entries(HAI_HOA)) {
    const lb = LOP[b.lop][0];
    if (f(saiCung, la, b, lb).includes(saiCung.cung)) { kiem(f(saiCung, la, b, lb), true, `${k}, vế đầu sai cung`); }
    if (k !== 'hai sao, không cung' && k !== 'dù … vẫn') kiem(f(b, lb, saiCung, la), true, `${k}, vế sau sai cung`);
    kiem(f(saiSao, la, b, lb), true, `${k}, vế đầu sai sao`);
    kiem(f(b, lb, saiSao, la), true, `${k}, vế sau sai sao`);
  }
  for (const [s, c] of SAO_KHAC) for (const [k, f] of Object.entries(HOA_VA_SAO)) {
    if (c !== saiCung.cung && k !== 'hoá không nêu cung') kiem(f(saiCung, la, s, c), true, k);
    kiem(f(saiSao, la, s, c), true, k);
  }
}

// Hai câu thật đã làm mất câu trả lời khi đo 26/12.
kiem('Hóa Lộc của năm 2026 vào Thiên Đồng ở cung Điền Trạch và Lưu Lộc Tồn ở cung Quan Lộc giúp công việc vẫn có đường tiến.', false, 'câu thật');
kiem('Dù Thái Âm ở cung Tật Ách có Hóa Lộc gốc, Hóa Quyền gốc vào Thiên Đồng ở cung Điền Trạch vẫn giữ được việc.', false, 'câu thật');

// Đúng hoá, đúng sao, ghi nhầm lớp (đo 27/12): mã ghi lại lớp đúng; câu sai sao, sai cung thì giữ nguyên cho bộ kiểm chặn.
for (const a of HOA) for (const [lop, ds] of Object.entries(LOP)) if (lop !== a.lop) for (const la of ds) {
  for (const [k, f] of Object.entries(MOT_HOA)) {
    const cu = f(a, la);
    const moi = suaLopHoa(cu, BANG);
    so += 1;
    if (!cacLoiHoaLopHan(cu, BANG).length) hong.push(`BỎ LỌT câu sai lớp [${k}]: ${cu}`);
    else if (cacLoiHoaLopHan(moi, BANG).length || !moi.includes(a.sao) || !moi.includes(a.cung) || moi.includes(la)) hong.push(`KHÔNG SỬA được lớp [${k}]: ${cu} → ${moi}`);
    const saiCung = { ...a, cung: CUNG[(CUNG.indexOf(a.cung) + 5) % 12] };
    if (suaLopHoa(f(saiCung, la), BANG) !== f(saiCung, la)) hong.push(`SỬA NHẦM câu sai cung [${k}]: ${f(saiCung, la)}`);
  }
}
const nguyen = (cau: string, mong = cau) => { so += 1; const ra = suaLopHoa(cau, BANG); if (ra !== mong) hong.push(`SỬA LỚP ra khác mong đợi [câu lẻ]: ${ra}`); };
nguyen('Đại vận 33–42 tuổi có Thiên Đồng hãm địa tại cung Điền Trạch và Hóa Quyền đại vận vào Thiên Đồng, nên chuyện nhà cửa dễ đổi ý.',
  'Đại vận 33–42 tuổi có Thiên Đồng hãm địa tại cung Điền Trạch và Hóa Quyền gốc vào Thiên Đồng, nên chuyện nhà cửa dễ đổi ý.');
nguyen('Câu này đúng. Lưu Hóa Kỵ vào Thái Dương ở cung Nô Bộc. Câu sau vẫn đúng.', 'Câu này đúng. Hóa Kỵ đại vận vào Thái Dương ở cung Nô Bộc. Câu sau vẫn đúng.');
nguyen('Hóa Kỵ gốc vào Liêm Trinh ở cung Mệnh khiến bạn cả đời hay lo.'); // nói cả đời: không hạ xuống hoá một năm
nguyen('Hóa Quyền đại vận vào Thái Dương ở cung Nô Bộc giúp bạn có người nể.'); // Thái Dương không hề có Hóa Quyền
nguyen('Hóa Kỵ đại vận vào Thái Dương ở cung Nô Bộc, bạn bè dễ hiểu lầm.');

// Lượt đọc trải qua hai đại vận, hai năm (đo 27/12: "con cái có hiếu không" mất trắng vì bài viết "Hóa Kỵ đại vận" mà
// không ghi khoảng tuổi): bảng chỉ có một thời điểm cho cặp hoá + sao thì mã ghi vào, có hai thì để bộ kiểm chặn.
const hoaHan = (hoa: string, sao: string, cung: string, nguon: Hoa['lop'], nam: number, tuoi?: string) =>
  ({ hoa, sao, tenCung: cung, nguon, ma: `F${nam}`, nam, cuaSo: [], chiIndex: CHI[cung], ...(tuoi ? { tuoi } : {}) });
const HAI_VAN = {
  nam: [2026, 2036], cuaSo: {}, cungChi: CHI,
  hoa: [
    ...BANG.hoa.filter((x) => x.nguon !== 'goc'),
    ...[2026, 2036].flatMap((n) => HOA.filter((x) => x.lop === 'goc').map((x) => hoaHan(x.hoa, x.sao, x.cung, 'goc', n))),
    hoaHan('Hóa Kỵ', 'Thiên Cơ', 'Tật Ách', 'dai-van', 2036, '43-52'), hoaHan('Hóa Lộc', 'Tham Lang', 'Phu Thê', 'dai-van', 2036, '43-52'),
    hoaHan('Hóa Kỵ', 'Liêm Trinh', 'Mệnh', 'nam', 2036), hoaHan('Hóa Lộc', 'Thái Dương', 'Nô Bộc', 'nam', 2036),
  ],
} as unknown as BangHoaLoi;
const haiVan = (cau: string, mong: string, sach = true) => {
  so += 1;
  const ra = suaLopHoa(cau, HAI_VAN);
  if (ra !== mong) hong.push(`GHI THỜI ĐIỂM ra khác mong đợi [hai vận]: ${ra}`);
  if (!cacLoiHoaLopHan(cau, HAI_VAN).length && ra !== cau) hong.push(`SỬA câu vốn đúng [hai vận]: ${cau}`);
  if (!!cacLoiHoaLopHan(ra, HAI_VAN).length === sach) hong.push(`Sau khi ghi thời điểm vẫn ${sach ? 'bị chặn' : 'lọt'} [hai vận]: ${ra}`);
};
haiVan('Hóa Kỵ đại vận vào Thái Dương ở cung Nô Bộc chiếu vào chuyện con cái.', 'Hóa Kỵ đại vận 33–42 tuổi vào Thái Dương ở cung Nô Bộc chiếu vào chuyện con cái.');
haiVan('Về sau, Tham Lang ở cung Phu Thê có Hóa Lộc của đại vận nên nhẹ hơn.', 'Về sau, Tham Lang ở cung Phu Thê có Hóa Lộc đại vận 43–52 tuổi nên nhẹ hơn.');
haiVan('Lưu Hóa Quyền vào Thiên Cơ ở cung Tật Ách giúp bạn đỡ mệt.', 'Lưu Hóa Quyền năm 2026 vào Thiên Cơ ở cung Tật Ách giúp bạn đỡ mệt.');
haiVan('Đại vận 33–42 tuổi có Hóa Kỵ đại vận vào Thái Dương ở cung Nô Bộc.', 'Đại vận 33–42 tuổi có Hóa Kỵ đại vận vào Thái Dương ở cung Nô Bộc.');
haiVan('Cự Môn ở cung Tử Tức có Hóa Kỵ gốc nên con cái hay cãi lời.', 'Cự Môn ở cung Tử Tức có Hóa Kỵ gốc nên con cái hay cãi lời.');
// Khoảng năm của cả đại vận (đo 27/12, câu "con cái có hiếu không" mất trắng lần hai): câu đúng nhắc "2019 đến 2028"
// không được bị chặn, câu nhầm lớp thì mã sửa được, câu gán hoá sang đại vận khác vẫn bị bắt.
const QUANG = 'Trong đại vận 33–42 tuổi, từ năm âm 2019 đến hết 2028, ';
haiVan(QUANG + 'Hóa Kỵ đại vận vào Thái Dương ở cung Nô Bộc nên bạn bè dễ xa.', QUANG + 'Hóa Kỵ đại vận vào Thái Dương ở cung Nô Bộc nên bạn bè dễ xa.');
haiVan(QUANG + 'Thiên Đồng ở cung Điền Trạch có Hóa Quyền gốc nên bạn tự quyết được.', QUANG + 'Thiên Đồng ở cung Điền Trạch có Hóa Quyền gốc nên bạn tự quyết được.');
haiVan(QUANG + 'Thiên Đồng hãm địa ở cung Điền Trạch và có Hóa Quyền đại vận vào Thiên Đồng, nên việc nhà phải lo nhiều.',
  QUANG + 'Thiên Đồng hãm địa ở cung Điền Trạch và có Hóa Quyền gốc vào Thiên Đồng, nên việc nhà phải lo nhiều.');
haiVan('Từ 2029 đến 2038, Hóa Kỵ đại vận vào Thái Dương ở cung Nô Bộc nên bạn bè dễ xa.', 'Từ 2029 đến 2038, Hóa Kỵ đại vận vào Thái Dương ở cung Nô Bộc nên bạn bè dễ xa.', false);
haiVan('Trong hai năm 2026 và 2036, Cự Môn ở cung Tử Tức có Hóa Kỵ gốc nên con cái hay cãi lời.', 'Trong hai năm 2026 và 2036, Cự Môn ở cung Tử Tức có Hóa Kỵ gốc nên con cái hay cãi lời.');
haiVan('Trong hai năm 2026 và 2036, Hóa Kỵ đại vận vào Thái Dương ở cung Nô Bộc nên bạn bè dễ xa.', 'Trong hai năm 2026 và 2036, Hóa Kỵ đại vận vào Thái Dương ở cung Nô Bộc nên bạn bè dễ xa.', false);

// Gốc của lỗi ấy: dữ kiện in rời "Đại vận 33–42 tuổi đóng tại cung Điền Trạch có Thiên Đồng (hãm địa); Hóa Quyền".
// Hỏi Celes phải in hoá gốc liền với sao nhận nó; bài dài giữ nguyên chữ cũ.
for (const [ngay, thang, nam, gio, gioiTinh] of [[7, 11, 1987, 18, 'nu'], [30, 1, 1999, 2, 'nam'], [19, 6, 1979, 11, 'nam'], [12, 4, 1994, 7, 'nu']] as const) {
  const laSo = lapLaSo({ ngay, thang, nam, gio, gioiTinh });
  const keHoach = lapKeHoach({ cauHoi: 'Năm nay của tôi thế nào?', saoTheoCung: saoChinhTheoCung(laSo), namXem: 2026, thangXem: 11 });
  keHoach.cungLienQuan = laSo.cungs.map((c) => c.tenCung);
  const chu = (focused: boolean) => chonBoiCanh({ laSo, keHoach, namXem: 2026, thangXem: 11, focused }).duKien.map((d) => d.noiDung);
  const chat = chu(true), dai = chu(false);
  so += 2;
  if (chat.some((d) => /; Hóa /.test(d))) hong.push(`CHAT in hoá rời sao: ${chat.find((d) => /; Hóa /.test(d))}`);
  if (!dai.some((d) => /; Hóa /.test(d))) hong.push('BÀI DÀI đổi chữ dữ kiện cung');
  for (const h of tuHoaGoc(laSo)) {
    so += 1;
    const cungDo = chat.filter((d) => d.startsWith(`Cung ${h.tenCung} (`));
    if (!cungDo.length || cungDo.some((d) => !new RegExp(`${h.sao}(?: \\([^)]*\\))? có ${h.hoa} gốc`, 'u').test(d))) hong.push(`CHAT thiếu ${h.sao} có ${h.hoa} gốc: ${cungDo[0]}`);
  }
}
haiVan('Lưu Hóa Kỵ vào Liêm Trinh ở cung Mệnh khiến bạn hay lo.', 'Lưu Hóa Kỵ vào Liêm Trinh ở cung Mệnh khiến bạn hay lo.'); // có ở cả hai năm: đúng, để nguyên
haiVan('Hóa Kỵ đại vận 43–52 tuổi vào Thái Dương ở cung Nô Bộc.', 'Hóa Kỵ đại vận 43–52 tuổi vào Thái Dương ở cung Nô Bộc.', false); // sai đại vận: không đoán hộ

if (hong.length) {
  console.error(`✗ ${hong.length}/${so} câu sai kết quả`);
  const theoKhuon = new Map<string, string[]>();
  for (const h of hong) { const k = h.slice(0, h.indexOf(']:') + 1); theoKhuon.set(k, [...(theoKhuon.get(k) ?? []), h]); }
  for (const [k, ds] of theoKhuon) console.error(`✗ ${k} ${ds.length} câu, vd: ${ds[0].slice(k.length + 2)}`);
  process.exit(1);
}
console.log(`✓ ${so} câu tứ hoá: câu đúng không bị chặn, câu sai cung / sai sao đều bị bắt`);
