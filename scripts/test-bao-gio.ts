/**
 * CELES-102 (CEL-200 #21): hỏi "bao giờ", "năm nào", "năm nay hay sang năm" thì câu trả lời phải là một năm.
 *
 * Lỗi mà bài này canh: hỏi "bao giờ tôi lấy chồng" mà Celes chỉ nói về năm nay; hỏi "bao giờ hết khổ"
 * mà nhận "sẽ sớm thôi"; hỏi "mấy năm nay thua lỗ, bao giờ khá lên" mà máy đi tìm năm lỗ nhất.
 * Offline, model là đồ giả.
 *
 * Bốn phần:
 *   A. Câu nào phải chấm từng năm, chấm kiểu gì, từ năm nào.
 *   B. Chọn năm.
 *   C. Quét 40 lá số: năm được chọn đúng luật, chữ đưa cho model đúng năm ấy.
 *   D. Lượt thật với model giả, câu "vì sao" ngay sau đó, và lối dặn cũ không đổi.
 */
process.env.CELES_FOCUSED_CHAT = '1';
process.env.GROQ_API_KEY = 'khoa-gia-test';
process.env.CELES_META_KHOA = 'khoa-meta-test';

import { lapLaSo, type LaSo } from '../lib/tuvi/ansao';
import { bayGioAm } from '../lib/tuvi/bay-gio';
import { timNhan } from './cham/loi-celes';
import type { ChuDe } from '../lib/rag/planner';
import type { HuongNghieng } from '../lib/rag/nghieng-ve';
import type { MetaLuot } from '../lib/rag/focused/hieu-cau';
import { quangNamHopLe } from '../lib/rag/focused/chang-van';
import { laHoiKhiNao } from '../lib/rag/focused/phan-loai';
import { cauDanQuet, chonNam, docQuet, khoiMocQuet, quetNam, type KieuQuet, type LichNay, type NamQuet } from '../lib/rag/focused/quet-nam';
import { cauDanQuetThang, docQuetThang, gopPhan, khoiQuetThang, quetThang } from '../lib/rag/focused/quet-thang';
import { cauChuaRo } from '../lib/rag/focused/cau-ma';
import { traLoiFocused } from '../lib/rag/focused/tra-loi-focused';
import { phienBanHienTai } from '../lib/rag/tra-loi';

let dat = 0;
const loi: string[] = [];
function kiem(dung: boolean, moTa: string) {
  if (dung) dat++;
  else loi.push(moTa);
}

/* ------------------------------------------------ A. câu nào phải chấm từng năm */

const CUOI_2026: LichNay = { namAm: 2026, thangAm: 11, namLich: 2026 };
/** 10/1/2027: tờ lịch đã sang 2027, năm âm vẫn là 2026 */
const TRUOC_TET: LichNay = { namAm: 2026, thangAm: 12, namLich: 2027 };
const DAU_2027: LichNay = { namAm: 2027, thangAm: 2, namLich: 2027 };

const doc = (cauHoi: string, lich: LichNay) => docQuet({ cauHoi, phanLoai: { khuon: laHoiKhiNao(cauHoi) ? 'D' : 'A' }, lich });

