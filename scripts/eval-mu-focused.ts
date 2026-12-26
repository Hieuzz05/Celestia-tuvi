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
 *
 * Chế độ `--ab` (CELES-99, phương án ở D:\Celestia\CELES-99-phuong-an.md mục 4.3): đo A/B MÙ lời
 * dặn chat đang chạy (A) với lời dặn gọn (B, cờ `CELES_CHAT_GON=1`), cùng model, cùng câu, cùng lá:
 *
 *   AI_GHIM_MODEL='<model chat đang bật>' AI_TRAN_USD=1 AI_GIA_VAO_USD=… AI_GIA_RA_USD=… \
 *     npx tsx scripts/eval-mu-focused.ts --ab [--la-them ngày/tháng/năm/giờ/nam|nu] [--seed N] [--thu-muc D:/Celestia]
 *
 * `--la-them` thay lá mu-c bằng một lá đưa vào lúc chạy (dương lịch, giờ 0–23); ngày sinh không ghi
 * vào tệp ra. Ra hai tệp trong `--thu-muc`: tệp chấm mù và tệp đáp án. Chấm xong thì chạy
 * `npx tsx scripts/dem-phieu-ab.ts`. Phần thuần (bộ câu, vòng gọi, tệp chấm, đếm phiếu) ở `ab-mu.ts`.
 * Câu "vì sao" cần phiếu lượt trước có ký: máy đo không có khoá ký thì sinh khoá dùng một lần, chỉ
 * sống trong tiến trình.
 */
import { randomBytes } from 'node:crypto';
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

