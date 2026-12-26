/**
 * Kiểm `lib/tuvi/xep-cung-goc.ts` (CELES-102, bảng ở mục 2.5 của
 * `docs/thiet-ke/CELES-102-hoi-celes-dot-1.md`) trên lá số THẬT do engine an.
 *
 * Mỗi dòng của bảng là một ca. Ca nào không gặp lần nào trong mẫu thì test đỏ: mẫu không còn phủ ca đó.
 *  1. Mức xếp đúng theo từng dòng bảng (mỗi dòng có câu sách ở đầu tệp engine).
 *  2. Hóa Kỵ hay lục sát toạ thủ chỉ hạ một bậc, dù có mấy sao.
 *  3. Ghép ba cung: cùng phía, một bên không nghiêng, trái nhau thì Phúc Đức quyết.
 *  4. Không mức nào chiếm gần hết: bảng phải phân biệt được người này với người kia.
 *
 * Chạy: npx tsx scripts/test-xep-cung-goc.ts — offline.
 */

import { lapLaSo, type LaSo } from '../lib/tuvi/ansao';
import { SAT_TINH, xetVoChinhDieu } from '../lib/tuvi/chieu-sao';
import { tuoiAmTaiNam } from '../lib/tuvi/hanh-trinh';
import { xetLaSo } from '../lib/tuvi/xet-cung';
import { mucNenGoc, xepCungGoc, type BucCung, type LyCung, type XepCung } from '../lib/tuvi/xep-cung-goc';

let loi = 0;
const dem: Record<string, number> = {};
const gap = (ca: string) => (dem[ca] = (dem[ca] ?? 0) + 1);
function kiem(dk: boolean, mo: string) {
  if (dk) return;
  loi++;
  if (loi <= 30) console.error('  ✗ ' + mo);
}

const SANG = new Set(['M', 'V', 'D']);
const chinhTinh = (la: LaSo, i: number) => la.cungs[i].sao.filter((s) => s.loai === 'chinh-tinh');
const co = (la: LaSo, i: number, ten: string) => la.cungs[i].sao.some((s) => s.ten === ten);
const khongVong = (la: LaSo, i: number) => la.cungs[i].coTuan || la.cungs[i].coTriet;
/** Triệt ở tam phương tứ chính hoặc hai cung giáp */
const quanhCoTriet = (la: LaSo, i: number) => [0, 1, 4, 6, 8, 11].some((d) => la.cungs[(i + d) % 12].coTriet);
const coLy = (x: XepCung, ma: LyCung) => x.ly.some((l) => l.ma === ma);
const moTa = (la: LaSo, x: XepCung) =>
  `${la.thongTin.canChiNam} ${x.tenCung} (chi ${x.chiIndex}) ${chinhTinh(la, x.chiIndex).map((s) => `${s.ten} ${s.doSang}`).join(', ') || 'trống'} → ${x.buc} [${x.ly.map((l) => l.ma).join(', ')}]`;

/** Đủ 60 năm can chi. Nam nữ xen kẽ: mức xếp cung gốc không phụ thuộc giới tính, chỉ vòng sao đổi chiều */
function* mau(): Generator<LaSo> {
  let n = 0;
  for (let nam = 1950; nam <= 2009; nam++)
    for (const thang of [1, 5, 9])
      for (let gio = 0; gio < 24; gio += 4)
        yield lapLaSo({ ngay: 1 + ((nam * 7 + thang * 3 + gio) % 28), thang, nam, gio, phut: 0, gioiTinh: n++ % 2 ? 'nu' : 'nam' });
}

const HOI = ['Quan Lộc', 'Tài Bạch', 'Phu Thê', 'Điền Trạch', 'Tật Ách'];
const phanBo: Record<BucCung, number> = { vung: 0, thuong: 0, yeu: 0 };
const phiaNen = { vung: 0, yeu: 0, khong: 0 };
let soLa = 0;

