import { tamPhuongTuChinh, type Cung, type LaSo } from './ansao';
import { chieuSao, chieuTuanTriet, xetVoChinhDieu, type Chieu } from './chieu-sao';

/**
 * Nhận diện CÁCH CỤC — engine tất định, không gọi model.
 *
 * Vì sao phải có lớp này. Bối cảnh lá số trước đây chỉ sinh ra dữ kiện dạng
 * "Cung Quan Lộc (Dần) có Thiên Tướng (miếu); phụ tinh Tả Phù" — tức là một
 * DANH SÁCH SAO RỜI. Trong khi chuẩn ngôn ngữ lại cấm luận từ sao đơn lẻ. Hai
 * luật ấy cộng lại đẩy model vào chỗ duy nhất còn lại: nói trừu tượng. Đó mới
 * là gốc của việc bài đọc "đúng nhưng nhạt" — không phải do prompt viết chưa đủ
 * hay.
 *
 * Cách cục là đơn vị luận điểm thật của Tử Vi: một tổ hợp CÓ TÊN, có nghĩa đã
 * được sách chốt, và khác nhau giữa hai lá số. Bộ vàng đã ghi đúng rủi ro của
 * việc thiếu nó (`bo-vang-rag.ts`): "một cách cục có tên riêng; model không có
 * sách thường bịa nghĩa từ tên sao".
 *
 * Hai luật viết ở đây, không được nới:
 *
 *  1. **Đủ điều kiện mới phát.** Không có mức "gần đủ", không có "tương đối".
 *     Một cách cục phát ra nhầm thì model sẽ luận nguyên một đoạn trên nền sai,
 *     và không lớp nào phía sau bắt được — validator chỉ kiểm tên cách cục CÓ
 *     nằm trong danh sách này hay không, nó không kiểm danh sách này đúng chưa.
 *  2. **`dieuKien` phải nêu rõ vì sao thoả**, đủ để đứng một mình trong prompt.
 *     Model đọc câu đó rồi dịch sang đời sống; câu mập mờ thì bản dịch cũng mập
 *     mờ theo.
 *
 * Cách cục `loai: 'han'` được phát ra ở đây như mọi cách cục khác. Việc lọc
 * theo lớp hạn là của lớp gọi (`lib/rag/boi-canh-la-so.ts`) — giữ tệp này thuần
 * engine thì bộ test chạy được offline mà không cần dựng một kế hoạch truy vấn.
 */

// CELES-72 (12/11/2026): logic đổi nhưng chủ dự án quyết KHÔNG sinh lại bài đã đệm, nên giữ số cũ.
export const PHIEN_BAN_CACH_CUC = '2026.10.2';

export interface CachCuc {
  /** Mã ổn định, dùng cho trace và bộ vàng: 'TU_PHU_VU_TUONG_LIEM' */
  ma: string;
  /** Tên hiển thị được phép nêu trong bài: 'Tử Phủ Vũ Tướng Liêm' */
  ten: string;
  /** Cung mà cách cục này đóng tại */
  cung: string;
  /** Điều kiện ĐÃ THOẢ, viết đủ để đứng một mình trong prompt */
  dieuKien: string;
  /** Sao tạo nên nó — validator dùng để đối chiếu */
  sao: string[];
  /** 'chinh' = bộ chính tinh, 'phu' = bộ phụ tinh, 'han' = chỉ có nghĩa theo lớp hạn */
  loai: 'chinh' | 'phu' | 'han';
}

// ---------------------------------------------------------------- tiện ích

interface PhamVi {
  laSo: LaSo;
  /** Cung gốc đang xét */
  goc: Cung;
  /** Cung gốc + hai cung tam hợp + cung xung chiếu */
  bon: Cung[];
  /** Tên sao → cung nó đang đóng, trong phạm vi bốn cung trên */
  sao: Map<string, Cung>;
}

function dungPhamVi(laSo: LaSo, goc: Cung): PhamVi {
  const { tamHop, xungChieu } = tamPhuongTuChinh(goc.chiIndex);
  const chi = new Set([goc.chiIndex, ...tamHop, xungChieu]);
  const bon = laSo.cungs.filter((c) => chi.has(c.chiIndex));

  const sao = new Map<string, Cung>();
  for (const c of bon) for (const s of c.sao) if (!sao.has(s.ten)) sao.set(s.ten, c);

  return { laSo, goc, bon, sao };
}

/** Đủ CẢ danh sách hay không — không có mức "gần đủ" */
function duCa(pv: PhamVi, ten: string[]): boolean {
  return ten.every((t) => pv.sao.has(t));
}

/** Mô tả "sao X tại cung Y" cho từng sao, để câu điều kiện tự đứng được */
function viTri(pv: PhamVi, ten: string[]): string {
  return ten.map((t) => `${t} tại ${pv.sao.get(t)!.tenCung} (${pv.sao.get(t)!.chi})`).join(', ');
}

function doSang(pv: PhamVi, ten: string): string | null | undefined {
  const c = pv.sao.get(ten);
  return c?.sao.find((s) => s.ten === ten)?.doSang;
}

function nhan(pv: PhamVi): string {
  return `${pv.goc.tenCung} (${pv.goc.chi})`;
}

// ---------------------------------------------------------------- bộ chính tinh

/**
 * Ba bộ chính tinh đọc theo tam phương tứ chính.
 *
 * Mười bốn chính tinh được an theo một trật tự cố định, nên tam phương tứ chính
 * của bất kỳ cung nào cũng chỉ gặp được một vài tổ hợp nhất định. Ba bộ dưới
 * đây cộng với cặp Cự Môn, Thái Dương chia trọn 14 sao (5 + 3 + 4 + 2) và là đơn
 * vị mà sách luận, chứ không ai luận từng sao một.
 *
 * Cặp Cự Nhật KHÔNG nằm ở đây: nó là cách theo VỊ TRÍ (`cuNhat` bên dưới), hai sao
 * chỉ gặp nhau trong tam phương thì chưa thành cách (CELES-86).
 */
