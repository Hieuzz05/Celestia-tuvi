import { docObjectJson } from './doc-json';
import { cumVietHoa } from './cum-tu-khoa';
import { boDau, nhanDangThucThe, type ThucThe } from './thuc-the';

/**
 * Query Planner — quyết định phải đi tìm cái gì, TRƯỚC khi đụng tới embedding.
 *
 * Trước đây truy vấn là `${cauHoi}. ${saoMenh}`: ném nguyên câu người dùng cộng
 * với vài sao cung Mệnh vào vector search. Hỏi "năm nay có nên đổi việc không"
 * thì cung Quan Lộc — nơi thật sự chứa câu trả lời — không xuất hiện ở đâu cả.
 *
 * Planner làm ba việc: đọc ra chủ đề, suy ra các cung liên quan, và xác định
 * lớp hạn cần xem. Tất cả bằng luật. LLM chỉ được gọi khi luật không kết luận
 * được, và đó là bước sau (chưa bật ở P0).
 *
 * Cấu hình có số phiên bản vì mỗi lần sửa bảng dưới đây là đổi kết quả truy
 * hồi. Không đánh số thì không so sánh được hai lần chạy eval.
 */

export const PHIEN_BAN_PLANNER = '2026.10.4';

export type ChuDe = 'su-nghiep' | 'tai-chinh' | 'tinh-cam' | 'gia-dao' | 'suc-khoe' | 'tong-quan';

export type LopHan = 'ban-menh' | 'dai-van' | 'luu-nien' | 'nguyet-han';

/**
 * Trục ý định — người hỏi muốn LÀM GÌ với câu trả lời.
 *
 * Chủ đề nói câu hỏi VỀ cái gì; ý định nói người ta cần gì. Hai câu cùng chủ đề
 * sự nghiệp — "công việc tôi thế nào" và "tôi có nên nhận offer này không" —
 * cần hai câu trả lời khác hẳn nhau về hình dạng lẫn về lớp dữ liệu phải lấy.
 * Thiếu trục này thì mọi câu ra cùng một khuôn.
 */
export type YDinh =
  | 'quyet-dinh'   // "có nên…", "chọn A hay B" — xin lời khuyên để tự quyết
  | 'co-khong'     // "năm 2026 có chuyển việc ko" — xin một nhận định có/không
  | 'thoi-diem'    // "khi nào", "lúc này", "năm nay có hợp"
  | 'giai-thich'   // "vì sao tôi hay…"
  | 'tra-cuu'      // "Lộc Tồn ở Tài Bạch nghĩa là gì"
  | 'mo-ta';       // mặc định

/**
 * Trục thời gian — câu hỏi nhắm vào QUÃNG nào. Tách hẳn khỏi ý định.
 *
 * "Sắp tới tôi có người yêu không" là câu có/không về một quãng gần, không phải
 * câu hỏi "khi nào". Trước 2026.10.2 chữ "sắp tới" bị đếm là ý định thoi-diem,
 * còn chữ "tương lai" trong "tương lai gần" kéo câu thành chặng dài — một câu
 * hỏi về vài tháng tới được trả lời bằng quãng mười năm.
 */
export type PhamViThoiGian =
  | 'khong-ro'   // không nói mốc nào
  | 'gan'        // "sắp tới", "tương lai gần", "thời gian tới", "vài tháng tới"
  | 'thang'      // "tháng này", "tháng tới"
  | 'nam'        // "năm nay", "năm sau", "năm 2028"
  | 'giai-doan'; // "sau này", "cả đời", "những năm tới"

export interface KeHoachTruyVan {
  chuDe: ChuDe;
  yDinh: YDinh;
  /** Chủ đề đọc được từ luật hay chỉ là mặc định khi không có tín hiệu nào */
  chacChan: boolean;
  /** Chủ đề do model phân loại chứ không do luật — chỉ để ghi trace */
  phanLoaiBangModel?: boolean;
  cungLienQuan: string[];
  lopHan: LopHan[];
  thucThe: ThucThe[];
  /** Câu truy vấn đã viết lại cho retrieval — không phải câu người dùng gõ */
  truyVan: string;
  /**
   * Truy vấn riêng cho nhánh từ khoá: chỉ những thuật ngữ đặc trưng.
   *
   * Nhánh từ khoá tồn tại để bắt ĐÚNG CHỮ. Ném cả câu văn vào đó thì các từ nối
   * ("của", "thế nào") lấn át tên sao, mà tên sao mới là thứ nó giỏi hơn vector.
   */
  truyVanTuKhoa: string;
  /**
   * Những tên riêng trong `truyVanTuKhoa` phải tìm NGUYÊN CỤM — tên cách cục,
   * cụm viết hoa người dùng gõ, tên cung khi có dùng. Xem lib/rag/cum-tu-khoa.ts.
   */
  cumTuKhoa?: string[];
  phamViThoiGian: PhamViThoiGian;
  /**
   * Năm (âm) người hỏi gọi đích danh: "năm 2028", hay "năm sau" khi biết năm
   * đang xem. Có thì nó thắng năm đang xem ở MỌI chỗ đọc năm trong lượt — xem
   * `namHieuLuc` trong tra-loi.ts.
   */
  namMucTieu?: number;
  /**
   * Tháng (âm) người hỏi gọi đích danh: "tháng 3", hay "tháng này / tháng tới"
   * khi biết tháng đang xem. Có thì nó thắng tháng đang xem ở dữ kiện nguyệt hạn
   * và hướng nghiêng — xem `thangHieuLuc` trong tra-loi.ts. "Tháng tới" từ tháng
   * 12 thì sang tháng 1 của năm sau, và `namMucTieu` tăng theo.
   */
  thangMucTieu?: number;
  phienBan: string;
}

/**
 * Chủ đề → cung. Bảng này là kiến thức tử vi, không phải lựa chọn kỹ thuật:
 * hỏi chuyện công việc mà chỉ đọc Quan Lộc là thiếu — Mệnh cho biết người đó
 * hợp cách làm việc nào, Tài Bạch cho biết đổi việc có được gì, Thiên Di cho
 * biết cơ hội đến từ trong hay ngoài.
 */
const CUNG_THEO_CHU_DE: Record<ChuDe, string[]> = {
  'su-nghiep': ['Quan Lộc', 'Mệnh', 'Tài Bạch', 'Thiên Di'],
  'tai-chinh': ['Tài Bạch', 'Quan Lộc', 'Điền Trạch', 'Phúc Đức'],
  'tinh-cam': ['Phu Thê', 'Mệnh', 'Phúc Đức', 'Thiên Di'],
  'gia-dao': ['Phụ Mẫu', 'Huynh Đệ', 'Điền Trạch', 'Phúc Đức'],
  'suc-khoe': ['Tật Ách', 'Mệnh', 'Phúc Đức'],
  'tong-quan': ['Mệnh', 'Phúc Đức', 'Thiên Di'],
};

/**
 * Từ khoá nhận chủ đề. Viết không dấu vì câu hỏi sẽ được chuẩn hoá trước khi so.
 * Cố ý dùng từ người dùng thật sự gõ, không dùng thuật ngữ tử vi — thuật ngữ đã
 * có từ điển thực thể lo.
 *
 * Khớp theo TỪ, không theo chuỗi con. Bộ vàng từng bắt được lỗi đúng kiểu này:
 * từ khoá "thi" nằm lọt trong "thì" và trong "thiên", khiến "Tử Vi thủ mệnh thì
 * tính cách thế nào" bị đọc thành câu hỏi sự nghiệp.
 */
