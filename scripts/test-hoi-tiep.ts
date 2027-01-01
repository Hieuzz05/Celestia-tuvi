/**
 * HỎI TIẾP TRONG MỘT ĐOẠN HỘI THOẠI (CEL-211, 31/12/2026).
 *
 * Bộ đo cũ chỉ hỏi từng câu rời nên không thấy: hỏi năm 2027 rồi hỏi tiếp thì Celes quên năm, quên người ta đang
 * thất nghiệp, hỏi "tất cả" thì chỉ xem một chuyện. Bài này chạy cả đoạn qua đúng đường thật với model giả, trên năm
 * lá mẫu, và soi phần gửi cho model ở TỪNG lượt.
 */
process.env.CELES_FOCUSED_CHAT = '1';
process.env.GROQ_API_KEY = 'khoa-gia-test';
process.env.CELES_META_KHOA = 'khoa-meta-test';

import { lapLaSo, type LaSo } from '../lib/tuvi/ansao';
import { bayGioAm } from '../lib/tuvi/bay-gio';
import { traLoiFocused } from '../lib/rag/focused/tra-loi-focused';
import { phienBanHienTai } from '../lib/rag/tra-loi';
import { cacChuyenHoi, tinhTrang } from '../lib/rag/focused/nhieu-chuyen';
import { themChuNam } from '../lib/rag/focused/nam-tran';
import { canhCuaHoiThoai } from '../lib/rag/focused/cau-theo-canh';
import { THU_TU_HOA } from '../lib/tuvi/tu-hoa-han';
import { KHO, VIEC_LUC_TIM_VIEC } from '../lib/tuvi/nghia-sao-hoa';
import { timNhan } from './cham/loi-celes';

let nhac: string[] = [];
globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
  const u = String(url instanceof Request ? url.url : url);
  if (!u.includes('api.groq.com')) return new Response('khong mang', { status: 500 });
  const msgs = (JSON.parse(String(init?.body ?? '{}')).messages ?? []) as { role: string; content: string }[];
  const user = msgs.filter((m) => m.role === 'user').pop()?.content ?? '';
  nhac.push(user);
  return new Response('hong', { status: 500 });
}) as typeof fetch;


const LA: Record<string, LaSo> = {
  a: lapLaSo({ ngay: 14, thang: 3, nam: 1990, gio: 4, gioiTinh: 'nu' }),
  b: lapLaSo({ ngay: 30, thang: 1, nam: 1999, gio: 2, gioiTinh: 'nam' }),
  c: lapLaSo({ ngay: 19, thang: 6, nam: 1979, gio: 11, gioiTinh: 'nam' }),
  d: lapLaSo({ ngay: 8, thang: 11, nam: 1995, gio: 20, gioiTinh: 'nu' }),
  e: lapLaSo({ ngay: 23, thang: 9, nam: 1986, gio: 15, gioiTinh: 'nam' }),
};