const BO_CHINH_TINH: { ma: string; ten: string; sao: string[]; net: string }[] = [
  {
    ma: 'TU_PHU_VU_TUONG_LIEM',
    ten: 'Tử Phủ Vũ Tướng Liêm',
    sao: ['Tử Vi', 'Thiên Phủ', 'Vũ Khúc', 'Thiên Tướng', 'Liêm Trinh'],
    net: 'bộ sao của trật tự và tích luỹ — hợp với việc xây dựng lâu dài hơn là bứt phá nhanh',
  },
  {
    ma: 'SAT_PHA_THAM',
    ten: 'Sát Phá Tham',
    sao: ['Thất Sát', 'Phá Quân', 'Tham Lang'],
    net: 'bộ sao của thay đổi và mở rộng — mạnh ở khúc quanh, yếu ở giai đoạn phải giữ nguyên',
  },
  {
    ma: 'CO_NGUYET_DONG_LUONG',
    ten: 'Cơ Nguyệt Đồng Lương',
    sao: ['Thiên Cơ', 'Thái Âm', 'Thiên Đồng', 'Thiên Lương'],
    net: 'bộ sao của tham mưu và chăm lo — mạnh ở việc cần tinh tế, yếu ở việc cần tranh giành',
  },
];

function boChinhTinh(pv: PhamVi): CachCuc[] {
  const ra: CachCuc[] = [];
  for (const b of BO_CHINH_TINH) {
    if (!duCa(pv, b.sao)) continue;
    ra.push({
      ma: b.ma,
      ten: b.ten,
      cung: pv.goc.tenCung,
      dieuKien: `${b.sao.join(', ')} cùng nằm trên tam phương tứ chính của ${nhan(pv)}: ${viTri(pv, b.sao)}. Đây là ${b.net}.`,
      sao: b.sao,
      loai: 'chinh',
    });
  }
  return ra;
}

// ---------------------------------------------------------------- Cự Nhật

/** Sao đứng cùng cung làm thế Cự Nhật mất phần đẹp: Kiếp, Không và tứ sát (Ảo bí 5193) */
const PHA_CU_NHAT = ['Địa Kiếp', 'Địa Không', 'Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh'];

/**
 * Cự Nhật là cách theo VỊ TRÍ, không phải "hai sao cùng có mặt trong tam phương".
 *
 * Trước 27/12/2026 nó nằm chung bảng với ba bộ chính tinh, nên lá số có Thái Dương ở
 * Tài Bạch, Cự Môn ở cung xung chiếu vẫn được báo "Cự Nhật tại Tài Bạch" (lỗi DC1, DT2
 * lần chấm 18/11). Hai sao này chỉ thành cách ở các thế sau, còn gặp nhau ở tam hợp thì
 * không phát:
 *  - Đồng cung ở Dần: thế đẹp nhất. Khảo luận 762 "Cự Nhật ở Dần tốt hơn Thân", Ảo bí 5193.
 *  - Đồng cung ở Thân: kém một bậc. Khảo luận 762, Ảo bí 5197 "chỉ là thứ cách".
 *  - Cung trống, cặp sao ở cung đối chiếu sang: "có công danh trước, tiền bạc mới có sau"
 *    (Khảo luận 762), "cũng được tốt đẹp như Cự, Nhật tọa thủ" (Hàm số 1303).
 *  - Thái Dương toạ ở Tỵ, Cự Môn ở Hợi: đẹp. Khảo luận 685, Toàn thư 518, Ảo bí 5197.
 *  - Thái Dương toạ ở Hợi, Cự Môn ở Tỵ: không đẹp. Khảo luận 686, Toàn thư 518, Ảo bí 5446.
 * Lộc Tồn cùng cung làm Thái Dương tối đi vì kéo Kình, Đà giáp hai bên (Khảo luận 763,
 * Hàm số 1302). Có Quyền hoặc Phượng Các thì đẹp thêm (Khảo luận 763, 1438, Hàm số 1302).
 *
 * "Gặp" ở đây là CÙNG CUNG. Tính cả tam phương thì gần như lá số nào cũng có sát tinh hội
 * về, thế đẹp không bao giờ còn.
 */
