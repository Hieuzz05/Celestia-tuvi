/**
 * ĐO A/B MÙ cho ô Hỏi Celes — CELES-99 (phương án ở D:\Celestia\CELES-99-phuong-an.md, mục 4.3).
 *
 * Phần THUẦN của phép đo: bộ câu, vòng gọi (model do nơi gọi tiêm vào), tệp chấm mù, đọc phiếu,
 * đếm phiếu và các luật nhận máy tự chấm được. Tệp này không đọc khoá, không gọi mạng, không đọc
 * biến môi trường:
 *   - `eval-mu-focused.ts --ab` tiêm model thật (chủ dự án chạy, tốn tiền);
 *   - `test-focused.ts` tiêm model giả để kiểm vòng gọi, tệp chấm và phép đếm, không tốn tiền;
 *   - `dem-phieu-ab.ts` đếm phiếu sau khi chấm xong.
 *
 * Bộ câu thuộc bộ mù: không tệp `lib/` nào được import tệp này hay chép câu của nó (guard ở
 * `test-focused.ts`). Prompt chỉnh theo đúng câu đo thì phép đo hết nghĩa.
 */
import type { DuKienLaSo } from '../lib/rag/boi-canh-la-so';
import { goiCoPhucDuc, quetTen } from '../lib/rag/focused/quet-ten';
import type { ThongTinSinh } from '../lib/tuvi/ansao';

/** A = lời dặn đang chạy, B = lời dặn gọn (cờ `CELES_CHAT_GON=1`). */
export type Ban = 'A' | 'B';

/** 12 câu, mỗi câu chạy trên mọi lá, mỗi lá hai bản. Câu 6 hỏi tiếp câu 1 trong cùng một cuộc chat. */
export const CAU_AB = [
  'Năm 2027 của tôi thế nào?',
  'Năm nay chuyện tình cảm của tôi có tiến triển gì không?',
  'Tháng này công việc của tôi có gì cần để ý không?',
  'Tôi là người thế nào, điểm mạnh điểm yếu ra sao?',
  'Tôi có nên nghỉ việc để đi học thạc sĩ không?',
  'Vì sao bạn nói vậy?',
  'Năm sau tiền bạc của tôi có khá lên không?',
  'Sức khoẻ của tôi năm nay cần lưu ý gì?',
  'Tôi với bố mẹ hay bất đồng, chuyện này có cải thiện được không?',
  'Tháng sau tôi có nên đổi chỗ làm không?',
  'Đại vận tôi đang đi có thuận không?',
  'Với tính cách của tôi, nên chọn hướng nghề nào cho lâu dài?',
];
/** Chỉ số (từ 0) của câu "vì sao" và của câu nó hỏi tiếp */
export const CAU_GOC_VI_SAO = 0;
export const CAU_VI_SAO = 5;

export const TEP_MU = 'CELES-99-cham-mu.md';
export const TEP_DAP_AN = 'CELES-99-ab-dap-an.json';
export const LENH_DEM = 'npx tsx scripts/dem-phieu-ab.ts';

/* ------------------------------------------------------------ tiện ích */

/** Bộ sinh số giả ngẫu nhiên có hạt: cùng hạt thì cùng thứ tự xáo. */
export function mulberry32(hat: number): () => number {
  let a = hat >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `--la-them ngày/tháng/năm/giờ/nam|nu` (dương lịch, giờ 0–23). Sai dạng thì null. */
export function docLaThem(s: string): ThongTinSinh | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})\/(\d{1,2})\/(nam|nu)$/.exec(s.trim());
  if (!m) return null;
  const [ngay, thang, nam, gio] = [m[1], m[2], m[3], m[4]].map(Number);
  const d = new Date(nam, thang - 1, ngay);
  if (d.getFullYear() !== nam || d.getMonth() !== thang - 1 || d.getDate() !== ngay) return null;
  if (gio > 23 || nam < 1900 || nam > 2100) return null;
  return { ngay, thang, nam, gio, gioiTinh: m[5] === 'nam' ? 'nam' : 'nu' };
}

const tachCau = (van: string) => van.split(/(?<=[.!?…])\s+|\n+/u).filter((s) => /\p{L}/u.test(s));
export const demCau = (van: string) => tachCau(van).length;
export const demDoan = (van: string) => van.split(/\n\s*\n/).filter((s) => s.trim()).length;
/** Tên sao, hoá, tên ghép, Tuần Triệt trong từng câu (không tính tên cung), cộng cả bài. */
export const demTenSao = (van: string, phucDucLaSao: boolean) =>
  tachCau(van).reduce((s, c) => s + quetTen(c, phucDucLaSao).filter((t) => t.loai !== 'cung').length, 0);

