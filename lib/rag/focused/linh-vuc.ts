/**
 * Bảng LĨNH VỰC → CUNG (CELES-102 bước B).
 *
 * Trước bảng này, chat chọn cung theo sáu chủ đề của planner: hùn vốn, mua xe,
 * vay nợ đều về Tài Bạch; bán đất, du học, vụ kiện, mẹ chồng không về cung nào.
 * Đo 40 câu hay gặp thì 29 câu đọc nhầm cung hoặc không có cung để đọc.
 *
 * Mỗi dòng là một việc đời thường, cung chính đứng đầu, cung xem kèm theo sau,
 * kèm câu sách làm căn cứ (`scripts/test-linh-vuc.ts` soát lại nguyên văn).
 * Thêm dòng mới thì phải có câu sách, không suy theo tên cung.
 *
 * Hàm thuần, không gọi model.
 */

import type { ChuDe } from '../planner';
import { khopCum, tachRoiDi, viTriCum } from './khop';

export type MaSach = 'HS' | 'TH' | 'TT2' | 'THP1' | 'THP2';

export interface LinhVuc {
  ma: string;
  /** Tên việc bằng lời thường, đọc xuôi sau chữ "về" */
  ten: string;
  chuDe: ChuDe;
  /** Cung chính đứng đầu, sau đó là cung xem kèm */
  cung: [string, ...string[]];
  coDau: string;
  khongDau: string;
  /** Chữ đúng chính tả vốn không dấu ("vay", "thi"): chỉ tính khi câu được gõ có dấu */
  chuTron?: string;
  /** Người hay cách xoay tiền: nhường cho việc cụ thể nếu cùng một câu có cả hai */
  nhuong?: true;
  /** Lời kể tâm trạng: chỉ dùng khi câu không nói tới việc nào khác */
  moHo?: true;
  sach: { sach: MaSach; trich: string }[];
}

const NHA = 'nhà(?! (?:hàng|nghỉ|máy|thuốc|xe|nước|thờ|trẻ|trường|đầu tư|báo|văn|chồng|vợ|cái|nào|ai|khác|cung cấp|tuyển dụng))';
const NHA_KD = 'nha(?! (?:hang|nghi|may|thuoc|xe|nuoc|tho|tre|truong|dau tu|bao|van|chong|vo|cai|nao|ai|khac|cung cap|tuyen dung))';
const DEM = '(?: (?:thêm|một|được|lại|nổi|căn|mảnh|miếng|lô|ngôi|cái|con|chiếc|hai|cả|cho|em|riêng))*';
const DEM_KD = '(?: (?:them|mot|duoc|lai|noi|can|manh|mieng|lo|ngoi|cai|con|chiec|hai|ca|rieng))*';

