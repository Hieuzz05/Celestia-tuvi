/**
 * KẾ THỪA CHỦ ĐỀ — đường Focused (CEL-186 vé B, cờ #2, mục 3).
 *
 * Bấm chip "Sang năm Đinh Mùi thì sao?" sau câu về tình cảm thì câu chip tự nó
 * không có chủ đề: planner ra `tong-quan` và đọc Mệnh. Server giữ chủ đề thay
 * người dùng, theo hai luật của chủ dự án:
 *   - câu mới TỰ CÓ chủ đề (hoặc người được hỏi) thì tin câu mới, không kế thừa;
 *   - kế thừa thì DỰNG LẠI cả kế hoạch, không vá từng trường.
 *
 * Dựng lại theo tinh thần 15 L1: lập kế hoạch cho câu ghép "<cung nguồn> + câu
 * chip" để lấy chủ đề, cung, truy vấn; trục thời gian lấy từ câu GỐC. Không lấy
 * thời gian từ câu ghép: "Phu Thê 2027 thì sao?" làm planner mất năm trần đứng
 * đầu, còn "2027 thì sao?" giữ được.
 *
 * Hàm thuần, không gọi model, không sửa planner dùng chung.
 */

import type { TinNhan } from '@/lib/ai/prompt';
import { lapKeHoach, lapKeHoachVoiChuDe, type KeHoachTruyVan } from '../planner';
import { ghepKeHoach, nhanDangDoiTuong, type DoiTuongCauHoi } from './doi-tuong';
import { khopCum } from './khop';
import { themChuNam } from './nam-tran';
import { cungCanXem, cungNguoiDungGoi, timLinhVuc, viecCuaNguoiHoi, type LinhVuc } from './linh-vuc';

type SaoTheoCung = Parameters<typeof lapKeHoach>[0]['saoTheoCung'];

export interface DauVaoKeThua {
  cauHoi: string;
  laTiepTuChip?: boolean;
  lichSu?: TinNhan[];
  saoTheoCung: SaoTheoCung;
  namXem?: number;
  thangXem?: number;
  /** Năm người hỏi gọi là "năm nay" (năm dương) — như `DauVaoPlanner.namNay` */
  namNay?: number;
  /** Tên cách cục của cung trọng tâm — lượt lập thứ hai, như đường STANDARD */
  tenCachCuc?: string[];
  /** Chọn cung theo bảng lĩnh vực (`linh-vuc.ts`). Tắt thì mọi thứ như cũ, từng chữ */
  theoLinhVuc?: boolean;
}

export interface KetQuaKeThua {
  keHoach: KeHoachTruyVan;
  doiTuong: DoiTuongCauHoi | null;
  /** Có kế thừa thì ghi câu nguồn — để vết, không vào prompt */
  keThuaTu?: string;
  /** Việc đang hỏi, theo bảng lĩnh vực */
  linhVuc?: LinhVuc;
  /** Cung phải đọc: người dùng gọi tên, hoặc cung của việc đang hỏi */
  cungChinh?: string;
}

/** Câu ngắn tới mức này mà không có chủ đề thì coi là câu nối tiếp. */
export const TRAN_AM_TIET_CAU_NGAN = 6;
/** "Vậy tháng 5 năm 2027 nên làm gì": mở bằng "vậy", "thế" là nói tiếp chuyện vừa rồi, dài hơn một chút vẫn thế */
const NOI_BANG_VAY = /^(?:vậy|thế|vay|the)(?!\p{L})/iu;
const TRAN_AM_TIET_CAU_VAY = 14;
/** Chỉ lùi chừng này lượt người dùng: xa hơn thì chủ đề cũ không còn là ngữ cảnh. */
const SO_LUOT_LUI = 4;

export const soAmTiet = (s: string) => s.split(/[^\p{L}\p{M}\d]+/u).filter(Boolean).length;

/** Câu tự đứng được: có chủ đề cụ thể, hoặc nói về một người cụ thể. */
function coChuDeRieng(keHoach: KeHoachTruyVan, doiTuong: DoiTuongCauHoi | null): boolean {
  return !!doiTuong || keHoach.chuDe !== 'tong-quan';
}