const TU_KHOA_CHU_DE: Record<Exclude<ChuDe, 'tong-quan'>, string[]> = {
  'su-nghiep': [
    'cong viec', 'su nghiep', 'nghe nghiep', 'lam nghe', 'nghe gi', 'cong danh',
    'doi viec', 'nhay viec', 'thang chuc', 'thang tien', 'sep', 'dong nghiep',
    'khoi nghiep', 'kinh doanh', 'nghi viec', 'phong van', 'du an', 'chuc vu',
    'hoc hanh', 'thi cu',
    // Nhóm dưới thêm ở phiên bản 2026.09.3. Không có chúng thì câu hỏi thường
    // gặp nhất — "tôi vừa nhận được một offer, có nên nhận không" — rơi về
    // 'tong-quan' và cung Quan Lộc không bao giờ được truy hồi.
    'offer', 'loi moi', 'moi lam', 'nhan viec', 'chuyen viec', 'chuyen cong ty',
    'chuyen nganh', 'doi nganh', 'nganh khac', 'nganh nghe', 'trai nganh',
    'deal', 'thu viec', 'thu vien', 'on boarding', 'onboarding', 'tang luong',
    'dam phan luong', 'bi sa thai', 'sa thai', 'layoff', 'nghi that nghiep',
    'that nghiep', 'nhay sang', 'doi cong ty', 'vao lam', 'ra rieng',
    'team lead', 'quan ly', 'lanh dao', 'tuyen dung', 'ung tuyen', 'cv',
  ],
  'tai-chinh': [
    'tien', 'tai chinh', 'tai loc', 'thu nhap', 'luong', 'dau tu', 'chung khoan',
    'no nan', 'vay', 'tiet kiem', 'giau', 'ngheo', 'phat tai', 'lam an', 'buon ban',
    'mua nha', 'mua dat', 'bat dong san', 'tai san',
    'vay ngan hang', 'tra gop', 'lai suat', 'goi von', 'von', 'crypto',
    'coin', 'mua vang', 'gia vang', 'quy dau tu', 'bao hiem', 'chi tieu',
    'pha san', 'no xau',
  ],
  'tinh-cam': [
    'tinh cam', 'tinh duyen', 'nguoi yeu', 'ban trai', 'ban gai', 'hon nhan',
    'cuoi', 'ket hon', 'lay vo', 'lay chong', 'vo chong', 'ly hon', 'chia tay',
    'doc than', 'ban doi', 'hop tuoi',
    'to tinh', 'cau hon', 'quay lai', 'nguoi cu', 'crush', 'hen ho',
    'song thu', 'ngoai tinh', 'tha thu', 'yeu xa', 'gia dinh chong',
    'gia dinh vo', 'dam cuoi',
    /*
     * Cách người ta hỏi chuyện tình cảm mà KHÔNG gọi tên nó.
     *
     * "Có ai đang để ý tôi không" rơi vào 'tong-quan' trước khi có mấy dòng
     * này, và hậu quả không dừng ở một nhãn sai trong log: 'tong-quan' không
     * ứng vào cung nào, nên khối dữ kiện trả về RỖNG và bài mất sạch căn cứ.
     * Câu trả lời chung chung người dùng nhận về bắt đầu từ đúng chỗ này.
     *
     * Đây lại là hình câu hỏi phổ biến nhất của người chưa có ai: họ không hỏi
     * "tình duyên tôi thế nào", họ hỏi "có ai để ý tôi không".
     *
     * 'co ai' cố ý KHÔNG có mặt: nó đứng đầu quá nhiều câu chẳng liên quan
     * ("có ai từng làm việc này chưa"). Đặc trưng nằm ở 'de y', 'thich toi'.
     */
    'de y', 'thich toi', 'don phuong', 'tim hieu', 'nguoi thuong',
    'duyen', 'tim duoc nguoi', 'gap duoc nguoi', 'tan tinh', 'theo duoi',
    'mai mot', 'cap ke',
    /*
     * Gọi người bạn đời bằng quan hệ sở hữu (2026.10.1).
     *
     * "chồng tôi có phải Nguyễn Duy Hiếu ko" rơi về 'tong-quan' vì bảng chỉ có
     * dạng hành động ("lấy chồng", "vợ chồng"). Người đã cưới thì hỏi bằng
     * "chồng tôi", "vợ mình" — đó là chuyện tình cảm, không phải gia đạo.
     */
    'chong toi', 'vo toi', 'chong minh', 'vo minh', 'chong em', 'vo em',
    'chong cua toi', 'vo cua toi',
  ],
  'gia-dao': [
    'gia dinh', 'cha me', 'bo me', 'anh em', 'anh chi em', 'con cai',
    'ho hang', 'phu mau', 'sinh con',
    // 'bo' và 'me' trần trụi thì "bỏ dở giữa chừng" thành câu hỏi gia đạo —
    // đo được ngay khi vừa thêm. Phải đi kèm sở hữu mới đủ đặc trưng.
    'nuoi con', 'bo me toi', 'bo cua toi', 'me cua toi', 'bo minh', 'me minh',
    'ong ba', 'chuyen nha', 'ra o rieng',
    'song chung', 'cham soc bo me', 'thua ke', 'chia tai san',
  ],
  'suc-khoe': [
    'suc khoe', 'benh', 'benh tat', 'om', 'om dau', 'the trang', 'tinh than',
    'stress', 'met moi', 'mat ngu', 'tai nan', 'phau thuat', 'di kham',
    'kiet suc', 'burn out', 'burnout', 'tram cam', 'lo au', 'nghi ngoi',
    'tap luyen', 'an uong', 'nhip song', 'nang luong',
  ],
};

/**
 * Cung → chủ đề.
 *
 * Người dùng gọi đích danh một cung là tín hiệu mạnh hơn mọi từ khoá: "Lộc Tồn ở
 * Tài Bạch có tốt không" không chứa từ nào về tiền, nhưng rõ ràng là câu hỏi tài
 * chính. Bảng này là chiều ngược của CUNG_THEO_CHU_DE, viết tay vì không phải
 * ánh xạ một-một (Mệnh xuất hiện ở nhiều chủ đề).
 */
const CHU_DE_THEO_CUNG: Record<string, ChuDe> = {
  'Quan Lộc': 'su-nghiep',
  'Tài Bạch': 'tai-chinh',
  'Điền Trạch': 'tai-chinh',
  'Phu Thê': 'tinh-cam',
  'Phụ Mẫu': 'gia-dao',
  'Huynh Đệ': 'gia-dao',
  'Tử Tức': 'gia-dao',
  'Tật Ách': 'suc-khoe',
  'Mệnh': 'tong-quan',
  'Phúc Đức': 'tong-quan',
  'Thiên Di': 'tong-quan',
  'Nô Bộc': 'tong-quan',
};

/**
 * Cụm báo phạm vi thời gian. Khớp theo cụm DÀI NHẤT tại mỗi vị trí, nên cụm cụ
 * thể luôn nuốt cụm chung nằm trong nó: "tương lai gần" là 'gan', chữ "tương
 * lai" bên trong không còn được đếm lần nữa; "vài tháng tới" là 'gan' chứ không
 * phải 'thang'; "những năm tới" là 'giai-doan' chứ không phải năm sau.
 *
 * 'giai-doan' giữ nguyên nhóm chữ chặng dài cũ (đo được trên câu thật: "sau này
 * tôi có giàu có ko?" từng nhận về một bài mở bằng "Năm 2026…"). Cố ý KHÔNG có
 * "lâu dài": nó hay đi với một mốc gần ("kế hoạch lâu dài cho năm nay").
 */
const CUM_PHAM_VI: Record<Exclude<PhamViThoiGian, 'khong-ro'>, string[]> = {
  gan: [
    'tuong lai gan', 'sap toi', 'thoi gian toi', 'thoi gian gan', 'vai thang toi',
    'may thang toi', 'vai thang nua', 'may thang nua',
  ],
  thang: ['thang nay', 'thang toi', 'thang sau', 'trong thang', 'nguyet han'],
  // "sang năm" là cách nói năm sau — và là chữ mở đầu chip "Sang năm <Can Chi> thì sao?"
  nam: [
    'nam nay', 'nam toi', 'nam sau', 'sang nam', 'nam ngoai', 'trong nam', 'luu nien', 'tieu han',
    'sau tet', 'ra tet', 'het tet', 'tet nay', 'dip tet',
  ],
  'giai-doan': [
    'sau nay', 've sau', 'tuong lai', 've gia', 'cuoi doi', 'ca doi', 'suot doi',
    'doi toi', 'den gia', 'luc gia', 'mai sau',
    // Mọi cách nói "mười năm tới", "vài năm nữa", "hai năm nay" đã được `goiQuangNam` quy về hai cụm này
    'nhung nam toi', 'nhieu nam nay',
  ],
};

/** Năm lệch so với năm đang xem, cho những cụm nói năm bằng lời */
const LECH_NAM: Record<string, number> = {
  'nam nay': 0, 'nam toi': 1, 'nam sau': 1, 'sang nam': 1, 'nam ngoai': -1,
};
/**
 * Hai cụm người ta nói theo tờ lịch treo tường. Từ 1/1 tới Tết, lịch đã sang 2027 mà năm âm vẫn là
 * 2026: "năm nay" khi ấy là 2027, "năm ngoái" là 2026. Còn "năm tới", "sang năm" thì vẫn đếm từ
 * năm âm đang chạy, cũng ra 2027: trước Tết, "sang năm" là qua Tết.
 */
const CUM_THEO_LICH_TREO_TUONG = new Set(['nam nay', 'nam ngoai']);
/**
 * Tết là chỗ giao hai năm âm. Từ tháng 9 âm trở đi, "sau Tết", "ra Tết", "Tết này" là năm âm kế
 * tiếp; hỏi hồi đầu năm thì cái Tết ấy là Tết vừa rồi, vẫn thuộc năm đang chạy.
 */
const CUM_QUA_TET = new Set(['sau tet', 'ra tet', 'het tet', 'tet nay', 'dip tet']);
const THANG_AM_DA_NGONG_TET = 9;