const QUET: [string, LichNay, KieuQuet, number, (number | number[])?][] = [
  ['Bao giờ tôi lấy chồng?', CUOI_2026, 'mo', 2027, 6],
  ['Bao giờ tôi lấy chồng?', TRUOC_TET, 'mo', 2027, 6],
  ['Bao giờ tôi lấy chồng?', DAU_2027, 'mo', 2027, 6],
  ['Bao gio toi lay duoc chong?', CUOI_2026, 'mo', 2027, 6],
  ['Khi nào em mua được nhà ạ?', CUOI_2026, 'mo', 2027],
  ['Mấy tuổi thì tôi lấy chồng?', CUOI_2026, 'mo', 2027],
  ['Bao lâu nữa tôi mới khá lên?', CUOI_2026, 'mo', 2027],
  ['Chừng nào thì con đường của tôi sáng?', CUOI_2026, 'mo', 2027],
  ['Năm nay em 30 tuổi, bao giờ em cưới được?', CUOI_2026, 'mo', 2027],
  ['Trong 3 năm tới năm nào tốt cho công việc?', CUOI_2026, 'mo', 2027, 3],
  ['Năm nào đẹp nhất để tôi cưới?', CUOI_2026, 'nhat', 2027],
  ['Năm nào hợp với tôi nhất để mở quán?', DAU_2027, 'nhat', 2027],
  // Chuyện xấu nằm ở phần kể, không nằm ở phần hỏi
  ['Mấy năm nay tôi thua lỗ, bao giờ mới khá lên?', CUOI_2026, 'mo', 2027, 6],
  ['Tôi đang thất nghiệp bao giờ mới có việc?', CUOI_2026, 'mo', 2027],
  ['Bao giờ tôi hết khổ?', CUOI_2026, 'mo', 2027],
  ['Khi nào tôi nên nghỉ việc?', CUOI_2026, 'mo', 2027],
  ['Tôi nên nghỉ việc khi nào?', CUOI_2026, 'mo', 2027],
  ['Bao giờ tôi bị mất việc?', CUOI_2026, 'xau', 2027],
  ['Tôi mất việc khi nào vậy?', CUOI_2026, 'xau', 2027],
  ['Năm nào tôi vất vả nhất?', CUOI_2026, 'xau', 2027],
  ['Tôi muốn biết năm nào tôi gặp hạn', CUOI_2026, 'xau', 2027],
  // Người hỏi tự đặt mấy năm cạnh nhau
  ['Nên cưới năm nay hay sang năm?', CUOI_2026, 'nhat', 2026, [2026, 2027]],
  ['Nên cưới năm nay hay sang năm?', TRUOC_TET, 'nhat', 2027, [2027, 2028]],
  ['Nên cưới năm nay hay sang năm?', DAU_2027, 'nhat', 2027, [2027, 2028]],
  ['Cưới bây giờ hay để sang năm?', TRUOC_TET, 'nhat', 2026, [2026, 2027]],
  ['nam nay hay sang nam mua nha thi hop?', CUOI_2026, 'nhat', 2026, [2026, 2027]],
  ['2027 hay 2028 tôi nên mở quán?', CUOI_2026, 'nhat', 2027, [2027, 2028]],
  ['Sang năm hay năm sau nữa thì hợp để sinh con?', CUOI_2026, 'nhat', 2027, [2027, 2028]],
  ['Năm 2027 hay 2028 tôi dễ mất việc hơn?', CUOI_2026, 'xau', 2027, [2027, 2028]],
];
for (const [cau, lich, quet, tu, so] of QUET) {
  const q = doc(cau, lich);
  const khop = !!q && q.quet === quet && q.tu === tu && (so === undefined || (Array.isArray(so) ? q.nam?.join() === so.join() : q.so === so && !q.nam));
  kiem(khop, `«${cau}» (${lich.namLich}, tháng ${lich.thangAm} âm): đọc ra ${JSON.stringify(q)}, phải là ${quet} từ ${tu} ${so ?? ''}`);
  if (q) kiem(!!quangNamHopLe(JSON.parse(JSON.stringify(q))), `«${cau}»: ghi vào dấu ký rồi đọc lại không được`);
}

const KHONG_QUET = [
  'Tôi chưa bao giờ giàu, vì sao?',
  'Lúc nào tôi cũng thấy mệt là sao?',
  'Khi nào trong năm nay tôi có việc?',
  'Năm 2028 khi nào tôi cưới được?',
  'Tháng nào năm sau tôi nên cưới?',
  'Ngày nào tốt để khai trương?',
  'Từ khi nào vận tôi xuống?',
  'Năm 2020 hay 2021 tôi lận đận hơn?',
  'Chồng tôi hơn tôi mấy tuổi?',
  'Tôi thọ bao nhiêu tuổi?',
  'Năm nay tôi hay ốm, sang năm có đỡ không?',
  'Năm nay công việc của tôi thế nào?',
  'Công việc 3 năm tới của tôi ra sao?',
  'Tôi hay lo nghĩ, năm nay có đỡ không?',
];
for (const cau of KHONG_QUET) for (const lich of [CUOI_2026, TRUOC_TET, DAU_2027]) kiem(doc(cau, lich) === null, `«${cau}»: không được chấm từng năm mà lại chấm`);

for (const xau of [{ so: 6, quet: 'la' }, { so: 6, quet: 'mo' }, { so: 6, quet: 'mo', tu: 1500 }, { so: 2, quet: 'nhat', tu: 2027, nam: [2027, 'x'] }])
  kiem(!quangNamHopLe(xau), `dấu ký hỏng ${JSON.stringify(xau)} vẫn được nhận`);

/* ------------------------------------------------ B. chọn năm */

