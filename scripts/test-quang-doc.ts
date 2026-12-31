/**
 * CELES-102 (CEL-200 #18): câu hỏi đọc phần nào của lá số, và câu hỏi nhiều năm đọc quãng nào.
 *
 * Lỗi mà bài này canh: hỏi "tính cách của tôi" mà Celes tả năm nay; hỏi "mười năm tới" mà trả lời
 * cho riêng năm nay; hỏi "một, hai năm tới" mà nói cả mười năm. Offline, model là đồ giả.
 *
 * Bốn phần:
 *   A. Nét của 14 chính tinh: câu dẫn sách phải có nguyên văn ở đúng dòng (bỏ qua khi máy không có kho sách).
 *   B. Bảng câu hỏi → lớp được đọc.
 *   C. Quãng nhiều năm: quét 40 lá, mọi tuổi, mọi độ dài quãng.
 *   D. Lượt thật với model giả: dữ kiện đưa cho Celes, câu "vì sao" ngay sau đó, năm được phép nói.
 */
import { quangCua } from '../lib/rag/focused/chay-ke-han';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

process.env.CELES_FOCUSED_CHAT = '1';
process.env.GROQ_API_KEY = 'khoa-gia-test';
process.env.CELES_META_KHOA = 'khoa-meta-test';

import { cungDaiVan, lapLaSo, type LaSo } from '../lib/tuvi/ansao';
import { bayGioAm } from '../lib/tuvi/bay-gio';
import { saoChinhTheoCung } from '../lib/rag/boi-canh-la-so';
import { lapKeHoach, soNamDuocHoi, type LopHan } from '../lib/rag/planner';
import { chonChang, docQuangNam } from '../lib/rag/focused/chang-van';
import type { MetaLuot } from '../lib/rag/focused/hieu-cau';
import { NET_CHINH_TINH, netCuaSao } from '../lib/rag/focused/net-chinh-tinh';
import { phanKhuon } from '../lib/rag/focused/phan-loai';
import { quangDocLuot, type QuangDocLuot } from '../lib/rag/focused/quang-doc';
import { traLoiFocused } from '../lib/rag/focused/tra-loi-focused';
import { phienBanHienTai } from '../lib/rag/tra-loi';

let dat = 0;
const loi: string[] = [];
function kiem(dung: boolean, moTa: string) {
  if (dung) dat++;
  else loi.push(moTa);
}

/* ------------------------------------------------ A. câu dẫn sách của nét sao */

const MUOI_BON = ['Tử Vi', 'Thiên Cơ', 'Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Liêm Trinh', 'Thiên Phủ', 'Thái Âm', 'Tham Lang', 'Cự Môn', 'Thiên Tướng', 'Thiên Lương', 'Thất Sát', 'Phá Quân'];

for (const sao of MUOI_BON) {
  const net = NET_CHINH_TINH[sao];
  kiem(!!net, `${sao}: chưa có nét`);
  if (!net) continue;
  kiem(net.nguon.length > 0, `${sao}: không có dòng sách nào`);
  for (const ds of ['M', 'V', 'D', 'B', 'H'])
    for (const biPha of [false, true]) {
      const n = netCuaSao(sao, ds, biPha);
      kiem(!!n && n.net.length > 10 && n.viec.length > 5, `${sao} ${ds}: nét hoặc việc rỗng`);
    }
}

{
  const kho = process.env.KHO_SACH_TUVI || 'D:/Tài liệu tử vi/markdown';
  if (!existsSync(kho)) console.log(`  đối chiếu sách: bỏ qua (không có ${kho})`);
  else {
    const chuan = (x: string) => x.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
    const sach = new Map<string, string[]>();
    let so = 0;
    for (const [sao, net] of Object.entries(NET_CHINH_TINH))
      for (const n of net.nguon) {
        if (!sach.has(n.sach)) sach.set(n.sach, readFileSync(join(kho, n.sach), 'utf8').split(/\r?\n/));
        const dong = sach.get(n.sach)![n.dong - 1] ?? '';
        const co = chuan(dong).includes(chuan(n.chu));
        kiem(co, `${sao}: ${n.sach}:${n.dong} không có nguyên văn «${n.chu}»`);
        if (co) so++;
      }
    console.log(`  đối chiếu sách: ${so} câu dẫn có nguyên văn`);
  }
}

/* ------------------------------------------------ B. câu hỏi → lớp được đọc */