/** Câu hỏi về chính lúc này, không phải về cả một năm sắp mở ra */
const CHU_LUC_NAY = /\b(dao nay|gan day|hien tai|hien gio|bay gio|luc nay|truoc tet)\b/;

/**
 * Năm đọc khi câu KHÔNG nói rõ năm nào.
 *
 * Quanh năm thì đó là năm âm đang chạy. Từ 1/1 tới Tết, năm âm ấy chỉ còn vài tuần, luận nó là
 * luận một năm sắp hết: đọc năm sắp sang, trừ câu hỏi về lúc này ("dạo này", "hiện tại").
 *
 * Không nhét vào `namMucTieu`: có `namMucTieu` nghĩa là NGƯỜI HỎI đã gọi tên một năm, và chỗ kế
 * thừa ngữ cảnh lẫn chỗ giải thích câu trước đều dựa vào nghĩa đó.
 */
export function namKhiKhongNoi(cauHoi: string, namXem: number, namNay: number): number {
  if (namNay !== namXem + 1) return namXem;
  return CHU_LUC_NAY.test(tuCua(boDauCauHoi(cauHoi)).join(' ')) ? namXem : namNay;
}

/** Cụm → phạm vi, tra một lần */
const PHAM_VI_THEO_CUM = new Map<string, Exclude<PhamViThoiGian, 'khong-ro'>>(
  (Object.entries(CUM_PHAM_VI) as [Exclude<PhamViThoiGian, 'khong-ro'>, string[]][]).flatMap(
    ([pv, ds]) => ds.map((c) => [c, pv] as const)
  )
);

/**
 * Khi một câu nói hai mốc, mốc HẸP hơn thắng: "tháng tới năm nay" hỏi về một
 * tháng, "sắp tới, năm sau" hỏi về một năm. Chặng dài đứng cuối vì nó là nền
 * cho mọi mốc còn lại.
 */
const UU_TIEN_PHAM_VI: Exclude<PhamViThoiGian, 'khong-ro'>[] = ['thang', 'nam', 'gan', 'giai-doan'];

/** Tháng lệch so với tháng đang xem, cho những cụm nói tháng bằng lời */
const LECH_THANG: Record<string, number> = { 'thang nay': 0, 'thang toi': 1, 'thang sau': 1 };

/** Năm viết bằng số. "sinh năm 1990" là năm sinh, không phải năm được hỏi. */
const LA_NAM_SO = /^(?:19|20)\d\d$/;
/** "ba" (cha), "sáu" (sau), "năm" bỏ dấu là chữ khác nên chỉ nhận chữ số và "hai" */
const SO_NHIEU_THANG = /^(?:[2-9]|1[0-2]|hai)$/;

/**
 * Năm số đứng trần (không có chữ "năm" trước) thường là năm sinh: "Tôi 1995",
 * "bố tôi 1965", "tuổi 1995", "3/5/1995". Năm sinh lọt vào làm năm mục tiêu thì
 * engine đọc tiểu hạn ở tuổi âm 1 hoặc âm — dữ kiện vô nghĩa mang tiếng engine.
 * Nên năm trần chỉ là năm được hỏi khi đứng đầu câu hoặc ngay sau một từ chỉ
 * mốc (danh sách CHO PHÉP, không phải danh sách chặn — người, tuổi, ngày sinh
 * viết theo vô số cách; "tới" vắng mặt vì bỏ dấu thì trùng "tôi"), và (khi
 * biết năm đang xem) không lùi quá một năm.
 * "năm N" viết rõ luôn thắng năm trần.
 */
const TRUOC_NAM_SINH = new Set(['sinh', 'tuoi']);
const TRUOC_NAM_HOI = new Set(['den', 'vao', 'cuoi', 'dau', 'tu', 'truoc', 'sau', 'giua', 'khoang', 'nua']);

function laNamTranDuocHoi(tu: string[], i: number, namXem?: number): boolean {
  if (i > 0 && !TRUOC_NAM_HOI.has(tu[i - 1])) return false;
  return namXem === undefined || Number(tu[i]) >= namXem - 1;
}

/**
 * Đọc phạm vi thời gian và năm mục tiêu từ các từ của câu (đã bỏ dấu, đã chuẩn
 * hoá viết tắt).
 *
 * Quét trái sang phải, tại mỗi vị trí lấy cụm dài nhất có trong bảng — cùng một
 * luật cho mọi cặp cụm lồng nhau, không vá từng cặp.
 */
function doanPhamViThoiGian(
  tu: string[],
  namXem?: number,
  thangXem?: number,
  namNay: number | undefined = namXem
): { phamViThoiGian: PhamViThoiGian; namMucTieu?: number; thangMucTieu?: number } {
  const gap = new Set<Exclude<PhamViThoiGian, 'khong-ro'>>();
  let namMucTieu: number | undefined;
  let thangMucTieu: number | undefined;
  /** Năm âm chứa "tháng này / tháng tới" */
  let namCuaThangLoi: number | undefined;

  let namTran: number | undefined;

  for (let i = 0; i < tu.length; ) {
    if (LA_NAM_SO.test(tu[i])) {
      if (tu[i - 1] === 'nam' && !TRUOC_NAM_SINH.has(tu[i - 2] ?? '')) {
        gap.add('nam');
        namMucTieu ??= Number(tu[i]);
      } else if (laNamTranDuocHoi(tu, i, namXem)) {
        gap.add('nam');
        namTran ??= Number(tu[i]);
      }
      i += 1;
      continue;
    }
    // "tháng 3", "tháng 11" — một tháng cụ thể
    if (tu[i] === 'thang' && /^(?:[1-9]|1[0-2])$/.test(tu[i + 1] ?? '')) {
      gap.add('thang');
      thangMucTieu ??= Number(tu[i + 1]);
      i += 2;
      continue;
    }
    // "6 tháng tới" là một quãng gần, không phải "tháng tới"
    if (SO_NHIEU_THANG.test(tu[i]) && tu[i + 1] === 'thang' && ['toi', 'nua', 'sau', 'sap'].includes(tu[i + 2] ?? '')) {
      gap.add('gan');
      i += 3;
      continue;
    }
    let khop = 0;
    for (let n = Math.min(4, tu.length - i); n >= 1; n--) {
      const cum = tu.slice(i, i + n).join(' ');
      const pv = PHAM_VI_THEO_CUM.get(cum);
      if (!pv) continue;
      gap.add(pv);
      const namGoc = CUM_THEO_LICH_TREO_TUONG.has(cum) ? namNay : namXem;
      if (namGoc !== undefined && cum in LECH_NAM) namMucTieu ??= namGoc + LECH_NAM[cum];
      if (namXem !== undefined && thangXem !== undefined && CUM_QUA_TET.has(cum)) {
        namMucTieu ??= thangXem >= THANG_AM_DA_NGONG_TET ? namXem + 1 : namXem;
      }
      if (thangXem !== undefined && cum in LECH_THANG && thangMucTieu === undefined) {
        const t = thangXem + LECH_THANG[cum];
        thangMucTieu = t > 12 ? t - 12 : t;
        // Tháng tới của tháng 12 là tháng 1 NĂM SAU — không đổi năm thì nguyệt
        // hạn rơi về tháng 1 của năm đang xem, tức là một tháng đã qua.
        if (t > 12 && namXem !== undefined) namMucTieu ??= namXem + 1;
        if (namXem !== undefined) namCuaThangLoi = t > 12 ? namXem + 1 : namXem;
      }
      khop = n;
      break;
    }
    i += khop || 1;
  }
  namMucTieu ??= namTran;
  // "Tháng này trong năm nay", hỏi giữa 1/1 và Tết: tháng đang chạy vẫn thuộc năm âm cũ.
  if (namNay !== namXem && namCuaThangLoi !== undefined && namMucTieu === namNay) namMucTieu = namCuaThangLoi;

  const phamViThoiGian = UU_TIEN_PHAM_VI.find((pv) => gap.has(pv)) ?? 'khong-ro';
  return {
    phamViThoiGian,
    ...(namMucTieu === undefined ? {} : { namMucTieu }),
    ...(thangMucTieu === undefined ? {} : { thangMucTieu }),
  };
}

/*
 * Lưu niên và nguyệt hạn KHÔNG còn ở bảng này: chúng đến từ phạm vi thời gian
 * ('nam', 'thang'), vốn khớp cụm dài nhất. Khớp theo cụm con như ở đây thì
 * "năm tới" bên trong "những năm tới" kéo lưu niên vào một câu hỏi chặng dài,
 * và "tháng tới" bên trong "vài tháng tới" kéo nguyệt hạn vào một câu hỏi gần.
 */
