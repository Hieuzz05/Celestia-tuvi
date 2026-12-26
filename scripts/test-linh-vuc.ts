/**
 * Bảng lĩnh vực và cung của Hỏi Celes (CELES-102 bước B): câu hỏi đời thường phải mở
 * đúng cung cần đọc, có dấu hay không dấu; câu của người khác vẫn đọc theo người đó;
 * câu hỏi nối giữ việc của lượt trước; mỗi dòng của bảng có câu sách thật.
 *
 * Chạy: npx tsx scripts/test-linh-vuc.ts
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { lapKeHoachFocused } from '../lib/rag/focused/ke-thua';
import { cungCanXem, laTenCung, LINH_VUC, linhVucTheoMa, timLinhVuc, viecCuaNguoiHoi, type MaSach } from '../lib/rag/focused/linh-vuc';
import type { TinNhan } from '@/lib/ai/prompt';

let soCa = 0;
let loi = 0;
function kiem(dung: boolean, ten: string) {
  soCa++;
  if (!dung) {
    loi++;
    console.log(`  ✗ ${ten}`);
  }
}

const boDau = (x: string) => x.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');

const chay = (cauHoi: string, truoc: string[] = [], theoLinhVuc = true) =>
  lapKeHoachFocused({
    cauHoi,
    lichSu: truoc.map((noiDung): TinNhan => ({ vaiTro: 'nguoi-dung', noiDung })),
    saoTheoCung: {},
    namXem: 2026,
    thangXem: 11,
    namNay: 2026,
    theoLinhVuc,
  });
/** Cung được chấm nghiêng về, và cung đứng đầu phần dữ kiện: hai chỗ phải là một */
const cungDoc = (k: ReturnType<typeof chay>) => k.doiTuong?.cung ?? k.cungChinh ?? '-';

// ── 1. Bảng lành ─────────────────────────────────────────────────────────────
kiem(new Set(LINH_VUC.map((x) => x.ma)).size === LINH_VUC.length, 'mã lĩnh vực bị trùng');
for (const lv of LINH_VUC) {
  kiem(lv.cung.every(laTenCung), `${lv.ma}: có tên cung lạ (${lv.cung.join(', ')})`);
  kiem(new Set(lv.cung).size === lv.cung.length, `${lv.ma}: cung lặp`);
  kiem(lv.sach.length > 0 && lv.sach.every((s) => s.trich.trim().length >= 12), `${lv.ma}: thiếu câu sách`);
  kiem(linhVucTheoMa(lv.ma) === lv, `${lv.ma}: tra ngược theo mã không ra chính nó`);
  kiem(/^\p{Ll}/u.test(lv.ten) && !/[.;:]/.test(lv.ten), `${lv.ma}: tên «${lv.ten}» không đọc xuôi sau chữ "về"`);
  kiem(cungCanXem({ chinh: lv, phu: [] })[0] === lv.cung[0], `${lv.ma}: cung chính không đứng đầu phần đọc`);
}

