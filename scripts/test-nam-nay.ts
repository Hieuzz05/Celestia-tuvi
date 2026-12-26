/**
 * CELES-102: "năm nay", "sang năm", "ra Tết", "tháng 1" trong một câu hỏi là năm nào, tháng nào.
 *
 * Quãng khó là từ 1/1 tới Tết: lịch treo tường đã sang năm mới, năm âm thì chưa. Ngoài quãng đó
 * mọi câu phải đọc y như trước. Toàn hàm thuần, không mạng. Lượt thật (model giả chép lại lời nhắc)
 * nằm ở `test-loi-dan-chat.ts`.
 *
 * Bốn phần:
 *   A. Ngày hôm nay theo giờ Việt Nam, không theo giờ của máy chủ (UTC).
 *   B. Bảng câu hỏi → năm và tháng được đọc, ở nhiều ngày khác nhau trong năm.
 *   C. Khối mốc thời gian đưa cho Celes: đọc năm mới trước Tết thì có đúng một lời nhắc.
 *   D. Canh tĩnh: mã chạy trên máy chủ không tự lấy năm từ đồng hồ máy.
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { lapLaSo } from '../lib/tuvi/ansao';
import { bayGioAm, namDuongHienTai, ngayDuongVietNam, type ThoiDiemAm } from '../lib/tuvi/bay-gio';
import { saoChinhTheoCung } from '../lib/rag/boi-canh-la-so';
import { lapKeHoach } from '../lib/rag/planner';
import { boiCanhThoiGian } from '../lib/rag/focused/phan-loai';
import { giaiTimeIntent } from '../lib/rag/focused/hieu-cau-truong';
import { khoiMoc } from '../lib/rag/focused/prompt';
import { namDuongCua } from '../lib/rag/focused/thang-am';

let dat = 0;
const loi: string[] = [];
function kiem(dung: boolean, moTa: string) {
  if (dung) dat++;
  else loi.push(moTa);
}

/* --------------------------------------------- A. ngày theo giờ Việt Nam */

{
  // 1h sáng 1/1/2027 ở Việt Nam, máy chủ vẫn còn ngày 31/12
  const giaoThua = new Date('2026-12-31T18:00:00Z');
  assert.deepEqual(ngayDuongVietNam(giaoThua), { nam: 2027, thang: 1, ngay: 1 });
  assert.equal(namDuongHienTai(giaoThua), 2027);
  assert.deepEqual(bayGioAm(giaoThua), { nam: 2026, thang: 11, ngay: 24 });
  // 0h30 mùng 1 Tết Đinh Mùi (6/2/2027)
  assert.deepEqual(bayGioAm(new Date('2027-02-05T17:30:00Z')), { nam: 2027, thang: 1, ngay: 1 });
  // Một phút trước giao thừa vẫn là năm cũ
  assert.equal(bayGioAm(new Date('2027-02-05T16:59:00Z')).nam, 2026);
  dat += 5;
}

/* ------------------------------------------- B. câu hỏi → năm, tháng đọc */

const SAO = saoChinhTheoCung(lapLaSo({ ngay: 15, thang: 4, nam: 1993, gio: 8, gioiTinh: 'nam' }));

const ngay = (iso: string): ThoiDiemAm => bayGioAm(new Date(`${iso}T05:00:00Z`));

/** Đọc câu bằng luật, đúng thứ tự đường chat chạy. */
function doc(cauHoi: string, iso: string) {
  const bayGio = ngay(iso);
  const keHoach = lapKeHoach({
    cauHoi,
    saoTheoCung: SAO,
    namXem: bayGio.nam,
    thangXem: bayGio.thang,
    namNay: namDuongCua(bayGio),
  });
  return { bayGio, keHoach, tg: boiCanhThoiGian({ cauHoi, keHoach, namXem: bayGio.nam, bayGio }) };
}

/** `thang`: "10/2027" = tháng dương, "âm 1/2027" = tháng âm, null = không hỏi tháng nào */
type Dong = [iso: string, cau: string, nam: number, thang?: string | null];

