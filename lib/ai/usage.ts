import { taoSupabaseAdmin } from '@/lib/supabase/admin';
import type { ProviderId, ViecAi } from './types';

/**
 * Hạn mức MIỄN PHÍ ước tính mỗi ngày, dùng để cảnh báo và chủ động bỏ qua model
 * sắp cạn thay vì đợi nhà cung cấp trả 429.
 *
 * Đây là con số ước lượng, không phải hạn mức chính thức — nhà cung cấp đổi
 * chính sách thường xuyên. Đặt hơi thấp còn hơn để tràn.
 */
export const HAN_MUC_NGAY: Record<ProviderId, number | null> = {
  // Đo ngày 18/09/2026: GenerateRequestsPerDayPerProjectPerModel-FreeTier = 20, không phải 250.
  // Ghi sai con so nay la luoi chan han muc khong bao gio kich, moi bai ton mot vong 429 roi moi roi.
  gemini: 20, // free tier với API key
  groq: 900, // ~1000 request/ngày, chừa lại chút biên
  cerebras: 900,
  openrouter: 50, // các model :free giới hạn theo ngày
  openai: null, // trả phí, không chặn theo lượt
  anthropic: null,
};

/** Còn dưới ngần này lượt thì coi như đã cạn, chừa lại cho việc khác */
export const NGUONG_CAN_KIET = 5;

/**
 * Model này đã cạn hạn mức miễn phí hôm nay chưa?
 * Tách thành hàm thuần để kiểm chứng được mà không cần database.
 */
export function daCanHanMuc(provider: string, soLuotDaDung: number): boolean {
  const hanMuc = HAN_MUC_NGAY[provider as ProviderId];
  if (hanMuc === null || hanMuc === undefined) return false;
  return soLuotDaDung >= hanMuc - NGUONG_CAN_KIET;
}

export interface DongSuDung {
  provider: string;
  model: string;
  soRequest: number;
  soLoi: number;
  tokensVao: number;
  tokensRa: number;
}

export type DongSuDungNgay = DongSuDung;

/** Cho lượt thử: lỗi đọc KHÔNG được biến thành "chưa dùng gì". Không gọi trong production thường. */
export async function docSuDungHomNayBatBuoc(): Promise<DongSuDungNgay[]> {
  const supabase = taoSupabaseAdmin();
  if (!supabase) throw new Error('Chưa có sổ dùng để kiểm ngân sách thử.');
  const rows: DongSuDungNgay[] = [];
  // Theo UTC, không theo giờ Việt Nam: cột `ngay` do database tự ghi bằng current_date (UTC)
  const ngay = new Date().toISOString().slice(0, 10);
  for (let tu = 0; ; tu += 1000) {
    const { data, error } = await supabase.from('ai_usage_logs')
      .select('provider, model, so_request, so_loi, tokens_vao, tokens_ra')
      .eq('ngay', ngay).order('provider').order('model').range(tu, tu + 999);
    if (error || !Array.isArray(data)) throw new Error('Không đọc được sổ dùng hôm nay.');
    for (const r of data) {
      if (typeof r.provider !== 'string' || typeof r.model !== 'string' ||
          ![r.so_request, r.so_loi, r.tokens_vao, r.tokens_ra].every((n) => Number.isSafeInteger(n) && n >= 0)) {
        throw new Error('Sổ dùng có số liệu không hợp lệ.');
      }
      rows.push({ provider: r.provider, model: r.model, soRequest: r.so_request, soLoi: r.so_loi, tokensVao: r.tokens_vao, tokensRa: r.tokens_ra });
    }
    if (data.length < 1000) return rows;
  }
}