/** Thứ tự là thứ tự ưu tiên khi hai dòng cùng khớp một chỗ trong câu. */
export const LINH_VUC: readonly LinhVuc[] = [
  {
    ma: 'nha-chong',
    ten: 'chuyện với gia đình bên chồng, bên vợ',
    chuDe: 'gia-dao',
    cung: ['Huynh Đệ', 'Phu Thê'],
    coDau: '(?:bố|mẹ|cha|má|ba|bố mẹ|cha mẹ|ba mẹ|gia đình|nhà|bên|họ) (?:chồng|vợ)(?! chồng)|(?:làm|phận|là) (?:con )?dâu|nàng dâu',
    khongDau: '(?:bo|me|cha|bo me|cha me|gia dinh|nha|ben|ho) (?:chong|vo)(?! chong)|nang dau',
    sach: [{ sach: 'THP1', trich: 'Cung huynh đệ còn là cung vị phụ mẫu của người phối ngẫu' }],
  },
  {
    ma: 'hon-nhan',
    ten: 'chuyện hôn nhân',
    chuDe: 'tinh-cam',
    cung: ['Phu Thê', 'Mệnh', 'Phúc Đức'],
    coDau:
      'l[yi] hôn|l[yi] dị|l[yi] thân|cưới|kết hôn|tái hôn|hôn nhân|hôn sự|lập gia đình|đi bước nữa|(?:lấy|bỏ) (?:chồng|vợ)|ngoại tình|chuyện vợ chồng|vợ chồng(?: \\S+)?(?: có)?(?: hay)? (?:cãi|lục đục|hoà hợp|hòa hợp|hợp nhau|bền|xung khắc|đổ vỡ)',
    khongDau:
      'l[yi] hon|l[yi] di|l[yi] than|ket hon|tai hon|hon nhan|lap gia dinh|di buoc nua|(?:lay|bo) (?:chong|vo)|ngoai tinh|vo chong(?: \\S+)?(?: hay)? (?:cai|luc duc|hop nhau|xung khac)|dam cuoi|cuoi (?:vo|chong|nam|duoc)',
    sach: [
      { sach: 'HS', trich: 'Thời gian lập gia đình (muộn vợ, muộn chồng' },
      { sach: 'TH', trich: 'Những điều kiện trực tiếp của tình trạng ly hôn gồm có' },
    ],
  },
  {
    ma: 'tinh-cam',
    ten: 'chuyện tình cảm',
    chuDe: 'tinh-cam',
    cung: ['Phu Thê', 'Mệnh', 'Phúc Đức'],
    coDau:
      'chia tay|(?:quay lại|làm lành|hàn gắn) với (?:người yêu|người cũ|chồng|vợ|bạn trai|bạn gái)|người yêu|bạn trai|bạn gái|yêu lại|có ai yêu|có bồ|có tình yêu|hẹn hò|người mới|tỏ tình|đơn phương|crush|thoát ế|hết ế|(?:còn|đang|bị) ế',
    khongDau: 'chia tay|nguoi yeu|ban trai|ban gai|hen ho|to tinh|don phuong|crush|thoat e|het e',
    sach: [
      { sach: 'TT2', trich: 'Phàm người có cung Phu thê có tự hoá Kỵ, sống nhất định yêu đương nhiều lần' },
    ],
  },
  {
    ma: 'kien-tung',
    ten: 'chuyện kiện tụng',
    chuDe: 'su-nghiep',
    cung: ['Phụ Mẫu', 'Nô Bộc', 'Quan Lộc'],
    // Không để chữ "kiện" đứng một mình: "điều kiện", "sự kiện", "kiện hàng"
    coDau: 'kiện tụng|(?:vụ|thưa|theo|thắng|thua|đi|khởi) kiện|bị kiện|kiện cáo|kiện ra|kiện (?:tôi|mình|công ty|họ|nó|anh|chị)|ra to[àa]|t[òo][àa] án|hầu to[àa]|pháp lý|tranh chấp',
    khongDau: 'kien tung|(?:vu|thua|thang|di|khoi|bi) kien|kien cao|ra toa|toa an|hau toa|phap ly|tranh chap',
    sach: [
      { sach: 'TT2', trich: 'Đoán kiện tụng thì lấy cung Phụ mẫu làm dụng thần' },
      { sach: 'THP1', trich: 'xem về kiện tụng thị phi' },
    ],
  },
  {
    ma: 'thua-ke',
    ten: 'chuyện thừa kế',
    chuDe: 'tai-chinh',
    cung: ['Điền Trạch', 'Phụ Mẫu', 'Phúc Đức'],
    coDau: 'thừa kế|thừa hưởng|di chúc|gia tài|hương ho[ảa]|chia (?:tài sản|đất|của)|của cha mẹ để lại|được (?:cho|chia) (?:đất|nhà)',
    khongDau: 'thua ke|thua huong|di chuc|chia (?:tai san|dat)|duoc (?:cho|chia) (?:dat|nha)',
    sach: [{ sach: 'HS', trich: 'Các thủ đắc điền sản (thừa hưởng, tự tạo' }],
  },
  {
    ma: 'hun-von',
    ten: 'chuyện góp vốn làm chung',
    chuDe: 'tai-chinh',
    cung: ['Tử Tức', 'Nô Bộc', 'Tài Bạch'],
    coDau:
      'hùn|góp (?:vốn|cổ phần)|chung vốn|vốn chung|làm ăn (?:chung|cùng|với)|(?:kinh doanh|buôn bán) (?:chung|cùng|với)|mở(?: \\S+){1,4} (?:chung|cùng)(?! cư)|hợp tác|cổ phần|cổ đông|gọi vốn|nhà đầu tư|rủ (?:(?:tôi|mình|em|con|cháu) )?(?:làm ăn|kinh doanh|buôn bán|mở|đầu tư)',
    khongDau:
      'hun (?:von|hap|tien)|gop von|chung von|von chung|lam an (?:chung|cung|voi)|(?:kinh doanh|buon ban) (?:chung|cung|voi)|mo(?: \\S+){1,4} chung(?! cu)|hop tac|goi von|nha dau tu|ru (?:(?:toi|minh|em|con) )?(?:lam an|kinh doanh|buon ban|mo|dau tu)',
    sach: [
      { sach: 'TT2', trich: 'cung Tử tức là cung nô bộc của cung Quan lộc, đại biểu chung vốn làm ăn, cho nên khán sự tình việc góp vốn thì lấy cung Tử tức để khán' },
      { sach: 'THP1', trich: 'Cung tử nữ là cung vị chủ về đầu tư hợp tác' },
    ],
  },
  {
    ma: 'doi-nha',
    ten: 'chuyện dời chỗ ở',
    chuDe: 'gia-dao',
    cung: ['Điền Trạch', 'Thiên Di'],
    coDau: '(?:chuyển|dời|đổi) (?:nhà|chỗ ở|chỗ trọ|phòng trọ|trọ)(?! máy)|dọn (?:nhà|ra|về|đến|tới|đi)|(?:ra )?ở riêng|(?<!cho )thuê (?:nhà|trọ|phòng)|nhập trạch|về nhà mới',
    khongDau: '(?:chuyen|doi) (?:nha|cho o|cho tro|phong tro)(?! may)|don nha|don ra|(?:ra )?o rieng|(?<!cho )thue (?:nha|tro|phong)|nhap trach|ve nha moi',
    sach: [
      { sach: 'THP1', trich: 'gia đình, sản nghiệp của tổ tiên, dời nhà' },
      { sach: 'TT2', trich: 'có tượng dọn nhà' },
    ],
  },
  {
    ma: 'mua-xe',
    ten: 'chuyện mua xe',
    chuDe: 'tai-chinh',
    cung: ['Điền Trạch', 'Tài Bạch'],
    coDau: `(?:mua|đổi|bán|sắm|tậu|lên đời)${DEM} (?:xe|ô tô|ôtô|oto)(?! (?:đẩy|bánh mì))`,
    khongDau: `(?:mua|doi|ban|sam|tau|len doi)${DEM_KD} (?:xe|o to|oto)(?! day)`,
    sach: [{ sach: 'HS', trich: 'Có lẽ xe cộ cũng thuộc về điền sản' }],
  },
  {
    ma: 'nha-dat',
    ten: 'chuyện nhà đất',
    chuDe: 'tai-chinh',
    cung: ['Điền Trạch', 'Tài Bạch', 'Phúc Đức'],
    coDau: `(?:mua|bán|xây|sửa|cất|tậu|đổi|sang tên|đặt cọc|cọc|cho thuê|đầu tư|lướt|giữ|có|mất)${DEM} (?:${NHA}|đất(?! nước)|chung cư|căn hộ|mặt bằng|biệt thự|bất động sản)|bất động sản|bđs|nhà đất|đất đai|đất cát|nhà cửa|chung cư|căn hộ|sổ đỏ|sổ hồng|điền sản|động thổ`,
    khongDau: `(?:mua|ban|xay|sua|tau|dat coc|cho thue|dau tu)${DEM_KD} (?:${NHA_KD}|dat|chung cu|can ho|mat bang|biet thu)|(?:bao gio|khi nao)(?: \\S+){0,3} co nha(?= )|bat dong san|bds|nha dat|dat dai|nha cua|chung cu|can ho|so hong|dong tho`,
    sach: [
      { sach: 'HS', trich: 'Bất động sản như nhà, cơ xưởng làm ăn, ruộng, vườn' },
      { sach: 'HS', trich: 'Các thủ đắc điền sản (thừa hưởng, tự tạo' },
    ],
  },
  {
    ma: 'dau-tu',
    ten: 'chuyện đầu tư',
    chuDe: 'tai-chinh',
    cung: ['Tài Bạch', 'Phúc Đức', 'Điền Trạch'],
    // Không để chữ "vàng" đứng một mình: "cơ hội vàng", "áo vàng"
    coDau:
      'đầu tư|chứng khoán|cổ phiếu|trái phiếu|coin|bitcoin|btc|crypto|tiền (?:ảo|số|điện tử)|forex|(?:mua|bán|giá|giữ|tích|trữ|ôm|gom|lướt)(?: thêm)? vàng|lướt sóng|trúng (?:số|vé số|xổ số|độc đắc|jackpot|đề)|vé số|xổ số|lô đề|chơi (?:lô|đề|hụi)',
    khongDau:
      'dau tu|chung khoan|co phieu|trai phieu|coin|bitcoin|btc|crypto|tien (?:ao|dien tu)|forex|(?:mua|ban|gia|giu|tich|tru|gom)(?: them)? vang|luot song|trung (?:so|ve so|xo so|doc dac)|ve so|xo so|lo de',
    sach: [
      { sach: 'TT2', trich: 'nên kiêm xem cung phúc đức' },
      { sach: 'TT2', trich: 'Cung Phúc đức chủ tư tưởng hành vi, như gặp Tài tinh và các sao kiến lập thì chủ có tư tưởng hành vi đầu tư' },
    ],
  },
  {
    ma: 'thua-lo',
    ten: 'chuyện hao hụt tiền bạc',
    chuDe: 'tai-chinh',
    cung: ['Tài Bạch', 'Điền Trạch', 'Quan Lộc'],
    coDau: 'thua lỗ|lỗ (?:vốn|nặng|liên tục|nhiều|lã|mãi)|bị lỗ|phá sản|vỡ nợ|mất (?:tiền|của|trắng|trộm)|hao (?:tài|tiền|hụt)|tán tài|bị lừa(?! tình| dối)|lừa (?:đảo|tiền)|cháy túi|túng thiếu|kẹt tiền',
    khongDau: 'thua lo|bi lo|pha san|mat (?:tien|trang|trom)|hao (?:tai|tien|hut)|tan tai|bi lua(?! tinh| doi)|lua (?:dao|tien)|tung thieu|ket tien',
    sach: [
      { sach: 'HS', trich: 'Thời gian phát tài, hao tài' },
      { sach: 'TT2', trich: 'Cung Quan Hóa Kị xung Tài, biểu thị là làm việc cần cù, siêng năng mà trái lại tổn tài lỗ vốn' },
    ],
  },
  {
    ma: 'vay-no',
    ten: 'chuyện vay mượn, nợ nần',
    chuDe: 'tai-chinh',
    cung: ['Tài Bạch', 'Nô Bộc', 'Phụ Mẫu'],
    nhuong: true,
    coDau: '(?<!duyên |món )nợ(?! duyên| tình| đời| máu)|trả góp|thế chấp|mượn tiền|tín dụng|bảo lãnh vay',
    khongDau: 'vay (?:tien|no|von|ngan hang|muon|lai|nong)|di vay|khoan vay|(?:tra|het)(?: het| xong| duoc| noi)? no|no nan|mac no|tra gop|the chap|muon tien|tin dung',
    chuTron: 'vay',
    sach: [
      { sach: 'HS', trich: 'Khả năng bảo toàn tài sản, sự hên xui về tiền bạc' },
      { sach: 'THP2', trich: 'giấy chứng nhận bảo đảm tín dụng, khoản vay, tiền góp' },
    ],
  },
  {
    ma: 'giu-tien',
    ten: 'chuyện giữ tiền',
    chuDe: 'tai-chinh',
    cung: ['Điền Trạch', 'Tài Bạch', 'Phúc Đức'],
    coDau: 'giữ (?:được |nổi |lại )?(?:tiền|của)|tích (?:l[uũ][ỹy]|cóp)|tiết kiệm|để dành|dành dụm|của ăn của để|tiêu hoang|xài hoang',
    khongDau: 'giu (?:duoc |noi |lai )?tien|tich (?:luy|cop)|tiet kiem|de danh|danh dum',
    sach: [
      { sach: 'THP2', trich: 'cung điền trạch là kho tiền, là gia đình' },
      { sach: 'TT2', trich: 'Cung Huynh đệ là kho tiền mặt' },
    ],
  },
  {
    ma: 'di-xa',
    ten: 'chuyện đi xa',
    chuDe: 'tong-quan',
    cung: ['Thiên Di', 'Mệnh', 'Quan Lộc'],
    coDau:
      'nước ngoài|xuất ngoại|xuất khẩu lao động|xklđ|định cư|di cư|di dân|du học|du lịch|visa|đi (?:nhật|hàn|mỹ|úc|canada|đức|pháp|sing|singapore|đài loan|trung quốc|châu âu|tây|xa|làm xa|công tác)|xa (?:nhà|quê|xứ)|(?:về|rời|bỏ) quê|(?:chuyển |vào |ra |lên |xuống |về )+(?:nam|bắc|miền|sài gòn|hà nội|đà nẵng|tp|hcm|thành phố|tỉnh)(?! (?:nay|sau|này|trước))',
    khongDau:
      'nuoc ngoai|xuat ngoai|xuat khau lao dong|dinh cu|di cu|di dan|du hoc|du lich|visa|di (?:nhat|han quoc|my|uc|canada|duc|phap|sing|singapore|dai loan|trung quoc|chau au|xa|lam xa|cong tac)|xa (?:nha|que|xu)|ve que|(?:chuyen |vao |ra |len |ve )+(?:mien|sai gon|ha noi|da nang|thanh pho)|vao nam(?! nay| sau| \\d)',
    sach: [
      { sach: 'THP2', trich: 'phàm cơ duyên xuất ngoại, hoàn cảnh gặp phải ở bên ngoài' },
      { sach: 'TT2', trich: 'Lưu niên Hóa Lộc nhập lưu niên cung Thiên di, có niềm vui xuất ngoại, đi xa hoặc di chuyển' },
    ],
  },
  {
    ma: 'con-cai',
    ten: 'chuyện con cái',
    chuDe: 'gia-dao',
    cung: ['Tử Tức', 'Mệnh', 'Phúc Đức'],
    coDau:
      'con cái|đường con|sinh (?:con|em bé|nở|đẻ|đôi|thêm)|(?<!(?:bố|mẹ|cha|má|ba|giờ|ngày|anh em|chị em) )đẻ(?<!(?:anh|chị|em) đẻ(?= (?:của )?(?:tôi|mình|em)))|(?<!(?:làm|phận|là) )con (?:dâu|rể)|thông gia|có (?:em bé|bầu|thai)|có(?: thêm)? con(?! (?:đường|số|người|mắt|gì|dao|xe|gà|chó|mèo|tim|dấu|nhỏ|riêng|chung))|mang (?:thai|bầu)|thụ thai|đậu thai|thả bầu|hiếm muộn|vô sinh|muộn con|ivf|iui',
    khongDau:
      'con cai|duong con|con (?:re|dau)(?= (?:toi|co|khong))|(?<!(?:me|cha|bo|ba|ma|anh em|chi em) )em de(?= duoc)|thong gia|sinh (?:con|em be|no|de|them)|co (?:em be|bau|thai)|co con (?:trai|gai|som|muon)|(?:bao gio|khi nao)(?: \\S+){0,3} co con(?= )|mang (?:thai|bau)|thu thai|hiem muon|vo sinh|ivf|iui',
    sach: [
      { sach: 'HS', trich: 'đỡ lo ngại về hiếm muộn' },
      { sach: 'HS', trich: 'Cung Tử liên hệ mật thiết đến Phúc, Mệnh, Thân' },
    ],
  },
  {
    ma: 'hoc-thi',
    ten: 'chuyện học hành, thi cử',
    chuDe: 'su-nghiep',
    cung: ['Quan Lộc', 'Phụ Mẫu', 'Mệnh'],
    coDau:
      'thi (?:cử|đỗ|đậu|trượt|rớt|công chức|đại học|bằng|tuyển|cao học)|kỳ thi|đỗ đạt|(?:đỗ|đậu|trượt|rớt) đại học|học (?:hành|tập|lên|cao học|thạc s[ĩỹ]|tiến s[ĩỹ]|nghề|bổng|đại học|thêm|văn bằng|lại|ngành|tiếng)|(?:việc|chuyện|đường|đi) học|bằng cấp|xét tuyển|nguyện vọng|bảo vệ (?:luận|đồ)|chứng chỉ|ielts|toeic',
    khongDau:
      'thi (?:cu|truot|cong chuc|dai hoc|bang lai|tuyen|cao hoc)|thi co (?:do|dau|truot|rot)(?: duoc)? khong|ky thi|do dat|(?:dau|truot|rot) dai hoc|hoc (?:hanh|tap|len|cao hoc|thac si|tien si|nghe|bong|dai hoc|them|van bang)|(?:viec|chuyen|duong|di) hoc|bang cap|xet tuyen|nguyen vong|chung chi|ielts|toeic',
    chuTron: 'thi(?! (?:thoảng|thể|hài|hành|nhân|công(?! chức)))',
    sach: [
      { sach: 'TT2', trich: 'sự việc liên quan công việc, thi cử thì dụng thần là cung Quan lộc' },
      { sach: 'HS', trich: 'Khoa bảng, quyền hành, thế lực từ sự nghiệp mà ra' },
    ],
  },
  {
    ma: 'kinh-doanh',
    ten: 'chuyện làm ăn',
    chuDe: 'su-nghiep',
    cung: ['Quan Lộc', 'Tài Bạch', 'Nô Bộc'],
    coDau:
      'kinh doanh|buôn(?! chuyện)|làm ăn|khởi nghiệp|lập nghiệp|start ?up|mở (?:(?:thêm|một|cái|lại) )*(?:quán|shop|công ty|cửa hàng|tiệm|nhà hàng|nhà thuốc|xưởng|chi nhánh|spa|phòng|lớp|trung tâm|salon|studio|văn phòng|đại lý|kênh)|(?:ra |tự )?làm riêng|ra riêng làm|tự làm chủ|bán (?:hàng|online)|cửa hàng|quán (?:cà phê|cafe|ăn|nước|nhậu|cơm|phở|trà)|quán (?:của )?(?:tôi|mình|em)|(?:đông|vắng|ế) khách|(?:đắt|ế) hàng|nhượng quyền|khai trương',
    khongDau:
      'kinh doanh|buon ban|lam an|khoi nghiep|lap nghiep|start ?up|mo (?:(?:them|mot|cai|lai) )*(?:quan|shop|cong ty|cua hang|tiem|nha hang|nha thuoc|xuong|chi nhanh|spa|phong kham|lop|trung tam|salon|studio|van phong|dai ly|kenh)|(?:ra |tu )?lam rieng|tu lam chu|ban (?:hang|online)|cua hang|quan (?:ca phe|cafe|an|nuoc|nhau|com|tra)|(?:dong|vang) khach|nhuong quyen|khai truong',
    sach: [
      { sach: 'HS', trich: 'Triển vọng của nghề nghiệp (sự đắc thời hay thất bại)' },
      { sach: 'HS', trich: 'Công danh, sự nghiệp nói chung' },
    ],
  },
  {
    ma: 'doi-viec',
    ten: 'chuyện đổi việc',
    chuDe: 'su-nghiep',
    cung: ['Quan Lộc', 'Thiên Di', 'Mệnh'],
    coDau:
      '(?:đổi|nghỉ|bỏ|chuyển|xin|tìm|kiếm|mất|nhảy|thôi)(?: (?:một|được|ngay|hẳn))* (?:việc|công việc|chỗ làm|nghề|công ty|ngành|bộ phận|phòng ban)|thất nghiệp|phỏng vấn|chuyển công tác|chuyển sang (?:công ty|ngành|nghề|bộ phận)|sa thải|cắt giảm|(?:công )?việc mới|chỗ làm mới|công ty mới|ứng tuyển|offer',
    khongDau:
      '(?:doi|nghi|bo|xin|tim|kiem|mat|nhay|thoi)(?: (?:mot|duoc|ngay|han))* (?:viec|cong viec|cho lam|nghe|cong ty|nganh)|chuyen (?:cho lam|cong ty|nganh|cong tac|bo phan)|that nghiep|phong van|sa thai|cat giam|(?:cong )?viec moi|cho lam moi|cong ty moi|ung tuyen|offer',
    sach: [{ sach: 'HS', trich: 'Nghề nghiệp (loại nghề, các nghề liên tiếp trong đời)' }],
  },
  {
    ma: 'thang-chuc',
    ten: 'chuyện thăng chức',
    chuDe: 'su-nghiep',
    cung: ['Quan Lộc', 'Phụ Mẫu', 'Tài Bạch'],
    coDau: 'thăng (?:chức|tiến|quan|cấp|hàm)|lên (?:chức|lon|trưởng|phó|sếp|giám đốc|quản lý|leader|lead|manager|vị trí)|bổ nhiệm|đề bạt|cất nhắc|quy hoạch cán bộ|ứng cử|chức vụ|chức quyền|(?:làm|thành) (?:sếp|lãnh đạo|quản lý|trưởng phòng|giám đốc)',
    khongDau: 'thang (?:chuc|quan)|co hoi thang tien|len (?:chuc|lon|truong phong|pho phong|sep|giam doc|quan ly|leader)|bo nhiem|cat nhac|chuc (?:vu|quyen)|lam (?:sep|quan ly|truong phong|giam doc)',
    sach: [{ sach: 'HS', trich: 'Khoa bảng, quyền hành, thế lực từ sự nghiệp mà ra' }],
  },
  {
    ma: 'kiem-tien',
    ten: 'chuyện tiền bạc',
    chuDe: 'tai-chinh',
    cung: ['Tài Bạch', 'Quan Lộc', 'Điền Trạch'],
    coDau:
      'lương(?! (?:thiện|tâm|duyên|y|thực|tri))|thu nhập|kiếm (?:được |ra |nhiều |thêm )*tiền|thưởng(?! (?:thức|lãm))|tiền (?:nong|bạc)|chuyện tiền|tài (?:chính|lộc|vận)|làm giàu|giàu(?! (?:tình|cảm|lòng))|nghèo|phát tài|khá (?:lên|giả)|dư (?:giả|dả)|doanh thu|lợi nhuận',
    khongDau: '(?:tang|muc|tien) luong|luong (?:thang|cao|thap|thuong)|thu nhap|kiem (?:duoc |ra |nhieu |them )*tien|tien (?:nong|bac|thuong)|tai (?:chinh|loc)|lam giau|phat tai|kha (?:len|gia)|du (?:gia|da)|doanh thu|loi nhuan',
    sach: [
      { sach: 'HS', trich: 'Sinh kế, nghề nghiệp của mình qua khía cạnh của sinh kế liên quan đến tiền bạc' },
      { sach: 'HS', trich: 'Tiền bạc của mình hay của gia đình mình' },
    ],
  },
  {
    ma: 'sep',
    ten: 'chuyện với cấp trên',
    chuDe: 'su-nghiep',
    cung: ['Phụ Mẫu', 'Quan Lộc', 'Nô Bộc'],
    nhuong: true,
    coDau: 'sếp|cấp trên|thủ trưởng|chủ quản|(?:với|của|được|bị|vì) (?:lãnh đạo|quản lý|giám đốc)|(?:ông|bà) chủ',
    khongDau: 'sep|cap tren|thu truong|(?:voi|cua|duoc|bi) (?:lanh dao|quan ly|giam doc)',
    sach: [
      { sach: 'THP1', trich: 'cung phụ mẫu còn có thể dùng để luận về cấp trên trong môi trường làm việc' },
      { sach: 'THP2', trich: 'Có thể xem cấp trên, cấp chủ quản' },
    ],
  },
  {
    ma: 'khach-hang',
    ten: 'chuyện với khách hàng, đối tác',
    chuDe: 'su-nghiep',
    cung: ['Nô Bộc', 'Tài Bạch', 'Thiên Di'],
    nhuong: true,
    coDau: 'khách(?: hàng| quen| khứa)|đối tác',
    khongDau: 'khach (?:hang|quen)|doi tac',
    sach: [{ sach: 'THP1', trich: 'bạn bè (hoặc khách hàng) là quý nhân' }],
  },
  {
    ma: 'dong-nghiep',
    ten: 'chuyện với đồng nghiệp, người dưới quyền',
    chuDe: 'su-nghiep',
    cung: ['Nô Bộc', 'Quan Lộc'],
    nhuong: true,
    coDau: '(?<!(?:là|làm|một|thành) )nhân viên|cấp dưới|đồng nghiệp|cộng sự|nhân sự|tuyển người|người dưới quyền|(?:người )?giúp việc',
    khongDau: '(?<!(?:la|lam|mot|thanh) )nhan vien|cap duoi|dong nghiep|cong su|nhan su|tuyen nguoi|giup viec',
    sach: [
      { sach: 'TH', trich: 'Cung nô chỉ tôi tớ, bạn bè, đồng nghiệp, người dưới quyền' },
      { sach: 'HS', trich: 'Người dưới quyền (thuộc viên, công nhân, học trò' },
    ],
  },
  {
    ma: 'thi-phi',
    ten: 'chuyện thị phi',
    chuDe: 'tong-quan',
    cung: ['Phụ Mẫu', 'Nô Bộc', 'Thiên Di'],
    coDau: 'thị phi|tai tiếng|điều tiếng|nói xấu|vu (?:khống|oan)|miệng tiếng|mang tiếng|khẩu thiệt|đồn thổi',
    khongDau: 'thi phi|tai tieng|dieu tieng|noi xau|vu oan|bi vu khong|mang tieng|khau thiet',
    sach: [{ sach: 'THP1', trich: 'xem về kiện tụng thị phi' }],
  },
  {
    ma: 'tieu-nhan',
    ten: 'chuyện bị người khác chơi xấu',
    chuDe: 'tong-quan',
    cung: ['Nô Bộc', 'Phụ Mẫu', 'Mệnh'],
    coDau: 'tiểu nhân|đâm sau lưng|chơi (?:xấu|khăm|đểu)|hãm hại|kẻ (?:xấu|thù)|bạn (?:bè )?phản',
    khongDau: 'tieu nhan|dam sau lung|choi (?:xau|kham|deu)|ham hai|ke (?:xau|thu)|ban be phan',
    sach: [
      { sach: 'TT2', trich: 'do giao hữu mà phạm tiểu nhân, bị tổn hại' },
      { sach: 'HS', trich: 'Cự Môn: tôi tớ, bạn bè hay nói xấu, oán trách' },
    ],
  },
  {
    ma: 'danh-tieng',
    ten: 'chuyện danh tiếng',
    chuDe: 'su-nghiep',
    cung: ['Thiên Di', 'Quan Lộc', 'Mệnh'],
    coDau: 'danh tiếng|uy tín|nổi tiếng|tiếng tăm|nổi danh|thương hiệu cá nhân|được (?:công nhận|trọng vọng)',
    khongDau: 'danh tieng|uy tin|noi tieng|tieng tam|noi danh|thuong hieu ca nhan',
    sach: [{ sach: 'HS', trich: 'uy tín của mình ngoài xã hội' }],
  },
  {
    ma: 'quy-nhan',
    ten: 'chuyện có người đỡ',
    chuDe: 'tong-quan',
    cung: ['Mệnh', 'Phúc Đức', 'Thiên Di'],
    coDau: 'quý nhân|người (?:giúp đỡ|nâng đỡ|đỡ đầu|dẫn dắt)|(?:ai|người) giúp(?! việc)',
    khongDau: 'quy nhan|nguoi (?:giup do|nang do|do dau|dan dat)|ai giup',
    sach: [
      { sach: 'HS', trich: 'nếu đóng ở các cung Mệnh, Thân, Quan sẽ có nghĩa như những người phò tá đắc lực' },
      { sach: 'THP1', trich: 'Hóa Khoa [năm sinh] ở cung thiên di là có lực trợ giúp của quý nhân' },
    ],
  },
  {
    ma: 'phuc-phan',
    ten: 'phúc phần',
    chuDe: 'tong-quan',
    cung: ['Phúc Đức', 'Mệnh'],
    coDau: 'phúc phần|phúc đức|phúc lộc|âm phần|mồ mả|tổ tiên|dòng họ|nhân quả',
    khongDau: 'phuc phan|phuc duc|am phan|mo ma|to tien|nhan qua',
    sach: [{ sach: 'TH', trich: 'Cung Phúc Đức nói lên tình trạng của tiền kiếp, của dòng họ' }],
  },
  {
    ma: 'tai-nan',
    ten: 'chuyện đi lại, va chạm',
    chuDe: 'suc-khoe',
    cung: ['Thiên Di', 'Tật Ách', 'Mệnh'],
    coDau: 'tai nạn|va (?:chạm|quẹt) (?:xe|giao thông)|tai ương|hoạn nạn|đi lại(?! với)|đi đường|ngã xe|té (?:ngã|xe)|gặp nạn|chấn thương',
    khongDau: 'tai nan|va (?:cham|quet) xe|hoan nan|nga xe|te (?:nga|xe)|gap nan|chan thuong',
    sach: [{ sach: 'HS', trich: 'Tai nạn bên ngoài gây cho mình' }],
  },
  {
    ma: 'suc-khoe',
    ten: 'chuyện sức khoẻ',
    chuDe: 'suc-khoe',
    cung: ['Tật Ách', 'Mệnh', 'Phúc Đức'],
    coDau: 'sức kho[ẻe]|sức khỏe|bệnh(?! viện)|ốm|phẫu thuật|mổ|thể trạng',
    khongDau: 'suc khoe|benh(?! vien)|phau thuat|the trang',
    sach: [{ sach: 'HS', trich: 'Sức khỏe nói chung của mình (tinh thần, vật chất)' }],
  },
  {
    ma: 'ban-be',
    ten: 'chuyện bạn bè',
    chuDe: 'tong-quan',
    cung: ['Nô Bộc', 'Mệnh'],
    nhuong: true,
    coDau: 'bạn bè|bạn thân|(?:đám|nhóm|hội) bạn|kết bạn|(?:mối )?quan hệ xã hội|người xung quanh',
    khongDau: 'ban be|(?:dam|nhom|hoi) ban|ket ban|quan he xa hoi|nguoi xung quanh',
    sach: [{ sach: 'HS', trich: 'Bạn bè nói chung' }],
  },
  {
    ma: 'cha-me',
    ten: 'chuyện với cha mẹ',
    chuDe: 'gia-dao',
    cung: ['Phụ Mẫu', 'Phúc Đức'],
    nhuong: true,
    coDau: '(?:bố|cha|ba) (?:mẹ|má)|đấng sinh thành|báo hiếu',
    khongDau: '(?:bo|cha|ba) me|bao hieu',
    sach: [
      { sach: 'HS', trich: 'Cung Phụ mẫu nói lên các khía cạnh sau' },
      { sach: 'HS', trich: 'Sự hòa hợp hay xung khắc giữa cha mẹ và giữa cha mẹ với con cái' },
    ],
  },
  {
    ma: 'anh-em',
    ten: 'chuyện anh chị em',
    chuDe: 'gia-dao',
    cung: ['Huynh Đệ', 'Phụ Mẫu'],
    nhuong: true,
    coDau: 'anh (?:chị )?em(?! (?:ơi|cho|xem|giúp|nào))|chị em(?! (?:ơi|cho|xem|giúp|nào))',
    khongDau: 'anh chi em|anh em (?:ruot|trong nha|toi)|chi em (?:ruot|trong nha|toi)',
    sach: [
      { sach: 'HS', trich: 'Số lượng anh em, chị em trong gia đình' },
      { sach: 'HS', trich: 'Sự tương hợp hay xung khắc giữa anh chị em' },
    ],
  },
  {
    ma: 'gia-dinh',
    ten: 'chuyện gia đình',
    chuDe: 'gia-dao',
    cung: ['Điền Trạch', 'Phúc Đức', 'Phụ Mẫu'],
    nhuong: true,
    coDau: 'gia đình|gia đạo|trong nhà|cửa nhà|êm ấm',
    khongDau: 'gia dinh|gia dao|trong nha|cua nha',
    sach: [
      { sach: 'THP1', trich: 'gia đình, sản nghiệp của tổ tiên, dời nhà' },
      { sach: 'THP2', trich: 'cung điền trạch là kho tiền, là gia đình' },
    ],
  },
  {
    ma: 'tinh-than',
    ten: 'chuyện tinh thần',
    chuDe: 'suc-khoe',
    cung: ['Phúc Đức', 'Mệnh', 'Tật Ách'],
    moHo: true,
    coDau: 'lo (?:âu|lắng|nghĩ)|bất an|stress|áp lực|mất ngủ|mông lung|cô đơn|chán(?: nản| đời)?|buồn|mệt mỏi|tinh thần|trầm cảm|khủng hoảng|hoang mang|bế tắc|trống rỗng|tâm trạng|nặng lòng|bình an',
    khongDau: 'lo (?:au|lang|nghi)|bat an|stress|ap luc|mat ngu|mong lung|co don(?! hang)|chan (?:nan|doi)|met moi|tinh than|tram cam|khung hoang|hoang mang|be tac|trong rong|binh an',
    sach: [{ sach: 'TT2', trich: 'cung Phúc đức để xem sự hưởng thụ, đời sống tinh thần' }],
  },
];

