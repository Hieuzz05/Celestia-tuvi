/**
 * Đường kể chuyện hạn (CELES-120): dựng đề cho nhiều lá số, nhiều câu hỏi, nhiều quãng rồi soát.
 *  1. Không chữ nào GỬI cho model là nhãn nội bộ (`timNhan`), không gạch dài, không chỗ trống lọt ra.
 *  2. Bài ghép sẵn đọc được và cũng sạch nhãn.
 *  3. Soát bài kể: bắt sao lạ, gắn nhầm hoá, năm bịa, chữ nước ngoài; không bắt oan bài đúng.
 *  4. Gọi model hỏng hai lần vẫn có câu trả lời.
 * Chạy: npx tsx scripts/test-ke-han.ts
 */
import { lapLaSo } from '../lib/tuvi/ansao';
import { canhCuaCau, cauTheoCanh, laCaiNhau, TRA_LOI_THEO_CANH, type Canh } from '../lib/rag/focused/cau-theo-canh';
import { NHOM_CHUYEN } from '../lib/tuvi/nghia-sao-hoa';
import { cuaSoAmCuaThangDuong } from '../lib/rag/focused/thang-am';
import { baiGhepSan, dungDeKeHan, loiGoiKeHan, type DauVaoKeHan, type DeKeHan } from '../lib/rag/focused/ke-han';
import { chayKeHan, chipKeHan, chuotBaiKe, soatBaiKe, quangCua } from '../lib/rag/focused/chay-ke-han';
import { chonChang, type QuangNam } from '../lib/rag/focused/chang-van';
import { MAU_KE, MAU_NHIEU_CHUYEN } from '../lib/rag/focused/giong-ke-han';
import { timNhan } from './cham/loi-celes';