const BANG: Dong[] = [
  // Từ 1/1 tới Tết: "năm nay" là năm mới, "dạo này" là năm âm đang chạy
  ['2027-01-10', 'Năm nay công việc của tôi thế nào?', 2027, null],
  ['2027-01-10', 'Công việc của tôi thế nào?', 2027, null],
  ['2027-01-10', 'Sang năm công việc của tôi thế nào?', 2027, null],
  ['2027-01-10', 'Năm sau công việc của tôi thế nào?', 2027, null],
  ['2027-01-10', 'Dạo này công việc của tôi thế nào?', 2026, null],
  ['2027-01-10', 'Gần đây tôi hay mệt, sức khoẻ thế nào?', 2026, null],
  ['2027-01-10', 'Trước Tết tôi có nên nghỉ việc không?', 2026, null],
  ['2027-01-10', 'Ra Tết tôi có nên nghỉ việc không?', 2027, null],
  ['2027-01-10', 'Năm ngoái công việc của tôi thế nào?', 2026, null],
  ['2027-01-10', 'Năm 2026 công việc của tôi thế nào?', 2026, null],
  ['2027-01-10', 'Tháng này công việc của tôi thế nào?', 2026, '1/2027'],
  ['2027-01-10', 'Tháng 10 năm nay công việc của tôi thế nào?', 2027, '10/2027'],
  ['2027-01-10', 'Tháng 3 công việc của tôi thế nào?', 2027, '3/2027'],
  ['2027-01-10', 'Hồi tháng 12 tôi nghỉ việc, vì sao vậy?', 2026, '12/2026'],
  // Mùng 1 Tết trở đi: hai lịch trùng nhau
  ['2027-02-20', 'Năm nay công việc của tôi thế nào?', 2027, null],
  ['2027-02-20', 'Dạo này công việc của tôi thế nào?', 2027, null],
  ['2027-02-20', 'Sang năm công việc của tôi thế nào?', 2028, null],
  ['2027-02-20', 'Năm ngoái công việc của tôi thế nào?', 2026, null],
  // Cuối năm dương, trước 1/1: hai lịch cùng số năm
  ['2026-12-26', 'Năm nay công việc của tôi thế nào?', 2026, null],
  ['2026-12-26', 'Sang năm công việc của tôi thế nào?', 2027, null],
  ['2026-12-26', 'Ra Tết tôi có nên nghỉ việc không?', 2027, null],
  ['2026-12-26', 'Qua Tết tôi có nên nghỉ việc không?', 2027, null],
  ['2026-12-26', 'Tết tới tôi có nên nghỉ việc không?', 2027, null],
  ['2026-12-26', 'Tôi mua quà Tết biếu sếp, công việc có ổn không?', 2026, null],
  ['2026-12-26', 'Trước Tết tôi có nên nghỉ việc không?', 2026, null],
  ['2026-10-04', 'Năm tôi đi làm xa công việc thế nào?', 2026, null],
  ['2026-12-26', 'Tháng 1 công việc của tôi thế nào?', 2026, '1/2027'],
  ['2026-12-26', 'Hồi tháng 1 công việc của tôi thế nào?', 2025, '1/2026'],
  ['2026-12-26', 'Tháng 4 có nên đổi việc không?', 2027, '4/2027'],
  ['2026-12-26', 'Tháng 10 công việc của tôi thế nào?', 2026, '10/2026'],
  ['2026-12-26', 'Tháng Giêng công việc của tôi thế nào?', 2027, 'âm 1/2027'],
  ['2026-12-26', 'Tháng Chạp công việc của tôi thế nào?', 2026, 'âm 12/2026'],
  ['2026-12-26', 'Tháng 10 năm nay công việc của tôi thế nào?', 2026, '10/2026'],
  // Giữa năm: không được đẩy tháng đã qua sang năm sau khi người hỏi không nói gì về việc sắp làm
  ['2026-10-04', 'Tháng 10 công việc của tôi thế nào?', 2026, '10/2026'],
  ['2026-10-04', 'Tháng 3 công việc của tôi thế nào?', 2026, '3/2026'],
  ['2026-10-04', 'Tháng 3 tôi có nên cưới không?', 2027, '3/2027'],
  ['2026-04-20', 'Sau Tết công việc của tôi thế nào?', 2026, null],
  ['2026-10-04', 'Tháng 12 công việc của tôi thế nào?', 2026, '12/2026'],
];

for (const [iso, cau, nam, thang] of BANG) {
  const { tg } = doc(cau, iso);
  const m = tg.thang?.muc;
  const doDuoc = !m ? null : m.loai === 'thang-am' ? `âm ${m.thangAm}/${m.namAm}` : `${m.thang}/${m.nam}`;
  kiem(
    doDuoc === (thang ?? null) && tg.namHieuLuc === nam,
    `${iso} "${cau}": đọc năm ${tg.namHieuLuc}, tháng ${doDuoc}; phải là năm ${nam}, tháng ${thang ?? null}`
  );
}