/** Cho trial: phải biết ghi thành công trước khi xóa dấu chưa quyết toán. */
export async function ghiNhanSuDungBatBuoc(
  provider: string, model: string, tokensVao: number, tokensRa: number, laLoi: boolean,
  them: { dem?: number; nghi?: number } = {},
): Promise<void> {
  const supabase = taoSupabaseAdmin();
  if (!supabase) throw new Error('Không ghi được sổ dùng thử.');
  if (hamV2 !== false) {
    const { error } = await supabase.rpc('ghi_nhan_su_dung_v2', {
      p_provider: provider, p_model: model, p_tokens_vao: tokensVao, p_tokens_ra: tokensRa,
      p_loi: laLoi, p_tokens_dem: them.dem ?? 0, p_tokens_nghi: them.nghi ?? 0,
    });
    if (!error) { hamV2 = true; return; }
    if (error.code === 'PGRST202' || /could not find the function/i.test(error.message)) hamV2 = false;
    else throw new Error('Không ghi được sổ dùng thử.');
  }
  const { error } = await supabase.rpc('ghi_nhan_su_dung', {
    p_provider: provider, p_model: model, p_tokens_vao: tokensVao, p_tokens_ra: tokensRa, p_loi: laLoi,
  });
  if (error) throw new Error('Không ghi được sổ dùng thử.');
}

/**
 * Ghi nhận một lượt gọi. Cố tình nuốt lỗi: thống kê hỏng thì cũng không được
 * làm chết luồng luận giải của người dùng.
 */
/** Hàm ghi v2 (có token đệm / suy nghĩ) đã có trên DB chưa — null = chưa biết */
let hamV2: boolean | null = null;

/** Hàm ghi theo việc đã có trên DB chưa — null = chưa biết (supabase/va-token-theo-viec.sql) */
let hamTheoViec: boolean | null = null;

/** Sổ token theo việc (CELES-123). Hỏng hay thiếu hàm thì bỏ qua, không đụng tới câu trả lời. */
async function ghiTokenTheoViec(
  viec: ViecAi, provider: string, model: string, tokensVao: number, tokensRa: number, them: { dem?: number; nghi?: number },
): Promise<void> {
  const supabase = taoSupabaseAdmin();
  if (!supabase || hamTheoViec === false) return;
  try {
    const { error } = await supabase.rpc('ghi_token_theo_viec', {
      p_viec: viec, p_provider: provider, p_model: model, p_tokens_vao: tokensVao, p_tokens_ra: tokensRa,
      p_tokens_dem: them.dem ?? 0, p_tokens_nghi: them.nghi ?? 0,
    });
    if (!error) hamTheoViec = true;
    else if (error.code === 'PGRST202' || /could not find the function/i.test(error.message)) hamTheoViec = false;
    else console.warn('[usage] Không ghi được token theo việc:', error.message);
  } catch (e) {
    console.warn('[usage] Không ghi được token theo việc:', e instanceof Error ? e.message : e);
  }
}

/** Ghi cả hai sổ cùng lúc: tổng theo model (canh hạn mức) và theo việc (biết tiền đi vào đâu). */
export async function ghiNhanSuDung(
  provider: string,
  model: string,
  tokensVao = 0,
  tokensRa = 0,
  laLoi = false,
  them: { dem?: number; nghi?: number; viec?: ViecAi } = {}
): Promise<void> {
  await Promise.all([
    ghiTongTheoModel(provider, model, tokensVao, tokensRa, laLoi, them),
    !laLoi && them.viec ? ghiTokenTheoViec(them.viec, provider, model, tokensVao, tokensRa, them) : undefined,
  ]);
}

async function ghiTongTheoModel(
  provider: string,
  model: string,
  tokensVao = 0,
  tokensRa = 0,
  laLoi = false,
  /** Phần token vào được đệm (~1/10 giá) và phần token ra là suy nghĩ — cần supabase/va-chi-phi-token.sql */
  them: { dem?: number; nghi?: number } = {}
): Promise<void> {
  const supabase = taoSupabaseAdmin();
  if (!supabase) return;
  try {
    if (hamV2 !== false) {
      const { error } = await supabase.rpc('ghi_nhan_su_dung_v2', {
        p_provider: provider,
        p_model: model,
        p_tokens_vao: tokensVao,
        p_tokens_ra: tokensRa,
        p_loi: laLoi,
        p_tokens_dem: them.dem ?? 0,
        p_tokens_nghi: them.nghi ?? 0,
      });
      if (!error) {
        hamV2 = true;
        return;
      }
      // Chưa chạy SQL v2 → nhớ lại, từ giờ gọi thẳng hàm cũ
      if (error.code === 'PGRST202' || /could not find the function/i.test(error.message)) hamV2 = false;
      else throw new Error(error.message);
    }
    await supabase.rpc('ghi_nhan_su_dung', {
      p_provider: provider,
      p_model: model,
      p_tokens_vao: tokensVao,
      p_tokens_ra: tokensRa,
      p_loi: laLoi,
    });
  } catch (e) {
    console.warn('[usage] Không ghi được nhật ký:', e instanceof Error ? e.message : e);
  }
}