for (const la of mau()) {
  soLa++;
  for (const tenHoi of HOI) {
    const i = la.cungs.findIndex((c) => c.tenCung === tenHoi);
    const x = xepCungGoc(la, xetLaSo(la, { cungHoi: i }), i);
    phanBo[x.buc]++;
    const cs = chinhTinh(la, i);
    const ten = new Set(cs.map((s) => s.ten));
    const sang = cs.length > 0 && cs.every((s) => !!s.doSang && SANG.has(s.doSang));
    const ham = cs.length > 0 && cs.every((s) => s.doSang === 'H');
    const hung = coLy(x, 'hung-toa-thu');
    const nhatNguyet = ten.has('Thái Dương') && ten.has('Thái Âm') && (i === 1 || i === 7);
    const mo = moTa(la, x);

    kiem(x.ly.length > 0, `mức nào cũng phải có lý do: ${mo}`);

    if (tenHoi === 'Tật Ách' && khongVong(la, i)) {
      // Nâng đúng một bậc so với chính cung đó khi không có Tuần Triệt; không hạ vì sao xấu đã bị chắn
      gap(`Tật Ách có Tuần Triệt: ${cs.length ? (sang ? 'sáng' : ham ? 'hãm' : 'lẫn lộn') : 'trống'}`);
      kiem(coLy(x, 'tat-ach-duoc-chan') && x.buc !== 'yeu', `HS 4254: Tật Ách có Tuần Triệt không thể yếu: ${mo}`);
      if (sang) kiem(x.buc === 'vung', `HS 4254: ${mo}`);
      kiem(!coLy(x, 'tuan-triet-bot') && !coLy(x, 'tuan-triet-go'), `Tuần Triệt ở Tật Ách bị tính hai lần: ${mo}`);
    } else if (nhatNguyet) {
      if (khongVong(la, i)) {
        gap('Nhật Nguyệt Sửu Mùi có Tuần Triệt');
        kiem(x.buc === 'vung', `HS 1749 phải là vững: ${mo}`);
      } else if (!hung) {
        gap(tenHoi === 'Quan Lộc' ? 'Nhật Nguyệt Sửu Mùi ở Quan Lộc' : 'Nhật Nguyệt Sửu Mùi ở cung khác');
        kiem(x.buc === (tenHoi === 'Quan Lộc' ? 'yeu' : 'thuong'), `HS 1684: ${mo}`);
      }
    } else if (sang && !hung) {
      const giuMuc = [...ten].every((t) => t === 'Phá Quân' || t === 'Thiên Đồng');
      if (khongVong(la, i) && !giuMuc) {
        gap('sáng gặp Tuần Triệt');
        kiem(x.buc === 'thuong', `AB 4813 phải là thường: ${mo}`);
      } else if (coLy(x, 'bi-pha')) {
        gap('sáng bị phá');
        kiem(x.buc === 'thuong', `sáng bị phá phải là thường: ${mo}`);
      } else if (tenHoi === 'Phu Thê' && [...ten].some((t) => ['Phá Quân', 'Liêm Trinh', 'Tham Lang'].includes(t))) {
        gap('võ cách ở Phu Thê');
        kiem(x.buc === 'thuong', `HS 1393 cao nhất là thường: ${mo}`);
      } else if (tenHoi === 'Phu Thê' && ten.has('Thất Sát')) {
        const danThan = i === 2 || i === 8;
        gap(danThan ? 'Thất Sát Dần Thân ở Phu Thê' : 'Thất Sát ở Phu Thê');
        kiem(x.buc === (danThan ? 'vung' : 'thuong'), `HS 1864: ${mo}`);
      } else if (ten.has('Phá Quân')) {
        gap(coLy(x, 'pha-quan-thieu-do') ? 'Phá Quân sáng thiếu sao đỡ' : 'Phá Quân sáng có sao đỡ');
        kiem(x.buc === (coLy(x, 'pha-quan-thieu-do') ? 'thuong' : 'vung'), `HS 1457: ${mo}`);
      } else {
        gap(khongVong(la, i) ? 'Thiên Đồng sáng có Tuần Triệt' : 'sáng, không vướng');
        kiem(x.buc === 'vung', `phải là vững: ${mo}`);
      }
    } else if (ham && !hung) {
      if (coLy(x, 'phan-cach')) {
        gap(`hợp tuổi: ${x.ly.find((l) => l.ma === 'phan-cach')!.sao[0]}`);
        kiem(x.buc === (i === la.menhIndex ? 'vung' : 'thuong'), `HS 2018, 1286: ${mo}`);
      } else if (khongVong(la, i)) {
        gap('hãm gặp Tuần Triệt');
        kiem(x.buc === 'thuong', `hãm có Tuần Triệt là thường, không lên vững: ${mo}`);
      } else if (coLy(x, 'ham-nhe')) {
        gap(`hãm nhẹ: ${x.ly.find((l) => l.ma === 'ham-nhe')!.sao.join(' + ')}`);
        kiem(x.buc === 'thuong', `hãm nhẹ là thường: ${mo}`);
      } else if (coLy(x, 'duoc-cuu')) {
        gap('hãm được cứu');
        kiem(x.buc === 'thuong', `hãm được cứu là thường: ${mo}`);
      } else {
        gap('hãm, không ai cứu');
        kiem(x.buc === 'yeu', `phải là yếu: ${mo}`);
      }
    } else if (cs.length && !hung) {
      gap(coLy(x, 'bi-pha') ? 'lẫn lộn bị phá' : 'lẫn lộn');
      kiem(x.buc === (coLy(x, 'bi-pha') ? 'yeu' : 'thuong'), `lẫn sáng hãm: ${mo}`);
    } else if (!cs.length && !hung) {
      const ma = x.ly[0].ma;
      gap(`cung trống: ${ma}`);
      const dep = ma === 'trong-nhieu-khong' || ma === 'trong-nhat-nguyet';
      kiem(x.buc === (dep ? 'vung' : ma === 'trong-bi-can' ? 'yeu' : 'thuong'), `cung trống: ${mo}`);
      const v = xetVoChinhDieu(la, la.cungs[i])!;
      kiem((v.chieu === 'thuan') === dep, `cung trống đẹp phải khớp xetVoChinhDieu khi chưa kể tuổi: ${mo}`);
      if (ma === 'trong-nhieu-khong') kiem(x.ly[0].sao.length === v.soKhong, `đếm sao Không lệch engine: ${mo}`);
    }

    // 2. Sao hạ bậc phải thật sự đứng trong cung, và chỉ hạ một bậc so với lúc chưa kể nó
    if (hung) {
      const sao = x.ly.find((l) => l.ma === 'hung-toa-thu')!.sao;
      gap(sao.length > 1 ? 'nhiều sao xấu toạ thủ' : 'một sao xấu toạ thủ');
      kiem(sao.every((t) => co(la, i, t) && (t === 'Hóa Kỵ' || SAT_TINH.has(t))), `sao hạ bậc không đứng trong cung: ${mo}`);
      kiem(!khongVong(la, i), `cung có Tuần Triệt chắn thì sao xấu đã lép vế (KL 2608): ${mo}`);
      kiem(x.buc !== 'vung', `có sao xấu toạ thủ không ai kìm mà vẫn vững: ${mo}`);
      if (coLy(x, 'sang') && x.ly.length === 2) kiem(x.buc === 'thuong', `sáng chỉ được hạ một bậc: ${mo}`);
    }

    // 3. Ghép ba cung, ở tuổi 24 rồi 44 (Triệt còn mạnh / đã hết, chưa / đã xét Thân)
    const theoTuoi = [tuoi(la, 24), tuoi(la, 44)].map((nam) => ({ nam, n: mucNenGoc(la, i, nam) }));
    const [tre, gia] = theoTuoi.map((t) => t.n.cungHoi);
    if (tre.buc !== gia.buc) {
      gap('đổi mức theo tuổi');
      kiem(quanhCoTriet(la, i), `HS 4248, chỉ Triệt mới làm mức đổi theo tuổi: ${mo}`);
    }
    if (!cs.length && coLy(tre, 'trong-nhieu-khong') && tre.ly[0].sao.length === 3 && tre.ly[0].sao.includes('Triệt')) {
      gap('cung trống hết đẹp khi Triệt hết mạnh');
      kiem(!coLy(gia, 'trong-nhieu-khong') && (gia.buc !== 'vung' || coLy(gia, 'tat-ach-duoc-chan')), `HS 4256: ${mo}`);
    }
    for (const { nam, n } of theoTuoi) {
      phiaNen[n.phia ?? 'khong']++;
      const p = (b: BucCung) => (b === 'thuong' ? null : b);
      const a = p(n.cungHoi.buc);
      const b = n.menh.chiIndex === i ? null : (p(n.menh.buc) ?? (n.than ? p(n.than.buc) : null));
      if (a && b && a !== b) {
        gap(n.phucQuyet ? 'trái nhau, Phúc Đức quyết' : 'trái nhau, không chỉnh');
        kiem(n.phia === (n.phucQuyet ? p(n.phuc.buc) : null), `trái nhau phải theo Phúc Đức: ${mo}`);
      } else {
        gap(a && b ? 'cùng phía' : a || b ? 'một bên không nghiêng' : 'không bên nào nghiêng');
        kiem(n.phia === (a ?? b), `ghép sai phía: ${mo}`);
      }
      kiem(n.khongLenRo === (a === 'vung' && b === 'yeu'), `TH 309, cờ không lên rõ: ${mo}`);
      if (n.than) {
        gap('có xét Thân');
        kiem(tuoiAmTaiNam(la, nam) > 30 && p(n.menh.buc) === null, `chỉ xét Thân ở nửa đời sau khi Mệnh không nghiêng: ${mo}`);
      }
    }
  }
}