/** [tên cung, chữ có dấu, chữ không dấu, chủ đề]: chữ ngắn chỉ dùng sau chữ "cung" */
const TEN_CUNG: [ten: string, coDau: string, khongDau: string, chuDe: ChuDe][] = [
  ['Mệnh', 'mệnh', 'menh', 'tong-quan'],
  ['Phụ Mẫu', 'phụ mẫu', 'phu mau', 'gia-dao'],
  ['Phúc Đức', 'phúc(?: đức)?', 'phuc(?: duc)?', 'gia-dao'],
  ['Điền Trạch', 'điền(?: trạch)?', 'dien(?: trach)?', 'gia-dao'],
  ['Quan Lộc', 'quan(?: lộc)?', 'quan(?: loc)?', 'su-nghiep'],
  ['Nô Bộc', 'nô(?: bộc)?|giao hữu', 'no(?: boc)?|giao huu', 'gia-dao'],
  ['Thiên Di', 'thiên di|di', 'thien di', 'tong-quan'],
  ['Tật Ách', 'tật(?: ách)?', 'tat(?: ach)?', 'suc-khoe'],
  ['Tài Bạch', 'tài(?: bạch)?', 'tai(?: bach)?', 'tai-chinh'],
  ['Tử Tức', 'tử(?: tức)?', 'tu(?: tuc)?', 'gia-dao'],
  ['Phu Thê', 'phu thê|phối', 'phu the', 'tinh-cam'],
  ['Huynh Đệ', 'huynh(?: đệ)?|bào', 'huynh(?: de)?', 'gia-dao'],
];

