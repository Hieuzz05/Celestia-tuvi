import { taoSupabaseAdmin } from '@/lib/supabase/admin';
import { phamViDem } from '@/lib/moi-truong-dem';
import { ngayDuongVietNam } from '@/lib/tuvi/bay-gio';

/**
 * Bộ nhớ đệm cho nội dung do AI sinh ra.
 *
 * Ba bề mặt — Hôm nay, Hành trình, và các mốc thời gian — trước đây là chữ tất
 * định nên mở bao nhiêu lần cũng ra đúng một bài. Chuyển sang gọi model thì mất
 * đúng tính chất đó, mà tính chất đó không phải tác dụng phụ: người dùng mở lại
 * trang trong ngày phải thấy đúng bài họ đọc lúc sáng, bằng không họ không tin
 * được cái gì cả.
 *
 * Nên nội dung sinh một lần rồi cất theo kỳ. Hết kỳ thì khoá đổi và sinh lại;
 * bài của kỳ cũ vẫn nằm đó, đọc lại vẫn ra đúng bài cũ.
 *
 * Thiếu bảng hoặc thiếu Supabase thì mọi hàm ở đây im lặng trả null. Đó là cố
 * ý: lớp gọi phải có đường lùi về chữ tất định, và một bảng chưa tạo không được
 * phép làm trắng màn hình người dùng.
 *
 * NAMESPACE (03/10/2026): production, Preview và local dùng chung một Supabase. Mọi khoá kỳ đi qua
 * tệp này được gắn tiền tố phạm vi (lib/moi-truong-dem.ts): production '' (khoá cũ y nguyên),
 * Preview `preview:<nhánh>-<băm>:`, local `local:<tên>:`. Gắn và cắt CHỈ ở đây — nơi gọi truyền và
 * nhận khoá trần, không bao giờ tự đụng tiền tố. Cấu hình dùng chung (thu-vien, mau-giong,
 * cau-hinh-v3) không đi qua tệp này: đọc chung, chỉ production được ghi.
 */

export type BeMat =
  | 'diem-noi-bat'
  | 'nhip-hien-tai'
  | 'moc-giai-doan'
  | 'moc-nam'
  | 'moc-thang'
  | 'luan-han-chi-tiet'
  | 'bang-linh-vuc'
  /*
   * Bản đọc sâu, đệm THEO TỪNG CHẶNG chứ không theo cả bài.
   *
   * Cả bài mất 153 giây — gấp hai lần rưỡi trần 60 giây của route trên Vercel.
   * Chia theo chặng thì mỗi lượt khoảng 40 giây, nằm gọn trong trần, và người
   * đọc thấy chặng một trong khi chặng hai đang viết. Đó đúng là trải nghiệm
   * spec mô tả, chỉ khác cách thực hiện: nhiều lượt gọi thay vì một dòng SSE.
   */
  | 'ban-doc-sau'
  /** Luận giải v3 — đệm theo NHÓM câu hỏi (tổng quan / từng chủ đề chuyên sâu) */
  | 'luan-giai-v3'
  /**
   * KHÔNG phải nội dung — sổ đếm lá số mới mà khách chưa đăng nhập mở trong
   * ngày (lib/auth/gioi-han-khach.ts). Mượn bảng này vì nó đã có đúng khoá duy
   * nhất cần dùng; chart_hash ở đây là băm IP, không phải băm lá số.
   */
  | 'gioi-han-khach'
  /** KHÔNG phải nội dung — mục thư viện tri thức, tạm lưu ở đây (lib/rag/thu-vien/kho.ts, QĐ-13) */
  | 'thu-vien'
  /** KHÔNG phải nội dung — mẫu giọng văn chủ dự án sửa tay cho system prompt v3 (lib/rag/v3/mau-giong.ts) */
  | 'mau-giong'
  /** KHÔNG phải nội dung — số độ dài quản trị chỉnh ở /admin/luan-giai (lib/rag/v3/cau-hinh.ts) */
  | 'cau-hinh-v3';

export interface BanGhiNoiDung<T> {
  noiDung: T;
  provider: string | null;
  model: string | null;
  taoLuc: string;
}

interface Khoa {
  chartHash: string;
  beMat: BeMat;
  khoaKy: string;
  ngonNgu: string;
}