function tuoi(la: LaSo, t: number): number {
  return la.thongTin.amLich.nam + t - 1;
}

// ── Ca phải gặp ───────────────────────────────────────────────────────────────────────────────
for (const ca of [
  'Nhật Nguyệt Sửu Mùi có Tuần Triệt',
  'Nhật Nguyệt Sửu Mùi ở Quan Lộc',
  'Nhật Nguyệt Sửu Mùi ở cung khác',
  'sáng gặp Tuần Triệt',
  'sáng bị phá',
  'sáng, không vướng',
  'võ cách ở Phu Thê',
  'Thất Sát Dần Thân ở Phu Thê',
  'Thất Sát ở Phu Thê',
  'Phá Quân sáng thiếu sao đỡ',
  'Phá Quân sáng có sao đỡ',
  'Tật Ách có Tuần Triệt: sáng',
  'Tật Ách có Tuần Triệt: hãm',
  'Tật Ách có Tuần Triệt: lẫn lộn',
  'Tật Ách có Tuần Triệt: trống',
  'Thiên Đồng sáng có Tuần Triệt',
  'hãm gặp Tuần Triệt',
  'hãm nhẹ: Thái Dương',
  'hãm nhẹ: Thái Âm',
  'hãm nhẹ: Cự Môn',
  'hãm nhẹ: Thiên Đồng + Kình Dương',
  'hãm được cứu',
  'hãm, không ai cứu',
  'lẫn lộn',
  'lẫn lộn bị phá',
  'hợp tuổi: Thiên Đồng',
  'hợp tuổi: Cự Môn',
  'cung trống hết đẹp khi Triệt hết mạnh',
  'đổi mức theo tuổi',
  'cung trống: trong-nhieu-khong',
  'cung trống: trong-nhat-nguyet',
  'cung trống: trong-bi-can',
  'cung trống: trong-thuong',
  'một sao xấu toạ thủ',
  'nhiều sao xấu toạ thủ',
  'cùng phía',
  'một bên không nghiêng',
  'không bên nào nghiêng',
  'trái nhau, Phúc Đức quyết',
  'trái nhau, không chỉnh',
  'có xét Thân',
])
  kiem((dem[ca] ?? 0) > 0, `mẫu quét không gặp ca nào: ${ca}`);

