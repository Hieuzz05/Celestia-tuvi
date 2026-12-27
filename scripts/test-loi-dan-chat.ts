/**
 * CELES-102 bước d: lời dẫn mới của Hỏi Celes (`lib/rag/focused/loi-dan-chat.ts`), không mạng, không model.
 *
 * Lỗi mất lượt ngày 21/11 có chung một gốc: máy đưa cho model một câu, model chép đúng câu đó,
 * rồi chính bộ kiểm của máy chặn nó. Nên bài này đóng vai một model CHÉP NGUYÊN VĂN mọi dòng của
 * khối kết luận, chạy trọn đường thật (planner, dữ kiện, phép cân, prompt, bộ kiểm) trên nhiều lá
 * số, và đòi: gọi đúng một lần, không lỗi nào.
 *
 * Ngoài ra soát từng dòng in ra bằng lá số thật: sao đứng cung nào phải ghi đúng cung ấy.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { lapLaSo, tamPhuongTuChinh, type LaSo } from '../lib/tuvi/ansao';
import { bayGioAm, type ThoiDiemAm } from '../lib/tuvi/bay-gio';
import { CHINH_TINH } from '../lib/tuvi/constants';
import { tuHoaGoc } from '../lib/tuvi/tu-hoa-han';
import { mucNenGoc } from '../lib/tuvi/xep-cung-goc';
import { traLoiFocused } from '../lib/rag/focused/tra-loi-focused';
import { phienBanHienTai } from '../lib/rag/tra-loi';
import { dungPromptFocused, khoiKetLuanLuot, type DauVaoPromptFocused } from '../lib/rag/focused/prompt';
import { loaiSuKienCua } from '../lib/rag/focused/phan-loai';
import { doiKyHieuSang, khoiKhuonChat, SYSTEM_CHAT, tenDauHieu } from '../lib/rag/focused/loi-dan-chat';
import { khoaTen, quetTen } from '../lib/rag/focused/quet-ten';
import { nhomCuaHuong } from '../lib/rag/focused/chot-huong';
import { bangHoaChoLoi, cacChuLopHan, cacLoiHoaLopHan } from '../lib/rag/kiem-lop-han';
import { chonBoiCanh, saoChinhTheoCung } from '../lib/rag/boi-canh-la-so';
import { lapKeHoach } from '../lib/rag/planner';
import { duKienQuanHe } from '../lib/rag/focused/can-cu-quan-he';

for (const k of Object.keys(process.env)) if (/SUPABASE|_API_KEY$|^CELES_/.test(k)) delete process.env[k];
process.env.CELES_FOCUSED_CHAT = '1';
process.env.GROQ_API_KEY = 'khoa-gia-test';
// Giọng mới và khối quan hệ tắt mặc định cho tới khi đo xong bằng model thật: bài này kiểm đúng hai thứ đó
process.env.CELES_CHAT_LOI_DAN = 'moi';
process.env.CELES_LUAN_QUAN_HE = '1';

const CAU: { cau: string; quang: 'nam' | 'thang' | 'dai-van' | 'goc' }[] = [
  { cau: 'Năm nay công việc của tôi thế nào?', quang: 'nam' },
  { cau: 'Năm nay tiền bạc của tôi ra sao?', quang: 'nam' },
  { cau: 'Năm nay chuyện tình cảm của tôi thế nào?', quang: 'nam' },
  { cau: 'Năm nay sức khoẻ của tôi thế nào?', quang: 'nam' },
  { cau: 'Tôi có nên chuyển việc trong năm nay không?', quang: 'nam' },
  { cau: 'Tháng này công việc của tôi thế nào?', quang: 'thang' },
  { cau: 'Mười năm này công việc của tôi thế nào?', quang: 'dai-van' },
  { cau: 'Tính cách của tôi thế nào?', quang: 'goc' },
];
const SO_LA = 40;

const mau = JSON.parse(readFileSync(resolve('scripts/mau-ansao.json'), 'utf8')).mau as Record<string, unknown>;
const cacLa = Object.keys(mau)
  .slice(0, SO_LA)
  .map((k) => {
    const m = k.match(/^(\d+)\/(\d+)\/(\d+) (\d+)h (nam|nu)$/)!;
    return { k, laSo: lapLaSo({ ngay: +m[1], thang: +m[2], nam: +m[3], gio: +m[4], gioiTinh: m[5] as 'nam' | 'nu' }) };
  });

/* ------------------------------------------------------------ model chép nguyên văn */

const DUNG_DAU: Record<string, string> = {
  thuan: 'Phần này của bạn đang thuận.',
  vuong: 'Phần này của bạn đang vướng.',
  ngang: 'Phần này của bạn hai bên ngang nhau.',
};

/** Câu mở của model làm đúng: chiều đã chốt; "cân" mà không có hai bên thì chép nguyên câu kết luận */
const cauMo = (k: KhoiDoc) => {
  const kl = k.dong.find((d) => d.startsWith('Kết luận: '))?.slice(10) ?? '';
  return k.chieu === 'ngang' && !kl.startsWith('hai bên') ? kl[0].toLocaleUpperCase('vi') + kl.slice(1) : DUNG_DAU[k.chieu];
};

interface KhoiDoc { chieu: string; cuaSo: string | null; dauHieu: string[]; nen: string[]; goc: string | null; dong: string[] }

/** Đọc lại khối kết luận từ CHỮ model thấy, không từ dữ liệu trong máy */
function docKhoi(user: string): KhoiDoc[] {
  const ra: KhoiDoc[] = [];
  const dong = user.split('\n');
  for (let i = 0; i < dong.length; i++) {
    if (!dong[i].startsWith('KẾT LUẬN ĐÃ CHỐT')) continue;
    const doan: string[] = [];
    while (i < dong.length && dong[i].trim()) doan.push(dong[i++]);
    const chu = doan.join('\n');
    const mocNen = doan.findIndex((d) => d.startsWith('Sẵn trong lá số gốc'));
    const gach = (tu: number, den: number) => doan.slice(tu, den).filter((d) => d.startsWith('- ')).map((d) => d.slice(2));
    ra.push({
      chieu: /"direction"[^"]*"(thuan|vuong|ngang)"/.exec(chu)?.[1] ?? '?',
      cuaSo: /"timeRefs": \["([^"]+)"\]/.exec(chu)?.[1] ?? null,
      dauHieu: gach(0, mocNen < 0 ? doan.length : mocNen),
      nen: mocNen < 0 ? [] : gach(mocNen, doan.length),
      goc: doan.find((d) => d.startsWith('Trong lá số gốc, cung')) ?? null,
      dong: doan,
    });
  }
  return ra;
}

