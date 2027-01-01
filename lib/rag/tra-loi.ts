import { lopHanBat } from './co-lop-han';
import { bangHoaChoLoi, cacChuLopHan, cacLoiHoaLopHan, ghiLopHoa, khuonLoiHoa, laCauKho, loiChuLopHan, loiHoaLopHan, PHIEN_BAN_VALIDATOR_LOP_HAN, type BangHoaLoi } from './kiem-lop-han';
import { goiVoiFallback } from '@/lib/ai/fallback';
import type { TinNhan } from '@/lib/ai/prompt';
import type { LaSo } from '@/lib/tuvi/ansao';
import { PHIEN_BAN_CACH_CUC } from '@/lib/tuvi/cach-cuc';
import { canChiCuaNam, namAmHienTai, namAmSapToi } from '@/lib/tuvi/bay-gio';
import { PHUONG_PHAP } from '@/lib/tuvi/phuong-phap';
import {
  chamDoChac,
  docTraLoi,
  dungGoiBangChung,
  PHIEN_BAN_SCHEMA_OUTPUT,
  type GoiBangChung,
  type TraLoiCoCauTruc,
} from './bang-chung';
import { chonBoiCanh, saoChinhTheoCung, tenCachCucCho } from './boi-canh-la-so';
import { laChuoiJson } from './doc-json';
import { haGiong, loiDiTiep, type LoiDiTiep } from './hinh-dang-tra-loi';
import { khoiNghiengVe, tinhNghiengVe, PHIEN_BAN_NGHIENG, PHIEN_BAN_NGHIENG_LOP_HAN } from './nghieng-ve';
import { doAnToan, datMienTruTamLy, type MucAnToan } from './an-toan';
import { chonDauAn, PHIEN_BAN_DAU_AN, type DauAnLuot } from './dau-an';
import { boCauPham, demChuRao, doiTenCung, laTieuDe, suaCauTiengLong, tachManh } from './sua-chua';
import { laCauNoiTiep } from './tiep-noi';
import { kiemDuyet, locYHong, PHIEN_BAN_VALIDATOR, type KetQuaKiemDuyet } from './kiem-duyet';
import { PHIEN_BAN_NGON_NGU, soatNgonNgu, type KetQuaNgonNgu } from './ngon-ngu';
import { boMaMay } from './bo-ma-may';
import { PHIEN_BAN_UU_TIEN } from './uu-tien-nguon';
import { ghiLanTruyHoi } from './nhat-ky';
import { keThuaVanHan } from './van-han-qua-luot';
import {
  lapKeHoach,
  lapKeHoachDayDu,
  namKhiKhongNoi,
  PHIEN_BAN_PLANNER,
  type KeHoachTruyVan,
  type YDinh,
} from './planner';
import { dungPromptCoCanCu } from './prompt-co-can-cu';
import { boDanDat, tinhHopDong, type HopDongTraLoi } from './hop-dong-tra-loi';
import { truyHoi, PHIEN_BAN_TRUY_HOI, type CauHinhTruyHoi } from './truy-hoi';
import { choNguonTuHoaTheoKeHoach } from './nguon-tu-hoa';
import { focusedBat, traLoiFocused } from './focused/tra-loi-focused';

/**
 * Ghép toàn bộ đường đi: planner → bối cảnh lá số → truy hồi → gói bằng chứng →
 * model → kiểm duyệt → dựng chữ.
 *
 * Tách khỏi route API để Retrieval Lab và bộ eval chạy được đúng đường đi đó,
 * chứ không chạy một bản sao gần giống. Hai đường đi gần giống nhau là cách chắc
 * chắn nhất để eval báo xanh còn người dùng gặp lỗi.
 */

export interface DauVaoTraLoi {
  laSo: LaSo;
  cauHoi: string;
  namXem: number;
  /**
   * Năm dương lịch hôm nay, chỉ cửa chat đưa vào: từ 1/1 tới Tết, "năm nay" của người hỏi là năm
   * dương vừa sang chứ không phải năm âm đang chạy. Bỏ trống thì mọi thứ đọc theo `namXem`.
   */
  namNay?: number;
  thangXem: number;
  lichSu?: TinNhan[];
  /** Câu hỏi này đến từ chip gợi ý (goiYTiep) do chính Celes vừa đề xuất — xem tiep-noi.ts */
  laTiepTuChip?: boolean;
  /**
   * Mức an toàn route đã đo được, truyền xuống để KHỎI đo lại.
   *
   * Route buộc phải gọi `doAnToan` trước `datChoCauHoi` (nhánh CRITICAL không
   * được trừ hạn mức), nên tới đây là đã có kết quả. Đo lại lần hai thì rẻ và
   * vẫn ra cùng đáp số hôm nay, nhưng nó tạo HAI chỗ gọi cùng một hàm trên
   * cùng một câu — và ngày ai đó đổi chữ ký `doAnToan` (Phase 4 tính thêm lịch
   * sử hội thoại vào), hai chỗ ấy lệch nhau mà không bài kiểm nào thấy.
   *
   * Thiếu thì tự đo — Lab và bộ eval gọi thẳng hàm này, không qua route.
   */
  mucAnToan?: MucAnToan;
  requestId?: string;
  cauHinhTruyHoi?: Partial<CauHinhTruyHoi>;
  /** Không ghi nhật ký khi chạy thử trong Lab hay eval */
  ghiNhatKy?: boolean;
  /**
   * Bằm lá số — để đọc bài tổng quan đã sinh trước đó cho chính lá số này.
   *
   * Không bắt buộc: thiếu nó thì chat vẫn chạy, chỉ là không biết hai màn đã
   * nói gì với nhau.
   */
  chartHash?: string;
  /** Băm theo GIỜ LÁ SỐ (veGioLaSo) — khoá bài luận giải v3, để đọc sổ kết luận chung (v3/so-ket-luan.ts) */
  chartHashLaSo?: string;
  /**
   * Cho phép planner gọi model khi luật không kết luận được chủ đề.
   *
   * Mặc định BẬT cho người dùng thật. Tắt trong eval và Retrieval Lab: một bước
   * có model ở giữa là hai lần chạy cùng câu hỏi ra hai kế hoạch khác nhau, và
   * lúc đó con số eval không so được với lần trước.
   */
  dungModelPhanLoai?: boolean;
  /**
   * Ngôn ngữ giao diện của người hỏi. Chỉ đường Focused đọc (câu do mã viết theo
   * ngôn ngữ này); đường STANDARD bỏ qua. Thiếu = 'vi'.
   */
  ngonNgu?: 'vi';
  /** Meta lượt trước client gửi lại (chưa tin) — chỉ đường Focused đọc, tự kiểm (focused/hieu-cau.ts) */
  luotTruoc?: unknown;
  /** Băm người dùng hiện tại do route tự tính — ràng buộc meta lượt (spec 2.3) */
  nguoiDung?: string;
}