/** Tên hai chữ đủ lạ để không cần chữ "cung" đứng trước. Mệnh và Phúc Đức thì vẫn cần. */
const GOI_TRAN: [ten: string, coDau: string, khongDau: string][] = [
  ['Phụ Mẫu', 'phụ mẫu', 'phu mau'],
  ['Điền Trạch', 'điền trạch', 'dien trach'],
  ['Quan Lộc', 'quan lộc', 'quan loc'],
  ['Nô Bộc', 'nô bộc|giao hữu', 'no boc'],
  ['Thiên Di', 'thiên di', 'thien di'],
  ['Tật Ách', 'tật ách', 'tat ach'],
  ['Tài Bạch', 'tài bạch', 'tai bach'],
  ['Tử Tức', 'tử tức', 'tu tuc'],
  ['Phu Thê', 'phu thê', 'phu the'],
  ['Huynh Đệ', 'huynh đệ', 'huynh de'],
];

/** "Cung Quan của tôi thế nào?": người dùng gọi đích danh cung thì đọc đúng cung đó */
export function cungDichDanh(cauHoi: string): { ten: string; chuDe: ChuDe } | null {
  for (const [ten, coDau, khongDau, chuDe] of TEN_CUNG)
    if (khopCum(cauHoi, `cung (?:${coDau})`, `cung (?:${khongDau})`)) return { ten, chuDe };
  return null;
}

