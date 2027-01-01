import { embedTruyVan } from '@/lib/ai/embedding';
import { ghiSuCo } from '@/lib/ai/su-co';
import { AiRetryableError } from '@/lib/ai/types';
import { taoSupabaseAdmin } from '@/lib/supabase/admin';
import { tachTuKhoa } from './cum-tu-khoa';
import { laSachTuHoa } from './nguon-tu-hoa';
import type { ThucThe } from './thuc-the';
import { taoTranTuKhoa, type TranTuKhoa } from './tran-tu-khoa';
import { taoCong, taoDungChung } from './hang-doi-tra';
import { chonDaDang, xepTheoUuTien } from './uu-tien-nguon';

/**
 * Truy hồi lai (vector + từ khoá) rồi trộn theo thứ hạng.
 *
 * Vector một mình không đủ cho tử vi. Tên sao là danh từ riêng gần nhau về mặt
 * ngữ nghĩa: "Thiên Riêu", "Thiên Diêu", "Thiên Y" nằm sát nhau trong không gian
 * vector nhưng nói về những thứ khác hẳn. Tìm theo từ khoá bắt đúng chữ; tìm
 * theo vector bắt đúng ý. Cần cả hai.
 *
 * Trộn bằng RRF chứ không cộng điểm: điểm cosine nằm trong [0,1], điểm ts_rank
 * thì không có trần và phụ thuộc độ dài văn bản. Cộng hai thang đó lại là để
 * một bên lấn át bên kia một cách tình cờ. RRF chỉ nhìn thứ hạng nên miễn nhiễm
 * với chuyện đó.
 */

// 2026.10.1: sách tứ hoá chỉ vào câu vận hạn / câu nhắc tứ hoá (cauHinh.nguonTuHoa)
export const PHIEN_BAN_TRUY_HOI = '2026.10.1';

/**
 * Phần kế hoạch mà truy hồi thật sự cần.
 *
 * Cố ý hẹp hơn `KeHoachTruyVan`: luận giải một người và so hai người có hai bộ
 * lập kế hoạch khác nhau, nhưng đều kết thúc ở ba thứ này. Buộc truy hồi phụ
 * thuộc vào cả `KeHoachTruyVan` thì phần Kết nối phải bịa ra `chuDe`, `lopHan`
 * chỉ để gọi được hàm — và những trường bịa ra đó rồi sẽ đi vào nhật ký.
 */
export interface KeHoachChoTruyHoi {
  truyVan: string;
  truyVanTuKhoa: string;
  /** Tên riêng phải tìm nguyên cụm. Thiếu thì lấy tên thực thể thay vào. */
  cumTuKhoa?: string[];
  thucThe: ThucThe[];
}

export interface CauHinhTruyHoi {
  /** Số ứng viên lấy từ mỗi nhánh trước khi trộn */
  soUngVienVector: number;
  soUngVienTuKhoa: number;
  /** Số đoạn cuối cùng đi vào Evidence Pack */
  soCuoi: number;
  /** Hằng số làm mượt của RRF. 60 là giá trị trong bài gốc của Cormack. */
  hangSoRRF: number;
  /**
   * Ngưỡng cosine tối thiểu. Mặc định 0 — tức KHÔNG lọc. Ngưỡng là thứ phải
   * chỉnh bằng eval; đặt sẵn 0.6 như v1 là tự cắt mất đoạn đúng mà không ai biết.
   */
  nguongVector: number;
  /** Chỉ lấy đoạn có gắn ít nhất một trong các thực thể này (null = không lọc) */
  locThucThe: boolean;
  hePhai?: string;
  /**
   * Được lấy đoạn từ sách tứ hoá không (lib/rag/nguon-tu-hoa.ts). Mặc định KHÔNG: chỉ câu
   * vận hạn hoặc câu nhắc thẳng tứ hoá mới bật, để luận lá gốc không bị sách phi hoá lấn.
   */
  nguonTuHoa: boolean;
  /**
   * Trần chờ cho nhánh từ khoá, đo theo nhánh vector. Quá trần thì bỏ nhánh này, chỉ dùng
   * vector — người dùng không phải chờ. Đo 15/11/2026 (CELES-78): hàm hai tầng
   * mất ~0,2 giây phía DB, nhưng lúc dồn nhiều truy vấn có lần lên vài giây; bản
   * cũ hay kéo tới trần 8 giây của DB rồi mới báo lỗi, chat chậm theo.
   * Huỷ ở đây chỉ dừng phía app; câu SQL vẫn chạy nốt trên DB (tối đa 8 giây).
   */
  tranTuKhoa: TranTuKhoa;
}