const tenLoi = (e: unknown) => (e instanceof Error ? `${e.name}: ${e.message}` : String(e)).slice(0, 200);
const pad2 = (n: number) => String(n).padStart(2, '0');
const phanTram = (x: number) => `${(x * 100).toFixed(0)}%`;

/* ------------------------------------------------------------ vòng gọi */

export interface LuotGoiAB {
  ban: Ban;
  la: string;
  /** Từ 1 */
  cauSo: number;
  cauHoi: string;
  lichSu: { vaiTro: 'nguoi-dung' | 'tro-ly'; noiDung: string }[];
  luotTruoc?: unknown;
  /** Cùng một giá trị cho mọi lượt của một lá: phiếu lượt trước kiểm đúng lá, đúng người */
  chartHashLaSo: string;
  nguoiDung: string;
}

/** Phần kết quả của đường Focused mà phép đo đọc (kết quả thật gán vừa kiểu này). */
export interface KetQuaAB {
  van: string;
  provider: string;
  goi: { duKien: readonly DuKienLaSo[] };
  meta?: unknown;
  vetPreview?: {
    lan: readonly unknown[];
    lyDoVietLai?: readonly string[];
    loiDan?: 'gon' | 'moi';
    hieu: { giaiThichLuotTruoc: boolean };
    luotTruocBo?: string;
  };
}

export interface BaiAB {
  la: string;
  cauSo: number;
  ban: Ban;
  /** Trong cặp, bản này được gọi trước (1) hay sau (2) */
  thuTu: 1 | 2;
  van: string;
  ms: number;
  /** Lượt không có câu trả lời (lỗi model, hoặc ném lỗi) */
  loi502: boolean;
  /** Lượt ném lỗi: tên + lời lỗi, đã cắt ngắn */
  nem?: string;
  vietLai: boolean;
  /** Mã lỗi của lần viết đầu (vì sao phải viết lại) */
  lyDoVietLai: string[];
  /** Lời dặn thật sự đã chạy; không có vết thì bỏ trống (không kết luận được) */
  loiDan?: 'gon' | 'moi' | null;
  soTen: number;
  soCau: number;
  soDoan: number;
  soKyTu: number;
  /** Chỉ câu "vì sao": máy có nhận đây là câu hỏi tiếp kết luận lượt trước không */
  noiTiep?: boolean;
  luotTruocBo?: string;
}

export interface TuyChonChayAB {
  /** Nhãn lá, theo thứ tự chạy */
  la: readonly string[];
  cau?: readonly string[];
  rng: () => number;
  /** Bật hoặc tắt công tắc của bản, gọi ngay trước MỖI lượt */
  datBan: (b: Ban) => void;
  goi: (l: LuotGoiAB) => Promise<KetQuaAB>;
  /** Lỗi này thì dừng cả phép đo, giữ phần đã có (vượt trần tiền) */
  laDungSom?: (e: unknown) => boolean;
  baoTienDo?: (dong: string) => void;
  gio?: () => number;
}

export interface KetQuaChayAB {
  bai: BaiAB[];
  /** null = chạy hết; khác null = dừng ở đâu, vì sao */
  dungTai: string | null;
  /** Dữ kiện lá số đã đưa model, gộp theo lá, bỏ trùng: phụ lục cho người chấm chuyên môn */
  duKienTheoLa: Record<string, string[]>;
}

/** Ném lỗi liền chừng này lượt thì dừng: lỗi cấu hình, chạy tiếp chỉ tốn thời gian */
const NEM_LIEN_TOI_DA = 3;

