/**
 * Sửa bản nháp Hỏi Celes mà không viết lại cả bài (CELES-102 bước f, CELES-93). Hàm thuần, không gọi model.
 *
 * Thứ tự dùng ở `chay.ts`:
 * 1. `sachBangMa`: lỗi chữ (nói quá chắc, lộ mã, lộ nguồn) và mã căn cứ lạ, sửa bằng mã.
 * 2. `phanLoaiLoi`: lỗi còn lại nằm ở một câu, ở một ý ẩn, hay sai cả bài.
 * 3. Sai ở câu: gọi model MỘT lần sửa đúng các câu ấy (`dungPromptSuaCau`, `apDungSua`).
 * 4. Vẫn sai: bỏ riêng câu đó (`boPhanSai`), không bao giờ bỏ câu kết luận hay câu dặn cẩn thận.
 * Chỉ khi sai cả bài mới viết lại. Lỗi chữ không bao giờ làm mất câu trả lời: chữ nước ngoài lọt vào thì nhờ
 * viết lại câu ấy cùng lần gọi ở bước 3, không được thì giữ nguyên.
 */
import { boMaTrongChu } from '../bo-ma-may';
import { docObjectJson } from '../doc-json';
import { cacLoiHoaLopHan, ghiLopHoa, laCauKho, suaLopHoa } from '../kiem-lop-han';
import { boMarkdown, demChuRao, donVanSauKhiBo, lamSachCauMoi, rapManh, tachManh, type ManhVanBan } from '../sua-chua';
import { chuLa } from './chu-la';
import { CLAIM_TOI_DA, TANG_CUA, type BanNhap, type LoiCung, type MaLoiCung } from './hop-dong';
import {
  KHONG_RO_CAU, cumLoNguon, kiemBaTang, laMaHopLe, lamMemDoChac, loiDuKienTheoManh, loiDuKienTheoY,
  type KetQuaKiem, type LoiCau, type NguCanhKiem,
} from './kiem';
import { quetTen } from './quet-ten';

type Y = BanNhap['claims'][number];

/** Chỉ đếm vào vết: không sửa, không chặn (CELES-102 Q13a; chủ dự án 22/11: đừng chặn chữ ẩn dụ). */
export const CHI_DEM: ReadonlySet<MaLoiCung> = new Set<MaLoiCung>(['CHU_LOP_HAN', 'CHON_HO']);
/** Lỗi chữ mã tự sửa được; sót lại thì đếm, không gọi thêm model. */
const LOI_CHU: ReadonlySet<MaLoiCung> = new Set<MaLoiCung>(['CHAC_CHAN_GIA', 'THANG_CHAC_CAO', 'LO_NGUON']);
/** Lỗi dữ kiện nằm gọn trong một câu hoặc một ý ẩn. */
const THEO_CAU: ReadonlySet<MaLoiCung> = new Set<MaLoiCung>([
  'TEN_NGOAI_GOI', 'LUU_HOA', 'TEN_BIA', 'HOA_SAI_QUAN_HE', 'MOC_BIA', 'MOC_NHO_HON_NAM', 'PHAN_TRAM',
]);

const viTriCau = (manh: readonly ManhVanBan[]) => manh.flatMap((m, i) => (m.loai === 'NOI_DUNG' ? [i] : []));
const hoaDau = (s: string) => s.replace(/^(\s*)(\p{Ll})/u, (_, c: string, chu: string) => c + chu.toUpperCase());

/* ------------------------------------------------------------- 1. sửa bằng mã */

/**
 * Bỏ mã căn cứ không có trong gói. Ý mất hết mã thì bỏ, trừ ý đầu (kết luận chính, mang chiều của cả bài).
 * T### là cách đọc, chỉ giữ khi ý ấy có F### đi kèm (CEL-196). Không ý nào còn mã thật thì trả nguyên để báo lỗi.
 */