/** Cấu hình dùng chung — không bao giờ đọc/ghi/xoá qua các hàm đệm ở đây */
const BE_MAT_CAU_HINH: ReadonlySet<BeMat> = new Set<BeMat>(['thu-vien', 'mau-giong', 'cau-hinh-v3']);

/** Khoá thật trong bảng = tiền tố phạm vi + khoá kỳ. Tính lúc gọi. */
function khoaThat(khoaKy: string): string {
  return phamViDem().ns + khoaKy;
}

export async function docNoiDung<T>(k: Khoa): Promise<BanGhiNoiDung<T> | null> {
  const supabase = taoSupabaseAdmin();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase
      .from('noi_dung_ai')
      .select('noi_dung, provider, model, tao_luc')
      .eq('chart_hash', k.chartHash)
      .eq('be_mat', k.beMat)
      .eq('khoa_ky', khoaThat(k.khoaKy))
      .eq('ngon_ngu', k.ngonNgu)
      .maybeSingle();

    if (error || !data) return null;
    return {
      noiDung: data.noi_dung as T,
      provider: data.provider,
      model: data.model,
      taoLuc: data.tao_luc,
    };
  } catch {
    return null;
  }
}

export async function luuNoiDung(
  k: Khoa,
  noiDung: unknown,
  meta: { provider?: string; model?: string; phienBan?: Record<string, string>; runId?: string | null }
): Promise<void> {
  const supabase = taoSupabaseAdmin();
  if (!supabase) return;

  try {
    // Hai tab mở cùng lúc là hai lượt sinh song song. Thua cuộc thì ghi đè bản
    // của người thắng cũng không sao — hai bản đều hợp lệ cho cùng một kỳ, và
    // thà ghi đè còn hơn ném lỗi lên màn hình vì một ràng buộc trùng khoá.
    //
    // Supabase báo lỗi qua giá trị trả về, KHÔNG ném. Bản trước bỏ qua nó, nên
    // một lần ghi hỏng là im lặng và lần sau lại sinh lại mà không ai biết vì sao.
    const { error } = await supabase.from('noi_dung_ai').upsert(
      {
        chart_hash: k.chartHash,
        be_mat: k.beMat,
        khoa_ky: khoaThat(k.khoaKy),
        ngon_ngu: k.ngonNgu,
        noi_dung: noiDung,
        provider: meta.provider ?? null,
        model: meta.model ?? null,
        phien_ban: meta.phienBan ?? null,
        run_id: meta.runId ?? null,
      },
      { onConflict: 'chart_hash,be_mat,khoa_ky,ngon_ngu' }
    );
    if (error) console.warn(`[noi-dung-ai] Không cất được ${k.beMat} ${k.khoaKy}: ${error.message}`);
  } catch (e) {
    // Không cất được thì lần sau sinh lại — tốn tiền, nhưng không hỏng gì
    console.warn('[noi-dung-ai] Lỗi khi cất:', e instanceof Error ? e.message : e);
  }
}

/**
 * Bản MỚI NHẤT có khoá bắt đầu bằng `tienTo` — dùng để đọc lại bài đã sinh dưới
 * khoá kiểu cũ (khoá cũ gắn phiên bản prompt, đổi mỗi lần deploy).
 *
 * `tienTo` không được chứa `%` hay `_`: hai ký tự đó là ký tự đại diện của LIKE. `tienTo` rỗng
 * thì trả null — `LIKE '%'` khớp mọi khoá, kể cả của môi trường khác.
 */
export async function docNoiDungMoiNhat<T>(
  k: Omit<Khoa, 'khoaKy'>,
  tienTo: string
): Promise<BanGhiNoiDung<T> | null> {
  if (!tienTo || /[%_]/.test(tienTo)) return null;
  const supabase = taoSupabaseAdmin();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('noi_dung_ai')
      .select('noi_dung, provider, model, tao_luc')
      .eq('chart_hash', k.chartHash)
      .eq('be_mat', k.beMat)
      .eq('ngon_ngu', k.ngonNgu)
      .like('khoa_ky', `${khoaThat(tienTo)}%`)
      .order('tao_luc', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error || !data) return null;
    return { noiDung: data.noi_dung as T, provider: data.provider, model: data.model, taoLuc: data.tao_luc };
  } catch {
    return null;
  }
}