export async function chayAB(o: TuyChonChayAB): Promise<KetQuaChayAB> {
  const cau = o.cau ?? CAU_AB;
  const gio = o.gio ?? Date.now;
  const bai: BaiAB[] = [];
  const duKien = new Map<string, Set<string>>();
  let nemLien = 0;
  let dungTai: string | null = null;

  ngoai: for (const la of o.la) {
    // Câu 1 của từng bản trên lá này: câu "vì sao" của bản nào nối tiếp đúng bài của bản đó.
    const goc: Partial<Record<Ban, { van: string; meta?: unknown }>> = {};
    const tapDk = duKien.get(la) ?? new Set<string>();
    duKien.set(la, tapDk);
    for (let i = 0; i < cau.length; i++) {
      const thuTu: Ban[] = o.rng() < 0.5 ? ['A', 'B'] : ['B', 'A'];
      for (const [k, ban] of thuTu.entries()) {
        const truoc = i === CAU_VI_SAO ? goc[ban] : undefined;
        const noi = !!truoc?.van;
        const luot: LuotGoiAB = {
          ban,
          la,
          cauSo: i + 1,
          cauHoi: cau[i],
          lichSu: noi
            ? [
                { vaiTro: 'nguoi-dung', noiDung: cau[CAU_GOC_VI_SAO] },
                { vaiTro: 'tro-ly', noiDung: truoc.van },
              ]
            : [],
          ...(noi && truoc.meta !== undefined ? { luotTruoc: truoc.meta } : {}),
          chartHashLaSo: `ab-${la}`,
          nguoiDung: 'eval-ab',
        };
        const nen = { la, cauSo: i + 1, ban, thuTu: (k + 1) as 1 | 2, lyDoVietLai: [], soTen: 0, soCau: 0, soDoan: 0, soKyTu: 0 };
        o.datBan(ban);
        const t = gio();
        let kq: KetQuaAB;
        try {
          kq = await o.goi(luot);
          nemLien = 0;
        } catch (e) {
          if (o.laDungSom?.(e)) {
            dungTai = `${la} · câu ${i + 1}: ${tenLoi(e)}`;
            break ngoai;
          }
          nemLien++;
          bai.push({ ...nen, van: '', ms: gio() - t, loi502: true, vietLai: false, nem: tenLoi(e), ...(i === CAU_VI_SAO ? { noiTiep: false } : {}) });
          o.baoTienDo?.(`${la} câu ${pad2(i + 1)} (${k + 1}/2): NÉM LỖI ${tenLoi(e)}`);
          if (nemLien >= NEM_LIEN_TOI_DA) {
            dungTai = `${NEM_LIEN_TOI_DA} lượt liền ném lỗi, lỗi cuối: ${tenLoi(e)}`;
            break ngoai;
          }
          continue;
        }
        const ms = gio() - t;
        const van = kq.van ?? '';
        const vp = kq.vetPreview;
        for (const d of kq.goi.duKien) tapDk.add(d.noiDung);
        const b: BaiAB = {
          ...nen,
          van,
          ms,
          loi502: kq.provider !== 'ma' && !van,
          vietLai: (vp?.lan.length ?? 0) > 1,
          lyDoVietLai: [...(vp?.lyDoVietLai ?? [])],
          ...(vp ? { loiDan: vp.loiDan ?? null } : {}),
          soTen: van ? demTenSao(van, goiCoPhucDuc(kq.goi.duKien)) : 0,
          soCau: demCau(van),
          soDoan: demDoan(van),
          soKyTu: van.length,
          ...(i === CAU_VI_SAO ? { noiTiep: !!vp?.hieu.giaiThichLuotTruoc, ...(vp?.luotTruocBo ? { luotTruocBo: vp.luotTruocBo } : {}) } : {}),
        };
        bai.push(b);
        if (i === CAU_GOC_VI_SAO) goc[ban] = { van, meta: kq.meta };
        // Không in bản nào: người chấm có thể đang nhìn màn hình.
        o.baoTienDo?.(`${la} câu ${pad2(i + 1)} (${k + 1}/2): ${van ? `${van.length} ký tự` : 'RỖNG'}${b.vietLai ? ' · viết lại' : ''} · ${ms} ms`);
      }
    }
  }
  return { bai, dungTai, duKienTheoLa: Object.fromEntries([...duKien].map(([la, s]) => [la, [...s]])) };
}

/** Bản B phải chạy lời dặn gọn, bản A không. Lệch là công tắc không ăn: phép đo vô nghĩa. */
export function kiemCauHinh(bai: readonly BaiAB[]): string[] {
  const ra: string[] = [];
  for (const b of bai) {
    if (b.loiDan === undefined) continue;
    if (b.ban === 'B' && b.loiDan !== 'gon') ra.push(`${b.la} câu ${b.cauSo}: bản B không chạy lời dặn gọn`);
    if (b.ban === 'A' && b.loiDan === 'gon') ra.push(`${b.la} câu ${b.cauSo}: bản A lại chạy lời dặn gọn`);
  }
  return ra;
}