// ── 2. Câu hỏi đời thường → việc và cung ─────────────────────────────────────
const CAU: [cau: string, ma: string, cung: string][] = [
  ['Năm nay em đẻ được không?', 'con-cai', 'Tử Tức'],
  ['Tôi với con dâu có hợp không?', 'con-cai', 'Tử Tức'],
  ['Tôi về làm dâu nhà chồng có khổ không?', 'nha-chong', 'Huynh Đệ'],
  // công việc
  ['Năm nay tôi có nên đổi việc không?', 'doi-viec', 'Quan Lộc'],
  ['Tôi có nên nghỉ việc lúc này không?', 'doi-viec', 'Quan Lộc'],
  ['Bao giờ tôi được thăng chức?', 'thang-chuc', 'Quan Lộc'],
  ['Năm nay có nên mở quán cà phê không?', 'kinh-doanh', 'Quan Lộc'],
  ['Tôi có nên khởi nghiệp năm nay không?', 'kinh-doanh', 'Quan Lộc'],
  ['Tôi có nên ký hợp đồng với đối tác này không?', 'khach-hang', 'Nô Bộc'],
  ['Đồng nghiệp chơi xấu tôi, năm nay có qua được không?', 'tieu-nhan', 'Nô Bộc'],
  ['Sếp không ưa tôi, có nên ở lại không?', 'sep', 'Phụ Mẫu'],
  // tiền
  ['Năm nay tiền bạc của tôi ra sao?', 'kiem-tien', 'Tài Bạch'],
  ['Tôi có nên đầu tư chứng khoán không?', 'dau-tu', 'Tài Bạch'],
  ['Có nên hùn vốn với bạn không?', 'hun-von', 'Tử Tức'],
  ['Cho bạn vay tiền có đòi được không?', 'vay-no', 'Tài Bạch'],
  ['Bao giờ tôi trả hết nợ?', 'vay-no', 'Tài Bạch'],
  // nhà đất, xe
  ['Năm nay có mua được nhà không?', 'nha-dat', 'Điền Trạch'],
  ['Có nên bán đất lúc này không?', 'nha-dat', 'Điền Trạch'],
  ['Năm nay có nên chuyển nhà không?', 'doi-nha', 'Điền Trạch'],
  ['Tôi có nên mua xe năm nay không?', 'mua-xe', 'Điền Trạch'],
  // tình cảm, gia đình
  ['Năm nay tôi có lấy chồng được không?', 'hon-nhan', 'Phu Thê'],
  ['Tôi và chồng có nên ly hôn không?', 'hon-nhan', 'Phu Thê'],
  ['Người yêu cũ muốn quay lại, tôi có nên đồng ý không?', 'tinh-cam', 'Phu Thê'],
  ['Bao giờ tôi có người yêu?', 'tinh-cam', 'Phu Thê'],
  ['Tôi có nên chia tay không?', 'tinh-cam', 'Phu Thê'],
  ['Mẹ chồng khó tính quá, năm nay có đỡ không?', 'nha-chong', 'Huynh Đệ'],
  ['Năm nay tôi có em bé không?', 'con-cai', 'Tử Tức'],
  // học, đi
  ['Năm nay tôi thi có đỗ không?', 'hoc-thi', 'Quan Lộc'],
  ['Tôi có nên đi du học không?', 'di-xa', 'Thiên Di'],
  // nghỉ việc / bỏ học để làm việc khác: đọc việc ở chỗ ĐẾN
  ['Tôi có nên nghỉ việc ra mở quán riêng không?', 'kinh-doanh', 'Quan Lộc'],
  ['Năm nay có nên nghỉ việc ở công ty này về quê kinh doanh không?', 'kinh-doanh', 'Quan Lộc'],
  ['Tôi muốn bỏ việc đi du học, có ổn không?', 'di-xa', 'Thiên Di'],
  ['Có nên nghỉ việc để đầu tư chứng khoán không?', 'dau-tu', 'Tài Bạch'],
  ['Tôi có nên nghỉ việc ở công ty này không?', 'doi-viec', 'Quan Lộc'],
  ['Nghỉ việc đi thì năm sau có tìm được việc mới không?', 'doi-viec', 'Quan Lộc'],
  ['Có nên đi nước ngoài làm việc không?', 'di-xa', 'Thiên Di'],
  // sức khoẻ, rủi ro, pháp lý
  ['Sức khoẻ năm nay của tôi thế nào?', 'suc-khoe', 'Tật Ách'],
  ['Năm nay tôi có bị tai nạn không?', 'tai-nan', 'Thiên Di'],
  ['Vụ kiện của tôi có thắng không?', 'kien-tung', 'Phụ Mẫu'],
  ['Năm nay tôi có dính thị phi không?', 'thi-phi', 'Phụ Mẫu'],
  ['Tôi có quý nhân giúp không?', 'quy-nhan', 'Mệnh'],
];
for (const [cau, ma, cung] of CAU)
  for (const c of [cau, boDau(cau)]) {
    const k = chay(c);
    kiem(k.linhVuc?.ma === ma, `«${c}» → việc ${k.linhVuc?.ma ?? '-'}, mong ${ma}`);
    kiem(cungDoc(k) === cung && k.keHoach.cungLienQuan[0] === cung, `«${c}» → cung ${cungDoc(k)} / ${k.keHoach.cungLienQuan.join(',')}, mong ${cung}`);
  }

