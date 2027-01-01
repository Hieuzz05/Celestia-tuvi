/**
 * VẾT PREVIEW — đường Focused (CEL-186 Answer Contract v2, spec mục 5.4).
 *
 * Một dòng `[focused-vet] {json}` mỗi lượt, route gọi sau `traLoiCoCanCu`, lên Vercel logs.
 * Không bảng mới, không DB. Ghi CHỈ KHI `CELES_FOCUSED_TRACE=1` VÀ không phải production
 * thật — Production không bao giờ ghi, kể cả khi lỡ đặt cờ.
 *
 * Chỉ mã, số, cờ. KHÔNG ghi: câu hỏi, câu trả lời, claim, đoạn RAG, chi tiết lỗi, nhãn hoàn
 * cảnh, tên người, vai quan hệ — chủ đề + quan hệ + requestId đã là suy luận cá nhân.
 */

import { laProductionThat } from '@/lib/moi-truong-dem';
import type { KetQuaKiemDuyet } from '../kiem-duyet';

type Env = Record<string, string | undefined>;

/** Mục tiêu thời gian của lượt — chỉ loại và số, không chữ. */
export type ThoiGianVet =
  | { loai: 'nam'; nam: number }
  | { loai: 'thang-duong'; nam: number; thang: number }
  | { loai: 'thang-am'; namAm: number; thangAm: number; nhuan: boolean };

export interface LanGoiVet {
  /** Thứ tự trong lượt: nhiều nhất 3 (viết, sửa câu, viết lại) */
  stt: number;
  viec: 'viet' | 'sua-cau' | 'viet-lai';
  ms: number;
  tokVao?: number;
  tokRa?: number;
  loi: { ma: string }[];
}

/**
 * Tóm tắt một lượt cho cột `ai_requests.ket_qua_kiem_duyet` (CELES-102). Trước đây đường này ghi
 * null nên không đo được trên production bao nhiêu lượt phải sửa câu, viết lại hay báo lỗi.
 * Chỉ mã và số, `moTa` để trống: không chữ nào của câu trả lời đi vào nhật ký.
 */
export function kiemDuyetFocused(v: {
  van: string;
  claims: readonly { evidenceIds: readonly string[] }[];
  vet: {
    lanGoi: number;
    loi: readonly { ma: string }[];
    lan: readonly LanGoiVet[];
    suaMa?: readonly string[];
    suaCau?: { nhan: number; bo: number };
    loiCu?: readonly string[];
  };
  phienBan: string;
}): KetQuaKiemDuyet {
  const con = [...new Set(v.vet.loi.map((l) => l.ma))];
  const daSua = new Set([...v.vet.lan.flatMap((l) => l.loi.map((x) => x.ma)), ...(v.vet.suaMa ?? [])]);
  con.forEach((m) => daSua.delete(m));
  return {
    dat: Boolean(v.van) && con.length === 0,
    // Còn lỗi mà vẫn có văn = lỗi dùng chữ được trả kèm; không có văn = lượt báo lỗi, đã hoàn lượt
    loi: [
      ...con.map((ma) => ({ ma, mucDo: v.van ? ('canh-bao' as const) : ('chan' as const), moTa: '' })),
      ...(v.vet.loiCu ?? []).map((ma) => ({ ma: `cu-${ma}`, mucDo: 'canh-bao' as const, moTa: '' })),
    ],
    phuSong: v.claims.length ? v.claims.filter((c) => c.evidenceIds.length > 0).length / v.claims.length : 0,
    phienBan: v.phienBan,
    soLanGoi: v.vet.lanGoi,
    ...(daSua.size ? { daSua: [...daSua].sort() } : {}),
    ...(v.vet.suaCau ? { soCauSua: v.vet.suaCau.nhan, soCauBo: v.vet.suaCau.bo } : {}),
  };
}

export interface VetPreview {
  requestId: string;
  phienBan: string;
  loiRa: 'ok' | '502' | `ma-${string}`;
  hieu: {
    chuDe: string;
    yDinh: string;
    khuon: string;
    coDoiTuong: boolean;
    thoiGian: ThoiGianVet;
    nguon: string;
    giaiThichLuotTruoc: boolean;
    coChoHoiLai: boolean;
  };
  /** CHỈ số lượng, không nhãn */
  hoanCanhSo: number;
  cuaSo?: { ma: string; thangAm: number; nhuan: boolean; soNgay: number; nhom?: string }[];
  maDuKien: string[];
  maNguon: string[];
  /** uuid đoạn RAG đã chọn */
  chunkIds: string[];
  lan: LanGoiVet[];
  /** Mã lỗi lần 1 */
  lyDoVietLai?: string[];
  /** Điểm tầng C (CEL-191): mã + số lần, chỉ đo, không viết lại */
  diemC?: { ma: string; dem: number }[];
  ketQua?: { soKyTu: number; soAmTiet: number; soClaim: number; maClaim: string[]; soChip: number };
  msTong: number;
  msTruyHoi: number;
  usdUocTinh?: number;
  /** Lượt trước bị bỏ vì sao (spec 2.3) */
  luotTruocBo?: string;
  /** Mã E### của lượt trước không còn xuất bản */
  canCuEMat?: number;
  /** Mã F### của lượt trước không dựng lại được */
  canCuFMat?: number;
  /** Nghiệm lý T### (CEL-196, chỉ khi cờ bật): id / phiên bản / chế độ / số đếm — không câu nghĩa */
  nghiemLy?: {
    mode: 'tat' | 'bat';
    soDuyet: number;
    soKhop: number;
    soTrongGoi: number;
    biGo: string[];
    muc: { t: string; id: string; v: number; cheDo: string }[];
  };
  /** Lượt đọc lá số gốc: mã việc trong `quang-doc.ts`, không phải chữ của câu hỏi */
  goc?: string;
  /** Việc đang hỏi: mã trong `linh-vuc.ts`, không phải chữ của câu hỏi */
  linhVuc?: string;
  /** Câu "bao giờ": chấm kiểu gì, từ năm nào tới năm nào, đọc kỹ năm nào ("mo:2027-2032>2030") */
  quet?: string;
}

export const vetBat = (env: Env = process.env) => env.CELES_FOCUSED_TRACE === '1' && !laProductionThat(env);

/** Tiền ước tính theo `AI_GIA_VAO_USD` / `AI_GIA_RA_USD` (USD / 1 triệu token) — thiếu giá thì bỏ trống. */
export function usdUocTinh(lan: readonly LanGoiVet[], env: Env = process.env): number | undefined {
  const vao = Number(env.AI_GIA_VAO_USD);
  const ra = Number(env.AI_GIA_RA_USD);
  if (!(vao > 0) || !(ra > 0)) return undefined;
  const usd = lan.reduce((s, l) => s + ((l.tokVao ?? 0) * vao + (l.tokRa ?? 0) * ra) / 1e6, 0);
  return Math.round(usd * 1e6) / 1e6;
}

/** Số âm tiết ≈ số chữ cách nhau bằng khoảng trắng. */
export const demAmTiet = (s: string) => s.split(/\s+/u).filter(Boolean).length;

/** Trả true khi đã ghi. `ghi` chỉ test tiêm vào. */
export function ghiVetPreview(
  vet: VetPreview | undefined,
  env: Env = process.env,
  ghi: (dong: string) => void = (d) => console.info(d)
): boolean {
  if (!vet || !vetBat(env)) return false;
  ghi('[focused-vet] ' + JSON.stringify(vet));
  return true;
}