/** Cung người dùng gọi tên trong câu, có hay không có chữ "cung" đứng trước. */
export function cungNguoiDungGoi(cauHoi: string): string | null {
  return cungDichDanh(cauHoi)?.ten ?? GOI_TRAN.find(([, co, khong]) => khopCum(cauHoi, co, khong))?.[0] ?? null;
}

const LA_CUNG = new Set(TEN_CUNG.map(([ten]) => ten));
export const laTenCung = (x: unknown): x is string => typeof x === 'string' && LA_CUNG.has(x);
export const linhVucTheoMa = (ma: unknown): LinhVuc | null => LINH_VUC.find((x) => x.ma === ma) ?? null;

export interface LinhVucCuaCau {
  chinh: LinhVuc;
  /** Việc khác cùng nằm trong câu, theo thứ tự xuất hiện */
  phu: LinhVuc[];
}

/** Từ chỗ này trở đi mới là điều được hỏi: "Đang thua lỗ, bao giờ mua được nhà?" */
const MOC_HOI = /(?<![\p{L}\p{M}])(?:có|co|nên|bao giờ|bao gio|khi nào|khi nao|lúc nào|năm nào|tháng nào)(?![\p{L}\p{M}])/giu;

/** Việc có thể là chỗ ĐẾN sau khi nghỉ việc, bỏ học: làm ăn riêng, học tiếp, đi xa, đầu tư. */
const CHO_DEN = new Set(['kinh-doanh', 'hoc-thi', 'di-xa', 'dau-tu', 'hun-von']);