{
  // "tháng này trong năm nay" ở quãng giáp Tết: tháng đang chạy, không nhảy sang tháng cùng số của năm sau
  const { tg, bayGio } = doc('Tháng này trong năm nay công việc của tôi thế nào?', '2027-01-10');
  kiem(
    tg.thang?.cuaSo.some((w) => w.namAm === bayGio.nam && w.thangAm === bayGio.thang) === true,
    'tháng này trong năm nay (10/1/2027) không trúng tháng âm đang chạy'
  );
  // Câu dưới dạng trường do model đọc cũng theo cùng một lịch
  kiem(giaiTimeIntent('current-year', 2026, 12, 2027)?.namMucTieu === 2027, 'current-year ở quãng giáp Tết phải là 2027');
  kiem(giaiTimeIntent('previous-year', 2026, 12, 2027)?.namMucTieu === 2026, 'previous-year ở quãng giáp Tết phải là 2026');
  kiem(giaiTimeIntent('next-year', 2026, 12, 2027)?.namMucTieu === 2027, 'next-year ở quãng giáp Tết phải là 2027');
  kiem(giaiTimeIntent('current-year', 2026, 5, 2026)?.namMucTieu === 2026, 'current-year giữa năm phải là 2026');
}

{
  // Bài luận có trang chọn năm riêng, không đưa `namNay`: mọi câu phải đọc y như không có luật này
  for (const cau of ['Năm nay công việc của tôi thế nào?', 'Công việc của tôi thế nào?', 'Năm ngoái tôi ra sao?']) {
    const vao = { cauHoi: cau, saoTheoCung: SAO, namXem: 2026, thangXem: 12 };
    assert.deepEqual(lapKeHoach(vao), lapKeHoach({ ...vao, namNay: 2026 }));
    dat++;
  }
}

/* ------------------------------------------- C. lời nhắc năm mới chưa tới */

{
  const NHAC = /tính từ mùng 1 Tết/;
  const moc = (cau: string, iso: string, khuon?: 'A' | 'D') => {
    const { tg, bayGio } = doc(cau, iso);
    return khoiMoc({ thoiGian: tg, bayGio }, khuon);
  };
  const giapTet = moc('Năm nay công việc của tôi thế nào?', '2027-01-10');
  kiem(NHAC.test(giapTet), 'giáp Tết đọc năm 2027 mà không nhắc năm ấy chưa bắt đầu');
  kiem(!/2026/.test(giapTet), 'lời nhắc nêu số năm cũ, bộ kiểm sẽ chặn câu chép lại nó');
  kiem(!NHAC.test(moc('Dạo này công việc của tôi thế nào?', '2027-01-10')), 'đọc năm đang chạy mà vẫn nhắc');
  kiem(!NHAC.test(moc('Tháng này công việc của tôi thế nào?', '2027-01-10')), 'hỏi tháng mà vẫn nhắc');
  kiem(!NHAC.test(moc('Khi nào tôi có việc mới?', '2027-01-10', 'D')), 'câu "khi nào" chỉ đọc mức năm, không được mời mốc Tết');
  kiem(!NHAC.test(moc('Năm nay công việc của tôi thế nào?', '2027-02-20')), 'sau Tết vẫn nhắc');
  kiem(!NHAC.test(moc('Năm nay công việc của tôi thế nào?', '2026-12-26')), 'trước 1/1 vẫn nhắc');
}

/* ------------------------------------------------------- D. canh tĩnh */

{
  const goc = resolve(__dirname, '..');
  const quet = (thuMuc: string): string[] =>
    readdirSync(thuMuc).flatMap((t) => {
      const p = join(thuMuc, t);
      if (statSync(p).isDirectory()) return quet(p);
      return /\.tsx?$/.test(t) ? [p] : [];
    });
  const viPham = ['lib/rag', 'app/api']
    .flatMap((t) => quet(join(goc, t)))
    .filter((p) => /new Date\(\)\.get(?:UTC)?(?:FullYear|Month|Date)\(\)/.test(readFileSync(p, 'utf8')))
    .map((p) => p.slice(goc.length + 1).replace(/\\/g, '/'));
  kiem(
    viPham.length === 0,
    `lấy ngày thẳng từ đồng hồ máy chủ (UTC), dùng namDuongHienTai() hoặc ngayDuongVietNam(): ${viPham.join(', ')}`
  );
  const route = readFileSync(join(goc, 'app/api/hoi-dap/route.ts'), 'utf8');
  kiem(!/body\.(?:namXem|thangXem)/.test(route), 'cửa chat lại đọc năm, tháng do máy người dùng gửi lên');
}

if (loi.length) {
  console.error(`✗ ${loi.length} chỗ sai:\n- ${loi.join('\n- ')}`);
  process.exit(1);
}
console.log(`✓ năm nay / ra Tết / tháng 1: ${dat} điều kiện đạt`);