function sachMaCanCu(claims: Y[], ctx: NguCanhKiem): Y[] {
  const sach = claims.map((c) => {
    const coF = c.evidenceIds.some((m) => ctx.maHopLe.has(m));
    const giu = c.evidenceIds.filter((m) => laMaHopLe(m, ctx) && (coF || !ctx.maNghiemLyHopLe?.has(m)));
    return giu.length === c.evidenceIds.length ? c : { ...c, evidenceIds: giu };
  });
  if (!sach.some((c) => c.evidenceIds.length)) return claims;
  return sach.filter((c, i) => i === 0 || c.evidenceIds.length || !claims[i].evidenceIds.length);
}

/** Ý nói đúng hoá và sao nhưng quên dẫn mã của hoá ấy: thêm mã, không bắt model viết lại. */
function boSungMaHoa(c: Y, ctx: NguCanhKiem): Y {
  const b = ctx.bangHoa;
  if (!b || !cacLoiHoaLopHan(c.claim, b, c.evidenceIds, c.timeRefs).length) return c;
  if (cacLoiHoaLopHan(c.claim, b, undefined, c.timeRefs).length) return c;
  const chu = c.claim.normalize('NFC').toLowerCase();
  const co = (s: string) => chu.includes(s.normalize('NFC').toLowerCase());
  const them = b.hoa.filter((h) => ctx.maHopLe.has(h.ma) && co(h.hoa) && co(h.sao)).map((h) => h.ma);
  const moi = { ...c, evidenceIds: [...new Set([...c.evidenceIds, ...them])] };
  return cacLoiHoaLopHan(moi.claim, b, moi.evidenceIds, moi.timeRefs).length ? c : moi;
}

/** Gỡ mã máy. Câu đầu là kết luận nên chỉ gỡ mã, không bao giờ bỏ câu. */
function boMa(van: string, coNghiemLy: boolean): string {
  const chu = coNghiemLy ? van.replace(/\bT(\d{3})\b/g, 'F$1').replace(/\bNL-[A-Za-z0-9-]+/g, 'F000') : van;
  const manh = tachManh(chu);
  const dau = viTriCau(manh)[0] ?? -1;
  return boMaTrongChu(rapManh(manh.slice(0, dau + 1))) + boMaTrongChu(rapManh(manh.slice(dau + 1)));
}

const NGUON = '(?:các |những |mấy )?(?:tài liệu|sách vở|sách|nguồn tham chiếu)(?: (?:tử vi|cổ|xưa|này))*';
const GO_NGUON: readonly [RegExp, string][] = [
  [new RegExp(`\\s*\\((?:theo |trong )?[^()]*(?:tài liệu|sách|nam phái|bắc phái)[^()]*\\)`, 'giu'), ''],
  [new RegExp(`(^\\s*|[,;]\\s*)(?:theo|trong) ${NGUON}(?: (?:thì|có ghi|ghi|nói))?\\s*[,:]?\\s*`, 'giu'), '$1'],
  [new RegExp(`${NGUON} (?:cho biết|cho thấy|có ghi|ghi|nói)(?: rằng| là)?\\s*[,:]?\\s*`, 'giu'), ''],
  [/\s*(?:theo |bên |của |phía )?(?:nam phái|bắc phái)(?=[\s,.;:!?…]|$)\s*,?/giu, ''],
];
/** Gỡ cụm nhắc nguồn ("theo tài liệu", "Nam phái") trong đúng câu có nó, giữ phần ý. */
function boNguon(van: string): string {
  if (!cumLoNguon(van)) return van;
  const manh = tachManh(van).map((m) => {
    if (m.loai !== 'NOI_DUNG' || !cumLoNguon(m.text)) return m;
    const moi = GO_NGUON.reduce((s, [mau, thay]) => s.replace(mau, thay), m.text).replace(/[ \t]{2,}/g, ' ').replace(/ +([,.;:!?…])/g, '$1');
    return { ...m, text: hoaDau(moi.replace(/^\s*[,;:]\s*/u, '')) };
  });
  const cau = viTriCau(manh);
  // Câu kể về kho ("Kho chưa có tài liệu về việc này") không gỡ được thành câu: bỏ, nếu còn đủ hai câu.
  const kho = new Set(cau.slice(1).filter((i) => cumLoNguon(manh[i].text) && laCauKho(manh[i].text)));
  if (!kho.size || cau.length - kho.size < 2) return rapManh(manh);
  return donVanSauKhiBo(rapManh(manh.map((m, i) => (kho.has(i) ? { ...m, text: '' } : m))));
}