/* ------------------------------------------------- chỉnh chủ đề (TOPIC) */

/*
 * Hai chỗ bảng dùng chung đọc lệch mà sửa ở planner thì đổi cả STANDARD và xả
 * đệm (`PHIEN_BAN_PLANNER`), nên chỉnh ở đây, chỉ đường Focused đọc:
 *   TOPIC-01 "bản thân tôi … công việc": "bản thân" là bí danh của Mệnh, Mệnh
 *     đứng trước nên thắng, câu ra tổng quan. "Bản thân" chỉ là người hỏi tự
 *     xưng — bỏ nó đi thì phần còn lại nói đúng chủ đề.
 *   TOPIC-02 "nhà cửa / chỗ ở / chuyển nhà / ra ở riêng": chuyện nơi ở là gia
 *     đạo (Điền Trạch), không phải tài chính.
 *   TOPIC-03 mua nhà / bất động sản / vay / đầu tư / giá trị tài sản: vẫn là
 *     tài chính — không chỉnh.
 */
const BAN_THAN = 'bản thân';
const BAN_THAN_KD = 'ban than';
const NHA_O = 'nhà cửa|chỗ ở|nơi ở|chuyển nhà|dọn nhà|ra ở riêng|ở riêng|nhà ở';
const NHA_O_KD = 'nha cua|cho o|noi o|chuyen nha|don nha|ra o rieng|o rieng|nha o';
const NHA_TIEN =
  'mua nhà|bán nhà|mua đất|bán đất|bất động sản|bđs|vay tiền|vay nợ|vay ngân hàng|vay mua|vay vốn|đi vay|thế chấp|trả góp|đầu tư|giá nhà|giá trị|tài sản|đất đai|tiền|sổ đỏ|cho thuê';
const NHA_TIEN_KD =
  // Không có "vay" / "tien" trần: gõ không dấu "vậy", "thuận tiện" cũng ra hai chữ đó.
  'mua nha|ban nha|mua dat|ban dat|bat dong san|bds|vay tien|vay no|vay ngan hang|vay mua|vay von|di vay|the chap|tra gop|dau tu|gia nha|gia tri|tai san|dat dai|tien bac|tien nha|tien mua|tien thue|so do|cho thue';
/** Cung khác ngoài hai cung này được gọi tên thì người hỏi đã tự chọn chỗ nhìn — không chỉnh. */
const CUNG_NHA = new Set(['Điền Trạch', 'Mệnh']);

type DauVaoLap = Omit<DauVaoKeThua, 'laTiepTuChip' | 'lichSu'>;

/** `lapKeHoach` + hai chỉnh chủ đề của Focused. Thuần, không gọi model. */
/**
 * Năm gọi bằng tiếng Anh ("in 2025", "for 2027"): planner chỉ đọc tiếng Việt nên bỏ
 * qua, mốc rơi về năm đang xem — câu "How was my health in 2025?" trên lá số sinh
 * 2026 lọt chặn trước ngày sinh rồi hết câu có căn cứ (502). Vá ở lớp Focused, không
 * đổi bảng planner (PHIEN_BAN_PLANNER giữ nguyên, STANDARD không đổi).
 */
const NAM_EN = /\b(?:in|for|during|of|by|year)\s+((?:19|20)\d{2})\b|^(?:will|was|is|how)\b[^?]*?\b((?:19|20)\d{2})\b/i;

export function lapKeHoachChinh(vaoTho: DauVaoLap): KeHoachTruyVan {
  const vao = { ...vaoTho, cauHoi: vaoTho.namXem ? themChuNam(vaoTho.cauHoi, vaoTho.namXem) : vaoTho.cauHoi };
  const ke = lapKeHoachChinhVi(vao);
  if (ke.namMucTieu !== undefined || ke.phamViThoiGian === 'giai-doan') return ke;
  const m = NAM_EN.exec(vao.cauHoi);
  if (!m) return ke;
  return { ...ke, namMucTieu: Number(m[1] ?? m[2]), phamViThoiGian: ke.phamViThoiGian === 'thang' ? 'thang' : 'nam' };
}