let dat = 0;
const hong: string[] = [];
const kiem = (ten: string, ok: boolean, them = '') => { if (ok) dat += 1; else hong.push(`${ten}${them ? `: ${them}` : ''}`); };
const bang = (ten: string, co: unknown, can: unknown) => kiem(ten, JSON.stringify(co) === JSON.stringify(can), `ra ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);

const VIEC_DANG_LAM = THU_TU_HOA.flatMap((h) => Object.values(KHO[h]).flatMap((c) => (c?.viec ? [c.viec] : [])));
const VIEC_TIM = THU_TU_HOA.flatMap((h) => Object.values(VIEC_LUC_TIM_VIEC[h]));

interface Luot { hoi: string; de: string; van: string }

async function noiChuyen(laSo: LaSo, cac: string[], ngay = '2026-12-31'): Promise<Luot[]> {
  const lichSu: { vaiTro: 'nguoi-dung' | 'tro-ly'; noiDung: string }[] = [];
  let luotTruoc: unknown;
  const ra: Luot[] = [];
  for (const cauHoi of cac) {
    nhac = [];
    let lanTra = 0;
    const r = (await traLoiFocused(
      { laSo, namXem: 2026, thangXem: 11, ghiNhatKy: false, dungModelPhanLoai: false, cauHoi, chartHashLaSo: 'la-thu', userId: 'nguoi-thu', lichSu: [...lichSu], luotTruoc } as never,
      phienBanHienTai, async () => [], bayGioAm(new Date(`${ngay}T05:00:00Z`)),
      { truyHoi: async () => { lanTra += 1; return { daChon: [], ungVien: [], khoTrong: true, doTreMs: 0 } as never; } }
    )) as { van?: string; meta?: unknown };
    const de = nhac.find((n) => n.includes('Mình đã xem lá số:')) ?? '';
    // Lời kể chỉ dựa vào lá số: tra kho sách là bắt người hỏi chờ thêm hơn 3 giây vô ích
    if (de) kiem(`"${cauHoi}": không tra kho sách`, lanTra === 0, `tra ${lanTra} lần`);
    ra.push({ hoi: cauHoi, de: de.slice(Math.max(0, de.indexOf('Mình đã xem lá số:'))), van: r.van ?? '' });
    lichSu.push({ vaiTro: 'nguoi-dung', noiDung: cauHoi }, { vaiTro: 'tro-ly', noiDung: r.van ?? '' });
    luotTruoc = r.meta;
  }
  return ra;
}

const CO_CHUYEN: Record<string, RegExp> = {
  viec: /công việc|tìm việc|chỗ làm|việc làm|đi làm/iu,
  tien: /tiền/iu,
  tinh: /hai người|vợ chồng|người yêu/iu,
  nhaMinh: /trong nhà|cha mẹ|bố mẹ/iu,
  khoe: /sức khoẻ|sức khỏe|mệt|khoẻ|ngủ|người/iu,
};

async function main() {
  /* ---------------- hàm thuần */
  bang('kể tên ba chuyện + tất cả', cacChuyenHoi('ý tôi là tất cả: từ sự nghiệp, tình cảm, gia đình,...'), ['viec', 'tinh', 'gia-dinh', 'tien']);
  bang('tổng quan', cacChuyenHoi('tổng quan 2027 của tôi thế nào'), ['viec', 'tien', 'tinh', 'gia-dinh']);
  bang('hai chuyện', cacChuyenHoi('còn sức khoẻ và công việc?'), ['khoe', 'viec']);
  bang('ba chuyện không có tất cả', cacChuyenHoi('Năm sau tiền bạc, tình cảm, sức khoẻ của mình ra sao'), ['tien', 'tinh', 'khoe']);
  for (const c of ['tổng quan công việc 2027', 'Năm 2027 tình cảm của tôi thế nào', 'công việc có ảnh hưởng tới gia đình không', 'Tôi nên lo tiền bạc hay tình cảm trước?', 'Bao giờ công việc và tiền bạc khá lên?', 'Tôi có nên nghỉ việc không', 'Năm nay của tôi thế nào'])
    bang(`một chuyện: ${c}`, cacChuyenHoi(c), null);
  for (const [vao, ra] of [
    ['tổng quan 2027 của tôi thế nào', 'tổng quan năm 2027 của tôi thế nào'],
    ['công việc năm 2027 thế nào', 'công việc năm 2027 thế nào'],
    ['tôi sinh 1999', 'tôi sinh 1999'], ['tôi có 2027 triệu', 'tôi có 2027 triệu'], ['tháng 5/2027', 'tháng 5/2027'],
  ]) bang(`chữ năm: ${vao}`, themChuNam(vao, 2026), ra);
  const noi = (...c: string[]) => c.map((noiDung) => ({ vaiTro: 'nguoi-dung' as const, noiDung }));
  bang('nhớ đang thất nghiệp', canhCuaHoiThoai('tổng quan 2027 thế nào', null, noi('tôi đang thất nghiệp')), 'mat-viec');
  bang('có việc rồi thì thôi', canhCuaHoiThoai('công việc 2027 thế nào', 'viec', noi('tôi đang thất nghiệp', 'mình có việc mới rồi')), null);
  bang('hỏi tình cảm thì không dính cảnh mất việc', canhCuaHoiThoai('tình cảm thế nào', 'tinh', noi('tôi đang thất nghiệp')), null);

  for (const [cau, truoc, ra] of [
    ['tình cảm của tôi thế nào', [], null], ['công việc năm sau thế này có ổn không', [], null],
    ['mình ế quá, bao giờ có người yêu', [], 'mot-minh'], ['mình vừa chia tay', [], 'mot-minh'],
    ['có nên chia tay không', [], 'co-doi'], ['vợ chồng mình thế nào', [], 'co-doi'],
    ['tổng quan năm sau đi', ['mình vừa chia tay'], 'mot-minh'], ['liệu có quay lại được không', ['mình vừa chia tay'], 'co-doi'],
    ['năm sau thế nào', ['mình vừa chia tay', 'mình có người yêu mới rồi'], 'co-doi'],
  ] as const) bang(`đang có ai chưa: ${cau}`, tinhTrang(cau, noi(...truoc)), ra);

  /* ---------------- cả đoạn, năm lá */
  let coThang = 0;
  for (const [ten, laSo] of Object.entries(LA)) {
    const doan: [string, string[]][] = [
      ['thất nghiệp', ['tôi đang thất nghiệp, tình hình công việc năm 2027 của tôi thế nào', 'tổng quan 2027 của tôi thế nào', 'ý tôi là tất cả: từ sự nghiệp, tình cảm, gia đình,...']],
      ['thêm chuyện', ['Năm 2027 tình cảm của tôi thế nào', 'ý mình hỏi cả tiền bạc nữa', 'còn sức khoẻ và công việc?', 'nói rõ hơn đi']],
      ['có việc lại', ['Tôi vừa bị cho nghỉ việc, năm 2027 công việc ra sao?', 'mình có việc mới rồi, công việc năm 2027 thế nào']],
    ];
    // Lần lượt, không song song: `nhac` là biến chung của model giả.
    const that = await noiChuyen(laSo, doan[0][1]);
    const them = await noiChuyen(laSo, doan[1][1]);
    const lai = await noiChuyen(laSo, doan[2][1]);
    // Hỏi hạn thì căn cứ là Hoá của năm và của vận, gọi đủ tên cung, không lấy sao gốc ở Mệnh ra kể
    that.forEach((l, i) => {
      kiem(`lá ${ten}, thất nghiệp, lượt ${i + 1}: có phần của riêng năm 2027`, /của năm 2027|năm 2027 có|Trong năm, tháng \d+/.test(l.de), l.de.slice(0, 400));
      kiem(`lá ${ten}, thất nghiệp, lượt ${i + 1}: không kể nét gốc ở cung Mệnh`, !/Cung Mệnh của bạn có|tính bạn/iu.test(l.de), l.de.slice(0, 400));
      const thieu = l.de.split('\n').filter((c) => /mang (?:thêm )?Hóa \p{L}+/u.test(c) && !(/cung \p{Lu}/u.test(c) && /(?:năm|vận|tháng) /u.test(c)));
      kiem(`lá ${ten}, thất nghiệp, lượt ${i + 1}: Hoá nào cũng nói rõ của lớp nào, ở cung nào`, !thieu.length, thieu.join(' / '));
    });
    for (const [tenDoan, ds] of [['thất nghiệp', that], ['thêm chuyện', them], ['có việc lại', lai]] as const)
      ds.forEach((l, i) => {
        const n = `lá ${ten}, ${tenDoan}, lượt ${i + 1}`;
        kiem(`${n}: đi đường kể chuyện hạn`, !!l.de && !!l.van);
        kiem(`${n}: vẫn là năm 2027`, l.de.includes('2027') && !/2026|năm nay/.test(l.de), l.de.slice(0, 200));
        kiem(`${n}: không lọt nhãn nội bộ`, !timNhan(l.van).length, JSON.stringify(timNhan(l.van)));
        if (/Trong năm, tháng/.test(l.de)) coThang += 1;
      });
    const thang = await noiChuyen(laSo, ['tháng 1 này của tôi ra sao', 'còn tháng 2?', 'ý tôi hỏi cả tiền bạc nữa']);
    for (const i of [1, 2]) kiem(`lá ${ten}: hỏi tháng 2 thì lượt ${i + 1} vẫn là tháng 2`, /(?:tháng 2(?!\d)|\d\/2(?!\d))/ui.test(thang[i].de) && !/tháng [3-9](?!\d)(?! âm)|\d\/[3-9](?!\d)/iu.test(thang[i].de), JSON.stringify([thang[i].de.match(/.{0,40}(?:tháng [3-9](?!\d)(?! âm)|\d\/[3-9](?!\d)).{0,30}/u)?.[0], thang[i].de.slice(0, 90)]));
    const chiaTay = await noiChuyen(laSo, ['mình vừa chia tay, năm sau tình cảm thế nào', 'liệu có quay lại được không', 'thôi, cho mình xem tổng quan năm sau đi']);
    chiaTay.forEach((l, i) => kiem(`lá ${ten}, vừa chia tay, lượt ${i + 1}: vẫn năm 2027, không hỏi lại có ai chưa`, l.de.includes('2027') && !/2026|năm nay/.test(l.de) && !/nếu (?:bạn )?đang/iu.test(l.de), l.de.slice(0, 200)));
    const chuaBiet = await noiChuyen(laSo, ['năm sau tình cảm của tôi thế nào', 'nói rõ hơn đi']);
    chuaBiet.forEach((l, i) => kiem(`lá ${ten}, chưa biết có ai chưa, lượt ${i + 1}: nói cả hai trường hợp`, /Nếu bạn đang có người yêu/.test(l.de) && /nếu đang một mình/.test(l.de), l.de.slice(0, 200)));
    const thangNao = await noiChuyen(laSo, ['công việc năm 2027 của tôi thế nào', 'tháng nào tốt nhất cho công việc?']);
    kiem(`lá ${ten}: hỏi tháng nào thì vẫn là các tháng của 2027`, !!thangNao[1].de && !/(?<!của năm )2026|2028/.test(thangNao[1].de), thangNao[1].de.slice(0, 200));
    const thangDo = await noiChuyen(laSo, ['tổng quan năm 2027 của mình', 'tháng nào tốt nhất cho công việc?', 'vậy tháng đó nên làm gì'], '2027-01-01');
    kiem(`lá ${ten}: đang nói 2027 mà hỏi tháng nào thì không lấy tháng 1 (còn thuộc năm âm 2026)`, !!thangDo[1].de && !/2026|tháng 1(?!\d| âm)/u.test(thangDo[1].de), thangDo[1].de.slice(0, 300));
    const chon = (/chọn tháng (\d+)/u.exec(thangDo[1].de) ?? /(?<!Từ |tới )tháng (\d+)(?! âm)/iu.exec(thangDo[1].de))?.[1];
    kiem(`lá ${ten}: "tháng đó" là tháng vừa chỉ ra`, !!chon && new RegExp(`(?:tháng |\\d/)${chon}(?!\\d)`, 'iu').test(thangDo[2].de) && !/Năm nay|2026/.test(thangDo[2].de) && /công việc/.test(thangDo[2].de), thangDo[2].de.slice(0, 300));
    that.forEach((l, i) => kiem(`lá ${ten}, thất nghiệp, lượt ${i + 1}: không kể chuyện của người đang đi làm`, !VIEC_DANG_LAM.some((c) => l.de.includes(c)), VIEC_DANG_LAM.find((c) => l.de.includes(c))));
    kiem(`lá ${ten}: người đã có việc nghe chuyện ở chỗ làm`, !VIEC_TIM.some((c) => lai[1].de.includes(c)));
    for (const i of [1, 2]) for (const m of ['viec', 'tien', 'tinh', 'nhaMinh']) kiem(`lá ${ten}, lượt ${i + 1} hỏi tổng quan: có ${m}`, CO_CHUYEN[m].test(that[i].de) && CO_CHUYEN[m].test(that[i].van));
    for (const i of [2, 3]) for (const m of ['khoe', 'viec']) kiem(`lá ${ten}, hỏi sức khoẻ và công việc, lượt ${i + 1}: có ${m}`, CO_CHUYEN[m].test(them[i].de));
    kiem(`lá ${ten}: chưa biết có ai chưa thì phải nói "nếu"`, /Nếu bạn đang có người yêu/.test(that[2].de));
    kiem(`lá ${ten}: mỗi câu không mở lại bằng "Năm 2027"`, (that[2].de.match(/^Năm 2027/gmu) ?? []).length <= 1);
  }
  kiem('có lá mà chuyện chỉ của cả vận, và lúc ấy chỉ ra được tháng', coThang > 0);

  console.log(hong.length ? `HỎNG ${hong.length}, đạt ${dat}\n${hong.slice(0, 15).map((h) => `- ${h}`).join('\n')}` : `ĐẠT ${dat}/${dat} (tháng trong năm: ${coThang} lượt)`);
  process.exit(hong.length ? 1 : 0);
}
void main();