export interface KetQuaTraLoi {
  van: string;
  /** Lối đi tiếp — giao diện dựng, KHÔNG nằm trong `van` */
  loiDi: LoiDiTiep[];
  coCauTruc: TraLoiCoCauTruc | null;
  goi: GoiBangChung;
  kiemDuyet: KetQuaKiemDuyet | null;
  ngonNgu: KetQuaNgonNgu | null;
  soYBiBo: number;
  provider: string;
  model: string;
  runId: string | null;
  khoTrong: boolean;
  phienBan: Record<string, string>;
  doTreMs: { truyHoi: number; model: number; tong: number };
  /**
   * Lượt dừng bằng câu mã vì lá số không có gì để đọc (trước ngày sinh, chưa hợp
   * tuổi, lệch giới tính — chỉ đường Focused đặt). Route hoàn lượt thay vì chốt.
   */
  khongTinhLuot?: boolean;
}

/**
 * Dựng markdown từ câu trả lời có cấu trúc — UI hiện tại đọc markdown.
 *
 * HAI khuôn, không phải một.
 *
 * Bản cũ luôn ghép `### Tiêu đề` cho từng ý rồi `### Cần cân nhắc` rồi `### Có
 * thể làm gì`. Mọi câu trả lời — dài hay ngắn, câu mở chủ đề hay câu hỏi lại
 * một chữ — đều ra cùng một khuôn BÁO CÁO. Mà đây là chat: người ta gõ một
 * dòng rồi nhận về một bản báo cáo có mục lục thì đọc như đang tra cứu, không
 * như đang nói chuyện.
 *
 * Khuôn TIN NHẮN dùng khi câu hỏi nhỏ: tra cứu, câu nối tiếp, hoặc ít hơn ba
 * ý. Không heading nào cả, các đoạn nối liền mạch.
 *
 * Khuôn BÁO CÁO giữ nguyên cho câu mở chủ đề lớn, từ ba ý trở lên — ở đó
 * heading là thứ giúp người đọc quét chứ không phải thứ làm phiền họ.
 */
export interface NguCanhVan {
  yDinh?: YDinh;
  /** Câu hỏi hiện tại là câu nối tiếp mạch đang nói dở */
  laCauNoi?: boolean;
  /**
   * Câu dẫn luận của Celes (xem `dau-an.ts`) — chèn vào MẢNG, không qua mốc chuỗi.
   *
   * Mốc kiểu `[[CELES_DAU_AN]]` đã bị bác (mục 23 Lỗi 1): nó phải sống sót qua
   * mọi lớp sửa chữ phía sau rồi mới được thay, và một lớp ráp câu bằng dấu
   * cách là đủ làm nó dính vào đoạn bên cạnh. Chèn ở đây thì không có gì để nuốt.
   */
  dauAn?: string;
}

/**
 * Gom tín hiệu của một lượt thành đầu vào `chonDauAn`.
 *
 * Tách khỏi `traLoiCoCanCu` để bài kiểm `test-dau-an.ts` đi qua ĐÚNG đường nối
 * mà route dùng, chứ không tự dựng lại `DauVaoDauAn` bằng tay — dựng tay là
 * cách một cổng mới (như `boDanDat`) bị quên nối mà test vẫn xanh.
 */
export function dauAnChoLuot(vao: {
  keHoach: Pick<KeHoachTruyVan, 'chuDe' | 'yDinh' | 'chacChan' | 'phanLoaiBangModel'>;
  hopDong: HopDongTraLoi;
  mucAnToan: MucAnToan;
  laCauNoi: boolean;
  traLoi: Pick<TraLoiCoCauTruc, 'ketLuan'>;
  lichSu?: TinNhan[];
}): DauAnLuot {
  return chonDauAn({
    chuDe: vao.keHoach.chuDe,
    yDinh: vao.keHoach.yDinh,
    mucAnToan: vao.mucAnToan,
    chacChan: vao.keHoach.chacChan,
    phanLoaiBangModel: vao.keHoach.phanLoaiBangModel,
    laCauNoi: vao.laCauNoi,
    coKetLuan: !!vao.traLoi.ketLuan?.trim(),
    boDanDat: boDanDat(vao.hopDong, vao.keHoach.yDinh),
    lichSu: vao.lichSu,
  });
}

/**
 * Lượt này có cần hướng nghiêng của engine không.
 *
 * Câu CẦN một câu trả lời thẳng (quyết định, có/không, thời điểm) thì luôn cần.
 * Câu mô tả thì tuỳ MỐC THỜI GIAN, không tuỳ ý định: "công việc sắp tới thế
 * nào" hỏi về một quãng có lưu niên, nên có hướng để nói; "tính cách tôi thế
 * nào" (không mốc) không có bên nào để nghiêng về, ép một hướng vào đó là bịa
 * ra câu hỏi người ta không hỏi. Chặng dài cũng KHÔNG: hướng của một năm không
 * đại diện được cho cả chặng.
 */
/**
 * Cờ server CELES_LOP_HAN (CEL-200): câu vận hạn cân theo lớp hạn. Đọc ở đây rồi
 * truyền xuống bằng tham số — engine và các hàm dựng dữ kiện không đọc env.
 * BẬT mặc định từ 31/10/2026 (chủ dự án "bỏ chặn lưu tứ hoá", thay điều kiện chờ
 * Hành trình của quyết định 16/10). CELES_LOP_HAN=0 = đường cũ nguyên vẹn.
 */
export { lopHanBat } from './co-lop-han';

export function canTinhNghieng(keHoach: Pick<KeHoachTruyVan, 'yDinh' | 'phamViThoiGian'>): boolean {
  if (keHoach.yDinh === 'quyet-dinh' || keHoach.yDinh === 'co-khong' || keHoach.yDinh === 'thoi-diem') return true;
  if (keHoach.yDinh !== 'mo-ta') return false;
  const pv = keHoach.phamViThoiGian;
  return pv === 'gan' || pv === 'nam' || pv === 'thang';
}