export const CAU_HINH_MAC_DINH: CauHinhTruyHoi = {
  soUngVienVector: 15,
  soUngVienTuKhoa: 15,
  soCuoi: 6,
  hangSoRRF: 60,
  nguongVector: 0,
  locThucThe: false,
  nguonTuHoa: false,
  tranTuKhoa: { toiThieuMs: 2500, choThemMs: 800, tranCungMs: 7000 },
};

/** Bỏ sách tứ hoá thì lấy dư ứng viên bù vào: chúng chiếm khoảng một phần ba số đoạn trong kho */
const DU_KHI_BO_TU_HOA = 10;

export interface DoanUngVien {
  chunkId: string;
  documentId: string;
  versionId: string;
  noiDung: string;
  duongDeMuc: string | null;
  tieuDe: string;
  hePhai: string;
  mucTinCay: string;
  phienBanTaiLieu: string;
  hangVector?: number;
  diemVector?: number;
  hangTuKhoa?: number;
  diemTuKhoa?: number;
  diemRRF: number;
  duocChon: boolean;
  /**
   * Đoạn này gần như chép lại một đoạn đã được chọn (thường là cùng câu phú
   * trong hai cuốn sách khác nhau) — mang mã đoạn kia, và không vào gói bằng
   * chứng. Xem `chonDaDang`.
   */
  trungVoi?: string;
}

export interface KetQuaTruyHoi {
  ungVien: DoanUngVien[];
  daChon: DoanUngVien[];
  truyVan: string;
  cauHinh: CauHinhTruyHoi;
  phienBan: string;
  doTreMs: number;
  /** Kho chưa có nguồn nào xuất bản — khác hẳn với "tìm mà không thấy" */
  khoTrong: boolean;
}

interface DongSql {
  chunk_id: string;
  version_id: string;
  document_id: string;
  noi_dung: string;
  duong_de_muc: string | null;
  tieu_de: string;
  he_phai: string;
  muc_tin_cay: string;
  phien_ban: string;
  diem: number;
}

function veUngVien(d: DongSql): DoanUngVien {
  return {
    chunkId: d.chunk_id,
    documentId: d.document_id,
    versionId: d.version_id,
    noiDung: d.noi_dung,
    duongDeMuc: d.duong_de_muc,
    tieuDe: d.tieu_de,
    hePhai: d.he_phai,
    mucTinCay: d.muc_tin_cay,
    phienBanTaiLieu: d.phien_ban,
    diemRRF: 0,
    duocChon: false,
  };
}

/** Nhiều nhất 6 lượt chạm database cùng lúc, lượt trùng dùng chung kết quả (CELES-129, hang-doi-tra.ts) */
const congDb = taoCong(6);
const dungChungTuKhoa = taoDungChung<KetQuaTuKhoa>({ hanMs: 30 * 60 * 1000, tran: 200, dung: (k) => !k.error });

/**
 * Nhánh từ khoá: tìm nguyên cụm cho tên riêng, từ lẻ cho phần còn lại.
 *
 * Hàm SQL mới (`tim_kien_thuc_tu_khoa_cum`, bản đang chạy: supabase/va-rag-tu-khoa-hai-tang.sql)
 * có thể chưa chạy trên database đang dùng — hai máy dùng chung một Supabase và
 * SQL do người chạy tay. Thiếu hàm thì lùi về hàm cũ, để bản mã này lên trước
 * SQL cũng không làm chết nhánh từ khoá.
 */