function xepTheoCho(cau: string): LinhVuc[] {
  return LINH_VUC.map((lv, i) => ({ lv, i, cho: viTriCum(cau, lv.coDau, lv.khongDau, lv.chuTron) }))
    .filter((x) => x.cho >= 0)
    .sort((a, b) => a.cho - b.cho || a.i - b.i)
    .map((x) => x.lv);
}

/**
 * Việc đang được hỏi, đọc từ câu chữ.
 *
 * Câu có nhiều việc thì lấy việc nằm trong phần HỎI (sau "có nên", "bao giờ"…),
 * đứng trước trong phần đó. Người và cách xoay tiền (`nhuong`) đứng sau việc cụ
 * thể: "vay ngân hàng mua nhà" là chuyện nhà, "rủ bạn bè mở quán" là chuyện quán.
 */
export function timLinhVuc(cauHoi: string, chuDe?: ChuDe): LinhVucCuaCau | null {
  const cau = cauHoi.normalize('NFC');
  const caCau = xepTheoCho(cau);
  const viec = caCau.filter((x) => !x.moHo);
  if (!viec.length) {
    const moHo = caCau[0];
    return moHo && (chuDe === undefined || chuDe === 'tong-quan' || chuDe === 'suc-khoe') ? { chinh: moHo, phu: [] } : null;
  }
  const roi = tachRoiDi(cau);
  // "về quê mở quán": về quê chỉ là nơi, việc được hỏi là mở quán
  const noiDen = roi ? xepTheoCho(roi.den).filter((x) => CHO_DEN.has(x.ma)) : [];
  const den = (roi && khopCum(roi.den, 'về quê', 've que') && noiDen.find((x) => x.ma !== 'di-xa')) || noiDen[0];
  if (den) return { chinh: den, phu: viec.filter((x) => x.ma !== den.ma) };
  const doan = [...cau.matchAll(MOC_HOI)].map((m) => cau.slice(m.index)).reverse();
  for (const phan of [...doan, cau]) {
    const o = xepTheoCho(phan).filter((x) => !x.moHo);
    const chinh = o.find((x) => !x.nhuong) ?? o[0];
    if (chinh) return { chinh, phu: viec.filter((x) => x.ma !== chinh.ma) };
  }
  return { chinh: viec[0], phu: viec.slice(1) };
}