// ── 4. Phân bố ────────────────────────────────────────────────────────────────────────────────
const tong = phanBo.vung + phanBo.thuong + phanBo.yeu;
const pt = (n: number, t = tong) => Math.round((n / t) * 100);
for (const b of ['vung', 'thuong', 'yeu'] as const)
  kiem(pt(phanBo[b]) >= 12 && pt(phanBo[b]) <= 60, `mức ${b} chiếm ${pt(phanBo[b])}%: bảng không còn phân biệt được người với người`);

const tongNen = phiaNen.vung + phiaNen.yeu + phiaNen.khong;
console.log(
  `${soLa} lá × ${HOI.length} cung: vững ${pt(phanBo.vung)}%, thường ${pt(phanBo.thuong)}%, yếu ${pt(phanBo.yeu)}% | ` +
    `sau khi ghép ba cung: vững ${pt(phiaNen.vung, tongNen)}%, yếu ${pt(phiaNen.yeu, tongNen)}%, không chỉnh ${pt(phiaNen.khong, tongNen)}%`
);
if (process.argv.includes('--ca')) for (const [k, v] of Object.entries(dem).sort((a, b) => b[1] - a[1])) console.log(`  ${String(v).padStart(6)}  ${k}`);
console.log(loi ? `TRƯỢT ${loi} chỗ` : 'ĐẠT');
process.exit(loi ? 1 : 0);