/** `--ab`: đo A/B mù lời dặn chat gọn (CELES-99). Phần thuần ở `ab-mu.ts`, test bằng model giả ở `test-focused.ts`. */
async function chayDoAB() {
  const { traLoiFocused } = await import('../lib/rag/focused/tra-loi-focused');
  const { phienBanHienTai } = await import('../lib/rag/tra-loi');
  const { tienDaTinh, VuotNganSachError } = await import('../lib/ai/fallback');
  const { bayGioAm } = await import('../lib/tuvi/bay-gio');
  const ab = await import('./ab-mu');
  const HOM_NAY_AB = bayGioAm(new Date(2026, 10, 21));

  const laThemChu = arg('--la-them');
  const laThem = laThemChu ? ab.docLaThem(laThemChu) : null;
  if (laThemChu && !laThem) {
    console.error('--la-them phải có dạng ngày/tháng/năm/giờ/nam|nu (dương lịch, giờ 0–23), ví dụ 1/2/1990/9/nu.');
    process.exit(2);
  }
  const LA: Record<string, LaSo> = laThem
    ? { 'la-them': lapLaSo(laThem), 'mu-a': LA_MU['mu-a'](), 'mu-b': LA_MU['mu-b']() }
    : { 'mu-a': LA_MU['mu-a'](), 'mu-b': LA_MU['mu-b'](), 'mu-c': LA_MU['mu-c']() };
  const dsLa = Object.keys(LA);
  const nhanLa: Record<string, string> = Object.fromEntries(
    dsLa.map((la, i) => [la, la === 'la-them' ? `Lá ${i + 1} (lá số dựng lại cho bài 2027)` : `Lá ${i + 1}`])
  );
  if (!laThem) console.warn('Không có --la-them: chạy ba lá mù có sẵn. Các ca đáp án trên lá dựng lại cho bài 2027 sẽ không chấm được.');

  const hatChu = arg('--seed');
  const hat = hatChu !== null && /^\d+$/.test(hatChu) ? Number(hatChu) : Math.floor(Math.random() * 2 ** 31);
  const thuMuc = arg('--thu-muc') ?? 'D:/Celestia';
  const tepMu = join(thuMuc, ab.TEP_MU);
  const tepDapAn = join(thuMuc, ab.TEP_DAP_AN);
  // Kiểm trước khi tốn đồng nào: thiếu thư mục, hay sắp ghi đè phiếu đã chấm, thì dừng ngay.
  if (!existsSync(thuMuc)) {
    console.error(`Không thấy thư mục ${thuMuc} (đặt bằng --thu-muc).`);
    process.exit(2);
  }
  const daCo = [tepMu, tepDapAn].filter((t) => existsSync(t));
  if (daCo.length) {
    console.error(`Đã có ${daCo.join(' và ')}: chuyển đi hoặc đổi tên trước khi đo lại, để không ghi đè phiếu đã chấm.`);
    process.exit(2);
  }

  // Phiếu lượt trước (câu "vì sao" nối tiếp kết luận của câu 1) cần khoá ký. Máy đo không có thì
  // sinh khoá dùng một lần, chỉ sống trong tiến trình này.
  if (!process.env.CELES_META_KHOA) process.env.CELES_META_KHOA = randomBytes(32).toString('hex');
  const trangThai = (k: string) => {
    const v = process.env[k];
    return v === undefined || v === '' ? '(trống)' : v === '1' ? 'bật' : v === '0' ? 'tắt' : '(đặt)';
  };
  const coXem = ['CELES_LOP_HAN', 'CELES_OWNER_KNOWLEDGE_FOCUSED', 'CELES_CONG_THU_HOI', 'CELES_DAU_AN', 'CELES_THU_VIEN_MANH_CHUA_DUYET'];
  console.log(`Model ghim ${process.env.AI_GHIM_MODEL} · trần $${process.env.AI_TRAN_USD} · ${dsLa.length} lá × ${ab.CAU_AB.length} câu × 2 bản · hạt ${hat}`);
  console.log(`Cờ: ${coXem.map((k) => `${k} ${trangThai(k)}`).join(' · ')}`);
  console.log('So các cờ trên với cấu hình Production trước khi tin kết quả.\n');

  const kq = await ab.chayAB({
    la: dsLa,
    rng: ab.mulberry32(hat),
    datBan: (b) => {
      if (b === 'B') process.env.CELES_CHAT_GON = '1';
      else delete process.env.CELES_CHAT_GON;
    },
    goi: (l) =>
      traLoiFocused(
        {
          laSo: LA[l.la],
          cauHoi: l.cauHoi,
          namXem: 2026,
          thangXem: HOM_NAY_AB.thang,
          ghiNhatKy: false,
          lichSu: l.lichSu,
          luotTruoc: l.luotTruoc,
          chartHashLaSo: l.chartHashLaSo,
          nguoiDung: l.nguoiDung,
        },
        phienBanHienTai,
        async () => [],
        HOM_NAY_AB
      ),
    laDungSom: (e) => e instanceof VuotNganSachError,
    baoTienDo: (d) => console.log(`  ${d}  $${tienDaTinh().toFixed(3)}`),
  });
  delete process.env.CELES_CHAT_GON;

  const saiCauHinh = ab.kiemCauHinh(kq.bai);
  const khongNoi = ab.viSaoKhongNoi(kq.bai);
  const { md, cap, boCap } = ab.vietFileMu({ bai: kq.bai, nhanLa, rng: ab.mulberry32(hat + 1), duKienTheoLa: kq.duKienTheoLa });
  writeFileSync(tepMu, md);
  const dapAn = { luc: new Date().toISOString(), model: process.env.AI_GHIM_MODEL, hat, tien: tienDaTinh(), dungTai: kq.dungTai, nhanLa, cap, boCap, saiCauHinh, khongNoi, bai: kq.bai };
  writeFileSync(tepDapAn, JSON.stringify(dapAn, null, 2));

  // Không in số theo từng bản: biết bản nào dài hơn là đoán được bài lúc chấm. dem-phieu-ab in sau khi chấm.
  const { luat4, luat5 } = ab.luatMay(kq.bai);
  const nhan = (d: boolean | null) => (d === null ? 'CHƯA ĐỦ SỐ LIỆU' : d ? 'ĐẠT' : 'TRƯỢT');
  console.log(`\n${kq.bai.length} lượt · ${kq.bai.filter((b) => b.loi502).length} lượt báo lỗi · ${cap.length} cặp vào tệp chấm${boCap.length ? ` (bỏ ${boCap.length})` : ''}`);
  if (kq.dungTai) console.error(`DỪNG SỚM: ${kq.dungTai}`);
  if (saiCauHinh.length) console.error(`CẤU HÌNH SAI, kết quả không dùng được:\n  ${saiCauHinh.join('\n  ')}`);
  if (khongNoi.length) console.warn(`${khongNoi.length} lượt câu "vì sao" không nhận được phiếu lượt trước (vẫn có lịch sử chat).`);
  console.log(`Luật 4 (phải viết lại): ${nhan(luat4.dat)} · Luật 5 (lỗi, tốc độ): ${nhan(luat5.dat)} · Luật 1–3: chờ chấm.`);
  console.log(`Tệp chấm: ${tepMu}`);
  console.log(`Đáp án (đừng mở trước khi chấm xong): ${tepDapAn}`);
  console.log(`Chấm xong: npx tsx scripts/dem-phieu-ab.ts${thuMuc === 'D:/Celestia' ? '' : ` --thu-muc ${thuMuc}`}`);
  console.log(`Tiền đã tính: $${tienDaTinh().toFixed(4)} / $${process.env.AI_TRAN_USD}`);
  process.exit(saiCauHinh.length ? 4 : kq.dungTai ? 3 : luat4.dat === false || luat5.dat === false ? 1 : 0);
}

