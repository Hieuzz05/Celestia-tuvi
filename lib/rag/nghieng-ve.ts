import { nhanDangCachCuc } from '@/lib/tuvi/cach-cuc';
import type { CapLuanHan } from '@/lib/tuvi/luan-han';
import {
  cungDaiVan,
  cungNguyetHan,
  cungTieuHan,
  luuTinhTheoNam,
  tamPhuongTuChinh,
  type Cung,
  type LaSo,
} from '@/lib/tuvi/ansao';
import { CHINH_TINH, type Sao } from '@/lib/tuvi/constants';
import { khopLuatToHop } from '@/lib/tuvi/luat-to-hop';
import { lopHan as bangLopHan, type HoaHan, type TenHoa } from '@/lib/tuvi/tu-hoa-han';
import { chieuSao, chieuSaoLuu, chieuTuanTriet, chieuTuHoaHan, phiaCuaChieu, type KetQuaChieu, type LyDo } from '@/lib/tuvi/chieu-sao';
import { KHUON, netSaoTheoChieu } from '@/lib/tuvi/quick-read-noi-dung';
import { mucNenGoc, type NenGoc } from '@/lib/tuvi/xep-cung-goc';
import { xetCungHan, type VaiCungHan } from './cung-han';
import { chotMuc, type LyMuc } from './muc-lop-han';
import { netHan } from './net-lop-han';
import type { ChuDe, LopHan } from './planner';

/**
 * DỮ KIỆN CỦA PHẦN ĐANG HỎI — thứ câu trả lời phải đứng lên trên.
 *
 * ---------------------------------------------------------------------------
 * VÌ SAO TỆP NÀY BỊ VIẾT LẠI
 *
 * Bản trước trả về hai thứ, và cả hai đều là thứ không được để người đọc nhìn
 * thấy: một CON SỐ đếm được ('7 yếu tố đỡ / 2 yếu tố cản') và một NHÃN viết sẵn
 * ('nghiêng rõ về phía đẩy tới'). Rồi prompt bảo model đặt thẳng nhãn ấy vào
 * câu. Model làm đúng thứ nó được bảo, và người dùng nhận về:
 *
 *   "Năm 2026 nghiêng rõ về phía đẩy tới: bảy yếu tố đang đỡ so với hai yếu tố
 *    cản ở phần tình cảm."
 *
 * Câu đó không sai. Nó chỉ không nói gì. "Đẩy tới" là đẩy cái gì, "yếu tố" là
 * yếu tố nào — người đọc không tra được, không đối chiếu được, và không có lý
 * do nào để tin. Đó là tiếng lóng nội bộ của engine rò thẳng ra mặt trước.
 *
 * Lỗi nằm ở thiết kế của tệp này, không ở model:
 *
 *   1. Đưa cho model một nhãn để DÁN, thay vì một hướng để TUÂN.
 *   2. Đưa CON SỐ làm bằng chứng chính. Con số là sổ sách nội bộ; bằng chứng
 *      của một bài luận Tử Vi là TÊN — tên sao, tên lớp hạn, tên cách cục.
 *   3. Và lỗi nặng nhất, ở tầng dưới: dữ kiện theo NĂM chưa bao giờ được tính
 *      cho phần đang hỏi. `luanHan` chỉ gắn lưu tinh vào cung trọng tâm, còn
 *      sáu lĩnh vực thì đọc cung của chúng ở tầng lá số gốc. Nên khi người ta
 *      hỏi "năm 2026 chuyện tình cảm thế nào", thứ đáng nói nhất — tiểu hạn rơi
 *      vào đâu, lưu tinh nào đang đóng ở đó — engine không hề tính. Có dặn model
 *      "nêu tên dữ kiện" thì nó cũng không có dữ kiện nào để nêu.
 *
 * ---------------------------------------------------------------------------
 * BẢN NÀY LÀM GÌ
 *
 * Đọc thẳng cung của phần đang hỏi, qua bốn lớp, và trả về DỮ KIỆN CÓ TÊN:
 *
 *   nền lá số  →  chính tinh, Tứ Hóa, phụ tinh có nét viết sẵn, Tuần/Triệt
 *   đại vận    →  quãng đang đi có đi qua cung ấy không
 *   năm        →  tiểu hạn có rơi vào đó không, và LƯU TINH của năm đóng ở đó
 *   tháng      →  chỉ khi câu hỏi hỏi tới tháng
 *
 * Hướng nghiêng vẫn do LUẬT tính, vẫn tất định — nhưng giờ nó tính từ chính
 * những dữ kiện được nêu tên, nên câu trả lời và lý do của nó là một. Bản cũ
 * đếm trên một tập, rồi đưa model một tập khác để viết.
 *
 * Con số không đi ra prompt nữa. Hướng cũng không đi ra dưới dạng một mệnh đề
 * chép được — nó đi ra dưới dạng một mã viết hoa kèm mô tả, để model phải tự
 * diễn đạt bằng lời của bài.
 *
 * ---------------------------------------------------------------------------
 * RANH GIỚI KHÔNG ĐỔI
 *
 *   Nghiêng về một bên, có tên dữ kiện đi kèm  →  BẮT BUỘC.
 *   Hứa một sự việc sẽ xảy ra                   →  vẫn cấm, `PHAN_QUYET` giữ nguyên.
 *
 * "Năm 2026 chuyện này nghiêng về hướng có" là nhận định, đối chiếu được.
 * "Tháng 5 bạn sẽ gặp người ấy" là lời hứa, không ai kiểm được.
 */

// CELES-72 (12/11/2026): logic đổi nhưng chủ dự án quyết KHÔNG sinh lại bài đã đệm, nên giữ số cũ.
export const PHIEN_BAN_NGHIENG = '2026.09.2';
/** Phép cân theo lớp hạn (CEL-200) — chỉ chạy khi cờ `CELES_LOP_HAN` bật; ghi vết riêng */
export const PHIEN_BAN_NGHIENG_LOP_HAN = '2026.12.3';

export type HuongNghieng = 'thuan-ro' | 'thuan-nhe' | 'can-bang' | 'can-nhe' | 'can-ro';

/** Lớp nào mang dữ kiện này tới */
export type LopDauMoc = 'nen' | 'dai-van' | 'nam' | 'thang';

/**
 * Một dữ kiện CÓ TÊN trên lá số.
 *
 * `ten` là thứ được phép gọi thẳng trong bài — tên sao, "Tuần", "Triệt". Đây là
 * ngoại lệ thứ hai của luật cấm thuật ngữ, cùng dạng với ngoại lệ cho tên cách
 * cục, và cùng một điều kiện: nêu tên xong phải dịch ngay. `y` có sẵn để model
 * không phải tự nghĩ nghĩa, tức là không phải bịa.
 */
export interface DauMoc {
  ten: string;
  lop: LopDauMoc;
  huong: 'do' | 'can';
  /** Trọng số khi tính hướng — lớp năm nặng hơn nền khi câu hỏi hỏi về năm */
  trong: number;
  /** Nét đời sống của dữ kiện này, lấy từ kho chữ chung, không viết lại ở đây */
  y: string;
  /**
   * Sao lưu / tứ hoá hạn hai mặt: làm dẫn chứng, KHÔNG cộng vào tổng — sao hai mặt không
   * tự lái kết luận về phía nào, cũng không kéo về "cân" (CELES-90). Phép cân cũ đẩy nó
   * thành hai mốc ở hai phía; phép cân lớp hạn giữ MỘT mốc, `y` nói đủ hai mặt, và `huong`
   * chỉ là chiều quen của sao nên đừng dùng để xếp phía (CELES-102).
   */
  haiMat?: true;
  /* Bốn trường dưới chỉ có ở phép cân theo lớp hạn */
  /** Cung (chiIndex) mà dữ kiện đang đứng */
  viTri?: number;
  /** Tên cung của `viTri` */
  cungDung?: string;
  /** Đóng ngay cung đang hỏi, không phải chiếu sang */
  toaThu?: true;
  /** Câu `y` bỏ phần chỉ chỗ đứng, cho nơi đã nêu cung bằng lời khác */
  yGon?: string;
  /** Cả một bộ sao khớp luật tổ hợp, không phải sao lẻ */
  boSao?: true;
  /** Bộ gồm những gì: từng sao / hoá, hoá của lớp nào, đang ở cung nào */
  boGom?: { ten: string; nguonHoa?: HoaHan['nguon']; cung: string }[];
  /** Tứ hoá của năm / đại vận: hoá nào, vào sao nào, sao ấy đang ở cung nào */
  hoaHan?: { hoa: TenHoa; sao: string; cung: string; nguon: HoaHan['nguon'] };
  /** Không phải một sao mà là cả cung hạn, tốt hay xấu theo sao gốc ở đó; kể mọi hạn cùng vào cung ấy */
  cungHan?: VaiCungHan[];
}