function lapKeHoachChinhVi(vao: DauVaoLap): KeHoachTruyVan {
  const p = { cauHoi: vao.cauHoi, saoTheoCung: vao.saoTheoCung, tenCachCuc: vao.tenCachCuc, namXem: vao.namXem, thangXem: vao.thangXem, namNay: vao.namNay };
  const goc = lapKeHoach(p);
  const cung = goc.thucThe.filter((t) => t.loai === 'PALACE').map((t) => t.ten);

  if (cung[0] === 'Mệnh' && khopCum(vao.cauHoi, BAN_THAN, BAN_THAN_KD)) {
    const bo = vao.cauHoi.replace(/b[aả]n\s+th[aâ]n/giu, ' ').replace(/\s+/g, ' ').trim();
    const ke = lapKeHoach({ ...p, cauHoi: bo });
    if (ke.chuDe !== 'tong-quan') return ke;
  }

  if (
    khopCum(vao.cauHoi, NHA_O, NHA_O_KD) &&
    !khopCum(vao.cauHoi, NHA_TIEN, NHA_TIEN_KD) &&
    cung.every((c) => CUNG_NHA.has(c)) &&
    (goc.chuDe === 'tai-chinh' || goc.chuDe === 'tong-quan' || goc.chuDe === 'gia-dao')
  ) {
    // Gọi tên Điền Trạch đứng đầu để cung trọng tâm (cách cục, lối đi) là Điền Trạch, không phải Phụ Mẫu.
    return lapKeHoachVoiChuDe({ ...p, cauHoi: cung.includes('Điền Trạch') ? vao.cauHoi : `Điền Trạch ${vao.cauHoi}` }, 'gia-dao');
  }
  return goc;
}

type ViecCuaCau = Omit<KetQuaKeThua, 'keThuaTu'>;

/**
 * Cung phải đọc cho câu này. Sáu chủ đề của planner quá thô cho việc đó (hùn vốn, mua xe,
 * vay nợ đều ra Tài Bạch), nên người dùng gọi tên cung thì đọc đúng cung ấy, không thì theo
 * bảng lĩnh vực. Mốc thời gian, ý định và thực thể vẫn của câu gốc; chỉ chủ đề, cung và câu
 * tìm sách đổi theo việc.
 */
export function docViec(vao: DauVaoLap, goc: KeHoachTruyVan, doiTuong: DoiTuongCauHoi | null): ViecCuaCau {
  const giu: ViecCuaCau = { keHoach: goc, doiTuong };
  if (!vao.theoLinhVuc || (doiTuong && !viecCuaNguoiHoi(vao.cauHoi))) return giu;
  const goi = cungNguoiDungGoi(vao.cauHoi);
  if (goi) return doiTuong ? giu : { ...giu, cungChinh: goi };
  const lv = timLinhVuc(vao.cauHoi, goc.chuDe);
  if (!lv) return giu;
  const cung = cungCanXem(lv);
  const { saoTheoCung, tenCachCuc, namXem, thangXem, namNay } = vao;
  const tim = lapKeHoachVoiChuDe({ cauHoi: `${cung[0]} ${vao.cauHoi}`, saoTheoCung, tenCachCuc, namXem, thangXem, namNay }, lv.chinh.chuDe);
  return {
    keHoach: {
      ...goc,
      chuDe: lv.chinh.chuDe,
      chacChan: true,
      cungLienQuan: cung,
      truyVan: tim.truyVan,
      truyVanTuKhoa: tim.truyVanTuKhoa,
      cumTuKhoa: tim.cumTuKhoa,
    },
    doiTuong: null,
    linhVuc: lv.chinh,
    cungChinh: cung[0],
  };
}

/** Câu chỉ nói tâm trạng ("Mệt quá, bao giờ đỡ?") thì còn phải xem nó nối câu nào. */
const tuCoViec = (goc: KeHoachTruyVan, v: ViecCuaCau) =>
  coChuDeRieng(goc, v.doiTuong) || (!!v.cungChinh && !v.linhVuc?.moHo);

