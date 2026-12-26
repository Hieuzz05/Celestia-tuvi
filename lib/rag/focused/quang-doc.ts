/**
 * Lượt này đọc TẦNG NÀO của lá số (CELES-102, quyết định 25/12/2026).
 *
 * "Tính cách của tôi thế nào?", "Tôi hợp nghề gì?", "Số tôi có giữ được tiền không?" hỏi về cả
 * đời. Trước đây chúng được trả bằng đại vận và năm đang xem, nên người ta hỏi con người mình
 * mà nghe chuyện năm nay.
 *
 * Ngược lại "Công việc của tôi thế nào?" không nêu thời gian nhưng là hỏi LÚC NÀY. Trước đây câu
 * ấy không có kết luận nào đi kèm, nên model tự chọn thuận hay vướng, mỗi lần một kiểu.
 *
 * Hàm thuần: chỉ đọc câu hỏi và kế hoạch đã có, không chạm lá số. Không chắc thì `giu` (đi đường
 * cũ), vì gán nhầm một câu về năm nay sang cả đời còn tệ hơn không gán.
 */

import { goiQuangNam, type ChuDe, type KeHoachTruyVan } from '../planner';
import { khopCum } from './khop';
import type { PhanLoai } from './phan-loai';

/** chan-dung: tả nét, không có chiều. chieu: một phần đời vốn thuận hay vốn vướng. */
export type LoiGoc = 'chan-dung' | 'chieu';

export interface ViecDoc {
  ma: string;
  /** Tên gọi thường của chuyện được hỏi, in vào khối kết luận */
  ten: string;
  /** Cung chính đứng đầu; 'than' = cung Thân cư của chính lá số */
  cung: string[];
  chuDe?: ChuDe;
}

export type QuangDocLuot =
  | { tang: 'giu' }
  /** Chuyện lúc này hay vài năm tới: phải có kết luận của lớp hạn đi kèm */
  | { tang: 'han'; lopHan: KeHoachTruyVan['lopHan'] }
  | { tang: 'goc'; loiGoc: LoiGoc; viec: ViecDoc };

const GIU: QuangDocLuot = { tang: 'giu' };
const LUC_NAY: QuangDocLuot = { tang: 'han', lopHan: ['ban-menh', 'dai-van', 'luu-nien'] };
const VAI_NAM_TOI: QuangDocLuot = { tang: 'han', lopHan: ['ban-menh', 'dai-van'] };

const TOI = '(?:tôi|tui|tớ|mình|em|anh|chị|con|cháu)';
const TOI_KD = '(?:toi|tui|to|minh|em|anh|chi|con|chau)';

interface DongViec extends ViecDoc {
  loiGoc: LoiGoc;
  chuDe: ChuDe;
  coDau: string;
  khongDau: string;
}

/**
 * Chuyện của cả đời và cung phải đọc. Xét theo thứ tự, dòng đầu khớp thì dùng.
 * Cung lấy theo sách: Quan Lộc nói nghề (Tử vi tổng hợp 292), Phu Thê nói đặc tính người hôn
 * phối (288), Thân là hậu vận (300); giữ tiền đọc Điền, Tài, Phúc (Tứ Hoá 2, dòng 2865 và 2850).
 */
