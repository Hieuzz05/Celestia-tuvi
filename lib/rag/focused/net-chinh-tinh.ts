/**
 * Nét người và loại việc hợp của 14 chính tinh, tách theo lúc sáng và lúc hãm (CELES-102).
 *
 * Vì sao không dùng bảng Quick Read (`lib/tuvi/quick-read-noi-dung.ts`): bảng đó có một cột mạnh
 * và một cột khó cho mỗi sao, không phân biệt sáng hãm. Thái Dương hãm mà vẫn được tả như lúc
 * sáng là tả sai người.
 *
 * Mỗi sao kèm dòng sách (`nguon`); `scripts/test-quang-doc.ts` so nguyên văn. Sách viết nặng lời
 * ("gian hiểm", "hung bạo") thì ở đây viết thành nét mà chính người đó tự nhận ra, KHÔNG bỏ nét
 * khó đi: bỏ thì bài nào cũng thành bài khen.
 */

const TU_VI_HAM_SO = 'Tử Vi hàm số - Nguyễn Phát Lộc.md';
const TU_VI_KHAO_LUAN = 'Tử Vi khảo luận.md';

export interface NetSao {
  /** Miếu, vượng, đắc */
  sang: string;
  /** Nét khó có cả khi sao sáng; thiếu = sách không nêu */
  sangKho?: string;
  /** Hãm (Tử Vi, Thiên Phủ không có chỗ hãm: đây là lúc bình hoà hay bị phá) */
  ham: string;
  viec: string;
  /** Việc hợp khi hãm; thiếu = vẫn là `viec`, chỉ lên chậm và vất hơn */
  viecHam?: string;
  nguon: { sach: string; dong: number; chu: string }[];
}

const hs = (dong: number, ...chu: string[]) => chu.map((c) => ({ sach: TU_VI_HAM_SO, dong, chu: c }));
const kl = (dong: number, ...chu: string[]) => chu.map((c) => ({ sach: TU_VI_KHAO_LUAN, dong, chu: c }));