export interface DongTheoViec {
  viec: string;
  soGoi: number;
  tokensVao: number;
  tokensRa: number;
  tokensDem: number;
}

/** Token cộng theo việc trong vài ngày gần đây, việc tốn nhiều nhất trước. Bỏ dòng lượt thử ("<model>@<nhãn>"). */
export async function tokenTheoViec(soNgay = 30): Promise<DongTheoViec[]> {
  const supabase = taoSupabaseAdmin();
  if (!supabase) return [];
  try {
    const tu = new Date(Date.now() - soNgay * 86400_000).toISOString().slice(0, 10);
    const { data, error } = await supabase
      .from('ai_token_theo_viec')
      .select('viec, model, so_goi, tokens_vao, tokens_ra, tokens_dem')
      .gte('ngay', tu);
    if (error || !data) return [];
    return gopTheoViec(data as DongTheoViecTho[]);
  } catch {
    return [];
  }
}

export interface DongTheoViecTho {
  viec: string;
  model: string;
  so_goi: number;
  tokens_vao: number;
  tokens_ra: number;
  tokens_dem: number;
}

/** Hàm thuần để kiểm không cần database */
export function gopTheoViec(data: DongTheoViecTho[]): DongTheoViec[] {
  const gop = new Map<string, DongTheoViec>();
  for (const d of data) {
    if (d.model.includes('@')) continue;
    const o = gop.get(d.viec) ?? { viec: d.viec, soGoi: 0, tokensVao: 0, tokensRa: 0, tokensDem: 0 };
    o.soGoi += d.so_goi;
    o.tokensVao += d.tokens_vao;
    o.tokensRa += d.tokens_ra;
    o.tokensDem += d.tokens_dem;
    gop.set(d.viec, o);
  }
  return [...gop.values()].sort((a, b) => b.tokensVao + b.tokensRa - (a.tokensVao + a.tokensRa));
}

/** Số lượt gọi thành công hôm nay theo từng provider */
export async function soLuotHomNay(): Promise<Record<string, number>> {
  const supabase = taoSupabaseAdmin();
  if (!supabase) return {};
  try {
    const homNay = new Date().toISOString().slice(0, 10);
    const { data, error } = await supabase
      .from('ai_usage_logs')
      .select('provider, so_request')
      .eq('ngay', homNay);
    if (error || !data) return {};

    const tong: Record<string, number> = {};
    for (const d of data as { provider: string; so_request: number }[]) {
      tong[d.provider] = (tong[d.provider] ?? 0) + d.so_request;
    }
    return tong;
  } catch {
    return {};
  }
}

/** Nhật ký chi tiết vài ngày gần đây, cho trang quản trị */
export async function nhatKyGanDay(soNgay = 7): Promise<(DongSuDung & { ngay: string })[]> {
  const supabase = taoSupabaseAdmin();
  if (!supabase) return [];
  try {
    const tu = new Date(Date.now() - soNgay * 86400_000).toISOString().slice(0, 10);
    const { data, error } = await supabase
      .from('ai_usage_logs')
      .select('*')
      .gte('ngay', tu)
      .order('ngay', { ascending: false });
    if (error || !data) return [];

    return (
      data as {
        ngay: string;
        provider: string;
        model: string;
        so_request: number;
        so_loi: number;
        tokens_vao: number;
        tokens_ra: number;
      }[]
    ).map((d) => ({
      ngay: d.ngay,
      provider: d.provider,
      model: d.model,
      soRequest: d.so_request,
      soLoi: d.so_loi,
      tokensVao: d.tokens_vao,
      tokensRa: d.tokens_ra,
    }));
  } catch {
    return [];
  }
}