/**
 * Mọi bản ghi có khoá bắt đầu bằng `tienTo` — để một bề mặt đọc được các phần
 * anh em đã cất của cùng lá số (sổ ý chống lặp của luận giải v3). Cùng luật
 * `tienTo` như trên (rỗng thì trả []). Hỏng thì trả rỗng: thiếu sổ ý chỉ là lặp hơn, không phải lỗi.
 * `khoaKy` trả ra là khoá TRẦN (đã cắt tiền tố phạm vi) — nơi gọi cắt chuỗi trên nó.
 */
export async function docNhieuTheoTienTo<T>(
  k: Omit<Khoa, 'khoaKy'>,
  tienTo: string,
  /** Khoá phải CHỨA chuỗi này (vd. "|th:6") — lọc ngay trong truy vấn: một lá số có thể có hàng chục bản ghi của các thế hệ đệm cũ */
  chua?: string
): Promise<{ khoaKy: string; noiDung: T }[]> {
  if (!tienTo || /[%_]/.test(tienTo) || (chua && /[%_]/.test(chua))) return [];
  const supabase = taoSupabaseAdmin();
  if (!supabase) return [];
  const ns = phamViDem().ns;
  try {
    const { data, error } = await supabase
      .from('noi_dung_ai')
      .select('khoa_ky, noi_dung')
      .eq('chart_hash', k.chartHash)
      .eq('be_mat', k.beMat)
      .eq('ngon_ngu', k.ngonNgu)
      .like('khoa_ky', chua ? `${ns}${tienTo}%${chua}%` : `${ns}${tienTo}%`)
      .limit(60);
    if (error || !data) return [];
    return data
      .filter((d) => (d.khoa_ky as string).startsWith(ns))
      .map((d) => ({ khoaKy: (d.khoa_ky as string).slice(ns.length), noiDung: d.noi_dung as T }));
  } catch {
    return [];
  }
}

/**
 * Đọc đệm trước, thiếu thì sinh rồi cất.
 *
 * `sinh` được phép ném hoặc trả null khi model hỏng, hết hạn mức, hoặc bài
 * không qua kiểm duyệt. Khi đó hàm này trả null và lớp gọi lùi về chữ tất định.
 */
/*
 * Lớp đệm thứ hai, nằm trong bộ nhớ của chính tiến trình.
 *
 * Lý do phải có dù đã có bảng: bảng có thể chưa được tạo. Khi đó `docNoiDung`
 * im lặng trả null và mọi lần mở trang lại sinh lại từ đầu — mười lăm giây và
 * một lần trả tiền cho mỗi lần tải. Một người dùng bấm qua lại vài màn là đủ
 * cạn hạn mức ngày.
 *
 * Instance serverless sống lại giữa các request nên lớp này hứng được phần lớn
 * lượt lặp. Nó KHÔNG thay bảng: bộ nhớ tiến trình không chia sẻ giữa các
 * instance và mất khi instance bị thu hồi, nên hai người đọc cùng lá số vẫn có
 * thể ra hai bài nếu chưa chạy SQL. Đây là lưới đỡ, không phải lời giải.
 */
const TRAN_DEM_RAM = 200;
const HAN_DEM_RAM_MS = 30 * 60 * 1000;
const demRam = new Map<string, { luc: number; giaTri: unknown }>();

function khoaChuoi(k: Khoa): string {
  return `${k.chartHash}|${k.beMat}|${khoaThat(k.khoaKy)}|${k.ngonNgu}`;
}

/** Bài đang được đọc hoặc viết: mở hai tab cùng lúc thì chờ chung một lần viết, không trả tiền hai lần (CELES-74 H3) */
const dangSinh = new Map<string, Promise<{ noiDung: unknown; tuDem: boolean } | null>>();

function docRam<T>(k: Khoa): T | null {
  const o = demRam.get(khoaChuoi(k));
  if (!o) return null;
  if (Date.now() - o.luc > HAN_DEM_RAM_MS) {
    demRam.delete(khoaChuoi(k));
    return null;
  }
  return o.giaTri as T;
}