const VIEC: DongViec[] = [
  {
    ma: 'nghe',
    ten: 'nghề hợp',
    loiGoc: 'chan-dung',
    cung: ['Quan Lộc', 'Mệnh'],
    chuDe: 'su-nghiep',
    coDau:
      'hợp (?:với )?(?:làm )?(?:những )?(?:nghề|ngành|việc|công việc|lĩnh vực|mảng)|hợp làm gì|(?:làm|theo|chọn) (?:nghề|ngành) (?:gì|nào)|(?:nghề|ngành) (?:gì|nào) (?:thì )?hợp|duyên với nghề|hợp (?:với )?(?:kinh doanh|buôn bán|nhà nước|lãnh đạo|quản lý|nghiên cứu|dạy học|làm (?:chủ|công|thuê|sếp|nhà nước|quản lý|lãnh đạo|kinh doanh))',
    khongDau:
      'hop (?:voi )?(?:lam )?(?:nhung )?(?:nghe|nganh|viec|cong viec|linh vuc|mang)|hop lam gi|(?:lam|theo|chon) (?:nghe|nganh) (?:gi|nao)|(?:nghe|nganh) (?:gi|nao) (?:thi )?hop|hop (?:voi )?(?:kinh doanh|buon ban|nha nuoc|lanh dao|quan ly|nghien cuu|day hoc|lam (?:chu|cong|thue|sep|nha nuoc|quan ly|lanh dao|kinh doanh))',
  },
  {
    ma: 'nguoi-hop',
    ten: 'kiểu người hợp',
    loiGoc: 'chan-dung',
    cung: ['Phu Thê', 'Mệnh'],
    chuDe: 'tinh-cam',
    coDau: 'hợp (?:với )?(?:kiểu |mẫu |tuýp |típ )?người(?! tuổi)|(?:vợ|chồng|người yêu) (?:tương lai )?(?:là|sẽ là) người (?:thế nào|ra sao|như thế nào)',
    khongDau: 'hop (?:voi )?(?:kieu |mau |tuyp |tip )?nguoi(?! tuoi)|(?:vo|chong|nguoi yeu) (?:tuong lai )?(?:la|se la) nguoi (?:the nao|ra sao|nhu the nao)',
  },
  {
    ma: 'net',
    ten: 'con người bạn',
    loiGoc: 'chan-dung',
    cung: ['Mệnh'],
    chuDe: 'tong-quan',
    coDau: `tính cách|tính tình|tính nết|tính khí|cá tính|bản tính|con người (?:của )?${TOI}|(?:là|kiểu|mẫu|tuýp) người (?:như )?(?:thế nào|ra sao|sao|gì)|người như thế nào|điểm mạnh|điểm yếu|ưu điểm|nhược điểm|khuyết điểm|thế mạnh|sở trường|sở đoản|năng khiếu|có khiếu|thiên hướng|tố chất|thông minh|giỏi (?:gì|về gì|nhất)|không giỏi|đào hoa`,
    khongDau: `tinh cach|tinh tinh|tinh net|ca tinh|ban tinh|con nguoi (?:cua )?${TOI_KD}|(?:la|kieu|mau|tuyp) nguoi (?:nhu )?(?:the nao|ra sao|gi)|diem manh|diem yeu|uu diem|nhuoc diem|khuyet diem|the manh|so truong|nang khieu|co khieu|thien huong|to chat|thong minh|gioi (?:gi|ve gi|nhat)|dao hoa`,
  },
  {
    ma: 'giu-tien',
    ten: 'chuyện giữ tiền',
    loiGoc: 'chieu',
    cung: ['Điền Trạch', 'Tài Bạch', 'Phúc Đức'],
    chuDe: 'tai-chinh',
    coDau: 'giữ (?:được |nổi |lại )?(?:tiền|của)|để dành',
    khongDau: 'giu (?:duoc |noi |lai )?(?:tien|cua)|de danh',
  },
  {
    ma: 'giau',
    ten: 'chuyện tiền bạc',
    loiGoc: 'chieu',
    cung: ['Tài Bạch', 'Điền Trạch'],
    chuDe: 'tai-chinh',
    coDau: 'giàu|nghèo|khá giả|dư dả',
    khongDau: 'giau|ngheo|kha gia|du da',
  },
  {
    ma: 'hau-van',
    ten: 'nửa đời sau',
    loiGoc: 'chieu',
    cung: ['than', 'Phúc Đức'],
    chuDe: 'tong-quan',
    coDau: 'hậu vận|về già|tuổi già|lúc già|nửa đời sau',
    khongDau: 'hau van|ve gia|tuoi gia|luc gia|nua doi sau',
  },
  {
    ma: 'ca-doi',
    ten: 'cả đường đời',
    loiGoc: 'chieu',
    cung: ['Mệnh', 'Phúc Đức'],
    chuDe: 'tong-quan',
    coDau: `cả đời|cuộc đời|đường đời|lá số này|lá số (?:của )?${TOI}`,
    khongDau: `ca doi|cuoc doi|duong doi|la so nay|la so (?:cua )?${TOI_KD}`,
  },
];