async function timTheoTuKhoa(
  supabase: NonNullable<ReturnType<typeof taoSupabaseAdmin>>,
  keHoach: KeHoachChoTruyHoi,
  cauHinh: CauHinhTruyHoi,
  locThucThe: string[] | null,
  tran: ReturnType<typeof taoTranTuKhoa>
): Promise<KetQuaTuKhoa> {
  const cauGoc = keHoach.truyVanTuKhoa || keHoach.truyVan;
  const tenThucThe = keHoach.thucThe.map((t) => t.ten);
  const { cum, tuLe } = tachTuKhoa(cauGoc, [...(keHoach.cumTuKhoa ?? []), ...tenThucThe], tenThucThe);

  const ket = (r: { data: unknown; error: { message: string } | null }): KetQuaTuKhoa =>
    tran.signal.aborted
      ? { data: null, error: { message: 'quá trần chờ, chỉ dùng nhánh vector' } }
      : { data: (r.data as DongSql[] | null) ?? null, error: r.error };
  const hoiDb = async (): Promise<KetQuaTuKhoa> => {
    // Xếp hàng tới quá trần rồi thì thôi, nhường chỗ cho lượt khác
    if (tran.signal.aborted) return ket({ data: null, error: null });
    const moi = await supabase
      .rpc('tim_kien_thuc_tu_khoa_cum', {
        cau_tu_le: tuLe,
        cum_tu: cum,
        so_luong: cauHinh.soUngVienTuKhoa,
        loc_he_phai: cauHinh.hePhai ?? null,
        loc_thuc_the: locThucThe,
      })
      .abortSignal(tran.signal);
    const thieuHam =
      moi.error && (moi.error.code === 'PGRST202' || /could not find the function/i.test(moi.error.message));
    if (!thieuHam) return ket(moi);

    return ket(
      await supabase
        .rpc('tim_kien_thuc_tu_khoa', {
          cau_truy_van: cauGoc,
          so_luong: cauHinh.soUngVienTuKhoa,
          loc_he_phai: cauHinh.hePhai ?? null,
          loc_thuc_the: locThucThe,
        })
        .abortSignal(tran.signal)
    );
  };
  const khoa = JSON.stringify([tuLe, cum, cauHinh.soUngVienTuKhoa, cauHinh.hePhai ?? null, locThucThe]);
  try {
    return await dungChungTuKhoa(khoa, () => congDb(hoiDb));
  } catch (e) {
    // abortSignal thường trả lỗi trong { error }, nhưng phòng bản thư viện ném ra
    return ket({ data: null, error: { message: e instanceof Error ? e.message : String(e) } });
  } finally {
    tran.don();
  }
}

interface KetQuaTuKhoa {
  data: DongSql[] | null;
  error: { message: string } | null;
}