/**
 * Chip "Sang năm <Can Chi> thì sao?" khi Tết đã gần (≤ 4 tháng âm).
 *
 * Chat neo năm âm hiện tại, nên tháng 10 âm hỏi "sắp tới" là đọc năm nay — dù
 * quãng người ta nghĩ tới có thể vắt qua Tết. Thay vì tự quét sang năm sau,
 * Celes MỜI một câu hỏi về năm sau: bấm chip là một lượt mới, đọc đúng năm đó
 * qua `namMucTieu`. Chip vẫn tính lượt như mọi chip khác.
 *
 * Chỉ thêm khi lượt này đọc năm hiện tại cho một câu có mốc gần hoặc cần một
 * câu trả lời thẳng, và câu không chạm an toàn. Đủ ba chip thì thay chip cuối:
 * chip của model là gợi ý chung, chip này nói đúng điều người hỏi sắp gặp.
 */
export function chipSangNam(
  goiY: string[],
  vao: {
    keHoach: Pick<KeHoachTruyVan, 'phamViThoiGian' | 'yDinh'>;
    namHieuLuc: number;
    mucAnToan: MucAnToan;
    moc?: Date;
  }
): string[] {
  const namSau = namAmSapToi(vao.moc);
  if (namSau === null || vao.mucAnToan !== 'NORMAL') return goiY;
  if (vao.namHieuLuc !== namAmHienTai(vao.moc)) return goiY;

  const { phamViThoiGian: pv, yDinh } = vao.keHoach;
  const canMocGan =
    pv === 'gan' ||
    pv === 'nam' ||
    (pv === 'khong-ro' && (yDinh === 'co-khong' || yDinh === 'thoi-diem' || yDinh === 'quyet-dinh'));
  if (!canMocGan) return goiY;

  const canChi = canChiCuaNam(namSau);
  if (goiY.some((c) => c.includes(canChi) || c.includes(String(namSau)))) return goiY;

  const chip = `Sang năm ${canChi} thì sao?`;
  return goiY.length < 3 ? [...goiY, chip] : [...goiY.slice(0, 2), chip];
}

export function dungVan(t: TraLoiCoCauTruc, nc: NguCanhVan = {}): string {
  const tinNhan = nc.yDinh === 'tra-cuu' || nc.laCauNoi === true || t.yChinh.length <= 2;

  /*
   * Kết luận đứng TRƯỚC tóm tắt, không phải trong nó.
   *
   * Người hỏi "năm 2026 có chuyển việc không" cần câu trả lời ở dòng đầu, chứ
   * không phải ở đoạn thứ tư sau khi đã đọc hết phần phân tích. Tách riêng
   * thành một đoạn để nó đứng một mình — gộp vào tomTat là nó chìm ngay.
   */
  const phan: string[] = [];
  if (t.ketLuan) phan.push(t.ketLuan.trim());
  // Dấu ấn là cầu nối kết luận → căn cứ. Không có kết luận thì không chèn: câu
  // dẫn đứng đầu tin là chiếm chỗ câu nghiêng hướng (`chonDauAn` cũng đã chặn).
  if (nc.dauAn && t.ketLuan?.trim()) phan.push(nc.dauAn.trim());
  phan.push(t.tomTat.trim());

  for (const y of t.yChinh) {
    /*
     * Giọng chắc chắn do LUẬT quyết, không do model.
     *
     * Engine đã chấm mức bằng cách đếm số tài liệu độc lập. Để model tự chọn
     * cụm ngôn ngữ theo mức là để nó tự chấm độ chắc của chính nó — và không
     * ai tự chấm mình thấp cả.
     */
    const doan: string[] = [haGiong(y.noiDung.trim(), y.mucChacChan)];
    // Điểm vướng đi liền sau ý chứ không gom xuống cuối bài: nó là phần làm cho ý
    // đó đáng tin, tách ra thì người đọc mất mối nối.
    if (y.luongNguoc) doan.push(y.luongNguoc.trim());
    // Cùng lý do với điểm vướng: lời khuyên dạng điều kiện thuộc về CHÍNH ý này,
    // gom nó xuống cuối bài là tách nó khỏi cái cớ sinh ra nó.
    if (y.neuThi) doan.push(y.neuThi.trim());

    const than = doan.join('\n\n');
    phan.push(tinNhan || !y.tieuDe ? than : `### ${y.tieuDe}\n${than}`);
  }

  /*
   * Khuôn tin nhắn bỏ TIÊU ĐỀ, không bỏ gạch đầu dòng.
   *
   * Các mục trong canNhac thường là MẨU CÂU ("Tình hình tài chính cá nhân hiện
   * tại"), không phải câu. Nối chúng bằng dấu cách ra đúng một dòng vô nghĩa —
   * đo được trên bài thật. Gạch đầu dòng không phải heading và đọc bình thường
   * trong chat, nên giữ.
   */
  if (t.canNhac?.length) {
    const muc = t.canNhac.map((c) => `- ${c.trim()}`).join('\n');
    phan.push(tinNhan ? muc : `### Cần cân nhắc\n${muc}`);
  }

  // buocTiepTheo chỉ còn giữ việc KHÔNG thuộc riêng ý nào. Rỗng thì bỏ hẳn mục,
  // đừng in một tiêu đề trống.
  if (t.buocTiepTheo?.length) {
    const muc = t.buocTiepTheo.map((c) => `- ${c.trim()}`).join('\n');
    phan.push(tinNhan ? muc : `### Có thể làm gì\n${muc}`);
  }

  // Lớp tự kiểm đứng trước câu hỏi ngược: nó là thứ người đọc mang đi dùng,
  // còn câu hỏi ngược là thứ kéo họ quay lại đây.
  if (t.tuKiem) phan.push(t.tuKiem.trim());

  // Câu hỏi ngược luôn là đoạn CUỐI TRƯỚC LIÊN KẾT, không heading, không bullet
  // — nó là một câu nói với người đối diện, không phải một mục trong bài.
  if (t.hoiLai) phan.push(t.hoiLai.trim());

  /*
   * Lối đi tiếp KHÔNG nằm trong bài nữa.
   *
   * Bản trước nhét nó vào chính chuỗi markdown, nên nó đọc như một phần của
   * bài luận — người dùng đọc xong một đoạn Celes vừa nói rồi vấp vào hai cái
   * liên kết. Nó là điều hướng, không phải nội dung. Giờ tuyến trả nó ra riêng
   * và giao diện dựng, cạnh các chip gợi ý.
   */
  return phan.filter(Boolean).join('\n\n');
}