const LA_THU = lapLaSo({ ngay: 12, thang: 7, nam: 1996, gio: 9, gioiTinh: 'nu' });
const SAO = saoChinhTheoCung(LA_THU);

function lop(cauHoi: string): { quang: QuangDocLuot; lopHan: readonly LopHan[] } {
  const keHoach = lapKeHoach({ cauHoi, saoTheoCung: SAO, namXem: 2026, thangXem: 11, namNay: 2026 });
  const { khuon } = phanKhuon({ cauHoi, keHoach, doiTuong: null });
  return {
    quang: quangDocLuot({ cauHoi, khuon, keHoach, coThang: keHoach.phamViThoiGian === 'thang' }),
    lopHan: keHoach.lopHan,
  };
}

const BA_LOP = 'han ban-menh+dai-van+luu-nien';
const DAI_VAN = 'han ban-menh+dai-van';
const BANG: [cau: string, ra: string][] = [
  // Con người mình, nghề hợp: lá số gốc, tả chân dung
  ['Tính cách của tôi thế nào?', 'goc chan-dung'],
  ['Tôi là người như thế nào?', 'goc chan-dung'],
  ['Điểm mạnh điểm yếu của tôi là gì?', 'goc chan-dung'],
  ['Tôi hợp nghề gì?', 'goc chan-dung'],
  ['tinh cach cua toi the nao', 'goc chan-dung'],
  // Thể trạng bẩm sinh: lá số gốc, cung Tật Ách và Mệnh; hỏi có mốc năm thì vẫn đọc hạn
  ['Sức khoẻ của tôi có gì cần chú ý?', 'goc chieu'],
  ['Tôi cần để ý bệnh gì?', 'goc chieu'],
  ['Tôi dễ mắc bệnh gì?', 'goc chieu'],
  // Cả đời có hay không: lá số gốc, có kết luận chiều
  ['Số tôi có giữ được tiền không?', 'goc chieu'],
  // Phần đời đang thế nào mà không nói thời gian: người hỏi muốn biết bây giờ
  ['Công việc của tôi thế nào?', BA_LOP],
  ['Sức khoẻ của tôi thế nào?', BA_LOP],
  ['Tôi đang rất mệt mỏi, chẳng muốn làm gì', BA_LOP],
  // Hỏi "bao giờ": quãng nhiều năm trong câu là hoàn cảnh
  ['Mấy năm nay tôi thua lỗ, bao giờ mới khá lên?', BA_LOP],
  // Nhiều năm: đại vận
  ['Mười năm tới công việc của tôi ra sao?', DAI_VAN],
  ['Mấy năm nay công việc của tôi thế nào?', DAI_VAN],
  ['Tương lai công việc của tôi thế nào?', DAI_VAN],
  ['Đại vận này công việc của tôi thế nào?', DAI_VAN],
  // Để nguyên cách đọc cũ
  ['Tôi có được tăng lương không?', 'giu'],
  ['Cung Phu Thê là gì?', 'giu'],
  ['Thiên Cơ nghĩa là gì?', 'giu'],
  ['Năm nay công việc của tôi thế nào?', 'giu'],
  ['Năm 2028 công việc của tôi thế nào?', 'giu'],
  ['Tháng 3 công việc của tôi thế nào?', 'giu'],
  ['Tôi có nên nghỉ việc không?', 'giu'],
  ['Bao giờ tôi lấy chồng?', 'giu'],
];
for (const [cau, mong] of BANG) {
  const { quang: q } = lop(cau);
  const ra = q.tang === 'goc' ? `goc ${q.loiGoc}` : q.tang === 'han' ? `han ${q.lopHan.join('+')}` : 'giu';
  kiem(ra === mong, `«${cau}» đọc ${ra}, phải là ${mong}`);
}

/** Mỗi câu: số năm hiểu được (dương = về sau, âm = tới nay) */
const SO_NAM: [cau: string, so: number | null][] = [
  ['Mười năm tới công việc của tôi ra sao?', 10],
  ['Ba năm tới tôi nên chuẩn bị gì?', 3],
  ['Tôi có nên nhảy việc trong một, hai năm tới không?', 2],
  ['Hai năm nay công việc của tôi thế nào?', -2],
  ['Mấy năm nay công việc của tôi thế nào?', -5],
  ['Vận may năm tới của tôi thế nào?', null],
  ['Năm nay công việc của tôi thế nào?', null],
];
for (const [cau, so] of SO_NAM) kiem(soNamDuocHoi(cau) === so, `«${cau}» hiểu là ${soNamDuocHoi(cau)} năm, phải là ${so}`);
for (const c of ['Vận mười năm này tiền bạc của tôi thế nào?', 'Mười năm này công việc của tôi thế nào?', '10 năm này tôi có khá không?', 'Vận 10 năm nay của tôi ra sao?'])
  kiem(docQuangNam(c).so === 0, `«${c}» hỏi đại vận đang đi, không hỏi mười năm đã qua`);