const n = (nam: number, huong: HuongNghieng, hon = 0): NamQuet => ({ nam, tuoi: nam - 1995, huong, hon });
{
  const a = chonNam('mo', [n(2027, 'can-bang'), n(2028, 'thuan-nhe'), n(2029, 'thuan-ro')], [], false);
  kiem(a.chon.nam === 2028 && a.kem?.nam === 2027 && a.honNua?.nam === 2029, 'hỏi bao giờ: phải là năm thuận sớm nhất, nhắc năm thuận hơn sau đó');
  const b = chonNam('mo', [n(2027, 'thuan-nhe'), n(2028, 'thuan-nhe')], [], false);
  kiem(b.chon.nam === 2027 && !b.kem && !b.honNua, 'hỏi bao giờ: năm đầu đã thuận thì nói năm đầu');
  const c = chonNam('mo', [n(2027, 'can-nhe'), n(2028, 'can-bang')], [n(2029, 'can-ro'), n(2030, 'thuan-nhe'), n(2031, 'thuan-ro')], false);
  kiem(c.chon.nam === 2028 && c.xa?.nam === 2030, 'hỏi bao giờ mà quãng gần chưa thuận: năm đỡ nhất, và năm thuận đầu tiên sau đó');
  const d = chonNam('mo', [n(2027, 'can-nhe'), n(2028, 'can-ro')], [n(2029, 'can-bang')], false);
  kiem(d.chon.nam === 2027 && !d.xa, 'không có năm thuận nào thì không được bịa ra một năm');
  const e = chonNam('nhat', [n(2027, 'thuan-nhe'), n(2028, 'thuan-ro')], [], false);
  kiem(e.chon.nam === 2028 && e.kem?.nam === 2027 && !e.cungMuc, 'hỏi năm hợp nhất: năm thuận rõ hơn');
  const f = chonNam('nhat', [n(2027, 'can-nhe', 1), n(2028, 'can-nhe', 3)], [], true);
  kiem(f.chon.nam === 2028 && f.kem?.nam === 2027 && !!f.cungMuc, 'hai năm cùng mức: chọn năm hơn chút và nói rõ là hơn không nhiều');
  const g = chonNam('xau', [n(2027, 'can-nhe'), n(2028, 'can-ro'), n(2029, 'thuan-nhe')], [], false);
  kiem(g.chon.nam === 2028 && g.kem?.nam === 2029, 'hỏi năm phải lo: năm vướng nhất, và năm nhẹ đi sau đó');
  const h = chonNam('xau', [n(2027, 'can-nhe'), n(2028, 'can-nhe')], [], false);
  kiem(h.chon.nam === 2027, 'hai năm nặng như nhau: nói năm gần hơn');
  const i = chonNam('xau', [n(2027, 'thuan-nhe'), n(2028, 'thuan-ro')], [], false);
  kiem(/không có năm nào phần này vướng/.test(cauDanQuet(i)), 'cả quãng không vướng thì phải nói thẳng là không có năm nào');
}

/* ------------------------------------------------ C. quét 40 lá số */

const BAC: Record<HuongNghieng, number> = { 'thuan-ro': 2, 'thuan-nhe': 1, 'can-bang': 0, 'can-nhe': -1, 'can-ro': -2 };
const CAC_LA: LaSo[] = [];
for (let i = 0; i < 40; i++)
  CAC_LA.push(lapLaSo({ ngay: 1 + ((i * 7) % 28), thang: 1 + ((i * 5) % 12), nam: 1950 + ((i * 11) % 56), gio: (i * 5) % 24, gioiTinh: i % 2 ? 'nam' : 'nu' }));
