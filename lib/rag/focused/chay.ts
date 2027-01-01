/**
 * CHẠY MỘT LƯỢT MODEL — đường Focused (CEL-186 Answer Contract v2, spec 5.3; CELES-102 bước f, CELES-93).
 *
 * gọi model → đọc `BanNhap` → mã tự sửa lỗi chữ → còn câu sai dữ kiện thì gọi sửa RIÊNG các câu ấy, một lần →
 * vẫn sai thì bỏ riêng câu đó. Chỉ khi sai cả bài (thiếu căn cứ, ngược hướng, thiếu tháng được hỏi) mới viết
 * lại toàn bài, đúng một lần. Vẫn hỏng thì `van: ''`: route trả 502 và hoàn lượt. Không văn dự phòng của mã.
 *
 * Lỗi TỪ NGỮ (chữ cấm, nói quá chắc, lộ nguồn) KHÔNG BAO GIỜ làm mất câu trả lời (chủ dự án quyết 21/11/2026,
 * CELES-95) và không tốn thêm lần gọi nào: mã tự sửa, sót thì trả bài và ghi vết.
 *
 * Không nuốt `VuotNganSachError`: script eval cần nó nổi lên để dừng cả bộ (15 S3).
 * Cả lượt có MỘT hạn chót, nhiều nhất ba lần gọi (viết, sửa câu, viết lại); thường chỉ một.
 */

import { goiVoiFallback } from '@/lib/ai/fallback';
import { VuotNganSachError } from '@/lib/ai/ngan-sach-thu';
import { datMienTruTamLy } from '../an-toan';
import { cacChuLopHan, cacLoiHoaLopHan, ghiLopHoa, khuonLoiHoa, suaLopHoa, type BangHoaLoi } from '../kiem-lop-han';
import { boMarkdown } from '../sua-chua';
import { docBanNhap, type BanNhap, type LoiCung, type MaLoiCung } from './hop-dong';
import { chonChip, type NguCanhKiem } from './kiem';
import { dungPromptFocused, khoiChoSuaCau, type DauVaoPromptFocused } from './prompt';
import {
  CHI_DEM, apDungSua, banDuPhong, boPhanSai, dungPromptSuaCau, phanLoaiLoi, sachBangMa, sachRoi, type PhanLoaiLoi,
} from './sua-ban';
import type { LanGoiVet } from './vet';

/** Cùng ngân sách token với đường STANDARD — token suy nghĩ trừ vào đây (tra-loi.ts) */
const MAX_TOKENS = 6000;
/** Lượt sửa câu chỉ trả vài câu ngắn; phần còn lại là token suy nghĩ. */
const MAX_TOKENS_SUA_CAU = 2500;
/** Trần của route là 60 giây; chừa 10 giây cho phần còn lại, như `goiVoiFallback` mặc định */
export const HAN_CHOT_LUOT_MS = 50_000;
/** Còn ít hơn chừng này thì không viết lại: chắc chắn không kịp xong. */
const TOI_THIEU_VIET_LAI_MS = 8_000;
/** Còn ít hơn chừng này thì không gọi sửa câu, bỏ luôn câu sai nếu bỏ được. */
const TOI_THIEU_SUA_CAU_MS = 4_000;

/**
 * Ghi lớp cho hoá model viết thiếu lớp ("Hóa Kỵ vào Liêm Trinh" → "lưu Hóa Kỵ vào Liêm Trinh") TRƯỚC khi
 * kiểm, như đường STANDARD đã làm (tra-loi.ts). Chỉ ghi khi hoá + sao (+ cung) khớp đúng MỘT lớp trong
 * bảng; không khớp thì để nguyên cho bộ kiểm chặn. Văn người dùng đọc là văn đã ghi lớp (CELES-111).
 * Lớp viết ra mà nhầm thì `suaLopHoa` ghi lại theo bảng (CELES-102).
 */
export function ghiLopBan(ban: BanNhap, bang?: BangHoaLoi): BanNhap {
  if (!bang) return ban;
  const ghi = (s: string) => suaLopHoa(ghiLopHoa(s, bang), bang);
  return { ...ban, answer: ghi(ban.answer), claims: ban.claims.map((c) => ({ ...c, claim: ghi(c.claim) })) };
}

