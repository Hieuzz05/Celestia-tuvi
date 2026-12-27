import { CHINH_TINH, TEN_CUNG } from '@/lib/tuvi/constants';

/**
 * Từ điển thực thể chuẩn hoá — bước đầu của Query Planner, và là nền của validator.
 *
 * Tử Vi có **từ vựng đóng**: số sao, số cung, số loại hạn đều hữu hạn và đã
 * biết trước. Đây là lợi thế lớn mà embedding không tận dụng được. "Thiên Riêu"
 * và "Thiên Y" gần nhau về vector nhưng là hai thứ khác hẳn; ngược lại "công
 * danh" và "Quan Lộc" xa nhau về mặt chữ mà lại là một.
 *
 * Danh sách sao phải phủ ĐÚNG những gì engine an được — không nhiều hơn, không
 * ít hơn. Thiếu một sao là validator không phát hiện được khi model bịa ra nó.
 * `scripts/test-rag-planner.ts` chạy engine trên nhiều lá số rồi đối chiếu, nên
 * nếu ansao.ts thêm sao mới mà quên cập nhật đây thì kiểm tra sẽ báo.
 *
 * Mã định danh theo dạng `LOAI.TEN_KHONG_DAU` để dùng được cả trong SQL, JSON
 * và khoá metadata mà không lo dấu tiếng Việt.
 */

export type LoaiThucThe = 'STAR' | 'PALACE' | 'TRANSFORMATION' | 'PERIOD' | 'MARKER' | 'FORMATION';

export interface ThucThe {
  id: string;
  loai: LoaiThucThe;
  /** Tên hiển thị chuẩn, có dấu */
  ten: string;
  /** Các cách viết khác mà người dùng có thể gõ */
  biDanh: string[];
}

