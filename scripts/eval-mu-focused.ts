/**
 * Eval MÙ đường Focused — CEL-186 Answer Contract v2, spec 7.3 / commit C.
 *
 *   AI_GHIM_MODEL='openai|gpt-5.6-luna' AI_TRAN_USD=1 AI_GIA_VAO_USD=0.2 AI_GIA_RA_USD=1.2 \
 *     npx tsx scripts/eval-mu-focused.ts [--xuat <tệp.json>]
 *
 * 12 câu đời thường MỚI, không có trong Behavior Contract, không có trong `lib/`, chạy trên 3 lá số
 * KHÁC ba lá của 7.1 — mỗi câu trên 2 lá. Mục đích: bắt việc "học thuộc bộ test" (prompt hay khuôn
 * vô tình được chỉnh theo đúng câu của 7.1). Guard ở `test-focused.ts`: không tệp `lib/` nào import
 * tệp này, không câu hỏi nào của nó xuất hiện trong `lib/`.
 *
 * Chấm (máy, không regex văn phong):
 *   - 502 / viết lại / độ trễ;
 *   - Barnum ghép mù: tên sao/hoá trong văn câu trả lời của lá A, chấm điểm theo độ hiếm trên tập
 *     tên của từng lá trong cặp → đỉnh đúng lá A là "ghép đúng". Cổng ≥ 70% trên ca phân định được;
 *   - trùng lời (5-gram, đã bỏ tên) giữa hai lá cùng câu — báo, không chặn.
 * Văn từng câu ghi vào `--xuat` để người chấm điểm T.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

for (const d of readFileSync('.env.local', 'utf-8').split(/\r?\n/)) {
  const s = d.trim();
  if (!s || s.startsWith('#')) continue;
  const [k, ...p] = s.split('=');
  const v = p.join('=').trim();
  if (v && process.env[k.trim()] === undefined) process.env[k.trim()] = v;
}

const arg = (k: string) => {
  const i = process.argv.indexOf(k);
  return i !== -1 ? process.argv[i + 1] : null;
};
const xuat = arg('--xuat');

const thieu = ['AI_GHIM_MODEL', 'AI_TRAN_USD', 'AI_GIA_VAO_USD', 'AI_GIA_RA_USD'].filter((k) => !process.env[k]?.trim());
if (thieu.length) {
  console.error(`Thiếu ${thieu.join(', ')} — eval mù phải ghim model Production và đặt trần tiền.`);
  process.exit(2);
}
if (Number(process.env.AI_TRAN_USD) > 2) {
  console.error(`AI_TRAN_USD=${process.env.AI_TRAN_USD} vượt $2 (spec mục 12).`);
  process.exit(2);
}
process.env.CELES_FOCUSED_CHAT = '1';
process.env.AI_NHAN = 'test';

import { lapLaSo, type LaSo } from '../lib/tuvi/ansao';

/** Ba lá KHÁC lá của 7.1 (chinh 14/3/1992 nam, be 22/5/2026 nữ, nu 2/9/1995 nữ). */
const LA_MU: Record<string, () => LaSo> = {
  'mu-a': () => lapLaSo({ ngay: 7, thang: 11, nam: 1987, gio: 18, gioiTinh: 'nu' }),
  'mu-b': () => lapLaSo({ ngay: 30, thang: 1, nam: 1999, gio: 2, gioiTinh: 'nam' }),
  'mu-c': () => lapLaSo({ ngay: 19, thang: 6, nam: 1979, gio: 11, gioiTinh: 'nam' }),
};

/** 12 câu mới, mỗi câu gán một cặp lá (xoay vòng ab / bc / ca). */
const CAU_MU = [
  'Dạo này tôi hay mất ngủ, năm nay có nên đi khám kỹ không?',
  'Tôi định mở quán cà phê nhỏ, năm nay có hợp không?',
  'Sếp mới vào, tôi lo bị cho nghỉ, năm nay công việc thế nào?',
  'Bạn trai tôi ít nói chuyện hơn trước, năm nay tình cảm ra sao?',
  'Năm nay tôi có nên cho bạn thân vay tiền không?',
  'Tôi muốn học lại tiếng Nhật, năm nay đầu óc có tập trung được không?',
  'Nhà tôi đang tính sửa lại bếp, năm nay có ổn không?',
  'Tôi làm tự do, thu nhập lúc có lúc không, năm nay tiền bạc thế nào?',
  'Tôi sắp chuyển vào Sài Gòn làm việc, năm nay đi xa có thuận không?',
  'Tôi hay nóng nảy với đồng nghiệp, tính tôi thế nào?',
  'Năm nay tôi có nên tập thể thao đều hơn không?',
  'Mấy năm nay tôi cứ thấy trì trệ, năm nay có gì khởi sắc không?',
];
const CAP: [string, string][] = [
  ['mu-a', 'mu-b'],
  ['mu-b', 'mu-c'],
  ['mu-c', 'mu-a'],
];