/**
 * `--giong <cu|gon|moi|moi-qh>`: đo MỘT bản lời dặn trên 20 câu đời thường, năm lá số (CELES-102). Mỗi bản một
 * tiến trình, mỗi tiến trình một trần tiền, nên chạy được song song mà tổng tiền vẫn có trần:
 *
 *   AI_GHIM_MODEL='openai|gpt-5.6-luna' AI_TRAN_USD=0.1 AI_GIA_VAO_USD=0.25 AI_GIA_RA_USD=1.2 \
 *     npx tsx scripts/eval-mu-focused.ts --giong moi --thu-muc <thư mục> [--cau 1,4,9]
 *
 * Mỗi câu ghi ngay ra `giong-<bản>.json` (câu trả lời, thời gian, số lần gọi, lỗi còn lại, chữ model thấy):
 * dừng giữa chừng vẫn còn phần đã trả tiền. Chạy lại thì chỉ hỏi những câu chưa có.
 */
const LA_GIONG: Record<string, () => LaSo> = {
  ...LA_MU,
  'mu-d': () => lapLaSo({ ngay: 12, thang: 4, nam: 1994, gio: 7, gioiTinh: 'nu' }),
  'mu-e': () => lapLaSo({ ngay: 25, thang: 9, nam: 1990, gio: 21, gioiTinh: 'nam' }),
};
const CAU_GIONG: [string, string][] = [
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
];
const CO_GIONG: Record<string, [string, string]> = { cu: ['cu', '0'], gon: ['gon', '0'], moi: ['moi', '0'], 'moi-qh': ['moi', '1'] };

async function chayDoGiong() {
  const ban = arg('--giong') ?? '';
  const co = CO_GIONG[ban];
  const thuMuc = arg('--thu-muc');
  if (!co || !thuMuc || !existsSync(thuMuc)) {
    console.error(`Cần --giong ${Object.keys(CO_GIONG).join('|')} và --thu-muc là một thư mục có sẵn.`);
    process.exit(2);
  }
  [process.env.CELES_CHAT_LOI_DAN, process.env.CELES_LUAN_QUAN_HE] = co;
  const { traLoiFocused } = await import('../lib/rag/focused/tra-loi-focused');
  const { dungPromptFocused } = await import('../lib/rag/focused/prompt');
  const { phienBanHienTai } = await import('../lib/rag/tra-loi');
  const { tienDaTinh, VuotNganSachError } = await import('../lib/ai/fallback');
  const { bayGioAm } = await import('../lib/tuvi/bay-gio');
  const homNay = bayGioAm(new Date());
  const tep = join(thuMuc, `giong-${ban}.json`);
  const bai: Record<string, unknown> = existsSync(tep) ? JSON.parse(readFileSync(tep, 'utf-8')) : {};
  const chon = arg('--cau')?.split(',').map(Number);
  const hangDoi = CAU_GIONG.map((_, i) => i + 1).filter((n) => (!chon || chon.includes(n)) && !bai[n]);
  let dung = '';
  const tho = async () => {
    for (let n = hangDoi.shift(); n !== undefined && !dung; n = hangDoi.shift()) {
      const [la, cauHoi] = CAU_GIONG[n - 1];
      const t = Date.now();
      try {
        const kq = await traLoiFocused(
          { laSo: LA_GIONG[la](), cauHoi, namXem: homNay.nam, thangXem: homNay.thang, ghiNhatKy: false, lichSu: [] },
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

(process.argv.includes('--giong') ? chayDoGiong() : process.argv.includes('--ab') ? chayDoAB() : main()).catch((e) => {
  console.error(e);
  process.exit(1);
});
