/**
 * Câu hỏi về lá số gốc trong Hỏi Celes (CELES-120): "số mình có giàu không", "con cái có hiếu không".
 *  1. Hỏi gì thì đọc đúng cung ấy và mở đầu đúng chuyện ấy.
 *  2. Mọi chữ gửi cho model là câu nói được: không nhãn nội bộ, không chữ sách chưa dịch, không hù doạ.
 *  3. Sao nêu trong câu trả lời có thật ở cung được nói (hoặc cung đối, khi cung trống sao chính).
 *  4. Câu nghĩa sao có nguyên văn trong sách (chỉ chạy khi có KHO_SACH_TUVI).
 * Chạy: npx tsx scripts/test-ke-goc.ts
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { lapLaSo, type LaSo } from '../lib/tuvi/ansao';
import { SAO_KEM, SAO_O_CUNG, type CauSao } from '../lib/tuvi/nghia-sao-goc';
import { saoChinhTheoCung } from '../lib/rag/boi-canh-la-so';
import { HOI, KE_BEN, soatBaiKe } from '../lib/rag/focused/chay-ke-han';
import { MAU_KE_GOC } from '../lib/rag/focused/giong-ke-goc';
import { dungDeKeGoc, TRA_LOI_GOC } from '../lib/rag/focused/ke-goc';
import { baiGhepSan, loiGoiKeHan } from '../lib/rag/focused/ke-han';
import { lapKeHoachFocused } from '../lib/rag/focused/ke-thua';
import { docLaGoc } from '../lib/rag/focused/la-goc';
import { phanKhuon } from '../lib/rag/focused/phan-loai';
import { quangDocLuot } from '../lib/rag/focused/quang-doc';
import { demAmTiet, timNhan } from './cham/loi-celes';

let hong = 0;
let so = 0;
function kiem(ten: string, dung: boolean, them = '') {
  so += 1;
  if (dung) return;
  hong += 1;
  if (hong <= 25) console.log(`✗ ${ten}${them ? ` | ${them}` : ''}`);
}
const DOA = /(?<![\p{L}])(?:chết|yểu|ung thư|tù tội|tàn tật|goá|góa|khắc (?:vợ|chồng|con|cha|mẹ))(?![\p{L}])/iu;
const CHU_SACH = /(?<![\p{L}])(?:hãm địa|đắc địa|miếu địa|vượng địa|toạ thủ|tọa thủ|hội chiếu|xung chiếu|đồng cung|thủ mệnh)(?![\p{L}])/iu;
function sach(ten: string, chu: string) {
  const n = timNhan(chu);
  kiem(`${ten}: không nhãn`, !n.length, JSON.stringify(n).slice(0, 160));
  kiem(`${ten}: không gạch dài, không chỗ trống`, !/[—–]|undefined|null|NaN|\[object|\{moc\}/.test(chu), chu.slice(0, 80));
  kiem(`${ten}: không hù doạ`, !DOA.test(chu), chu.match(DOA)?.[0]);
  kiem(`${ten}: không chữ sách chưa dịch`, !CHU_SACH.test(chu), chu.match(CHU_SACH)?.[0]);
}

/* ---- 1. Kho câu */
for (const [c, cau] of Object.entries(TRA_LOI_GOC)) {
  kiem(`${c}: đủ năm mức, không mức nào trùng câu`, cau.length === 5 && new Set(cau).size === 5);
  for (const x of cau) { sach(`mở ${c}`, x); kiem(`mở ${c} dài vừa`, demAmTiet(x) <= 34, x); }
}
const cauSao: [string, CauSao][] = [];
for (const [mat, bang] of Object.entries(SAO_O_CUNG)) {
  kiem(`${mat}: đủ 14 sao chính`, Object.keys(bang).length === 14);
  for (const [sao, o] of Object.entries(bang)) for (const c of [o.sang, o.ham]) if (c) cauSao.push([`${mat}/${sao}`, c]);
}
for (const [ten, c] of cauSao) {
  sach(ten, c.cau);
  kiem(`${ten}: vế câu, viết thường, không chấm cuối, ngắn`, /^\p{Ll}/u.test(c.cau) && !/[.!?]$/.test(c.cau) && demAmTiet(c.cau) <= 30, c.cau);
}
for (const k of SAO_KEM) for (const [mat, c] of Object.entries(k.cau)) sach(`kèm ${k.sao} ${mat}`, c);
for (const m of MAU_KE_GOC) sach(`mẫu ${m.hoi}`, `${m.hoi}\n${m.dap}`);

