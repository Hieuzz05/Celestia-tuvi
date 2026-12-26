import { createHash } from 'node:crypto';
import { taoSupabaseAdmin } from '@/lib/supabase/admin';
import type { KetQuaKiemDuyet } from './kiem-duyet';
import type { KeHoachTruyVan } from './planner';
import type { KetQuaTruyHoi } from './truy-hoi';

/**
 * Ghi vết một lượt trả lời.
 *
 * Mục đích duy nhất: khi người dùng báo "câu này sai", phân biệt được engine
 * tính sai, truy hồi trượt, hay model diễn giải hỏng. Không có vết thì cả ba
 * đều trông giống nhau.
 *
 * Mọi hàm ở đây đều nuốt lỗi. Nhật ký hỏng không được phép làm hỏng câu trả lời
 * — đó là thứ người dùng thật sự đến vì nó.
 */

/**
 * Giờ đại diện cho khung hai tiếng chứa `gio` — cùng khung là cùng lá số.
 *
 * Hồ sơ lưu giờ theo lúc nhập: 6 (gõ "06:30") ở máy này, 5 (chọn "giờ Mão" ở ô
 * chọn) ở máy kia. Engine ra đúng một lá số cho cả hai (hourToChi), nhưng băm
 * giờ thô thì ra hai khoá đệm và máy thứ hai sinh lại bài từ đầu. Giờ chẵn 2–22
 * gộp về giờ lẻ liền trước; 0 và 23 giữ nguyên vì 23 giờ là Tý muộn, đã sang
 * ngày âm lịch kế tiếp (isLateZiHour) — hai lá số khác nhau thật.
 */
export function veGioLaSo(gio: number): number {
  return gio === 0 || gio === 23 || gio % 2 === 1 ? gio : gio - 1;
}

/** Băm lá số để trace lần được mà không chép lại ngày giờ sinh */
export function bamLaSo(ngay: number, thang: number, nam: number, gio: number, gioiTinh: string): string {
  return createHash('sha256').update(`${ngay}-${thang}-${nam}-${gio}-${gioiTinh}`).digest('hex').slice(0, 16);
}

/**
 * PRIV-01 (05/10/2026): trace Production (`che_do = 'that'`) không giữ văn người dùng — câu hỏi
 * thô, truy vấn (ghép từ câu hỏi), văn trả lời, mô tả / trích đoạn của validator, băm lá số không
 * muối (sha256 ngày giờ sinh dò ngược được bằng vét cạn). Giữ ID, mã, số, phiên bản, model, độ trễ.
 * `thu_nghiem` (quản trị viên thử truy hồi ở /admin) vẫn giữ văn. Máy canh: scripts/test-priv-01.ts.
 *
 * Chuỗi canh thay vì null vì `retrieval_runs.cau_hoi / truy_van` còn NOT NULL tới khi chạy
 * `supabase/va-priv-01.sql`.
 */
export const AN = '[an]';

export interface MetaLanTruyHoi {
  requestId?: string;
  cauHoi: string;
  cheDo?: 'that' | 'thu_nghiem';
  nguoiChay?: string;
  /** Năm thật sự được đọc trong lượt (năm người hỏi gọi tên, hoặc năm đang xem) */
  namHieuLuc?: number;
  thangHieuLuc?: number;
  /** Trường bổ sung vào bo_loc — CHỈ mã / số / phiên bản, không văn. */
  boLocThem?: Record<string, string | number | boolean | null>;
}

/** Dòng chèn vào retrieval_runs — hàm thuần, để test PRIV-01 kiểm được không cần DB. */
export function dongLanTruyHoi(keHoach: KeHoachTruyVan, kq: KetQuaTruyHoi, meta: MetaLanTruyHoi) {
  const cheDo = meta.cheDo ?? 'that';
  const giuVan = cheDo === 'thu_nghiem';
  return {
    request_id: meta.requestId ?? null,
    cau_hoi: giuVan ? meta.cauHoi : AN,
    truy_van: giuVan ? kq.truyVan : AN,
    // Cột y_dinh từng ghi nhầm chủ đề (tới 05/10/2026). Chủ đề nằm ở bo_loc.chuDe.
    y_dinh: keHoach.yDinh,
    thuc_the: keHoach.thucThe.map((t) => t.id),
    cung_lien_quan: keHoach.cungLienQuan,
    bo_loc: {
      chuDe: keHoach.chuDe,
      hePhai: kq.cauHinh.hePhai ?? null,
      locThucThe: kq.cauHinh.locThucThe,
      phamViThoiGian: keHoach.phamViThoiGian,
      namHieuLuc: meta.namHieuLuc ?? null,
      thangMucTieu: keHoach.thangMucTieu ?? null,
      thangHieuLuc: meta.thangHieuLuc ?? null,
      ...(meta.boLocThem ?? {}),
    },
    cau_hinh: kq.cauHinh,
    phien_ban: { planner: keHoach.phienBan, truyHoi: kq.phienBan },
    do_tre_ms: kq.doTreMs,
    che_do: cheDo,
    nguoi_chay: meta.nguoiChay ?? null,
  };
}