function cuNhat(pv: PhamVi): CachCuc[] {
  const cungCua = (ten: string) => pv.laSo.cungs.find((c) => c.sao.some((s) => s.ten === ten));
  const nhat = cungCua('Thái Dương');
  const cu = cungCua('Cự Môn');
  if (!nhat || !cu) return [];

  const goc = pv.goc;
  const doi = (goc.chiIndex + 6) % 12;
  const dongCung = nhat.chiIndex === cu.chiIndex;
  let cau: string;
  let dep = true;

  if (dongCung && nhat.chiIndex === goc.chiIndex) {
    cau =
      goc.chi === 'Dần'
        ? `Cự Môn và Thái Dương cùng đóng tại ${nhan(pv)}, đúng cung đẹp nhất của cặp sao này: nói ra có người nghe, dễ có danh tiếng và chỗ đứng.`
        : `Cự Môn và Thái Dương cùng đóng tại ${nhan(pv)}: nói ra có người nghe, dễ có danh tiếng, nhưng kém một bậc so với khi hai sao ở cung Dần.`;
  } else if (dongCung && nhat.chiIndex === doi) {
    cau =
      `${nhan(pv)} không có chính tinh, Cự Môn và Thái Dương cùng đóng ở cung đối là ${nhat.tenCung} (${nhat.chi}) chiếu sang: ` +
      `vẫn hưởng nét đẹp của cặp sao này, có tiếng trước rồi tiền bạc mới theo sau` +
      (nhat.chi === 'Dần' ? '.' : ', tuy kém một bậc so với khi hai sao ở cung Dần.');
  } else if (nhat.chiIndex === goc.chiIndex && cu.chiIndex === doi && goc.chi === 'Tỵ') {
    cau = `Thái Dương đóng tại ${nhan(pv)} đang sáng, Cự Môn ở cung đối là ${cu.tenCung} (${cu.chi}) chiếu sang: một thế đẹp của cặp sao này, có danh tiếng và bổng lộc bền.`;
  } else if (nhat.chiIndex === goc.chiIndex && cu.chiIndex === doi && goc.chi === 'Hợi') {
    dep = false;
    cau = `Thái Dương đóng tại ${nhan(pv)} đã lặn, Cự Môn ở cung đối là ${cu.tenCung} (${cu.chi}) chiếu sang: ngược với thế đẹp của cặp sao này, đường công danh dễ trắc trở, dễ vướng thị phi.`;
  } else {
    return [];
  }

  if (dep) {
    const cung = nhat.sao.map((s) => s.ten);
    const pha = PHA_CU_NHAT.filter((t) => cung.includes(t));
    const them = ['Hóa Quyền', 'Phượng Các'].filter((t) => cung.includes(t));
    if (cung.includes('Lộc Tồn'))
      cau += ' Nhưng Lộc Tồn đứng cùng cung làm Thái Dương tối đi, nên nét đẹp này khó phát ra, dễ thấy mình chưa gặp thời.';
    else if (pha.length) cau += ` Nhưng ${pha.join(', ')} đứng cùng cung nên thế này mất phần đẹp nhất.`;
    else if (them.length) cau += ` Có thêm ${them.join(', ')} cùng cung nên càng rõ.`;
  }
  if (goc.tenCung !== 'Mệnh') cau += ` Nét này nặng nhất khi ở cung Mệnh, ở ${goc.tenCung} thì đọc nhẹ hơn.`;

  return [{ ma: 'CU_NHAT', ten: 'Cự Nhật', cung: goc.tenCung, dieuKien: cau, sao: ['Cự Môn', 'Thái Dương'], loai: 'chinh' }];
}

// ---------------------------------------------------------------- Nhật, Nguyệt toạ đúng chỗ

/**
 * Ba thế Thái Dương, Thái Âm TOẠ ở đúng chỗ sáng nhất, sách gọi tên riêng (CELES-101, 27/12/2026):
 *  - Thái Dương ở Mão, cung Mệnh hoặc Quan Lộc: Nhật chiếu lôi môn, còn gọi Nhật xuất phù tang
 *    (Chìa khóa 1048, Khảo luận 670, Toàn thư 2162, Tự điển 369).
 *  - Thái Dương ở Ngọ, cung Mệnh hoặc Tài Bạch: Nhật lệ trung thiên (Khảo luận 671, Toàn thư 2227,
 *    Ảo bí 5549).
 *  - Thái Âm ở Hợi, cung Mệnh, Quan Lộc hoặc Tài Bạch: Nguyệt lãng thiên môn (Chìa khóa 1048,
 *    Khảo luận 731, Toàn thư 2163).
 * Chỉ phát ở đúng cung sách nêu. Sao phá tính CÙNG CUNG như Cự Nhật: "đừng vướng phải sát tinh và
 * Không Vong" (Chìa khóa 1048). Không trừ Lộc Tồn: tuổi Ất có Lộc Tồn ở Mão, sách lại bảo là rất
 * hợp cách (Toàn thư 2162).
 *
 * Tự điển 369: Mão "sinh ban ngày mới quý cách", Hợi "sinh ban đêm mới quý cách". Sách không định
 * giờ nào là ngày, nên giờ Mão và giờ Dậu (rạng sáng, chập tối) thì im lặng.
 */
const TOA_DUNG_CHO: {
  ma: string;
  ten: string;
  sao: 'Thái Dương' | 'Thái Âm';
  chi: string;
  cung: string[];
  net: string;
  buoi?: 'ngày' | 'đêm';
}[] = [
  {
    ma: 'NHAT_CHIEU_LOI_MON',
    ten: 'Nhật chiếu lôi môn',
    sao: 'Thái Dương',
    chi: 'Mão',
    cung: ['Mệnh', 'Quan Lộc'],
    net: 'như mặt trời vừa lên, một thế rất đẹp của sao này: dễ có danh tiếng và chỗ đứng',
    buoi: 'ngày',
  },
  {
    ma: 'NHAT_LE_TRUNG_THIEN',
    ten: 'Nhật lệ trung thiên',
    sao: 'Thái Dương',
    chi: 'Ngọ',
    cung: ['Mệnh', 'Tài Bạch'],
    net: 'như mặt trời giữa trưa, thế sáng nhất của sao này: dễ nắm quyền và có của ăn của để',
  },
  {
    ma: 'NGUYET_LANG_THIEN_MON',
    ten: 'Nguyệt lãng thiên môn',
    sao: 'Thái Âm',
    chi: 'Hợi',
    cung: ['Mệnh', 'Quan Lộc', 'Tài Bạch'],
    net: 'như trăng sáng giữa trời khuya, thế đẹp nhất của sao này: dễ có chức vị và tiền của',
    buoi: 'đêm',
  },
];

function buoiSinh(gio: number): 'ngày' | 'đêm' | null {
  if (gio >= 7 && gio < 17) return 'ngày';
  if (gio >= 19 || gio < 5) return 'đêm';
  return null;
}