/** Chữ không được lọt vào phần dặn: mốc nhỏ hơn năm, và chữ chỉ dùng khi thiết kế */
const CHU_CAM = /Tết|cuối năm|đầu năm|tháng \d|lực cản|đường đi|nền tảng|can-|thuan-|undefined|NaN/u;
const PHAN: [ChuDe, string | undefined][] = [
  ['su-nghiep', undefined], ['tai-chinh', undefined], ['tinh-cam', undefined], ['gia-dao', undefined], ['suc-khoe', undefined], ['tong-quan', 'Mệnh'], ['tinh-cam', 'Tử Tức'],
];
let coThuan = 0;
let tong = 0;
CAC_LA.forEach((laSo, i) => {
  const [chuDe, cungChinh] = PHAN[i % PHAN.length];
  for (const quet of ['mo', 'nhat', 'xau'] as const) {
    const c = quetNam({ laSo, chuDe, cungChinh, q: { so: 6, quet, tu: 2027 }, namNay: 2026, thangNay: 11 });
    const ten = `lá ${i} ${chuDe} ${quet}`;
    if (!c?.quet) {
      kiem(false, `${ten}: không chấm được năm nào`);
      continue;
    }
    const k = c.quet;
    const bac = k.ds.map((x) => BAC[x.huong]);
    const chon = BAC[k.chon.huong];
    kiem(k.ds.map((x) => x.nam).join() === '2027,2028,2029,2030,2031,2032', `${ten}: thiếu năm`);
    kiem(k.ds.every((x) => x.tuoi === x.nam - laSo.thongTin.amLich.nam + 1), `${ten}: tuổi âm sai`);
    kiem(c.namDoc === k.chon.nam && c.chinh.tuNam === k.chon.nam, `${ten}: năm đọc kỹ không phải năm đã chọn`);
    if (quet === 'mo') {
      const dau = k.ds.find((x) => BAC[x.huong] > 0);
      tong++;
      if (dau) coThuan++;
      kiem(dau ? k.chon === dau : chon === Math.max(...bac), `${ten}: chọn ${k.chon.nam} sai luật`);
    } else kiem(chon === (quet === 'nhat' ? Math.max(...bac) : Math.min(...bac)), `${ten}: chọn ${k.chon.nam} sai luật`);
    kiem(!k.xa || (BAC[k.xa.huong] > 0 && k.xa.nam > 2032 && k.xa.nam < 2039 && Math.max(...bac) <= 0), `${ten}: năm xa hơn sai`);
    const dan = cauDanQuet(k);
    const moc = khoiMocQuet(k, 2026);
    kiem(dan.includes(String(k.chon.nam)), `${ten}: câu dặn không có năm ${k.chon.nam}`);
    kiem(!CHU_CAM.test(dan) && !CHU_CAM.test(moc), `${ten}: chữ cấm "${CHU_CAM.exec(dan + moc)?.[0]}"`);
    if (quet !== 'xau') kiem(chon > 0 ? !/chưa có năm nào/.test(dan) : /chưa có năm nào thật thuận/.test(dan), `${ten}: câu dặn không khớp mức ${k.chon.huong}`);
    kiem(k.ds.every((x) => moc.includes(`- ${x.nam} (${x.tuoi} tuổi âm)`)), `${ten}: khối mốc thiếu năm`);
  }
});
kiem(quetNam({ laSo: CAC_LA[0], chuDe: 'tong-quan', q: { so: 6, quet: 'mo', tu: 2027 }, namNay: 2026, thangNay: 11 }) === null, 'không có cung để đọc thì không được chấm bừa');
{
  const het = quetNam({ laSo: CAC_LA[0], chuDe: 'tinh-cam', q: { so: 2, quet: 'nhat', tu: 2026, nam: [2026, 2027] }, namNay: 2026, thangNay: 11 })?.quet;
  kiem(!!het && (het.chon.nam === 2026) === !!het.sapHet, 'năm đang chạy chỉ còn vài tuần mà không báo');
  const con = quetNam({ laSo: CAC_LA[0], chuDe: 'tinh-cam', q: { so: 2, quet: 'nhat', tu: 2026, nam: [2026, 2027] }, namNay: 2026, thangNay: 3 })?.quet;
  kiem(!!con && !con.sapHet, 'giữa năm mà báo năm sắp hết');
}
console.log(`  quét 40 lá: ${coThuan}/${tong} lượt "bao giờ" có năm thuận trong 6 năm tới`);

/* ------------------------------------------------ D. lượt thật với model giả */

let loiNhac: string[] = [];
let traLoiGia: (user: string) => string = () => '';
globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
  const u = String(url instanceof Request ? url.url : url);
  if (!u.includes('api.groq.com')) return new Response('khong co mang trong test', { status: 500 });
  const msgs = (JSON.parse(String(init?.body ?? '{}')).messages ?? []) as { role: string; content: string }[];
  const user = msgs.filter((m) => m.role === 'user').pop()?.content ?? '';
  loiNhac.push(user);
  // Đường kể chuyện hạn nhận chữ thường, không nhận JSON
  const noiDung = user.includes('Mình đã xem lá số:') ? traLoiGia(user) : JSON.stringify({
    answer: traLoiGia(user),
    claims: [
      {
        claim: 'Phần này có chỗ dựa và có chỗ vướng',
        evidenceIds: [/dẫn dữ kiện của tháng đang đọc \((F\d{3})/.exec(user)?.[1] ?? /^(F\d{3})\./m.exec(user)?.[1] ?? 'F001'],
        direction: /"direction" của claims\[0\] là "([a-z]+)"/.exec(user)?.[1] ?? 'thuan',
      },
    ],
    suggestedQuestions: [],
  });
  return new Response(
    JSON.stringify({ choices: [{ message: { content: noiDung }, finish_reason: 'stop' }], usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 } }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
}) as typeof fetch;