export interface VetFocused {
  /** Số lần gọi model: 1 là bình thường, nhiều nhất 3 (viết, sửa câu, viết lại) */
  lanGoi: number;
  /** Mã lỗi khiến phải viết lại cả bài (nối bằng dấu phẩy); null = không viết lại */
  thuLai: string | null;
  /** Lỗi tầng A ∪ B của bản cuối (rỗng = sạch). Văn khác rỗng mà còn lỗi = chỉ lỗi từ ngữ (CELES-95). */
  loi: LoiCung[];
  /** CELES-120: model hỏng hoặc kể sai dữ kiện hai lần, bài trả ra là bài mã ghép từ kho chuyện */
  ghepSan?: true;
  /** Lỗi trong sổ lỗi cũ (`lib/rag/so-loi.ts`) mà bản gửi đi vẫn mắc: chỉ mã, để đo lỗi nào còn hay gặp */
  loiCu?: string[];
  /** Mã lỗi đã được mã tự sửa, không gọi model (lỗi chữ, mã căn cứ lạ) */
  suaMa?: MaLoiCung[];
  /** Sửa riêng câu sai: số câu và ý ẩn sai, số được nhận bản sửa, số phải bỏ */
  suaCau?: { ms: number; soCau: number; nhan: number; bo: number };
  /** CELES-95: bài vẫn trả dù còn lỗi từ ngữ — mã lỗi còn lại, để đo tỉ lệ lọt */
  traKemLoiChu?: MaLoiCung[];
  /** Cụm chữ cấm còn trong bản cuối (chữ của danh sách cố định, không phải câu người dùng) */
  chuBat?: string[];
  /** CELES-111: khuôn câu hoá sai ở bản gần nhất có lỗi hoá (sao/cung/năm thành chỗ trống, chữ ngoài bộ từ cố định thành "…") */
  dangHoa?: string[];
  /** Điểm tầng C của bản cuối — chỉ đo, không viết lại (CEL-191 §7) */
  diemC: { ma: MaLoiCung; dem: number }[];
  /** Từng lần gọi model: thời gian, token, mã lỗi (vết Preview, spec 5.4) */
  lan: LanGoiVet[];
  /** Đầu vào prompt của lượt (tham chiếu, không chép) — chỉ cho bộ đo dựng lại chữ model thấy (oracle tên) */
  dauVaoPrompt?: DauVaoPromptFocused;
}

export interface KetQuaChayFocused {
  /** Rỗng = hỏng, route trả 502 và hoàn lượt */
  van: string;
  chip: string[];
  /** Bản nháp đã qua validator — null khi hỏng */
  banNhap: BanNhap | null;
  provider: string;
  model: string;
  doTreMs: number;
  vet: VetFocused;
}

const chiMa = (loi: readonly LoiCung[]) => loi.map(({ ma }) => ({ ma }));