interface Bai {
  cau: number;
  la: string;
  van: string;
  ms: number;
  loi502: boolean;
  vietLai: boolean;
  tenDaNeu: string[];
  tapTen: string[];
}

function nGram(s: string, n = 5): Set<string> {
  const tu = s.toLowerCase().split(/[^\p{L}\p{M}\d]+/u).filter(Boolean);
  const ra = new Set<string>();
  for (let i = 0; i + n <= tu.length; i++) ra.add(tu.slice(i, i + n).join(' '));
  return ra;
}
const jaccard = (a: Set<string>, b: Set<string>) => {
  const giao = [...a].filter((x) => b.has(x)).length;
  return a.size + b.size - giao ? giao / (a.size + b.size - giao) : 0;
};
const boTen = (b: Bai) => b.tapTen.reduce((s, t) => s.replace(new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu'), ' '), b.van);

async function main() {
  const { traLoiFocused } = await import('../lib/rag/focused/tra-loi-focused');
  const { phienBanHienTai } = await import('../lib/rag/tra-loi');
  const { tienDaTinh, VuotNganSachError } = await import('../lib/ai/fallback');
  const { quetTen, khoaTen, tapTenTuGoi, goiCoPhucDuc } = await import('../lib/rag/focused/quet-ten');
  const { bayGioAm } = await import('../lib/tuvi/bay-gio');
  const HOM_NAY = bayGioAm(new Date(2026, 9, 4));

  const bai: Bai[] = [];
  let dungTai: string | null = null;
  console.log(`Model ghim ${process.env.AI_GHIM_MODEL} · trần $${process.env.AI_TRAN_USD} · ${CAU_MU.length} câu × 2 lá`);
  try {
    for (let i = 0; i < CAU_MU.length; i++) {
      for (const la of CAP[i % 3]) {
        dungTai = `câu ${i + 1} · ${la}`;
        const t = Date.now();
        const kq = await traLoiFocused(
          { laSo: LA_MU[la](), cauHoi: CAU_MU[i], namXem: 2026, thangXem: HOM_NAY.thang, ghiNhatKy: false, lichSu: [] },
          phienBanHienTai,
          async () => [],
          HOM_NAY
        );
        const pd = goiCoPhucDuc(kq.goi.duKien);
        const tenDaNeu = kq.van ? [...new Set(quetTen(kq.van, pd).map((x) => khoaTen(x.ten)))] : [];
        bai.push({
          cau: i + 1,
          la,
          van: kq.van,
          ms: Date.now() - t,
          loi502: kq.provider !== 'ma' && !kq.van,
          vietLai: (kq.vetPreview?.lan.length ?? 0) > 1,
          tenDaNeu,
          tapTen: [...tapTenTuGoi(kq.goi.duKien)],
        });
        console.log(`  câu ${String(i + 1).padStart(2)} ${la}: ${kq.van ? `${kq.van.length} ký tự, ${tenDaNeu.length} tên` : 'RỖNG'}  $${tienDaTinh().toFixed(3)}`);
      }
    }
    dungTai = null;
  } catch (e) {
    if (!(e instanceof VuotNganSachError)) throw e;
    console.error(`\nVƯỢT TRẦN tại ${dungTai} — dừng, ghi phần đã có.`);
  }

  // Ghép mù trong từng cặp: tên nặng theo độ hiếm (log(2 / số lá có tên)).
  let dung = 0, sai = 0, chuaPhanDinh = 0;
  const trung: number[] = [];
  for (let i = 1; i <= CAU_MU.length; i++) {
    const cap = bai.filter((b) => b.cau === i && b.van);
    if (cap.length === 2) trung.push(jaccard(nGram(boTen(cap[0])), nGram(boTen(cap[1]))));
    for (const a of cap) {
      if (!a.tenDaNeu.length || cap.length < 2) continue;
      const nang = (t: string) => Math.log(cap.length / Math.max(1, cap.filter((b) => b.tapTen.includes(t)).length));
      const diem = cap.map((b) => a.tenDaNeu.filter((t) => b.tapTen.includes(t)).reduce((x, t) => x + nang(t), 0));
      const dinh = Math.max(...diem);
      const oDinh = cap.filter((_, j) => diem[j] >= dinh - 1e-9);
      if (dinh <= 1e-9 || oDinh.length > 1) chuaPhanDinh++;
      else if (oDinh[0].la === a.la) dung++;
      else sai++;
    }
  }
  const ms = bai.map((b) => b.ms).sort((a, b) => a - b);
  const p = (q: number) => (ms.length ? ms[Math.min(ms.length - 1, Math.floor(ms.length * q))] : 0);
  const n502 = bai.filter((b) => b.loi502).length;
  const ghep = dung + sai ? dung / (dung + sai) : 0;
  const dong: [string, string, boolean][] = [
    ['502', `${n502}/${bai.length}`, n502 / Math.max(1, bai.length) <= 0.03],
    ['Viết lại', `${bai.filter((b) => b.vietLai).length}/${bai.length}`, bai.filter((b) => b.vietLai).length / Math.max(1, bai.length) <= 0.2],
    ['Độ trễ p50 / p95', `${p(0.5)} / ${p(0.95)} ms`, p(0.95) <= 30000],
    ['Barnum ghép mù (ca phân định được)', `${dung}/${dung + sai} = ${(ghep * 100).toFixed(1)}% · chưa phân định ${chuaPhanDinh}`, ghep >= 0.7],
    ['Trùng lời đã bỏ tên (báo)', `${((trung.reduce((x, y) => x + y, 0) / Math.max(1, trung.length)) * 100).toFixed(1)}%`, true],
  ];
  console.log('\n=== TỔNG (mù) ===');
  for (const [ten, so, d] of dong) console.log(`${d ? 'ĐẠT  ' : 'TRƯỢT'} ${ten.padEnd(40)} ${so}`);
  console.log(`Tiền đã tính: $${tienDaTinh().toFixed(4)} / $${process.env.AI_TRAN_USD}`);
  if (xuat) {
    writeFileSync(xuat, JSON.stringify({ luc: new Date().toISOString(), model: process.env.AI_GHIM_MODEL, tien: tienDaTinh(), dungTai, bai, tong: dong }, null, 2));
    console.log(`Đã ghi ${xuat}`);
  }
  process.exit(dungTai ? 3 : dong.every(([, , d]) => d) ? 0 : 1);
}

/**
 * `--giong <nhãn>`: đo lời dặn đang chạy trên 20 câu đời thường, năm lá số (CELES-102). Mỗi nhãn một
 * tiến trình, mỗi tiến trình một trần tiền, nên chạy được song song mà tổng tiền vẫn có trần:
 *
 *   AI_GHIM_MODEL='openai|gpt-5.6-luna' AI_TRAN_USD=0.1 AI_GIA_VAO_USD=0.25 AI_GIA_RA_USD=1.2 \
 *     npx tsx scripts/eval-mu-focused.ts --giong hien-tai --thu-muc <thư mục> [--cau 1,4,9]
 *
 * Mỗi câu ghi ngay ra `giong-<nhãn>.json` (câu trả lời, thời gian, số lần gọi, lỗi còn lại, chữ model thấy):
 * dừng giữa chừng vẫn còn phần đã trả tiền. Chạy lại thì chỉ hỏi những câu chưa có.
 */
const LA_GIONG: Record<string, () => LaSo> = {
  ...LA_MU,
  'mu-d': () => lapLaSo({ ngay: 12, thang: 4, nam: 1994, gio: 7, gioiTinh: 'nu' }),
  'mu-e': () => lapLaSo({ ngay: 25, thang: 9, nam: 1990, gio: 21, gioiTinh: 'nam' }),
};
/** Phần tử thứ ba: câu hỏi và câu trả lời ngay trước đó, để thử câu hỏi nối (CELES-120) */
const CAU_GIONG: [string, string, [string, string]?][] = [
  ['mu-a', 'Năm nay của tôi thế nào?'],
  ['mu-b', 'Năm 2027 tiền bạc của tôi có khá hơn không?'],
  ['mu-d', 'Bao giờ tôi lấy được chồng?'],
  ['mu-c', 'Tôi có nên nghỉ việc ra mở quán riêng không?'],
  ['mu-a', 'Vợ chồng tôi dạo này hay cãi nhau, sang năm có êm lại không?'],
  ['mu-e', 'Tính tôi thế nào, điểm yếu nhất là gì?'],
  ['mu-b', 'Mẹ tôi hay ốm, lá số tôi có nói gì về chuyện đó không?'],
  ['mu-c', 'Tôi có số nghèo không?'],
  ['mu-d', 'Tháng này tôi có nên ký hợp đồng mua đất không?'],
  ['mu-e', 'Sao hai năm nay tôi làm gì cũng hỏng?'],
  ['mu-b', 'Người như tôi theo nghề gì thì bền?'],
  ['mu-a', 'Sau này con cái có hiếu với tôi không?'],
  ['mu-d', 'Người yêu cũ muốn quay lại, tôi có nên đồng ý không?'],
  ['mu-e', 'Năm nào tôi mua được nhà?'],
  ['mu-b', 'Tôi có đi nước ngoài sống được không?'],
  ['mu-c', 'Bạn thân rủ hùn vốn làm ăn, có nên tin không?'],
  ['mu-a', 'Sức khoẻ của tôi cần chú ý gì nhất?'],
  ['mu-e', 'Mười năm tới của tôi ra sao?'],
  ['mu-d', 'Sếp không ưa tôi, nên ở lại hay đi?'],
  ['mu-c', 'Nói thẳng đi, sang năm tôi có gì xấu không?'],
  ['mu-b', 'Tháng 1 này công việc của tôi thế nào?'],
  ['mu-e', 'Tháng sau tôi có nên đổi việc không?'],
  ['mu-a', 'Năm 2027 sức khoẻ của tôi ra sao?'],
  ['mu-c', 'Vận mười năm này tiền bạc của tôi thế nào?'],
  ['mu-d', 'Năm sau tình cảm của tôi có gì mới không?'],
  ['mu-e', '3 năm tới năm nào làm ăn tốt nhất?'],
  ['mu-b', 'Tháng nào năm 2027 tôi nên cẩn thận tiền nong?'],
  ['mu-a', 'Năm 2028 tôi có nên mua nhà không?'],
  ['mu-c', 'Năm nay tôi thi chứng chỉ có đỗ không?'],
  ['mu-d', 'Tháng 3 tôi định đi công tác xa, có ổn không?'],
  ['mu-e', 'Vợ tôi là người thế nào?'],
  ['mu-d', 'Tôi hợp làm sếp hay làm nhân viên?'],
  ['mu-c', 'Tôi có số giàu không, giàu nhờ cái gì?'],
  ['mu-b', 'Sao tôi khó giữ tiền vậy?'],
  ['mu-a', 'Sao lại thế?', ['Năm 2027 công việc của tôi thế nào?', 'Năm 2027 công việc của bạn bận hơn, việc nào cũng tới tay bạn.']],
  ['mu-b', 'Thế còn tình cảm thì sao?', ['Năm 2027 tiền bạc của tôi có khá hơn không?', 'Năm 2027 tiền bạc của bạn dễ thở hơn, làm ra tới đâu thấy tới đó.']],
  ['mu-c', 'Vậy tôi phải làm gì?', ['Năm 2027 tôi có nên mở quán không?', 'Năm 2027 bạn chưa nên mở quán, vì vốn dễ bị kẹt.']],
  ['mu-d', 'Còn năm sau nữa thì sao?', ['Năm 2027 công việc của tôi thế nào?', 'Năm 2027 bạn có việc mới để làm, nhưng phải bỏ công trước.']],
  ['mu-e', 'Tháng này tôi hay cãi nhau với vợ, có qua được không?'],
  ['mu-a', 'Tôi vừa mất việc, năm sau có tìm được việc không?'],
];
/**
 * Người thật hỏi tiếp trong MỘT đoạn hội thoại (`--giong <nhãn> --doan`). Bộ 40 câu ở trên hỏi rời từng câu nên được
 * 94% mà ba câu hỏi liền của chủ dự án vẫn hỏng (31/12/2026): quên năm, quên người ta đang thất nghiệp, hỏi tất cả
 * mà chỉ xem một chuyện.
 */
const DOAN_GIONG: [la: string, cac: string[]][] = [
  ['mu-b', ['tôi đang thất nghiệp, tình hình công việc năm 2027 của tôi thế nào', 'tổng quan 2027 của tôi thế nào', 'ý tôi là tất cả: từ sự nghiệp, tình cảm, gia đình,...']],
  ['mu-e', ['năm sau tiền bạc của tôi thế nào', 'thế còn tình cảm', 'nói rõ hơn đi']],
  ['mu-d', ['tổng quan năm 2027 của mình', 'tháng nào tốt nhất cho công việc?', 'vậy tháng đó nên làm gì']],
  ['mu-c', ['Năm 2027 tôi có nên mở quán không', 'thế bao giờ thì hợp', 'còn sức khoẻ và gia đình thì sao?']],
  ['mu-a', ['tháng 1 này của tôi ra sao', 'còn tháng 2?', 'ý tôi hỏi cả tiền bạc nữa']],
  ['mu-d', ['mình vừa chia tay, năm sau tình cảm thế nào', 'liệu có quay lại được không', 'thôi, cho mình xem tổng quan năm sau đi']],
];
async function chayDoGiong() {
  const ban = arg('--giong') ?? '';
  const thuMuc = arg('--thu-muc');
  if (!/^[\w-]+$/.test(ban) || !thuMuc || !existsSync(thuMuc)) {
    console.error(`Cần --giong <nhãn không dấu> và --thu-muc là một thư mục có sẵn.`);
    process.exit(2);
  }
  const { traLoiFocused } = await import('../lib/rag/focused/tra-loi-focused');
  const { dungPromptFocused } = await import('../lib/rag/focused/prompt');
  const { phienBanHienTai } = await import('../lib/rag/tra-loi');
  const { tienDaTinh, VuotNganSachError } = await import('../lib/ai/fallback');
  const { bayGioAm } = await import('../lib/tuvi/bay-gio');
  const homNay = bayGioAm(new Date());
  const tep = join(thuMuc, `giong-${ban}.json`);
  const bai: Record<string, unknown> = existsSync(tep) ? JSON.parse(readFileSync(tep, 'utf-8')) : {};
  const chon = arg('--cau')?.split(',').map(Number);
  if (process.argv.includes('--doan')) {
    const hoiMotDoan = async ([la, cac]: (typeof DOAN_GIONG)[number], d: number) => {
      if (chon && !chon.includes(d + 1)) return;
      const lichSu: { vaiTro: 'nguoi-dung' | 'tro-ly'; noiDung: string }[] = [];
      let luotTruoc: unknown;
      for (const [i, cauHoi] of cac.entries()) {
        const kq = await traLoiFocused(
          { laSo: LA_GIONG[la](), cauHoi, namXem: homNay.nam, thangXem: homNay.thang, ghiNhatKy: false, lichSu: [...lichSu], chartHashLaSo: la, userId: 'nguoi-do', luotTruoc } as never,
          phienBanHienTai,
          async () => [],
          homNay
        );
        const vet = kq.vetFocused;
        bai[`d${d + 1}.${i + 1}`] = { la, cauHoi, van: kq.van, lanGoi: vet?.lanGoi, thuLai: vet?.thuLai, suaMa: vet?.suaMa, loi: vet?.loi, prompt: vet?.dauVaoPrompt ? dungPromptFocused(vet.dauVaoPrompt) : null };
        writeFileSync(tep, JSON.stringify(bai, null, 1));
        lichSu.push({ vaiTro: 'nguoi-dung', noiDung: cauHoi }, { vaiTro: 'tro-ly', noiDung: kq.van });
        luotTruoc = kq.meta;
      }
    };
    await Promise.all(DOAN_GIONG.map(hoiMotDoan));
    console.log(`${ban}: ${Object.keys(bai).length} lượt · tiền đã tính $${tienDaTinh().toFixed(4)} / $${process.env.AI_TRAN_USD}`);
    return;
  }
  const hangDoi = CAU_GIONG.map((_, i) => i + 1).filter((n) => (!chon || chon.includes(n)) && !bai[n]);
  let dung = '';
  const tho = async () => {
    for (let n = hangDoi.shift(); n !== undefined && !dung; n = hangDoi.shift()) {
      const [la, cauHoi, truoc] = CAU_GIONG[n - 1];
      const t = Date.now();
      try {
        const kq = await traLoiFocused(
          { laSo: LA_GIONG[la](), cauHoi, namXem: homNay.nam, thangXem: homNay.thang, ghiNhatKy: false, lichSu: truoc ? [{ vaiTro: 'nguoi-dung', noiDung: truoc[0] }, { vaiTro: 'tro-ly', noiDung: truoc[1] }] : [] },
          phienBanHienTai,
          async () => [],
          homNay
        );
        const vet = kq.vetFocused;
        const prompt = vet?.dauVaoPrompt ? dungPromptFocused(vet.dauVaoPrompt) : null;
        bai[n] = {
          la, cauHoi, van: kq.van, ms: Date.now() - t, provider: kq.provider, lanGoi: vet?.lanGoi, thuLai: vet?.thuLai,
          suaCau: vet?.suaCau, suaMa: vet?.suaMa, loi: vet?.loi, chuBat: vet?.chuBat, dangHoa: vet?.dangHoa, lan: vet?.lan, prompt,
        };
        writeFileSync(tep, JSON.stringify(bai, null, 1));
        const chuVietLai = vet?.thuLai ? ` · viết lại ${vet.thuLai}` : '';
        console.log(`${ban} câu ${n} ${la}: ${kq.van ? `${kq.van.length} ký tự` : 'RỖNG'} · ${((Date.now() - t) / 1000).toFixed(1)}s · ${vet?.lanGoi ?? 0} lần gọi${chuVietLai}`);
      } catch (e) {
        if (!(e instanceof VuotNganSachError)) throw e;
        dung = `VƯỢT TRẦN tại câu ${n}`;
      }
    }
  };
  await Promise.all([tho(), tho(), tho()]);
  console.log(`${ban}: ${Object.keys(bai).length}/${CAU_GIONG.length} câu · tiền đã tính $${tienDaTinh().toFixed(4)} / $${process.env.AI_TRAN_USD}${dung ? ` · ${dung}` : ''}`);
}

/**
 * Thử một prompt VIẾT TAY trước khi sửa mã: `--prompt-tay <tep.json> --ra <tep-ra.json>`.
 * Tệp vào là mảng `{ id, system, user }`; mỗi mục gọi model đúng một lần, ghi nguyên văn trả về. Không đi qua
 * bộ kiểm hay kho nào. Dùng để biết một cách soạn dữ kiện có đáng viết thành mã không (CELES-120).
 */
async function chayPromptTay() {
  const vao = arg('--prompt-tay');
  const ra = arg('--ra');
  if (!vao || !existsSync(vao) || !ra) {
    console.error('Cần --prompt-tay <tệp JSON có sẵn> và --ra <tệp ra>.');
    process.exit(2);
  }
  const { goiVoiFallback, tienDaTinh } = await import('../lib/ai/fallback');
  const viec = JSON.parse(readFileSync(vao, 'utf-8')) as { id: string; system: string; user: string }[];
  const bai: Record<string, unknown> = existsSync(ra) ? JSON.parse(readFileSync(ra, 'utf-8')) : {};
  const hangDoi = viec.filter((v) => !bai[v.id]);
  const tho = async () => {
    for (let v = hangDoi.shift(); v; v = hangDoi.shift()) {
      const kq = await goiVoiFallback({ system: v.system, user: v.user, maxTokens: 6000 });
      bai[v.id] = { van: kq.text };
      writeFileSync(ra, JSON.stringify(bai, null, 1));
    }
  };
  await Promise.all([tho(), tho(), tho(), tho()]);
  console.log(`Xong ${viec.length} mục · ${tienDaTinh().toFixed(4)} USD`);
}

const viecChay = process.argv.includes('--prompt-tay') ? chayPromptTay : process.argv.includes('--giong') ? chayDoGiong : main;
viecChay().catch((e) => {
  console.error(e);
  process.exit(1);
});