/** Cung cần đọc cho một câu: cung chính, cung chính của việc đi cùng, rồi cung xem kèm. */
export function cungCanXem({ chinh, phu }: LinhVucCuaCau, tran = 5): string[] {
  return [...new Set([chinh.cung[0], ...phu.map((x) => x.cung[0]), ...chinh.cung.slice(1), 'Mệnh'])].slice(0, tran);
}

const TOI = '(?:tôi|tui|tớ|mình|chúng (?:tôi|mình|em)|(?:em|con|cháu)(?! (?:trai|gái|rể|dâu)))';
const TOI_KD = '(?:toi|tui|minh|chung (?:toi|minh|em)|(?:em|con|chau)(?! (?:trai|gai|re|dau)))';
const NGUOI_QUEN = '(?:chồng|vợ|bạn|anh|chị|em|con|bố|mẹ|cha|ba|má|cô|chú|bác|cậu|dì|sếp|đồng nghiệp|đối tác|người yêu)';
const NGUOI_QUEN_KD = '(?:chong|vo|ban|anh|chi|em|con|bo|me|cha|ba|ma|co|chu|bac|cau|di|sep|dong nghiep|doi tac|nguoi yeu)';

/**
 * Câu nhắc tới người khác nhưng việc là của chính người hỏi: "Vợ chồng tôi có nên mua
 * nhà", "Bạn rủ hùn vốn", "Sếp ép tôi nghỉ". Khi đó đọc cung của việc, không đọc cung
 * của người được nhắc.
 */
export function viecCuaNguoiHoi(cauHoi: string): boolean {
  return khopCum(
    cauHoi,
    `vợ chồng ${TOI}|${TOI} (?:và|với|cùng) ${NGUOI_QUEN}|(?:rủ|ép|giục|khuyên|mời|nhờ|bảo|bắt|muốn|vay|mượn|nợ|đòi|kiện)(?: (?!${NGUOI_QUEN}(?![\\p{L}\\p{M}]))\\S+){0,2} (?:tôi|tui|tớ|mình|em)|(?:rủ|mời|gọi) (?:hùn|góp|làm ăn|đầu tư|mở|mua|đi)`,
    `vo chong ${TOI_KD}|${TOI_KD} (?:va|voi|cung) ${NGUOI_QUEN_KD}|(?:ru|ep|giuc|khuyen|moi|nho|bao|bat|muon|no|doi|kien)(?: (?!${NGUOI_QUEN_KD}(?![\\p{L}\\p{M}]))\\S+){0,2} (?:toi|tui|minh)|(?:ru|moi|goi) (?:hun|gop|lam an|dau tu|mo|mua|di)`
  );
}