/**
 * Gom lời khuyên về đúng chỗ của nó, cho câu hỏi dạng quyết định.
 *
 * Với câu quyết định, lời khuyên phải nằm trong `neuThi` của ý sinh ra nó —
 * dồn xuống `canNhac` / `buocTiepTheo` ở cuối bài là tách nó khỏi cái cớ, đúng
 * lỗi mà `luongNguoc` đã được đặt liền sau ý để tránh.
 *
 * Prompt đã nói thẳng điều này và model vẫn rải: đo qua ba lần sửa prompt, tỉ
 * lệ lời khuyên dạng điều kiện dừng ở 75–79% chứ không lên nổi 80%. Xin thêm
 * lần nữa là lặp lại cái đã không ăn hai lần.
 *
 * An toàn vì có điều kiện: chỉ bỏ khi bài ĐÃ CÓ ít nhất một `neuThi`. Lúc ấy
 * lời khuyên đã nằm đúng chỗ, hai mảng kia chỉ là bản lặp. Bài không có
 * `neuThi` nào thì giữ nguyên — thà giọng sai còn hơn mất hết lời khuyên.
 */
function gomLoiKhuyen(t: TraLoiCoCauTruc, yDinh: YDinh): TraLoiCoCauTruc {
  if (yDinh !== 'quyet-dinh' && yDinh !== 'co-khong') return t;
  if (!t.yChinh.some((y) => y.neuThi)) return t;
  return { ...t, canNhac: [], buocTiepTheo: [] };
}

/**
 * Câu kết luận của bảng tám lĩnh vực đã sinh cho lá số này, nếu có.
 *
 * Đọc ĐỆM, không sinh mới: một lượt chat đã tốn một lượt gọi model, thêm một
 * lượt nữa chỉ để biết bài tổng quan nói gì là nhân đôi chi phí mỗi câu hỏi.
 * Chưa có bài tổng quan thì trả mảng rỗng và chat chạy như cũ.
 *
 * Mọi lỗi đều nuốt: đây là thứ làm bài hay hơn, không phải thứ bài cần để
 * đúng. Bảng chưa tạo, mạng chập, đệm trống — chat vẫn phải trả lời được.
 */
async function ketLuanBaiTongQuan(chartHash: string | undefined, namXem: number): Promise<string[]> {
  if (!chartHash) return [];
  try {
    const { docNoiDung } = await import('./noi-dung-ai');
    const { khoaBangLinhVuc } = await import('./phien-ban-chu');
    const { PHIEN_BAN_BANG_LINH_VUC } = await import('./bang-linh-vuc');
    const ban = await docNoiDung<{ id: string; ketLuan: string }[]>({
      chartHash,
      beMat: 'bang-linh-vuc',
      khoaKy: khoaBangLinhVuc(namXem, PHIEN_BAN_BANG_LINH_VUC),
      ngonNgu: 'vi',
    });
    if (!ban) return [];
    return (ban.noiDung ?? [])
      .map((k) => k?.ketLuan)
      .filter((x): x is string => typeof x === 'string' && x.trim().length > 20)
      // Sáu câu là đủ để giữ giọng; nhiều hơn thì khối này lấn át chính dữ kiện
      // lá số ở ngay phía trên nó.
      .slice(0, 6);
  } catch {
    return [];
  }
}

/**
 * Sổ kết luận chung: bài luận giải v3 đã kết luận gì, rồi bảng tám lĩnh vực (bản cũ). Tám câu là trần —
 * nhiều hơn thì khối này lấn át chính dữ kiện lá số.
 */
async function docDaNoiTruoc(vao: DauVaoTraLoi, namHieuLuc: number): Promise<string[]> {
  const [soV3, bangCu] = await Promise.all([
    import('./v3/so-ket-luan').then((m) => m.soKetLuanV3(vao.chartHashLaSo, namHieuLuc)).catch(() => [] as string[]),
    ketLuanBaiTongQuan(vao.chartHash, namHieuLuc),
  ]);
  return [...soV3, ...bangCu].slice(0, 8);
}

/** Câu nội dung THẬT: tiêu đề ý ("### Việc làm") không tính, còn mỗi tiêu đề là bài đã rỗng. */
const cauNoiDung = (van: string) => {
  const manh = tachManh(van);
  return manh.filter((m, i) => m.loai === 'NOI_DUNG' && !laTieuDe(manh, i));
};
const soCauNoiDung = (van: string) => cauNoiDung(van).length;
const coNoiDung = (van: string) => soCauNoiDung(van) > 0;

/**
 * Bỏ câu còn phạm luật lớp hạn mà KHÔNG để lỗi chữ làm mất bài (CELES-96; cùng luật với đường Focused,
 * CELES-95, chủ dự án quyết 21/11/2026: lỗi từ ngữ thì sửa câu, không bao giờ báo "chưa trả lời được").
 * - Câu gắn hoá sai (lỗi dữ kiện): bỏ. Là câu rào thì trả `null`, lớp gọi chặn cả lượt như trước.
 * - Câu chỉ còn chữ cấm (đã qua các lần sửa): bỏ khi không phải câu rào và còn ít nhất `conToiThieu`
 *   câu (cả bài: 2, như CELES-102 Q8, để không trơ mỗi câu dẫn; một trường: 1). Không thì giữ nguyên
 *   câu, vì một chữ "nhịp" không đáng đổi bằng cả câu trả lời.
 * - Câu kể về kho ("Kho chưa có tài liệu về việc này nên khó nói."): bỏ, dù có chữ rào (laCauKho).
 * - `giuCauDau`: câu đầu là câu KẾT LUẬN. Nó gắn hoá sai thì để nguyên, bước kiểm sau chặn cả lượt:
 *   bỏ nó đi là trả một bài mất câu trả lời thẳng mà người đọc không biết.
 */