function toaDungCho(pv: PhamVi): CachCuc[] {
  const goc = pv.goc;
  const cung = goc.sao.map((s) => s.ten);
  const the = TOA_DUNG_CHO.find((t) => t.chi === goc.chi && t.cung.includes(goc.tenCung) && cung.includes(t.sao));
  if (!the) return [];

  let cau = `${the.sao} đóng tại ${nhan(pv)}, ${the.net}.`;
  const pha = PHA_CU_NHAT.filter((t) => cung.includes(t));
  if (goc.coTuan) pha.push('Tuần');
  if (goc.coTriet) pha.push('Triệt');
  if (pha.length) {
    cau += ` Nhưng ${pha.join(', ')} đứng cùng cung nên thế này mất phần đẹp nhất.`;
  } else {
    const buoi = buoiSinh(pv.laSo.thongTin.gio);
    if (the.buoi && buoi)
      cau +=
        buoi === the.buoi
          ? ` Sinh ban ${buoi} nên càng trọn vẹn.`
          : ` Sinh ban ${buoi} nên kém trọn vẹn hơn người sinh ban ${the.buoi}.`;
    const them = [['Văn Xương', 'Văn Khúc'], ['Thiên Khôi', 'Thiên Việt']].filter((cap) => duCa(pv, cap)).flat();
    if (them.length) cau += ` Có ${them.join(', ')} hội về nên càng rõ.`;
  }

  return [{ ma: the.ma, ten: the.ten, cung: goc.tenCung, dieuKien: cau, sao: [the.sao], loai: 'chinh' }];
}

// ---------------------------------------------------------------- Nhật Nguyệt

/**
 * Nhật Nguyệt tịnh minh / hãm.
 *
 * Tịnh minh là cách có VỊ TRÍ cố định, không phải "hai sao cùng sáng trong tam
 * phương": cung ở Sửu thì Thái Dương tại Tỵ, Thái Âm tại Dậu hợp chiếu; cung ở
 * Mùi thì Thái Dương tại Mão, Thái Âm tại Hợi (Tử Vi hàm số 814, Khảo luận,
 * Ảo bí 5568; chữ "Nguyệt ở Hợi" cho Sửu ở HS là lỗi quét). Bản trước bắt mọi
 * cặp sáng trong tam phương nên phát ở 20% lá số, trong khi đúng sách chỉ ~3%.
 * Sửa 16/10/2026. Hai vị trí ấy cả hai sao đều sáng, nên không cần đọc doSang.
 *
 * Nhật Nguyệt hãm vẫn đọc độ sáng: cùng một cặp, cùng hãm thì sức bị kìm.
 */
const TINH_MINH: Record<string, [string, string]> = { Sửu: ['Tỵ', 'Dậu'], Mùi: ['Mão', 'Hợi'] };

function nhatNguyet(pv: PhamVi): CachCuc[] {
  if (!duCa(pv, ['Thái Dương', 'Thái Âm'])) return [];

  const sD = doSang(pv, 'Thái Dương');
  const sA = doSang(pv, 'Thái Âm');
  const viT = viTri(pv, ['Thái Dương', 'Thái Âm']);

  const can = TINH_MINH[pv.goc.chi];
  if (can && pv.sao.get('Thái Dương')!.chi === can[0] && pv.sao.get('Thái Âm')!.chi === can[1]) {
    return [{
      ma: 'NHAT_NGUYET_TINH_MINH',
      ten: 'Nhật Nguyệt tịnh minh',
      cung: pv.goc.tenCung,
      dieuKien: `${nhan(pv)} có Thái Dương ở ${can[0]} và Thái Âm ở ${can[1]} cùng chiếu về, đúng vị trí của cách Nhật Nguyệt tịnh minh (${viT}). Hai nguồn sáng cùng chiếu một cung cho cả mặt bộc lộ ra ngoài lẫn mặt thu vào bên trong đều dùng được; gặp Tuần, Triệt hay Không Kiếp thì ánh sáng ấy bị che bớt.`,
      sao: ['Thái Dương', 'Thái Âm'],
      loai: 'chinh',
    }];
  }

  if (sD === 'H' && sA === 'H') {
    return [{
      ma: 'NHAT_NGUYET_HAM',
      ten: 'Nhật Nguyệt hãm',
      cung: pv.goc.tenCung,
      dieuKien: `Thái Dương và Thái Âm cùng chiếu ${nhan(pv)} nhưng cả hai đều hãm địa (${viT}). Sức của cặp này bị kìm, nên nét của nó thường phải qua một quãng mới hiện ra được.`,
      sao: ['Thái Dương', 'Thái Âm'],
      loai: 'chinh',
    }];
  }

  return [];
}

// ---------------------------------------------------------------- bộ phụ tinh

/**
 * Các bộ phụ tinh đi thành cặp hoặc thành nhóm.
 *
 * Phụ tinh lẻ hầu như không đổi được cách đọc một cung; chúng chỉ có trọng
 * lượng khi đi đủ bộ. Đó cũng là lý do bảng này không liệt kê từng sao một.
 *
 * `net` là nghĩa CHUNG của bộ, không nghiêng tốt hay xấu. Mặt nào nổi lên do
 * chiều của từng sao tại chỗ nó đóng (`chieuSao`: độ sáng + sao đi cùng),
 * không do tên bộ (CELES-72, chủ dự án 11/11/2026: "không được xét mặc định
 * một sao là tốt hay xấu"). Có sao 'can' thì thêm `khiCan`; mọi sao đều
 * 'thuan' thì thêm `khiThuan`; còn lại chỉ nói nét chung.
 */