export interface NghiengVe {
  huong: HuongNghieng;
  /** Lớp hạn sâu nhất mà câu hỏi chạm tới */
  cap: CapLuanHan;
  /** Tên cung — dùng cho log và test, KHÔNG đi vào prompt */
  cung: string;
  /** Phần đời, nói bằng lời thường — đây mới là thứ đi vào prompt */
  phanDoi: string;
  /** Hỏi chung cả quãng: `cung` là cung hạn của chính quãng ấy, kết luận nói về mọi việc */
  hoiChung?: true;
  /** Các lớp thời gian có chạm vào cung ấy không */
  cham: { daiVan: boolean; nam: boolean; thang: boolean };
  /** Năm đang xét, để câu trả lời có mốc số */
  namXem: number;
  khoangTuoi?: string;
  /** Dữ kiện có tên, đã xếp theo trọng số giảm dần */
  dauMoc: DauMoc[];
  cachCuc: string[];
  /** Tổng trọng số hai bên — chỉ để log và test, KHÔNG đi vào prompt */
  canNang: { do: number; can: number };
  /**
   * Chỉ có ở phép cân theo lớp hạn (CEL-200). Khi có: `dauMoc` chỉ gồm dữ kiện
   * của lớp hạn, còn sao gốc ở phần đang hỏi nằm ở `nen` — dẫn chứng, không cộng
   * vào chiều.
   */
  lopHan?: {
    nen: DauMoc[];
    /** Tiểu hạn rơi đúng cung đại vận, và cung ấy chạm phần đang hỏi */
    nhanManh: boolean;
    /** Xếp cung gốc: thứ chỉnh mức rõ / nhẹ, không bao giờ lật chiều. null khi không xếp được */
    goc: NenGoc | null;
    /** Vì sao mức cuối khác mức thô — cho log và bài kiểm, KHÔNG đi vào prompt */
    lyMuc: LyMuc[];
    /** Hạn nào của quãng đang hỏi vào đúng cung đang đọc: chuyện của cung ấy nổi lên trong quãng (TH:1322, KL:3072) */
    hanVaoDay: VaiCungHan[];
  };
}

/**
 * Chủ đề của planner → cung đọc ra nó.
 *
 * Viết thẳng tên cung ở đây thay vì đi vòng qua bảng lĩnh vực của `luanHan`:
 * bảng ấy chỉ có sáu lĩnh vực và ánh xạ 'gia-dao' → Phụ Mẫu, vốn là đúng lỗi đã
 * sửa ở bài luận 12 cung. Gia đạo là chỗ ở và nếp nhà, không phải cha mẹ.
 *
 * 'tong-quan' cố ý trả null: nó không ứng vào một cung nào, và ép một cung vào
 * đó là trả lời một câu hỏi người ta không hỏi.
 */
const CUNG_THEO_CHU_DE: Record<ChuDe, string | null> = {
  'su-nghiep': 'Quan Lộc',
  'tai-chinh': 'Tài Bạch',
  'tinh-cam': 'Phu Thê',
  'gia-dao': 'Điền Trạch',
  'suc-khoe': 'Tật Ách',
  'tong-quan': null,
};

/**
 * Nét đời sống của lưu tinh theo năm.
 *
 * Kho chữ chung (`netPhuTinh`) không có chúng, vì lưu tinh không phải sao trên
 * lá số gốc — chúng chỉ chạy qua theo năm. Mà đây đúng là nhóm dữ kiện người ta
 * cần nhất khi hỏi "năm nay thì sao": nó là thứ DUY NHẤT trong bài thay đổi
 * theo năm được hỏi.
 *
 * Viết ở thì hiện tại và nói về một QUÃNG, không nói về tính cách: lưu tinh đến
 * rồi đi, nên nét của nó là nét của năm chứ không phải nét của người.
 */
const NET_LUU_VI: Record<string, string> = {
  'Lưu Thái Tuế': 'năm nay đứng đúng ở phần này, nên chuyện ở đây dễ nổi lên thành việc cụ thể thay vì cứ âm ỉ',
  'Lưu Lộc Tồn': 'năm nay phần này có phần được hưởng thật, và nó tới theo đường chính thức chứ không nhờ may',
  'Lưu Kình Dương': 'năm nay chuyện ở đây bị đẩy nhanh hơn mức bạn muốn, và chỗ vội thường là chỗ va',
  'Lưu Đà La': 'năm nay việc ở phần này hay bị kéo dài, dây dưa không dứt điểm được',
  'Lưu Thiên Mã': 'năm nay phần này có xê dịch: đổi chỗ, đổi người, đổi cách — ít khi đứng yên',
  'Lưu Thiên Khốc': 'năm nay phần này hay chạm vào chuyện cũ chưa xong, và dễ thấy hụt vì nó',
  'Lưu Thiên Hư': 'năm nay phần này dễ thấy trống ngay cả khi bên ngoài không thiếu gì',
  'Lưu Tang Môn': 'năm nay phần này dễ có chuyện buồn lòng hoặc phải lo cho người thân, và nó làm bạn nặng đầu hơn bình thường',
  'Lưu Bạch Hổ': 'năm nay phần này dễ va chạm, tranh cãi hoặc phải xử lý việc gấp, nên chỗ này cần đi chậm lại',
};

const NET_LUU_EN: Record<string, string> = {
  'Lưu Thái Tuế': 'this year sits directly on this area, so what has been simmering here tends to surface as something concrete',
  'Lưu Lộc Tồn': 'this year brings a real share in this area, and it arrives through proper channels rather than luck',
  'Lưu Kình Dương': 'this year pushes this area faster than you want, and haste is where the friction lands',
  'Lưu Đà La': 'this year things in this area drag and are hard to close out',
  'Lưu Thiên Mã': 'this year this area moves: a change of place, of people, of method — it rarely stays still',
  'Lưu Thiên Khốc': 'this year this area brushes against unfinished business, and that is where the ache comes from',
  'Lưu Thiên Hư': 'this year this area can feel empty even when nothing is actually missing',
  'Lưu Tang Môn': 'this year this area can bring worries or care for family, and it weighs on you more than usual',
  'Lưu Bạch Hổ': 'this year this area is prone to friction, arguments or urgent fixes, so it pays to slow down here',
};

/**
 * Lớp hạn nào là lớp sâu nhất câu hỏi chạm tới.
 *
 * Lấy lớp CỤ THỂ NHẤT. Hỏi "năm 2026" thì đọc tới lớp năm; hỏi "tháng này" thì
 * đọc tới tháng. Hỏi chung chung thì rơi về đại vận — quãng người ta đang đứng,
 * vì 'ban-menh' không nói được gì về thời gian.
 */
function capTu(lopHan: LopHan[]): CapLuanHan {
  if (lopHan.includes('nguyet-han')) return 'thang';
  if (lopHan.includes('luu-nien')) return 'nam';
  return 'giai-doan';
}

function laChinhTinh(s: Sao) {
  return (CHINH_TINH as readonly string[]).includes(s.ten);
}

/**
 * TRỌNG SỐ THEO LỚP — và vì sao lớp năm nặng hơn nền.
 *
 * Người hỏi "năm 2026 thế nào" đang hỏi về một quãng, không hỏi về tính cách
 * của họ. Nếu nền lá số nặng ngang lớp năm thì câu trả lời cho 2026 và cho 2031
 * sẽ giống hệt nhau — mà đó đúng là thứ làm bài đọc thành vô nghĩa.
 *
 * Khi câu hỏi KHÔNG hỏi về thời gian, `capTu` trả 'giai-doan' và lớp năm không
 * được thu thập, nên bảng này tự khớp.
 */
const TRONG_LOP: Record<LopDauMoc, number> = {
  nen: 2,
  'dai-van': 2,
  nam: 3,
  thang: 3,
};

/**
 * Gom dữ kiện có tên của một cung, ở một lớp.
 *
 * Chỉ nhận sao CÓ NÉT VIẾT SẴN trong kho chữ. Một sao không giải nghĩa được thì
 * đưa vào prompt cũng chỉ để model tự nghĩ ra nghĩa cho nó — tức là mở đường
 * cho bịa. Thà nêu ba dữ kiện có nghĩa còn hơn sáu cái tên trống.
 */
function dauMocCuaCung(
  laSo: LaSo,
  cung: Cung,
  lop: LopDauMoc,
  ngonNgu: 'vi' | 'en',
  focused = false,
): DauMoc[] {
  const k = KHUON[ngonNgu];
  const ra: DauMoc[] = [];

  for (const s of cung.sao) {
    const chinh = laChinhTinh(s);
    /*
     * Hướng theo NGỮ CẢNH, không theo nhãn cát / hung cố định (CELES-72,
     * chủ dự án 11/11/2026): một sao chỉ đứng về phía đỡ hay cản sau khi xét
     * độ sáng và các sao đi cùng. Hai mặt, yếu, trung không đứng phía nào.
     */
    const ket = chieuSao(laSo, cung, s);
    const phia = phiaCuaChieu(ket.chieu);
    if (!phia) continue;
    /*
     * Focused (CEL-186 vé B, 4.2): chính tinh hãm đứng ở phía cản, nên nghĩa đi
     * kèm phải là nét "cần" (điều còn thiếu), không phải nét lúc sáng.
     */
    const canHam = focused && chinh && phia === 'can' ? k.netSao[s.ten]?.can : undefined;
    const net = canHam
      ? `${ngonNgu === 'vi' ? 'cần' : 'needs'} ${canHam}`
      : chinh
        ? k.netSao[s.ten]?.manh
        : netSaoTheoChieu(k, s.ten, ket.chieu);
    if (!net) continue;

    ra.push({
      ten: s.ten,
      lop,
      huong: phia,
      // Tứ Hóa nặng hơn: nó là thứ làm một lá số khác hẳn lá số bên cạnh dù
      // cùng bộ sao. Chính tinh nặng thứ nhì vì nó định hình cả cung.
      trong: TRONG_LOP[lop] * (s.loai === 'tu-hoa' ? 1.5 : chinh ? 1.2 : 1),
      y: boChuNgu(net),
    });
  }

  // Tuần Triệt: giải sao hãm thì đỡ, bẻ sao sáng thì cản, lẫn cả hai thì không nghiêng
  const tt = chieuTuanTriet(laSo, cung);
  const phiaTT = tt ? phiaCuaChieu(tt.chieu) : null;
  if (tt && phiaTT) {
    const ten = [cung.coTuan ? 'Tuần' : null, cung.coTriet ? 'Triệt' : null]
      .filter(Boolean)
      .join(' và ');
    ra.push({
      ten,
      lop,
      huong: phiaTT,
      trong: TRONG_LOP[lop],
      y:
        tt.ly === 'tat-ach'
          ? ngonNgu === 'vi'
            ? 'bệnh nặng, tai nạn lớn được giảm nhẹ, giảm tới đâu còn tuỳ cả lá số'
            : 'serious illness and major accidents are eased, how much depends on the whole chart'
          : tt.ly === 'chan'
          ? ngonNgu === 'vi'
            ? 'điều tốt từ bên ngoài khó tới, mà cái sẵn có cũng khó phát huy, nên đi chậm và chắc'
            : 'good things from outside struggle to reach here and what you already have is hard to use, so go slowly'
          : phiaTT === 'do'
          ? ngonNgu === 'vi'
            ? 'phần khó của các sao ở đây được giải bớt, nên chuyện ở phần này nhẹ hơn mức các sao ấy báo'
            : 'the hard side of the stars here is eased, so this area is lighter than those stars suggest'
          : ngonNgu === 'vi'
            ? 'phần tốt của các sao sáng ở đây bị bẻ bớt, nên thứ có thật ở phần này thường tới chậm hơn bạn tính'
            : 'the good of the bright stars here is blunted, so what is really here tends to arrive later than you expect',
    });
  }

  return ra;
}