// ── 3. Một câu nhiều việc: đọc việc đang được hỏi ────────────────────────────
const NHIEU_VIEC: [string, string][] = [
  ['Có nên mua nhà để cưới vợ không?', 'Điền Trạch'],
  ['Sau khi ly hôn tôi có mua được nhà không?', 'Điền Trạch'],
  ['Có nên vay ngân hàng mua nhà không?', 'Điền Trạch'],
  ['Thua lỗ liên tục, bao giờ mua được nhà?', 'Điền Trạch'],
  ['Có nên cùng bạn bè mở quán không?', 'Quan Lộc'],
  ['Có nên mở quán chung với bạn không?', 'Tử Tức'],
  ['Tôi có nên nghỉ việc để đi du học không?', 'Thiên Di'], // điều được hỏi là chỗ ĐẾN (27/12)
];
for (const [cau, cung] of NHIEU_VIEC) kiem(cungDoc(chay(cau)) === cung, `«${cau}» → ${cungDoc(chay(cau))}, mong ${cung}`);

// ── 4. Việc của mình hay của người được nhắc ─────────────────────────────────
const NGUOI: [cau: string, cung: string, cuaMinh: boolean][] = [
  ['Vợ chồng tôi có nên mua nhà năm nay không?', 'Điền Trạch', true],
  ['Bạn tôi rủ hùn vốn, có nên không?', 'Tử Tức', true],
  ['Sếp ép tôi nghỉ việc, tôi có nên nghỉ không?', 'Quan Lộc', true],
  ['Bố mẹ bắt tôi lấy chồng, tôi có nên lấy không?', 'Phu Thê', true],
  ['Tôi với em gái mở shop được không?', 'Quan Lộc', true],
  ['Tôi và chị gái có nên mua đất không?', 'Điền Trạch', true],
  ['Vợ tôi có nên mở quán không?', 'Phu Thê', false],
  ['Con tôi năm nay thi đại học có đỗ không?', 'Tử Tức', false],
  ['Tôi muốn con tôi đi du học có được không?', 'Tử Tức', false],
  ['Mẹ tôi dạo này sức khoẻ thế nào?', 'Phụ Mẫu', false],
  ['Em trai tôi có nên đổi việc không?', 'Huynh Đệ', false],
  ['Bạn thân tôi thì sao?', 'Nô Bộc', false],
  // "đẻ" đi sau người thân là nói về người ấy, không phải chuyện sinh con
  ['Mẹ đẻ tôi thế nào?', 'Phụ Mẫu', false],
  ['Bố ruột của tôi năm nay thế nào?', 'Phụ Mẫu', false],
  ['Anh em đẻ của tôi thế nào?', 'Huynh Đệ', false],
];
for (const [cau, cung, cuaMinh] of NGUOI) {
  const k = chay(cau);
  kiem(cungDoc(k) === cung, `«${cau}» → ${cungDoc(k)}, mong ${cung}`);
  kiem(viecCuaNguoiHoi(cau) === cuaMinh, `«${cau}» → việc của ${cuaMinh ? 'người khác' : 'mình'}, mong ngược lại`);
}

// ── 5. Tên cung người dùng gọi thẳng thắng bảng ──────────────────────────────
kiem(cungDoc(chay('Cung Thiên Di của tôi năm nay thế nào?')) === 'Thiên Di', 'gọi thẳng cung Thiên Di mà đọc cung khác');
kiem(cungDoc(chay('Cung Tài Bạch có hợp mua nhà không?')) === 'Tài Bạch', 'gọi thẳng cung Tài Bạch mà đọc theo việc');