for (const c of ['Mười năm nay tôi vất vả quá', 'Ba năm nay tôi làm gì cũng hỏng']) kiem(docQuangNam(c).so < 0, `«${c}» hỏi chuyện đã qua`);
kiem(docQuangNam('Đại vận sau của tôi thế nào?').vanSau === true, '«Đại vận sau» phải đọc đại vận kế tiếp');

/* ------------------------------------------------ C. quãng nhiều năm */

const CAC_LA: LaSo[] = [];
for (let i = 0; i < 40; i++)
  CAC_LA.push(lapLaSo({ ngay: 1 + ((i * 7) % 28), thang: 1 + ((i * 5) % 12), nam: 1950 + ((i * 11) % 56), gio: (i * 5) % 24, gioiTinh: i % 2 ? 'nam' : 'nu' }));

let quet = 0;
for (const laSo of CAC_LA) {
  const sinh = laSo.thongTin.amLich.nam;
  // Trước đại vận đầu thì chưa có quãng nào để đọc
  const mo = sinh + Math.min(...laSo.cungs.map((c) => c.daiVan?.tuTuoi ?? 99)) - 1;
  for (let nam = sinh + 12; nam <= sinh + 75; nam++) {
    const o = `sinh ${sinh}, xem ${nam}`;
    const dvNay = cungDaiVan(laSo, nam - sinh + 1)?.daiVan;
    assert.ok(dvNay, o);
    const het = sinh + dvNay.denTuoi - 1;
    for (const so of [10, 5, 3, 2, -2, -3, -5, -10]) {
      const c = chonChang(laSo, nam, { so });
      quet++;
      if (!c) {
        loi.push(`${o}, ${so} năm: không chọn được quãng`);
        continue;
      }
      const { chinh, khac } = c;
      const dung: [boolean, string][] = [
        [c.namDoc >= chinh.tuNam && c.namDoc <= chinh.denNam, 'năm đọc nằm ngoài quãng chính'],
        [!khac || (khac.viTri === 'sau' ? khac.tuNam === chinh.denNam + 1 : khac.denNam === chinh.tuNam - 1), 'hai quãng không nối nhau'],
        [c.cap === (Math.abs(so) === 2 ? 'nam' : 'dai-van'), `đọc theo ${c.cap}`],
        [c.lopHan.includes('luu-nien') === (c.cap === 'nam'), 'lớp hạn không khớp với quãng'],
      ];
      // Mọi năm được hỏi phải có trong quãng đọc, trừ phần đại vận cũ sắp hết đã nói rõ là sắp hết
      const tu = so > 0 ? nam + 1 : nam + so + 1;
      const den = so > 0 ? nam + so : nam;
      const thieu: number[] = [];
      for (let y = tu; y <= den; y++) {
        const phu = [chinh, ...(khac ? [khac] : [])].some((x) => y >= x.tuNam && y <= x.denNam);
        if (!phu && !(c.hetNam && y <= c.hetNam) && y >= mo) thieu.push(y);
      }
      dung.push([!thieu.length, `bỏ sót năm ${thieu.join(', ')}`]);
      // Đại vận đang chạy còn tối đa một năm mà câu hỏi nhìn xa hơn: phải đọc đại vận kế
      if (so > 2 && nam + so > het) dung.push([(chinh.tuNam > nam) === (het - nam <= 1 && so - (het - nam) > het - nam + 1), 'chọn sai đại vận chính']);
      for (const [ok, moTa] of dung) kiem(ok, `${o}, ${so} năm: ${moTa}`);
    }
  }
}
console.log(`  quãng nhiều năm: ${quet} ca`);

/* ------------------------------------------------ D. lượt thật với model giả */