/** Các câu "sao nào phá, sao nào đỡ" model thấy, kèm mã và cung đang hỏi */
function docQuanHe(user: string): { cung: string; dong: { id: string; chu: string }[] } | null {
  const m = /^SAO GỐC PHÁ HAY ĐỠ NHAU Ở CUNG ([^(]+) \(.*\n((?:F\d{3}\. .+(?:\n|$))+)/m.exec(user);
  return m && { cung: m[1], dong: [...m[2].matchAll(/^(F\d{3})\. (.+)$/gm)].map((d) => ({ id: d[1], chu: d[2] })) };
}

let goi: { system: string; user: string }[] = [];
globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
  const u = String(url instanceof Request ? url.url : url);
  if (!u.includes('api.groq.com')) return new Response('khong co mang', { status: 500 });
  const ms = (JSON.parse(String(init?.body ?? '{}')).messages ?? []) as { role: string; content: string }[];
  const system = ms.find((m) => m.role === 'system')?.content ?? '';
  const user = ms.find((m) => m.role === 'user')?.content ?? '';
  goi.push({ system, user });
  const khoi = docKhoi(user);
  const duKien = [...user.matchAll(/^(F\d{3})\. (.+)$/gm)].map((m) => ({ id: m[1], chu: m[2] }));
  // Prompt chỉ rõ mỗi phần tháng dẫn mã nào; model làm đúng thì chọn trong đó
  const cuaPhan = new Map([...user.matchAll(/^\s*(W\d): .*căn cứ (F\d{3}(?:, F\d{3})*)/gm)].map((m) => [m[1], m[2].split(', ')]));
  const cuaThang = /phải dẫn dữ kiện của tháng đang đọc \(([^)]*)\)/.exec(user)?.[1].match(/F\d{3}/g) ?? [];
  const canCuCho = (dong: string, trong: string[] = []) => {
    const chon = (ds: typeof duKien) => ds.find((x) => trong.includes(x.id)) ?? ds[0];
    // Hoá thì dẫn đúng dữ kiện tứ hoá của lớp ấy, như một model làm đúng
    const h = /(\S+(?: \S+)?) có (Hóa (?:Lộc|Quyền|Khoa|Kỵ)) (của năm|của đại vận|gốc)/.exec(dong);
    if (h) {
      const dau = h[3] === 'của năm' ? /^Năm \d{4} .*lưu tứ hoá/ : h[3] === 'của đại vận' ? /^Đại vận .*\(can/ : /^Tứ hoá gốc/;
      const f = chon(duKien.filter((x) => dau.test(x.chu) && x.chu.includes(`${h[2]} vào ${h[1]}`)));
      if (f) return f.id;
    }
    const sao = quetTen(dong).filter((t) => t.loai !== 'cung').map((t) => t.ten);
    return (chon(duKien.filter((f) => sao.some((s) => f.chu.includes(s)))) ?? duKien[0])?.id ?? 'F001';
  };
  const dan = (k: KhoiDoc) => {
    const trong = k.cuaSo ? cuaPhan.get(k.cuaSo) ?? [] : [];
    const thang = (k.cuaSo ? trong : cuaThang).slice(0, 1);
    // Câu còn nhắc hoá gốc ("phần được của Hóa Lộc gốc (Phá Quân)") thì dẫn thêm dữ kiện tứ hoá gốc
    const goc = / gốc \(/.test(k.dauHieu[0] ?? '') ? duKien.filter((x) => x.chu.startsWith('Tứ hoá gốc')).map((x) => x.id) : [];
    return [...new Set([canCuCho(k.dauHieu[0] ?? '', trong), ...goc, ...thang])];
  };
  const quanHe = docQuanHe(user)?.dong ?? [];
  const doan = khoi.length
    ? khoi.map((k) => [cauMo(k), ...k.dauHieu, ...(k.goc ? [k.goc] : []), ...k.nen].join(' ')).join('\n\n')
    : 'Bạn là người chắc chắn và nói được làm được.';
  const claims = khoi.length
    ? khoi.map((k) => ({
        claim: k.dauHieu[0] ?? cauMo(k),
        evidenceIds: dan(k),
        direction: k.chieu,
        ...(k.cuaSo ? { timeRefs: [k.cuaSo] } : {}),
      }))
    : [{ claim: 'Người chắc chắn.', evidenceIds: [duKien[0]?.id ?? 'F001'], direction: 'thuan' }];
  // Câu quan hệ cũng do máy đưa: chép nguyên văn ở lời đáp lẫn ghi chú ẩn thì phải qua
  for (const q of quanHe) claims.push({ claim: q.chu, evidenceIds: [q.id], direction: khoi[0]?.chieu ?? 'thuan', ...(khoi[0]?.cuaSo ? { timeRefs: [khoi[0].cuaSo] } : {}) });
  const thanBai = [doan, ...(quanHe.length ? [quanHe.map((q) => q.chu).join(' ')] : [])].join('\n\n');
  // Lời nhắc "năm mới tính từ mùng 1 Tết" cũng do máy đưa: chép nguyên văn thì phải qua
  const nhac = /^Năm \d{4} \([^)]*\) tính từ mùng 1 Tết; từ nay tới Tết vẫn còn trong năm cũ\./m.exec(user)?.[0];
  const text = JSON.stringify({ answer: nhac ? `${thanBai}\n\n${nhac}` : thanBai, claims, suggestedQuestions: [] });
  return new Response(
    JSON.stringify({ choices: [{ message: { content: text }, finish_reason: 'stop' }], usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 } }),
    { status: 200, headers: { 'content-type': 'application/json' } }
  );
}) as typeof fetch;