/** Bỏ dấu tiếng Việt để so khớp — người dùng gõ "hoa ky" phải ra "Hoá Kỵ" */
export function boDau(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * So CÓ DẤU, chỉ gộp hai lối đặt dấu thanh của vần "oa", "oe", "uy": "Hoá Kỵ" và
 * "Hóa Kỵ", "Thuỷ" và "Thủy" là một. Áp cho cả hai phía so sánh nên không làm sai
 * chữ nào. Dùng chung cho bộ nhận dạng ở đây và bộ quét tên của ô chat.
 */
const DOI_DAU_THANH: Record<string, string> = {
  oá: 'óa', oà: 'òa', oả: 'ỏa', oã: 'õa', oạ: 'ọa',
  oé: 'óe', oè: 'òe', oẻ: 'ỏe', oẽ: 'õe', oẹ: 'ọe',
  uý: 'úy', uỳ: 'ùy', uỷ: 'ủy', uỹ: 'ũy', uỵ: 'ụy',
};
export function chuanDau(s: string): string {
  return s
    .normalize('NFC')
    .toLowerCase()
    .replace(/o[áàảãạéèẻẽẹ]|u[ýỳỷỹỵ]/gu, (m) => DOI_DAU_THANH[m] ?? m);
}

/**
 * Vài cặp sao trùng nhau hoàn toàn sau khi bỏ dấu, nên phải đặt mã tay.
 *
 * "Quan Phù" (vòng Thái Tuế) và "Quan Phủ" (vòng Lộc Tồn) là hai sao khác nhau
 * nhưng đều thành "quan phu". Lấy tên vòng làm phần phân biệt — đó là cấu trúc
 * có thật của tử vi, không phải hậu tố kỹ thuật bịa ra.
 */
const ID_RIENG: Record<string, string> = {
  'Quan Phù': 'STAR.QUAN_PHU_THAI_TUE',
  'Quan Phủ': 'STAR.QUAN_PHU_LOC_TON',
};

function ma(loai: LoaiThucThe, ten: string): string {
  return ID_RIENG[ten] ?? `${loai}.${boDau(ten).replace(/[^a-z0-9]+/g, '_').toUpperCase()}`;
}

/**
 * 12 sao vòng Tràng Sinh. Xếp riêng vì chúng là *giai đoạn*, không phải sao an
 * theo can chi, và vì tên chúng trùng với từ thông thường nhiều hơn hẳn.
 */
const VONG_TRANG_SINH_TEN = [
  'Trường Sinh', 'Mộc Dục', 'Quan Đới', 'Lâm Quan', 'Đế Vượng', 'Suy',
  'Bệnh', 'Tử', 'Mộ', 'Tuyệt', 'Thai', 'Dưỡng',
];

const TU_HOA_TEN = ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'];

/**
 * Mọi sao engine có thể an, sinh từ `lib/tuvi/ansao.ts`. Trừ chính tinh (lấy từ
 * constants), Tứ Hóa và vòng Tràng Sinh vì ba nhóm đó có loại riêng.
 */
const PHU_TINH_TEN = [
  'Ân Quang', 'Bác Sĩ', 'Bạch Hổ', 'Bát Tọa', 'Bệnh Phù', 'Cô Thần',
  'Đà La', 'Đại Hao', 'Đào Hoa', 'Đẩu Quân', 'Địa Giải', 'Địa Không',
  'Địa Kiếp', 'Địa Võng', 'Điếu Khách', 'Đường Phù', 'Giải Thần', 'Hoa Cái',
  'Hỏa Tinh', 'Hồng Loan', 'Hữu Bật', 'Hỷ Thần', 'Kiếp Sát', 'Kình Dương',
  'Linh Tinh', 'LN Văn Tinh', 'Long Đức', 'Long Trì', 'Lộc Tồn', 'Lực Sĩ',
  'Lưu Hà', 'Nguyệt Đức', 'Phá Toái', 'Phi Liêm', 'Phong Cáo', 'Phục Binh',
  'Phúc Đức', 'Phượng Các', 'Quả Tú', 'Quan Phù', 'Quan Phủ', 'Quốc Ấn',
  'Tả Phù', 'Tam Thai', 'Tang Môn', 'Tấu Thư', 'Thái Tuế', 'Thai Phụ',
  'Thanh Long', 'Thiên Đức', 'Thiên Giải', 'Thiên Hình', 'Thiên Hư', 'Thiên Hỷ',
  'Thiên Khốc', 'Thiên Khôi', 'Thiên Không', 'Thiên La', 'Thiên Mã', 'Thiên Phúc',
  'Thiên Quan', 'Thiên Quý', 'Thiên Riêu', 'Thiên Sứ', 'Thiên Tài', 'Thiên Thọ',
  'Thiên Thương', 'Thiên Trù', 'Thiên Việt', 'Thiên Y', 'Thiếu Âm', 'Thiếu Dương',
  'Tiểu Hao', 'Trực Phù', 'Tuế Phá', 'Tử Phù', 'Tướng Quân', 'Văn Khúc',
  'Văn Xương',
];

/**
 * Bí danh của cung: người dùng gần như không bao giờ gõ tên cung. Họ nói "công
 * việc", "chuyện tiền nong", "vợ chồng". Đây là chỗ khoảng cách giữa lời người
 * dùng và thuật ngữ tài liệu rộng nhất, nên cũng là chỗ từ điển đáng giá nhất.
 */
const BI_DANH_CUNG: Record<string, string[]> = {
  'Mệnh': ['ban than', 'chinh minh', 'tinh cach', 'con nguoi toi'],
  'Huynh Đệ': ['anh em', 'anh chi em'],
  'Phu Thê': ['vo chong', 'ban doi', 'hon nhan', 'tinh duyen', 'nguoi yeu'],
  'Tử Tức': ['con cai', 'con cua toi'],
  'Tài Bạch': ['tien bac', 'tai chinh', 'tien nong', 'thu nhap'],
  'Tật Ách': ['suc khoe', 'benh tat', 'the trang'],
  'Thiên Di': ['di chuyen', 'xuat ngoai', 'nuoc ngoai', 'moi truong ben ngoai'],
  'Nô Bộc': ['ban be', 'dong nghiep', 'quan he xa hoi'],
  'Quan Lộc': ['cong viec', 'su nghiep', 'cong danh', 'nghe nghiep', 'thang tien', 'cung quan'],
  'Điền Trạch': ['nha cua', 'dat dai', 'bat dong san'],
  'Phúc Đức': ['phuc phan', 'an vui', 'noi tam'],
  'Phụ Mẫu': ['cha me', 'bo me'],
};

const HAN_TT: ThucThe[] = [
  { id: 'PERIOD.BAN_MENH', loai: 'PERIOD', ten: 'Bản mệnh', biDanh: ['la so goc'] },
  { id: 'PERIOD.DAI_VAN', loai: 'PERIOD', ten: 'Đại vận', biDanh: ['dai han', 'giai doan muoi nam'] },
  { id: 'PERIOD.LUU_NIEN', loai: 'PERIOD', ten: 'Lưu niên', biDanh: ['tieu han', 'nam dang xem', 'nam nay', 'nam toi', 'nam sau'] },
  { id: 'PERIOD.NGUYET_HAN', loai: 'PERIOD', ten: 'Nguyệt hạn', biDanh: ['han thang', 'thang nay', 'thang toi'] },
];

const MARKER_KHAC: ThucThe[] = [
  { id: 'MARKER.TUAN', loai: 'MARKER', ten: 'Tuần', biDanh: ['tuan khong'] },
  { id: 'MARKER.TRIET', loai: 'MARKER', ten: 'Triệt', biDanh: ['triet lo'] },
];

/**
 * Cách cục — loại thực thể thứ sáu, thêm cùng lớp `lib/tuvi/cach-cuc.ts`.
 *
 * Vì sao nó đáng nằm trong từ điển: người muốn tra một cách cục LUÔN gõ nguyên
 * tên nó ("Tử Phủ Vũ Tướng Liêm là gì"), và tên ấy là chuỗi đặc trưng nhất có
 * thể có trong cả kho — nó chỉ xuất hiện ở những đoạn sách nói đúng về nó.
 * Nhận ra được thì nhánh từ khoá trỏ thẳng vào đúng đoạn.
 *
 * KHÔNG khai là STAR: `sachCau` ở các bề mặt ngắn loại bỏ câu nhắc STAR không
 * có trong dữ liệu, mà cách cục lại được phép gọi tên. Khai nhầm loại là tự
 * chặn đúng thứ vừa mở.
 *
 * Bí danh viết không dấu vì bảng tra so trên chuỗi đã bỏ dấu.
 */
const CACH_CUC_TT: ThucThe[] = [
  { id: 'FORMATION.TU_PHU_VU_TUONG_LIEM', loai: 'FORMATION', ten: 'Tử Phủ Vũ Tướng Liêm', biDanh: ['tu phu vu tuong', 'bo tu phu'] },
  { id: 'FORMATION.SAT_PHA_THAM', loai: 'FORMATION', ten: 'Sát Phá Tham', biDanh: ['sat pha tham lang', 'bo sat pha tham'] },
  { id: 'FORMATION.CO_NGUYET_DONG_LUONG', loai: 'FORMATION', ten: 'Cơ Nguyệt Đồng Lương', biDanh: ['bo co nguyet dong luong'] },
  { id: 'FORMATION.CU_NHAT', loai: 'FORMATION', ten: 'Cự Nhật', biDanh: ['cu mon thai duong'] },
  { id: 'FORMATION.NHAT_CHIEU_LOI_MON', loai: 'FORMATION', ten: 'Nhật chiếu lôi môn', biDanh: ['nhat xuat loi mon', 'nhat xuat phu tang'] },
  { id: 'FORMATION.NHAT_LE_TRUNG_THIEN', loai: 'FORMATION', ten: 'Nhật lệ trung thiên', biDanh: ['nhat le trung thien'] },
  { id: 'FORMATION.NGUYET_LANG_THIEN_MON', loai: 'FORMATION', ten: 'Nguyệt lãng thiên môn', biDanh: ['nguyet lac hoi cung', 'nguyet lang thien mon'] },
  { id: 'FORMATION.VO_CHINH_DIEU', loai: 'FORMATION', ten: 'Vô chính diệu', biDanh: ['khong co chinh tinh', 'menh vo chinh dieu'] },
  { id: 'FORMATION.NHAT_NGUYET_TINH_MINH', loai: 'FORMATION', ten: 'Nhật Nguyệt tịnh minh', biDanh: ['nhat nguyet sang'] },
  { id: 'FORMATION.NHAT_NGUYET_HAM', loai: 'FORMATION', ten: 'Nhật Nguyệt hãm', biDanh: ['nhat nguyet ham dia'] },
  { id: 'FORMATION.HINH_TUONG_AN', loai: 'FORMATION', ten: 'Hình Tướng Ấn', biDanh: ['binh hinh tuong an'] },
  { id: 'FORMATION.HINH_TU_GIAP_AN', loai: 'FORMATION', ten: 'Hình Tù giáp Ấn', biDanh: ['hinh tu giap an'] },
  { id: 'FORMATION.KHOI_VIET', loai: 'FORMATION', ten: 'Khôi Việt', biDanh: ['luc quy hoi menh', 'thien khoi thien viet'] },
  { id: 'FORMATION.XUONG_KHUC', loai: 'FORMATION', ten: 'Xương Khúc', biDanh: ['van xuong van khuc'] },
  { id: 'FORMATION.TA_HUU', loai: 'FORMATION', ten: 'Tả Hữu', biDanh: ['ta phu huu bat'] },
  { id: 'FORMATION.SONG_LOC', loai: 'FORMATION', ten: 'Song Lộc', biDanh: ['loc ton hoa loc', 'hai loc'] },
  { id: 'FORMATION.KHOC_HU', loai: 'FORMATION', ten: 'Khốc Hư', biDanh: ['thien khoc thien hu'] },
  { id: 'FORMATION.KHONG_KIEP', loai: 'FORMATION', ten: 'Không Kiếp', biDanh: ['dia khong dia kiep'] },
  { id: 'FORMATION.KINH_DA', loai: 'FORMATION', ten: 'Kình Đà', biDanh: ['kinh duong da la'] },
  { id: 'FORMATION.HOA_LINH', loai: 'FORMATION', ten: 'Hoả Linh', biDanh: ['hoa tinh linh tinh'] },
  { id: 'FORMATION.DAO_HONG', loai: 'FORMATION', ten: 'Đào Hồng', biDanh: ['dao hoa hong loan'] },
  { id: 'FORMATION.LONG_PHUONG', loai: 'FORMATION', ten: 'Long Phượng', biDanh: ['long tri phuong cac'] },
  { id: 'FORMATION.MA_DAU_DOI_KIEM', loai: 'FORMATION', ten: 'Mã đầu đới kiếm', biDanh: ['ma dau doi kiem'] },
  { id: 'FORMATION.TANG_TUE_DIEU', loai: 'FORMATION', ten: 'Tang Tuế Điếu', biDanh: ['tang mon thai tue dieu khach'] },
  { id: 'FORMATION.MA_GAP_TUE_PHA', loai: 'FORMATION', ten: 'Thiên Mã gặp Tuế Phá', biDanh: ['ma gap tue pha'] },
];

function muc(loai: LoaiThucThe, ten: string, biDanh: string[] = []): ThucThe {
  return { id: ma(loai, ten), loai, ten, biDanh };
}

/** Toàn bộ từ điển, dựng một lần khi nạp module */
export const TU_DIEN_THUC_THE: ThucThe[] = [
  ...CHINH_TINH.map((s) => muc('STAR', s)),
  ...PHU_TINH_TEN.map((s) => muc('STAR', s)),
  ...TU_HOA_TEN.map((s) => muc('TRANSFORMATION', s)),
  ...VONG_TRANG_SINH_TEN.map((s) => muc('MARKER', s)),
  ...MARKER_KHAC,
  ...TEN_CUNG.map((c) => muc('PALACE', c, BI_DANH_CUNG[c] ?? [])),
  ...HAN_TT,
  ...CACH_CUC_TT,
];

// Mã trùng nhau sẽ làm hỏng cả bảng tra lẫn lệnh upsert xuống database, mà hỏng
// im lặng: Postgres báo "ON CONFLICT DO UPDATE cannot affect row a second time"
// còn ứng dụng thì chỉ thấy bảng thực thể trống. Nổ ngay lúc nạp module thì rẻ hơn.
{
  const dem = new Map<string, string[]>();
  for (const t of TU_DIEN_THUC_THE) dem.set(t.id, [...(dem.get(t.id) ?? []), t.ten]);
  const trung = [...dem].filter(([, ten]) => ten.length > 1);
  if (trung.length) {
    throw new Error(
      `Từ điển thực thể có mã trùng: ${trung.map(([id, ten]) => `${id} (${ten.join(', ')})`).join('; ')}`
    );
  }
}

/**
 * Những chuỗi trùng với từ tiếng Việt thông thường sau khi bỏ dấu.
 *
 * "Suy" là một giai đoạn vòng Tràng Sinh, nhưng cũng là chữ trong "suy nghĩ".
 * "Tử" là giai đoạn, cũng là "tư duy" sau khi bỏ dấu. Nhận nhầm những chữ này
 * khiến validator chặn oan những câu hoàn toàn đúng — mà validator chặn oan còn
 * tệ hơn là bỏ sót, vì người dùng mất hẳn phần nội dung đó.
 *
 * Nhóm hai âm tiết thêm vào sau, sau khi bắt được tận tay một lần mất khối:
 *   [be-mat-ngan] loại canCho: nhắc sao không có trong dữ liệu — STAR.TUONG_QUAN
 * Câu bị loại viết "tương quan" — một từ hoàn toàn bình thường, trùng "Tướng
 * Quân" sau khi bỏ dấu. Ba chuỗi còn lại cùng dạng: "linh tinh" (lung tung),
 * "thiên tài" / "thiên tai", "phúc phận". Cả bốn xuất hiện trong lời thường
 * dày hơn hẳn so với lúc chúng thật sự là tên sao.
 *
 * Chúng vẫn ở trong từ điển (tra trực tiếp theo tên vẫn ra), chỉ là không được
 * quét tự do trong câu văn.
 */
export const KHONG_QUET_TU_DO = new Set([
  'suy', 'tu', 'mo', 'thai', 'benh', 'duong', 'tuyet', 'tuan', 'triet', 'bac si',
  'tuong quan', 'linh tinh', 'thien tai', 'phuc phan',
]);

/** Bảng tra: chuỗi đã bỏ dấu → thực thể. Dựng sẵn để nhận dạng không phải quét mảng. */
const BANG_TRA = new Map<string, ThucThe>();
for (const tt of TU_DIEN_THUC_THE) {
  BANG_TRA.set(boDau(tt.ten), tt);
  for (const b of tt.biDanh) BANG_TRA.set(boDau(b), tt);
}

/**
 * Bảng dùng khi quét câu văn — bỏ các chuỗi dễ nhận nhầm, và tách CÁCH CỤC ra.
 *
 * Cách cục phải quét riêng vì nó CHỒNG LÊN tên sao chứ không thay thế: "Kình
 * Dương Đà La" vừa là cách cục Kình Đà vừa là hai sao. Vòng quét chính ăn cụm
 * dài trước rồi nhảy qua — nên để chung một bảng thì nhận ra cách cục là mất
 * luôn hai sao tạo nên nó. Đo được ngay khi vừa thêm: bộ vàng tụt từ 100% xuống
 * 89,5% ở mục "đủ thực thể", đúng hai câu "Kình Dương Đà La giáp mệnh" và "Địa
 * Không Địa Kiếp gặp nhau".
 */
interface MucQuet {
  tt: ThucThe;
  /** Các mặt chữ CÓ DẤU nhận được, đã qua `chuanDau`. Rỗng: bí danh chưa khai dấu, nhận như cũ. */
  dau: string[];
  /** Khoá này là TÊN, không phải bí danh. Chỉ tên mới được nhận khi sai dấu. */
  laTen: boolean;
}

/**
 * Bí danh viết đủ dấu. Bảng `biDanh` ở trên giữ nguyên dạng không dấu (nó còn được
 * đẩy xuống database); bảng này chỉ nói mặt chữ nào mới đúng là bí danh ấy, để
 * "cũng quan trọng" không thành cung Quan và "bạn thân" không thành cung Mệnh.
 *
 * Vài mục khai hai mặt chữ là cố ý: "nhà của tôi", "về dài hạn", "năm này" vẫn chỉ
 * đúng thứ đang hỏi.
 */
const BI_DANH_CO_DAU = [
  'bản thân', 'chính mình', 'tính cách', 'con người tôi', 'anh em', 'anh chị em',
  'vợ chồng', 'bạn đời', 'hôn nhân', 'tình duyên', 'người yêu', 'con cái', 'con của tôi',
  'tiền bạc', 'tài chính', 'tiền nong', 'thu nhập', 'sức khỏe', 'bệnh tật', 'thể trạng',
  'di chuyển', 'xuất ngoại', 'nước ngoài', 'môi trường bên ngoài',
  'bạn bè', 'đồng nghiệp', 'quan hệ xã hội',
  'công việc', 'sự nghiệp', 'công danh', 'nghề nghiệp', 'thăng tiến', 'cung quan',
  'nhà cửa', 'nhà của', 'đất đai', 'bất động sản', 'phúc phận', 'an vui', 'nội tâm', 'cha mẹ', 'bố mẹ',
  'lá số gốc', 'đại hạn', 'dài hạn', 'giai đoạn mười năm', 'tiểu hạn', 'năm đang xem',
  'năm nay', 'năm này', 'năm tới', 'năm sau', 'hạn tháng', 'tháng này', 'tháng tới',
  'tuần không', 'triệt lộ', 'hai lộc', 'bộ tử phủ',
];

/** Lối viết khác của cùng một tên, có thật trong sách: 左輔 đọc "Phù" hay "Phụ" đều là một sao. */
const BIEN_THE_TEN: Record<string, readonly string[]> = {
  'Tả Phù': ['tả phụ'],
  'Đà La': ['đà là'],
};

/**
 * Cụm viết khác dấu mà dù viết hoa cũng KHÔNG phải tên sao. Chỉ ghi cụm hay gặp ở
 * dạng viết hoa; lời thường viết chữ thường thì luật chung đã loại rồi.
 *
 * "Tử Phủ" là gọi tắt của Tử Vi với Thiên Phủ. Trước đây nó bị đọc thành sao Tử Phù
 * (đếm trong 18 cuốn sách: 723 lần).
 */
const CUM_KHONG_PHAI_TEN = new Set([
  'đã là', 'từ phu', 'từ phụ', 'tử phủ', 'tự phụ', 'tự túc', 'hoa kỳ', 'quân đội',
  'đế vương', 'thiền sư', 'thành long', 'thai dưỡng',
]);

const BANG_QUET = new Map<string, MucQuet[]>();
const BANG_CACH_CUC = new Map<string, MucQuet[]>();
{
  const dauCuaBiDanh = new Map<string, string[]>();
  for (const b of BI_DANH_CO_DAU) dauCuaBiDanh.set(boDau(b), [...(dauCuaBiDanh.get(boDau(b)) ?? []), chuanDau(b)]);
  // Mục đặt SAU đứng TRƯỚC trong danh sách: giữ đúng kẻ thắng cũ khi gõ không dấu.
  const dat = (khoa: string, tt: ThucThe, dau: string[], laTen: boolean) => {
    const bang = tt.loai === 'FORMATION' ? BANG_CACH_CUC : BANG_QUET;
    if (bang === BANG_QUET && KHONG_QUET_TU_DO.has(khoa)) return;
    bang.set(khoa, [{ tt, dau, laTen }, ...(bang.get(khoa) ?? [])]);
  };
  for (const tt of TU_DIEN_THUC_THE) {
    dat(boDau(tt.ten), tt, [tt.ten, ...(BIEN_THE_TEN[tt.ten] ?? [])].map(chuanDau), true);
    for (const b of tt.biDanh) dat(boDau(b), tt, dauCuaBiDanh.get(boDau(b)) ?? [], false);
  }
}

/** Cụm dài nhất trong bảng quét, để biết cần ghép tối đa mấy từ */
const SO_TU_TOI_DA = Math.max(
  ...[...BANG_QUET.keys(), ...BANG_CACH_CUC.keys()].map((k) => k.split(' ').length)
);

/** Tra đúng một tên/bí danh. Không giới hạn như quét câu — gọi thẳng thì là cố ý. */
export function traThucThe(chuoi: string): ThucThe | undefined {
  return BANG_TRA.get(boDau(chuoi));
}

interface TuTrongCau {
  goc: string;
  khongDau: string;
  /** Chữ mở đầu câu: viết hoa ở đây không nói lên điều gì */
  dauCau: boolean;
}

/** Khoảng giữa hai chữ của CÙNG một câu: khoảng trắng, dấu phẩy, gạch nối, gạch chéo */
const CUNG_CAU = /^[ \t\u00a0,\-–/&+]*$/;

function tachTuGiuDau(cau: string): TuTrongCau[] {
  const s = cau.normalize('NFC');
  const ra: TuTrongCau[] = [];
  let het = 0;
  for (const m of s.matchAll(/[\p{Script=Latin}\p{M}\d]+/gu)) {
    ra.push({ goc: m[0], khongDau: boDau(m[0]), dauCau: ra.length === 0 || !CUNG_CAU.test(s.slice(het, m.index)) });
    het = m.index + m[0].length;
  }
  return ra;
}

/** "vì sao", "tại sao": chữ "sao" để hỏi, không phải ngôi sao */
const HOI_SAO = new Set(['vì', 'tại', 'làm', 'thì', 'ra', 'thế', 'mà', 'nên', 'không']);

/**
 * Cụm này có được viết NHƯ MỘT CÁI TÊN không: viết hoa giữa câu, hoa cả cụm, hay đứng
 * ngay sau "sao" / "cung".
 *
 * Cần nhánh này vì sách quét còn nhiều lỗi dấu ("Từ Vị", "Thiên thượng", "Quân lộc"), mà
 * danh sách tên được phép nhắc dựng từ chính các đoạn sách ấy. Đòi khớp dấu tuyệt đối là
 * câu luận đúng bị chặn oan vì sách in sai.
 */
function vietNhuTen(tu: TuTrongCau[], i: number, n: number): boolean {
  const hoa = (w: TuTrongCau) => /^\p{Lu}/u.test(w.goc);
  if (n > 1 && tu.slice(i, i + n).every(hoa)) return true;
  if (tu[i].dauCau) return false;
  if (hoa(tu[i])) return true;
  const truoc = tu[i - 1].goc.toLowerCase();
  if (truoc === 'cung') return true;
  return truoc === 'sao' && !HOI_SAO.has(tu[i - 2]?.goc.toLowerCase() ?? '');
}

/**
 * Trúng bảng (so không dấu) rồi thì xét DẤU: người gõ có dấu thì dấu phải đúng tên.
 *
 * "hoa ky" gõ không dấu vẫn ra Hóa Kỵ. "Hoa Kỳ", "đã là", "thiên phú", "tiêu hao" thì
 * không: người ta đã nói rõ mình viết chữ gì.
 */
function hopDau(muc: MucQuet[] | undefined, tu: TuTrongCau[], i: number, n: number): ThucThe | undefined {
  if (!muc) return undefined;
  const cum = tu.slice(i, i + n).map((w) => ({ chuan: chuanDau(w.goc), khongGoDau: w.goc.toLowerCase() === w.khongDau }));
  for (const m of muc) {
    if (!m.dau.length) return m.tt;
    if (m.dau.some((d) => d.split(' ').every((chu, k) => cum[k].khongGoDau || cum[k].chuan === chu))) return m.tt;
  }
  if (CUM_KHONG_PHAI_TEN.has(cum.map((w) => w.chuan).join(' '))) return undefined;
  return vietNhuTen(tu, i, n) ? muc.find((m) => m.laTen)?.tt : undefined;
}

/**
 * Nhận dạng thực thể trong một câu.
 *
 * Quét theo cụm dài trước để "Hóa Kỵ" không bị đọc thành hai từ rời, và để
 * "Quan Lộc" thắng "Lộc Tồn" khi cả hai cùng chạm chữ "lộc". Cụm trúng bảng mà sai dấu
 * thì thử tiếp cụm ngắn hơn: "từ Phu Thê" trượt Tử Phù rồi mới tới lượt Phu Thê.
 */
export function nhanDangThucThe(cau: string): ThucThe[] {
  const tu = tachTuGiuDau(cau);
  const cum = (i: number, n: number) => tu.slice(i, i + n).map((w) => w.khongDau).join(' ');
  const thay = new Map<string, ThucThe>();

  // Lượt một: cách cục. KHÔNG nhảy qua sau khi khớp — cụm ấy vẫn còn là tên sao.
  for (let i = 0; i < tu.length; i++) {
    for (let n = Math.min(SO_TU_TOI_DA, tu.length - i); n >= 1; n--) {
      const cc = hopDau(BANG_CACH_CUC.get(cum(i, n)), tu, i, n);
      if (cc) {
        thay.set(cc.id, cc);
        break;
      }
    }
  }

  // Lượt hai: sao, cung, Tứ Hoá, mốc. Cụm dài trước, và nhảy qua sau khi khớp
  // để "Hóa Kỵ" không bị đọc thành hai từ rời.
  for (let i = 0; i < tu.length; i++) {
    for (let n = Math.min(SO_TU_TOI_DA, tu.length - i); n >= 1; n--) {
      const tt = hopDau(BANG_QUET.get(cum(i, n)), tu, i, n);
      if (tt) {
        thay.set(tt.id, tt);
        i += n - 1;
        break;
      }
    }
  }

  return [...thay.values()];
}

/** Mọi tên sao engine có thể an — dùng để kiểm tra từ điển không bị lạc hậu */
export const TEN_SAO_TRONG_TU_DIEN = new Set(
  TU_DIEN_THUC_THE.filter((t) => t.loai === 'STAR' || t.loai === 'TRANSFORMATION' || t.loai === 'MARKER').map(
    (t) => t.ten
  )
);

/* ========================================================================== */
/* TÊN SAO BỊA — chặn việc dán hai cái tên có thật thành một cái không có thật */
/* ========================================================================== */

/**
 * Tìm những cái TÊN KHÔNG CÓ THẬT sinh ra từ việc dán hai tên thật lại.
 *
 * Ca đã gặp: "Hóa Triệt". Lá số có Hóa Kỵ, lá số có Triệt, và model gộp hai
 * thứ ấy thành một ngôi sao chưa từng tồn tại trong bất kỳ sách nào. Lớp lọc
 * sao-có-thật không thấy gì sai: nó quét thực thể, nhận ra "Triệt" — một mốc
 * CÓ trên lá số — nên câu đi qua sạch sẽ.
 *
 * Đây là dạng bịa nguy hiểm nhất sản phẩm này có thể mắc. Một câu luận sai thì
 * người đọc thấy không giống mình rồi bỏ qua. Một cái TÊN bịa thì người đọc
 * tin, vì nó nghe đúng như mọi tên sao khác; và nếu họ mang đi hỏi người biết
 * tử vi thì thứ mất không phải một câu, mà là chỗ đứng của cả sản phẩm.
 *
 * ---------------------------------------------------------------------------
 * HAI PHÉP ĐO, HAI MỨC KHÁC NHAU — CỐ Ý KHÔNG GỘP
 *
 * (1) "Hóa X" — CHẮC. Tứ Hóa là tập đóng đúng bốn phần tử: Lộc, Quyền, Khoa,
 *     Kỵ. Không có phần tử thứ năm, không tùy trường phái, không tùy lá số.
 *     Nên "Hóa" đi với bất kỳ tên riêng nào khác đều là bịa, không phải chuyện
 *     để cân nhắc. Đây là luật CHẶN.
 *
 * (2) Cụm dán còn lại — NGỜ. Sau khi ăn hết những tên có thật theo lối cụm dài
 *     trước, phần dư từ hai chữ trở lên mà chữ nào cũng rút từ kho chữ của tên
 *     sao thật thì rất giống hàng dán. Nhưng "rất giống" không đủ để chặn: tử
 *     vi có lối gọi tắt truyền thống ("Liêm Tướng" cho Liêm Trinh với Thiên
 *     Tướng) mà phép đo này không tách được khỏi hàng bịa. Nên nó chỉ CẢNH
 *     BÁO — đo trên bài thật trước đã, đủ số liệu rồi hãy bàn chuyện nâng mức.
 *
 * Chặn nhầm ở đây đắt hơn chỗ khác: mỗi lần chặn là một tiêu chí biến mất khỏi
 * bài mà người đọc không biết là đã có gì ở đó.
 */

const TU_HOA_DUOI = new Set(['Lộc', 'Quyền', 'Khoa', 'Kỵ']);

/** Kho chữ của mọi tên sao / Tứ Hoá / mốc có thật — dùng cho phép đo (2) */
const CHU_TEN_SAO = new Set<string>();
for (const t of TU_DIEN_THUC_THE) {
  if (t.loai === 'STAR' || t.loai === 'TRANSFORMATION' || t.loai === 'MARKER') {
    for (const c of boDau(t.ten).split(' ')) CHU_TEN_SAO.add(c);
  }
}

/**
 * Một dải từ hai chữ hoa liền nhau trở lên. `\p{Lu}` chứ không phải `[A-Z]`:
 * tên sao mở đầu bằng Đ (Đào Hoa, Đà La) và `[A-Z]` không bắt được chữ Đ.
 *
 * QUÉT TỪNG DÒNG MỘT, vì `\s` ăn cả dấu xuống dòng. Đo trên bài thật: chữ cuối
 * một dòng dính vào chữ đầu dòng sau thành "Thân Cái" — một cái tên không có ở
 * đâu trong bài, do chính phép đo dựng ra rồi tự báo là bịa.
 */
const CUM_CHU_HOA = /\p{Lu}\p{L}*(?:\s+\p{Lu}\p{L}*)+/gu;

export interface TenBia {
  /** Đúng cụm chữ xuất hiện trong bài, để nói được sai ở đâu */
  ten: string;
  /** true = luật Tứ Hóa, không có chỗ bàn. false = dạng ngờ, chỉ cảnh báo. */
  chac: boolean;
}

/**
 * Mọi ĐOẠN CHỮ LIỀN NHAU cắt ra từ một cái tên có thật, dài từ hai chữ.
 *
 * Cần bảng này vì lối ăn cụm dài trước vẫn hụt khi một BÍ DANH ngắn chèn lên
 * đầu tên đầy đủ. Đo trên bài thật: "bộ Tử Phủ Vũ Tướng Liêm" — bí danh "bo tu
 * phu" ăn ba chữ đầu, chừa lại "Vũ Tướng Liêm" trông y như hàng dán, trong khi
 * cả cụm là một cách cục có thật viết đúng từng chữ.
 */
const DOAN_TRONG_TEN_THAT = new Set<string>();
for (const t of TU_DIEN_THUC_THE) {
  for (const ten of [t.ten, ...t.biDanh]) {
    const w = boDau(ten).split(' ');
    for (let i = 0; i < w.length; i++) {
      for (let j = i + 2; j <= w.length; j++) DOAN_TRONG_TEN_THAT.add(w.slice(i, j).join(' '));
    }
  }
}

/**
 * Trả về những cái tên trong `van` mà từ điển không có và trông như hàng dán.
 * Thuần hàm, không phụ thuộc lá số — một cái tên bịa thì bịa với mọi lá số.
 */
export function timTenBia(van: string): TenBia[] {
  const ra = new Map<string, TenBia>();

  for (const dong of van.split('\n'))
  for (const m of dong.matchAll(CUM_CHU_HOA)) {
    const tu = m[0].split(/\s+/);

    /*
     * (1) Chỉ nhận đúng mặt chữ "Hóa"/"Hoá", KHÔNG bỏ dấu trước khi so.
     * Bỏ dấu thì "Hỏa Tinh" và "Hoa Cái" — hai sao có thật — cùng rụng xuống
     * thành "hoa" và bị báo bịa. Đã suýt mắc đúng lỗi mà hàm này sinh ra để
     * bắt.
     */
    for (let i = 0; i < tu.length - 1; i++) {
      if (tu[i] !== 'Hóa' && tu[i] !== 'Hoá') continue;
      if (TU_HOA_DUOI.has(tu[i + 1])) continue;
      const cap = `${tu[i]} ${tu[i + 1]}`;
      if (BANG_TRA.has(boDau(cap))) continue;
      ra.set(cap, { ten: cap, chac: true });
    }

    // (2) Ăn tên thật, cụm dài trước — phần dư liền nhau mới là thứ đáng ngờ
    const du: string[][] = [];
    let dang: string[] = [];
    for (let i = 0; i < tu.length; i++) {
      let khop = 0;
      for (let n = Math.min(SO_TU_TOI_DA, tu.length - i); n >= 1; n--) {
        if (BANG_TRA.has(boDau(tu.slice(i, i + n).join(' ')))) {
          khop = n;
          break;
        }
      }
      if (khop) {
        if (dang.length) du.push(dang);
        dang = [];
        i += khop - 1;
      } else {
        dang.push(tu[i]);
      }
    }
    if (dang.length) du.push(dang);

    for (const d of du) {
      if (d.length < 2) continue;
      if (!d.every((c) => CHU_TEN_SAO.has(boDau(c)))) continue;
      const ten = d.join(' ');
      if (DOAN_TRONG_TEN_THAT.has(boDau(ten))) continue;
      if (!ra.has(ten)) ra.set(ten, { ten, chac: false });
    }
  }

  return [...ra.values()];
}

/**
 * Lối gọi tắt truyền thống được tha — chỗ để hạ hỏa nếu phép đo bắt nhầm.
 *
 * Đang rỗng, và rỗng là có chủ ý: đo trên một bài 11.767 từ thì phép đo (2)
 * bắt đúng hai cụm, sai không cụm nào. Chưa có gì để tha. Viết sẵn cái bảng
 * này vì cái giá của hai phía không bằng nhau — để lọt một tên bịa thì người
 * đọc tin một thứ không có thật, còn bắt nhầm một lối gọi tắt thì chỉ mất một
 * câu, và sửa bằng đúng một dòng ở đây.
 *
 * Ghi theo dạng đã bỏ dấu, chữ thường.
 */
const GOI_TAT_TRUYEN_THONG = new Set<string>([]);

/**
 * Những tên bịa đủ căn cứ để CHẶN.
 *
 * Ban đầu chỉ luật Tứ Hóa mới chặn, còn cụm dán để im mà ghi ra — lý do là sợ
 * bắt nhầm lối gọi tắt. Số đo lật lại đúng chỗ đó: trong một bài sinh bằng
 * chính bản có luật mới, hai cái tên bịa vẫn đi thẳng ra mặt trước — "Thiên
 * Âm" (đúng là Thái Âm) và "Tài Vi" (đúng là Tử Vi ở phần tiền bạc). Cả hai
 * đều là cụm dán. Luật Tứ Hóa một mình bắt được KHÔNG cái nào.
 *
 * Nên mức "ghi ra thôi" là mức không bảo vệ được gì. `chac` vẫn giữ trong dữ
 * liệu để còn phân biệt được hai kiểu lỗi khi đọc log, nhưng chính sách thì
 * chặn cả hai.
 */
export function tenBiaChan(van: string): string[] {
  return timTenBia(van)
    .filter((t) => !GOI_TAT_TRUYEN_THONG.has(boDau(t.ten)))
    .map((t) => t.ten);
}