const TU_KHOA_HAN: [LopHan, string[]][] = [
  ['dai-van', ['dai van', 'dai han', 'muoi nam', '10 nam', 'giai doan nay', 'nhung nam toi', 'nhieu nam nay']],
  ['ban-menh', ['ca doi', 'suot doi', 'ban chat', 'tinh cach', 'ban menh', 'so phan']],
];

/**
 * Từ khoá nhận ý định. Cùng luật với TU_KHOA_CHU_DE: khớp theo TỪ, không theo
 * chuỗi con.
 *
 * 'tra-cuu' cố ý hẹp nhất: nó là ý định DUY NHẤT làm THU HẸP lớp hạn, nên nhận
 * nhầm ở đây đắt hơn hẳn nhận nhầm ở ba ý định kia. Ba ý định kia chỉ thêm lớp,
 * thêm thừa thì bài loãng một chút; nhận nhầm tra-cuu thì dữ kiện đại vận biến
 * mất khỏi prompt và không có gì báo.
 */
const TU_KHOA_Y_DINH: Record<Exclude<YDinh, 'mo-ta' | 'co-khong'>, string[]> = {
  'quyet-dinh': [
    'co nen', 'nen khong', 'co nen khong', 'nen hay', 'quyet dinh', 'lua chon',
    'co dang', 'dang khong', 'lieu co', 'co on khong', 'co hop ly',
    'dong y', 'tu choi', 'chot', 'nhan hay', 'di hay', 'o lai hay',
  ],
  'thoi-diem': [
    'khi nao', 'bao gio', 'luc nao', 'thoi diem', 'luc nay', 'hien gio',
    'den bao gio', 'may tuoi', 'nam bao nhieu tuoi', 'dung luc',
    'co phai luc', 'thoi gian nao',
  ],
  'giai-thich': [
    'vi sao', 'tai sao', 'sao toi', 'sao lai', 'vi dau', 'do dau', 'ly do',
    'giai thich', 'nguyen nhan', 'sao ma',
  ],
  'tra-cuu': [
    'nghia la gi', 'la gi', 'la cach gi', 'co nghia', 'dinh nghia',
    'nghia the nao', 'giai nghia', 'y nghia', 'hieu the nao', 'doc the nao',
  ],
};

/**
 * Thứ tự phân xử khi nhiều ý định cùng chạm.
 *
 * "Năm nay tôi có nên đổi việc không" chạm cả quyet-dinh lẫn thoi-diem, và nếu
 * chấm bằng tổng độ dài từ khoá thì thoi-diem thắng vì cụm 'nam nay' dài hơn —
 * trong khi thứ người ta thật sự cần là một quyết định. Quyết định luôn đứng
 * trước: một câu "có nên" đã ngầm chứa "lúc này", chiều ngược lại thì không.
 */
const UU_TIEN_Y_DINH: Exclude<YDinh, 'mo-ta'>[] = [
  'quyet-dinh', 'co-khong', 'tra-cuu', 'giai-thich', 'thoi-diem',
];

/**
 * Câu hỏi có/không, nhận theo CẤU TRÚC chứ không theo từ khoá.
 *
 * Tiếng Việt hỏi có/không bằng cách đặt "không" (hay "chưa") ở CUỐI câu. Đó là
 * một dấu hiệu hình thức, chắc hơn mọi danh sách từ khoá — và không có cách nào
 * liệt kê hết động từ đứng giữa: chuyển việc, lấy chồng, mua nhà, hợp nghề…
 *
 * Phải xét VỊ TRÍ, không chỉ xét có mặt: "tôi không thích công việc hiện tại,
 * phải làm sao" cũng chứa "không" nhưng là câu kể. Chữ "không" đứng TRƯỚC một
 * động từ hay tính từ là phủ định ("nhưng không hạnh phúc"); chỉ "không" KHÉP
 * một vế câu mới là dấu hỏi.
 *
 * Nhưng "cuối câu" không có nghĩa là từ cuối cùng. Người ta hay hỏi xong rồi
 * nói thêm mốc thời gian, hay chêm một tiểu từ: "sắp tới tôi có người yêu ko?
 * tương lai gần", "có người yêu không trong tương lai gần", "có hợp không với
 * tôi ạ". Luật cũ nhìn ba từ cuối của CẢ câu nên lỡ hết các câu này. Luật này
 * xét từng vế (tách ở dấu câu), gọt đuôi những chữ không mang nội dung — mốc
 * thời gian, tiểu từ, đại từ — rồi mới xem vế có khép bằng "không"/"chưa".
 */
function laCauCoKhong(cauKhongDau: string): boolean {
  return cauKhongDau.split(/[?.!;,\n]+/).some((ve) => {
    const tu = tuCua(ve);
    let cuoi = tu.length;
    for (let got = 1; got && cuoi > 0; cuoi -= got) {
      got = DUOI_KHONG_NOI_DUNG.has(tu[cuoi - 1]) || /^\d+$/.test(tu[cuoi - 1]) ? 1 : 0;
      // Cụm thời gian gọt NGUYÊN CỤM, không gọt từng mảnh: "lại" trong "tương
      // lai" là mảnh thời gian, còn "lãi" trong "không lãi" là nội dung.
      for (let n = Math.min(4, cuoi); n >= 2 && !got; n--) {
        if (PHAM_VI_THEO_CUM.has(tu.slice(cuoi - n, cuoi).join(' '))) got = n;
      }
    }
    return cuoi >= 2 && (tu[cuoi - 1] === 'khong' || tu[cuoi - 1] === 'chua');
  });
}

/**
 * Chữ được gọt khỏi đuôi một vế trước khi xem vế có khép bằng "không".
 *
 * Chỉ gồm chữ KHÔNG BAO GIỜ là động từ hay tính từ chính của câu: tiểu từ,
 * đại từ, giới từ ("nam" là chữ "năm" trước một năm viết bằng số). Cụm thời
 * gian thì gọt theo bảng CUM_PHAM_VI, nguyên cụm. Thêm một tính từ vào đây là
 * biến câu phủ định thành câu hỏi: "không vui" mà gọt mất "vui" thì còn "không".
 */
const DUOI_KHONG_NOI_DUNG = new Set([
  // tiểu từ cuối câu
  'a', 'ha', 'nhi', 'nhe', 'chu', 'vay', 'the', 'day', 'ta', 'ah', 'oi',
  // đại từ, giới từ
  'toi', 'minh', 'em', 'anh', 'chi', 'voi', 'cho', 'nua', 'trong', 'nam',
]);

/**
 * Bỏ dấu câu hỏi để so từ khoá — nhưng giữ lại những chữ mà bỏ dấu là đổi nghĩa.
 *
 * "vậy" bỏ dấu thành "vay", và "vay" là từ khoá tài chính: "sao vậy?" thành câu
 * hỏi tiền bạc. Chữ có dấu thì không mơ hồ, nên thay nó bằng một dấu không phải
 * chữ TRƯỚC khi bỏ dấu. Người gõ không dấu ("sao vay") vẫn mơ hồ thật, và vẫn
 * được tính là "vay" như trước.
 */
function boDauCauHoi(cauHoi: string): string {
  return boDau(
    goiQuangNam(goiThangTheoSo(cauHoi))
      .replace(/(?<![\p{L}\p{M}])vậy(?![\p{L}\p{M}])/giu, ' ')
      // "qua Tết", "Tết tới" là sau Tết; bỏ dấu rồi thì lẫn với "quà Tết", "Tết tôi"
      .replace(/(?<![\p{L}\p{M}])(?:qua\s+tết|tết\s+tới)(?![\p{L}\p{M}])/giu, 'sau tết')
      // "Năm tôi 30 tuổi" không phải "năm tới"
      .replace(/(?<![\p{L}\p{M}])(năm|tháng)\s+tôi(?![\p{L}\p{M}])/giu, '$1 mình')
  );
}

/**
 * "Tháng Giêng", "tháng Chạp" → "tháng 1 âm", "tháng 12 âm": hai tên này chỉ dùng cho lịch âm.
 * Mọi chỗ đọc tháng trong câu hỏi phải đi qua đây, để không chỗ nào hiểu khác chỗ nào.
 */
export function goiThangTheoSo(cauHoi: string): string {
  return cauHoi
    .normalize('NFC')
    .replace(/(?<![\p{L}\p{M}])(th[aá]ng)\s+(?:giêng|gieng)(?![\p{L}\p{M}])/giu, '$1 1 âm')
    .replace(/(?<![\p{L}\p{M}])(th[aá]ng)\s+(?:chạp|chap)(?![\p{L}\p{M}])/giu, '$1 12 âm');
}