type Vao = Parameters<typeof traLoiFocused>[0];
const HOM_NAY = bayGioAm(new Date('2026-12-26T05:00:00Z'));
async function luot(laSo: LaSo, cauHoi: string, them: Partial<Vao> = {}, boKeHan = false) {
  loiNhac = [];
  const r = await traLoiFocused(
    { laSo, namXem: 2026, thangXem: 11, ghiNhatKy: false, dungModelPhanLoai: false, cauHoi, chartHashLaSo: 'la-thu', userId: 'nguoi-thu', ...them } as Vao,
    phienBanHienTai,
    async () => [],
    HOM_NAY,
    { boKeHan, truyHoi: async () => ({ daChon: [], ungVien: [], khoTrong: true, doTreMs: 0 }) as never }
  );
  return { r: r as { van?: string; loi?: string; meta?: MetaLuot; model?: string; khongTinhLuot?: boolean }, nhac: loiNhac };
}
/** Đường cũ: người khác hỏi lá số của mình vẫn đi qua đây */
const luotCu = (laSo: LaSo, cauHoi: string, them: Partial<Vao> = {}) => luot(laSo, cauHoi, them, true);
/** Bảng năm và năm đọc kỹ, lấy lại từ chính lời nhắc gửi đi */
function docLoiNhac(user: string) {
  const ds = [...user.matchAll(/^- (\d{4}) \((\d+) tuổi âm\): (.+)$/gmu)].map((m) => ({ nam: Number(m[1]), tuoi: Number(m[2]), muc: m[3] }));
  const chon = Number(/^Đang đọc kỹ: năm (\d{4})/mu.exec(user)?.[1]);
  const kem = Number(/^Đang đọc kỹ: năm \d{4}, kèm năm (\d{4})/mu.exec(user)?.[1]) || null;
  return { ds, chon, kem };
}
const duKien = (user: string) => user.split('\n').filter((d) => /^F\d{3}\. /.test(d));

/* ------------------------------------------------- "tháng nào" (CELES-118) */

const NGAY = (s: string) => bayGioAm(new Date(`${s}T05:00:00Z`));
const docT = (cauHoi: string, ngay: string) => docQuetThang({ cauHoi, phanLoai: { khuon: 'A' }, bayGio: NGAY(ngay) });
const QUET_THANG: [string, string, KieuQuet, string, number][] = [
  ['Tháng nào tôi nên đổi việc?', '2026-12-26', 'mo', '2027/1', 12],
  ['Thang nao toi nen doi viec?', '2026-12-26', 'mo', '2027/1', 12],
  ['Tháng nào tốt nhất để tôi cưới?', '2027-03-05', 'nhat', '2027/3', 12],
  // Tháng 1 dương còn thuộc năm âm trước nên không tính vào năm được hỏi (CEL-211)
  ['Tháng nào năm sau tôi nên cưới?', '2026-12-26', 'mo', '2027/2', 11],
  ['Năm 2028 tháng mấy tôi nên mở quán?', '2026-12-26', 'mo', '2028/2', 11],
  ['6 tháng tới tháng nào phải cẩn thận tiền bạc?', '2027-03-05', 'xau', '2027/3', 6],
  ['Nửa cuối năm tháng nào hợp để khởi công?', '2027-03-05', 'mo', '2027/7', 6],
  ['Đầu năm tháng nào nên khai trương?', '2027-06-05', 'mo', '2028/1', 4],
  ['Năm nay tháng nào tôi dễ hao tài?', '2026-12-05', 'xau', '2026/12', 3],
  ['Tháng 3 hay tháng 5 tôi khai trương thì hơn?', '2026-12-26', 'nhat', '2027/3', 2],
  ['Tháng 11/2026 hay tháng 2/2027 tôi nên cưới?', '2026-10-10', 'nhat', '2026/11', 2],
];
for (const [cau, ngay, kieu, tu, so] of QUET_THANG) {
  const q = docT(cau, ngay);
  const dau = q && `${q.ds[0].nam}/${q.ds[0].thang}`;
  kiem(!!q && q.kieu === kieu && dau === tu && q.ds.length === so, `«${cau}» (${ngay}): đọc ra ${q?.kieu} từ ${dau}, ${q?.ds.length} tháng; phải là ${kieu} từ ${tu}, ${so} tháng`);
}
for (const cau of [
  'Tháng này công việc thế nào?',
  'Tháng nào tôi cũng thiếu tiền, sao vậy?',
  'Tháng nào cũng hết tiền là sao?',
  'Tôi buồn từ tháng nào vậy?',
  'Năm ngoái tháng nào tôi vướng nhất?',
  'Tháng 5 tình cảm của tôi ra sao?',
  'Tháng nào tôi chết?',
  'Tháng 3 âm hay tháng 5 âm thì hợp cưới?',
  'Bao giờ tôi lấy chồng?',
])
  kiem(docT(cau, '2026-12-26') === null, `«${cau}»: không được chấm từng tháng mà lại chấm`);