/* ---- 2. Hỏi gì đọc nấy */
function doc(laSo: LaSo, cauHoi: string) {
  const kt = lapKeHoachFocused({ cauHoi, saoTheoCung: saoChinhTheoCung(laSo), lichSu: [], namNay: 2026, namXem: 2026 } as never) as ReturnType<typeof lapKeHoachFocused>;
  const pl = phanKhuon({ cauHoi, keHoach: kt.keHoach, doiTuong: kt.doiTuong });
  const q = quangDocLuot({ cauHoi, khuon: pl.khuon, keHoach: kt.keHoach, coThang: false, linhVuc: kt.linhVuc, nguoi: kt.doiTuong });
  if (q.tang !== 'goc') return { tang: q.tang };
  const d = docLaGoc({ laSo, loi: q.loiGoc, viec: q.viec, namXem: 2026, coKhong: pl.khuon === 'A' });
  const r = dungDeKeGoc({ laSo, doc: d, cauHoi, maViec: kt.linhVuc?.ma, vai: kt.doiTuong?.vai ?? null, namNay: 2026, nang: false, lichSu: [], keBen: KE_BEN, hoiNamNay: HOI });
  return { tang: 'goc', cung: d.cungDoc[0], r };
}
const BANG: [cau: string, cung: string, mo: string][] = [
  ['Số tôi có nghèo không?', 'Tài Bạch', 'giau'],
  ['Số tôi có giàu không?', 'Tài Bạch', 'giau'],
  ['Tôi có giữ được tiền không?', 'Điền Trạch', 'giu-tien'],
  ['Tôi có số mua được nhà không?', 'Điền Trạch', 'nha'],
  ['Tôi có số đi nước ngoài không?', 'Thiên Di', 'di'],
  ['Tôi có đi nước ngoài sống được không?', 'Thiên Di', 'di'],
  ['Con cái tôi sau này có hiếu không?', 'Tử Tức', 'con'],
  ['Sau này con cái có hiếu với tôi không?', 'Tử Tức', 'con'],
  ['Bố mẹ tôi có giúp được tôi không?', 'Phụ Mẫu', 'chaMe'],
  ['Tôi có mấy đời vợ?', 'Phu Thê', 'may-doi'],
  ['Tính tôi thế nào, điểm yếu nhất là gì?', 'Mệnh', ''],
  ['Sao tôi hay bị lừa?', 'Mệnh', ''],
  ['Tôi hợp nghề gì thì bền?', 'Quan Lộc', ''],
  ['Người thế nào thì hợp với tôi?', 'Phu Thê', ''],
  ['Chồng tôi là người thế nào?', 'Phu Thê', 'nguoi'],
  ['Về già tôi sống thế nào?', '', 'hau-van'],
];
const THU_NHAT = lapLaSo({ ngay: 12, thang: 4, nam: 1994, gio: 7, gioiTinh: 'nu' });
for (const [cau, cung, mo] of BANG) {
  const d = doc(THU_NHAT, cau);
  kiem(`"${cau}" đọc lá số gốc`, d.tang === 'goc' && !!d.r, d.tang);
  if (d.tang !== 'goc' || !d.r) continue;
  if (cung) kiem(`"${cau}" đọc cung ${cung}`, d.cung === cung, d.cung);
  const dau = d.r.de.traLoi[0];
  if (mo === 'nguoi') kiem(`"${cau}" tả người ấy trước`, dau.includes('người bạn đời'), dau);
  else if (mo) kiem(`"${cau}" mở đúng chuyện ${mo}`, (TRA_LOI_GOC as Record<string, readonly string[]>)[mo].includes(dau), dau);
}
for (const cau of ['Năm nay con cái tôi thế nào?', 'Dạo này chồng tôi sao vậy?', 'Tháng này bố mẹ tôi có giúp được tôi không?'])
  kiem(`"${cau}" không đọc lá số gốc`, doc(THU_NHAT, cau).tang !== 'goc');

/* Hỏi người bạn đời mà bài lại tả người hỏi; nói chưa giàu rồi lại "giàu nhờ" */
for (let i = 0; i < 60; i += 1) {
  const laSo = lapLaSo({ ngay: 1 + ((i * 7) % 28), thang: 1 + ((i * 5) % 12), nam: 1958 + ((i * 11) % 47), gio: (i * 5) % 24, gioiTinh: i % 2 ? 'nam' : 'nu' });
  const vo = doc(laSo, 'Vợ tôi là người thế nào?');
  kiem(`lá ${i}: tả người ấy, không chuyển sang tả người hỏi`, !!vo.r && !vo.r.de.veNguoi && !vo.r.de.chuyen.some((x) => x.cau.includes('chuyện hay gặp là bạn ')));
  const giau = doc(laSo, 'Tôi có số giàu không, giàu nhờ cái gì?');
  kiem(`lá ${i}: tính người gắn với chuyện làm ra tiền`, !!giau.r && (!giau.r.de.veNguoi || giau.r.de.veNguoi.startsWith('Bạn làm ra tiền')), giau.r?.de.veNguoi ?? '');
}