/** "khoảng 70% khả năng" → "khả năng": lá số không cho con số xác suất. */
const boPhanTram = (van: string) =>
  van.replace(/(?:(?:khoảng|chừng|tầm|đến|tới|hơn)\s+)?\d{1,3}(?:\s*[-–]\s*\d{1,3})?\s*%\s+(?=(?:khả năng|cơ hội)(?![\p{L}\p{M}]))/giu, '');

const sachChu = (van: string, ctx: NguCanhKiem) =>
  lamMemDoChac(boPhanTram(boNguon(boMa(van, !!ctx.maNghiemLyHopLe))), !!ctx.thoiGian.thang);

const cacMa = (kq: KetQuaKiem) => new Set(kq.chan.map((l) => l.ma));

/** Sửa bằng mã mọi thứ không cần model. Sửa mà sinh lỗi dữ kiện mới thì trả lại nguyên bản. */
export function sachBangMa(ban: BanNhap, ctx: NguCanhKiem): { ban: BanNhap; daSua: MaLoiCung[] } {
  const truoc = cacMa(kiemBaTang(ban, ctx));
  if (!truoc.size) return { ban, daSua: [] };
  const claims = sachMaCanCu(ban.claims, ctx).map((c) => boSungMaHoa(c, ctx));
  const moi: BanNhap = { ...ban, claims, answer: sachChu(ban.answer, ctx) };
  if (ban.outOfScope) {
    const manh = tachManh(moi.answer);
    const cau = viTriCau(manh);
    // Trả lời hẳn hoi, có căn cứ, mà gắn nhầm "ngoài phạm vi": bỏ nhãn. Còn lại: đúng một câu, không kết luận.
    if (cau.length > 1 && claims.some((c) => c.evidenceIds.some((m) => ctx.maHopLe.has(m)))) delete moi.outOfScope;
    else Object.assign(moi, { claims: [], answer: rapManh(manh.slice(0, (cau[0] ?? -1) + 1)) });
  }
  const sau = cacMa(kiemBaTang(moi, ctx));
  if ([...sau].some((m) => TANG_CUA[m] === 'A' && !truoc.has(m))) return { ban, daSua: [] };
  return { ban: moi, daSua: [...truoc].filter((m) => !sau.has(m)) };
}

/* ------------------------------------------------------------- 2. phân loại */

export interface PhanLoaiLoi {
  /** Sai cả bài (thiếu căn cứ, ngược hướng, thiếu tháng được hỏi…): phải viết lại. */
  caBai: LoiCung[];
  /** Chỉ số mảnh trong `tachManh(answer)` → lỗi của câu đó */
  cau: Map<number, LoiCau[]>;
  /** Chỉ số trong `claims` → lỗi của ý ẩn đó */
  y: Map<number, LoiCau[]>;
  /** Chỉ số mảnh → chữ nước ngoài lọt vào câu đó. Lỗi mềm: nhờ viết lại một lần, không được thì giữ nguyên câu */
  mem: Map<number, string[]>;
  /** Mọi lỗi tầng A, B còn lại, cho vết và cho prompt viết lại */
  tatCa: LoiCung[];
  diemC: KetQuaKiem['do'];
}