kiem(gopPhan(['thuan-ro', 'thuan-nhe']) === 'thuan-nhe' && gopPhan(['can-ro', 'can-nhe']) === 'can-nhe' && gopPhan(['thuan-ro', 'can-nhe']) === 'can-bang', 'gộp hai phần tháng: phải lấy mức nhẹ hơn, khác chiều thì không bên nào');

for (const cau of ['alo', 'Chào Celes', 'xin chào bạn ạ', '???', 'asdf', 'hi', '👋']) kiem(cauChuaRo(cau), `«${cau}»: phải hỏi lại`);
for (const cau of ['Năm nay tôi thế nào', 'Chào Celes, năm nay tôi thế nào?', 'Tôi buồn quá', '2027?', 'vận hạn']) kiem(!cauChuaRo(cau), `«${cau}»: không được hỏi lại`);

for (const laSo of CAC_LA.slice(0, 12)) {
  for (const [chuDe, cungChinh] of PHAN.slice(0, 4)) {
    for (const [cau, , kieu] of QUET_THANG.slice(3, 6)) {
      const q = docT(cau, '2027-03-05')!;
      const k = quetThang({ laSo, chuDe, lopHan: ['ban-menh', 'dai-van', 'luu-nien', 'nguyet-han'], cungChinh, q, bayGio: NGAY('2027-03-05') });
      if (!k) {
        kiem(false, `${chuDe}, «${cau}»: không chấm được tháng nào`);
        continue;
      }
      const muc = k.ds.map((t) => BAC[gopPhan(t.phan)]);
      const chon = BAC[gopPhan(k.chon.phan)];
      kiem(kieu === 'xau' ? chon === Math.min(...muc) : chon > 0 || Math.max(...muc) <= 0, `${chuDe}, «${cau}»: chọn ${k.chon.thang}/${k.chon.nam} sai luật`);
      if (kieu === 'mo' && chon > 0) kiem(muc.findIndex((m) => m > 0) === k.ds.indexOf(k.chon), `${chuDe}, «${cau}»: không phải tháng thuận sớm nhất`);
      const chu = `${khoiQuetThang(k)}\n${cauDanQuetThang(k)}`;
      kiem(chu.includes(`tháng ${k.chon.thang}/${k.chon.nam}`) && !/lực cản|đường đi|nền tảng|can-|thuan-|undefined|NaN/u.test(chu), `${chuDe}, «${cau}»: chữ dặn sai`);
    }
  }
}

async function luotThang() {
  const laSo = lapLaSo({ ngay: 7, thang: 11, nam: 1987, gio: 18, gioiTinh: 'nu' });
  traLoiGia = () => 'Tháng này phần việc của bạn có chỗ dựa rõ. Chỗ dựa ấy đến từ chính cách làm của bạn.';
  const a = await luotCu(laSo, 'Tháng nào tôi nên đổi việc?');
  const nhac = a.nhac[0] ?? '';
  const doc = /^- tháng (\d+)\/(\d{4}): .*đang đọc kỹ tháng này/mu.exec(nhac);
  kiem(!!doc && nhac.includes(`THỜI GIAN NGƯỜI HỎI ĐANG HỎI: tháng ${doc[1]}/${doc[2]}`), '«tháng nào»: lời nhắc không đọc đúng tháng đã chọn');
  const bang = [...nhac.matchAll(/^- tháng (\d+)\/(\d{4}): /gmu)];
  kiem(bang.length >= 10, `«tháng nào»: bảng chỉ có ${bang.length} tháng`);
  const cuoi = bang.at(-1);
  if (doc && cuoi) {
    traLoiGia = () => `Sớm nhất là tháng ${doc[1]}/${doc[2]}. Tháng ${cuoi[1]}/${cuoi[2]} thì khác hơn một chút.`;
    kiem((await luotCu(laSo, 'Tháng nào tôi nên đổi việc?')).nhac.length === 1, '«tháng nào»: nhắc tháng có trong bảng mà bị trả về');
  }
  const truoc = await luotCu(laSo, 'Chào Celes');
  kiem(truoc.nhac.length === 0 && truoc.r.khongTinhLuot === true && truoc.r.model === 'focused-hoi-ro', 'lời chào: phải hỏi lại, không gọi model, không tính lượt');
  const sau = await luotCu(laSo, 'alo', { lichSu: [{ vaiTro: 'nguoi-dung', noiDung: 'Chào Celes' }, { vaiTro: 'tro-ly', noiDung: 'Mình đây.' }] } as Partial<Vao>);
  kiem(sau.r.model !== 'focused-hoi-ro', 'đã có hội thoại mà vẫn hỏi lại lần nữa');
}