/** Câu "vì sao" không nối được kết luận lượt trước: cặp đó không đo được việc giải thích. */
export const viSaoKhongNoi = (bai: readonly BaiAB[]) =>
  bai.filter((b) => b.cauSo === CAU_VI_SAO + 1 && b.noiTiep === false).map((b) => `${b.la} bản ${b.ban}${b.luotTruocBo ? ` (lượt trước bị bỏ: ${b.luotTruocBo})` : ''}`);

/* ------------------------------------------------------------ số máy đếm */

export interface TongBan {
  soLuot: number;
  so502: number;
  soVietLai: number;
  tiLeVietLai: number;
  maVietLai: Record<string, number>;
  tenMoiCau: number;
  doanTB: number;
  kyTuTB: number;
  p50: number;
  p95: number;
}

export function tongBan(bai: readonly BaiAB[], ban: Ban): TongBan {
  const b = bai.filter((x) => x.ban === ban);
  const co = b.filter((x) => x.van);
  const ms = b.map((x) => x.ms).sort((x, y) => x - y);
  const p = (q: number) => (ms.length ? ms[Math.min(ms.length - 1, Math.floor(ms.length * q))] : 0);
  const ma: Record<string, number> = {};
  for (const x of b) for (const m of x.lyDoVietLai) ma[m] = (ma[m] ?? 0) + 1;
  const cong = (f: (x: BaiAB) => number) => co.reduce((s, x) => s + f(x), 0);
  const soVietLai = b.filter((x) => x.vietLai).length;
  return {
    soLuot: b.length,
    so502: b.filter((x) => x.loi502).length,
    soVietLai,
    tiLeVietLai: b.length ? soVietLai / b.length : 0,
    maVietLai: ma,
    tenMoiCau: cong((x) => x.soCau) ? cong((x) => x.soTen) / cong((x) => x.soCau) : 0,
    doanTB: co.length ? cong((x) => x.soDoan) / co.length : 0,
    kyTuTB: co.length ? cong((x) => x.soKyTu) / co.length : 0,
    p50: p(0.5),
    p95: p(0.95),
  };
}

export interface KetLuanLuat {
  /** null = chưa đủ dữ liệu để kết luận */
  dat: boolean | null;
  chiTiet: string;
}

/** Luật nhận 4 (viết lại) và 5 (lỗi, tốc độ): máy tự chấm. Luật 1–3 cần người chấm. */
export function luatMay(bai: readonly BaiAB[]): { luat4: KetLuanLuat; luat5: KetLuanLuat } {
  const a = tongBan(bai, 'A');
  const b = tongBan(bai, 'B');
  const du = a.soLuot > 0 && a.soLuot === b.soLuot;
  return {
    luat4: {
      dat: du ? b.tiLeVietLai <= a.tiLeVietLai + 0.1 + 1e-9 : null,
      chiTiet: `phải viết lại: A ${phanTram(a.tiLeVietLai)}, B ${phanTram(b.tiLeVietLai)} (B được cao hơn A tối đa 10 điểm %)`,
    },
    luat5: {
      dat: du ? b.so502 <= a.so502 && b.p95 <= a.p95 + 5000 : null,
      chiTiet: `lượt báo lỗi: A ${a.so502}, B ${b.so502}; p95: A ${a.p95} ms, B ${b.p95} ms (B không thêm lỗi, chậm hơn tối đa 5 giây)`,
    },
  };
}

export function bangMay(bai: readonly BaiAB[]): string[] {
  const a = tongBan(bai, 'A');
  const b = tongBan(bai, 'B');
  const dong = (ten: string, x: string, y: string) => `${ten.padEnd(28)} ${x.padStart(16)} ${y.padStart(16)}`;
  const ma = (m: Record<string, number>) =>
    Object.entries(m)
      .sort((x, y) => y[1] - x[1])
      .map(([k, v]) => `${k}×${v}`)
      .join(', ') || '(không)';
  return [
    dong('', 'A (đang chạy)', 'B (gọn)'),
    dong('Số lượt', String(a.soLuot), String(b.soLuot)),
    dong('Lượt báo lỗi', String(a.so502), String(b.so502)),
    dong('Phải viết lại', `${a.soVietLai} (${phanTram(a.tiLeVietLai)})`, `${b.soVietLai} (${phanTram(b.tiLeVietLai)})`),
    dong('Tên sao mỗi câu', a.tenMoiCau.toFixed(2), b.tenMoiCau.toFixed(2)),
    dong('Số đoạn mỗi bài', a.doanTB.toFixed(1), b.doanTB.toFixed(1)),
    dong('Độ dài mỗi bài (ký tự)', String(Math.round(a.kyTuTB)), String(Math.round(b.kyTuTB))),
    dong('Thời gian p50 / p95 (ms)', `${a.p50} / ${a.p95}`, `${b.p50} / ${b.p95}`),
    `Lý do phải viết lại, A: ${ma(a.maVietLai)}`,
    `Lý do phải viết lại, B: ${ma(b.maVietLai)}`,
  ];
}