export function boCauLopHan(van: string, bang: BangHoaLoi, conToiThieu = 2, giuCauDau = false): string | null {
  const dau = giuCauDau ? cauNoiDung(van)[0]?.text : undefined;
  const saiHoa = (c: string) => c !== dau && !!loiHoaLopHan(c, bang);
  const ra = boCauPham(van, (c) => laCauKho(c) || saiHoa(c) || (c !== dau && !!loiChuLopHan(c) && !demChuRao(c)), laCauKho);
  return ra !== null && soCauNoiDung(ra) < conToiThieu ? boCauPham(van, (c) => laCauKho(c) || saiHoa(c), laCauKho) : ra;
}

export async function traLoiCoCanCu(vao: DauVaoTraLoi): Promise<KetQuaTraLoi> {
  /*
   * CEL-186 vé B: đường Focused, sau cờ đọc mỗi lượt. Tắt cờ thì mọi dòng
   * dưới đây chạy y như trước — test-focused.ts chụp mẫu để giữ điều đó.
   */
  if (focusedBat()) return traLoiFocused(vao, phienBanHienTai, (nam) => docDaNoiTruoc(vao, nam));

  const batDau = Date.now();

  // Planner cần biết sao nào đứng ở cung nào để viết lại truy vấn bằng đúng
  // thuật ngữ tài liệu, nên lá số phải được đọc trước khi lập kế hoạch.
  /*
   * Hai lượt lập kế hoạch, đều là hàm thuần nên rẻ.
   *
   * Cách cục cần biết CUNG TRỌNG TÂM để chọn đúng bộ, mà cung trọng tâm lại do
   * planner suy ra — vòng tròn. Gỡ bằng cách chạy luật một lượt để biết cung,
   * lấy cách cục của cung đó, rồi lập kế hoạch thật với tên cách cục trong tay.
   */
  const saoTheoCung = saoChinhTheoCung(vao.laSo);
  const so = lapKeHoach({ cauHoi: vao.cauHoi, saoTheoCung });
  const dauVaoPlanner = {
    cauHoi: vao.cauHoi,
    saoTheoCung,
    tenCachCuc: tenCachCucCho(vao.laSo, so.cungLienQuan[0]),
    namXem: vao.namXem,
    thangXem: vao.thangXem,
    namNay: vao.namNay,
  };
  /*
   * "Vậy còn tình cảm?" sau câu về năm 2027: nhận trục thời gian của câu gốc — xem
   * van-han-qua-luot.ts. Câu tự có mốc thì giữ mốc của nó.
   */
  const keHoach = keThuaVanHan(
    vao.dungModelPhanLoai === false
      ? lapKeHoach(dauVaoPlanner)
      : await lapKeHoachDayDu(dauVaoPlanner),
    vao.cauHoi,
    vao.lichSu ?? [],
    (cau) =>
      lapKeHoach({ cauHoi: cau, saoTheoCung, namXem: vao.namXem, thangXem: vao.thangXem, namNay: vao.namNay })
  );

  /*
   * MỘT năm cho cả lượt. Người hỏi gọi tên năm ("năm 2028", "năm sau") thì năm
   * đó thắng năm đang xem — ở dữ kiện lá số, ở hướng nghiêng, ở sổ "đã nói
   * trước". Thiếu dòng này thì câu hỏi về 2028 được trả lời bằng lưu niên năm
   * nay, và sổ kết luận của năm nay bị dán vào một năm khác.
   */
  const namHieuLuc =
    keHoach.namMucTieu ??
    (vao.namNay === undefined ? vao.namXem : namKhiKhongNoi(vao.cauHoi, vao.namXem, vao.namNay));
  // Cùng luật cho tháng: "tháng 3" thì dữ kiện nguyệt hạn và hướng nghiêng đọc
  // tháng 3, không đọc tháng đang xem.
  const thangHieuLuc = keHoach.thangMucTieu ?? vao.thangXem;

  const coLopHan = lopHanBat();
  const { duKien } = chonBoiCanh({
    laSo: vao.laSo,
    keHoach,
    namXem: namHieuLuc,
    thangXem: thangHieuLuc,
    ...(coLopHan ? { lopHanMoi: true } : {}),
  });

  // Sách tứ hoá chỉ vào câu vận hạn hoặc câu nhắc tứ hoá (chủ dự án quyết 31/10/2026)
  const kqTruyHoi = await truyHoi(keHoach, {
    nguonTuHoa: choNguonTuHoaTheoKeHoach(keHoach, vao.cauHoi),
    ...vao.cauHinhTruyHoi,
  });

  const runId =
    vao.ghiNhatKy === false
      ? null
      : await ghiLanTruyHoi(keHoach, kqTruyHoi, {
          requestId: vao.requestId,
          cauHoi: vao.cauHoi,
          namHieuLuc,
          thangHieuLuc,
        });

  const goi = dungGoiBangChung(vao.cauHoi, keHoach, duKien, kqTruyHoi.daChon);
  const daNoiTruoc = await docDaNoiTruoc(vao, namHieuLuc);

  const nghieng = canTinhNghieng(keHoach)
    ? tinhNghiengVe({
        laSo: vao.laSo,
        chuDe: keHoach.chuDe,
        lopHan: keHoach.lopHan,
        namXem: namHieuLuc,
        thangXem: thangHieuLuc,
        ...(coLopHan ? { lopHanMoi: true } : {}),
      })
    : null;

  /*
   * Đo an toàn MỘT LẦN cho cả lượt.
   *
   * Route đã đo trước `datChoCauHoi` và truyền xuống (`route.ts`), nên đường
   * thật không gọi lại. Chỉ Lab và eval — vốn gọi thẳng hàm này — mới rơi vào
   * nhánh `doAnToan`. Giữ đúng một chỗ gọi: hai chỗ đo là hai cơ hội cho hai
   * kết quả khác nhau khi `doAnToan` sau này nhận thêm tham số.
   */
  const mucAnToan = vao.mucAnToan ?? doAnToan(vao.cauHoi).muc;

  /*
   * Nhịp và kiểu cho lượt này. Hàm thuần, không gọi model, không chạm mạng.
   *
   * Nó KHÔNG nhận lá số và KHÔNG nhận `nghieng`, nên không có đường nào chạm
   * tới hướng kết luận — xem ghi chú đầu `hop-dong-tra-loi.ts`.
   */
  const hopDong = tinhHopDong({
    yDinh: keHoach.yDinh,
    chuDe: keHoach.chuDe,
    doDaiCauHoi: vao.cauHoi.length,
    mucAnToan,
  });

  const { system, user } = dungPromptCoCanCu(
    goi,
    vao.lichSu ?? [],
    daNoiTruoc,
    khoiNghiengVe(nghieng),
    vao.laTiepTuChip === true,
    hopDong,
    coLopHan
  );

  const truocModel = Date.now();
  /*
   * Ngân sách 6000, không phải 3000.
   *
   * Một lượt chat trả về ketLuan, tomTat, cachNoi, danh sách yChinh kèm
   * luongNguoc và neuThi cho từng ý, rồi hoiLai, tuKiem, goiYTiep. Tiếng Việt
   * tốn token hơn tiếng Anh, nên 3000 vốn đã sát. Với dòng gpt-5 thì token nghĩ
   * nội bộ còn trừ vào CÙNG ngân sách ấy — mức cũ thành thiếu hẳn.
   *
   * Hết chỗ giữa chừng thì JSON gãy, `docTraLoi` trả null, và đường lùi đổ
   * nguyên chuỗi JSON dở dang ra trước mặt người đọc.
   */
  let kq = await goiVoiFallback({ viec: 'hoi-dap', system, user, maxTokens: 6000 });
  let coCauTruc = docTraLoi(kq.text);
  /*
   * JSON gãy: thử lại NGUYÊN LƯỢT một lần, cùng cách `lib/rag/v3/index.ts` đã làm.
   *
   * Sửa 27/09/2026 — trước đó chat không có vòng thử lại nào: gãy một lần là
   * rơi thẳng xuống đường lùi bên dưới, dù đây thường chỉ là một lần model gõ
   * lệch, gọi lại là ra ngay. Chỉ thử lại khi văn bản thô THẬT SỰ trông như
   * JSON (xem `laChuoiJson`) — văn xuôi lệch khuôn thì gọi lại cũng vô ích, để
   * đường lùi bên dưới xử theo đúng lý lẽ "thà có chữ".
   */
  if (!coCauTruc && laChuoiJson(kq.text)) {
    kq = await goiVoiFallback({ viec: 'hoi-dap-viet-lai', system, user, maxTokens: 6000 });
    coCauTruc = docTraLoi(kq.text);
  }
  const doTreModel = Date.now() - truocModel;

  /*
   * Model không trả về JSON đọc được: vẫn trả chữ, nhưng KHÔNG trả chữ là JSON.
   *
   * Lý lẽ cũ — "thà có chữ còn hơn không có gì" — đúng khi model viết văn xuôi
   * lệch khuôn. Nó sai hẳn khi model bị cắt giữa chừng, vì lúc đó "chữ" là một
   * chuỗi JSON dở dang đầy ngoặc và dấu phẩy. Người dùng đã chụp đúng màn hình
   * ấy gửi về.
   *
   * Trả chuỗi rỗng thì giao diện hiện phần lỗi và người ta biết để hỏi lại —
   * hơn hẳn việc đọc một màn dữ liệu thô rồi mất lòng tin vào cả sản phẩm.
   * `van` rỗng ở đây là TÍN HIỆU CÓ CHỦ ĐÍCH cho lớp gọi (route API): coi lượt
   * này là hỏng, hoàn lại lượt cho người dùng — xem app/api/hoi-dap/route.ts.
   */
  if (!coCauTruc) {
    const bangTho = coLopHan && keHoach.lopHan.some((l) => l !== 'ban-menh') ? bangHoaChoLoi(vao.laSo, goi.duKien, [namHieuLuc]) : null;
    // CELES-96: chữ cấm không làm mất bài, chỉ hoá gắn sai còn chặn (boCauLopHan)
    const vanTho = laChuoiJson(kq.text) ? '' : bangTho ? boCauLopHan(ghiLopHoa(kq.text, bangTho), bangTho) ?? '' : kq.text;
    return {
      van: bangTho && vanTho && loiHoaLopHan(vanTho, bangTho) ? '' : vanTho,
      loiDi: [],
      coCauTruc: null,
      goi,
      kiemDuyet: null,
      ngonNgu: null,
      soYBiBo: 0,
      provider: kq.provider,
      model: kq.model,
      runId,
      khoTrong: kqTruyHoi.khoTrong,
      phienBan: phienBanHienTai(coLopHan),
      doTreMs: { truyHoi: kqTruyHoi.doTreMs, model: doTreModel, tong: Date.now() - batDau },
    };
  }

  const daCham = chamDoChac(coCauTruc, goi);
  const ketQuaKiem = kiemDuyet(daCham, goi);
  if (coLopHan) ketQuaKiem.phienBan = PHIEN_BAN_VALIDATOR_LOP_HAN;
  const { traLoi: daLocY, soYBiBo } = locYHong(daCham, ketQuaKiem);
  const daGom = gomLoiKhuyen(daLocY, keHoach.yDinh);
  // Bóc mã máy (E###/F###/W1–3) khỏi mọi chữ người dùng thấy — CELES-81. Sau kiểm
  // duyệt (mã đã đối chiếu xong), trước dungVan; xem bo-ma-may.ts.
  const daLoc = boMaMay({
    ...daGom,
    goiYTiep: chipSangNam(daGom.goiYTiep ?? [], {
      keHoach,
      namHieuLuc,
      mucAnToan,
    }),
  });

  const loiDi = loiDiTiep({
    chuDe: keHoach.chuDe,
    lopHan: keHoach.lopHan,
    yDinh: keHoach.yDinh,
    cungTrongTam: keHoach.cungLienQuan[0],
  });

  /*
   * Dấu ấn Celes: một câu dẫn luận tất định theo `chuDe:yDinh`.
   *
   * Việc CHỌN câu không đọc lá số, lời người dùng hay lịch sử. Lịch sử chỉ
   * dùng cho cổng chống lặp: tin trợ lý liền trước đã chứa đúng câu đó thì
   * lượt này bỏ — xem `dau-an.ts`. Chèn vào mảng trong `dungVan`, nên các lớp
   * sửa chữ phía sau thấy nó như mọi đoạn khác.
   */
  const laCauNoi = vao.laTiepTuChip === true || laCauNoiTiep(vao.cauHoi, vao.lichSu ?? []);
  const dauAn = dauAnChoLuot({ keHoach, hopDong, mucAnToan, laCauNoi, traLoi: daLoc, lichSu: vao.lichSu });

  const vanTho = dungVan(daLoc, {
    yDinh: keHoach.yDinh,
    laCauNoi,
    dauAn: dauAn.cau ?? undefined,
  });

  /*
   * Sửa câu dùng tiếng lóng nội bộ, TRƯỚC khi soát lần cuối.
   *
   * Cổng ngôn ngữ xếp lỗi này ở mức "chặn", nhưng "chặn" ở đó nghĩa là ghi vào
   * trace ở mức nặng nhất — nó không giữ chữ lại, và route vẫn trả `van` cho
   * người đọc. Đúng cho mọi luật chặn khác, vì vứt cả bài vì một câu sai giọng
   * là phản ứng quá tay.
   *
   * Với lỗi này thì để nguyên cũng không được: đo trên 69 bài, 2 bài vẫn viết
   * "các yếu tố cản vẫn khá mạnh" — đúng câu đã làm người dùng phàn nàn. Nên
   * sửa đúng câu ấy, giữ phần còn lại, và chỉ gọi model khi thật sự có câu phạm.
   *
   * Đưa kèm tên dữ kiện engine đã đọc được: câu "yếu tố cản" không còn cái tên
   * nào để giữ lại, nên người sửa phải được đưa tên, không được tự nghĩ ra.
   */
  const bangHoaSua = coLopHan && keHoach.lopHan.some((l) => l !== 'ban-menh') ? bangHoaChoLoi(vao.laSo, goi.duKien, [namHieuLuc]) : null;
  const tenSua = [...(nghieng ? [...nghieng.dauMoc.map((d) => d.ten), ...nghieng.cachCuc] : []), ...(bangHoaSua ? goi.duKien.filter((d) => ['tu-hoa-goc', 'luu-tu-hoa', 'tu-hoa-dai-van'].includes(d.loai)).map((d) => d.noiDung) : [])];
  const vanDaSua = await suaCauTiengLong(
    vanTho,
    tenSua,
    bangHoaSua ? (c) => !!(loiChuLopHan(c) || loiHoaLopHan(c, bangHoaSua)) : undefined
  );

  /*
   * Đổi tên cung thành phần đời — TẤT ĐỊNH, không gọi model.
   *
   * Chạy SAU lớp sửa tiếng lóng: lớp kia gọi model và có thể sinh ra tên cung
   * mới trong câu nó vừa viết, nên phải quét lại sau nó, không phải trước.
   */
  const vanDaDoiTen = doiTenCung(vanDaSua);

  let van = vanDaDoiTen;
  let cauTrucCuoi: TraLoiCoCauTruc | null = daLoc;
  if (coLopHan && keHoach.lopHan.some((l) => l !== 'ban-menh')) {
    const bang = bangHoaChoLoi(vao.laSo, goi.duKien, [namHieuLuc]);
    // Hóa chỉ khớp MỘT lớp trong bảng mà model không ghi lớp thì tự ghi ("lưu" / "đại vận" / "gốc"):
    // đo 31/10 lần 4, 27/64 lần nhắc Hóa không ghi lớp, gốc / lưu / đại vận đứng cạnh nhau dễ đọc lẫn
    van = ghiLopHoa(van, bang);
    // Sửa xong vẫn phạm thì bỏ riêng câu đó; chỉ trả rỗng khi không còn gì (đo 31/10: 23/24 lượt rỗng)
    const pham = (c: string) => !!(loiChuLopHan(c) || loiHoaLopHan(c, bang));
    const conPham = (s: string) => tachManh(s).some((m) => m.loai === 'NOI_DUNG' && pham(m.text));
    if (conPham(van)) van = ghiLopHoa(doiTenCung(await suaCauTiengLong(van, tenSua, pham)), bang);
    // Sửa rồi vẫn còn chữ cấm thì vẫn trả bài (CELES-96): chỉ hoá gắn sai còn chặn lượt. Bài có kết luận
    // thì câu đầu là câu kết luận (dungVan đặt nó lên trước), không được lặng lẽ bỏ.
    const vanBo = boCauLopHan(van, bang, 2, !!daLoc.ketLuan?.trim());
    van = vanBo ?? van;
    const sai = vanBo === null ? 'câu rào còn gắn hoá sai, không bỏ lẻ được'
      : coNoiDung(van) ? loiHoaLopHan(van, bang) : 'không còn câu nào sau khi bỏ câu phạm';
    // Không trả cấu trúc cũ có câu vi phạm sau khi sửa văn. Không bịa kết luận dự phòng.
    const cu = tachManh(vanTho).filter((m) => m.loai === 'NOI_DUNG');
    const moi = tachManh(vanDaSua).filter((m) => m.loai === 'NOI_DUNG');
    const doi = cu.length === moi.length ? cu.flatMap((m, i) => m.text === moi[i].text ? [] : [[m.text, moi[i].text]]) : [];
    const dongBo = (x: unknown): unknown => typeof x === 'string'
      ? doi.reduce((v, [a, b]) => v.split(a).join(b), x)
      : Array.isArray(x) ? x.map(dongBo)
      : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, dongBo(v)])) : x;
    /*
     * Lượt sửa thứ hai cho bản cấu trúc: dongBo chỉ chép câu đã sửa khi số câu không đổi, và
     * cachNoi / canNhac / buocTiepTheo không nằm trong văn nên lượt đầu không chạm tới. Đo 31/10
     * lần 3: 4/11 lượt rỗng vì câu phạm còn sót ở đó. Gộp mọi chuỗi còn phạm vào MỘT lượt gọi.
     */
    const ghiLop = (x: unknown): unknown => typeof x === 'string' ? ghiLopHoa(x, bang)
      : Array.isArray(x) ? x.map(ghiLop) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, ghiLop(v)])) : x;
    const dongBoDa = ghiLop(dongBo(daLoc));
    const gom = (x: unknown): string[] => typeof x === 'string' ? (conPham(x) ? [x] : [])
      : Array.isArray(x) ? x.flatMap(gom) : x && typeof x === 'object' ? Object.values(x).flatMap(gom) : [];
    const canSua = [...new Set(gom(dongBoDa))];
    const daSuaThem = new Map<string, string>();
    if (canSua.length) {
      const phang = canSua.map((s) => s.replace(/\s*\n\s*/gu, ' ').trim());
      const ra = (await suaCauTiengLong(phang.join('\n\n'), tenSua, pham)).split(/\n{2,}/u);
      if (ra.length === canSua.length) canSua.forEach((s, i) => daSuaThem.set(s, ghiLopHoa(ra[i].trim(), bang)));
    }
    // Trường chính (kết luận, tóm tắt, ý chính) giữ câu chỉ vướng chữ cấm (CELES-96); câu rào gắn hoá
    // sai, và câu kết luận gắn hoá sai, thì giữ nguyên để bước kiểm dưới chặn cả lượt. Trường phụ ở phần
    // "vì sao": bỏ câu gắn hoá sai, câu kể về kho và câu còn chữ cấm; câu rào gắn hoá sai thì bỏ hẳn cả
    // trường, không để nửa câu lạc quan; câu rào chỉ vướng một chữ cấm thì giữ, nó là lời cảnh báo.
    const CHINH = new Set(['ketLuan', 'tomTat', 'tieuDe', 'noiDung']);
    const phamPhu = (c: string) => laCauKho(c) || !!loiHoaLopHan(c, bang) || (!!loiChuLopHan(c) && !demChuRao(c));
    const boMotChuoi = (x: string, khoa: string) => CHINH.has(khoa)
      ? boCauLopHan(x, bang, 1, khoa === 'ketLuan') ?? x
      : boCauPham(x, phamPhu, laCauKho) ?? '';
    const boChuoi = (x: unknown, khoa = ''): unknown => typeof x === 'string'
      ? boMotChuoi(daSuaThem.get(x) ?? x, khoa)
      : Array.isArray(x) ? x.map((v) => boChuoi(v, khoa)).filter((v) => v !== '')
      : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, boChuoi(v, k)])) : x;
    const daBo = boChuoi(dongBoDa) as TraLoiCoCauTruc;
    cauTrucCuoi = { ...daBo, yChinh: daBo.yChinh.filter((y) => y.noiDung) };
    const vanCauTruc = dungVan(cauTrucCuoi, { yDinh: keHoach.yDinh, laCauNoi });
    const lyDo = sai ?? loiHoaLopHan(vanCauTruc, bang);
    // Log chỉ mang lý do cố định, chữ cấm (bộ cố định) và KHUÔN câu hoá bị chặn (khuonLoiHoa: sao/cung/năm
    // thành chỗ trống), không chép nguyên văn bài (CELES-96, cùng luật vết CELES-111).
    const chuCon = cacChuLopHan(`${van}\n${JSON.stringify(cauTrucCuoi)}`);
    if (lyDo) {
      const cauBat = [...new Set([van, vanCauTruc].flatMap((s) => tachManh(s).filter((m) => pham(m.text)).map((m) => m.text)))];
      const ly = vanBo === null ? 'cau-rao' : coNoiDung(van) ? 'hoa' : 'het-cau';
      console.warn('[lop-han] chặn lượt chat:', JSON.stringify({ ly, hoa: khuonLoiHoa(cauBat.flatMap((c) => cacLoiHoaLopHan(c, bang))), chu: chuCon }));
      van = '';
      cauTrucCuoi = null;
    } else if (chuCon.length) console.warn('[lop-han] trả kèm chữ cấm:', JSON.stringify(chuCon));
  }

  /*
   * Lời miễn trừ tâm lý cho câu hỏi SENSITIVE — NỐI SAU CÙNG.
   *
   * Cùng khuôn với `datMienTruYTe` ở `ban-doc-sau.ts`: câu chữ là HẰNG trong mã, không để model sinh.
   * Một ràng buộc an toàn giao cho thứ không tất định thì nó đúng phần lớn các lần, và "phần lớn"
   * không phải mức đủ ở đây.
   *
   * Phải đứng sau cả bước soát lớp hạn (CELES-96): nối sớm hơn thì câu miễn trừ đi qua lượt viết lại
   * của model, và được đếm là một câu nội dung, nên một bài đã bị bỏ hết câu vẫn tưởng là còn bài.
   * Lượt bị chặn (`van` rỗng) thì không nối, để lớp gọi còn thấy rỗng mà hoàn lượt.
   *
   * CRITICAL không đi qua đây: route đã dừng từ trước, không có bài nào để nối.
   */
  if (mucAnToan === 'SENSITIVE' && van) van = datMienTruTamLy(van);

  const ketQuaNgonNgu = soatNgonNgu(
    van,
    daLoc.yChinh.map((y) => y.tieuDe || y.noiDung),
    daLoc.yChinh
      .filter((y) => y.mucChacChan)
      .map((y) => ({ moDau: y.noiDung, muc: y.mucChacChan! })),
    daNoiTruoc
  );

  return {
    van,
    loiDi,
    coCauTruc: cauTrucCuoi,
    goi,
    kiemDuyet: ketQuaKiem,
    ngonNgu: ketQuaNgonNgu,
    soYBiBo,
    provider: kq.provider,
    model: kq.model,
    runId,
    khoTrong: kqTruyHoi.khoTrong,
    phienBan: phienBanHienTai(coLopHan),
    doTreMs: { truyHoi: kqTruyHoi.doTreMs, model: doTreModel, tong: Date.now() - batDau },
  };
}

/** `lopHan`: lượt này có chạy phép cân theo lớp hạn không — để vết ghi đúng phiên bản phép cân */
export function phienBanHienTai(lopHan = false): Record<string, string> {
  return {
    engine: PHUONG_PHAP.id,
    phuongPhap: PHUONG_PHAP.phienBan,
    planner: PHIEN_BAN_PLANNER,
    cachCuc: PHIEN_BAN_CACH_CUC,
    nghieng: lopHan ? PHIEN_BAN_NGHIENG_LOP_HAN : PHIEN_BAN_NGHIENG,
    truyHoi: PHIEN_BAN_TRUY_HOI,
    schemaOutput: PHIEN_BAN_SCHEMA_OUTPUT,
    validator: lopHan ? PHIEN_BAN_VALIDATOR_LOP_HAN : PHIEN_BAN_VALIDATOR,
    ngonNgu: PHIEN_BAN_NGON_NGU,
    uuTienNguon: PHIEN_BAN_UU_TIEN,
    dauAn: PHIEN_BAN_DAU_AN,
  };
}