async function luotThat() {
  const LA_THU = lapLaSo({ ngay: 12, thang: 7, nam: 1996, gio: 9, gioiTinh: 'nu' });
  for (const laSo of [LA_THU, CAC_LA[3], CAC_LA[8], CAC_LA[17]]) {
    const sinh = laSo.thongTin.amLich.nam;
    for (const cau of ['Bao giờ tôi có tình yêu ổn định?', 'Bao giờ tôi hết khổ?', 'Năm nào tôi vất vả nhất?', 'Nên mua nhà năm nay hay sang năm?', 'Bao giờ sức khỏe tôi đỡ hơn?']) {
      const ten = `sinh ${sinh} «${cau}»`;
      traLoiGia = (user) => {
        const { ds, chon, kem } = docLoiNhac(user);
        const tuoi = ds.find((x) => x.nam === chon)?.tuoi;
        return `Bạn để ý năm ${chon}, khi bạn ${tuoi} tuổi âm. Năm ấy phần này khác những năm quanh đó.${kem ? ` Năm ${kem} thì chưa bằng.` : ''}`;
      };
      const a = await luotCu(laSo, cau);
      const nhac = a.nhac[0] ?? '';
      const { ds, chon, kem } = docLoiNhac(nhac);
      kiem(a.nhac.length === 1 && !a.r.loi, `${ten}: câu nói đúng năm bị trả về (${a.nhac.length} lượt gọi, ${a.r.loi ?? ''})`);
      kiem(!!a.r.meta?.quangNam?.quet, `${ten}: dấu ký không ghi là đã chấm từng năm`);
      kiem(ds.length >= 2 && ds.some((x) => x.nam === chon), `${ten}: khối mốc không có bảng năm`);
      kiem(duKien(nhac).some((d) => d.includes(`Năm ${chon}`)), `${ten}: không có dữ kiện của năm ${chon}`);
      if (kem) kiem(duKien(nhac).some((d) => d.includes(`Năm ${kem}`)), `${ten}: không có dữ kiện của năm ${kem}`);
      kiem(/KẾT LUẬN/u.test(nhac) && nhac.includes('"direction" của claims[0]'), `${ten}: không có kết luận cho năm đã chọn`);
      if (cau.startsWith('Bao giờ')) {
        const dau = ds.find((x) => x.muc.includes('thuận'));
        if (dau) kiem(dau.nam === chon, `${ten}: đọc năm ${chon}, năm thuận sớm nhất là ${dau.nam}`);
      }

      // "Vì sao" đọc lại đúng những năm ấy
      if (a.r.meta && a.r.van) {
        traLoiGia = () => 'Vì phần này có chỗ dựa rõ. Chỗ dựa ấy theo bạn lâu dài.';
        const b = await luotCu(laSo, 'Vì sao lại vậy?', {
          luotTruoc: a.r.meta,
          lichSu: [
            { vaiTro: 'nguoi-dung', noiDung: cau },
            { vaiTro: 'tro-ly', noiDung: a.r.van },
          ],
        } as Partial<Vao>);
        const lai = docLoiNhac(b.nhac[0] ?? '');
        kiem(lai.chon === chon && lai.ds.length === ds.length, `${ten} rồi "vì sao": đọc năm ${lai.chon}, lượt trước đọc năm ${chon}`);
      }

      traLoiGia = () => `Bạn để ý năm ${chon + 40}. Năm ấy phần này khác hẳn những năm quanh đó.`;
      kiem((await luotCu(laSo, cau)).nhac.length > 1, `${ten}: nói năm ${chon + 40} mà vẫn cho qua`);
      traLoiGia = () => `Bạn để ý năm ${chon}. Sau Tết năm ấy là lúc phần này khác hẳn.`;
      kiem((await luotCu(laSo, cau)).nhac.length > 1, `${ten}: nói "sau Tết" trong khi chỉ đọc tới năm mà vẫn cho qua`);
    }

    // Hỏi chung thì vẫn phải có một kết luận, đọc ở cung Mệnh
    traLoiGia = () => 'Năm nay của bạn có chỗ dựa rõ. Chỗ dựa ấy đến từ chính cách sống của bạn.';
    const chung = await luot(laSo, 'Năm nay của tôi thế nào?');
    kiem(/Mình đã xem lá số:\n(?:\p{Lu}.*\n){1,3}- /u.test(chung.nhac[0] ?? '') && !/^Đang đọc kỹ:/mu.test(chung.nhac[0] ?? ''), `sinh ${sinh}: hỏi chung về năm nay mà không có kết luận nào`);
  }
}