export async function chayFocused(v: {
  prompt: DauVaoPromptFocused;
  ctx: NguCanhKiem;
  batDau?: number;
  /** Chỉ test tiêm vào (ca "sai câu → sửa → bỏ", "viết lại → 502"); sản phẩm dùng mặc định. */
  goi?: typeof goiVoiFallback;
}): Promise<KetQuaChayFocused> {
  const { ctx } = v;
  const goi = v.goi ?? goiVoiFallback;
  const batDau = v.batDau ?? Date.now();
  const conLai = () => batDau + HAN_CHOT_LUOT_MS - Date.now();
  const vet: VetFocused = { lanGoi: 0, thuLai: null, loi: [], diemC: [], lan: [], dauVaoPrompt: v.prompt };
  const suaMa = new Set<MaLoiCung>();

  const goiModel = async (viec: LanGoiVet['viec'], req: { system: string; user: string; maxTokens: number }) => {
    const hanMs = Math.max(conLai(), 1);
    vet.lanGoi += 1;
    const t0 = Date.now();
    const kq = await goi({ ...req, viec: viec === 'viet' ? 'hoi-dap' : `hoi-dap-${viec}`, hanMs }, undefined, hanMs);
    const lan: LanGoiVet = { stt: vet.lan.length + 1, viec, ms: Date.now() - t0, tokVao: kq.tokensIn, tokRa: kq.tokensOut, loi: [] };
    vet.lan.push(lan);
    return { kq, lan };
  };

  /** Gọi sửa đúng các câu sai, một lần cho cả lượt. Lỗi mạng ở đây không làm mất bài đang có. */
  const suaCau = async (ban: BanNhap, pl: PhanLoaiLoi): Promise<{ ban: BanNhap; pl: PhanLoaiLoi }> => {
    const ghi = { ms: 0, soCau: new Set([...pl.cau.keys(), ...pl.mem.keys()]).size + pl.y.size, nhan: 0, bo: 0 };
    vet.suaCau = ghi;
    const t0 = Date.now();
    try {
      const prompt = dungPromptSuaCau({ ban, pl, khoi: khoiChoSuaCau(v.prompt), cauHoi: v.prompt.cauHoiGoc });
      const { kq, lan } = await goiModel('sua-cau', { ...prompt, maxTokens: MAX_TOKENS_SUA_CAU });
      const sua = apDungSua(ban, pl, kq.text, ctx);
      const sau = phanLoaiLoi(sua.ban, ctx);
      lan.loi = chiMa(sau.tatCa);
      // Câu sửa làm hỏng cả bài (mất câu duy nhất nói về tháng được hỏi…): bỏ bản sửa.
      if (sau.caBai.length) return { ban, pl };
      ghi.nhan = sua.nhan;
      return { ban: sua.ban, pl: sau };
    } catch (e) {
      if (e instanceof VuotNganSachError) throw e;
      return { ban, pl };
    } finally {
      ghi.ms = Date.now() - t0;
    }
  };

  let provider = '';
  let model = '';
  let ban: BanNhap | null = null;
  let duPhong: BanNhap | null = null;
  let truoc: { answer: string; loi: LoiCung[] } | undefined;

  for (let lan = 0; lan < 2; lan++) {
    if (truoc) {
      if (conLai() < TOI_THIEU_VIET_LAI_MS) break;
      vet.thuLai = truoc.loi.map((l) => l.ma).join(',');
    }
    let viet: Awaited<ReturnType<typeof goiModel>>;
    try {
      viet = await goiModel(truoc ? 'viet-lai' : 'viet', { ...dungPromptFocused({ ...v.prompt, vietLai: truoc }), maxTokens: MAX_TOKENS });
    } catch (e) {
      if (!duPhong || e instanceof VuotNganSachError) throw e;
      break;
    }
    provider = viet.kq.provider;
    model = viet.kq.model;

    const doc = docBanNhap(viet.kq.text);
    const tho = doc ? ghiLopBan({ ...doc, answer: boMarkdown(doc.answer) }, ctx.bangHoa) : null;
    let pl = phanLoaiLoi(tho, ctx);
    viet.lan.loi = chiMa(pl.tatCa);
    const bang = ctx.bangHoa;
    if (bang && tho && pl.tatCa.some((l) => l.ma === 'HOA_SAI_QUAN_HE')) {
      vet.dangHoa = khuonLoiHoa([...cacLoiHoaLopHan(tho.answer, bang),
        ...tho.claims.flatMap((c) => cacLoiHoaLopHan(c.claim, bang, c.evidenceIds, c.timeRefs))]);
    }

    let nhap = tho;
    if (nhap && (pl.tatCa.length || pl.mem.size)) {
      const sach = sachBangMa(nhap, ctx);
      sach.daSua.forEach((m) => suaMa.add(m));
      nhap = sach.ban;
      pl = phanLoaiLoi(nhap, ctx);
      if (!pl.caBai.length && (!sachRoi(pl) || pl.mem.size)) {
        if (!vet.suaCau && conLai() >= TOI_THIEU_SUA_CAU_MS) ({ ban: nhap, pl } = await suaCau(nhap, pl));
        const cat = sachRoi(pl) ? null : boPhanSai(nhap, pl);
        const sau = cat && phanLoaiLoi(cat.ban, ctx);
        if (cat && sau && sachRoi(sau)) {
          vet.suaCau = { ...(vet.suaCau ?? { ms: 0, soCau: cat.bo, nhan: 0 }), bo: cat.bo };
          nhap = cat.ban;
          pl = sau;
        }
      }
    }
    vet.loi = pl.tatCa;
    vet.diemC = pl.diemC;
    if (nhap && sachRoi(pl)) {
      ban = nhap;
      break;
    }
    const tam = nhap && banDuPhong(nhap, pl);
    if (tam && sachRoi(phanLoaiLoi(tam, ctx))) duPhong = tam;
    truoc = { answer: nhap?.answer ?? '', loi: pl.tatCa.filter((l) => !CHI_DEM.has(l.ma)) };
  }

  if (!ban && duPhong) {
    ban = duPhong;
    const pl = phanLoaiLoi(ban, ctx);
    vet.loi = pl.tatCa;
    vet.diemC = pl.diemC;
  }
  if (ban && vet.loi.length) vet.traKemLoiChu = vet.loi.map((l) => l.ma);
  if (suaMa.size) vet.suaMa = [...suaMa];
  if (ctx.bangHoa) vet.chuBat = cacChuLopHan(ban?.answer ?? truoc?.answer ?? '');

  const doTreMs = Date.now() - batDau;
  if (!ban) return { van: '', chip: [], banNhap: null, provider, model, doTreMs, vet };

  // Câu mã đứng đầu (E, tháng dương, cuối năm, danh tính bạn đời) — commit E/G gỡ dần.
  const vanTho = [ctx.cauMa.join(' '), ban.answer].filter(Boolean).join('\n\n');
  const van =
    ctx.mucAnToan === 'SENSITIVE'
      ? datMienTruTamLy(vanTho)
      : vanTho;
  return { van, chip: chonChip(ban.suggestedQuestions, ctx), banNhap: ban, provider, model, doTreMs, vet };
}