/* ------------------------------------------------------------ tệp chấm mù */

export interface CapMu {
  so: number;
  la: string;
  cauSo: number;
  bai1: Ban;
  bai2: Ban;
}

export interface TuyChonFileMu {
  bai: readonly BaiAB[];
  cau?: readonly string[];
  /** Nhãn lá hiện trong tệp ("Lá 1"…): không ghi ngày sinh */
  nhanLa: Record<string, string>;
  rng: () => number;
  duKienTheoLa?: Record<string, readonly string[]>;
}

/** Gộp đoạn thành một khối: cách chia đoạn không được làm lộ bản (phương án 4.3). */
const gopKhoi = (van: string) => van.replace(/\s*\n+\s*/g, ' ').trim();

export function vietFileMu(o: TuyChonFileMu): { md: string; cap: CapMu[]; boCap: { la: string; cauSo: number }[] } {
  const cau = o.cau ?? CAU_AB;
  const cap: CapMu[] = [];
  const boCap: { la: string; cauSo: number }[] = [];
  const khoi: string[] = [];
  const goc = new Map<string, { so: number; bai1: Ban }>();
  for (const la of [...new Set(o.bai.map((b) => b.la))]) {
    for (let n = 1; n <= cau.length; n++) {
      const tim = (ban: Ban) => o.bai.find((b) => b.la === la && b.cauSo === n && b.ban === ban);
      const theo = { A: tim('A'), B: tim('B') };
      if (!theo.A?.van || !theo.B?.van) {
        if (theo.A || theo.B) boCap.push({ la, cauSo: n });
        continue;
      }
      // Câu "vì sao" giữ đúng vị trí của câu nó hỏi tiếp: Bài 1 nối tiếp Bài 1. Cặp câu gốc đã bỏ
      // thì bỏ theo: hai bên không cùng nối tiếp một thứ, so không công bằng.
      const laViSao = n === CAU_VI_SAO + 1;
      const g = laViSao ? goc.get(la) : undefined;
      if (laViSao && !g) {
        boCap.push({ la, cauSo: n });
        continue;
      }
      const bai1: Ban = g ? g.bai1 : o.rng() < 0.5 ? 'A' : 'B';
      const bai2: Ban = bai1 === 'A' ? 'B' : 'A';
      const so = cap.length + 1;
      cap.push({ so, la, cauSo: n, bai1, bai2 });
      if (n === CAU_GOC_VI_SAO + 1) goc.set(la, { so, bai1 });
      khoi.push(
        [
          `### Cặp ${pad2(so)} · ${o.nhanLa[la] ?? la}`,
          '',
          `**Câu hỏi:** ${cau[n - 1]}`,
          ...(g ? ['', `_Câu hỏi tiếp sau Cặp ${pad2(g.so)}: Bài 1 ở đây nối tiếp Bài 1 của cặp đó, Bài 2 nối tiếp Bài 2._`] : []),
          '',
          `**Bài 1.** ${gopKhoi(theo[bai1]!.van)}`,
          '',
          `**Bài 2.** ${gopKhoi(theo[bai2]!.van)}`,
          '',
          'Chọn (đánh x vào MỘT ô): [ ] 1   [ ] 2   [ ] ngang',
          '',
          'Ghi chú (tuỳ):',
          '',
        ].join('\n')
      );
    }
  }
  const dsLa = [...new Set(o.bai.map((b) => b.la))];
  const dau = [
    '# Chấm mù: ô Hỏi Celes (CELES-99)',
    '',
    `${cap.length} cặp. Mỗi cặp là hai câu trả lời cho CÙNG một câu hỏi trên CÙNG một lá số. Tệp không ghi bài nào thuộc bản nào, thứ tự trong cặp đã xáo.`,
    '',
    'Cách chấm:',
    '- Đọc hai bài, đánh x vào MỘT ô: bài đọc tự nhiên hơn, hoặc "ngang" khi không chọn được. Ví dụ: `[x] 2`.',
    '- Chỉ chấm bài nào đọc tự nhiên hơn. Chuyện đúng hay sai về Tử Vi được chấm riêng ở bước sau, không cần chấm ở đây.',
    '- Mỗi bài đã được gộp thành một khối chữ (bỏ xuống dòng), để cách chia đoạn không làm lộ bản.',
    `- Đừng mở tệp \`${TEP_DAP_AN}\` trước khi chấm xong.`,
    `- Chấm xong, chạy: \`${LENH_DEM}\``,
    '',
    `Lá số: ${dsLa.map((la) => o.nhanLa[la] ?? la).join('; ')}.`,
    ...(boCap.length
      ? ['', `${boCap.length} cặp không đưa vào vì thiếu câu trả lời ở một bên (câu hỏi tiếp của cặp đã bỏ cũng bỏ theo). Lượt lỗi đã tính ở luật lỗi và tốc độ.`]
      : []),
    '',
    '---',
    '',
  ];
  const phuLuc = o.duKienTheoLa
    ? [
        '---',
        '',
        '## Phụ lục: dữ kiện lá số đã đưa cho Celes',
        '',
        'Cho người chấm chuyên môn đối chiếu; anh/chị không cần đọc phần này.',
        '',
        ...dsLa.flatMap((la) => [`### ${o.nhanLa[la] ?? la}`, '', ...(o.duKienTheoLa?.[la] ?? []).map((d) => `- ${d}`), '']),
      ]
    : [];
  return { md: [...dau, ...khoi, ...phuLuc].join('\n'), cap, boCap };
}