/** Bỏ chủ ngữ đầu câu — nét sao viết sẵn dạng "bạn …", mà ở đây nó nối vào sau một mệnh đề */
function boChuNgu(cau: string) {
  return cau.replace(/^(?:bạn|you)\s+/i, '');
}

function huongTu(do_: number, can: number): HuongNghieng {
  const lech = do_ - can;
  // Ngưỡng tính theo tổng, không theo hiệu tuyệt đối: lệch 3 trên tổng 6 là một
  // chuyện, lệch 3 trên tổng 30 là gần như cân.
  const tong = Math.max(do_ + can, 1);
  const ti = lech / tong;
  if (ti >= 0.34) return 'thuan-ro';
  if (ti >= 0.12) return 'thuan-nhe';
  if (ti > -0.12) return 'can-bang';
  if (ti > -0.34) return 'can-nhe';
  return 'can-ro';
}

/**
 * Đọc dữ kiện của phần đang hỏi, qua đủ bốn lớp.
 *
 * Trả null khi không có dữ kiện nào giải nghĩa được — lớp gọi phải chạy bình
 * thường khi null, vì thiếu khối này thì bài quay về như trước chứ không trắng.
 */
export function tinhNghiengVe(vao: {
  laSo: LaSo;
  chuDe: ChuDe;
  lopHan: LopHan[];
  namXem: number;
  thangXem: number;
  ngonNgu?: 'vi' | 'en';
  /**
   * Cung đọc nghiêng, khi lớp gọi đã biết chính xác (Focused: câu về con đọc
   * Tử Tức, không qua chủ đề gia-dao → Điền Trạch). Thiếu thì suy từ chủ đề.
   */
  cungChinh?: string;
  /**
   * Hỏi chung "năm nay / tháng này / mười năm này tôi thế nào", không hỏi riêng việc gì. Cung
   * đọc là cung hạn của chính quãng ấy (TH:305, TH:1322), `cungChinh` không dùng tới. Chỉ phép
   * cân theo lớp hạn hiểu tham số này.
   */
  hoiChung?: boolean;
  /** Bật các sửa của Focused (4.2, 4.3). Tắt thì kết quả y nguyên đường cũ. */
  focused?: boolean;
  /**
   * Câu vận hạn cân theo lớp hạn (CEL-200, cờ server `CELES_LOP_HAN`). Thiếu thì
   * kết quả y nguyên đường cũ. Chỉ có tác dụng khi `lopHan` có lớp khác `ban-menh`.
   */
  lopHanMoi?: boolean;
}): NghiengVe | null {
  if (vao.lopHanMoi === true && vao.lopHan.some((l) => l !== 'ban-menh')) return tinhTheoLopHan(vao);
  try {
    const ngonNgu = vao.ngonNgu ?? 'vi';
    const k = KHUON[ngonNgu];
    const cap = capTu(vao.lopHan);

    const fo = vao.focused === true;
    const tenCung = vao.cungChinh ?? CUNG_THEO_CHU_DE[vao.chuDe];
    if (!tenCung) return null;
    const cung = vao.laSo.cungs.find((c) => c.tenCung === tenCung);
    if (!cung) return null;

    const tuoi = vao.namXem - vao.laSo.thongTin.amLich.nam + 1;
    const cungDai = cungDaiVan(vao.laSo, tuoi);
    const iNam = cungTieuHan(vao.laSo, tuoi);
    const iThang = cungNguyetHan(vao.laSo, tuoi, vao.thangXem);

    /*
     * "Chạm" tính cả tam phương tứ chính, không chỉ trùng cung.
     *
     * Tiểu hạn rơi vào tam hợp của cung đang hỏi vẫn tác động thật, và bỏ qua
     * nó thì mười hai năm chỉ có một năm được coi là có liên quan — tức là
     * mười một năm trả lời "không có gì nổi bật", vô dụng.
     */
    const lienQuan = (i: number) => {
      const { tamHop, xungChieu } = tamPhuongTuChinh(i);
      return i === cung.chiIndex || tamHop.includes(cung.chiIndex) || xungChieu === cung.chiIndex;
    };

    const chamDaiVan = cungDai ? lienQuan(cungDai.chiIndex) : false;
    const chamNam = lienQuan(iNam);
    const chamThang = cap === 'thang' ? lienQuan(iThang) : false;

    const dauMoc: DauMoc[] = [...dauMocCuaCung(vao.laSo, cung, 'nen', ngonNgu, fo)];

    // Đại vận: chỉ lấy khi quãng ấy thật sự đi qua phần đang hỏi. Cung đại vận
    // nằm ở góc khác hẳn thì sao của nó không nói gì về chuyện này.
    if (cungDai && chamDaiVan && cungDai.chiIndex !== cung.chiIndex) {
      dauMoc.push(...dauMocCuaCung(vao.laSo, cungDai, 'dai-van', ngonNgu, fo));
    }

    /*
     * LỚP NĂM — phần bản cũ thiếu hẳn.
     *
     * Lưu tinh rơi đúng vào cung đang hỏi là dữ kiện sắc nhất mà engine có cho
     * một câu hỏi theo năm, vì nó là thứ duy nhất đổi khi đổi năm. Không có nó
     * thì "năm 2026 thế nào" và "năm 2031 thế nào" trả về cùng một bài.
     */
    if (cap !== 'giai-doan') {
      /*
       * Cung tiểu hạn, khi nó KHÁC cung đang hỏi.
       *
       * Trùng cung thì sao của nó đã nằm ở lớp nền rồi. Khác cung mà vẫn chạm
       * (tam phương tứ chính) thì sao ở đó tác động thật trong năm ấy, và bỏ
       * qua là bỏ đúng phần trả lời cho câu "năm nay thì sao".
       */
      const cungNam = vao.laSo.cungs[iNam];
      if (chamNam && cungNam.chiIndex !== cung.chiIndex) {
        dauMoc.push(...dauMocCuaCung(vao.laSo, cungNam, 'nam', ngonNgu, fo));
      }

      const netLuu = ngonNgu === 'vi' ? NET_LUU_VI : NET_LUU_EN;
      for (const s of luuTinhTheoNam(vao.namXem)) {
        if (s.chiIndex !== cung.chiIndex) continue;
        // Focused: Lưu Thái Tuế không thuận không cản, nên không được đứng ở
        // phía nào. Nó vẫn có mặt trong gói F### (khối 'luu-tinh') làm mốc năm.
        // Chiều của sao lưu xét theo độ sáng và bộ sao ở cung nó đứng, như sao
        // gốc (CELES-90). Hai mặt thì đứng cả hai phía; trung (Lưu Thái Tuế…) thì
        // không đứng phía nào: không đẩy kết luận về một bên.
        const y = netLuu[s.ten];
        if (!y) continue;
        for (const p of phiaVaNet(s.ten, y, chieuSaoLuu(vao.laSo, s.ten, s.chiIndex), ngonNgu)) {
          dauMoc.push({ ten: s.ten, lop: 'nam', huong: p.huong, trong: TRONG_LOP.nam, y: p.y, ...(p.haiMat ? { haiMat: true as const } : {}) });
        }
      }
      if (cap === 'thang' && chamThang) {
        const cungThang = vao.laSo.cungs[iThang];
        if (cungThang.chiIndex !== cung.chiIndex) {
          dauMoc.push(...dauMocCuaCung(vao.laSo, cungThang, 'thang', ngonNgu, fo));
        }
      }
    }

    if (dauMoc.length === 0) return null;

    const do_ = dauMoc.filter((d) => d.huong === 'do' && !d.haiMat).reduce((t, d) => t + d.trong, 0);
    const can = dauMoc.filter((d) => d.huong === 'can' && !d.haiMat).reduce((t, d) => t + d.trong, 0);

    // Xếp nặng trước: model đọc từ trên xuống và bám vào thứ gặp đầu tiên, nên
    // thứ tự ở đây quyết định bài nêu tên dữ kiện nào.
    // Mốc hai mặt xếp sau mốc cùng trọng lượng có phía rõ: nó là dẫn chứng, không chiếm chỗ căn cứ chính
    dauMoc.sort((a, b) => b.trong * (b.haiMat ? 0.5 : 1) - a.trong * (a.haiMat ? 0.5 : 1));
    const huong = huongTu(do_, can);
    let chon = dauMoc.slice(0, 6);
    /*
     * Focused (4.3): cân bằng thì câu chốt phải nêu được một mốc mỗi phía. Top 6
     * toàn một phía thì đổi mốc nhẹ nhất lấy mốc nặng nhất của phía còn thiếu.
     */
    if (fo && huong === 'can-bang') {
      for (const phia of ['do', 'can'] as const) {
        if (chon.some((d) => d.huong === phia)) continue;
        const bu = dauMoc.find((d) => d.huong === phia);
        if (bu) chon = [...chon.slice(0, Math.max(chon.length - 1, 0)), bu];
      }
    }


    return {
      huong,
      cap,
      cung: tenCung,
      phanDoi: k.chuDeCung[tenCung] ?? tenCung,
      cham: { daiVan: chamDaiVan, nam: chamNam, thang: chamThang },
      namXem: vao.namXem,
      khoangTuoi: cungDai?.daiVan
        ? `${cungDai.daiVan.tuTuoi}–${cungDai.daiVan.denTuoi} tuổi`
        : undefined,
      // Sáu là đủ chất liệu. Nhiều hơn thì model quay ra liệt kê thay vì luận,
      // và bài thành một bảng tra cứu có dấu chấm câu.
      dauMoc: chon,
      cachCuc: nhanDangCachCuc(vao.laSo, tenCung)
        .filter((c) => c.loai !== 'han')
        .map((c) => c.ten)
        .slice(0, 4),
      canNang: { do: do_, can },
    };
  } catch {
    return null;
  }
}