export async function truyHoi(
  keHoach: KeHoachChoTruyHoi,
  cauHinhVao: Partial<CauHinhTruyHoi> = {}
): Promise<KetQuaTruyHoi> {
  const cauHinh = { ...CAU_HINH_MAC_DINH, ...cauHinhVao };
  const batDau = Date.now();
  const rong = (): KetQuaTruyHoi => ({
    ungVien: [],
    daChon: [],
    truyVan: keHoach.truyVan,
    cauHinh,
    phienBan: PHIEN_BAN_TRUY_HOI,
    doTreMs: Date.now() - batDau,
    khoTrong: true,
  });

  const supabase = taoSupabaseAdmin();
  if (!supabase) return rong();

  const locThucThe =
    cauHinh.locThucThe && keHoach.thucThe.length ? keHoach.thucThe.map((t) => t.id) : null;

  const du = cauHinh.nguonTuHoa ? 0 : DU_KHI_BO_TU_HOA;

  // Nhánh từ khoá không cần vector nên chạy NGAY, trước cả bước sinh vector: nó được chạy lúc máy chủ
  // dữ liệu còn rảnh, và không cộng thêm thời gian chờ (lib/rag/tran-tu-khoa.ts).
  const tran = taoTranTuKhoa(cauHinh.tranTuKhoa);
  const choTuKhoa = timTheoTuKhoa(
    supabase, keHoach, { ...cauHinh, soUngVienTuKhoa: cauHinh.soUngVienTuKhoa + du }, locThucThe, tran
  );

  let vector: number[];
  try {
    vector = await embedTruyVan(keHoach.truyVan);
  } catch (e) {
    tran.don(true);
    console.warn('[RAG] Không sinh được vector truy vấn:', e instanceof Error ? e.message : e);
    // RAG hỏng thì mọi bài mất nguồn sách mà không báo lỗi gì ra ngoài — phải ghi sự cố
    void ghiSuCo({
      nguon: 'embedding',
      provider: process.env.EMBEDDING_PROVIDER === 'gemini' ? 'gemini' : 'openai',
      loai: e instanceof AiRetryableError ? e.loai : 'server',
      thongDiep: e instanceof Error ? e.message : String(e),
    });
    return rong();
  }

  const kqVector = await congDb(() =>
    supabase.rpc('tim_kien_thuc_vector', {
      vector_truy_van: vector,
      so_luong: cauHinh.soUngVienVector + du,
      nguong_toi_thieu: cauHinh.nguongVector,
      loc_he_phai: cauHinh.hePhai ?? null,
      loc_thuc_the: locThucThe,
    })
  );

  if (kqVector.error) {
    tran.don(true);
    console.warn('[RAG] Nhánh vector lỗi:', kqVector.error.message);
    // Trả rỗng là bài mất hết nguồn sách mà người đọc không biết (CELES-74 H5)
    void ghiSuCo({ nguon: 'truy-hoi', provider: 'supabase', loai: 'server', thongDiep: `Tìm sách theo vector lỗi: ${kqVector.error.message}` });
    return rong();
  }
  tran.nhanhChinhXong();
  const kqTuKhoa = await choTuKhoa;
  if (kqTuKhoa.error) {
    // Nhánh từ khoá hỏng không nên làm chết cả truy hồi — vector vẫn dùng được.
    console.warn('[RAG] Nhánh từ khoá lỗi:', kqTuKhoa.error.message);
  }

  const duocDung = (d: DongSql) => cauHinh.nguonTuHoa || !laSachTuHoa(d.tieu_de);
  const dsVector: DongSql[] = (kqVector.data ?? []).filter(duocDung).slice(0, cauHinh.soUngVienVector);
  const dsTuKhoa: DongSql[] = (kqTuKhoa.error ? [] : (kqTuKhoa.data ?? [])).filter(duocDung).slice(0, cauHinh.soUngVienTuKhoa);

  if (dsVector.length === 0 && dsTuKhoa.length === 0) {
    return { ...rong(), khoTrong: false, doTreMs: Date.now() - batDau };
  }

  const gop = new Map<string, DoanUngVien>();

  dsVector.forEach((d, i) => {
    const u = gop.get(d.chunk_id) ?? veUngVien(d);
    u.hangVector = i + 1;
    u.diemVector = d.diem;
    gop.set(d.chunk_id, u);
  });

  dsTuKhoa.forEach((d, i) => {
    const u = gop.get(d.chunk_id) ?? veUngVien(d);
    u.hangTuKhoa = i + 1;
    u.diemTuKhoa = d.diem;
    gop.set(d.chunk_id, u);
  });

  const k = cauHinh.hangSoRRF;
  for (const u of gop.values()) {
    // Đoạn chỉ xuất hiện ở một nhánh vẫn có điểm, chỉ là thấp hơn đoạn được cả
    // hai nhánh đồng thuận — đúng tinh thần của rank fusion.
    u.diemRRF =
      (u.hangVector ? 1 / (k + u.hangVector) : 0) + (u.hangTuKhoa ? 1 / (k + u.hangTuKhoa) : 0);
  }

  // Xếp theo độ liên quan; mức tin cậy chỉ phân xử khi hai đoạn ngang ngửa. Rồi
  // bỏ đoạn chép lại đoạn đã chọn, và giới hạn số đoạn mỗi tài liệu để gói bằng
  // chứng có nhiều tiếng nói — xem lib/rag/uu-tien-nguon.ts.
  const ungVien = xepTheoUuTien([...gop.values()]);
  const daChon = chonDaDang(ungVien, cauHinh.soCuoi);
  for (const u of daChon) u.duocChon = true;

  return {
    ungVien,
    daChon,
    truyVan: keHoach.truyVan,
    cauHinh,
    phienBan: PHIEN_BAN_TRUY_HOI,
    doTreMs: Date.now() - batDau,
    khoTrong: false,
  };
}