/** Hỏi đích danh một cung: đọc đúng cung ấy trên lá số gốc */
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

/** Hỏi một phần đời theo lối "số tôi", "đường con cái", "có quý nhân không" */
const CHIEU = `số (?:của )?${TOI}|${TOI} có số|đường (?:tình duyên|tình cảm|tình|công danh|sự nghiệp|con cái|tài lộc|tiền bạc|hôn nhân|học hành)|quý nhân|phúc phần|(?:lấy|cưới) (?:vợ|chồng) (?:sớm|muộn)|(?:kết hôn|lập gia đình) (?:sớm|muộn)|muộn (?:vợ|chồng|con)`;
const CHIEU_KD = `so (?:cua )?${TOI_KD}|${TOI_KD} co so|duong (?:tinh duyen|tinh cam|tinh|cong danh|su nghiep|con cai|tai loc|tien bac|hon nhan|hoc hanh)|quy nhan|phuc phan|(?:lay|cuoi) (?:vo|chong) (?:som|muon)|(?:ket hon|lap gia dinh) (?:som|muon)|muon (?:vo|chong|con)`;

/** Phần đời theo chữ người ta dùng, khi câu rơi vào `CHIEU`. Xét trước cung của chủ đề. */
const PHAN_DOI_THEO_CHU: [coDau: string, khongDau: string, ten: string, cung: string[]][] = [
  ['con cái|muộn con|đường con|sinh con|có con', 'con cai|muon con|duong con|sinh con|co con', 'đường con cái', ['Tử Tức', 'Mệnh']],
  ['quý nhân', 'quy nhan', 'chuyện có người đỡ', ['Mệnh', 'Phúc Đức']],
  ['phúc phần', 'phuc phan', 'phúc phần', ['Phúc Đức', 'Mệnh']],
];
const CUNG_CUA_CHU_DE: Record<ChuDe, { ten: string; cung: string[] }> = {
  'su-nghiep': { ten: 'đường công việc', cung: ['Quan Lộc', 'Mệnh'] },
  'tai-chinh': { ten: 'chuyện tiền bạc', cung: ['Tài Bạch', 'Điền Trạch'] },
  'tinh-cam': { ten: 'đường tình duyên', cung: ['Phu Thê', 'Mệnh'] },
  'gia-dao': { ten: 'chuyện gia đình', cung: ['Phúc Đức', 'Mệnh'] },
  'suc-khoe': { ten: 'sức khoẻ', cung: ['Tật Ách', 'Mệnh'] },
  'tong-quan': { ten: 'cả đường đời', cung: ['Mệnh', 'Phúc Đức'] },
};

/** "Sao tôi hay cả nể?": hỏi một thói quen, tức hỏi nét người */
const HAY_THE = `(?:vì sao|tại sao|sao) ${TOI} (?:lại )?(?:hay|luôn|cứ|toàn|dễ)`;
const HAY_THE_KD = `(?:vi sao|tai sao|sao) ${TOI_KD} (?:lai )?(?:hay|luon|cu|toan|de)`;

/** Có chữ chỉ lúc này: câu về cả đời thành câu về hiện tại */
const HIEN_TAI = 'dạo này|dạo gần đây|hiện giờ|hiện tại|lúc này|gần đây|bây giờ|hiện nay|mấy hôm nay|thời gian này|đợt này';
const HIEN_TAI_KD = 'dao nay|hien gio|hien tai|luc nay|gan day|bay gio|hien nay|may hom nay|thoi gian nay|dot nay';
/** Gọi thẳng tên đại vận; còn "mười năm tới", "mấy năm nay" thì `goiQuangNam` của planner đã nhận */
const DAI_VAN = 'đại vận|đại hạn|vận này|giai đoạn này|giai đoạn tới';
const DAI_VAN_KD = 'dai van|dai han|van nay|giai doan nay|giai doan toi';
/** Nói tâm trạng, không hỏi mảng nào: cũng là chuyện lúc này */
const TAM_TRANG = 'đang|buồn|chán|mệt|mệt mỏi|cô đơn|bế tắc|áp lực|stress|lo lắng|mông lung|mất phương hướng|nản|kiệt sức|hoang mang|trống rỗng';
const TAM_TRANG_KD = 'dang|buon|chan|met|met moi|co don|be tac|ap luc|stress|lo lang|mong lung|mat phuong huong|nan|kiet suc|hoang mang|trong rong';