/**
 * TRỌNG SỐ CỦA PHÉP CÂN THEO LỚP HẠN (CEL-200).
 *
 * Thứ bậc chủ dự án chốt 16/10/2026: luật tổ hợp (đúng cặp sao sách nêu) > tứ hoá
 * theo hạn = sao lưu đơn lẻ. Lưu hoá ngang sao lưu; tứ hoá đại vận nhẹ hơn một
 * bậc vì nó phủ cả mười năm chứ không riêng năm đang hỏi.
 *
 * Tam phương tứ chính chỉ được nửa trọng số: Lưu Hóa Kỵ ở Mệnh chiếu tam hợp sang
 * phần sự nghiệp vẫn tác động (bản cũ bỏ hẳn — lỗi gốc 16/10/2026), nhưng không
 * nặng bằng khi nó đóng ngay ở đó. Các con số này chờ bảng đo phân bố hai phía
 * trước khi bật cờ.
 */
const TRONG_HAN = {
  luat: 4.5,
  luu: 3,
  daiVan: 2,
  /** Hệ số khi dữ kiện nằm ở tam hợp / xung chiếu thay vì đúng cung đang hỏi */
  tamPhuong: 0.5,
  /**
   * Sao gốc ở cung hạn (TH:305). Cung của đúng quãng đang hỏi nặng nhất, quãng lớn hơn bao
   * ngoài thì nhẹ hơn vì nó phủ cả những quãng khác nữa.
   *
   * Số chọn bằng phép đo 26/12/2026 trên 60 lá số × 5 mảng × 12 năm, theo đúng điều kiện chủ dự
   * án duyệt 18/10: nhỏ hơn sao lưu, và trong cùng một đại vận các năm vẫn ra kết luận khác nhau
   * không ít hơn trước khi có mốc này. Trước khi có: 91,7% số đại vận có năm khác chiều nhau,
   * thuận 39% vướng 44%. Với 2 và 1: vẫn 91,7%, thuận 45% vướng 41%.
   */
  gocDungQuang: 2,
  gocQuangNgoai: 1,
  /** Hỏi cả mười năm thì lớp hạn chỉ có hoá đại vận (2), cung gốc phải nhỏ hơn nó */
  gocMuoiNam: 1.5,
  /** Nhiều hạn cùng vào một cung thì cộng lại, nhưng vẫn dưới một sao lưu (3) */
  gocTranTrung: 2.5,
  /** Cung hạn không dính tới phần đang hỏi (không cùng cung, tam hợp hay xung chiếu): tính nửa phần */
  khongCham: 0.5,
} as const;

function trongCungHan(vai: readonly VaiCungHan[], cap: CapLuanHan): number {
  if (cap === 'giai-doan') return TRONG_HAN.gocMuoiNam;
  const dungQuang: VaiCungHan = cap === 'thang' ? 'nguyet-han' : 'tieu-han';
  const tong = vai.reduce((t, x) => t + (x === dungQuang ? TRONG_HAN.gocDungQuang : TRONG_HAN.gocQuangNgoai), 0);
  return Math.min(tong, TRONG_HAN.gocTranTrung);
}

/**
 * Câu nét của sao lưu viết theo chiều quen gặp nhất của sao đó. Khi bộ sao ở cung làm chiều
 * đổi (Lộc gặp Không Kiếp, Kình đắc địa…), nối thêm một vế cho câu khớp với chiều thật, để
 * lời không mặc định tính chất theo tên (CELES-90).
 *
 * CHỈ phép cân cũ (cờ lớp hạn tắt) dùng khối này. Phép cân theo lớp hạn lấy câu ở
 * `net-lop-han.ts`, nơi câu nói đúng mảng, đúng năm và đúng sao đang có trên lá số.
 */
const PHIA_QUEN: Record<string, 'do' | 'can'> = {
  'Hóa Lộc': 'do', 'Hóa Quyền': 'do', 'Hóa Khoa': 'do', 'Hóa Kỵ': 'can',
  'Lưu Lộc Tồn': 'do', 'Lưu Thiên Mã': 'do',
  'Lưu Kình Dương': 'can', 'Lưu Đà La': 'can', 'Lưu Thiên Khốc': 'can',
  'Lưu Thiên Hư': 'can', 'Lưu Tang Môn': 'can', 'Lưu Bạch Hổ': 'can',
};
/**
 * Vì sao chiều thật khác chiều quen, nói bằng đúng mã lý do chieuSao trả về (tên sao, thế đứng),
 * không khẳng định chung chung "gặp sao hợp". Mã không có câu riêng thì chỉ nói chiều do các sao
 * cùng cung quyết, không bịa tên sao (celes-domain 19/11).
 */
const CAU_LY: Partial<Record<LyDo, { vi: string; en: string }>> = {
  'sang': { vi: 'sao được hoá đứng chỗ sáng', en: 'the transformed star stands bright here' },
  'ham': { vi: 'sao này đứng chỗ hãm', en: 'this star stands weak here' },
  'binh': { vi: 'sao này chỉ ở mức bình hoà', en: 'this star is only middling here' },
  'ham-gap-sat': { vi: 'sao đứng chỗ hãm lại gặp sát tinh', en: 'the star stands weak and meets harsh stars' },
  'sat-dac': { vi: 'sao đắc địa và đi đúng bộ', en: 'the star is well placed and in its proper set' },
  'sat-ham': { vi: 'sao đứng chỗ hãm', en: 'the star stands weak here' },
  'sat-bi-che': { vi: 'có sao chế bớt sức sao này đi cùng', en: 'a star alongside restrains it' },
  'da-la-tu-sinh': { vi: 'Đà La đứng ở Dần, Thân, Tỵ, Hợi', en: 'Đà La stands in Dần, Thân, Tỵ or Hợi' },
  'tuan-triet-giai': { vi: 'Tuần hoặc Triệt ở cung này giải bớt phần khó', en: 'Tuần or Triệt here eases the difficulty' },
  'tuan-triet-be': { vi: 'Tuần hoặc Triệt ở cung này bẻ bớt phần tốt', en: 'Tuần or Triệt here cuts back the benefit' },
  'triet-chan': { vi: 'Triệt ở cung này chắn luôn điều tốt từ ngoài tới', en: 'Triệt here also blocks the good coming from outside' },
  'ma-thuan': { vi: 'Thiên Mã gặp Lộc, Tử Phủ hoặc Nhật Nguyệt sáng', en: 'Thiên Mã meets Lộc, Tử Phủ or a bright Sun/Moon' },
  'ma-nghich': { vi: 'Thiên Mã gặp Đà La, Thiên Hình, Không hoặc Triệt', en: 'Thiên Mã meets Đà La, Thiên Hình, Không or Triệt' },
  'ma-tuan': { vi: 'Thiên Mã gặp Tuần', en: 'Thiên Mã meets Tuần' },
  'ma-hoi': { vi: 'Thiên Mã đứng ở Hợi', en: 'Thiên Mã stands in Hợi' },
  'ma-hoa-linh': { vi: 'Thiên Mã gặp Hỏa Tinh, Linh Tinh', en: 'Thiên Mã meets Hỏa Tinh or Linh Tinh' },
  'ma-mot-minh': { vi: 'Thiên Mã đứng một mình, không có Lộc đi cùng', en: 'Thiên Mã stands alone, without Lộc' },
  'hoa-goc-sang': { vi: 'sao được hoá đứng chỗ sáng', en: 'the transformed star stands bright' },
  'hoa-goc-ham': { vi: 'sao được hoá đứng chỗ hãm', en: 'the transformed star stands weak' },
  'ky-goc-sang': { vi: 'sao mang Kỵ đứng chỗ sáng', en: 'the star carrying Kỵ stands bright' },
  'ky-goc-ham': { vi: 'sao mang Kỵ đứng chỗ hãm', en: 'the star carrying Kỵ stands weak' },
  'ky-thanh-long': { vi: 'Hóa Kỵ gặp Thanh Long', en: 'Hóa Kỵ meets Thanh Long' },
  'ky-khoa-quyen': { vi: 'Hóa Kỵ có Khoa, Quyền đi cùng', en: 'Hóa Kỵ has Khoa and Quyền alongside' },
  'loc-ky': { vi: 'Lộc và Kỵ cùng đứng một chỗ', en: 'Lộc and Kỵ sit together' },
  'loc-gap-khong-kiep': { vi: 'Lộc gặp Địa Không, Địa Kiếp', en: 'Lộc meets Địa Không or Địa Kiếp' },
  'loc-tuan-triet': { vi: 'sao này gặp Tuần hoặc Triệt', en: 'this star meets Tuần or Triệt' },
  'gap-sat': { vi: 'sao này gặp sát tinh đi cùng', en: 'this star meets harsh stars alongside' },
};
function cauLy(ly: LyDo[], ngonNgu: 'vi' | 'en'): string {
  const c = ly.map((l) => CAU_LY[l]?.[ngonNgu]).filter(Boolean);
  const thieu = ly.some((l) => !CAU_LY[l]);
  if (!c.length) return ngonNgu === 'vi' ? 'các sao cùng cung kéo chiều khác đi' : 'the stars sharing this palace shift it';
  const them = thieu ? (ngonNgu === 'vi' ? ' cùng các sao đi cùng' : ', along with the stars beside it') : '';
  return c.join(', ') + them;
}
const KET_PHIA: Record<'vi' | 'en', Record<'do' | 'can', string>> = {
  vi: { do: 'nên phần này lại giúp được nhiều hơn làm vướng', can: 'nên phần được dễ hao, khó giữ trọn' },
  en: { do: 'so this part helps more than it snags', can: 'so the gain erodes easily and is hard to keep whole' },
};
function netKhopChieu(ten: string, net: string, phia: 'do' | 'can', ly: LyDo[], ngonNgu: 'vi' | 'en'): string {
  const quen = PHIA_QUEN[ten];
  if (!quen || quen === phia) return net;
  return ngonNgu === 'vi'
    ? `${net}, nhưng năm nay ${cauLy(ly, ngonNgu)}, ${KET_PHIA.vi[phia]}`
    : `${net}, but this year ${cauLy(ly, ngonNgu)}, ${KET_PHIA.en[phia]}`;
}
/**
 * Các phía một sao lưu / tứ hoá hạn đứng, kèm câu nét. Thuận / cản: một phía. Hai mặt:
 * cả hai phía, như luật tổ hợp hai mặt — sao vẫn có mặt trong bài, không tự lái kết luận.
 * Yếu / trung: không phía nào. Sao không có trong PHIA_QUEN (sao lưu mới thêm) thì hai mặt
 * không chọn được mặt chính: cả hai phía dùng cùng câu lý do, không mặc định "tốt".
 */