const BO_PHU_TINH: { ma: string; ten: string; sao: string[]; net: string; khiThuan?: string; khiCan?: string }[] = [
  {
    ma: 'HINH_TUONG_AN',
    ten: 'Hình Tướng Ấn',
    sao: ['Thiên Hình', 'Thiên Tướng', 'Quốc Ấn'],
    net: 'bộ của kỷ luật và thẩm quyền',
    khiThuan: 'các sao đều đứng chỗ dùng được, nên hợp việc có quy tắc rõ và được giao quyền',
    khiCan: 'có sao trong bộ đang ở thế khó, nên quyền dễ đi kèm va chạm và phải giữ đúng quy tắc mới dùng được',
  },
  {
    ma: 'KHOI_VIET',
    ten: 'Khôi Việt',
    sao: ['Thiên Khôi', 'Thiên Việt'],
    net: 'bộ của người đỡ đầu: cơ hội hay đến qua một người đứng cao hơn, không đến từ việc tự xoay',
    khiCan: 'có sao trong bộ đang ở thế khó, nên sự nâng đỡ ấy tới chậm hoặc kèm điều kiện',
  },
  {
    ma: 'XUONG_KHUC',
    ten: 'Xương Khúc',
    sao: ['Văn Xương', 'Văn Khúc'],
    net: 'bộ của chữ nghĩa và diễn đạt: mạnh ở việc phải trình bày',
    khiCan: 'có sao trong bộ đang ở thế khó, nên dễ sa vào cầu toàn câu chữ hoặc lấn cấn chuyện giấy tờ',
  },
  {
    ma: 'TA_HUU',
    ten: 'Tả Hữu',
    sao: ['Tả Phù', 'Hữu Bật'],
    net: 'bộ của người phụ tá: việc chạy được nhờ có người bên cạnh',
    khiCan: 'có sao trong bộ đang ở thế khó, nên người giúp có đó mà không phải lúc nào cũng đúng lúc',
  },
  {
    ma: 'SONG_LOC',
    ten: 'Song Lộc',
    sao: ['Lộc Tồn', 'Hóa Lộc'],
    net: 'hai nguồn lộc cùng tụ: nguồn lực đến từ hai đường khác nhau',
    khiCan: 'có Không Kiếp hoặc Hóa Kỵ chạm vào chỗ lộc đóng, nên lộc đến rồi khó giữ',
  },
  {
    ma: 'KHOC_HU',
    ten: 'Khốc Hư',
    sao: ['Thiên Khốc', 'Thiên Hư'],
    net: 'bộ của nỗi trống: hay thấy thiếu ngay cả lúc đủ',
    khiThuan: 'hai sao đứng chỗ đắc, nên nỗi trống ấy thành động lực nhiều hơn thành gánh',
    khiCan: 'có sao trong bộ đang ở thế khó, nên nỗi trống ấy dễ thành gánh nặng trong lòng',
  },
  {
    ma: 'KHONG_KIEP',
    ten: 'Không Kiếp',
    sao: ['Địa Không', 'Địa Kiếp'],
    net: 'bộ của nghĩ khác và làm lại từ đầu',
    khiCan: 'có sao trong bộ đang ở thế khó, nên thứ dựng lên dễ tan, chịu được thì lần sau dựng nhanh hơn',
  },
  {
    ma: 'KINH_DA',
    ten: 'Kình Đà',
    sao: ['Kình Dương', 'Đà La'],
    net: 'hai sát tinh cùng hội: dám va chạm và chịu được va chạm',
    khiCan: 'có sao trong bộ đang ở thế khó, nên việc hay bị cản và bị kéo dài',
  },
  {
    ma: 'HOA_LINH',
    ten: 'Hoả Linh',
    sao: ['Hỏa Tinh', 'Linh Tinh'],
    net: 'bộ của nóng và gấp: phản ứng nhanh hơn người',
    khiCan: 'có sao trong bộ đang ở thế khó, nên cũng hay phải sửa lại cái vừa làm',
  },
  {
    ma: 'DAO_HONG',
    ten: 'Đào Hồng',
    sao: ['Đào Hoa', 'Hồng Loan'],
    net: 'bộ của duyên và sức hút: dễ được để ý',
    khiCan: 'có sao trong bộ đang ở thế khó, nên cũng dễ vướng vào chuyện không định vướng',
  },
  {
    ma: 'LONG_PHUONG',
    ten: 'Long Phượng',
    sao: ['Long Trì', 'Phượng Các'],
    net: 'bộ của tài khéo và thẩm mỹ: việc có hình có nét thì làm tốt',
    khiCan: 'có sao trong bộ đang ở thế khó, nên tài khéo ấy khó được dùng đúng chỗ',
  },
];

/** Chiều gộp của một bộ: có sao 'can' là 'can', mọi sao 'thuan' là 'thuan' */
function chieuBo(pv: PhamVi, ten: string[]): Chieu {
  const ds = ten.map((t) => {
    const c = pv.sao.get(t)!;
    const s = c.sao.find((x) => x.ten === t)!;
    return chieuSao(pv.laSo, c, s).chieu;
  });
  if (ds.includes('can')) return 'can';
  if (ds.every((x) => x === 'thuan')) return 'thuan';
  return 'hai-mat';
}

/** Song Lộc: chỉ nói mặt khó giữ khi Không Kiếp hay Hóa Kỵ chạm vào chỗ lộc đóng */
function songLocBiPha(pv: PhamVi): boolean {
  return ['Lộc Tồn', 'Hóa Lộc'].some((t) => {
    const c = pv.sao.get(t)!;
    const doi = pv.laSo.cungs[tamPhuongTuChinh(c.chiIndex).xungChieu];
    const ts = new Set(c.sao.map((x) => x.ten));
    // Kỵ tự thành tốt (gặp Nhật Nguyệt ở Sửu Mùi, Thanh Long…) không phá lộc (CELES-72)
    const kyPha = (cc: typeof c) => cc.sao.some((x) => x.ten === 'Hóa Kỵ' && chieuSao(pv.laSo, cc, x).chieu !== 'thuan');
    return ts.has('Địa Không') || ts.has('Địa Kiếp') || kyPha(c) || kyPha(doi);
  });
}