// ── 6. Chữ gần giống nhưng không phải việc đó ────────────────────────────────
const KHONG: [string, string][] = [
  ['Với điều kiện hiện tại tôi có ổn không?', 'kien-tung'],
  ['Sự kiện tuần tới có suôn sẻ không?', 'kien-tung'],
  ['Thi thoảng tôi thấy chán, có sao không?', 'hoc-thi'],
  ['Có con đường nào khác không?', 'con-cai'],
  ['Sao lại vậy?', 'vay-no'],
  ['Sao lai vay?', 'vay-no'],
  ['Ban than toi thi sao?', 'hoc-thi'],
  ['Nhà hàng này ăn ngon không?', 'nha-dat'],
  ['Năm nay thế nào?', 'nha-dat'],
];
for (const [cau, ma] of KHONG) {
  const o = timLinhVuc(cau);
  kiem(o?.chinh.ma !== ma && !o?.phu.some((x) => x.ma === ma), `«${cau}» bị hiểu thành ${ma}`);
}

// ── 7. Câu hỏi nối giữ việc của lượt trước, đổi việc thì đổi cung ────────────
const NOI: [truoc: string, sau: string, cung: string][] = [
  ['Năm nay có nên mua nhà không?', 'Thế còn năm sau?', 'Điền Trạch'],
  ['Tôi có nên hùn vốn với bạn không?', 'Vì sao vậy?', 'Tử Tức'],
  ['Năm nay có nên mua nhà không?', 'Còn sức khoẻ thì sao?', 'Tật Ách'],
  ['Vụ kiện của tôi có thắng không?', 'Bao giờ xong?', 'Phụ Mẫu'],
  ['Tôi có nên đi du học không?', 'Tháng nào tốt?', 'Thiên Di'],
  ['Cung Thiên Di của tôi năm nay thế nào?', 'Thế còn năm sau?', 'Thiên Di'],
];
for (const [truoc, sau, cung] of NOI) {
  const k = chay(sau, [truoc]);
  kiem(cungDoc(k) === cung, `«${truoc}» rồi «${sau}» → ${cungDoc(k)} (${k.linhVuc?.ma ?? '-'}), mong ${cung}`);
}

// ── 8. Đường cũ không đổi: không bật thì không có việc, không có cung chính ──
for (const [cau] of CAU) {
  const k = chay(cau, [], false);
  kiem(k.linhVuc === undefined && k.cungChinh === undefined, `«${cau}»: chưa bật bảng mà đã đổi cách đọc`);
}

// ── 9. Câu sách nguyên văn (máy có kho sách mới kiểm được, CI bỏ qua) ────────
const TEP: Record<MaSach, string> = {
  HS: 'Tử Vi hàm số - Nguyễn Phát Lộc.md',
  TH: 'Tử vi tổng hợp.md',
  TT2: 'Tử Vi đẩu số tinh thành - Tập 2.md',
  THP1: 'Tứ Hoá Phái - Tập 1.md',
  THP2: 'Tứ Hoá Phái - Tập 2.md',
};
const kho = process.env.KHO_SACH_TUVI || 'D:/Tài liệu tử vi/markdown';
if (existsSync(kho)) {
  const chuan = (x: string) => x.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const dong = Object.fromEntries(
    Object.entries(TEP).map(([ma, tep]) => [ma, readFileSync(join(kho, tep), 'utf8').split(/\r?\n/).map(chuan)])
  );
  let n = 0;
  for (const lv of LINH_VUC)
    for (const s of lv.sach) {
      n++;
      kiem(dong[s.sach].some((d) => d.includes(chuan(s.trich))), `${lv.ma}: sách ${s.sach} không có câu «${s.trich}»`);
    }
  console.log(`  đối chiếu sách: ${n} câu trích`);
} else console.log(`  đối chiếu sách: bỏ qua (không có ${kho})`);

console.log(`\n${loi ? `✗ ${loi}/${soCa} ca hỏng` : `✓ ${soCa} ca xanh`} (${LINH_VUC.length} lĩnh vực)`);
process.exit(loi ? 1 : 0);