export function phanLoaiLoi(ban: BanNhap | null, ctx: NguCanhKiem): PhanLoaiLoi {
  const { chan, do: diemC } = kiemBaTang(ban, ctx);
  const cau = ban ? loiDuKienTheoManh(tachManh(ban.answer), ctx) : new Map<number, LoiCau[]>();
  const y = ban ? loiDuKienTheoY(ban.claims, ctx) : new Map<number, LoiCau[]>();
  const khongRo = new Set((cau.get(KHONG_RO_CAU) ?? []).map((l) => l.ma));
  cau.delete(KHONG_RO_CAU);
  const coCho = new Set([...cau.values(), ...y.values()].flat().map((l) => l.ma));
  const caBai = chan.filter(
    ({ ma }) => !CHI_DEM.has(ma) && !LOI_CHU.has(ma) && (!THEO_CAU.has(ma) || !coCho.has(ma) || khongRo.has(ma))
  );
  const mem = new Map<number, string[]>();
  if (ban && ctx.ngonNgu !== 'en') {
    tachManh(ban.answer).forEach((m, i) => {
      const la = m.loai === 'NOI_DUNG' ? chuLa(m.text, ctx.cauHoi) : [];
      if (la.length) mem.set(i, la);
    });
  }
  return { caBai, cau, y, mem, tatCa: chan, diemC };
}

/** Không còn lỗi dữ kiện nào: bản này trả được cho người hỏi. */
export const sachRoi = (pl: PhanLoaiLoi) => !pl.caBai.length && !pl.cau.size && !pl.y.size;

/* ------------------------------------------------------------- 3. sửa đúng câu sai */

const LOI_DAN_SUA = `Bạn sửa vài câu trong một câu trả lời tử vi đã viết xong.
- Chỉ sửa các câu nêu ở phần LỖI. Giữ ý, giọng và độ dài của câu.
- Sao, cung, hoá, năm, tháng, tuổi chỉ lấy từ dữ kiện được đưa. Không chắc thì bỏ chi tiết sai, giữ phần còn đúng.
- Mỗi hoá viết liền với đúng sao nhận nó, như dữ kiện ghi.
- Câu có lời dặn cẩn thận thì giữ lời dặn ấy.
- Xưng "mình", gọi "bạn". Không nhắc mã (F012), không nhắc "dữ kiện" hay "tài liệu".
- Câu mới phải nối được với câu đứng trước và câu đứng sau.`;
const LOI_DAN_SUA_Y = `- "Ý ngầm" là điều bài dựa vào mà không in ra. Sửa ý ngầm sai (id "Y1"), và sửa luôn câu nào trong bài dựa vào ý ấy.`;
const LOI_DAN_SUA_EN = `- Bài viết bằng tiếng Anh: câu sửa cũng bằng tiếng Anh, giữ nguyên tên sao và tên cung tiếng Việt.`;
const LOI_DAN_SUA_RA = `Trả đúng một JSON: {"cau":[{"id":"C2","moi":"câu đã sửa"}]}`;

export interface DauVaoSuaCau {
  ban: BanNhap;
  pl: PhanLoaiLoi;
  /** Khối dữ kiện + mốc thời gian của lượt, đúng chữ model viết bài đã thấy */
  khoi: string;
  cauHoi: string;
  ngonNgu?: string;
}

export function dungPromptSuaCau({ ban, pl, khoi, cauHoi, ngonNgu }: DauVaoSuaCau): { system: string; user: string } {
  const manh = tachManh(ban.answer);
  const cau = viTriCau(manh);
  const dongLoi = (id: string, loi: readonly LoiCau[]) => `- ${id}: ${loi.map((l) => l.chiTiet).join(' ')}`;
  const phan = [
    khoi,
    `CÂU HỎI: ${cauHoi}`,
    `BÀI ĐÃ VIẾT\n${cau.map((i, n) => `C${n + 1}. ${manh[i].text.trim()}`).join('\n')}`,
  ];
  if (pl.y.size) phan.push(`Ý NGẦM SAI\n${[...pl.y.keys()].map((i) => `Y${i + 1}. ${ban.claims[i].claim}`).join('\n')}`);
  phan.push(
    `LỖI\n${[
      ...[...pl.cau].sort((a, b) => a[0] - b[0]).map(([i, l]) => dongLoi(`C${cau.indexOf(i) + 1}`, l)),
      ...[...pl.mem].map(
        ([i, la]) => `- C${cau.indexOf(i) + 1}: có chữ nước ngoài (${la.map((t) => `"${t}"`).join(', ')}), viết lại câu bằng tiếng Việt.`
      ),
      ...[...pl.y].map(([i, l]) => dongLoi(`Y${i + 1}`, l)),
    ].join('\n')}`
  );
  const system = [LOI_DAN_SUA, ...(pl.y.size ? [LOI_DAN_SUA_Y] : []), ...(ngonNgu === 'en' ? [LOI_DAN_SUA_EN] : []), LOI_DAN_SUA_RA];
  return { system: system.join('\n'), user: phan.join('\n\n') };
}