// Hỏi sức khoẻ thì sao đi kèm phải nói chuyện thân thể, không mượn câu chung "sắp được rồi lại thôi" (CELES-120, vòng 3)
{
  let coKem = 0;
  const chung = SAO_KEM.map((k) => k.cau.chung);
  const khoeXau = SAO_KEM.filter((k) => !k.tot).map((k) => k.cau.khoe);
  for (let t = 1; t <= 12; t += 1) {
    const laSo = lapLaSo({ ngay: 7, thang: t, nam: 1987, gio: t % 12, gioiTinh: t % 2 ? 'nu' : 'nam' });
    const de = doc(laSo, 'Sức khoẻ của tôi cần chú ý gì nhất?').r?.de;
    kiem(`sức khoẻ tháng ${t}: có đề`, !!de);
    if (!de) continue;
    kiem(`sức khoẻ tháng ${t}: không dùng câu chung`, !de.traLoi.some((c) => chung.some((x) => c.includes(x))), de.traLoi.join(' / '));
    const o = de.traLoi.findIndex((c) => c.startsWith('Nhưng') && khoeXau.some((x) => c.includes(x)));
    if (o >= 0) { coKem += 1; kiem(`sức khoẻ tháng ${t}: chỗ cần để ý đứng ngay sau câu trả lời`, o === 1, de.traLoi.join(' / ')); }
  }
  kiem('mẫu có lá gặp sao đi kèm ở Tật Ách', coKem > 0);
}

/* ---- 3. Nhiều lá số, nhiều câu */
let de = 0;
let khong = 0;
const moDau = new Map<string, Set<string>>();
for (let i = 0; i < 90; i += 1) {
  const laSo = lapLaSo({ ngay: 1 + ((i * 7) % 28), thang: 1 + ((i * 5) % 12), nam: 1958 + ((i * 11) % 47), gio: (i * 5) % 24, gioiTinh: i % 2 ? 'nam' : 'nu' });
  for (const [cau] of BANG) {
    const d = doc(laSo, cau);
    if (d.tang !== 'goc') { kiem(`lá ${i} "${cau}" vẫn đọc lá số gốc`, false); continue; }
    if (!d.r) { khong += 1; continue; }
    de += 1;
    const { de: x, dauVao } = d.r;
    if (!moDau.has(cau)) moDau.set(cau, new Set());
    moDau.get(cau)!.add(x.traLoi[0]);
    const ten = `lá ${i} "${cau}"`;
    const goi = loiGoiKeHan(x, dauVao);
    sach(ten, `${goi.system}\n${goi.user}`);
    const ghep = baiGhepSan(x);
    sach(`${ten} ghép sẵn`, ghep);
    const loi = soatBaiKe(ghep, x, dauVao);
    kiem(`${ten}: bản ghép sẵn qua được bước soát`, !loi.length, JSON.stringify(loi).slice(0, 120));
    kiem(`${ten}: chip không trùng câu vừa hỏi`, x.chip.length >= 2 && !x.chip.includes(cau));
    for (const c of [...x.traLoi, x.veNguoi ?? '']) {
      const m = c.match(/^Cung (\p{Lu}\p{L}*(?: \p{Lu}\p{L}*)*) của bạn có (\p{Lu}\p{L}*(?: \p{Lu}\p{L}*)*)/u);
      if (!m) continue;
      const cung = laSo.cungs.find((k) => k.tenCung === m[1]);
      kiem(`${ten}: ${m[2]} có thật ở cung ${m[1]}`, !!cung?.sao.some((s) => s.ten === m[2]), c.slice(0, 90));
    }
    for (const c of x.traLoi) {
      const m = c.match(/^Cung (.+?) có (Tuần và Triệt|Tuần|Triệt)/);
      const cung = m && laSo.cungs.find((k) => k.tenCung === m[1]);
      if (m && cung) kiem(`${ten}: ${m[2]} đúng cung`, (!m[2].includes('Tuần') || !!cung.coTuan) && (!m[2].includes('Triệt') || !!cung.coTriet), c);
    }
  }
}
kiem('hiếm khi phải về đường cũ', khong / (de + khong) < 0.03, `${khong}/${de + khong}`);
for (const [cau, tap] of moDau) kiem(`"${cau}": các lá khác nhau nghe câu mở khác nhau`, tap.size >= 3, String(tap.size));

/* ---- 4. Nguyên văn sách */
const kho = process.env.KHO_SACH_TUVI;
if (kho && existsSync(kho)) {
  const chuan = (x: string) => x.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const docSach = (t: string) => chuan(readFileSync(join(kho, t), 'utf8'));
  const chu = docSach('Tử Vi đẩu số toàn thư - Vũ Tài Lục.md');
  const hs = docSach('Tử Vi hàm số - Nguyễn Phát Lộc.md');
  for (const [ten, c] of cauSao) {
    kiem(`${ten}: có nguồn`, !!(c.chu || c.hs));
    if (c.chu) kiem(`${ten}: nguyên văn Toàn thư`, chu.includes(chuan(c.chu)), c.chu.slice(0, 80));
    if (c.hs) kiem(`${ten}: nguyên văn Hàm số`, hs.includes(chuan(c.hs)), c.hs.slice(0, 80));
  }
}

console.log(hong ? `\nHỎNG ${hong}/${so}` : `ĐẠT ${so}/${so} (${de} đề, ${khong} lượt về đường cũ)`);
process.exit(hong ? 1 : 0);