/** "mười", "3", "vài"… đứng trước chữ "năm". Số to chỉ nhận mốc tròn: "em 25 năm tới" là nói tuổi */
const SO_NAM = '[2-9]|10|15|20|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|chục|vài|mấy|dăm|nhiều|nhiêu|bao|những|các';
const SO_NAM_KD = '[2-9]|10|15|20|hai|ba|bon|bay|tam|chin|muoi|chuc|vai|may|nhieu|bao|nhung|cac';
const QUANG_NAM = new RegExp(
  '(?<![\\p{L}\\p{M}\\d])(?:' +
    `(${SO_NAM})\\s+năm\\s+(?:(sắp\\s+tới|tới|nữa|sau|tiếp\\s+theo|kế\\s+tiếp)|nay|này|qua|gần\\s+đây|vừa\\s+qua|vừa\\s+rồi|trở\\s+lại\\s+đây)` +
    `|(${SO_NAM_KD})\\s+nam\\s+(?:(sap\\s+toi|toi|nua|sau|tiep\\s+theo|ke\\s+tiep)|nay|qua|gan\\s+day|vua\\s+qua|vua\\s+roi|tro\\s+lai\\s+day)` +
    ')(?![\\p{L}\\p{M}])',
  'giu'
);
/** Con số ấy là tháng, quý, lớp, con thứ mấy… chứ không phải mấy năm: "tháng 10 năm tới", "con thứ hai năm sau" */
const SO_KHONG_DEM_NAM =
  /(?:^|[^\p{L}\p{M}])(?:th[aá]ng|qu[yý]|ng[aà]y|m[uùồo]ng|tu[oổ]i|sinh|k[yỳ]|l[aầ]n|đợt|dot|l[oớ]p|c[aấ]p|kh[oốóa]+i?|th[uứ])\s+(?:[\d\p{L}]+(?:\s*[-–,]\s*|\s+(?:v[aà]|đến|den|t[oớ]i|hoặc|hoac|hay)\s+|\s+))?$/iu;
/** "anh Hai năm nay", "của ba năm tới", "cả hai năm sau": hai, ba ở đây là người */
const SO_LA_NGUOI = /(?:^|[^\p{L}\p{M}])(?:anh|chị|chi|chú|chu|cô|co|bác|bac|dì|di|cậu|cau|ông|ong|bà|của|cua|cho|với|voi|mẹ|me|má|ma|cả|ca)\s+$/iu;
/** "tôi 20 năm tới…" nói tuổi */
const TUOI_CUA_NGUOI = /(?:^|[^\p{L}\p{M}])(?:tôi|toi|mình|minh|em|anh|chị|chi|con|cháu|chau)\s+$/iu;

/**
 * "Mười năm tới", "3 năm nữa", "mấy năm nay" là một QUÃNG. Cắt cụm từ trái sang thì "năm tới", "năm nay"
 * nằm bên trong bị đọc thành sang năm hay năm nay, và Celes trả lời về một năm người ta không hỏi.
 * Quy mọi cách nói về hai cụm: "những năm tới" (phía trước) và "nhiều năm nay" (tới giờ).
 */
export function goiQuangNam(cauHoi: string): string {
  return thayQuangNam(cauHoi, (_so, toi) => (toi ? 'những năm tới' : 'nhiều năm nay'));
}

const SO_CHU: Record<string, number> = {
  hai: 2, ba: 3, bốn: 4, bon: 4, năm: 5, sáu: 6, bảy: 7, bay: 7, tám: 8, tam: 8, chín: 9, chin: 9, mười: 10, muoi: 10, chục: 10, chuc: 10,
};
/** "Vài", "mấy", "những"… không có con số: đọc như năm năm */
const SO_NAM_KHONG_RO = 5;

/**
 * "Năm sau nữa" là qua thêm một năm; "năm tiếp theo", "năm sau đó" là năm liền sau năm vừa nói.
 * Câu so hai năm ("sang năm hay năm sau nữa") có cách đọc riêng, không tính ở đây.
 */
export function kieuNamKeTiep(cauHoi: string): 'nua' | 'lien-sau' | null {
  const s = cauHoi.normalize('NFC');
  if (/(?<![\p{L}])hay(?![\p{L}])/iu.test(s) || soNamDuocHoi(s) !== null) return null;
  if (/(?<![\p{L}])năm (?:sau|tới) nữa(?![\p{L}])/iu.test(s)) return 'nua';
  return /(?<![\p{L}])năm (?:sau đó|tiếp theo|kế tiếp)(?![\p{L}])/iu.test(s) ? 'lien-sau' : null;
}

/** Quãng nhiều năm trong câu dài mấy năm: dương là phía trước, âm là tới giờ, `null` khi câu không nói quãng nào */
export function soNamDuocHoi(cauHoi: string): number | null {
  const thay: number[] = [];
  thayQuangNam(cauHoi, (so, toi) => {
    const n = Number(so) || SO_CHU[so] || SO_NAM_KHONG_RO;
    thay.push(toi ? n : -n);
    return '';
  });
  return thay[0] ?? null;
}

function thayQuangNam(cauHoi: string, thay: (so: string, toi: boolean) => string): string {
  return cauHoi.normalize('NFC').replace(QUANG_NAM, (nguyen: string, so1, toi1, so2, toi2, viTri: number, ca: string) => {
    const so = String(so1 ?? so2).toLowerCase();
    const truoc = ca.slice(Math.max(0, viTri - 24), viTri);
    if (SO_KHONG_DEM_NAM.test(truoc)) return nguyen;
    if (/^(?:hai|ba|bốn|năm|sáu|bảy|tám|chín|mười)$/.test(so) && SO_LA_NGUOI.test(truoc)) return nguyen;
    if (/^(?:15|20)$/.test(so) && TUOI_CUA_NGUOI.test(truoc)) return nguyen;
    // "van may nam toi": gõ không dấu thì "may" (vận may) và "mấy" viết như nhau
    if (so === 'may' && /(?:van|gap|co)\s+$/i.test(truoc)) return nguyen;
    return thay(so, !!(toi1 || toi2));
  });
}