function ghiRam(k: Khoa, giaTri: unknown): void {
  // Chặn trên để một tiến trình sống lâu không phình mãi
  if (demRam.size >= TRAN_DEM_RAM) {
    const cu = demRam.keys().next().value;
    if (cu) demRam.delete(cu);
  }
  demRam.set(khoaChuoi(k), { luc: Date.now(), giaTri });
}

export async function layHoacSinh<T>(
  k: Khoa,
  sinh: () => Promise<{
    noiDung: T;
    provider?: string;
    model?: string;
    phienBan?: Record<string, string>;
    runId?: string | null;
  } | null>
): Promise<{ noiDung: T; tuDem: boolean } | null> {
  const ram = docRam<T>(k);
  if (ram) return { noiDung: ram, tuDem: true };

  const khoa = khoaChuoi(k);
  const dangCho = dangSinh.get(khoa);
  if (dangCho) {
    const chung = await dangCho;
    return chung ? { noiDung: chung.noiDung as T, tuDem: true } : null;
  }
  const viec = docHoacViet(k, sinh);
  dangSinh.set(khoa, viec);
  try {
    return await viec;
  } finally {
    dangSinh.delete(khoa);
  }
}

async function docHoacViet<T>(
  k: Khoa,
  sinh: Parameters<typeof layHoacSinh<T>>[1]
): Promise<{ noiDung: T; tuDem: boolean } | null> {
  const dem = await docNoiDung<T>(k);
  if (dem) {
    ghiRam(k, dem.noiDung);
    return { noiDung: dem.noiDung, tuDem: true };
  }

  let ra: Awaited<ReturnType<typeof sinh>> = null;
  try {
    ra = await sinh();
  } catch (e) {
    console.warn('[noi-dung-ai] Sinh hỏng:', e instanceof Error ? e.message : e);
    return null;
  }
  if (!ra) return null;

  ghiRam(k, ra.noiDung);
  await luuNoiDung(k, ra.noiDung, ra);
  return { noiDung: ra.noiDung, tuDem: false };
}

/**
 * Xoá đệm của MỘT lá số trong phạm vi hiện tại, chỉ các bề mặt được nêu — cho script chạy lại bài.
 *
 * Production (ns rỗng) chỉ xoá khoá không mang tiền tố `preview:`/`local:`; ngoài production chỉ xoá
 * khoá mang đúng tiền tố của mình. Bề mặt cấu hình bị từ chối, không xoá gì.
 */
export async function xoaDemLaSo(chartHash: string, beMats: BeMat[]): Promise<{ soBan: number; loi?: string }> {
  if (!chartHash || !beMats.length) return { soBan: 0, loi: 'Thiếu lá số hoặc bề mặt' };
  if (beMats.some((b) => BE_MAT_CAU_HINH.has(b))) return { soBan: 0, loi: 'Không xoá cấu hình qua đệm' };
  const supabase = taoSupabaseAdmin();
  if (!supabase) return { soBan: 0, loi: 'Thiếu Supabase' };
  const ns = phamViDem().ns;
  let q = supabase.from('noi_dung_ai').delete({ count: 'exact' }).eq('chart_hash', chartHash).in('be_mat', beMats);
  q = ns ? q.like('khoa_ky', `${ns}%`) : q.not('khoa_ky', 'like', 'preview:%').not('khoa_ky', 'like', 'local:%');
  const { error, count } = await q;
  for (const k of [...demRam.keys()]) if (k.startsWith(`${chartHash}|`)) demRam.delete(k);
  return error ? { soBan: 0, loi: error.message } : { soBan: count ?? 0 };
}

/** Khoá kỳ theo ngày dương — dùng cho thứ đổi mỗi ngày */
export function kyTheoNgay(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  const homNay = ngayDuongVietNam(d);
  return `ngay:${homNay.nam}-${p(homNay.thang)}-${p(homNay.ngay)}`;
}

/** Khoá kỳ theo tháng ÂM LỊCH — lá số đếm tháng theo tuần trăng, không theo lịch dương */
export function kyTheoThangAm(namAm: number, thangAm: number): string {
  return `thang:${namAm}-${String(thangAm).padStart(2, '0')}`;
}