export const NET_CHINH_TINH: Record<string, NetSao> = {
  'Tử Vi': {
    sang: 'điềm đạm, nghiêm túc, biết đứng ra lo việc chung và sắp xếp người',
    sangKho: 'quen tự quyết, có lúc liều',
    ham: 'hiền, tử tế, nhưng ít khi đứng ra dẫn dắt',
    viec: 'quản lý, điều hành, tổ chức người và việc',
    nguon: [...hs(2248, 'Nghiêm cẩn'), ...hs(2253, 'Hay liều lĩnh', 'Nhân hậu'), ...hs(2254, 'Tài lãnh đạo, thuật dụng người', 'Tài tổ chức')],
  },
  'Thiên Phủ': {
    sang: 'khoan hoà, đàng hoàng, nhiều cách gỡ việc khó',
    ham: 'bướng, tiêu rộng tay, hay tính chuyện viển vông',
    viec: 'giữ và quản tiền của, quản lý, hành chính',
    nguon: [...hs(2136, 'Khoan hòa, nhân hậu'), ...hs(2137, 'Có nhiều mưu cơ để giải quyết công việc khó khăn', 'Tính bướng bỉnh'), ...hs(2138, 'viễn vông'), ...hs(2143, 'thịnh về tiền bạc')],
  },
  'Vũ Khúc': {
    sang: 'quả quyết, thẳng, chí lớn, có đầu óc làm ăn',
    sangKho: 'hiếu thắng, hay thấy mình lẻ loi',
    ham: 'cứng đầu, chặt tay với tiền, hay thấy mình lẻ loi',
    viec: 'tài chính, buôn bán, kinh doanh',
    nguon: [...hs(2363, 'Có óc kinh doanh, có tài buôn bán'), ...hs(2364, 'Hiếu thắng'), ...hs(2369, 'Hà tiện', 'Ương ngạnh'), ...hs(2381, 'vẫn cảm thấy lẻ loi'), ...kl(1217, 'óc kinh doanh')],
  },
  'Thiên Đồng': {
    sang: 'ôn hoà, tốt bụng, hay giúp người nên cũng hay được người giúp',
    sangKho: 'hay đổi ý, khó quyết, làm nửa chừng rồi chán',
    ham: 'thiếu kiên nhẫn, dễ buông xuôi, nghe người khác nói là lung lay',
    viec: 'việc ổn định, hành chính, dạy học',
    nguon: [...hs(1997, 'Ôn hòa, đức hạnh'), ...hs(1998, 'Hay thay đổi'), ...hs(2000, 'Không bền chí'), ...hs(2006, 'thiếu kiên nhẫn, không lập trường'), ...kl(2341, 'Làm công chức, giáo sư')],
  },
  'Thiên Lương': {
    sang: 'nhân hậu, mềm mỏng, khiêm nhường, nhìn việc tinh',
    ham: 'vẫn hiền và nhân hậu, nhưng hay đổi hướng, làm khó bền, dễ nhầm trong việc',
    viec: 'dạy học, y dược, nghiên cứu, tham mưu',
    viecHam: 'dạy học, y dược, nhưng dễ phải đổi nghề',
    nguon: [...hs(2063, 'sự nhân hậu, lòng từ thiện'), ...hs(2065, 'tinh tế trong trực giác'), ...hs(2067, 'Không bền chí'), ...hs(2074, 'giỏi về khoa sư phạm'), ...hs(2075, 'bác sĩ, dược sĩ'), ...hs(2076, 'hay đổi nghề')],
  },
  'Thiên Tướng': {
    sang: 'ngay thẳng, gan, thấy chuyện bất công là không nhịn',
    sangKho: 'ưa hình thức, thích được tiếng',
    ham: 'liều, bướng, ít lo xa nên hay thấy chưa đạt ý',
    viec: 'việc có uy và có quyền: quản lý, hành chính, quân đội, công an',
    nguon: [...hs(2178, 'Ngay thẳng, thành thật'), ...hs(2179, 'thấy việc bất công không nhịn được'), ...hs(2183, 'háo danh'), ...hs(2184, 'Không biết lo xa'), ...hs(2189, 'Thiên Tướng là quyền tinh và dũng tinh')],
  },
  'Thái Dương': {
    sang: 'thẳng, rộng lòng, thích chuyện đạo lý',
    sangKho: 'hơi nóng, thích nắm quyền',
    ham: 'tốt bụng nhưng hay gàn, làm lâu thì chán',
    viec: 'việc quản lý hoặc làm cho nhà nước, chỗ có chức có quyền',
    nguon: [...hs(1732, 'Thẳng thắn, cương trực'), ...hs(1734, 'Hơi nóng nảy, háo quyền', 'thích triết, đạo lý'), ...hs(1735, 'Nhân hậu, từ thiện', 'Ương gàn', 'không bền chí, chóng chán'), ...hs(1742, 'Thái Dương đóng ở cung Quan là tốt nhất')],
  },
  'Thái Âm': {
    sang: 'dịu, tốt bụng, có khiếu văn chương, mỹ thuật',
    sangKho: 'sống theo cảm xúc, hay mơ mộng',
    ham: 'nhạy cảm, hay nghĩ ngợi, thích đi đây đó, làm lâu thì chán',
    viec: 'văn chương, nghệ thuật, nhà đất, tiền bạc',
    viecHam: 'văn chương, nghệ thuật, du lịch',
    nguon: [...hs(1635, 'Tính nhu thuần, nhân hậu', 'năng khiếu văn chương, mỹ thuật'), ...hs(1638, 'mơ mộng'), ...hs(1640, 'Ưa chuộng thi văn, du lịch'), ...hs(1641, 'Đa sầu đa cảm', 'Không bền chí, chóng chán'), ...hs(1645, 'phú tinh'), ...hs(1646, 'Dồi dào tiền bạc, điền sản')],
  },
  'Cự Môn': {
    sang: 'nói có lý, nhìn vấn đề kỹ, giỏi thuyết phục',
    ham: 'hay vướng chuyện lời ăn tiếng nói, hay nghi, ít giao du, hay đổi ý',
    viec: 'luật, ngoại giao, dạy học, việc phải nói và tranh luận',
    viecHam: 'việc làm một mình, ít phải tranh cãi với người khác',
    nguon: [...hs(1266, 'khả năng phán xét tinh vi', 'Có tài hùng biện'), ...hs(1268, 'Về tư pháp, ngoại giao'), ...hs(1277, 'hay bị miệng tiếng, cãi vã'), ...hs(1278, 'Không thích giao thiệp, ít bạn bè', 'Hay thay đổi thất thường'), ...hs(1279, 'Đa nghi')],
  },
  'Tham Lang': {
    sang: 'ham hoạt động, giỏi tổ chức, có đầu óc làm ăn',
    sangKho: 'nóng vội, đầu hăng sau chán nên việc dễ dở dang',
    ham: 'muốn nhiều thứ cùng lúc, khó quyết, khó bền',
    viec: 'kinh doanh, tổ chức',
    viecHam: 'buôn bán, mỹ nghệ, nghề thủ công',
    nguon: [...hs(1539, 'Ưa hoạt động', 'Có óc kinh doanh, có tài tổ chức'), ...hs(1543, 'làm gì cũng muốn chóng xong'), ...hs(1545, 'nhiều dục vọng', 'Không quả quyết, không bền chí'), ...hs(1552, 'mỹ nghệ, thương mại, thủ công')],
  },
  'Thiên Cơ': {
    sang: 'nhanh trí, khéo xoay, khéo tay, tốt bụng',
    ham: 'vẫn khéo tay và nhiều mẹo, nhưng hay so đo, hay ghen',
    viec: 'nghiên cứu, kế hoạch, tham mưu, việc cần khéo tay',
    viecHam: 'nghề thủ công, việc cần khéo tay',
    nguon: [...hs(1917, 'Nhân hậu, từ thiện', 'Có nhiều mưu trí'), ...hs(1918, 'biết quyền biến, tháo vát', 'Có hoa tay'), ...hs(1919, 'Thiên Cơ bảo đảm năng khiếu về thủ công'), ...hs(1920, 'Ghen tuông'), ...hs(1924, 'khả năng nghiên cứu'), ...hs(1925, 'sĩ quan tham mưu giỏi'), ...hs(1926, 'làm nghề thủ công')],
  },
  'Thất Sát': {
    sang: 'gan, cứng, xoay trở nhanh',
    sangKho: 'nóng, hiếu thắng',
    ham: 'nóng, dễ làm liều',
    viec: 'quân đội, công an, việc cần gan và quyết nhanh',
    nguon: [...hs(1828, 'Sự can đảm'), ...hs(1829, 'Tính cương nghị, nóng nảy', 'Hiếu thắng', 'có tài quyền biến'), ...hs(1831, 'làm càn, nóng nảy'), ...hs(1836, 'võ nghiệp')],
  },
  'Phá Quân': {
    sang: 'dám nghĩ dám làm, ham việc, thích đi xa',
    sangKho: 'hiếu thắng, thích được khen',
    ham: 'ương, dễ bùng, nhưng có đầu óc buôn bán và khéo tay',
    viec: 'việc phải đi, phải dám làm cái mới',
    viecHam: 'quân đội, buôn bán, kỹ nghệ, thủ công',
    nguon: [...hs(1444, 'Cương nghị, quả cảm', 'hiếu thắng, ưa nịnh hót'), ...hs(1445, 'Ham hoạt động, thích đi xa', 'Ương ngạnh'), ...hs(1446, 'bạo tính'), ...hs(1450, 'Có óc kinh doanh', 'Khéo tay', 'của quân nhân')],
  },
  'Liêm Trinh': {
    sang: 'ngay thẳng, nghiêm, gan và quyết',
    sangKho: 'nóng tính',
    ham: 'nóng, cứng đầu, hay hơn thua, nhưng có đầu óc buôn bán và khéo tay',
    viec: 'quản lý, việc cần cả chữ nghĩa lẫn bản lĩnh',
    viecHam: 'thủ công, kỹ nghệ, buôn bán',
    nguon: [...hs(1361, 'Sự ngay thẳng, chính trực', 'nghiêm nghị'), ...hs(1362, 'Can đảm, cương quyết'), ...hs(1364, 'nóng nảy', 'Ngoan cố, ương ngạnh'), ...hs(1365, 'Có óc kinh doanh', 'Khéo tay, giỏi về thủ công nghệ'), ...hs(1373, 'kiêm nhiếp cả văn võ')],
  },
};

/**
 * Nét đúng với trạng thái của sao trên lá số này. Tử Vi, Thiên Phủ không có chỗ hãm: nét xấu của
 * chúng ra khi bị Tuần Triệt hay Không Kiếp phá (HS 2255, 2137), riêng Tử Vi cả khi bình hoà.
 */
export function netCuaSao(ten: string, doSang?: string, biPha = false): { net: string; kho?: string; viec: string; viecCham: boolean } | null {
  const n = NET_CHINH_TINH[ten];
  if (!n) return null;
  const ham = doSang === 'H' || (ten === 'Tử Vi' && (doSang === 'B' || biPha)) || (ten === 'Thiên Phủ' && biPha);
  return ham
    ? { net: n.ham, viec: n.viecHam ?? n.viec, viecCham: doSang === 'H' && !n.viecHam }
    : { net: n.sang, kho: n.sangKho, viec: n.viec, viecCham: false };
}