/* ------------------------------------------------------------ phiếu */

export type Phieu = '1' | '2' | 'ngang' | 'thieu' | 'nhieu';

/** Đọc ô đã đánh x của từng cặp. Không đánh ô nào = 'thieu'; đánh hơn một ô = 'nhieu'. */
export function docPhieu(md: string): Map<number, Phieu> {
  const ra = new Map<number, Phieu>();
  const phan = md.split(/^### Cặp (\d+)/mu);
  for (let i = 1; i + 1 < phan.length; i += 2) {
    const dong = phan[i + 1].split('\n').find((d) => d.trimStart().startsWith('Chọn'));
    const chon = dong ? [...dong.matchAll(/\[\s*[xX✓✔]\s*\]\s*(1|2|ngang)/gu)].map((m) => m[1]) : [];
    ra.set(Number(phan[i]), chon.length === 1 ? (chon[0] as '1' | '2' | 'ngang') : chon.length ? 'nhieu' : 'thieu');
  }
  return ra;
}

/**
 * Số cặp B phải thắng trong `n` cặp có thắng thua, để khả năng "hai bản như nhau mà B vẫn đạt"
 * dưới 5% (nhị thức một phía, p = 1/2). Dưới 20 cặp thì chưa kết luận (null).
 */
export function nguongThang(n: number): number | null {
  if (n < 20) return null;
  const c: number[] = [1];
  for (let i = 1; i <= n; i++) c[i] = (c[i - 1] * (n - i + 1)) / i;
  const tong = 2 ** n;
  let duoi = 0;
  for (let k = n; k >= 0; k--) {
    duoi += c[k];
    if (duoi / tong >= 0.05) return k + 1;
  }
  return null;
}

export interface KetQuaPhieu {
  bThang: number;
  aThang: number;
  ngang: number;
  chuaCham: number[];
  chamNhieu: number[];
  coThangThua: number;
  can: number | null;
  ketLuan: 'dat' | 'truot' | 'chua-ket-luan' | 'chua-cham-xong';
}

export function demPhieu(phieu: ReadonlyMap<number, Phieu>, cap: readonly CapMu[]): KetQuaPhieu {
  let bThang = 0;
  let aThang = 0;
  let ngang = 0;
  const chuaCham: number[] = [];
  const chamNhieu: number[] = [];
  for (const c of cap) {
    const p = phieu.get(c.so);
    if (!p || p === 'thieu') chuaCham.push(c.so);
    else if (p === 'nhieu') chamNhieu.push(c.so);
    else if (p === 'ngang') ngang++;
    else if ((p === '1' ? c.bai1 : c.bai2) === 'B') bThang++;
    else aThang++;
  }
  const coThangThua = bThang + aThang;
  const can = nguongThang(coThangThua);
  const ketLuan = chuaCham.length || chamNhieu.length ? 'chua-cham-xong' : can === null ? 'chua-ket-luan' : bThang >= can ? 'dat' : 'truot';
  return { bThang, aThang, ngang, chuaCham, chamNhieu, coThangThua, can, ketLuan };
}