let loiNhac: string[] = [];
let traLoiGia: (user: string) => string = () => '';
globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
  const u = String(url instanceof Request ? url.url : url);
  if (!u.includes('api.groq.com')) return new Response('khong co mang trong test', { status: 500 });
  const msgs = (JSON.parse(String(init?.body ?? '{}')).messages ?? []) as { role: string; content: string }[];
  const user = msgs.filter((m) => m.role === 'user').pop()?.content ?? '';
  loiNhac.push(user);
  // Đường kể chuyện nhận chữ trơn; đường cũ nhận khối JSON
  const noiDung = user.includes('Mình đã xem lá số:') ? traLoiGia(user) : JSON.stringify({
    answer: traLoiGia(user),
    claims: [
      {
        claim: 'Phần này có chỗ dựa và có chỗ vướng',
        evidenceIds: [/^(F\d{3})\./m.exec(user)?.[1] ?? 'F001'],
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
  return { r: r as { van?: string; loi?: string; meta?: MetaLuot }, nhac: loiNhac };
}

const duKien = (user: string): string[] => user.split('\n').filter((d) => /^F\d{3}\. /.test(d));
const CO_HAN = /đại vận|tiểu hạn|lưu tinh|lưu tứ hoá|Năm \d{4}/iu;

/** Phần đề của đường kể chuyện: từ "Mình đã xem lá số:" tới trước lời nhắn. */
const phanDe = (user: string) => (user.split('Mình đã xem lá số:')[1] ?? '').split('Celes nhắn:')[0];
const chuyenCuaDe = (user: string) => phanDe(user).split('\n').map((d) => d.replace(/^- /, '').trim()).filter((d) => d && !d.startsWith('Những điều vừa nói ở trên'));
/** Model giả ngoan: chép lại câu trả lời và hai ý đầu của đề. */
const nhaiDe = (user: string) => chuyenCuaDe(user).slice(0, 3).join(' ');

async function luotThat() {
  const cacLa = [LA_THU, CAC_LA[3], CAC_LA[8], CAC_LA[17]];
  const thuong = 'Phần này có chỗ dựa rõ. Chỗ dựa ấy đến từ chính cách sống của bạn.';

  for (const laSo of cacLa) {
    const sinh = laSo.thongTin.amLich.nam;

    // Lá số gốc: không dòng dữ kiện nào nói tới năm hay đại vận, và "vì sao" ngay sau đó đọc lại đúng chỗ ấy
    for (const cau of ['Tính cách của tôi thế nào?', 'Tôi hợp nghề gì?', 'Số tôi có giữ được tiền không?']) {
      traLoiGia = () => thuong;
      const a = await luot(laSo, cau, {}, true);
      const lech = duKien(a.nhac[0] ?? '').filter((d) => CO_HAN.test(d));
      kiem(a.nhac.length === 1 && !!a.r.meta?.goc, `sinh ${sinh} «${cau}»: ${a.nhac.length} lượt gọi, ${a.r.loi ?? 'không ghi là đọc lá số gốc'}`);
      kiem(!lech.length, `sinh ${sinh} «${cau}»: dữ kiện vẫn có hạn: ${lech[0]?.slice(0, 90)}`);
      await viSao(laSo, cau, a, true);

      // Đường kể chuyện: một lượt gọi, ghi là đọc lá số gốc, và "vì sao" vẫn kể đúng các chuyện vừa kể
      traLoiGia = nhaiDe;
      const ke = await luot(laSo, cau);
      kiem(ke.nhac.length === 1 && !!ke.r.meta?.goc && !ke.r.loi, `sinh ${sinh} «${cau}» đường kể: ${ke.nhac.length} lượt gọi, ${ke.r.loi ?? 'không ghi là đọc lá số gốc'}`);
      kiem(!CO_HAN.test(phanDe(ke.nhac[0] ?? '')), `sinh ${sinh} «${cau}» đường kể: đề vẫn có hạn`);
      const tiep = await luot(laSo, 'Vì sao lại vậy?', {
        luotTruoc: ke.r.meta,
        lichSu: [{ vaiTro: 'nguoi-dung', noiDung: cau }, { vaiTro: 'tro-ly', noiDung: ke.r.van ?? '' }],
      } as Partial<Vao>);
      const cu = new Set(chuyenCuaDe(ke.nhac[0] ?? ''));
      const moi = chuyenCuaDe(tiep.nhac[0] ?? '');
      kiem(moi.length > 0 && moi.every((x) => cu.has(x)), `sinh ${sinh} «${cau}» đường kể rồi "vì sao": kể chuyện khác: ${moi.find((x) => !cu.has(x))?.slice(0, 90) ?? 'không có chuyện nào'}`);
    }

    // Nhiều năm: nói tuổi và năm của mọi quãng đã đọc thì qua, nói năm ngoài quãng thì phải viết lại
    for (const [cau, so] of [
      ['Mười năm tới công việc của tôi ra sao?', 10],
      ['Mấy năm nay công việc của tôi thế nào?', -5],
      ['Tôi có nên nhảy việc trong một, hai năm tới không?', 2],
      ['Đại vận sau công việc của tôi thế nào?', 0],
    ] as const) {
      const c = chonChang(laSo, HOM_NAY.nam, so ? { so } : { so: 10, vanSau: true });
      assert.ok(c);
      const noi = [c.chinh, ...(c.khac ? [c.khac] : [])].map((x) =>
        c.cap === 'nam' ? `Năm ${x.tuNam} công việc có việc để làm.` : `Quãng ${x.ten.replace('đại vận ', '')}, từ năm ${x.tuNam} tới năm ${x.denNam}, công việc có việc để làm.`
      );
      traLoiGia = () => noi.join(' ');
      const a = await luot(laSo, cau, {}, true);
      kiem(a.nhac.length === 1 && !a.r.loi, `sinh ${sinh} «${cau}»: câu nói đúng năm của quãng bị trả về (${a.nhac.length} lượt gọi, ${a.r.loi ?? ''})`);
      const nhac = a.nhac[0] ?? '';
      kiem(nhac.includes(`Đang đọc: ${c.chinh.ten}`), `sinh ${sinh} «${cau}»: không ghi đang đọc ${c.chinh.ten}`);
      if (c.khac) kiem(new RegExp(`^(Sau|Trước) đó là ${c.khac.ten}[^\\n]*Kết luận cho`, 'mu').test(nhac), `sinh ${sinh} «${cau}»: thiếu kết luận của ${c.khac.ten}`);
      if (c.cap === 'dai-van') {
        const nam = duKien(nhac).filter((d) => /Năm \d{4}|tiểu hạn|lưu tinh/iu.test(d));
        kiem(!nam.length, `sinh ${sinh} «${cau}»: dữ kiện vẫn đọc riêng một năm: ${nam[0]?.slice(0, 90)}`);
      } else {
        for (const x of [c.chinh, c.khac!]) kiem(duKien(nhac).some((d) => d.includes(`Năm ${x.tuNam}`)), `sinh ${sinh} «${cau}»: không có dữ kiện năm ${x.tuNam}`);
      }
      await viSao(laSo, cau, a, true);

      traLoiGia = () => `Công việc có việc để làm. Tới năm ${c.chinh.denNam + 31} thì khác hẳn.`;
      const sai = await luot(laSo, cau, {}, true);
      kiem(sai.nhac.length > 1, `sinh ${sinh} «${cau}»: nói năm ${c.chinh.denNam + 31} mà vẫn cho qua`);

      // Đường kể chuyện hạn: đề phải gọi tên đúng mọi quãng, và "vì sao" ngay sau đó vẫn đọc đúng các quãng ấy
      const { cacQuang, mocChung } = quangCua(c, cau, HOM_NAY.nam);
      // Mọi quãng cùng một kết luận thì gộp thành một câu với tên chung ("hai năm tới")
      const goiTen = (chu: string, moc: string) => chu.toLowerCase().includes(moc) || (!!mocChung && chu.toLowerCase().includes(`${mocChung} `));
      const ke = await luot(laSo, cau);
      kiem(ke.nhac.length > 1, `sinh ${sinh} «${cau}»: đường kể hạn cho qua năm ${c.chinh.denNam + 31}`);
      const de = ke.nhac[0] ?? '';
      kiem(/^Mình đã xem lá số:/mu.test(de), `sinh ${sinh} «${cau}»: không đi đường kể hạn`);
      for (const q of cacQuang) kiem(goiTen(de.split('Mình đã xem lá số:')[1] ?? '', q.moc), `sinh ${sinh} «${cau}»: đề không nhắc ${q.moc}`);
      const tiep = await luot(laSo, 'Vì sao lại vậy?', {
        luotTruoc: ke.r.meta,
        lichSu: [{ vaiTro: 'nguoi-dung', noiDung: cau }, { vaiTro: 'tro-ly', noiDung: ke.r.van ?? '' }],
      } as Partial<Vao>);
      for (const q of cacQuang) kiem(goiTen((tiep.nhac[0] ?? '').split('Mình đã xem lá số:')[1] ?? '', q.moc), `sinh ${sinh} «${cau}» rồi "vì sao": đề không nhắc ${q.moc}`);
    }
  }

  async function viSao(laSo: LaSo, cau: string, a: Awaited<ReturnType<typeof luot>>, boKeHan = false) {
    if (!a.r.meta || !a.r.van) {
      loi.push(`«${cau}»: lượt đầu không có dấu ký để hỏi tiếp`);
      return;
    }
    traLoiGia = () => 'Vì phần này có chỗ dựa rõ. Chỗ dựa ấy theo bạn lâu dài.';
    const b = await luot(laSo, 'Vì sao lại vậy?', {
      luotTruoc: a.r.meta,
      lichSu: [
        { vaiTro: 'nguoi-dung', noiDung: cau },
        { vaiTro: 'tro-ly', noiDung: a.r.van },
      ],
    } as Partial<Vao>, boKeHan);
    const doc = (user: string) => /^Đang đọc: ([^\n]+)$/mu.exec(user)?.[1];
    const truoc = new Set(duKien(a.nhac[0] ?? '').map((d) => d.slice(6)));
    const la = duKien(b.nhac[0] ?? '').filter((d) => !truoc.has(d.slice(6)));
    kiem(doc(b.nhac[0] ?? '') === doc(a.nhac[0] ?? ''), `«${cau}» rồi "vì sao": đọc ${doc(b.nhac[0] ?? '')}, lượt trước đọc ${doc(a.nhac[0] ?? '')}`);
    kiem(!la.length, `«${cau}» rồi "vì sao": có dữ kiện lượt trước không có: ${la[0]?.slice(0, 90)}`);
  }
}

/** Năm lượt từng lệch ngày 31/12: câu nối quên năm, câu "sao…" rơi về đường giảng khái niệm, câu hỏi nghề hai vế */
async function luotTungLech() {
  const hoi = async (sinh: Parameters<typeof lapLaSo>[0], cau: string, truoc?: string) => {
    const lichSu = truoc ? [{ vaiTro: 'nguoi-dung', noiDung: truoc }, { vaiTro: 'tro-ly', noiDung: 'Năm 2027 có người đỡ, nhưng giấy tờ dễ kẹt.' }] : [];
    traLoiGia = () => 'Năm này bạn làm được việc, chỉ mệt vì phải giải thích nhiều lần với người ngoài.';
    const o = await luot(lapLaSo(sinh), cau, { lichSu } as Partial<Vao>);
    const de = o.nhac.at(-1) ?? '';
    return { de, ke: de.includes('Mình đã xem lá số:'), nam: Number(/năm (20\d\d) là \d+ tuổi/u.exec(de)?.[1] ?? 0) };
  };
  const nu94 = { ngay: 12, thang: 4, nam: 1994, gio: 7, gioiTinh: 'nu' } as const;
  const nam90 = { ngay: 25, thang: 9, nam: 1990, gio: 21, gioiTinh: 'nam' } as const;
  const viec27 = 'Năm 2027 công việc của tôi thế nào?';
  for (const [sinh, cau, truoc, nam] of [
    [nam90, 'Sao hai năm nay tôi làm gì cũng hỏng?', undefined, 2026],
    [nu94, 'Sao lại thế?', viec27, 2027],
    [nu94, 'Vậy tôi phải làm gì?', viec27, 2027],
    [nu94, 'Còn năm sau nữa thì sao?', viec27, 2028],
    [nu94, 'Năm tiếp theo thì sao?', viec27, 2028],
    [nu94, 'Còn năm sau nữa thì sao?', 'Năm nay công việc của tôi thế nào?', 2028],
  ] as const) {
    const o = await hoi(sinh, cau, truoc);
    kiem(o.ke && o.nam === nam, `«${cau}» sau «${truoc ?? 'không câu nào'}»: phải kể hạn năm ${nam}, ra ke=${o.ke} năm ${o.nam}`);
  }
  for (const [cau, dau] of [
    ['Tôi hợp làm sếp hay làm nhân viên?', /Bạn hợp làm sếp hơn làm nhân viên\./u],
    ['Tôi hợp làm chủ hay làm thuê?', /Bạn hợp tự làm chủ hơn đi làm thuê\./u],
  ] as const) {
    const o = await hoi(nu94, cau);
    kiem(o.ke && dau.test(o.de), `«${cau}» phải chọn hẳn một bên`);
  }
  for (const cau of ['Hoá Kỵ nghĩa là gì?', 'Vì sao Tử Vi ở Ngọ lại tốt?']) kiem(!(await hoi(nu94, cau)).ke, `«${cau}» là câu giảng, không kể hạn`);
}

luotThat()
  .then(luotTungLech)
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