function boPhuTinh(pv: PhamVi): CachCuc[] {
  const ra: CachCuc[] = [];
  for (const b of BO_PHU_TINH) {
    if (!duCa(pv, b.sao)) continue;
    const chieu = b.ma === 'SONG_LOC' ? (songLocBiPha(pv) ? 'can' : 'hai-mat') : chieuBo(pv, b.sao);
    const them = chieu === 'can' ? b.khiCan : chieu === 'thuan' ? b.khiThuan : undefined;
    ra.push({
      ma: b.ma,
      ten: b.ten,
      cung: pv.goc.tenCung,
      dieuKien: `${b.sao.join(' và ')} cùng hội về ${nhan(pv)}: ${viTri(pv, b.sao)}. Đây là ${b.net}.${them ? ` Ở lá số này, ${them}.` : ''}`,
      sao: b.sao,
      loai: 'phu',
    });
  }
  return ra;
}

/**
 * Vô chính diệu — cung gốc không có chính tinh nào đóng.
 *
 * Đây là cách cục duy nhất định nghĩa bằng sự VẮNG MẶT, và nó có luật đọc riêng
 * trong sách: nét của cung mượn từ cung xung chiếu, nên người mang nó thường
 * linh hoạt hơn nhưng cũng khó tự thấy mình là ai. Bộ vàng RAG đã có sẵn một
 * câu đo đúng chi tiết này ("Mệnh không có chính tinh thì đọc thế nào").
 *
 * Đọc CUNG GỐC chứ không đọc tam phương: vắng chính tinh ở cung mình mới là vô
 * chính diệu; tam phương gần như luôn có chính tinh ở đâu đó.
 */
function voChinhDieu(pv: PhamVi): CachCuc[] {
  const xet = xetVoChinhDieu(pv.laSo, pv.goc);
  if (!xet) return [];

  const doiDien = pv.bon.find((c) => c.chiIndex === (pv.goc.chiIndex + 6) % 12);
  const muon = xet.muon.map((s) => s.ten);
  /*
   * Vô chính diệu không mặc định tốt hay xấu (HS:763-764, HS:4255, VTL:2189):
   * đủ ba sao Không hội về, hoặc Thái Dương Thái Âm cùng sáng chiếu, thì cung
   * trống thành thế tốt; Không / Kiếp hãm đứng trơ thì bôn ba; còn lại đọc theo
   * chính tinh mượn.
   */
  const nhanXet =
    xet.chieu === 'thuan'
      ? xet.nhatNguyetSangChieu
        ? ' Thái Dương và Thái Âm cùng sáng chiếu về, nên cung trống mà vẫn được soi rõ: dễ mở lòng, dễ học từ người khác.'
        : ' Ba trong bốn thứ Địa Không, Thiên Không, Tuần, Triệt cùng hội về, sách xếp vào thế tốt của cung trống: đầu óc thoáng, ít bị ràng buộc bởi lối cũ.'
      : xet.chieu === 'can'
        ? ' Địa Không hoặc Địa Kiếp đứng hãm ngay trong cung, nên dễ bôn ba, thứ dựng lên khó giữ lâu.'
        : '';

  return [{
    ma: 'VO_CHINH_DIEU',
    ten: 'Vô chính diệu',
    cung: pv.goc.tenCung,
    dieuKien: `${nhan(pv)} không có chính tinh nào đóng${
      muon.length
        ? `, nên nét của nó mượn từ cung xung chiếu ${doiDien!.tenCung} (${doiDien!.chi}) — nơi có ${muon.join(', ')}`
        : ''
    }. Kiểu này thường cho sự linh hoạt, và dễ thấy mình khác đi tuỳ môi trường đang ở.${nhanXet}`,
    sao: muon,
    loai: 'chinh',
  }];
}

/**
 * Mã đầu đới kiếm — cung ở NGỌ, Kình Dương tọa thủ, Thiên Hình và Thiên Mã
 * hợp chiếu (Tử Vi hàm số 815).
 *
 * Sửa 16/10/2026. Bản trước chỉ cần Kình ở Ngọ bất kỳ đâu trong tam phương
 * cùng Thiên Mã, và ghi "Ngọ là chỗ Kình đắc địa", trái với chính `dosang.ts`
 * (Kình chỉ đắc ở tứ mộ). Sách đọc cách này hai mặt, theo chính tinh đi cùng:
 * Đồng, Âm gặp Kình ở Ngọ thì uy quyền, trấn giữ (HS 1662, 2016); Thất Sát
 * gặp Kình, Hình ở Ngọ thì sách xếp vào thế tai nạn, tù tội (HS 1857, 1890).
 * Kình ở Ngọ chỉ có ở tuổi Bính, Mậu, nên lời "nhất là tuổi Bính, Mậu" của sách
 * luôn đúng và không cần điều kiện riêng.
 *
 * Lịch sử bản đầu:
 * Bản đầu bắt Kình Dương ĐỒNG CUNG Thiên Mã, và đó là mã chết: quét 6.912 lá số
 * không ra lần nào. Kình Dương an theo Lộc Tồn (theo can năm), Thiên Mã an theo
 * tam hợp chi năm nên chỉ rơi vào Dần/Thân/Tỵ/Hợi — hai quỹ đạo không gặp nhau
 * trong engine này. Một luật không bao giờ phát ra là luật viết sai, không phải
 * luật hiếm.
 *
 */