function phiaVaNet(
  ten: string,
  net: string,
  kq: KetQuaChieu,
  ngonNgu: 'vi' | 'en'
): { huong: 'do' | 'can'; y: string; haiMat?: true }[] {
  if (kq.chieu === 'hai-mat') {
    const ly = cauLy(kq.ly, ngonNgu);
    const vs = ngonNgu === 'vi' ? `${net}; có hai mặt vì ${ly}` : `${net}; two-sided because ${ly}`;
    const quen = PHIA_QUEN[ten];
    return [
      { huong: 'do', y: quen === 'do' ? net : vs, haiMat: true },
      { huong: 'can', y: quen === 'can' ? net : vs, haiMat: true },
    ];
  }
  const phia = phiaCuaChieu(kq.chieu);
  return phia ? [{ huong: phia, y: netKhopChieu(ten, net, phia, kq.ly, ngonNgu) }] : [];
}

/** Nhiều nhất chừng này mốc nghiêng hẳn một phía và chừng này mốc hai mặt được đưa ra */
const TOI_DA_MOT_PHIA = 5;
const TOI_DA_HAI_MAT = 2;

/**
 * Phép cân cho câu vận hạn khi cờ lớp hạn bật.
 *
 * CHIỀU chỉ lấy từ lớp hạn: luật tổ hợp, tứ hoá theo hạn (năm, đại vận), sao lưu.
 * Sao gốc ở phần đang hỏi thành mục `nen`, không cộng. Sao gốc ở cung hạn không
 * cộng cát/hung lẻ — nó chỉ vào chiều khi làm thành một luật tổ hợp với sao lưu
 * (phản biện S2: bản cũ cho sao gốc quay lại qua cung đại vận / tiểu hạn).
 *
 * MỨC (rõ / nhẹ) thì cung gốc được chỉnh nhiều nhất một bậc, và "rõ" phải có dấu hiệu
 * đóng ngay cung đang hỏi: xem `muc-lop-han.ts` (CELES-102).
 */
/**
 * Lưu Thiên Khốc mỗi năm lùi một cung, Lưu Thiên Hư mỗi năm tiến một cung; tiểu hạn của nữ lùi, của
 * nam tiến. Đi cùng chiều thì khoảng cách không bao giờ đổi: năm nào sao ấy cũng gặp cung tiểu hạn, nên
 * nó không nói gì về riêng năm đang hỏi. Lưu Thiên Mã cũng vậy với nam: năm nào cũng nằm trong tam hợp
 * của cung tiểu hạn, chỉ năm nó đóng đúng cung ấy mới khác. Chỉ xét khi hỏi chung, vì lúc ấy cung đang
 * đọc là cung tiểu hạn.
 */
function namNaoCungGap(laSo: LaSo, namXem: number, ten: string, viTri: number, tieuHan: number): boolean {
  if (ten === 'Lưu Thiên Mã') return laSo.thongTin.gioiTinh === 'nam' && viTri !== tieuHan;
  if (ten !== 'Lưu Thiên Khốc' && ten !== 'Lưu Thiên Hư') return false;
  const sau = bangLopHan(laSo, namXem + 1);
  const saoSau = sau.luuTinh.find((x) => x.ten === ten);
  return !!saoSau && (saoSau.chiIndex - sau.tieuHan + 12) % 12 === (viTri - tieuHan + 12) % 12;
}