/* --------------------------------------------------------------- soát bằng lá số thật */

const HOA = new Set(['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ']);
const cungCuaSao = (laSo: LaSo, sao: string) => laSo.cungs.find((c) => c.sao.some((s) => s.ten === sao))?.tenCung ?? null;

/** Cung `a` có chiếu tới cung `b` không (tam hợp, xung chiếu, hoặc là chính nó) */
function chieuToi(laSo: LaSo, a: string, b: string): boolean {
  const [i, j] = [a, b].map((t) => laSo.cungs.findIndex((c) => c.tenCung === t));
  const t = tamPhuongTuChinh(j);
  return i === j || t.tamHop.includes(i) || t.xungChieu === i;
}

/** Tên cung đứng ngay sau cụm `dau` */
function cungSau(van: string, dau: string): string | null {
  const k = van.indexOf(dau);
  return k < 0 ? null : TEN_CUNG.find((c) => van.slice(k + dau.length).startsWith(c)) ?? null;
}

/** Mọi cặp "sao … cung" mà một dòng dấu hiệu nêu ra */
function capSaoCung(dong: string): { sao: string; cung: string }[] {
  // Dòng cung hạn: "Hạn năm 2026 vào cung Tử Tức. Tham Lang ở đó đang hãm, …"
  const han = /^(?:Hạn|Đại vận) .+? vào (?:đúng )?cung (.+?)\. (.+?) (?:cùng )?ở đó[ ,]/.exec(dong);
  if (han) return han[2].split(/, | và /).map((t) => ({ sao: t.trim(), cung: han[1] }));
  // Câu nghĩa đi sau dấu chấm đầu tiên; chỉ phần trước nó nói sao đứng ở đâu
  const ten = dong.split('. ')[0];
  const cat = (van: string) => van.split(/, | và /).map((t) => t.replace(/ có Hóa .*$/, '').trim()).filter(Boolean);
  const mot = /^(?:Bộ )?(.+?), (?:đóng ngay cung (.+)|ở cung (.+?) chiếu sang cung .+)$/.exec(ten);
  if (mot && !ten.includes('cùng hội về cung')) return cat(mot[1]).map((sao) => ({ sao, cung: mot[2] ?? mot[3] }));
  const bo = /^Bộ (.+), cùng hội về cung .+$/.exec(ten);
  if (!bo) return [];
  const ra: { sao: string; cung: string }[] = [];
  let con = bo[1];
  for (let m = /^(.+?) ở cung (.+?)(?:, | và (?=\S+ \S+)|$)/.exec(con); m; m = /^(.+?) ở cung (.+?)(?:, | và (?=\S+ \S+)|$)/.exec(con)) {
    // Tên cung có hai chữ, có khi dính chữ sau: khớp theo danh sách cung thật
    const cung = TEN_CUNG.find((c) => con.slice(m![1].length + ' ở cung '.length).startsWith(c)) ?? m[2];
    for (const sao of cat(m[1])) ra.push({ sao, cung });
    con = con.slice(m[1].length + ' ở cung '.length + cung.length).replace(/^(?:, | và )/, '');
    if (!con) break;
  }
  return ra;
}
const TEN_CUNG = [...new Set(cacLa[0].laSo.cungs.map((c) => c.tenCung))].sort((a, b) => b.length - a.length);

/* ------------------------------------------------------------------------ chạy */

const dem = { luot: 0, may: 0, haiNam: 0, khoi: 0, bo: 0, hoa: 0, hoiHan: 0, haiMat: 0, goc: 0, thang: 0, ngang: 0, khongDau: 0, toanHaiMat: 0, nen: 0, cap: 0, quanHe: 0, quanHeHaiPhia: 0, quanHeHoa: 0, quanHeSao: 0, tenDauHieu: 0, thieuTrongDuKien: 0 };
const thieuTen = new Map<string, number>();
const hong: string[] = [];
const ghi = (k: string, cau: string, loi: string) => hong.push(`${k} | ${cau} | ${loi}`);

// Ngày thật trên lịch, đổi ra âm bằng đúng hàm của app: gõ tay ngày dương vào ô ngày âm là sai cả tháng
const HOM_NAY = bayGioAm(new Date(2026, 11, 26, 12));
// Tháng 2/2027 dương vắt qua Tết Đinh Mùi (6/2): một tháng, hai năm âm
const SAT_TET = bayGioAm(new Date(2027, 1, 2, 12));
const SAU_NAM_DUONG = bayGioAm(new Date(2027, 0, 10, 12));

const hoi = (laSo: LaSo, cauHoi: string, bayGio: ThoiDiemAm) =>
  traLoiFocused(
    { laSo, namXem: bayGio.nam, thangXem: bayGio.thang, ghiNhatKy: false, dungModelPhanLoai: false, cauHoi },
    phienBanHienTai,
    async () => [],
    bayGio,
    { truyHoi: async () => ({ daChon: [], ungVien: [], khoTrong: true, doTreMs: 0 }) as never }
  );