/** Tách câu đã bỏ dấu thành từ, sau khi chuẩn hoá viết tắt chat */
function tuCua(cauKhongDau: string): string[] {
  return cauKhongDau
    .replace(/\b(?:ko|kg|hok|khg)\b/g, 'khong')
    .replace(/\bdc\b/g, 'duoc')
    .replace(/\bntn\b/g, 'nhu the nao')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/** Mọi cụm 1–4 từ có trong câu, để so khớp theo ranh giới từ chứ không theo chuỗi con */
function cumTu(cauKhongDau: string): Set<string> {
  /*
   * Chuẩn hoá viết tắt trước khi tách từ.
   *
   * Người ta gõ "ko" nhiều hơn "không" trong chat. Không chuẩn hoá thì câu
   * "tôi nên nhận nó ko" mất hẳn dấu hiệu câu hỏi có/không, và nó rơi về
   * 'mo-ta' — đúng câu mà spec lấy làm ví dụ.
   */
  const daChuan = cauKhongDau
    .replace(/\b(?:ko|kg|hok|khg)\b/g, 'khong')
    .replace(/\bdc\b/g, 'duoc')
    .replace(/\bntn\b/g, 'nhu the nao');
  const tu = daChuan.split(/[^a-z0-9]+/).filter(Boolean);
  const ra = new Set<string>();
  const nap = (ds: string[]) => {
    for (let i = 0; i < ds.length; i++) {
      for (let n = 1; n <= 4 && i + n <= ds.length; n++) ra.add(ds.slice(i, i + n).join(' '));
    }
  };

  nap(tu);

  /*
   * Bộ cụm thứ hai, sau khi bỏ TỪ ĐỆM.
   *
   * Tiếng Việt hay chen một chữ vào giữa động từ và tân ngữ: "mua ĐƯỢC nhà",
   * "lấy ĐƯỢC chồng", "xin ĐƯỢC việc", "đổi SANG nghề". Bảng từ khoá thì viết
   * dạng gọn ('mua nha', 'lay chong'), nên câu thật không khớp — đo được:
   * "năm nay có mua được nhà ko" ra chủ đề 'tong-quan' thay vì 'tai-chinh'.
   *
   * Vá từng cụm một là đuổi không bao giờ hết. Bỏ hẳn nhóm từ đệm rồi ghép lại
   * là một luật, và nó phủ mọi động từ.
   */
  const khongDem = tu.filter((t) => !TU_DEM.has(t));
  if (khongDem.length !== tu.length) nap(khongDem);

  return ra;
}

/**
 * Từ đệm — bỏ ra khi dựng bộ cụm thứ hai.
 *
 * Cố ý ngắn và chỉ gồm những chữ KHÔNG BAO GIỜ là thứ cần tìm. Thêm một chữ có
 * nghĩa vào đây là làm hỏng cụm khác: bỏ "nhà" thì "mua nhà" thành "mua".
 */
const TU_DEM = new Set(['duoc', 'da', 'se', 'dang', 'bi', 'con', 'cung', 'van']);

function doanChuDe(cum: Set<string>): { chuDe: ChuDe; chacChan: boolean } {
  let tot: ChuDe = 'tong-quan';
  let diemTot = 0;

  for (const [chuDe, tuKhoa] of Object.entries(TU_KHOA_CHU_DE) as [ChuDe, string[]][]) {
    // Cộng dồn thay vì dừng ở từ đầu tiên: "đổi việc có thêm tiền không" chạm cả
    // hai chủ đề, và chủ đề nào chạm nhiều hơn (và bằng cụm dài hơn) thì thắng.
    const diem = tuKhoa.reduce((s, t) => (cum.has(t) ? s + t.length : s), 0);
    if (diem > diemTot) {
      diemTot = diem;
      tot = chuDe;
    }
  }

  return { chuDe: tot, chacChan: diemTot > 0 };
}

/**
 * Đọc ý định từ câu hỏi.
 *
 * Ngoài bảng từ khoá còn một luật CẤU TRÚC: chữ "nên" đứng cạnh một dấu hiệu
 * câu hỏi có/không ("không") hoặc một dấu hiệu chọn lựa ("hay") thì đó là câu
 * quyết định, bất kể động từ theo sau là gì. Liệt kê hết động từ là việc không
 * bao giờ xong — "nên nhận", "nên đổi", "nên ở lại", "nên ký"… — mà cấu trúc
 * thì chỉ có một.
 */
function doanYDinh(cum: Set<string>, cauKhongDau: string): YDinh {
  if (cum.has('nen') && (cum.has('khong') || cum.has('hay'))) return 'quyet-dinh';

  const diem = new Map<YDinh, number>();
  // Cấu trúc câu hỏi có/không tính như một từ khoá đã khớp, với trọng số đủ để
  // thắng các ý định đọc bằng từ khoá lẻ.
  if (laCauCoKhong(cauKhongDau)) diem.set('co-khong', 20);
  for (const [y, tuKhoa] of Object.entries(TU_KHOA_Y_DINH) as [YDinh, string[]][]) {
    const d = tuKhoa.reduce((t, k) => (cum.has(k) ? t + k.length : t), 0);
    if (d > 0) diem.set(y, d);
  }
  if (diem.size === 0) return 'mo-ta';

  for (const y of UU_TIEN_Y_DINH) if (diem.has(y)) return y;
  return 'mo-ta';
}

function doanLopHan(
  cum: Set<string>,
  thucThe: ThucThe[],
  yDinh: YDinh,
  phamVi: PhamViThoiGian
): LopHan[] {
  const ra = new Set<LopHan>();

  for (const [lop, tuKhoa] of TU_KHOA_HAN) {
    if (tuKhoa.some((t) => cum.has(t))) ra.add(lop);
  }

  // Người dùng gọi thẳng tên lớp hạn thì tin theo, khỏi đoán.
  //
  // Trừ khi phạm vi đã đọc NGUYÊN CỤM nói khác: từ điển thực thể nhận "năm tới"
  // là bí danh lưu niên kể cả khi nó nằm trong "những năm tới", và "tháng tới"
  // là nguyệt hạn kể cả trong "vài tháng tới".
  const boLuuNien = phamVi === 'giai-doan';
  const boNguyetHan = phamVi === 'giai-doan' || phamVi === 'gan';
  for (const tt of thucThe) {
    if (tt.id === 'PERIOD.LUU_NIEN' && !boLuuNien) ra.add('luu-nien');
    if (tt.id === 'PERIOD.DAI_VAN') ra.add('dai-van');
    if (tt.id === 'PERIOD.NGUYET_HAN' && !boNguyetHan) ra.add('nguyet-han');
    if (tt.id === 'PERIOD.BAN_MENH') ra.add('ban-menh');
  }

  // Bản mệnh luôn có mặt: mọi lớp hạn đều đọc trên nền lá số gốc, bỏ nó ra thì
  // đoạn tài liệu về cách cục gốc không bao giờ được truy hồi.
  ra.add('ban-menh');

  /*
   * Phạm vi thời gian lái lớp hạn, độc lập với ý định.
   *
   * Một quãng gần hay một năm cụ thể đọc trên lưu niên, và lưu niên luôn đọc
   * trên nền đại vận đang chạy. Chặng dài ('giai-doan') chỉ được xét ở nhánh ý
   * định bên dưới, đúng như luật chặng dài cũ: bài dài "Tôi là ai? … của cả
   * đời" là câu mô tả có chữ "cả đời", và đổi lớp hạn của nó là đổi một bề mặt
   * cố định chứ không phải sửa chat.
   */
  if (phamVi === 'gan' || phamVi === 'nam') {
    ra.add('dai-van');
    ra.add('luu-nien');
  } else if (phamVi === 'thang') {
    ra.add('nguyet-han');
  }

  /*
   * Ý định lái lớp hạn.
   *
   * Mọi câu "có nên" đều ngầm chứa "lúc này" — người ta không hỏi có nên nhận
   * offer trên lý thuyết, họ hỏi có nên nhận NÓ, BÂY GIỜ. Mà "bây giờ" trong
   * tử vi là đại vận cộng lưu niên. Không có luật này thì câu quyết định chỉ
   * đọc bản mệnh, và bài trả lời thành một bản mô tả tính cách.
   *
   * Chiều ngược lại: tra-cuu KHÔNG được kéo lưu niên vào. "Lộc Tồn ở Tài Bạch
   * nghĩa là gì" là câu hỏi về học thuyết, thêm lớp hạn chỉ làm loãng truy hồi.
   * Nhưng nếu người ta đã gọi tên một mốc thời gian thì tin họ, không tin nhãn
   * ý định — nên chỉ thu hẹp khi luật KHÔNG tìm thấy lớp hạn nào.
   */
  if (yDinh === 'quyet-dinh' || yDinh === 'co-khong' || yDinh === 'thoi-diem') {
    ra.add('dai-van');
    /*
     * ... TRỪ khi câu hỏi nói rõ nó hỏi về CẢ CHẶNG DÀI.
     *
     * "Sau này tôi có giàu có không" không hỏi về năm nay. Nhưng luật trên kéo
     * lưu niên vào mọi câu có/không, nên bài trả lời mở bằng "Năm 2026…" — trả
     * lời một câu người ta không hỏi, và bỏ qua đúng câu người ta hỏi.
     *
     * Hai hình câu hỏi này nằm chung một ý định mà cần hai lớp khác hẳn nhau:
     *   "năm nay có cưới được không"   → lưu niên, vì họ hỏi về một năm
     *   "sau này tôi có giàu có không" → đại vận và nền lá số, vì họ hỏi cả đời
     *
     * Thiếu phân biệt này thì câu hỏi về cả đời được trả lời bằng tiểu hạn của
     * một năm — mà tiểu hạn là thứ nói ít nhất về việc một người rồi sẽ ra sao.
     */
    if (phamVi !== 'giai-doan') ra.add('luu-nien');
  } else if (yDinh === 'tra-cuu' && ra.size === 1) {
    return ['ban-menh'];
  }

  // Hỏi chung chung, không mốc thời gian nào — mặc định nhìn năm đang xem, vì
  // đó cũng là thứ màn Hôm nay đang hiển thị.
  //
  // TRỪ câu hỏi về chặng dài: "sau này công việc thế nào" không hỏi năm nay, và
  // lưu niên dự phòng ở đây là đúng thứ làm bài trả lời mở bằng "Năm 2026…".
  if (ra.size === 1 && phamVi !== 'giai-doan') ra.add('luu-nien');

  return [...ra];
}

/**
 * Viết lại truy vấn cho retrieval.
 *
 * Câu người dùng gõ là câu hỏi; tài liệu tử vi thì viết bằng thuật ngữ. Truy
 * vấn phải nói được cả hai thứ tiếng — nên nó gồm câu gốc, tên các cung suy ra
 * từ chủ đề, tên thực thể đã chuẩn hoá, và các sao thực sự đứng ở những cung đó
 * trên lá số này.
 */
function vietLaiTruyVan(
  cauHoi: string,
  cungLienQuan: string[],
  thucThe: ThucThe[],
  saoTheoCung: Record<string, string[]> | undefined,
  tenCachCuc?: string[]
): string {
  const phan: string[] = [cauHoi.trim()];

  // Cách cục đứng TRƯỚC danh sách cung: nó là chữ đặc trưng nhất trong cả truy
  // vấn, và embedding đọc phần đầu nặng hơn phần đuôi.
  if (tenCachCuc?.length) phan.push(`Cách cục: ${tenCachCuc.join(', ')}.`);

  phan.push(`Cung liên quan: ${cungLienQuan.join(', ')}.`);

  const tenThucThe = thucThe.map((t) => t.ten);
  if (tenThucThe.length) phan.push(`Thuật ngữ: ${tenThucThe.join(', ')}.`);

  if (saoTheoCung) {
    const net = cungLienQuan
      .map((c) => {
        const sao = saoTheoCung[c];
        return sao?.length ? `${c}: ${sao.join(' ')}` : null;
      })
      .filter(Boolean);
    if (net.length) phan.push(`Sao tại các cung này: ${net.join('; ')}.`);
  }

  return phan.join(' ');
}

export interface DauVaoPlanner {
  cauHoi: string;
  /** Sao đứng tại từng cung của lá số đang xem, để truy vấn nói đúng tên sao */
  saoTheoCung?: Record<string, string[]>;
  /**
   * Tên cách cục đã nhận diện trên lá số này.
   *
   * Đây là nửa còn lại của giá trị lớp cách cục. Nhánh từ khoá tồn tại để bắt
   * ĐÚNG CHỮ, mà tên cách cục là chữ đặc trưng nhất có thể có: "Tử Phủ Vũ Tướng
   * Liêm" chỉ xuất hiện trong những đoạn sách nói đúng về nó, còn "Tử Vi" thì
   * xuất hiện ở khắp nơi.
   */
  tenCachCuc?: string[];
  /**
   * Năm âm đang xem. Chỉ dùng để đổi "năm nay / năm sau / năm ngoái" thành một
   * năm cụ thể; thiếu thì những cụm đó vẫn cho phạm vi 'nam' nhưng không có
   * `namMucTieu`. Năm viết bằng số thì không cần nó.
   */
  namXem?: number;
  /** Tháng âm đang xem. Chỉ dùng để đổi "tháng này / tháng tới" thành một tháng cụ thể. */
  thangXem?: number;
  /**
   * Năm mà người hỏi gọi là "năm nay", tức năm DƯƠNG hiện tại. Chỉ khác `namXem` từ 1/1 tới Tết.
   * Bỏ trống = `namXem`.
   */
  namNay?: number;
}

/**
 * Từ nối và từ hỏi — bỏ khỏi truy vấn từ khoá.
 *
 * So trên chữ CÓ DẤU. Bản đầu so trên chữ đã bỏ dấu và nuốt mất tên sao: trong
 * tiếng Việt dấu phân biệt nghĩa, nên "Đà" thành "da" rồi trùng với "đã", "Cơ"
 * thành "co" rồi trùng với "có". Đo được: câu hỏi về "Linh Xương Đà Vũ" cho ra
 * truy vấn "Linh Xương Vũ" — mất đúng chữ cần tìm.
 *
 * Danh sách cố ý ngắn, chỉ những từ không bao giờ là thứ cần tìm.
 */
const TU_DUNG = new Set([
  'của', 'tôi', 'là', 'gì', 'thế', 'nào', 'có', 'không', 'thì', 'và', 'với',
  'ở', 'tại', 'cho', 'như', 'ra', 'sao', 'này', 'đó', 'ấy', 'những', 'mà',
  'được', 'bị', 'sẽ', 'đang', 'đã', 'về', 'nói', 'lên', 'điều', 'cách',
  'nghĩa', 'đúng', 'lo', 'hay', 'các', 'nhiều', 'ít', 'rất', 'một', 'người',
  'nên', 'khi', 'nếu', 'còn', 'cùng', 'đến', 'từ', 'trong', 'ngoài', 'bao',
]);

/**
 * Từ đặc trưng lấy thẳng từ câu người dùng gõ.
 *
 * Tên cách cục không nằm trong từ điển thực thể — không thể liệt kê hết, vì mỗi
 * cuốn sách đặt tên một kiểu. Nhưng chúng LUÔN xuất hiện nguyên chữ trong câu
 * hỏi của người muốn tra chúng. Giữ lại chữ ấy là cách rẻ nhất để bắt được.
 */
function tuDacTrung(cauHoi: string): string[] {
  const ra: string[] = [];
  const daCo = new Set<string>();
  for (const tu of cauHoi.split(/[^\p{L}\p{N}]+/u)) {
    if (tu.length < 2) continue;
    const thuong = tu.toLowerCase();
    if (TU_DUNG.has(thuong) || daCo.has(thuong)) continue;
    daCo.add(thuong);
    ra.push(tu);
  }
  // Trần 12 từ: dài hơn thì truy vấn loãng và nhánh từ khoá mất tính chọn lọc
  return ra.slice(0, 12);
}

/**
 * Dựng truy vấn cho nhánh từ khoá.
 *
 * Nhánh này dùng ngữ nghĩa HOẶC, nên mỗi từ thêm vào là một cách nữa để lọt vào
 * kết quả. Với câu hỏi đã có cụm đặc trưng, thêm tên cung là tự làm loãng: đo
 * được, mười lăm kết quả đầu bị ba cung phổ biến chiếm hết và đoạn đúng rơi ra
 * ngoài, trong khi tìm bằng riêng cụm đặc trưng thì nó đứng thứ nhất.
 *
 * Nhưng câu hỏi mơ hồ ("công việc của tôi thế nào") thì tên cung lại là tín hiệu
 * duy nhất. Nên chỉ thêm khi câu hỏi không tự mang đủ chữ.
 */
function dungTruyVanTuKhoa(
  cauHoi: string,
  thucThe: ThucThe[],
  cungLienQuan: string[],
  tenCachCuc?: string[]
): string {
  // Tên cách cục luôn vào, kể cả khi câu hỏi đã đủ đặc trưng: nhánh từ khoá
  // dùng ngữ nghĩa HOẶC, và đây là chuỗi hiếm nhất trong cả kho — nó không làm
  // loãng như tên cung, mà lại là thứ duy nhất trỏ thẳng vào đoạn sách nói về
  // đúng tổ hợp này.
  const rieng = [
    ...new Set([...(tenCachCuc ?? []), ...thucThe.map((t) => t.ten), ...tuDacTrung(cauHoi)]),
  ];
  // Ba từ trở lên là đủ đặc trưng để tự đứng một mình
  return (rieng.length >= 3 ? rieng : [...new Set([...rieng, ...cungLienQuan])]).join(' ');
}

/**
 * Cụm phải tìm nguyên văn, đi kèm `dungTruyVanTuKhoa` và theo đúng luật thêm
 * tên cung của nó — tên cung chỉ thành cụm khi nó có mặt trong truy vấn.
 */
function dungCumTuKhoa(
  cauHoi: string,
  thucThe: ThucThe[],
  cungLienQuan: string[],
  tenCachCuc?: string[]
): string[] {
  const rieng = [
    ...new Set([...(tenCachCuc ?? []), ...thucThe.map((t) => t.ten), ...tuDacTrung(cauHoi)]),
  ];
  const cung = rieng.length >= 3 ? [] : cungLienQuan;
  return [...new Set([...(tenCachCuc ?? []), ...cumVietHoa(cauHoi), ...thucThe.map((t) => t.ten), ...cung])];
}

/** Dựng kế hoạch từ một cặp (chủ đề, ý định) đã chốt — dùng chung cho luật và cho nhánh LLM */
function dungKeHoach(
  cauHoi: string,
  saoTheoCung: Record<string, string[]> | undefined,
  chuDe: ChuDe,
  yDinh: YDinh,
  chacChan: boolean,
  tenCachCuc?: string[],
  phanLoaiBangModel?: boolean,
  namXem?: number,
  thangXem?: number,
  thoiGianGhiDe?: ThoiGianKeHoach,
  namNay?: number
): KeHoachTruyVan {
  const cum = cumTu(boDauCauHoi(cauHoi));
  // Tính ở đây, không ở lapKeHoach: nhánh model chỉ trả chủ đề và ý định, phạm
  // vi thời gian vẫn phải có cho nó. Ghi đè chỉ đến từ lớp Focused (CEL-191).
  const thoiGian = thoiGianGhiDe ?? doanPhamViThoiGian(tuCua(boDauCauHoi(cauHoi)), namXem, thangXem, namNay ?? namXem);
  const thucThe = nhanDangThucThe(cauHoi);
  const cungGoiTen = thucThe.filter((t) => t.loai === 'PALACE').map((t) => t.ten);
  const cungLienQuan = [...new Set([...cungGoiTen, ...CUNG_THEO_CHU_DE[chuDe]])];

  return {
    chuDe,
    yDinh,
    chacChan,
    ...(phanLoaiBangModel ? { phanLoaiBangModel: true } : {}),
    cungLienQuan,
    lopHan: doanLopHan(cum, thucThe, yDinh, thoiGian.phamViThoiGian),
    thucThe,
    truyVan: vietLaiTruyVan(cauHoi, cungLienQuan, thucThe, saoTheoCung, tenCachCuc),
    truyVanTuKhoa: dungTruyVanTuKhoa(cauHoi, thucThe, cungLienQuan, tenCachCuc),
    cumTuKhoa: dungCumTuKhoa(cauHoi, thucThe, cungLienQuan, tenCachCuc),
    ...thoiGian,
    phienBan: PHIEN_BAN_PLANNER,
  };
}

/**
 * Lập kế hoạch bằng LUẬT. Đồng bộ, chạy offline, không bao giờ gọi model.
 *
 * Giữ đồng bộ là chủ ý: bộ eval và Retrieval Lab chạy hàng trăm lượt trên nó,
 * và một hàm đồng bộ thì không có cách nào lỡ tay gọi model trong vòng lặp.
 * Nhánh model nằm ở `lapKeHoachDayDu` bên dưới.
 */
export function lapKeHoach({ cauHoi, saoTheoCung, tenCachCuc, namXem, thangXem, namNay }: DauVaoPlanner): KeHoachTruyVan {
  const cum = cumTu(boDauCauHoi(cauHoi));
  const thucThe = nhanDangThucThe(cauHoi);

  // Cung gọi đích danh (kể cả qua bí danh như "công việc", "vợ chồng") là tín
  // hiệu mạnh nhất: nó nói thẳng người hỏi đang nhìn vào đâu. Chỉ khi không có
  // cung nào mới phải đoán chủ đề từ từ khoá.
  const cungGoiTen = thucThe.filter((t) => t.loai === 'PALACE').map((t) => t.ten);
  const theoTuKhoa = doanChuDe(cum);
  const chuDe = cungGoiTen.length ? (CHU_DE_THEO_CUNG[cungGoiTen[0]] ?? 'tong-quan') : theoTuKhoa.chuDe;

  return dungKeHoach(
    cauHoi,
    saoTheoCung,
    chuDe,
    doanYDinh(cum, boDauCauHoi(cauHoi)),
    theoTuKhoa.chacChan || cungGoiTen.length > 0,
    tenCachCuc,
    undefined,
    namXem,
    thangXem,
    undefined,
    namNay
  );
}

/**
 * Dựng kế hoạch với CHỦ ĐỀ đã chốt từ bên ngoài — cho lớp Focused (CEL-186), nơi
 * vài câu được chỉnh chủ đề mà không sửa bảng dùng chung ("nhà cửa" là chuyện
 * gia đạo, không phải tài chính). Ý định, thời gian, cung gọi đích danh vẫn theo
 * luật. Không đổi đầu ra của `lapKeHoach`, nên không đổi `PHIEN_BAN_PLANNER`.
 */
export function lapKeHoachVoiChuDe(vao: DauVaoPlanner, chuDe: ChuDe): KeHoachTruyVan {
  const cum = cumTu(boDauCauHoi(vao.cauHoi));
  return dungKeHoach(
    vao.cauHoi,
    vao.saoTheoCung,
    chuDe,
    doanYDinh(cum, boDauCauHoi(vao.cauHoi)),
    true,
    vao.tenCachCuc,
    undefined,
    vao.namXem,
    vao.thangXem,
    undefined,
    vao.namNay
  );
}

/** Trục thời gian của một kế hoạch — dạng `doanPhamViThoiGian` trả về. */
export interface ThoiGianKeHoach {
  phamViThoiGian: PhamViThoiGian;
  namMucTieu?: number;
  thangMucTieu?: number;
}

/**
 * Dựng kế hoạch từ các TRƯỜNG đã chốt ở ngoài — cho lớp Focused gộp luật với model theo từng
 * trường (CEL-191). Không truyền `thoiGian` thì thời gian vẫn theo luật. Cùng tiền lệ với
 * `lapKeHoachVoiChuDe`: không đổi đầu ra của `lapKeHoach` / `lapKeHoachDayDu`, nên không đổi
 * `PHIEN_BAN_PLANNER`.
 */
export function lapKeHoachTheoTruong(
  vao: DauVaoPlanner,
  truong: { chuDe: ChuDe; yDinh: YDinh; chacChan: boolean; phanLoaiBangModel?: boolean; thoiGian?: ThoiGianKeHoach }
): KeHoachTruyVan {
  return dungKeHoach(
    vao.cauHoi,
    vao.saoTheoCung,
    truong.chuDe,
    truong.yDinh,
    truong.chacChan,
    vao.tenCachCuc,
    truong.phanLoaiBangModel,
    vao.namXem,
    vao.thangXem,
    truong.thoiGian,
    vao.namNay
  );
}

// ------------------------------------------------ Nhánh phân loại bằng model

export const CHU_DE_HOP_LE: ChuDe[] = [
  'su-nghiep', 'tai-chinh', 'tinh-cam', 'gia-dao', 'suc-khoe', 'tong-quan',
];
export const Y_DINH_HOP_LE: YDinh[] = [
  'quyet-dinh', 'co-khong', 'thoi-diem', 'giai-thich', 'tra-cuu', 'mo-ta',
];

/** Chờ tối đa 8 giây. Phân loại là bước MỞ ĐẦU — nó chậm thì cả câu trả lời chậm theo. */
const HAN_CHO_MS = 8_000;

/**
 * Lập kế hoạch đầy đủ: luật trước, model chỉ khi luật bí.
 *
 * Bảng từ khoá không bao giờ phủ hết cách người ta gõ. Nhưng thay nó bằng model
 * thì mất tính tái lập và trả tiền cho mọi câu, kể cả câu mà luật trả lời đúng
 * trong một micro giây. Nên model chỉ được gọi khi `chacChan === false` — tức
 * là khi luật đã tự nhận nó không biết.
 *
 * Model hỏng, hết giờ, hay trả về giá trị ngoài danh sách thì dùng nguyên kết
 * quả của luật. Không có đường nào để một lượt phân loại hỏng làm hỏng câu trả
 * lời.
 */
export async function lapKeHoachDayDu(vao: DauVaoPlanner): Promise<KeHoachTruyVan> {
  const theoLuat = lapKeHoach(vao);
  if (theoLuat.chacChan) return theoLuat;

  try {
    const { goiVoiFallback } = await import('@/lib/ai/fallback');
    const system = `Bạn là bộ phân loại câu hỏi của một sản phẩm Tử Vi. Chỉ phân loại, KHÔNG trả lời câu hỏi.

chuDe — câu hỏi về lĩnh vực nào:
  su-nghiep · tai-chinh · tinh-cam · gia-dao · suc-khoe · tong-quan

yDinh — người hỏi cần gì:
  quyet-dinh  người hỏi đang phải chọn, cần tiêu chí để quyết
  co-khong    người hỏi muốn một nhận định có hay không
  thoi-diem   người hỏi muốn biết lúc nào
  giai-thich  người hỏi muốn hiểu vì sao
  tra-cuu     người hỏi muốn biết một thuật ngữ nghĩa là gì
  mo-ta       còn lại

TRẢ VỀ DUY NHẤT MỘT OBJECT JSON, không rào code, không giải thích:
{"chuDe": "...", "yDinh": "..."}`;

    const kq = await Promise.race([
      goiVoiFallback({ viec: 'hieu-cau-hoi', system, user: vao.cauHoi.slice(0, 400), maxTokens: 60 }),
      new Promise<null>((r) => setTimeout(() => r(null), HAN_CHO_MS)),
    ]);
    if (!kq) return theoLuat;

    const tho = docObjectJson(kq.text);
    const chuDe = tho?.chuDe as ChuDe | undefined;
    const yDinh = tho?.yDinh as YDinh | undefined;
    if (!chuDe || !CHU_DE_HOP_LE.includes(chuDe)) return theoLuat;

    return dungKeHoach(
      vao.cauHoi,
      vao.saoTheoCung,
      chuDe,
      yDinh && Y_DINH_HOP_LE.includes(yDinh) ? yDinh : theoLuat.yDinh,
      true,
      vao.tenCachCuc,
      true,
      vao.namXem,
      vao.thangXem,
      undefined,
      vao.namNay
    );
  } catch (e) {
    console.warn('[planner] phân loại bằng model hỏng:', e instanceof Error ? e.message : e);
    return theoLuat;
  }
}

/** Nhãn tiếng Việt để hiện trong Retrieval Lab và trace */
export const NHAN_CHU_DE: Record<ChuDe, string> = {
  'su-nghiep': 'Sự nghiệp',
  'tai-chinh': 'Tài chính',
  'tinh-cam': 'Tình cảm',
  'gia-dao': 'Gia đạo',
  'suc-khoe': 'Sức khoẻ',
  'tong-quan': 'Tổng quan',
};

export const NHAN_LOP_HAN: Record<LopHan, string> = {
  'ban-menh': 'Bản mệnh',
  'dai-van': 'Đại vận',
  'luu-nien': 'Lưu niên',
  'nguyet-han': 'Nguyệt hạn',
};