function maDauDoiKiem(pv: PhamVi): CachCuc[] {
  if (pv.goc.chi !== 'Ngọ') return [];
  const ngay = (ten: string) => pv.goc.sao.some((s) => s.ten === ten);
  const cH = pv.sao.get('Thiên Hình');
  const cM = pv.sao.get('Thiên Mã');
  if (!ngay('Kình Dương') || !cH || !cM) return [];

  const mat = ngay('Thất Sát')
    ? 'Có Thất Sát cùng đóng nên mặt rủi ro nặng hơn: dễ gặp tai nạn, dễ va chạm với pháp luật. Gan dạ và sức mạnh là có thật, nhưng phải đặt an toàn và kỷ luật lên trước mới dùng được.'
    : ngay('Thiên Đồng') || ngay('Thái Âm')
      ? 'Có Thiên Đồng, Thái Âm đi cùng nên mặt thuận nổi hơn: có uy, hợp việc trấn giữ, gánh trách nhiệm lớn. Thiên Hình vẫn chiếu về, nên quyền luôn đi kèm kỷ luật, và nóng vội thì va chạm, thương tổn vẫn có thể đến.'
      : 'Cách này có hai mặt: uy và gan dạ đi cùng va chạm, thương tổn. Mặt nào nổi hơn tuỳ các sao gặp thêm ở hạn.';

  return [{
    ma: 'MA_DAU_DOI_KIEM',
    ten: 'Mã đầu đới kiếm',
    cung: pv.goc.tenCung,
    dieuKien: `Kình Dương đóng ngay ${nhan(pv)}, Thiên Hình ở ${cH.tenCung} (${cH.chi}) và Thiên Mã ở ${cM.tenCung} (${cM.chi}) cùng chiếu về. ${mat}`,
    sao: ['Kình Dương', 'Thiên Hình', 'Thiên Mã'],
    loai: 'phu',
  }];
}

/*
 * Hình Tù giáp Ấn — KHÔNG phát (gỡ 16/10/2026).
 *
 * Bản trước bắt Quốc Ấn bị Thiên Hình và Liêm Trinh kẹp, nhưng sách lấy "Ấn" là
 * Thiên Tướng: Tử Vi hàm số 815 và Bổ Túc ghi Thiên Tướng thủ Mệnh hay Quan, Kình
 * Dương và Liêm Trinh giáp hai bên. Điều kiện ấy không bao giờ xảy ra trên lá số:
 * Liêm Trinh = Tử Vi + 4, Thiên Tướng = 8 − Tử Vi, nên khoảng cách giữa hai sao
 * luôn chẵn và chúng không thể liền kề. Chìa khóa lại ghi Thiên Hình, Liêm Trinh
 * ở Mệnh. Sách không thống nhất và bản phổ biến nhất không lập được, nên cách này
 * vào sổ "chưa rõ" của đợt rà cách cục 16/10/2026. Không giữ tên trong danh sách
 * chặn: gốc lỗi là engine phát sai, đã gỡ ở nguồn (chủ dự án 19/11/2026, CELES-90).
 */

// ---------------------------------------------------------------- theo lớp hạn

/**
 * Cách cục chỉ có nghĩa khi đang nói về một quãng thời gian.
 *
 * KHÔNG phát Tang Tuế Điếu hay Thiên Mã gặp Tuế Phá ở đây (CEL-085 gỡ 05/10/2026;
 * gộp main 18/11 giữ việc gỡ, chuyên gia soát sách). Hai lý do:
 * 1. Vòng Thái Tuế trong `pv` là vòng của năm SINH, không nói gì về năm đang xem.
 *    Lá Canh Thìn 2000 có Thái Tuế gốc ở Thìn, lưu Thái Tuế 2026 ở Ngọ, vậy mà bài
 *    2026 từng có cả một mục dựng trên vòng năm 2000, đổi sang 2027 vẫn y nguyên.
 * 2. Tang Môn, Tuế Phá, Điếu Khách luôn đứng chung tam hợp, Thiên Mã luôn nằm
 *    trong tam hợp đó ("ba vị trí Tuế Phá, Tang Môn, Điếu Khách luôn luôn có Thiên
 *    Mã", Nghiệm lý 1974:246; toàn thư:1894). Hai "cách" này báo trên MỌI lá số và
 *    không sách nào gọi là cách. Nghĩa cả đời của vòng gốc là THẾ ĐỨNG của cung
 *    (`netThaiTueGoc` trong quick-read-noi-dung.ts).
 * Muốn đọc vòng Thái Tuế theo năm thì dựng ở lớp dữ kiện hạn từ vòng lưu (cung hạn
 * trùng cung xung Lưu Thái Tuế), không dựng ở đây. Không giữ tên trong danh sách chặn:
 * đọc Tang Tuế Điếu theo vòng LƯU là cách đọc năm hợp lệ, chặn theo tên là chặn cả cách
 * đúng (chủ dự án 19/11/2026, CELES-90). Canh "không dựng từ vòng gốc": test-lop-du-kien.ts.
 *
 * Tuần/Triệt án ngữ thì vẫn giữ: an theo năm sinh, đóng cố định trên lá gốc, câu
 * điều kiện nói về nhịp lộ ra của một cung, không khẳng định gì về năm đang xem.
 */