export async function ghiLanTruyHoi(keHoach: KeHoachTruyVan, kq: KetQuaTruyHoi, meta: MetaLanTruyHoi): Promise<string | null> {
  const supabase = taoSupabaseAdmin();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase.from('retrieval_runs').insert(dongLanTruyHoi(keHoach, kq, meta)).select('id').single();

    if (error || !data) return null;

    if (kq.ungVien.length) {
      await supabase.from('retrieval_results').insert(
        kq.ungVien.map((u) => ({
          run_id: data.id,
          chunk_id: u.chunkId,
          hang_vector: u.hangVector ?? null,
          diem_vector: u.diemVector ?? null,
          hang_tu_khoa: u.hangTuKhoa ?? null,
          diem_tu_khoa: u.diemTuKhoa ?? null,
          diem_rrf: u.diemRRF,
          duoc_chon: u.duocChon,
        }))
      );
    }

    return data.id;
  } catch (e) {
    console.warn('[RAG] Không ghi được nhật ký truy hồi:', e instanceof Error ? e.message : e);
    return null;
  }
}

/** PRIV-01: không cauHoi, không chartHash — kiểu không nhận nên lối gọi cũ đỏ ở tsc. */
export interface VetTraLoi {
  requestId: string;
  userId?: string;
  tinhNang?: string;
  runId?: string | null;
  phienBan: Record<string, string>;
  provider?: string;
  model?: string;
  doTreMs?: number;
  kiemDuyet?: KetQuaKiemDuyet;
}

/** Kiểm duyệt chỉ còn mã / mức / số / phiên bản — `moTa` và `tai` chứa văn trả lời. */
export function rutGonKiemDuyet(k?: KetQuaKiemDuyet | null) {
  if (!k) return null;
  return {
    dat: k.dat,
    phuSong: k.phuSong,
    phienBan: k.phienBan,
    loi: k.loi.map((l) => ({ ma: l.ma, mucDo: l.mucDo })),
    ...(k.soLanGoi === undefined ? {} : { soLanGoi: k.soLanGoi }),
    // Chỉ nhận mã viết hoa cố định, để một chuỗi lạ không mang chữ của người dùng vào đây
    ...(k.daSua?.length ? { daSua: k.daSua.filter((m) => /^[A-Z][A-Z0-9_]*$/.test(m)) } : {}),
    ...(k.soCauSua === undefined ? {} : { soCauSua: k.soCauSua }),
    ...(k.soCauBo === undefined ? {} : { soCauBo: k.soCauBo }),
  };
}

/** Dòng chèn vào ai_requests — hàm thuần, test PRIV-01 kiểm trực tiếp. */
export function dongVetTraLoi(v: VetTraLoi) {
  return {
    request_id: v.requestId,
    user_id: v.userId ?? null,
    chart_hash: null,
    tinh_nang: v.tinhNang ?? 'hoi-dap',
    cau_hoi: null,
    run_id: v.runId ?? null,
    phien_ban: v.phienBan,
    provider: v.provider ?? null,
    model: v.model ?? null,
    do_tre_ms: v.doTreMs ?? null,
    ket_qua_kiem_duyet: rutGonKiemDuyet(v.kiemDuyet),
    dat: v.kiemDuyet?.dat ?? null,
  };
}

export async function ghiVetTraLoi(v: VetTraLoi): Promise<void> {
  const supabase = taoSupabaseAdmin();
  if (!supabase) return;

  try {
    await supabase.from('ai_requests').insert(dongVetTraLoi(v));
  } catch (e) {
    console.warn('[RAG] Không ghi được vết trả lời:', e instanceof Error ? e.message : e);
  }
}

/** Nhật ký thao tác quản trị — bắt buộc cho xuất bản/lưu trữ/xoá */
export async function ghiNhatKyQuanTri(
  hanhDong: string,
  doiTuong: string,
  doiTuongId: string,
  actor: { id?: string; email?: string },
  chiTiet: Record<string, unknown> = {}
): Promise<void> {
  const supabase = taoSupabaseAdmin();
  if (!supabase) return;

  try {
    await supabase.from('admin_audit_log').insert({
      actor: actor.id ?? null,
      actor_email: actor.email ?? null,
      hanh_dong: hanhDong,
      doi_tuong: doiTuong,
      doi_tuong_id: doiTuongId,
      chi_tiet: chiTiet,
    });
  } catch (e) {
    console.warn('[RAG] Không ghi được nhật ký quản trị:', e instanceof Error ? e.message : e);
  }
}