/** Định danh bền của một đoạn nguồn qua các lượt (CEL-186 v2 §2.3) — E### chỉ sống trong một lượt. */
export interface DinhDanhDoan {
  chunkId: string;
  documentId: string;
  versionId: string;
}

/**
 * Lấy lại đúng các đoạn lượt trước đã dẫn, KHÔNG truy hồi lại (đường Focused, "giải thích
 * lượt trước"). Đọc-chỉ, cùng điều kiện các hàm truy hồi: phiên bản đã xuất bản, đoạn không
 * bị loại trừ, `version_id` khớp. Đoạn không còn thì không có trong kết quả; thứ tự theo `ids`.
 * STANDARD không gọi hàm này.
 */
export async function layDoanTheoId(ids: readonly DinhDanhDoan[]): Promise<DoanUngVien[]> {
  if (!ids.length) return [];
  const supabase = taoSupabaseAdmin();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('knowledge_chunks')
    .select(
      'id, version_id, document_id, noi_dung, duong_de_muc, knowledge_document_versions!inner(phien_ban, trang_thai), knowledge_documents!inner(tieu_de, he_phai, muc_tin_cay)'
    )
    .in('id', ids.map((d) => d.chunkId))
    .neq('trang_thai', 'loai_tru')
    .eq('knowledge_document_versions.trang_thai', 'da_xuat_ban');
  if (error || !data) {
    console.warn('[RAG] Không lấy lại được đoạn lượt trước:', error?.message);
    return [];
  }
  type Mot<T> = T | T[] | null;
  const mot = <T,>(x: Mot<T>): T | null => (Array.isArray(x) ? (x[0] ?? null) : x);
  const theoId = new Map<string, DoanUngVien>();
  for (const r of data as unknown as {
    id: string;
    version_id: string;
    document_id: string;
    noi_dung: string;
    duong_de_muc: string | null;
    knowledge_document_versions: Mot<{ phien_ban: string }>;
    knowledge_documents: Mot<{ tieu_de: string; he_phai: string; muc_tin_cay: string }>;
  }[]) {
    const v = mot(r.knowledge_document_versions);
    const d = mot(r.knowledge_documents);
    if (!v || !d) continue;
    theoId.set(
      r.id,
      veUngVien({
        chunk_id: r.id,
        document_id: r.document_id,
        version_id: r.version_id,
        noi_dung: r.noi_dung,
        duong_de_muc: r.duong_de_muc,
        tieu_de: d.tieu_de,
        he_phai: d.he_phai,
        muc_tin_cay: d.muc_tin_cay,
        phien_ban: v.phien_ban,
        diem: 0,
      })
    );
  }
  return ids.flatMap((x) => {
    const d = theoId.get(x.chunkId);
    return d && d.versionId === x.versionId && d.documentId === x.documentId ? [d] : [];
  });
}