/**
 * Nhận từng câu sửa, câu nào sạch thì nhận câu ấy. Câu không bị nêu lỗi chỉ được đổi khi có ý ngầm sai.
 * Từ chối câu rỗng, câu phình dài, câu đánh rơi lời dặn, câu vẫn sai dữ kiện.
 */
export function apDungSua(ban: BanNhap, pl: PhanLoaiLoi, text: string, ctx: NguCanhKiem): { ban: BanNhap; nhan: number } {
  const ds = docObjectJson(text)?.cau;
  if (!Array.isArray(ds)) return { ban, nhan: 0 };
  let manh = tachManh(ban.answer);
  const cau = viTriCau(manh);
  const claims = [...ban.claims];
  let nhan = 0;
  for (const x of ds as { id?: unknown; moi?: unknown }[]) {
    const [, loai, so] = /^([CY])(\d{1,2})$/.exec(String(x?.id ?? '').trim()) ?? [];
    const moi = typeof x?.moi === 'string' ? x.moi.trim() : '';
    if (!loai || !moi) continue;
    if (loai === 'Y') {
      const k = Number(so) - 1;
      if (!pl.y.has(k)) continue;
      const y = boSungMaHoa({ ...claims[k], claim: boMa(moi, !!ctx.maNghiemLyHopLe).slice(0, CLAIM_TOI_DA) }, ctx);
      if (loiDuKienTheoY([y], ctx).size) continue;
      claims[k] = y;
      nhan += 1;
      continue;
    }
    const i = cau[Number(so) - 1];
    if (i === undefined || !(pl.cau.has(i) || pl.mem.has(i) || pl.y.size)) continue;
    const goc = manh[i].text;
    const sach = sachChu(lamSachCauMoi(boMarkdown(moi), goc), ctx);
    const chu = ctx.bangHoa ? suaLopHoa(ghiLopHoa(sach, ctx.bangHoa), ctx.bangHoa) : sach;
    if (!chu.trim() || chu === goc || chu.length > goc.length * 2 + 60) continue;
    if (demChuRao(goc) && !demChuRao(chu)) continue;
    const thu = manh.map((m, j) => (j === i ? { ...m, text: chu } : m));
    if (loiDuKienTheoManh(thu, ctx).has(i)) continue;
    if (!pl.cau.has(i) && pl.mem.has(i) && chuLa(chu, ctx.cauHoi).length) continue;
    manh = thu;
    nhan += 1;
  }
  return { ban: nhan ? { ...ban, answer: rapManh(manh), claims } : ban, nhan };
}

/* ------------------------------------------------------------- 4. bỏ riêng câu sai */

const HET_CHU = '(?![\\p{L}\\p{M}])';
/** Câu nói tiếp hệ quả của câu trước: câu trước sai thì hệ quả cũng mất chỗ dựa. */
const NOI_VI = new RegExp(`^(\\s*)(?:Nhờ (?:vậy|đó|thế)|Vì (?:thế|vậy)|Do (?:đó|vậy)|Bởi (?:thế|vậy)|Cho nên|Thế nên|Thành ra)${HET_CHU}[,\\s]*`, 'u');
/** Câu nhắc lại thứ vừa nêu ở câu trước ("Sao này…"): câu trước mất thì câu này trỏ vào chỗ trống. */
const NHAC_LAI = new RegExp(`^\\s*(?:Hai |Ba |Cặp |Bộ )?(?:Sao|sao|Cung|cung|Hóa|Hoá|Bộ|Điều|Cái|Chỗ) (?:này|đó|ấy|kia)${HET_CHU}`, 'u');
/** Chữ nối ngược hoặc nối thêm ở đầu câu: câu trước mất thì chữ nối này nối vào chỗ trống ("Nhưng cung này gặp Triệt…"). */
const NOI_CAU = new RegExp(`^(\\s*)(?:Tuy (?:nhiên|vậy|thế)|Dù (?:vậy|thế|sao)|Ngược lại|Bù lại|Đồng thời|Ngoài ra|Hơn nữa|Thêm vào đó|Nhưng|Còn|Và|Song(?! Lộc))${HET_CHU}[,\\s]*`, 'u');