function timNguon(vao: DauVaoKeThua): (ViecCuaCau & { cau: string }) | null {
  const cuaNguoiDung = (vao.lichSu ?? []).filter((t) => t.vaiTro === 'nguoi-dung').map((t) => t.noiDung.trim());
  // Route có thể đã nhét câu đang hỏi vào cuối lịch sử — bỏ nó, đừng tự kế thừa chính mình.
  if (cuaNguoiDung.length && cuaNguoiDung[cuaNguoiDung.length - 1] === vao.cauHoi.trim()) cuaNguoiDung.pop();
  for (const cau of cuaNguoiDung.slice(-SO_LUOT_LUI).reverse()) {
    const vaoCau = { ...vao, cauHoi: cau };
    const goc = lapKeHoachChinh(vaoCau);
    const viec = docViec(vaoCau, goc, nhanDangDoiTuong(cau));
    if (tuCoViec(goc, viec)) return { ...viec, cau };
  }
  return null;
}

export function lapKeHoachFocused(vao: DauVaoKeThua): KetQuaKeThua {
  const gocTho = lapKeHoachChinh(vao);
  const viec = docViec(vao, gocTho, nhanDangDoiTuong(vao.cauHoi));
  const { keHoach: goc, doiTuong } = viec;

  const datGhep = (dt: DoiTuongCauHoi) =>
    ghepKeHoach(
      goc,
      lapKeHoach({ cauHoi: `${dt.cung} ${vao.cauHoi}`, saoTheoCung: vao.saoTheoCung, tenCachCuc: vao.tenCachCuc, namXem: vao.namXem, thangXem: vao.thangXem, namNay: vao.namNay }),
      dt
    );

  // Luật 1: câu mới tự có chủ đề thì tin câu mới.
  if (tuCoViec(gocTho, viec)) return doiTuong ? { keHoach: datGhep(doiTuong), doiTuong } : viec;

  const laCauNoi = vao.laTiepTuChip === true || soAmTiet(vao.cauHoi) <= TRAN_AM_TIET_CAU_NGAN || (NOI_BANG_VAY.test(vao.cauHoi.trim()) && soAmTiet(vao.cauHoi) <= TRAN_AM_TIET_CAU_VAY);
  if (!laCauNoi) return viec;

  const nguon = timNguon(vao);
  if (!nguon) return viec;

  // Luật 2: dựng lại cả kế hoạch. Người được hỏi đi theo nguồn: "Sang năm thì
  // sao?" sau câu về con vẫn là câu về con.
  if (nguon.doiTuong) {
    const keHoach = { ...datGhep(nguon.doiTuong), chuDe: nguon.keHoach.chuDe, chacChan: true };
    return { keHoach, doiTuong: nguon.doiTuong, keThuaTu: nguon.cau };
  }
  const { linhVuc, cungChinh } = nguon;
  const cungNguon = cungChinh ?? nguon.keHoach.cungLienQuan[0];
  const ghep = lapKeHoach({
    cauHoi: cungNguon ? `${cungNguon} ${vao.cauHoi}` : vao.cauHoi,
    saoTheoCung: vao.saoTheoCung,
    tenCachCuc: vao.tenCachCuc,
    namXem: vao.namXem,
    thangXem: vao.thangXem,
    namNay: vao.namNay,
  });
  const keHoach: KeHoachTruyVan = {
    ...ghep,
    chuDe: nguon.keHoach.chuDe,
    chacChan: true,
    // Trục thời gian và ý định: của câu gốc.
    yDinh: goc.yDinh,
    lopHan: goc.lopHan,
    phamViThoiGian: goc.phamViThoiGian,
    namMucTieu: goc.namMucTieu,
    thangMucTieu: goc.thangMucTieu,
    ...(linhVuc ? { cungLienQuan: nguon.keHoach.cungLienQuan } : {}),
  };
  return { keHoach, doiTuong: null, keThuaTu: nguon.cau, linhVuc, cungChinh };
}