/* ------------------------------------------------ E. đường kể chuyện hạn (CELES-120) */

const HOI_QUET = [
  'Bao giờ tôi có người yêu?', 'Bao giờ tôi lấy được chồng?', 'Năm nào tôi mua được nhà?', 'Năm nào tôi phải lo nhất?', 'Khi nào tiền bạc của tôi khá lên?',
  'Năm 2027 hay 2028 thì nên đổi việc?', 'Bao giờ tôi hết khổ?', '6 tháng tới tháng nào dễ kiếm tiền?', 'Tháng nào tôi nên đổi việc?', 'Tháng nào năm sau tôi phải cẩn thận?',
];
async function luotKe() {
  const xem = process.argv.includes('--xem');
  const la = [
    lapLaSo({ ngay: 12, thang: 4, nam: 1994, gio: 7, gioiTinh: 'nu' }), lapLaSo({ ngay: 25, thang: 9, nam: 1990, gio: 21, gioiTinh: 'nam' }),
    lapLaSo({ ngay: 7, thang: 11, nam: 1987, gio: 18, gioiTinh: 'nu' }), CAC_LA[3], CAC_LA[8], CAC_LA[17],
  ];
  for (const [i, laSo] of la.entries()) {
    for (const cau of HOI_QUET) {
      const ten = `kể, lá ${i + 1} «${cau}»`;
      traLoiGia = () => '';
      const a = await luot(laSo, cau);
      const nhac = a.nhac[0] ?? '';
      const van = a.r.van ?? '';
      if (xem && i < 3) console.log(`\n[${i + 1}] ${cau}\n${van}`);
      kiem(nhac.includes('Mình đã xem lá số:') && !/KẾT LUẬN|Đang đọc kỹ|gần như ngang/u.test(nhac), `${ten}: vẫn đi đường cũ`);
      kiem(!timNhan(nhac).length && !timNhan(van).length, `${ten}: lọt nhãn nội bộ ${JSON.stringify([...timNhan(nhac), ...timNhan(van)]).slice(0, 120)}`);
      kiem(!/^- *$/mu.test(nhac) && !/undefined|NaN| {2}/u.test(van), `${ten}: có dòng trống`);
      const muc = cau.includes('háng') ? /tháng \d+/u : /năm 20\d\d/u;
      const cauDau = van.split(/(?<=[.?!])\s/u).slice(0, 2).join(' ');
      kiem(muc.test(cauDau), `${ten}: hai câu đầu không nói mốc nào: ${cauDau}`);
      if (/lo nhất|cẩn thận|khó nhất/u.test(cau)) kiem(!/^(?:Sớm nhất|Hợp nhất|Dễ chịu nhất)/u.test(van), `${ten}: hỏi quãng khó mà chỉ quãng dễ: ${cauDau}`);
      // Trả lời bằng chính bài ghép sẵn thì không được bị trả về
      traLoiGia = () => van;
      const b = await luot(laSo, cau);
      kiem(b.nhac.length === 1 && b.r.van === van, `${ten}: bài đúng dữ kiện mà bị trả về: ${van} >>> ${b.r.van}`);
      if (i < 3 && a.r.meta) {
        traLoiGia = () => '';
        const c = await luot(laSo, 'Vì sao lại vậy?', { luotTruoc: a.r.meta, lichSu: [{ vaiTro: 'nguoi-dung', noiDung: cau }, { vaiTro: 'tro-ly', noiDung: van }] } as Partial<Vao>);
        const chon = [...cauDau.matchAll(new RegExp(muc, 'gu'))].at(-1)?.[0];
        kiem(!!chon && (c.r.van ?? '').includes(chon), `${ten} rồi "vì sao": lượt sau không còn nói ${chon}: ${(c.r.van ?? '').slice(0, 120)}`);
      }
    }
  }
}

luotThang()
  .then(luotThat)
  .then(luotKe)
  .then(() => {
    if (loi.length) {
      console.log(`TRƯỢT ${loi.length}:`);
      for (const x of loi.slice(0, 40)) console.log(` - ${x}`);
      process.exit(1);
    }
    console.log(`Tất cả đạt (${dat} phép kiểm).`);
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