/**
 * Bỏ các câu sai khỏi văn. null = không bỏ được: đụng câu kết luận (câu đầu), đụng câu có lời dặn cẩn thận,
 * hoặc bỏ xong không còn hai câu có căn cứ (CELES-93).
 */
export function boCauSai(van: string, sai: Iterable<number>): string | null {
  const manh = [...tachManh(van)];
  const cau = viTriCau(manh);
  const bo = new Set(sai);
  if (bo.has(cau[0]) || [...bo].some((i) => demChuRao(manh[i]?.text ?? '') > 0)) return null;
  cau.forEach((i, n) => {
    if (n === 0 || bo.has(i) || !bo.has(cau[n - 1])) return;
    const roi = NOI_CAU.test(manh[i].text);
    const chu = roi ? hoaDau(manh[i].text.replace(NOI_CAU, '$1')) : manh[i].text;
    const noi = NOI_VI.test(chu);
    if (!noi && !NHAC_LAI.test(chu)) {
      if (roi) manh[i] = { ...manh[i], text: chu };
      return;
    }
    if (!demChuRao(chu)) bo.add(i);
    else if (noi) manh[i] = { ...manh[i], text: hoaDau(chu.replace(NOI_VI, '$1')) };
    else bo.add(cau[0]); // không gỡ được mà cũng không được bỏ: để người gọi viết lại
  });
  const con = cau.filter((i) => !bo.has(i));
  const coCanCu = con.filter((i) => i === cau[0] || quetTen(manh[i].text).length > 0);
  if (bo.has(cau[0]) || con.length < 2 || coCanCu.length < 2) return null;
  return donVanSauKhiBo(rapManh(manh.map((m, i) => (bo.has(i) ? { ...m, text: '' } : m)))).replace(/\n[ \t]+/gu, '\n');
}

/** Bỏ câu sai và ý ẩn sai sau khi đã thử sửa. null = phải viết lại cả bài. */
export function boPhanSai(ban: BanNhap, pl: PhanLoaiLoi): { ban: BanNhap; bo: number } | null {
  if (pl.caBai.length || pl.y.has(0)) return null;
  const answer = pl.cau.size ? boCauSai(ban.answer, pl.cau.keys()) : ban.answer;
  const claims = ban.claims.filter((_, i) => !pl.y.has(i));
  if (answer === null || !(ban.outOfScope || claims.some((c) => c.evidenceIds.length))) return null;
  return { ban: { ...ban, answer, claims }, bo: pl.cau.size + pl.y.size };
}

/**
 * Bản trả tạm khi không viết lại được (hết giờ, lỗi mạng, viết lại vẫn hỏng): phần người hỏi đọc đã sạch, chỉ ý ẩn
 * chính còn sai, nên lấy chính câu kết luận đã kiểm làm ý ẩn ấy. null = không có gì trả được.
 */
export function banDuPhong(ban: BanNhap, pl: PhanLoaiLoi): BanNhap | null {
  if (pl.caBai.length || !pl.y.has(0)) return null;
  const answer = pl.cau.size ? boCauSai(ban.answer, pl.cau.keys()) : ban.answer;
  if (!answer) return null;
  const manh = tachManh(answer);
  const dau = manh[viTriCau(manh)[0]].text.trim().slice(0, CLAIM_TOI_DA);
  return { ...ban, answer, claims: ban.claims.flatMap((c, i) => (i === 0 ? [{ ...c, claim: dau }] : pl.y.has(i) ? [] : [c])) };
}