const NET = VIEC.find((x) => x.ma === 'net') as DongViec;

function viecCua({ ma, ten, cung, chuDe }: DongViec): ViecDoc {
  return { ma, ten, cung, chuDe };
}

function cungDichDanh(cauHoi: string): ViecDoc | null {
  for (const [ten, coDau, khongDau, chuDe] of TEN_CUNG)
    if (khopCum(cauHoi, `cung (?:${coDau})`, `cung (?:${khongDau})`))
      return { ma: 'cung', ten: `cung ${ten}`, cung: [ten], chuDe };
  return null;
}

export function quangDocLuot(v: {
  cauHoi: string;
  khuon: PhanLoai['khuon'];
  keHoach: Pick<KeHoachTruyVan, 'yDinh' | 'phamViThoiGian' | 'chuDe' | 'namMucTieu'>;
  /** Câu hỏi nhắm vào một hay vài tháng cụ thể */
  coThang: boolean;
}): QuangDocLuot {
  const { cauHoi, khuon, keHoach } = v;
  const nhieuNam = goiQuangNam(cauHoi) !== cauHoi.normalize('NFC');
  // "Mấy năm nay tôi thua lỗ, bao giờ mới khá lên?": quãng nhiều năm là hoàn cảnh, điều hỏi là lúc nào
  if (khuon === 'D' && nhieuNam && !v.coThang && keHoach.namMucTieu === undefined) return LUC_NAY;
  if (khuon !== 'A' && khuon !== 'G') return GIU;
  if (v.coThang || keHoach.namMucTieu !== undefined) return GIU;
  if (['gan', 'nam', 'thang'].includes(keHoach.phamViThoiGian ?? '')) return GIU;
  if (keHoach.yDinh === 'tra-cuu' && !khopCum(cauHoi, TOI, TOI_KD)) return GIU;

  const vaiNam = nhieuNam || khopCum(cauHoi, DAI_VAN, DAI_VAN_KD);
  if (!vaiNam && !khopCum(cauHoi, HIEN_TAI, HIEN_TAI_KD)) {
    const dong = VIEC.find((x) => khopCum(cauHoi, x.coDau, x.khongDau));
    if (dong) return { tang: 'goc', loiGoc: dong.loiGoc, viec: viecCua(dong) };
    const cung = keHoach.yDinh === 'tra-cuu' ? null : cungDichDanh(cauHoi);
    if (cung) return { tang: 'goc', loiGoc: 'chieu', viec: cung };
    if (khopCum(cauHoi, CHIEU, CHIEU_KD)) {
      const theoChu = PHAN_DOI_THEO_CHU.find(([co, khong]) => khopCum(cauHoi, co, khong));
      const phan = theoChu ? { ten: theoChu[2], cung: theoChu[3] } : CUNG_CUA_CHU_DE[keHoach.chuDe];
      return { tang: 'goc', loiGoc: 'chieu', viec: { ma: 'phan-doi', ...phan, chuDe: keHoach.chuDe } };
    }
    if (khopCum(cauHoi, HAY_THE, HAY_THE_KD)) return { tang: 'goc', loiGoc: 'chan-dung', viec: viecCua(NET) };
  }

  if (khuon === 'A' || keHoach.yDinh !== 'mo-ta') return GIU;
  if (vaiNam) return VAI_NAM_TOI;
  // "Tương lai công việc của tôi thế nào?": không phải năm nay, cũng không phải nét cả đời
  if (keHoach.phamViThoiGian === 'giai-doan') return VAI_NAM_TOI;
  if (keHoach.chuDe !== 'tong-quan') return LUC_NAY;
  const lucNay = khopCum(cauHoi, `${HIEN_TAI}|${TAM_TRANG}`, `${HIEN_TAI_KD}|${TAM_TRANG_KD}`);
  return lucNay ? LUC_NAY : { tang: 'goc', loiGoc: 'chan-dung', viec: viecCua(NET) };
}