function tinhTheoLopHan(vao: Parameters<typeof tinhNghiengVe>[0]): NghiengVe | null {
  try {
    const ngonNgu = vao.ngonNgu ?? 'vi';
    const k = KHUON[ngonNgu];
    const cap = capTu(vao.lopHan);
    const fo = vao.focused === true;
    const lh = bangLopHan(vao.laSo, vao.namXem, cap === 'thang' ? vao.thangXem : undefined);
    const hoiChung = vao.hoiChung === true;
    const iChung = cap === 'giai-doan' ? lh.daiVan : cap === 'thang' ? (lh.nguyetHan ?? lh.tieuHan) : lh.tieuHan;
    // Chưa vào đại vận nào thì hỏi chung về mười năm đọc cung Mệnh
    const tenCung = hoiChung
      ? iChung === null
        ? 'Mệnh'
        : vao.laSo.cungs[iChung].tenCung
      : (vao.cungChinh ?? CUNG_THEO_CHU_DE[vao.chuDe]);
    if (!tenCung) return null;
    const cung = vao.laSo.cungs.find((c) => c.tenCung === tenCung);
    if (!cung) return null;

    const tuoi = vao.namXem - vao.laSo.thongTin.amLich.nam + 1;
    const cungDai = cungDaiVan(vao.laSo, tuoi);
    /*
     * Hỏi cả mười năm thì sức Tuần Triệt (đổi theo tuổi) lấy ở GIỮA đại vận, không lấy theo năm
     * đang mở: cùng một quãng mà bấm hai năm ra "thuận rõ" rồi "khá thuận" là tự nói ngược.
     */
    const namCan =
      cap === 'giai-doan' && cungDai?.daiVan
        ? vao.laSo.thongTin.amLich.nam + cungDai.daiVan.tuTuoi + 4
        : vao.namXem;

    const { tamHop, xungChieu } = tamPhuongTuChinh(cung.chiIndex);
    /** 1 = đúng cung đang hỏi, hệ số tam phương = chiếu tới, 0 = không liên quan */
    const heSo = (i: number) =>
      i === cung.chiIndex ? 1 : tamHop.includes(i) || i === xungChieu ? TRONG_HAN.tamPhuong : 0;
    /** Mốc đứng ở đâu: vào cửa "rõ" chỉ tính mốc đóng ngay cung đang hỏi (HS:737) */
    const dung = (i: number) => ({
      viTri: i,
      cungDung: vao.laSo.cungs[i].tenCung,
      ...(i === cung.chiIndex ? { toaThu: true as const } : {}),
    });
    const khiNam = ngonNgu === 'vi' ? `năm ${vao.namXem}` : `in ${vao.namXem}`;
    const khiDaiVan = ngonNgu === 'vi' ? 'mười năm này' : 'over this decade';

    const chamDaiVan = lh.daiVan !== null && heSo(lh.daiVan) > 0;
    const chamNam = heSo(lh.tieuHan) > 0;
    const chamThang = cap === 'thang' && lh.nguyetHan !== null && heSo(lh.nguyetHan) > 0;

    const dauMoc: DauMoc[] = [];
    /** Tên sao lưu / hoá đã nằm trong một luật tổ hợp — không cộng lẻ lần nữa */
    const daDung = new Set<string>();
    /** Kỵ, Kình, Đà của hạn đóng ngay cung hỏi mà không ăn vào bộ sao thuận nào */
    let satToaThu = false;
    const laSatNang = (ten: string) => ten.startsWith('Hóa Kỵ') || ten === 'Lưu Kình Dương' || ten === 'Lưu Đà La';

    // 1. Luật tổ hợp — chỉ ở cung hạn chạm phần đang hỏi.
    for (const kl of khopLuatToHop(vao.laSo, lh, cung.chiIndex)) {
      if (kl.cungXet === 'tieu-han' && cap === 'giai-doan') continue;
      // Bộ chỉ thành nhờ sao lưu hay lưu hoá là chuyện của một năm, không phải của cả đại vận
      if (cap === 'giai-doan' && kl.viTri.some((v) => !v.laGoc && v.nguonHoa !== 'dai-van')) continue;
      const hs = heSo(kl.chiIndex);
      if (!hs) continue;
      const lop: LopDauMoc = kl.cungXet === 'dai-van' ? 'dai-van' : kl.cungXet === 'nguyet-han' ? 'thang' : 'nam';
      const ten = [...new Set(kl.viTri.map((v) => v.ten))].join(' + ');
      if (dauMoc.some((d) => d.ten === ten)) continue;
      for (const v of kl.viTri) if (!v.laGoc) daDung.add(v.ten);
      if (kl.luat.chieu !== 'thuan' && kl.viTri.some((v) => !v.laGoc && v.chiIndex === cung.chiIndex && laSatNang(v.ten))) {
        satToaThu = true;
      }
      // Luật hai mặt cũng chỉ là MỘT dẫn chứng: bản cũ cộng 4,5 vào cả hai phía cùng lúc
      dauMoc.push({
        ten,
        lop,
        huong: kl.luat.chieu === 'thuan' ? 'do' : 'can',
        trong: TRONG_HAN.luat * hs,
        y: kl.luat.nghia,
        ...dung(kl.chiIndex),
        boSao: true,
        boGom: kl.viTri.map((v) => ({
          ten: v.ten,
          ...(v.nguonHoa ? { nguonHoa: v.nguonHoa } : {}),
          cung: vao.laSo.cungs[v.chiIndex].tenCung,
        })),
        ...(kl.luat.chieu === 'hai-mat' ? { haiMat: true as const } : {}),
      });
    }

    // 2. Tứ hoá theo hạn: lưu hoá (năm) ngang sao lưu, tứ hoá đại vận nhẹ hơn.
    const themHoa = (h: HoaHan, lop: LopDauMoc, trong: number) => {
      const hs = heSo(h.chiIndex);
      if (!hs) return;
      const ten =
        h.nguon === 'nam'
          ? `Lưu ${h.hoa} (${h.sao})`
          : ngonNgu === 'vi'
            ? `${h.hoa} đại vận (${h.sao})`
            : `${h.hoa} of the decade (${h.sao})`;
      // luat-to-hop đặt tên tứ hoá là "Hóa Kỵ (Liêm Trinh)", không có tiền tố lưu/đại vận
      if (daDung.has(`${h.hoa} (${h.sao})`)) return;
      // Chiều của tứ hoá hạn tuỳ sao được hoá sáng / hãm và gặp sao nào (TT2:656-667),
      // không mặc định "Kỵ là cản" (CELES-90).
      const kq = chieuTuHoaHan(vao.laSo, h.hoa, h.sao, h.chiIndex);
      if (laSatNang(h.hoa) && h.chiIndex === cung.chiIndex && kq.chieu !== 'thuan') satToaThu = true;
      const net = netHan({
        laSo: vao.laSo, ten: h.hoa, sao: h.sao, chiIndex: h.chiIndex, kq, ngonNgu,
        cungHoi: tenCung, hoiChung, khi: h.nguon === 'nam' ? khiNam : khiDaiVan,
      });
      if (!net) return;
      dauMoc.push({
        ten, lop, ...net, trong: trong * hs, ...dung(h.chiIndex),
        hoaHan: { hoa: h.hoa, sao: h.sao, cung: h.tenCung, nguon: h.nguon },
      });
    };
    if (cap !== 'giai-doan') for (const h of lh.luuTuHoa) themHoa(h, 'nam', TRONG_HAN.luu);
    if (vao.lopHan.includes('dai-van')) for (const h of lh.tuHoaDaiVan) themHoa(h, 'dai-van', TRONG_HAN.daiVan);

    // 3. Sao lưu đơn lẻ, chiều xét theo cung nó đứng (trung, yếu: không thành mốc).
    if (cap !== 'giai-doan') {
      for (const s of lh.luuTinh) {
        if (daDung.has(s.ten)) continue;
        const hs = heSo(s.chiIndex);
        if (!hs) continue;
        if (hoiChung && cap === 'nam' && namNaoCungGap(vao.laSo, vao.namXem, s.ten, s.chiIndex, lh.tieuHan)) continue;
        const kq = chieuSaoLuu(vao.laSo, s.ten, s.chiIndex);
        const net = netHan({ laSo: vao.laSo, ten: s.ten, chiIndex: s.chiIndex, kq, ngonNgu, cungHoi: tenCung, hoiChung, khi: khiNam });
        if (!net) continue;
        if (laSatNang(s.ten) && s.chiIndex === cung.chiIndex && kq.chieu !== 'thuan') satToaThu = true;
        dauMoc.push({ ten: s.ten, lop: 'nam', ...net, trong: TRONG_HAN.luu * hs, ...dung(s.chiIndex) });
      }
    }

    // 4. Cung hạn tự nó tốt hay xấu theo sao gốc. Chỉ cho Hỏi Celes: bài luận dài vẫn cân như
    // cũ cho tới khi viết lại cả loạt.
    const cacCungHan = fo
      ? xetCungHan({
          laSo: vao.laSo,
          nguyetHan: cap === 'thang' ? lh.nguyetHan : null,
          tieuHan: cap === 'giai-doan' ? null : lh.tieuHan,
          daiVan: vao.lopHan.includes('dai-van') ? lh.daiVan : null,
          namXem: namCan,
          ngonNgu,
        })
      : [];
    for (const c of cacCungHan) {
      if (!c.huong) continue;
      dauMoc.push({
        ten: c.tenCung,
        lop: c.vai[0] === 'dai-van' ? 'dai-van' : c.vai[0] === 'nguyet-han' ? 'thang' : 'nam',
        huong: c.huong,
        trong: trongCungHan(c.vai, cap) * (heSo(c.chiIndex) ? 1 : TRONG_HAN.khongCham),
        y: c.y,
        ...dung(c.chiIndex),
        cungHan: c.vai,
      });
    }

    // Nền: sao gốc ở phần đang hỏi — dẫn chứng, KHÔNG vào tổng.
    const nen = dauMocCuaCung(vao.laSo, cung, 'nen', ngonNgu, fo)
      .sort((a, b) => b.trong - a.trong)
      .slice(0, 3)
      .map((d): DauMoc => {
        // Hoá gốc phải nói kèm sao mang nó: "Hóa Quyền" trơ trọi là một hoá không ở đâu cả
        const h = lh.tuHoaGoc.find((x) => x.hoa === d.ten && x.chiIndex === cung.chiIndex);
        return h ? { ...d, hoaHan: { hoa: h.hoa, sao: h.sao, cung: h.tenCung, nguon: 'goc' } } : d;
      });
    // Hỏi Celes (`fo`) vẫn nhận kết quả rỗng: "năm này không có gì chạm tới" là một câu trả lời thật
    if (dauMoc.length === 0 && nen.length === 0 && !fo) return null;

    const do_ = dauMoc.filter((d) => d.huong === 'do' && !d.haiMat).reduce((t, d) => t + d.trong, 0);
    const can = dauMoc.filter((d) => d.huong === 'can' && !d.haiMat).reduce((t, d) => t + d.trong, 0);
    const goc = nenGocCua(vao.laSo, cung.chiIndex, namCan, cacCungHan.filter((c) => c.huong).map((c) => c.chiIndex));
    const { huong, ly: lyMuc } = chotMuc({
      huong: huongTu(do_, can),
      dauMoc,
      nen: goc,
      satToaThu,
      saoGocTaiCung: new Set(cung.sao.map((s) => s.ten)),
      cungTieuHan: lh.tieuHan,
    });

    /*
     * Mốc nghiêng hẳn một phía đứng trước, nặng trước nhẹ; cùng nặng thì mốc đóng ngay cung
     * đang hỏi rồi tới mốc cùng phía với kết luận. Mốc hai mặt đứng sau vì nó chỉ là dẫn chứng.
     * Không chèn mốc phía thiếu (đảo quyết định "luôn nói hai mặt" ngày 16/10, theo C3/Q2):
     * năm nghiêng hẳn một phía thì danh sách phản ánh đúng thế.
     */
    const phiaThang = huong.startsWith('thuan') ? 'do' : 'can';
    const xep = (a: DauMoc, b: DauMoc) =>
      b.trong - a.trong ||
      Number(!!b.toaThu) - Number(!!a.toaThu) ||
      Number(b.huong === phiaThang) - Number(a.huong === phiaThang);
    const chon = [
      ...dauMoc.filter((d) => !d.haiMat).sort(xep).slice(0, TOI_DA_MOT_PHIA),
      ...dauMoc.filter((d) => d.haiMat).sort(xep).slice(0, TOI_DA_HAI_MAT),
    ].slice(0, 6);

    const iTrung = lh.trung.find((t) => t.loai === 'tieu-han-trung-dai-van');

    return {
      huong,
      cap,
      cung: tenCung,
      phanDoi: hoiChung ? (ngonNgu === 'vi' ? 'mọi việc nói chung' : 'life overall') : (k.chuDeCung[tenCung] ?? tenCung),
      ...(hoiChung ? { hoiChung: true as const } : {}),
      cham: { daiVan: chamDaiVan, nam: chamNam, thang: chamThang },
      namXem: vao.namXem,
      khoangTuoi: cungDai?.daiVan
        ? `${cungDai.daiVan.tuTuoi}–${cungDai.daiVan.denTuoi} tuổi`
        : undefined,
      dauMoc: chon,
      cachCuc: nhanDangCachCuc(vao.laSo, tenCung)
        .filter((c) => c.loai !== 'han')
        .map((c) => c.ten)
        .slice(0, 4),
      canNang: { do: do_, can },
      lopHan: {
        nen,
        nhanManh: cap !== 'giai-doan' && !!iTrung && heSo(iTrung.chiIndex) > 0,
        goc,
        lyMuc,
        hanVaoDay: cacCungHan.find((c) => c.chiIndex === cung.chiIndex)?.vai ?? [],
      },
    };
  } catch {
    return null;
  }
}