/** Mỗi sao trong câu quan hệ đứng đúng cung nó ghi, hoá đi đúng sao mang nó, và ít nhất một sao ở ngay cung đang hỏi */
function soatQuanHe(k: string, laSo: LaSo, cau: string, user: string) {
  const qh = docQuanHe(user);
  if (!qh) return;
  const cungHoi = TEN_CUNG.find((c) => c.toLocaleUpperCase('vi') === qh.cung);
  if (!cungHoi) return ghi(k, cau, `cung lạ ở khối quan hệ: ${qh.cung}`);
  const i = laSo.cungs.findIndex((c) => c.tenCung === cungHoi);
  const trong = !laSo.cungs[i].sao.some((s) => s.loai === 'chinh-tinh');
  const doiDien = laSo.cungs.find((c) => c.chiIndex === (laSo.cungs[i].chiIndex + 6) % 12)!.tenCung;
  if (qh.dong.length > 2) ghi(k, cau, `khối quan hệ ${qh.dong.length} câu, tối đa 2`);
  if (cacChuLopHan(qh.dong.map((d) => d.chu).join('\n')).length) ghi(k, cau, 'khối quan hệ có chữ thiết kế');
  dem.quanHe += qh.dong.length;
  if (qh.dong.length === 2) dem.quanHeHaiPhia++;
  for (const { chu } of qh.dong) {
    const cungs: string[] = [];
    for (const m of chu.matchAll(/([^()]+?) \(cung ([^)]+)\)/gu)) {
      cungs.push(m[2]);
      const mang = /(\S+ \S+) có (Hóa \S+) gốc$/u.exec(m[1]);
      if (mang) {
        dem.quanHeHoa++;
        const that = tuHoaGoc(laSo).find((h) => h.hoa === mang[2]);
        if (that?.sao !== mang[1] || that.tenCung !== m[2]) ghi(k, cau, `hoá gốc sai ở "${chu}"`);
        continue;
      }
      const ten = quetTen(m[1]).filter((t) => t.loai !== 'cung').map((t) => t.ten);
      if (!ten.length) ghi(k, cau, `cụm "${m[1]}" không có tên sao: "${chu}"`);
      for (const a of ten) {
        dem.quanHeSao++;
        if (cungCuaSao(laSo, a) !== m[2]) ghi(k, cau, `sao ${a} không ở cung ${m[2]}: "${chu}"`);
      }
    }
    if (!cungs.length) ghi(k, cau, `câu quan hệ không ghi cung: "${chu}"`);
    if (!cungs.some((c) => c === cungHoi || (trong && c === doiDien))) ghi(k, cau, `câu quan hệ không chạm cung ${cungHoi}: "${chu}"`);
  }
}

