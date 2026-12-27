import { chayFocused, ghiLopBan } from '../lib/rag/focused/chay';
/** CEL-200 máy 2: fixtures cờ tắt + quan hệ, cửa sổ, chữ và meta. Không mạng/model/DB. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { lapLaSo } from '../lib/tuvi/ansao';
import { lapKeHoach } from '../lib/rag/planner';
import { bangHoaChoLoi, cacChuLopHan, cacLoiHoaLopHan, CHU_CAM_LOP_HAN, ghiLopHoa, khuonLoiHoa, laCauKho, loiChuLopHan, loiHoaLopHan, chuNguonLopHan, type BangHoaLoi } from '../lib/rag/kiem-lop-han';
import { tuoiTrongGoi } from '../lib/rag/focused/tra-loi-focused';
import { chonBoiCanh, saoChinhTheoCung } from '../lib/rag/boi-canh-la-so';
import { tinhNghiengVe } from '../lib/rag/nghieng-ve';
import { khoiNghiengFocused, dungPromptFocused, tenDuocGoiTrongLuot } from '../lib/rag/focused/prompt';
import { kyMeta, kiemLuotTruoc, bamTraLoi, dungLaiBoiCanh, type MetaChuaKy } from '../lib/rag/focused/hieu-cau';
import { chonChip, kiemCung, type NguCanhKiem } from '../lib/rag/focused/kiem';
import { phanKhuon, boiCanhThoiGian } from '../lib/rag/focused/phan-loai';
import { dungGoiBangChung } from '../lib/rag/bang-chung';
import { cuaSoAmCuaThangDuong } from '../lib/rag/focused/thang-am';
import { bayGioAm } from '../lib/tuvi/bay-gio';
import { tenModelThay } from './oracle-ten-prompt';
import { boCauPham } from '../lib/rag/sua-chua';

for (const k of Object.keys(process.env)) if (/SUPABASE|_API_KEY$|^CELES_/.test(k)) delete process.env[k];
// Fixture base25 là đường TẮT; từ 31/10/2026 thiếu cờ = bật nên phải ghi rõ 0. Phần bật truyền lopHanMoi: true.
process.env.CELES_LOP_HAN = '0';
globalThis.fetch = async () => { throw new Error('Test CEL-200 cấm mạng'); };
const hash = (s: unknown) => createHash('sha256').update(JSON.stringify(s)).digest('hex');
const homNay = new Date('2026-10-17T05:00:00Z');
const bayGio = bayGioAm(homNay);
const laSo = lapLaSo({ ngay: 24, thang: 8, nam: 2000, gio: 9, gioiTinh: 'nam' });
const cauHoi = 'Năm 2026 công việc của tôi thế nào?';
const kh = lapKeHoach({ cauHoi, saoTheoCung: saoChinhTheoCung(laSo), namXem: 2026, thangXem: 8 });
const vao = { laSo, keHoach: kh, namXem: 2026, thangXem: 8, focused: true };
const pl = phanKhuon({ cauHoi, keHoach: kh, doiTuong: null });
const tg = boiCanhThoiGian({ cauHoi, keHoach: kh, namXem: 2026, bayGio });

async function snapshot(root: string) {
  const mod = async (f: string) => import(pathToFileURL(resolve(root, 'lib/rag', f)).href);
  const bc = await mod('boi-canh-la-so.ts') as typeof import('../lib/rag/boi-canh-la-so');
  const nv = await mod('nghieng-ve.ts') as typeof import('../lib/rag/nghieng-ve');
  const fp = await mod('focused/prompt.ts') as typeof import('../lib/rag/focused/prompt');
  const sp = await mod('prompt-co-can-cu.ts') as typeof import('../lib/rag/prompt-co-can-cu');
  const tl = await mod('tra-loi.ts') as typeof import('../lib/rag/tra-loi');
  const meta = await mod('focused/hieu-cau.ts') as typeof import('../lib/rag/focused/hieu-cau');
  const ra: string[] = [];
  const fixtures = JSON.parse(readFileSync(resolve('scripts/mau-ansao.json'), 'utf8')).mau;
  for (const key of Object.keys(fixtures).slice(0, 6)) {
    const m = key.match(/^(\d+)\/(\d+)\/(\d+) (\d+)h (nam|nu)$/)!;
    const l = lapLaSo({ ngay: +m[1], thang: +m[2], nam: +m[3], gio: +m[4], gioiTinh: m[5] as 'nam' | 'nu' });
    for (const cau of [cauHoi, 'Tháng 2 năm 2027 tiền bạc thế nào?']) {
      const keHoach = lapKeHoach({ cauHoi: cau, saoTheoCung: bc.saoChinhTheoCung(l), namXem: 2026, thangXem: 8 });
      for (const focused of [false, true]) {
        const c = bc.chonBoiCanh({ laSo: l, keHoach, namXem: 2026, thangXem: 8, focused });
        const n = nv.tinhNghiengVe({ laSo: l, chuDe: keHoach.chuDe, lopHan: keHoach.lopHan, namXem: 2026, thangXem: 8, focused });
        const goi = dungGoiBangChung(cau, keHoach, c.duKien, []);
        const phanLoai = phanKhuon({ cauHoi: cau, keHoach, doiTuong: null });
        const thoiGian = boiCanhThoiGian({ cauHoi: cau, keHoach, namXem: 2026, bayGio });
        const prompt = fp.dungPromptFocused({ goi, cauHoiGoc: cau, lichSu: [], daNoiTruoc: [], nghieng: n, phanLoai, mucAnToan: 'NORMAL', moc: { bayGio, thoiGian }, laTiepTuChip: false, cauMa: [] });
        ra.push(hash([c, n, nv.khoiNghiengVe(n), prompt, sp.dungPromptCoCanCu(goi, []), tl.phienBanHienTai(false)]));
      }
    }
  }
  const off = bc.chonBoiCanh(vao);
  ra.push(hash(meta.dungLaiBoiCanh(laSo, { keHoach: kh, namHieuLuc: 2026, cuaSo: null }, 8)));
  assert.equal(hash(off), hash(chonBoiCanh({ ...vao, lopHanMoi: false })));
  return ra;
}
async function main() {
  const baseArg = process.argv.indexOf('--base-root');
  const root = baseArg >= 0 ? process.argv[baseArg + 1] : process.cwd();
  const fixture = resolve('scripts/mau-lop-han-3b-off.json');
  const snap = await snapshot(root);
  if (process.argv.includes('--ghi-mau')) { writeFileSync(fixture, JSON.stringify({ base: 'main cfa52ef (khac main: truong lop + go 2 to hop vong Thai Tue goc CEL-085 + chieu sao luu theo bo CELES-90 + chat ghi hoa goc lien voi sao CELES-102 + Hoa Linh theo am duong nam nu CELES-68 + Cu Nhat theo vi tri CELES-86 + chat ghi ro phu tinh, Tuan Triet, xung chieu CELES-100)', sha256: snap }, null, 2) + '\n'); return; }
  assert.deepEqual(snap, JSON.parse(readFileSync(fixture, 'utf8')).sha256, 'Đường tắt lệch byte so mau (main cfa52ef + truong lop)');
  const bc = chonBoiCanh({ ...vao, lopHanMoi: true });
  const bang = bangHoaChoLoi(laSo, bc.duKien, [2026]);
  assert.equal(bang.hoa.length, 12);
  const h = bang.hoa.find((x) => x.nguon === 'nam')!;
  const cau = `Lưu ${h.hoa} vào ${h.sao} (cung ${h.tenCung})`;
  assert.equal(loiHoaLopHan(cau, bang), null);
  assert.equal(loiHoaLopHan(cau.replace(h.tenCung, h.tenCung === 'Mệnh' ? 'Quan Lộc' : 'Mệnh'), bang) !== null, true);
  assert.ok(loiHoaLopHan(cau.replace(h.sao, 'Tử Vi'), { ...bang, hoa: bang.hoa.filter((x) => x.sao !== 'Tử Vi') }));
  assert.ok(loiHoaLopHan(cau, { ...bang, hoa: bang.hoa.filter((x) => x.nguon !== 'nam') }));
  assert.ok(loiHoaLopHan(cau, bang, ['F999']));
  assert.ok(loiHoaLopHan(cau, { ...bang, hoa: [] }), 'Đột biến bỏ bảng đúng phải đỏ');
  const luuLoc = bang.hoa.find((x) => x.nguon === 'nam' && x.hoa === 'Hóa Lộc')!;
  const gocLoc = bang.hoa.find((x) => x.nguon === 'goc' && x.hoa === 'Hóa Lộc')!;
  assert.ok(loiHoaLopHan(`Lưu Hóa Lộc vào ${luuLoc.sao} và Tử Vi tại cung ${luuLoc.tenCung} năm 2026.`, bang));
  assert.ok(loiHoaLopHan(`Lưu Hóa Lộc vào ${luuLoc.sao}, còn Tử Vi cũng nhận cùng hóa này.`, bang));
  assert.ok(loiHoaLopHan(`Lưu Hóa Lộc vào ${luuLoc.sao} và Hóa Lộc vào ${gocLoc.sao}.`, bang));
  assert.ok(loiHoaLopHan(`Hóa Lộc vào ${gocLoc.sao} của tiểu hạn năm 2026.`, bang));
  assert.ok(loiHoaLopHan(`Hóa Lộc vào ${gocLoc.sao} của năm 2026.`, bang));
  assert.ok(loiHoaLopHan(`Hóa Lộc vào ${gocLoc.sao} theo can tháng 2 năm 2026.`, bang));
  assert.ok(loiHoaLopHan(`Lưu Hóa Lộc vào ${luuLoc.sao} nhưng nằm ở cung Mệnh.`, bang));
  assert.ok(loiHoaLopHan(`Hóa Lộc vào ${gocLoc.sao} thuộc tứ hóa nguyệt hạn năm 2026.`, bang));
  assert.ok(loiHoaLopHan(`Lưu Hóa Lộc vào ${luuLoc.sao}, tại cung ${luuLoc.tenCung === 'Mệnh' ? 'Quan Lộc' : 'Mệnh'}.`, bang));
  const giaMeta = bc.duKien.map((d) => ({ ...d, noiDung: 'Không có quan hệ được in', sao: [h.sao] }));
  assert.equal(bangHoaChoLoi(laSo, giaMeta, [2026]).hoa.length, 0, 'Metadata không cấp quyền cặp');
  for (const cum of ['lớp nền', 'nền sẵn', 'lớp hạn', 'tín hiệu', 'chồng lớp', 'lực cản', 'chiếc xe', 'con đường', 'đường xấu', 'xe yếu', 'nền', 'nhịp', 'yếu tố đỡ']) assert.ok(loiChuLopHan(`Có ${cum} ở đây.`), cum);
  assert.equal(loiChuLopHan('Tai nạn xe cộ là chuyện ngoài phạm vi câu hỏi.'), null);
  assert.equal(loiChuLopHan('Thu nhập ổn định.'), null);
  // doiTenCung tự viết "phần chỗ ở và nền tảng": từ thường, không phải ẩn dụ "nền"
  assert.equal(loiChuLopHan('Phần chỗ ở và nền tảng năm nay khá yên.'), null);
  assert.ok(loiChuLopHan('Hợp dựng nền lâu dài.'));
  // Bỏ riêng câu phạm, giữ câu sạch; tiêu đề phạm thì mất cả dòng tiêu đề
  const phamChu = (c: string) => !!loiChuLopHan(c);
  assert.equal(boCauPham('Năm nay việc đều. Hợp giữ nhịp cũ. Lương tăng chậm.', phamChu), 'Năm nay việc đều. Lương tăng chậm.');
  assert.equal(boCauPham('### Chỉ đổi khi nền mới chắc\nViệc mới cần hỏi kỹ.', phamChu), 'Việc mới cần hỏi kỹ.');
  assert.equal(boCauPham('Hợp giữ nhịp cũ.', phamChu), '');
  // Câu rào phạm luật: không bỏ lẻ (để lại vế lạc quan trơ trọi), lớp gọi chặn cả lượt
  assert.equal(boCauPham('Năm nay có cơ hội. Nhưng chưa vững nền nên chưa vội.', phamChu), null);
  // Tên lớp chen giữa hoá và sao vẫn nhận đúng sao, đúng lớp (đo 31/10: bắt nhầm câu đúng dữ kiện)
  {
    // Đúng lá số bộ đo thật (LA_SO_DO[1]): đại vận Hóa Quyền > Thái Âm, Hóa Kỵ > Thiên Cơ; lưu Hóa Kỵ > Liêm Trinh
    const ls85 = lapLaSo({ ngay: 3, thang: 11, nam: 1985, gio: 21, gioiTinh: 'nu' });
    const dk = chonBoiCanh({ laSo: ls85, keHoach: lapKeHoach({ cauHoi: 'Năm 2026 công việc thế nào?', saoTheoCung: saoChinhTheoCung(ls85), namXem: 2026, thangXem: 8 }), namXem: 2026, thangXem: 8, lopHanMoi: true }).duKien;
    const b85 = bangHoaChoLoi(ls85, dk, [2026]);
    assert.equal(loiHoaLopHan('Hóa Quyền đại vận vào Thái Âm cho thấy bạn có thêm tiếng nói.', b85), null);
    assert.equal(loiHoaLopHan('Cự Môn ở công việc cùng Hóa Kỵ đại vận vào Thiên Cơ.', b85), null);
    assert.ok(loiHoaLopHan('Hóa Quyền đại vận vào Thiên Cơ cho thấy bạn có thêm tiếng nói.', b85));
    assert.ok(loiHoaLopHan('Lưu Hóa Kỵ năm 2026 vào Thái Âm.', b85));
    // Khoảng tuổi sau tên lớp (CELES-92, 20/11: production báo lỗi giả cho câu đúng dữ kiện)
    assert.equal(loiHoaLopHan('Cự Môn và Thái Dương cùng ở đây, thêm Hóa Quyền của đại vận 35–44 tuổi vào Thái Âm nên bạn có tiếng nói.', b85), null);
    assert.equal(loiHoaLopHan('Hóa Quyền đại vận (35-44 tuổi) vào Thái Âm cho thấy bạn có thêm tiếng nói.', b85), null);
    assert.ok(loiHoaLopHan('Cự Môn và Thái Dương cùng ở đây, thêm Hóa Quyền của đại vận 35–44 tuổi vào Thiên Cơ.', b85));
    // Động từ "nhập / đi vào" (CELES-92): đúng sao thì qua, sai sao vẫn chặn
    assert.equal(loiHoaLopHan('Vì Hóa Quyền của đại vận nhập Thái Âm, bạn có thêm tiếng nói.', b85), null);
    assert.equal(loiHoaLopHan('Cự Môn và Thái Dương cùng ở đây, Hóa Quyền đại vận đi vào Thái Âm nên bạn có tiếng nói.', b85), null);
    assert.ok(loiHoaLopHan('Vì Hóa Quyền của đại vận nhập Thiên Cơ, bạn có thêm tiếng nói.', b85));
    // Trạng từ chen trước động từ; sao đứng sát trước "có Hóa X" (CELES-92)
  assert.equal(loiHoaLopHan('Hóa Quyền đại vận cũng vào Thái Âm, nên bạn có tiếng nói.', b85), null);
  assert.equal(loiHoaLopHan('Cự Môn đi cùng Thái Dương, còn Thái Âm có Hóa Quyền đại vận, nên bạn có tiếng nói.', b85), null);
  assert.ok(loiHoaLopHan('Cự Môn đi cùng Thái Dương, còn Thiên Cơ có Hóa Quyền đại vận.', b85));
  assert.ok(loiHoaLopHan('Thái Dương, Thái Âm gặp Hóa Quyền đại vận.', b85)); // "gặp" là hội, không phải nhận hoá
  // Sao lặp tên trong câu ("Thái Dương và Thiên Lương…, trong đó Thái Dương có Hóa X") và "của năm vào" không số năm (CELES-92)
  assert.equal(loiHoaLopHan('Thái Âm và Cự Môn ở đây, trong đó Thái Âm có Hóa Quyền đại vận, nên bạn có tiếng nói.', b85), null);
  assert.equal(loiHoaLopHan('Riêng năm 2026, Hóa Quyền của năm vào Thiên Cơ nên bạn hay tính lại hướng đi.', b85), null);
  assert.ok(loiHoaLopHan('Riêng năm 2026, Hóa Quyền của năm vào Thái Âm.', b85));
  // Nhắc lại hoá đã gắn sao ở câu trước, câu sau không có sao nào: kế thừa. Có sao khác thì không.
  assert.equal(loiHoaLopHan('Hóa Quyền đại vận vào Thái Âm. Hóa Quyền cũng giúp bạn giữ tiếng nói.', b85), null);
  assert.ok(loiHoaLopHan('Hóa Quyền cũng giúp bạn giữ tiếng nói.', b85));
  assert.ok(loiHoaLopHan('Hóa Quyền đại vận vào Thái Âm. Cự Môn gặp Hóa Quyền nên dễ đổi ý.', b85));
  // Báo ĐỦ mọi câu phạm và mọi cụm cấm, không chỉ cái đầu (CELES-92: viết lại sửa một chỗ rồi trượt chỗ sau)
  assert.equal(cacLoiHoaLopHan('Hóa Quyền làm bạn mạnh. Hóa Quyền đại vận vào Thái Âm. Thái Dương, Thiên Lương và Hóa Quyền.', b85).length, 2);
  assert.deepEqual(cacChuLopHan('Nhịp năm nay chậm, nền vẫn vững, nhịp sau nhanh hơn. Nền tảng gia đình ổn.'), ['Nhịp', 'nền']);
  // Hoá đứng cuối dãy sao hoặc nói trống thì vẫn chặn: không biết hoá gắn sao nào
    assert.ok(loiHoaLopHan('Cách bạn phản ứng có Thái Dương, Thiên Lương và Hóa Quyền.', b85));
    assert.ok(loiHoaLopHan('Riêng năm 2026, Hóa Quyền đại vận này làm nổi bật vai trò của bạn.', b85));
    // Hóa chỉ khớp một lớp thì tự ghi lớp; khớp nhiều lớp hoặc đã ghi lớp thì để nguyên
    const ghi = (c: string, mong: string) => { const r = ghiLopHoa(c, b85); assert.equal(r, mong); assert.equal(ghiLopHoa(r, b85), r); assert.equal(loiHoaLopHan(r, b85), null); };
    ghi('Bạn có Hóa Quyền vào Thái Âm.', 'Bạn có Hóa Quyền đại vận vào Thái Âm.');
    ghi('Hóa Kỵ vào Liêm Trinh khiến bạn nghi ngờ.', 'Lưu Hóa Kỵ vào Liêm Trinh khiến bạn nghi ngờ.');
    ghi('Năm nay có Hóa Kỵ vào Liêm Trinh.', 'Năm nay có lưu Hóa Kỵ vào Liêm Trinh.');
    ghi('Hóa Quyền vào Thiên Lương giúp bạn.', 'Hóa Quyền gốc vào Thiên Lương giúp bạn.');
    ghi('Hóa Kỵ đại vận vào Thiên Cơ.', 'Hóa Kỵ đại vận vào Thiên Cơ.');
    ghi('Lưu Hóa Kỵ vào Liêm Trinh.', 'Lưu Hóa Kỵ vào Liêm Trinh.');
    // Thiên Cơ nhận Lộc gốc lẫn Quyền lưu: "Hóa Lộc" chỉ khớp lớp gốc
    ghi('Hóa Lộc vào Thiên Cơ.', 'Hóa Lộc gốc vào Thiên Cơ.');
    // Đo lần 6: "đại vận" nói về sao khác, hay sao đi kèm không nhận hoá, không phải trộn lớp
    assert.equal(loiHoaLopHan('Đại vận 35–44 tuổi có Tham Lang, còn lưu Hóa Kỵ năm 2026 vào Liêm Trinh khiến bạn bực.', b85), null);
    assert.equal(loiHoaLopHan('Lưu Hóa Kỵ vào Liêm Trinh cùng Kình Dương làm việc khó.', b85), null);
    assert.ok(loiHoaLopHan('Lưu Hóa Kỵ đại vận vào Liêm Trinh.', b85));
    assert.ok(loiHoaLopHan('Lưu Hóa Kỵ vào Liêm Trinh, Thiên Cơ.', b85));
    // CELES-111 (13/12): câu ĐÚNG dữ kiện bị chặn vì hoá sau mượn cung / lớp của vế trước, vì tên sao trong
    // ngoặc, hay vì cung của vế hệ quả. Mỗi hoá chỉ đọc vế của chính nó.
    const qua = [
      'Lưu Hóa Lộc vào Thiên Đồng ở Thiên Di, còn lưu Hóa Kỵ vào Liêm Trinh ở Điền Trạch.',
      'Lưu Hóa Lộc ở Thiên Di năm nay, còn lưu Hóa Kỵ nằm ở Điền Trạch.',
      'Lưu Hóa Kỵ (Liêm Trinh) làm việc nhà rối.',
      'Ở Quan Lộc, lưu Hóa Kỵ vào Liêm Trinh (cung Điền Trạch) làm việc chậm.',
      'Lưu Hóa Kỵ vào Liêm Trinh ở Điền Trạch, nên việc ở Quan Lộc chậm lại.',
      'Lưu Hóa Lộc vào Thiên Đồng, còn Liêm Trinh có lưu Hóa Kỵ.',
      'Thiên Đồng ở Thiên Di có lưu Hóa Lộc, còn Liêm Trinh ở Điền Trạch có lưu Hóa Kỵ.',
      'Hóa Kỵ (đại vận) vào Thiên Cơ.',
    ];
    for (const c of qua) assert.equal(loiHoaLopHan(c, b85), null, c);
    // Vẫn chặn: sai cung ở từng vế, cung không có hoá ấy, cung chỉ là chỗ chiếu tới, dãy sao không gắn rõ
    const chan = [
      'Lưu Hóa Lộc vào Thiên Đồng ở Thiên Di, còn lưu Hóa Kỵ vào Liêm Trinh ở Quan Lộc.',
      'Lưu Hóa Lộc vào Thiên Đồng ở Quan Lộc, còn lưu Hóa Kỵ vào Liêm Trinh ở Điền Trạch.',
      'Lưu Hóa Lộc ở Quan Lộc năm nay.',
      'Hóa Lộc chiếu Thiên Di.',
      'Hóa Kỵ vào Liêm Trinh và Thiên Cơ cùng Hóa Lộc.',
      'Lưu Hóa Kỵ (đại vận) vào Thiên Cơ.',
      'Lưu Hóa Lộc vào Thiên Đồng và Hóa Lộc vào Thiên Cơ.', // hoá sau kế thừa lớp lưu: Thiên Cơ không có lưu Hóa Lộc
    ];
    for (const c of chan) assert.ok(loiHoaLopHan(c, b85), c);
    // Lớp chỉ kế thừa từ hoá trước thì được ghi lớp đúng bảng; cung đúng một sao thì ghi theo cung
    ghi('Hóa Quyền đại vận vào Thái Âm, còn Hóa Kỵ vào Liêm Trinh.', 'Hóa Quyền đại vận vào Thái Âm, còn lưu Hóa Kỵ vào Liêm Trinh.');
    ghi('Lưu Hóa Lộc vào Thiên Đồng và Hóa Lộc vào Thiên Cơ.', 'Lưu Hóa Lộc vào Thiên Đồng và Hóa Lộc gốc vào Thiên Cơ.');
    ghi('Hóa Lộc ở Thiên Di năm nay.', 'Lưu Hóa Lộc ở Thiên Di năm nay.');
    ghi('Hóa Kỵ ở Phu Thê khiến hôn nhân căng.', 'Hóa Kỵ đại vận ở Phu Thê khiến hôn nhân căng.');
    assert.equal(ghiLopHoa('Lưu Hóa Lộc ở Quan Lộc năm nay.', b85), 'Lưu Hóa Lộc ở Quan Lộc năm nay.');
    assert.equal(ghiLopHoa('Hóa Lộc chiếu Thiên Di.', b85), 'Hóa Lộc chiếu Thiên Di.');
    // Đường Focused ghi lớp cho cả văn lẫn claims trước khi kiểm (trước đây chỉ STANDARD ghi)
    const bn = ghiLopBan({ answer: 'Hóa Kỵ vào Liêm Trinh khiến bạn nghi ngờ.', claims: [{ claim: 'Hóa Quyền vào Thái Âm.', evidenceIds: ['F018'], timeRefs: [] }], suggestedQuestions: [] }, b85);
    assert.equal(bn.answer, 'Lưu Hóa Kỵ vào Liêm Trinh khiến bạn nghi ngờ.');
    assert.equal(bn.claims[0].claim, 'Hóa Quyền đại vận vào Thái Âm.');
    assert.equal(ghiLopBan(bn, undefined), bn);
    // CELES-111: log câu bị chặn chỉ mang khuôn — không tên sao, cung, năm, chuyện riêng người dùng kể.
    const rieng = 'Hóa Kỵ vào Liêm Trinh và Thiên Cơ ở Điền Trạch năm 2026 khiến chuyện mẹ bạn nằm viện thêm căng.';
    const khuon = khuonLoiHoa(cacLoiHoaLopHan(rieng, b85));
    assert.equal(khuon.length, 1, String(khuon));
    assert.ok(khuon[0].startsWith('nhieu-sao: Hóa Kỵ vào ⟨sao⟩ và ⟨sao⟩ ở ⟨cung⟩ năm ⟨năm⟩ khiến …'), khuon[0]);
    for (const lo of ['Liêm', 'Thiên', 'Điền', '2026', 'mẹ', 'viện', 'căng']) assert.ok(!khuon[0].includes(lo), `${lo} lộ: ${khuon[0]}`);
    assert.deepEqual(khuonLoiHoa(cacLoiHoaLopHan('Hóa Lộc ở Tài Bạch năm nay của chị Lan 0912345678.', b85)), ['cung: Hóa Lộc ở ⟨cung⟩ năm nay của … ⟨số⟩']);
    assert.deepEqual(khuonLoiHoa([]), []);
    /*
     * Quan hệ cung (soát chuyên môn 13/12): "xung chiếu / tam hợp / nhị hợp / chiếu" + tên cung nói cung
     * ĐƯỢC chiếu tới, không phải chỗ hoá đứng. Trước đây cả câu đúng lẫn câu sai đều bị chặn hoặc lọt.
     * Lá này: lưu Hóa Kỵ (Liêm Trinh) đứng ở Điền Trạch; Điền Trạch xung Tử Tức, tam hợp Tật Ách.
     */
    assert.equal(b85.cungChi?.['Mệnh'], 11);
    assert.equal(b85.cungChi?.['Điền Trạch'], 2);
    const quaQuanHe = [
      'Lưu Hóa Kỵ vào Liêm Trinh ở Điền Trạch, xung chiếu Tử Tức.',
      'Lưu Hóa Kỵ ở Điền Trạch, tam hợp Tật Ách.',
      'Tử Tức bị lưu Hóa Kỵ (Liêm Trinh) xung chiếu.',
      'Lưu Hóa Kỵ vào Liêm Trinh xung chiếu Tử Tức.',
      'Ở Điền Trạch, lưu Hóa Kỵ vào Liêm Trinh xung chiếu Tử Tức.',
      'Mệnh được lưu Hóa Lộc (Thiên Đồng) chiếu.',
      'Hóa Kỵ năm nay vào Liêm Trinh.',
      'Hóa Kỵ năm 2026 vào Liêm Trinh.',
      'Trong đại vận, lưu Hóa Kỵ vào Liêm Trinh.',
    ];
    for (const c of quaQuanHe) assert.equal(loiHoaLopHan(c, b85), null, c);
    for (const c of ['Hóa Kỵ năm nay vào Liêm Trinh.', 'Hóa Kỵ năm 2026 vào Liêm Trinh.']) assert.equal(ghiLopHoa(c, b85), c);
    const khuonMot = (c: string) => khuonLoiHoa(cacLoiHoaLopHan(c, b85))[0] ?? '';
    assert.ok(khuonMot('Lưu Hóa Kỵ vào Liêm Trinh ở Điền Trạch, xung chiếu Quan Lộc.').startsWith('quan-he: '));
    assert.ok(khuonMot('Lưu Hóa Kỵ vào Liêm Trinh ở Quan Lộc, xung chiếu Phu Thê.').startsWith('sai-cap: '));
    assert.ok(khuonMot('Hóa Lộc chiếu Thiên Di.').startsWith('thieu-sao: '));
    assert.ok(loiHoaLopHan('Hóa Kỵ năm nay vào Thái Âm.', b85));
    // Chữ "nhịp" theo nghĩa đời thường không phải ẩn dụ cấm
    for (const c of ['Để ý nhịp tim khi thức khuya.', 'Giữ nhịp thở đều.', 'Nhịp độ làm việc tăng.', 'Hai bên phối hợp nhịp nhàng.']) assert.deepEqual(cacChuLopHan(c), [], c);
    // Danh sách cấm được chép vào hướng dẫn viết trong dấu ngoặc kép: mục nào chứa " là vỡ câu
    for (const c of CHU_CAM_LOP_HAN) assert.ok(!c.includes('"'), c);
    // Câu kể về kho: bỏ được. "Nguồn thu" là chuyện tiền; câu có tên sao / cung là câu luận.
    assert.equal(laCauKho('Kho chưa có tài liệu riêng về chuyện này.'), true);
    assert.equal(laCauKho('Năm nay không có nguồn thu mới.'), false);
    assert.equal(loiChuLopHan('Năm nay không có nguồn thu mới.'), null);
    assert.equal(laCauKho('Kho chưa có tài liệu về Thiên Cơ ở vị trí này.'), false);
    // Bỏ câu: câu rào không được bỏ lặng lẽ, trừ khi nó chỉ kể về kho
    const phamThu = (c: string) => /ZZ/u.test(c);
    for (const rao of ['ZZ nên tránh ký vội.', 'ZZ coi chừng hao tiền.', 'ZZ còn vướng giấy tờ.']) assert.equal(boCauPham(`Việc tiến đều. ${rao}`, phamThu), null, rao);
    assert.equal(boCauPham('Việc tiến đều. ZZ kho chưa có tài liệu.', phamThu, () => true), 'Việc tiến đều.');
  }
  const nguon = 'LƯU Ý: không có nguồn tham chiếu nào. Chỉ nói dữ kiện.';
  assert.equal(chuNguonLopHan(nguon), nguon);
  assert.ok(!chuNguonLopHan(nguon, true).includes('không có nguồn'));
  assert.ok(!chuNguonLopHan('(Không có nguồn nào trong kho tri thức khớp với câu hỏi này.)', true).includes('kho tri thức'));
  const n = tinhNghiengVe({ laSo, chuDe: kh.chuDe, lopHan: kh.lopHan, namXem: 2026, thangXem: 8, focused: true, lopHanMoi: true });
  assert.ok(n?.lopHan);
  const goi = dungGoiBangChung(cauHoi, kh, bc.duKien, []);
  const prompt = { goi, cauHoiGoc: cauHoi, lichSu: [], daNoiTruoc: [], nghieng: n, phanLoai: pl, mucAnToan: 'NORMAL' as const, moc: { bayGio, thoiGian: tg }, laTiepTuChip: false, cauMa: [], lopHanMoi: true };
  const chu = dungPromptFocused(prompt);
  assert.ok(khoiNghiengFocused(n, goi, pl.khuon).includes('CUNG GỐC ĐẶT TRONG VẬN'));
  assert.ok(!chu.user.includes('LƯU Ý: không có nguồn'));
  const nhieuW = dungPromptFocused({ ...prompt, nghieng: null, nghiengTheoCuaSo: [{ cuaSo: 'W1', n: n! }, { cuaSo: 'W2', n: n! }] });
  assert.ok(!nhieuW.user.includes('\"direction\" của claims[0] là'));
  for (const w of ['W1', 'W2']) assert.ok(nhieuW.user.includes(`KẾT LUẬN ĐÃ CHỐT CHO ${w}`) && nhieuW.user.includes(`"timeRefs": ["${w}"]`), `thiếu kết luận riêng của ${w}`);
  const tap = tenDuocGoiTrongLuot({ goi, nghieng: n, khuon: pl.khuon }).tapTen;
  const oracle = tenModelThay(prompt, false);
  for (const ten of tap) assert.ok(oracle.has(ten), `Tên không có trong prompt thật: ${ten}`);
  // Qua Tết: W1/W2 phải mang đúng tứ hoá của năm tương ứng.
  const cuaSo = cuaSoAmCuaThangDuong(2027, 2, homNay);
  assert.equal(new Set(cuaSo.map((w) => w.namAm)).size, 2);
  const ws = chonBoiCanh({ ...vao, cuaSo, lopHanMoi: true });
  const wb = bangHoaChoLoi(laSo, ws.duKien, cuaSo.map((w) => w.namAm), ws.maTheoCuaSo);
  for (const w of cuaSo) {
    const row = wb.hoa.find((x) => x.nguon === 'nam' && x.nam === w.namAm)!;
    const van = `Năm ${w.namAm} lưu ${row.hoa} vào ${row.sao} (cung ${row.tenCung})`;
    assert.equal(loiHoaLopHan(van, wb, [row.ma], [w.ma]), null);
    const khac = cuaSo.find((x) => x.namAm !== w.namAm)!;
    assert.ok(loiHoaLopHan(van, wb, [row.ma], [khac.ma]), 'Không gán đúng cặp sang sai cửa sổ');
  }
  // Qua Tết mà sang luôn đại vận mới: nêu đúng khoảng tuổi là đã chỉ rõ thời điểm, sai khoảng tuổi thì chặn (CELES-102).
  const haiVan: BangHoaLoi = {
    nam: [2026, 2027], cuaSo: {}, hoa: [
      { hoa: 'Hóa Khoa', sao: 'Thái Âm', chiIndex: 0, tenCung: 'Quan Lộc', nguon: 'dai-van', nam: 2026, ma: 'F018', cuaSo: ['W1'], tuoi: '45-54' },
      { hoa: 'Hóa Kỵ', sao: 'Cự Môn', chiIndex: 3, tenCung: 'Tài Bạch', nguon: 'dai-van', nam: 2027, ma: 'F019', cuaSo: ['W2'], tuoi: '55-64' },
    ],
  };
  assert.equal(loiHoaLopHan('Thái Âm có Hóa Khoa của đại vận 45–54 tuổi, đóng ngay cung Quan Lộc.', haiVan), null);
  assert.equal(loiHoaLopHan('Trong đại vận 45-54 tuổi, Hóa Khoa đại vận vào Thái Âm.', haiVan), null);
  assert.ok(loiHoaLopHan('Thái Âm có Hóa Khoa của đại vận 55–64 tuổi.', haiVan), 'gán hoá sang sai đại vận mà vẫn lọt');
  assert.ok(loiHoaLopHan('Thái Âm có Hóa Khoa của đại vận.', haiVan), 'không nêu tuổi thì chưa rõ đại vận nào');
  assert.deepEqual(tuoiTrongGoi({ duKien: [{ id: 'F019', loai: 'tu-hoa-dai-van', noiDung: 'Đại vận 55–64 tuổi (can Ất), tại năm 2027: Hóa Kỵ vào Cự Môn (cung Tài Bạch)' }] as never }), [[55, 64]]);
  const ctx: NguCanhKiem = { cauHoi, phanLoai: pl, mucAnToan: 'NORMAL', chuDe: kh.chuDe, doiTuong: null, tapTen: tap, phucDucLaSao: false, maHopLe: new Set(bc.duKien.map((d) => d.id)), maNguonHopLe: new Set(), nghieng: null, thoiGian: tg, tuoiHopLe: [], mocHopLeAnswer: { nam: new Set([2026]), thang: new Set() }, mocHopLeChip: { nam: new Set([2026]), thang: new Set() }, cauMa: [], chipTruoc: [], bangHoa: bang };
  const draft = { answer: cau + '.', claims: [{ claim: cau, evidenceIds: [h.ma] }], suggestedQuestions: [] };
  assert.ok(!kiemCung(draft, ctx).some((x) => ['LUU_HOA','HOA_SAI_QUAN_HE'].includes(x.ma)));
  assert.ok(kiemCung({ ...draft, answer: cau + '. Có tín hiệu tốt.' }, ctx).some((x) => x.ma === 'CHU_LOP_HAN'));
  // CELES-95 (21/11): chữ cấm chỉ soát answer — câu gợi ý có chữ cấm bị chonChip LOẠI, không bắt viết lại cả bài;
  // claims ẩn khỏi mặt trước nên không soát.
  assert.ok(!kiemCung({ ...draft, suggestedQuestions: ['Tín hiệu tình cảm ra sao?'] }, ctx).some((x) => x.ma === 'CHU_LOP_HAN'));
  assert.ok(!chonChip(['Tín hiệu tình cảm ra sao?'], ctx).includes('Tín hiệu tình cảm ra sao?'));
  assert.ok(!kiemCung({ ...draft, claims: [{ claim: cau + ', giữ nhịp', evidenceIds: [h.ma] }] }, ctx).some((x) => x.ma === 'CHU_LOP_HAN'));
  const { bangHoa: _, ...offCtx } = ctx;
  assert.ok(kiemCung(draft, offCtx).some((x) => x.ma === 'LUU_HOA'));
  // Lỗi chữ không làm mất câu trả lời (chủ dự án quyết 21/11/2026, CELES-95) và không tốn lần gọi nào
  // nữa: chữ ẩn dụ chỉ đếm vào vết (22/11/2026, CELES-102 bước f).
  {
    let soGoi = 0;
    const kq = await chayFocused({ prompt, ctx, goi: async () => {
      soGoi++;
      return { text: JSON.stringify({ ...draft, answer: cau + '. Có tín hiệu tốt.' }), provider: 'groq', model: 'gia', tokensIn: 1, tokensOut: 1, daThuHong: [] };
    }});
    assert.equal(soGoi, 1);
    assert.ok(kq.van && kq.banNhap, 'Lỗi chữ không được làm mất câu trả lời');
    assert.deepEqual(kq.vet.traKemLoiChu, ['CHU_LOP_HAN']);
    assert.ok(loiChuLopHan(kq.van) && kq.vet.chuBat?.length, 'Vết phải ghi cụm chữ còn lại');
  }
  {
    // CELES-111: hai lần đều gắn hoá sai sao → 502, vết mang KHUÔN câu bị chặn (không tên sao) để phân loại.
    // Sao phải không có hoá ấy ở lớp nào: có ở lớp khác thì chỉ là ghi nhầm lớp, mã tự ghi lại (CELES-102, 27/12)
    const sai = bang.hoa.find((x) => !bang.hoa.some((y) => y.hoa === h.hoa && y.sao === x.sao))!.sao;
    const kq = await chayFocused({ prompt, ctx, goi: async () => ({ text: JSON.stringify({ ...draft, answer: `Lưu ${h.hoa} vào ${sai}.` }), provider: 'groq', model: 'gia', tokensIn: 1, tokensOut: 1, daThuHong: [] }) });
    assert.equal(kq.van, '');
    assert.equal(kq.vet.dangHoa?.length, 1, String(kq.vet.dangHoa));
    assert.match(kq.vet.dangHoa![0], /^[a-z-]+: Lưu Hóa \p{L}+ vào ⟨sao⟩$/u);
  }
  process.env.CELES_META_KHOA = 'khoa-gia-cel200';
  const van = 'Câu trả lời trước.';
  const meta: MetaChuaKy = { v: 1, phienBan: 'test', chuDe: kh.chuDe, yDinh: kh.yDinh, khuon: pl.khuon, keHoach: kh, namHieuLuc: 2026, cuaSo: null, doiTuong: null, laSoCuaAi: 'nguoi-hoi', thoiGian: { loai: 'nam', nam: 2026 }, ketLuanChinh: null, canCuF: [], canCuE: [], hoanCanh: [], choHoiLai: null, laSo: 'la', nguoiDung: 'nguoi', bamTraLoi: bamTraLoi(van) };
  const rb = { laSo: 'la', nguoiDung: 'nguoi' };
  const lichSu = [{ vaiTro: 'tro-ly' as const, noiDung: van }];
  for (const mode of [false, true]) {
    const ky = kyMeta({ ...meta, ...(mode ? { lopHanMoi: true } : {}) }, process.env.CELES_META_KHOA);
    assert.ok(kiemLuotTruoc(ky, rb, lichSu, 'test', mode).meta);
    assert.equal(kiemLuotTruoc(ky, rb, lichSu, 'test', !mode).meta, null);
    if (mode) assert.equal(hash(dungLaiBoiCanh(laSo, ky, 8)), hash(bc));
  }
  console.log(`PASS CEL-200 3b: ${snap.length} snapshot base + quan hệ/cửa sổ/ngôn ngữ/oracle/meta.`);
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