/** Xếp cung gốc hỏng thì câu trả lời vẫn phải ra: khi đó mức chỉ còn qua cửa "rõ" */
function nenGocCua(laSo: LaSo, chiIndex: number, namXem: number, daTinh: number[]): NenGoc | null {
  try {
    return mucNenGoc(laSo, chiIndex, namXem, daTinh);
  } catch {
    return null;
  }
}

/**
 * Bóc khoảng tuổi ra khỏi dòng phụ đề của bài luận hạn.
 *
 * Chỉ dùng làm đường lùi khi cung đại vận không có khoảng tuổi. Dùng lại chuỗi
 * engine đã dựng thay vì tự tính lại: hai chỗ cùng tính một thứ là hai chỗ sẽ
 * lệch nhau sau vài lần sửa.
 */
/**
 * Mô tả hướng cho model — KHÔNG phải mệnh đề để chép.
 *
 * Bản cũ đưa ra 'nghiêng rõ về phía đẩy tới' và dặn "đặt thẳng vào câu", nên nó
 * ra mặt trước nguyên văn. Bản này đưa một MÃ viết hoa cộng một mô tả về việc
 * phải viết gì — mã viết hoa thì không chép vào văn xuôi được, và mô tả thì nói
 * về hình dạng câu chứ không cho sẵn câu.
 */
const MO_TA_HUONG: Record<HuongNghieng, string> = {
  'thuan-ro':
    'Dữ kiện nghiêng HẲN về phía CÓ / THUẬN. Viết câu đầu nói rõ điều đó, bằng lời thường, không rào đón.',
  'thuan-nhe':
    'Dữ kiện nghiêng về phía CÓ / THUẬN nhưng không áp đảo. Nói rõ là có nghiêng, và nói luôn phần chưa chắc nằm ở đâu.',
  'can-bang':
    'Dữ kiện hai bên ngang nhau thật. Nói THẲNG rằng nó ngang nhau — đó vẫn là một câu trả lời — rồi chỉ đích danh dữ kiện nào sẽ làm nó lệch.',
  'can-nhe':
    'Dữ kiện nghiêng về phía CHƯA / KHÓ nhưng không áp đảo. Nói rõ là có nghiêng, và nói luôn chỗ còn mở.',
  'can-ro':
    'Dữ kiện nghiêng HẲN về phía CHƯA / KHÓ. Viết câu đầu nói rõ điều đó, bằng lời thường, không rào đón.',
};

const TEN_LOP: Record<LopDauMoc, (n: NghiengVe) => string> = {
  nen: () => 'sẵn trên lá số gốc',
  'dai-van': (n) => `thuộc quãng đại vận${n.khoangTuoi ? ` ${n.khoangTuoi}` : ''}`,
  nam: (n) => `chạy theo năm ${n.namXem}`,
  thang: () => 'thuộc lớp tháng đang xét',
};

/**
 * Khối chèn vào prompt.
 *
 * Ba thứ CỐ Ý không có mặt ở đây, và mỗi thứ đều từng có:
 *   - con số đếm dữ kiện  → nó ra mặt trước thành "bảy yếu tố đỡ / hai yếu tố cản"
 *   - nhãn hướng viết sẵn → nó ra mặt trước nguyên văn
 *   - tên cung            → luật cấm tên cung ở mọi dạng, và `phanDoi` thay được
 */
export function khoiNghiengVe(n: NghiengVe | null): string {
  if (!n) return '';
  if (n.lopHan) return khoiTheoLopHan(n, n.lopHan);

  const moc: string[] = [];
  if (n.cham.daiVan && n.khoangTuoi) moc.push(`Đại vận ${n.khoangTuoi} CÓ đi qua phần này.`);
  /*
   * Câu hỏi về cả chặng dài: phải nói ra, không để model tự suy.
   *
   * Thiếu dòng này thì model vẫn mở bài bằng "Năm 2026…" theo thói quen, dù
   * khối dữ kiện không hề nhắc tới năm nào. Đo được trên câu thật "sau này tôi
   * có giàu có ko?" — bài trả lời neo vào tiểu hạn một năm, tức là trả lời một
   * câu người ta không hỏi.
   */
  if (n.cap === 'giai-doan') {
    moc.push(
      'Câu hỏi này KHÔNG hỏi về một năm cụ thể — nó hỏi về cả chặng dài. ' +
        'ĐỪNG mở bài bằng "Năm 2026…". Neo vào quãng đại vận bằng SỐ TUỔI, và vào ' +
        'cấu trúc sẵn có trên lá số, vì đó mới là thứ nói được về cả chặng.'
    );
  }
  if (n.cap !== 'giai-doan') {
    moc.push(
      n.cham.nam
        ? `Tiểu hạn năm ${n.namXem} CÓ rơi vào phần này — đây là mốc thời gian đáng nêu ra trong bài.`
        : `Tiểu hạn năm ${n.namXem} KHÔNG rơi vào phần này, nên chuyện ở đây năm nay chạy lặng hơn.`
    );
  }

  const dong = (d: DauMoc) => `- ${d.ten} (${TEN_LOP[d.lop](n)}) — ${d.y}`;
  const ben = (h: 'do' | 'can') => {
    const ds = n.dauMoc.filter((d) => d.huong === h);
    return ds.length ? ds.map(dong).join('\n') : '- (không có dữ kiện nào)';
  };

  return `

DỮ KIỆN CỦA PHẦN ĐANG HỎI — ĐÃ ĐỌC XONG TỪ LÁ SỐ, KHÔNG ĐƯỢC ĐẢO:
Phần đời đang hỏi: ${n.phanDoi}.
${moc.join('\n')}

Dữ kiện đang mở đường:
${ben('do')}

Dữ kiện đang cản lại:
${ben('can')}
${
    n.cachCuc.length
      ? `\nCÁCH CỤC đọc được ở phần này: ${n.cachCuc.join(', ')}
Phải nêu tên ít nhất MỘT cái ở câu kết luận hoặc ý đầu tiên, rồi dịch nghĩa ngay.
Tên sao không thay được việc này: sao thì lá số nào cũng có, còn cách cục là tổ
hợp hiếm — nó mới là thứ làm bài đọc này khác bài của người bên cạnh.`
      : ''
  }

XU HƯỚNG ENGINE ĐÃ CHỐT: [${n.huong.toUpperCase()}]
${MO_TA_HUONG[n.huong]}

CÁCH VIẾT — ĐÚNG THỨ TỰ NÀY, KHÔNG ĐẢO:

1. TRẢ LỜI THẲNG CÂU ĐƯỢC HỎI, ngay câu đầu, theo xu hướng trên. Người ta hỏi
   "có hay không" thì câu đầu phải nói được "có" hay "chưa" nghiêng về đâu.

2. NGAY SAU ĐÓ, NÊU ĐÍCH DANH ÍT NHẤT HAI DỮ KIỆN Ở TRÊN làm lý do — gọi thẳng
   tên nó, kèm lớp mang nó tới, rồi dịch nghĩa ngay trong cùng câu hoặc câu kế.
   Đây là NGOẠI LỆ của luật cấm thuật ngữ, và nó đi kèm điều kiện: nêu tên mà
   không dịch nghĩa thì vi phạm.

   NGOẠI LỆ NÀY KHÔNG GỒM TÊN CUNG. Được gọi thẳng: tên sao, tên lớp hạn (đại
   vận, tiểu hạn, lưu niên), tên cách cục. KHÔNG được gọi: Quan Lộc, Phúc Đức,
   Phu Thê, Thiên Di, Tài Bạch, Tật Ách, Điền Trạch, Tử Tức, Phụ Mẫu, Huynh Đệ,
   Nô Bộc — kể cả khi đổi giới từ thành "phần Phúc Đức", vì đổi giới từ không
   làm nó dễ hiểu hơn. Gọi thẳng phần đời, như dòng đầu khối này đã viết sẵn.
   Sai:  "tiểu hạn năm nay rơi vào phần Phúc Đức"
   Đúng: "tiểu hạn năm nay rơi vào ${n.phanDoi}"

   Hai ví dụ dưới dùng dữ kiện KHÔNG có trong lá số này — chúng cho thấy HÌNH
   DẠNG của câu, không phải nội dung để chép. Nội dung lấy từ danh sách trên.
   Viết đúng:  "Năm ${n.namXem} chuyện này nghiêng về hướng có: tiểu hạn năm nay
                rơi đúng vào phần bạn đời, mà ở đó sẵn có Hồng Loan — chuyện đôi
                lứa đến theo đường tự nhiên, ít phải sắp đặt."
   Viết sai:   "Năm ${n.namXem} nghiêng về phía thuận vì các yếu tố đang đỡ nhiều hơn yếu tố cản."

3. NÊU TÊN MỘT CÁCH CỤC ở trên, cũng trong hai ba câu đầu, dịch nghĩa liền sau.
   Đây là việc RIÊNG với việc 2, không phải một phần của nó: nêu đủ hai tên sao
   rồi VẪN CÒN THIẾU việc này. Sao thì lá số nào cũng có và hai người dễ trùng
   sao ở cùng một cung; cách cục là tổ hợp hiếm, nên nó mới là thứ làm bài đọc
   này khác bài của người bên cạnh.

4. Rồi mới đi tiếp như thường: điều trong bộ sao làm hướng ấy yếu đi (nếu có), đánh đổi, cách tự kiểm chứng.

CẤM — ĐÂY LÀ TIẾNG LÓNG NỘI BỘ CỦA HỆ THỐNG, KHÔNG PHẢI TIẾNG VIỆT:
"đẩy tới", "đang đỡ", "yếu tố đỡ", "yếu tố cản", "lực đỡ", "nghiêng về phía
thuận", "tương quan", "hai lực ngang nhau", và mọi câu đếm dữ kiện kiểu "bảy
yếu tố… so với hai yếu tố…". Người đọc không tra được chúng, không đối chiếu
được với đời mình, và không có lý do nào để tin. Thay vào đó luôn luôn là TÊN
của dữ kiện cộng nghĩa đời sống của nó.`;
}