async function motLuot(k: string, laSo: LaSo, c: (typeof CAU)[number], bayGio = HOM_NAY) {
  goi = [];
  const r = await hoi(laSo, c.cau, bayGio);
  dem.luot++;
  const vet = r.vetFocused;
  // Lá số trẻ nhỏ: câu hỏi về việc người lớn do máy trả lời thẳng, không có prompt để soát
  if (!vet && r.provider === 'ma' && !goi.length) { dem.may++; return; }
  if (!vet) return ghi(k, c.cau, 'không có vết gọi model');

  // Model chép đúng chữ máy đưa: phải qua ngay lần đầu, không lỗi nào
  const maLoi = vet.loi.map((l) => l.ma);
  if (vet.lanGoi !== 1 || vet.thuLai || maLoi.length) ghi(k, c.cau, `bị chặn: gọi ${vet.lanGoi} lần, lần một [${vet.thuLai ?? ''}], cuối [${maLoi.join(',')}] ${(vet.dangHoa ?? []).slice(0, 2).join(' / ')} ${(vet.chuBat ?? []).join(' / ')}`);

  // Nhật ký production của lượt đúng ngay: một lần gọi, không mã lỗi
  const kd = r.kiemDuyet;
  if (!kd?.dat || kd.soLanGoi !== 1 || kd.loi.length || kd.daSua) ghi(k, c.cau, `vết kiểm duyệt sai: ${JSON.stringify(kd)}`);

  const p = vet.dauVaoPrompt as DauVaoPromptFocused;
  const user = goi[0]?.user ?? '';
  assert.ok(goi[0]?.system.startsWith('Bạn là Celes'), 'phải chạy lời dẫn mới');
  if (/\((?:[MVDLBH])\)/.test(user)) ghi(k, c.cau, 'còn ký hiệu sáng tối viết tắt');
  soatQuanHe(k, laSo, c.cau, user);
  const khoi = docKhoi(user);
  if (c.quang === 'goc') {
    if (khoi.length) ghi(k, c.cau, 'câu hỏi tính cách mà in khối kết luận');
    return;
  }
  if (!khoi.length) return ghi(k, c.cau, 'thiếu khối kết luận');

  for (const b of khoi) {
    dem.khoi++;
    if (b.cuaSo) dem.thang++;
    if (b.chieu === 'ngang') {
      dem.ngang++;
      // "Hai bên ngang nhau" mà không có đủ hai bên là bắt model bịa ra bên còn thiếu
      const kl = b.dong.find((d) => d.startsWith('Kết luận: ')) ?? '';
      const duHaiBen = b.dong.includes('Bên thuận:') && b.dong.includes('Bên vướng:');
      if (kl.includes('hai bên ngang nhau') !== duHaiBen) ghi(k, c.cau, `câu kết luận không khớp căn cứ: ${kl}`);
      if (!duHaiBen) dem[b.dauHieu.length ? 'toanHaiMat' : 'khongDau']++;
      if (!b.dauHieu.length && !kl.includes('không có dấu hiệu nào')) ghi(k, c.cau, `không có căn cứ mà không nói ra: ${kl}`);
    }
    dem.nen += b.nen.length;
    b.dong.forEach((d, i) => {
      if (/\.\.|,,|\s[,.]|\(\)|undefined|null|NaN|\[object/.test(d.replace(/\.\.\./g, ''))) ghi(k, c.cau, `dấu câu hỏng: ${d}`);
      if (d.endsWith(':') && !b.dong[i + 1]?.startsWith('- ')) ghi(k, c.cau, `mục rỗng: ${d}`);
      if (cacChuLopHan(d).length) ghi(k, c.cau, `chữ thiết kế: ${d}`);
    });
    for (const d of [...b.dauHieu, ...b.nen]) {
      const mo = d.split('. ')[1] ?? '';
      if (mo && mo[0] !== mo[0].toLocaleUpperCase('vi')) ghi(k, c.cau, `câu nghĩa không viết hoa: ${d}`);
    }
    for (const d of b.dauHieu) {
      if (d.startsWith('Bộ ')) dem.bo++;
      if (/ có Hóa /.test(d)) dem.hoa++;
      const cap = capSaoCung(d);
      // "Cung ấy không có chính tinh": không có sao để đọc, nhưng cung phải trống chính tinh thật
      const trong = /^(?:Hạn|Đại vận) .+? vào (?:đúng )?cung (.+?)\. Cung ấy không có chính tinh/.exec(d);
      if (trong) {
        const o = laSo.cungs.find((x) => x.tenCung === trong[1]);
        if (!o || o.sao.some((s) => (CHINH_TINH as readonly string[]).includes(s.ten))) ghi(k, c.cau, `nói cung trống mà cung có chính tinh: ${d.slice(0, 120)}`);
      } else if (!cap.length) ghi(k, c.cau, `không đọc được sao đứng cung nào: ${d.slice(0, 120)}`);
      for (const { sao, cung } of cap) {
        const that = HOA.has(sao) ? null : cungCuaSao(laSo, sao);
        if (!TEN_CUNG.includes(cung)) ghi(k, c.cau, `tên cung lạ "${cung}": ${d.slice(0, 120)}`);
        // Sao lưu không có trong lá số gốc: `cungDung` của nó do bảng sao lưu quyết, bài khác giữ
        if (that) { dem.cap++; if (that !== cung) ghi(k, c.cau, `${sao} đứng ${that}, in ra ${cung}: ${d.slice(0, 120)}`); }
      }
      // Nói "chiếu sang", "cùng hội về" cung nào thì trên lá số phải đúng thế đứng ấy
      const the = d.split('. ')[0];
      const hoiVe = cungSau(the, 'cùng hội về cung ');
      const sang = cungSau(the, 'chiếu sang cung ');
      if (hoiVe && sang) dem.hoiHan++;
      if (hoiVe) for (const { sao, cung } of cap) if (!chieuToi(laSo, cung, hoiVe)) ghi(k, c.cau, `${sao} ở ${cung} không hội về ${hoiVe}: ${d.slice(0, 140)}`);
      if (sang) for (const tu of hoiVe ? [hoiVe] : cap.map((x) => x.cung)) if (!chieuToi(laSo, tu, sang)) ghi(k, c.cau, `${tu} không chiếu sang ${sang}: ${d.slice(0, 140)}`);
    }
  }

  // Một khối cho một quãng: so với chính phép cân của lượt
  const n = p.nghieng;
  if (n?.lopHan && khoi.length === 1 && !khoi[0].cuaSo) {
    if (khoi[0].chieu !== nhomCuaHuong(n.huong)) ghi(k, c.cau, `direction ${khoi[0].chieu} khác phép cân ${n.huong}`);
    const dutKhoat = khoi[0].dong.some((d) => d.includes('Nói dứt khoát'));
    if (dutKhoat !== n.huong.endsWith('-ro')) ghi(k, c.cau, `"Nói dứt khoát" sai mức ${n.huong}`);
    dem.haiMat += n.dauMoc.filter((d) => d.haiMat).length;
    const ly = n.lopHan.lyMuc ?? [];
    const doiMuc = ly.includes('nen-do') || ly.includes('nen-keo');
    if (doiMuc !== !!khoi[0].goc) ghi(k, c.cau, `câu lá số gốc ${khoi[0].goc ? 'thừa' : 'thiếu'} (${ly.join(',')})`);
    if (khoi[0].goc) {
      dem.goc++;
      const m = /^Trong lá số gốc, cung (.+?) vốn (tốt|khó)/.exec(khoi[0].goc)!;
      const lai = mucNenGoc(laSo, laSo.cungs.findIndex((x) => x.tenCung === n.cung), n.namXem);
      const cung = [lai.cungHoi, lai.menh, lai.than, lai.phuc].find((x) => x?.tenCung === m[1]);
      if (cung?.buc !== (m[2] === 'tốt' ? 'vung' : 'yeu')) ghi(k, c.cau, `câu lá số gốc sai cung: ${khoi[0].goc} (${cung?.buc})`);
    }
    // Đo: tên trong căn cứ có nằm trong dữ kiện đánh mã hay không (để trích được F)
    const chuDuKien = new Set(quetTen(p.goi.duKien.map((f) => f.noiDung).join('\n')).map((t) => khoaTen(t.ten)));
    for (const d of n.dauMoc)
      for (const t of quetTen(tenDauHieu(d, n)).filter((x) => x.loai !== 'cung' && x.loai !== 'luu-hoa')) {
        dem.tenDauHieu++;
        if (!chuDuKien.has(khoaTen(t.ten))) { dem.thieuTrongDuKien++; thieuTen.set(t.ten, (thieuTen.get(t.ten) ?? 0) + 1); }
      }
  }
}

async function main() {
  /* 1. Chữ cố định */
  // "xem / biết Tử Vi" là tên môn, không phải sao Tử Vi
  const tenTrongLoiDan = quetTen(SYSTEM_CHAT.replace(/(?:xem|biết) Tử Vi/g, '')).filter((t) => !HOA.has(t.ten) && t.loai !== 'cung' && t.loai !== 'luu-hoa').map((t) => t.ten);
  assert.deepEqual(tenTrongLoiDan, [], 'lời dẫn chung không được nêu tên sao: model sẽ chép vào lá số không có nó');
  assert.deepEqual(cacChuLopHan(SYSTEM_CHAT), [], 'lời dẫn chung có chữ thiết kế');
  assert.ok(Buffer.byteLength(SYSTEM_CHAT) <= 6500, `lời dẫn chung phình: ${Buffer.byteLength(SYSTEM_CHAT)} byte`);
  assert.ok(!/—/.test(SYSTEM_CHAT), 'lời dẫn chung có gạch ngang dài, model sẽ bắt chước');
  for (const khuon of ['A', 'B', 'C', 'D', 'E', 'F', 'G'] as const)
    for (const muc of ['NORMAL', 'SENSITIVE'] as const) {
      const chu = khoiKhuonChat({ khuon, loaiSuKien: 'khac', sau: false } as never, muc as never);
      assert.deepEqual(cacChuLopHan(chu), [], `khuôn ${khuon} có chữ thiết kế`);
      assert.ok(!/—/.test(chu), `khuôn ${khuon} có gạch ngang dài`);
      assert.deepEqual(quetTen(chu).filter((t) => !HOA.has(t.ten) && t.loai !== 'cung').map((t) => t.ten), [], `khuôn ${khuon} nêu tên sao`);
    }
  // Nghỉ việc để làm việc khác là chuyện tự chọn; nghỉ mà không nói đi đâu, bị nghỉ, đang lỗ thì vẫn là chuyện lo
  for (const c of ['Tôi có nên nghỉ việc ra mở quán riêng không?', 'Co nen nghi viec ra mo quan khong', 'Có nên bỏ học đi làm không?', 'Nghỉ việc về quê có ổn không?', 'Có nên nghỉ việc để ở nhà chăm con không?', 'Tôi định nghỉ ngân hàng ra làm riêng']) {
    assert.notEqual(loaiSuKienCua(c), 'xau', c);
  }
  for (const c of ['Tôi có nên nghỉ việc không?', 'Nghỉ việc đi có sao không?', 'Nghỉ việc ra sao?', 'Tôi có nên nghỉ việc sang năm không?', 'Đang thua lỗ, có nên nghỉ việc ra mở quán không?', 'Tôi có bị mất việc rồi phải ra mở quán không?']) {
    assert.equal(loaiSuKienCua(c), 'xau', c);
  }
  // Chuyện không mong: không bao giờ bảo model mở câu bằng "có"
  for (const c of ['Số tôi có nghèo không?', 'Tôi có lấy chồng muộn không?', 'Số tôi có muộn vợ không?', 'Đời tôi có khổ không?', 'Tôi có ế không?']) {
    assert.equal(loaiSuKienCua(c), 'xau', c);
    const chu = khoiKhuonChat({ khuon: 'A', loaiSuKien: loaiSuKienCua(c), sau: false } as never, 'NORMAL' as never, 'phan-doi-co-khong');
    assert.ok(/không mở bằng "có"/.test(chu) && !/Câu đầu nói có/.test(chu), `dặn mở bằng "có": ${c}`);
  }
  // Hỏi vì sao gặp chuyện khó: câu đầu chỉ chỗ vướng; chuyện với người thân vẫn giữ lời dặn của khuôn ấy
  const viSao = (khuon: string, goc?: string, nhieuNam?: string) => khoiKhuonChat({ khuon, loaiSuKien: 'khac', sau: false, viSao: true } as never, 'NORMAL' as never, goc as never, nhieuNam);
  const thuong = (khuon: string, goc?: string) => khoiKhuonChat({ khuon, loaiSuKien: 'khac', sau: false } as never, 'NORMAL' as never, goc as never);
  for (const k of ['A', 'B', 'C']) assert.match(viSao(k), /^KIỂU CÂU: hỏi vì sao\. .*chỗ vướng nặng nhất/m, `khuôn ${k} hỏi vì sao`);
  assert.ok(viSao('F1').includes(thuong('F1').split('\n')[0]) && /chỗ vướng nặng nhất/.test(viSao('F1')), 'hỏi vì sao về người thân mất lời dặn của khuôn F1');
  for (const k of ['E', 'F2', 'G']) assert.equal(viSao(k), thuong(k), `khuôn ${k} không có chỗ vướng để chỉ`);
  assert.equal(viSao('B', 'chan-dung'), thuong('B', 'chan-dung'), 'câu tả con người không hỏi vì sao');
  assert.ok(/chỗ vướng ấy thuộc năm nào/.test(viSao('B', undefined, 'DÒNG NHIỀU NĂM')) && !/DÒNG NHIỀU NĂM/.test(viSao('B', undefined, 'DÒNG NHIỀU NĂM')), 'hỏi vì sao về nhiều năm phải nói chỗ vướng thuộc năm nào');
  for (const c of ['Bao giờ tôi hết nghèo?', 'Bao giờ tôi thoát ế?', 'Tôi có giàu không?', 'Tôi có hợp trong khuôn khổ công ty lớn không?']) assert.notEqual(loaiSuKienCua(c), 'xau', c);
  assert.equal(doiKyHieuSang('Thiên Lương (H), Thái Dương (M)'), 'Thiên Lương (hãm địa), Thái Dương (miếu địa)');

  /* 2. Đường thật trên nhiều lá số */
  const batDau = Date.now();
  for (const { k, laSo } of cacLa) for (const c of CAU) await motLuot(k, laSo, c);
  const thang = CAU.find((c) => c.quang === 'thang')!;
  for (const { k, laSo } of cacLa) {
    await motLuot(`${k} (sát Tết)`, laSo, thang, SAT_TET);
    const nam = new Set([...(goi[0]?.user ?? '').matchAll(/^F\d{3}\. Tháng \d+(?: nhuận)? âm lịch năm ([^(\n]+) \(/gm)].map((m) => m[1]));
    if (nam.size === 2) dem.haiNam++;
    // Sau 1/1, trước Tết: "năm nay" là năm mới, và câu nhắc năm ấy chưa bắt đầu phải qua được bộ kiểm
    await motLuot(`${k} (sau 1/1)`, laSo, CAU[0], SAU_NAM_DUONG);
    if (goi.length && !/^Năm 2027 \(Đinh Mùi\) tính từ mùng 1 Tết/m.test(goi[0].user)) ghi(k, CAU[0].cau, 'ngày 10/1/2027 thiếu lời nhắc năm mới chưa bắt đầu');
  }

  const pham = (x: number, y: number) => `${((100 * x) / Math.max(1, y)).toFixed(1)}%`;
  console.log(`${dem.luot} lượt, ${dem.khoi} khối kết luận, ${((Date.now() - batDau) / 1000).toFixed(1)}s`);
  console.log(`bộ sao ${dem.bo}, hoá hạn ${dem.hoa}, hai mặt ${dem.haiMat}, câu lá số gốc ${dem.goc}, khối theo cửa sổ tháng ${dem.thang}, ngang ${dem.ngang}, nét gốc ${dem.nen}, cặp sao/cung đã soát ${dem.cap}`);
  console.log(`quan hệ sao gốc ${dem.quanHe} câu (đủ hai phía ${dem.quanHeHaiPhia} lượt), ${dem.quanHeSao} tên sao đã soát, ${dem.quanHeHoa} hoá`);
  console.log(`tên trong căn cứ không có ở dữ kiện đánh mã: ${dem.thieuTrongDuKien}/${dem.tenDauHieu} (${pham(dem.thieuTrongDuKien, dem.tenDauHieu)}) ${[...thieuTen].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([t, n]) => `${t} ${n}`).join(', ')}`);

  if (hong.length) {
    console.log(`\nTRƯỢT ${hong.length} chỗ:`);
    for (const h of hong.slice(0, 25)) console.log(' - ' + h);
    process.exitCode = 1;
    return;
  }

  // Bài phải thật sự chạm tới từng loại dòng, không thì xanh mà không canh gì
  for (const [ten, so] of Object.entries({ quanHe: dem.quanHe, quanHeHaiPhia: dem.quanHeHaiPhia, quanHeHoa: dem.quanHeHoa, bo: dem.bo, hoiHan: dem.hoiHan, hoa: dem.hoa, haiMat: dem.haiMat, goc: dem.goc, ngang: dem.ngang, khongDau: dem.khongDau, toanHaiMat: dem.toanHaiMat, nen: dem.nen, cap: dem.cap, thang: dem.thang, haiNam: dem.haiNam }))
    assert.ok(so > 0, `bộ câu không chạm tới loại "${ten}"`);
  assert.ok(dem.luot - dem.may >= 300, `chỉ ${dem.luot - dem.may}/${dem.luot} lượt có lời dẫn để soát`);
  // Tên nào đưa vào "vì sao" cũng phải có trong dữ kiện đánh mã, không thì câu trả lời không có gì để dẫn
  assert.equal(dem.thieuTrongDuKien, 0, `tên trong căn cứ thiếu ở dữ kiện: ${[...thieuTen.keys()].join(', ')}`);

  /* 3. Khối rỗng khi không có phép cân; bản viết lại mang đủ lỗi và bài cũ */
  const p = await (async () => {
    const r = await hoi(cacLa[0].laSo, CAU[0].cau, HOM_NAY);
    return r.vetFocused!.dauVaoPrompt as DauVaoPromptFocused;
  })();
  assert.ok(khoiKetLuanLuot(p.nghieng, p as never).includes('KẾT LUẬN ĐÃ CHỐT'));

  /* 5. Cùng một quan hệ nói bằng lời khác: cách nói đúng phải qua, sai cung hay sai sao phải bị chặn */
  const noiLai = { dung: 0, sai: 0 };
  for (const { laSo } of cacLa) {
    for (const cung of TEN_CUNG) {
      for (const d of duKienQuanHe({ laSo, cung, chuDe: 'tong-quan', tuSo: 1 })) {
        const h = /(\S+ \S+) có (Hóa \S+) gốc \(cung ([^)]+)\)/u.exec(d.noiDung);
        const khac = [...d.noiDung.matchAll(/(?:^|của |phá |bớt |gặp |hẳn )(\p{Lu}\p{L}+ \p{Lu}\p{L}+) \(cung ([^)]+)\)/gu)][0];
        if (!h || !khac || khac[1] === h[1]) continue;
        const [, sao, hoa, o] = h;
        const [, kia, oKia] = khac;
        const bang = bangHoaChoLoi(laSo, [d], [2026]);
        const soi = (cau: string, dung: boolean) => {
          for (const canCu of [undefined, [d.id]]) {
            const loi = cacLoiHoaLopHan(cau, bang, canCu)[0]?.loi;
            if (dung !== !loi) ghi('lời khác', cau, dung ? `câu đúng bị chặn: ${loi}` : 'câu sai lọt qua');
          }
          noiLai[dung ? 'dung' : 'sai']++;
        };
        for (const cau of [
          `${sao} có ${hoa} gốc ở cung ${o} giúp kìm bớt sức phá của ${kia} ở cung ${oKia}.`,
          `${hoa} gốc vào ${sao} ở ${o} kìm bớt sức phá của ${kia} ở ${oKia}.`,
          `${kia} ở ${oKia} bớt phá nhờ ${sao} có ${hoa} gốc ở ${o}.`,
          `Nhờ ${sao} mang ${hoa} gốc ở cung ${o}, ${kia} ở cung ${oKia} không phá mạnh như thường.`,
          `${kia} ở cung ${oKia} phá ${sao} có ${hoa} gốc ở cung ${o}, nên phần tốt giảm.`,
          `${kia} ở cung ${oKia} phá ${sao} có ${hoa} gốc, phần tốt vì vậy giảm.`,
          `${sao} có ${hoa} gốc ở ${o} bị ${kia} ở ${oKia} phá bớt.`,
          `Ở cung ${o}, ${sao} có ${hoa} gốc nhưng bị ${kia} (cung ${oKia}) làm giảm phần tốt.`,
          `${sao} có ${hoa} gốc, còn ${kia} ở ${oKia} kéo phần tốt xuống.`,
        ]) soi(cau, true);
        if (o === oKia) continue;
        for (const cau of [
          `${sao} có ${hoa} gốc ở cung ${oKia} giúp kìm bớt sức phá của ${kia}.`,
          `${kia} có ${hoa} gốc ở cung ${oKia} kìm bớt phần xấu.`,
          `${hoa} gốc vào ${sao} cùng ${kia} ở cung ${oKia}.`,
          `${hoa} gốc vào ${kia} ở ${oKia} kìm bớt sức phá của ${sao} ở ${o}.`,
        ]) soi(cau, false);
      }
    }
  }
  console.log(`cách nói khác: ${noiLai.dung} câu đúng, ${noiLai.sai} câu sai cố ý`);
  assert.ok(noiLai.dung > 200 && noiLai.sai > 80, `quá ít câu nói lại để tin: ${JSON.stringify(noiLai)}`);

  /* 4. Khối quan hệ: có công tắc tắt, và giọng cũ không bao giờ thấy nó */
  const coQuanHe = async (bien: Record<string, string>) => {
    const truoc = Object.keys(bien).map((b) => [b, process.env[b]] as const);
    Object.assign(process.env, bien);
    let so = 0;
    for (const { laSo } of cacLa.slice(0, 12)) {
      goi = [];
      await hoi(laSo, CAU[0].cau, HOM_NAY);
      if (goi.some((g) => / phá | kìm bớt | gỡ bớt | thì thành sức bật/.test(g.user) && /SAO GỐC PHÁ/.test(g.user))) so++;
    }
    for (const [b, cu] of truoc) {
      if (cu === undefined) delete process.env[b];
      else process.env[b] = cu;
    }
    return so;
  };
  assert.ok((await coQuanHe({})) > 0, 'bật cờ thì phải có khối quan hệ');
  assert.equal(await coQuanHe({ CELES_LUAN_QUAN_HE: '0' }), 0, 'tắt cờ mà khối quan hệ vẫn in');
  assert.equal(await coQuanHe({ CELES_LUAN_QUAN_HE: '' }), 0, 'chưa bật cờ mà khối quan hệ đã in');
  assert.equal(await coQuanHe({ CELES_CHAT_LOI_DAN: 'cu' }), 0, 'giọng cũ không được thấy khối quan hệ');
  assert.equal(await coQuanHe({ CELES_LOP_HAN: '0' }), 0, 'đường tắt lớp hạn phải giữ nguyên');
  assert.ok(!dungPromptFocused({ ...p, nghieng: null }).user.includes('KẾT LUẬN ĐÃ CHỐT'), 'không có phép cân mà vẫn in kết luận');
  // CELES-114: câu hỏi cụt ('ừ, còn tiền?') vẫn đi bằng đúng lời dẫn giọng, không rơi về bản rút gọn
  assert.equal(dungPromptFocused({ ...p, cauHoiGoc: 'còn tiền?' }).system, dungPromptFocused(p).system, 'câu ngắn đổi lời dẫn giọng');
  assert.ok(dungPromptFocused({ ...p, cauHoiGoc: 'còn tiền?' }).system.includes(SYSTEM_CHAT.slice(0, 200)), 'câu ngắn mất lời dẫn giọng');

  // CELES-100: dữ kiện Hỏi Celes tự nói mức của phụ tinh, Tuần / Triệt làm gì, cung nào xung chiếu cung nào tam hợp.
  // Bài dài (không bật focused) không được thấy các phần này.
  {
    let dem = 0;
    for (const { laSo } of cacLa) {
      for (const cauHoi of ['Tiền bạc của tôi thế nào?', 'Năm 2027 của tôi thế nào?', 'Chuyện tình cảm của tôi ra sao?']) {
        const keHoach = lapKeHoach({ cauHoi, saoTheoCung: saoChinhTheoCung(laSo), namXem: 2027, thangXem: 3 });
        const chung = { laSo, keHoach, namXem: 2027, thangXem: 3 };
        for (const d of chonBoiCanh({ ...chung, focused: true, lopHanMoi: true }).duKien) {
          if (d.loai === 'tam-hop') {
            assert.equal((d.noiDung.match(/\(xung chiếu\)/g) ?? []).length, 1, d.noiDung);
            assert.equal((d.noiDung.match(/\(tam hợp\)/g) ?? []).length, 2, d.noiDung);
          }
          if (d.loai !== 'cung' && d.loai !== 'menh') continue;
          assert.ok(!/gặp (Tuần|Triệt)(?=[;.])/.test(d.noiDung), `Tuần / Triệt đứng trơ: ${d.noiDung}`);
          const cung = laSo.cungs.find((c) => c.tenCung === d.cung)!;
          for (const s of cung.sao) {
            if (s.loai === 'chinh-tinh' || s.loai === 'tu-hoa' || !s.doSang || !d.noiDung.includes(`${s.ten}`)) continue;
            assert.ok(d.noiDung.includes(`${s.ten} (${s.doSang})`), `${s.ten} thiếu mức: ${d.noiDung}`);
            dem += 1;
          }
        }
        const dai = JSON.stringify(chonBoiCanh(chung).duKien.filter((d) => d.loai !== 'cach-cuc'));
        assert.ok(!/xung chiếu\)|tam hợp\)|gặp (?:Tuần|Triệt)(?: và Triệt)?, /.test(dai), 'bài dài lẫn dữ kiện của chat');
      }
    }
    assert.ok(dem > 20, `mẫu quá hẹp: ${dem}`);
  }

  // CELES-104: hoá của năm / đại vận rơi vào sao đã có hoá gốc. Chép nguyên câu dữ kiện vào câu trả lời
  // thì lớp kiểm hoá không được chặn; bài dài không có câu này.
  {
    const cap = new Set<string>();
    for (const { laSo } of cacLa) {
      for (let nam = 2024; nam < 2034; nam++) {
        const keHoach = lapKeHoach({ cauHoi: `Năm ${nam} tiền bạc của tôi thế nào?`, saoTheoCung: saoChinhTheoCung(laSo), namXem: nam, thangXem: 3 });
        const chung = { laSo, keHoach, namXem: nam, thangXem: 3, lopHanMoi: true };
        const goi = chonBoiCanh({ ...chung, focused: true }).duKien;
        const bang = bangHoaChoLoi(laSo, goi, [nam]);
        for (const d of goi) {
          for (const m of d.noiDung.matchAll(/ ([^.]+?) vốn có (Hóa \S+) gốc, (năm này|mười năm này) nhận thêm (Hóa \S+): [^.]+\./g)) {
            cap.add(`${m[2]}>${m[4]}`);
            assert.equal(d.loai, m[3] === 'năm này' ? 'luu-tu-hoa' : 'tu-hoa-dai-van', d.noiDung);
            assert.ok(d.noiDung.includes(`${m[4]} vào ${m[1]} (cung `), `hoá hạn không vào đúng sao: ${d.noiDung}`);
            assert.ok(goi.some((x) => x.loai === 'tu-hoa-goc' && x.noiDung.includes(`${m[2]} vào ${m[1]} (cung `)), `sai hoá gốc: ${m[0]}`);
            assert.deepEqual(cacLoiHoaLopHan(m[0].trim(), bang), [], `câu dữ kiện bị chính lớp kiểm chặn: ${m[0]}`);
          }
        }
        assert.ok(!chonBoiCanh(chung).duKien.some((d) => d.noiDung.includes('nhận thêm Hóa')), 'bài dài lẫn dữ kiện hoá chồng');
      }
    }
    for (const c of ['Hóa Lộc>Hóa Lộc', 'Hóa Lộc>Hóa Kỵ', 'Hóa Kỵ>Hóa Lộc', 'Hóa Kỵ>Hóa Kỵ']) assert.ok(cap.has(c), `mẫu chưa gặp cặp ${c}: ${[...cap]}`);
  }

  console.log('\nTất cả đạt.');
}
void main();