let hong = 0;
let so = 0;
function kiem(ten: string, dung: boolean, them = '') {
  so += 1;
  if (dung) return;
  hong += 1;
  if (hong <= 25) console.log(`✗ ${ten}${them ? ` — ${them}` : ''}`);
}
const sach = (ten: string, chu: string) => {
  const n = timNhan(chu);
  kiem(`${ten}: không nhãn`, !n.length, n.length ? `${JSON.stringify(n).slice(0, 160)}` : '');
  kiem(`${ten}: không gạch dài`, !/[—–]/.test(chu), chu.match(/.{0,30}[—–].{0,20}/)?.[0]);
  kiem(`${ten}: không chữ trống`, !/undefined|null|\{moc\}|NaN|\[object/.test(chu));
};

const QUANG = [{ so: 2, quet: false }, { so: -2, quet: false }, { so: 5, quet: false }, { so: 10, quet: false }, { so: -5, quet: false }, { so: 10, quet: false, vanSau: true }] as unknown as QuangNam[];
const HAI_VE: [string, string][] = [
  ['ở lại chỗ cũ', 'chuyển việc'], ['vay tiền', 'để dành tiền'], ['mua nhà', 'thuê nhà'], ['ở nhà', 'đi nước ngoài'], ['cưới', 'chia tay'], ['mở quán', 'đi làm thuê'],
];

async function chay() {
  for (const m of [...MAU_KE, ...MAU_NHIEU_CHUYEN]) sach(`mẫu "${m.hoi}"`, `${m.hoi}\n${m.dap}`);

  const cau = ['Năm nay của tôi thế nào?', 'Tôi có nên làm chuyện này không?', 'Có chuyện gì xấu không?'];
  let mot: { v: DauVaoKeHan; de: DeKeHan } | null = null;
  let khongDe = 0;
  let soNhieu = 0;
  let soHaiVe = 0;
  let tong = 0;
  const mo = new Map<string, number>();
  for (let i = 0; i < 100; i += 1) {
    const laSo = lapLaSo({ ngay: 1 + ((i * 7) % 28), thang: 1 + ((i * 5) % 12), nam: 1960 + ((i * 11) % 45), gio: (i * 5) % 24, gioiTinh: i % 2 ? 'nam' : 'nu' });
    for (const [k, nhom] of [...NHOM_CHUYEN, null].entries()) {
      const kieu = (i + k) % 3;
      const cuaSo = kieu === 0 ? cuaSoAmCuaThangDuong(2027, 1 + ((i + k) % 12), new Date(Date.UTC(2026, 11, 29))) : undefined;
      // Một phần ba số lá hỏi nhiều năm, một phần ba hỏi chọn một trong hai
      const chang = i % 3 === 1 && kieu !== 0 ? chonChang(laSo, 2026, QUANG[(i + k) % QUANG.length]) : null;
      const nhieu = chang ? quangCua(chang, cau[(i + k * 2) % 3], 2026) : null;
      const haiVe = i % 3 === 2 && nhom ? HAI_VE[(i + k) % HAI_VE.length] : undefined;
      if (nhieu) soNhieu += 1;
      if (haiVe) soHaiVe += 1;
      const v: DauVaoKeHan = {
        laSo, cauHoi: cau[(i + k * 2) % 3], gioiTinh: i % 2 ? 'nam' : 'nữ', nhom, cap: kieu === 0 ? 'thang' : kieu === 1 ? 'nam' : 'dai-van',
        namXem: kieu === 0 ? 2027 : 2026, cuaSo, homNay: '2026-12-29', moc: kieu === 0 ? `tháng ${1 + ((i + k) % 12)} năm 2027` : kieu === 1 ? 'năm nay' : 'mười năm này',
        nang: i % 9 === 0, lichSu: [], ...(nhieu ? { ...nhieu, cap: chang!.cap, moc: nhieu.cacQuang[0].moc } : {}), ...(haiVe && !nhieu ? { haiVe } : {}),
      };
      tong += 1;
      const de = dungDeKeHan(v);
      if (!de) { khongDe += 1; continue; }
      mot ??= { v, de };
      const g = loiGoiKeHan(de, v);
      sach(`đề ${i}/${nhom ?? 'chung'}`, g.user);
      if (k === 0 || !nhom) sach(`giọng ${i}/${nhom ?? 'chung'}`, g.system);
      const san = baiGhepSan(de);
      sach(`ghép sẵn ${i}/${nhom ?? 'chung'}`, san);
      kiem(`ghép sẵn ${i}/${nhom ?? 'chung'}: tự qua được bài soát`, !soatBaiKe(san, de, v).length, soatBaiKe(san, de, v).join());
      const cacCau = de.chuyen.map((x) => x.cau);
      kiem(`đề ${i}/${nhom ?? 'chung'}: không kể một chuyện hai lần`, new Set(cacCau).size === cacCau.length, cacCau.join(' / '));
      kiem(`đề ${i}/${nhom ?? 'chung'}: có chuyện để kể`, de.chuyen.length > 0 && de.chuyen.length <= 5, String(de.chuyen.length));
      for (const c of cacCau) {
        kiem(`đề ${i}/${nhom ?? 'chung'}: chiếu vào chuyện của ai, không chiếu vào người`, !/vào (?:cha mẹ|cấp trên|con cái|bạn bè|anh chị em)/u.test(c), c);
        const m = /^(\p{Lu}\p{L}+ \p{Lu}\p{L}+) mang (Hóa \p{L}+)/u.exec(c);
        const truoc = m && cacCau.slice(0, cacCau.indexOf(c)).find((x) => x.startsWith(`${m[1]} mang `) && !x.startsWith(`${m[1]} mang ${m[2]}`));
        if (truoc && !nhieu && !haiVe && kieu !== 0) kiem(`đề ${i}/${nhom ?? 'chung'}: một sao hai hoá thì nói là mang thêm`, false, `${truoc} / ${c}`);
      }
      for (const c of chipKeHan(de, v, 2026)) sach(`chip ${i}`, c);
      const dau = de.traLoi[0];
      mo.set(dau, (mo.get(dau) ?? 0) + 1);
    }
  }
  kiem('hầu hết câu hỏi dựng được đề', khongDe / tong < 0.05, `${khongDe}/${tong}`);
  kiem('có đủ đề nhiều năm và đề hai lựa chọn', soNhieu > 200 && soHaiVe > 200, `${soNhieu}, ${soHaiVe}`);
  console.log(`${tong} đề, ${mo.size} câu mở đầu khác nhau, không dựng được ${khongDe}`);

  const { v, de } = mot!;
  const san = baiGhepSan(de);
  kiem('bắt sao lạ', soatBaiKe(`${san} Phá Quân, Tham Lang, Thất Sát, Thiên Tướng, Cự Môn cùng về một chỗ.`, de, v).includes('sao-la'));
  const c0 = de.chuyen[0];
  const hoaKhac = c0.hoa === 'Hóa Lộc' ? 'Hóa Kỵ' : 'Hóa Lộc';
  kiem('bắt gắn nhầm hoá', soatBaiKe(`${san} Vì ${c0.sao} mang ${hoaKhac}.`, de, v).includes('hoa-sai'));
  kiem('bắt năm bịa', soatBaiKe(`${san} Tới năm 2041 sẽ khác.`, de, v).includes('nam-la'));
  kiem('khối JSON không phải câu trả lời', soatBaiKe(JSON.stringify({ answer: san, claims: [] }), de, v).join() === 'rong');
  kiem('bắt chữ nước ngoài', soatBaiKe(`${san} Подожди.`, de, v).includes('tieng-la'));
  kiem('gạch dài thành dấu phẩy, khoảng số giữ nguyên', chuotBaiKe('Tiền có — nhưng ít, vận 33–42 tuổi.', de) === 'Tiền có, nhưng ít, vận 33–42 tuổi.', chuotBaiKe('Tiền có — nhưng ít, vận 33–42 tuổi.', de));

  kiem('tên cung bị dịch thì trả về tên thật', chuotBaiKe('Cự Môn ở cung Cha Mẹ, Thái Âm ở cung Tiền Bạc.', de) === 'Cự Môn ở cung Phụ Mẫu, Thái Âm ở cung Tài Bạch.', chuotBaiKe('Cự Môn ở cung Cha Mẹ, Thái Âm ở cung Tiền Bạc.', de));

  // Hoá của lớp nào phải còn trong bài, model lược mất thì mã ghép lại
  const deLop = { ...de, nhacTet: undefined, chuyen: [
    { ...c0, sao: 'Thái Dương', hoa: 'Hóa Kỵ' as const, cau: 'Thái Dương mang Hóa Kỵ của vận 24-33 tuổi, nằm ở cung Quan Lộc của vận (công việc): việc nhiều.' },
    { ...c0, sao: 'Thiên Cơ', hoa: 'Hóa Khoa' as const, cau: 'Thiên Cơ mang Hóa Khoa của năm 2027, rơi đúng vào cung Tài Bạch của năm 2027 (tiền bạc): có người chỉ cách.' },
  ] } as unknown as DeKeHan;
  for (const [ten, vao, ra] of [
    ['ghép lớp vào hoá bị lược', 'Vì Thái Dương mang Hóa Kỵ, việc nhiều hơn. Thiên Cơ lại mang Hóa Khoa, có người chỉ cách.', 'Vì Thái Dương mang Hóa Kỵ của vận 24-33 tuổi, việc nhiều hơn. Thiên Cơ lại mang Hóa Khoa của năm 2027, có người chỉ cách.'],
    ['đã có lớp thì để nguyên', 'Thiên Cơ mang Hóa Khoa của năm 2027, có người chỉ cách. Thiên Cơ Hóa Khoa còn giúp thi cử.', 'Thiên Cơ mang Hóa Khoa của năm 2027, có người chỉ cách. Thiên Cơ Hóa Khoa còn giúp thi cử.'],
    ['câu đã nói năm thì không nhắc lại', 'Cung Tài Bạch năm 2027 có Thiên Cơ mang Hóa Khoa.', 'Cung Tài Bạch năm 2027 có Thiên Cơ mang Hóa Khoa.'],
    ['năm đó thành tên năm', 'Tiền về đều. Năm đó bạn giữ được tiền.', 'Tiền về đều. Năm 2027 bạn giữ được tiền.'],
  ] as const) {
    const kq = chuotBaiKe(vao, deLop, 'năm 2027');
    kiem(ten, kq === ra, kq);
    kiem(`${ten}, chạy lại không đổi`, chuotBaiKe(kq, deLop, 'năm 2027') === kq, chuotBaiKe(kq, deLop, 'năm 2027'));
  }

  // Sao chiếu sang mà viết "rơi vào" là nói sai chỗ sao đứng
  const deChieu = { ...de, nhacTet: undefined, chuyen: [
    { ...c0, nhom: 'viec', sao: 'Thái Dương', hoa: 'Hóa Lộc' as const, cau: 'Thái Dương mang Hóa Lộc của năm 2027, chiếu thẳng sang cung Quan Lộc của năm 2027 (công việc): được giao quyền.' },
    { ...c0, nhom: 'viec', sao: 'Thiên Cơ', hoa: 'Hóa Khoa' as const, cau: 'Thiên Cơ mang Hóa Khoa của năm 2027, rơi đúng vào cung Quan Lộc của năm 2027 (công việc): có người khen.' },
  ] } as unknown as DeKeHan;
  for (const [vao, ra] of [
    ['Thái Dương Hóa Lộc của năm 2027 rơi vào cung Quan Lộc của năm nên bạn được giao quyền.', 'Thái Dương Hóa Lộc của năm 2027 chiếu sang cung Quan Lộc của năm nên bạn được giao quyền.'],
    ['Thái Dương mang Hóa Lộc của năm 2027 ở cung Quan Lộc của năm.', 'Thái Dương mang Hóa Lộc của năm 2027 chiếu sang cung Quan Lộc của năm.'],
    ['Thái Dương mang Hóa Lộc của năm 2027 nằm ngay cung Quan Lộc của năm.', 'Thái Dương mang Hóa Lộc của năm 2027 chiếu sang cung Quan Lộc của năm.'],
    ['Thiên Cơ mang Hóa Khoa của năm 2027 rơi vào cung Quan Lộc của năm.', 'Thiên Cơ mang Hóa Khoa của năm 2027 rơi vào cung Quan Lộc của năm.'],
    ['Thái Dương Hóa Lộc của năm 2027 và Thiên Cơ ở cung Quan Lộc của năm.', 'Thái Dương Hóa Lộc của năm 2027 và Thiên Cơ ở cung Quan Lộc của năm.'],
  ] as const) kiem(`chiếu hay rơi vào: ${vao}`, chuotBaiKe(vao, deChieu, 'năm 2027') === ra, chuotBaiKe(vao, deChieu, 'năm 2027'));

  const cuNoi = 'Vì Cự Môn mang Hóa Kỵ của năm 2027 nên dễ lỡ lời.';
  const nhacLai = chuotBaiKe('Cự Môn Hóa Kỵ vẫn làm bạn dễ lỡ lời.', deLop, 'năm 2027', cuNoi);
  kiem('nhắc lại Hoá của câu trước thì vẫn nói của năm nào', nhacLai === 'Cự Môn Hóa Kỵ của năm 2027 vẫn làm bạn dễ lỡ lời.', nhacLai);

  const tet = { ...v, cap: 'nam' as const, cuaSo: undefined, moc: 'năm nay', namXem: 2027, chuaTet: true };
  const deTet = dungDeKeHan(tet)!;
  const nhac = 'Mình tính năm 2027 từ sau Tết';
  const coNhac = (van: string) => van.includes(nhac) || van.includes(', tính từ sau Tết, ');
  // Model đọc lời nhắc này trong đề thì suy ra "qua Tết mới sáng hơn", một điều lá số không nói. Mã tự gài vào chỗ gọi tên năm, hoặc thêm một câu trước câu hỏi lại
  kiem('từ 1/1 tới Tết: lời nhắc không nằm trong đề, bài ghép sẵn vẫn có', !loiGoiKeHan(deTet, tet).user.includes(nhac) && coNhac(baiGhepSan(deTet)));
  kiem('model quên lời nhắc Tết thì mã thêm vào', chuotBaiKe('Năm nay việc đổi nhiều.', deTet) === 'Năm nay, tính từ sau Tết, việc đổi nhiều.' && chuotBaiKe('Qua Tết mới tính.', deTet) === 'Qua Tết mới tính.');
  const duoi = chuotBaiKe('Việc đổi nhiều. Bạn đang làm ở đâu?', deTet);
  kiem('câu nhắc Tết đứng trước câu hỏi lại', duoi.includes(nhac) && duoi.endsWith('Bạn đang làm ở đâu?'), duoi);
  kiem('"của năm nay" ở giữa câu thì không gài vào đó', chuotBaiKe('Hóa Lộc của năm nay chiếu sang cung Quan Lộc.', deTet).startsWith('Hóa Lộc của năm nay chiếu sang cung Quan Lộc. Mình'));

  for (const [ten, bai, ma] of [
    ['hứa chắc', `${san} Chắc chắn 100% bạn sẽ được.`, 'qua-chac'],
    ['lộ mã nội bộ', `${san} Theo F001 thì đúng vậy.`, 'lo-ma'],
  ] as const) kiem(`bắt bài ${ten}`, soatBaiKe(bai, de, v).includes(ma), soatBaiKe(bai, de, v).join());

  for (const canh of Object.keys(TRA_LOI_THEO_CANH) as Canh[])
    for (const ma of Object.keys(TRA_LOI_THEO_CANH[canh]) as (keyof (typeof TRA_LOI_THEO_CANH)[Canh])[]) sach(`cảnh ${canh}/${ma}`, cauTheoCanh(canh, ma, 'năm 2027'));
  for (const [hoi, nhom, canh] of [
    ['Tôi vừa mất việc, năm sau có tìm được việc không?', 'viec', 'mat-viec'],
    ['Tôi có nên nghỉ việc ra mở quán riêng không?', 'viec', 'ra-rieng'],
    ['Tôi có nên mở quán riêng không?', 'tinh', null],
    ['Năm sau công việc của tôi thế nào?', 'viec', null],
  ] as const) kiem(`"${hoi}" nhận cảnh ${canh}`, canhCuaCau(hoi, nhom) === canh, String(canhCuaCau(hoi, nhom)));
  kiem('cãi nhau với vợ là chuyện hai người', laCaiNhau('Tháng này tôi hay cãi nhau với vợ, có qua được không?'));
  kiem('cãi nhau với sếp không phải chuyện vợ chồng', !laCaiNhau('Tháng này tôi hay cãi nhau với sếp, có sao không?'));

  let lan = 0;
  const hongHet = await chayKeHan({ dauVao: v, mucAnToan: 'NORMAL', namNay: 2026, maCanCu: () => ['F1'], goi: async () => { lan += 1; throw new Error('x'); } });
  kiem('model hỏng: gọi hai lần rồi trả bài ghép sẵn', lan === 2 && hongHet?.van === san && hongHet.vet.ghepSan === true);
  const saiRoiDung = await chayKeHan({
    dauVao: v, mucAnToan: 'NORMAL', namNay: 2026, maCanCu: () => ['F1'],
    goi: async () => { lan += 1; return { text: lan === 3 ? `${san} Tới năm 2041 sẽ khác.` : san, tokensIn: 1, tokensOut: 1, provider: 'thu', model: 'thu' } as never; },
  });
  kiem('kể sai năm: gọi lại, lấy bài đúng', saiRoiDung?.van === san && !saiRoiDung.vet.ghepSan && saiRoiDung.vet.thuLai === 'nam-la');

  console.log(hong ? `HỎNG ${hong}/${so}` : `ĐẠT ${so}/${so}`);
  process.exit(hong ? 1 : 0);
}
void chay();