function theoHan(pv: PhamVi): CachCuc[] {
  const ra: CachCuc[] = [];

  if (pv.goc.coTuan || pv.goc.coTriet) {
    const ten = [pv.goc.coTuan ? 'Tuần' : null, pv.goc.coTriet ? 'Triệt' : null]
      .filter(Boolean)
      .join(' và ');
    const tt = chieuTuanTriet(pv.laSo, pv.goc);
    const yTT =
      tt?.ly === 'tat-ach'
        ? 'Ở cung này nó là điều lành: bệnh nặng, tai nạn lớn được giảm nhẹ. Không có nghĩa là không bao giờ ốm, và giảm tới đâu còn tuỳ cả lá số.'
        : tt?.ly === 'giai'
        ? 'Ở đây nó giải bớt phần khó của các sao đang ở thế khó, nên chuyện của cung này nhẹ hơn mức các sao ấy báo.'
        : tt?.ly === 'be'
          ? 'Ở đây nó bẻ bớt phần tốt của các sao đang thuận, nên nét của cung này khó hiện ra đúng lúc cần, thường phải qua một quãng mới lộ.'
          : tt?.ly === 'chan'
            ? 'Cung không có chính tinh mà sẵn có sao xấu, nên nó chắn luôn điều tốt từ ngoài tới, cái đang có cũng khó phát huy. Đây là chỗ nên đi chậm và chắc.'
            : 'Ở đây nó vừa làm dịu phần khó vừa bẻ bớt phần tốt, nên cung này đi chậm mà ít va.';
    ra.push({
      ma: 'TUAN_TRIET_AN_NGU',
      ten: `${ten} án ngữ`,
      cung: pv.goc.tenCung,
      dieuKien: `${ten} đóng ngay tại ${nhan(pv)}. ${yTT}`,
      sao: [pv.goc.coTuan ? 'Tuần' : '', pv.goc.coTriet ? 'Triệt' : ''].filter(Boolean),
      loai: 'han',
    });
  }

  return ra;
}

// ---------------------------------------------------------------- đầu vào chung

/** Trần số cách cục trả về. Nhiều hơn thì prompt loãng và model mất chỗ để chọn. */
const TRAN = 8;

const THU_TU: Record<CachCuc['loai'], number> = { chinh: 0, phu: 1, han: 2 };

/**
 * Nhận diện cách cục trên một lá số.
 *
 * Luôn xét cung Mệnh — đó là nền của mọi câu trả lời. Có `cungTrongTam` và nó
 * khác Mệnh thì xét thêm cung ấy, vì câu hỏi đang nhìn vào đó.
 *
 * Cắt ở 8 và xếp bộ chính tinh lên trước: khi phải bỏ bớt thì bỏ cái ít nói
 * nhất, chứ không bỏ ngẫu nhiên theo thứ tự quét.
 */
export function nhanDangCachCuc(laSo: LaSo, cungTrongTam?: string): CachCuc[] {
  const menh = laSo.cungs[laSo.menhIndex];
  const goc: Cung[] = [menh];

  if (cungTrongTam && cungTrongTam !== menh.tenCung) {
    const c = laSo.cungs.find((x) => x.tenCung === cungTrongTam);
    if (c) goc.push(c);
  }

  const ra: CachCuc[] = [];
  const daCo = new Set<string>();

  for (const g of goc) {
    const pv = dungPhamVi(laSo, g);
    const tim = [
      ...boChinhTinh(pv),
      ...cuNhat(pv),
      ...toaDungCho(pv),
      ...voChinhDieu(pv),
      ...nhatNguyet(pv),
      ...boPhuTinh(pv),
      ...maDauDoiKiem(pv),
      ...theoHan(pv),
    ];
    for (const cc of tim) {
      /*
       * Bỏ trùng theo MÃ, không theo (mã + cung).
       *
       * Mệnh, Tài Bạch và Quan Lộc là một tam hợp, nên tam phương tứ chính của
       * Mệnh và của Quan Lộc dùng chung BA trên BỐN cung. Xét cả hai cho ra gần
       * như hai bản sao của cùng một luận điểm.
       *
       * Đo được hậu quả của bản trước: Tả Hữu có mặt ở 77% lá số mà KHÔNG lần
       * nào lọt vào kết quả cuối — các bản sao chiếm hết trần 8, và `slice` cắt
       * theo thứ tự quét nên lần nào cũng cắt đúng những mục đứng cuối bảng.
       */
      if (daCo.has(cc.ma)) continue;
      daCo.add(cc.ma);
      ra.push(cc);
    }
  }

  /*
   * Cắt ở trần, nhưng GIỮ CHỖ cho nhóm 'han'.
   *
   * Xếp theo loại rồi `slice` trần trụi thì nhóm 'han' luôn nằm cuối và luôn
   * bị cắt đầu tiên — nghĩa là lá số nào nhiều cách cục bản mệnh thì Tuần/Triệt
   * án ngữ không bao giờ tới được model, kể cả khi câu hỏi đang hỏi
   * đúng về vận hạn. Đó là cùng một lỗi vừa sửa ở Tả Hữu, chỉ đổi chỗ.
   */
  const chinhPhu = ra.filter((c) => c.loai !== 'han');
  const han = ra.filter((c) => c.loai === 'han');
  const choHan = Math.min(han.length, 2);

  return [
    ...chinhPhu.sort((a, b) => THU_TU[a.loai] - THU_TU[b.loai]).slice(0, TRAN - choHan),
    ...han.slice(0, choHan),
  ];
}

/** Mọi tên cách cục engine có thể phát ra — validator dùng để bắt tên bịa */
export const TEN_CACH_CUC: string[] = [
  ...BO_CHINH_TINH.map((b) => b.ten),
  'Cự Nhật',
  ...TOA_DUNG_CHO.map((c) => c.ten),
  'Vô chính diệu',
  'Nhật Nguyệt tịnh minh',
  'Nhật Nguyệt hãm',
  ...BO_PHU_TINH.map((b) => b.ten),
  'Mã đầu đới kiếm',
  'Tuần án ngữ',
  'Triệt án ngữ',
  'Tuần và Triệt án ngữ',
];