/**
 * Khối prompt của phép cân theo lớp hạn (CEL-200).
 *
 * Khác khối cũ ở ba chỗ (quyết định 16/10/2026, mục hai mặt sửa theo C3/Q2):
 *   - hai danh sách chỉ gồm dữ kiện LỚP HẠN; sao gốc đứng riêng ở mục nền,
 *     ghi rõ là dẫn chứng, không quyết chiều;
 *   - không ép hai mặt — phía có dữ kiện thì nêu, phía mỏng thì không độn;
 *   - danh sách cấm thêm các tên nội bộ của phép cân và các câu tự nói về kho.
 */
function khoiTheoLopHan(n: NghiengVe, lh: NonNullable<NghiengVe['lopHan']>): string {
  const moc: string[] = [];
  if (n.cham.daiVan && n.khoangTuoi) moc.push(`Đại vận ${n.khoangTuoi} CÓ chạm phần này.`);
  if (n.cap === 'giai-doan') {
    moc.push(
      'Câu hỏi này KHÔNG hỏi về một năm cụ thể — nó hỏi về cả chặng mười năm. ' +
        `ĐỪNG mở bài bằng "Năm ${n.namXem}…". Neo vào quãng đại vận bằng SỐ TUỔI.`
    );
  } else {
    moc.push(
      n.cham.nam
        ? `Tiểu hạn năm ${n.namXem} CÓ chạm phần này — đây là mốc thời gian đáng nêu ra trong bài.`
        : `Tiểu hạn năm ${n.namXem} KHÔNG chạm phần này.`
    );
  }
  if (lh.nhanManh) {
    moc.push(`Năm ${n.namXem} tiểu hạn rơi đúng cung đại vận: hai lớp cùng nhấn một chỗ. Nói rằng chuyện ở phần này dễ nổi rõ hơn mọi năm, không khẳng định nó sẽ xảy ra.`);
  }

  const dong = (d: DauMoc) => `- ${d.ten} (${TEN_LOP[d.lop](n)}) — ${d.y}`;
  const ben = (h: 'do' | 'can') => {
    const ds = n.dauMoc.filter((d) => !d.haiMat && d.huong === h);
    return ds.length ? ds.map(dong).join('\n') : '- (lớp hạn không có dữ kiện nào ở phía này — phía này MỎNG)';
  };
  const haiMat = n.dauMoc.filter((d) => d.haiMat);
  const nen = lh.nen.length ? lh.nen.map((d) => `- ${d.ten} — ${d.y}`).join('\n') : '- (không có)';

  return `

DỮ KIỆN CỦA PHẦN ĐANG HỎI — ĐÃ ĐỌC XONG TỪ LÁ SỐ, KHÔNG ĐƯỢC ĐẢO:
Phần đời đang hỏi: ${n.phanDoi}.
${moc.join('\n')}

Câu này hỏi về THỜI GIAN, nên chiều kết luận lấy từ LỚP HẠN (đại vận, tiểu hạn,
sao lưu của năm, tứ hoá theo năm và theo đại vận) — thứ thay đổi theo quãng được hỏi.

Điều thuận lợi của lớp hạn:
${ben('do')}

Điều cản trở của lớp hạn:
${ben('can')}
${haiMat.length ? `\nCó cả mặt được lẫn mặt vướng, không nghiêng chiều nào:\n${haiMat.map(dong).join('\n')}\n` : ''}
NỀN SẴN TRÊN LÁ SỐ GỐC ở phần này — CHỈ để dẫn chứng, KHÔNG quyết chiều:
${nen}
Nền năm nào cũng như nhau, nên nó không trả lời được câu "quãng này thế nào".
Được nhắc để giải thích VÌ SAO lớp hạn tác động mạnh hay nhẹ ở đây; không được
dùng nó để lật chiều đã chốt dưới đây.
${
    n.cachCuc.length
      ? `\nCÁCH CỤC đọc được ở phần này: ${n.cachCuc.join(', ')}
Nêu tên ÍT NHẤT MỘT cách cục ở trên, dịch nghĩa ngay. Cách cục là cấu trúc gốc,
năm nào cũng như nhau: nó là DẪN CHỨNG vì sao phần này nhạy, không quyết chiều.`
      : ''
  }

XU HƯỚNG ENGINE ĐÃ CHỐT: [${n.huong.toUpperCase()}]
${MO_TA_HUONG[n.huong]}

CÁCH VIẾT — ĐÚNG THỨ TỰ NÀY, KHÔNG ĐẢO:

1. TRẢ LỜI THẲNG CÂU ĐƯỢC HỎI, ngay câu đầu, theo xu hướng trên.

2. CÓ CĂN CỨ THÌ NÊU, KHÔNG CÓ THÌ KHÔNG THÊM CHO ĐỦ. Nói phía theo xu hướng
   trước, nêu đích danh dữ kiện của nó — gọi thẳng tên, kèm lớp mang nó tới, rồi
   dịch nghĩa ngay. Phía kia có dữ kiện trong danh sách thì nêu đúng mức, cũng
   gọi tên như vậy. Phía nào ghi MỎNG thì không cần nhắc tới; đừng dựng một ý
   ngược chiều chỉ để bài có đủ hai mặt, và đừng bịa dữ kiện. Với câu hỏi thời
   gian, luật này thay cho mọi chỉ dẫn "cân cả hai mặt" hay "nói luôn phần chưa
   chắc / chỗ còn mở" ở trên: phần đó chỉ nói khi danh sách có dữ kiện cho nó.

   Tên được gọi thẳng: tên sao, tên tứ hoá (kể cả "lưu Hóa Kỵ" — nhưng chỉ đúng
   sao như danh sách trên), tên lớp hạn (đại vận, tiểu hạn, lưu niên), tên cách
   cục. KHÔNG gọi tên cung (Quan Lộc, Phúc Đức, Phu Thê, Thiên Di, Tài Bạch, Tật
   Ách, Điền Trạch, Tử Tức, Phụ Mẫu, Huynh Đệ, Nô Bộc) — gọi phần đời, như dòng
   đầu khối này đã viết sẵn.

3. Rồi mới đi tiếp: đánh đổi, việc nên làm, cách tự kiểm chứng.

CẤM — ĐÂY LÀ TIẾNG LÓNG NỘI BỘ CỦA HỆ THỐNG, KHÔNG PHẢI TIẾNG VIỆT:
"đẩy tới", "đang đỡ", "yếu tố đỡ", "yếu tố cản", "lực đỡ", "lực cản", "tín hiệu",
"chồng lớp", "lớp nền", "lớp hạn", "nền sẵn", "quyết chiều", "lật chiều", "dẫn chứng",
"nghiêng về phía thuận", "tương quan", "hai lực ngang
nhau", và mọi câu đếm dữ kiện. Không dùng chữ "nền", "nhịp", "phần nổi", "lớp
bên dưới", "gốc sâu" theo nghĩa bóng — kể cả khi dữ kiện cách cục viết "dựng nền":
nói thẳng việc cụ thể ("tích góp dần", "làm chắc từng bước"). Mỗi lần nêu một Hóa
thì nêu luôn tên sao nhận hoá ngay sau nó, đúng như dữ kiện ("Hóa Kỵ vào Văn Xương"); dữ kiện không ghi sao nào nhận thì đừng
nêu Hóa đó. Ghi rõ Hóa thuộc năm sinh, năm đang xem hay đại vận, đúng như dữ kiện: "Hóa Quyền
gốc vào Vũ Khúc", "lưu Hóa Kỵ năm 2026 vào Liêm Trinh", "Hóa Kỵ đại vận vào Thiên Cơ". Nói "điều thuận lợi", "điều cản trở" bằng lời thường. Cũng KHÔNG nói "không có tài liệu", "không có nguồn", "kho chưa có" —
người đọc không hỏi về kho; chưa chắc thì nói mức chắc chắn bằng lời thường.`;
}
