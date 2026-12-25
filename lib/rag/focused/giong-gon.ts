/**
 * CELES-99 — lời dặn GỌN cho ô Hỏi Celes. Chỉ chạy khi cờ `CELES_CHAT_GON=1`, chỉ tiếng Việt.
 *
 * Chủ dự án quyết 21/11/2026: tên cung, tên sao, thuật ngữ giữ nguyên như trong sách; KHÔNG thêm
 * luật hay khuôn nào. Tệp này CHỈ GỠ chữ khỏi bộ chuẩn ngôn ngữ mà ô chat đang nạp:
 *   - thôi nạp khối bắt kê đủ bộ sao, bảng "viết thay vào đó", bốn câu mở mẫu của "mức chắc chắn",
 *     bảng chữ cấm 23 cặp cùng câu "mỗi câu phải nói được việc nhìn thấy được" đi liền nó;
 *   - bỏ dòng bắt dịch thuật ngữ, bảng đổi tên 12 cung, "ý nghĩa trước, thuật ngữ sau",
 *     "nói cả cái được lẫn cái giá";
 *   - hai khối "xét bộ sao" rút còn một khối ngắn: dặn CÂN bộ sao trước khi chốt, không bắt NÓI RA.
 * Cờ tắt thì lời dặn mặc định giữ nguyên từng byte. Các bài kiểm nằm ở `scripts/test-focused.ts`.
 *
 * Thấy một câu trả lời dở thì ĐỪNG thêm luật vào đây để vá. Các lần sửa trước đều cộng luật, và
 * lời dặn ô chat phình tới khoảng 2.950 từ, trong khi dữ kiện lá số chỉ khoảng 680 từ
 * (docs/bai-hoc/NHAT-KY.md, CELES-99). Trần số từ nằm ở bài kiểm; nâng trần phải kèm phép đo A/B.
 */
import { KHOI_CHUAN } from '../chuan-ngon-ngu';
import { NHAN_DO_SANG } from '@/lib/tuvi/dosang';

/** Khối ô chat gọn không nạp. Sáu khối đầu: ô chat mặc định cũng đã bỏ (`GIONG_CHAT`, prompt.ts). */
export const KHOI_BO_GON: readonly string[] = [
  'quy-tac-luan-giai-chung',
  'neu-ten-cach-cuc',
  'noi-bang-ten-du-kien',
  'nen-hay-khong-nen',
  'cau-canh',
  'mot-ten-sao-moi-cau',
  // CELES-99:
  'khong-luan-tu-mot-sao', // bắt kê đủ cung + chính tinh + phụ tinh + Tứ Hóa + Tuần/Triệt…: thay bằng XET_BO_SAO_GON
  'viet-thay-vao-do', // "miếu viên → ở mức mạnh"…: model chế chữ thay thuật ngữ
  'muc-chac-chan', // bốn câu mở sẵn: model chép nguyên
  // Chủ dự án quyết 21/11 (a), trước khi đo:
  'bang-chu-truu-tuong', // 23 cặp "cấm chữ này, đi hướng kia": vẫn là lệnh dịch chữ ra hành vi
  'bang-tren-khong-day-du', // "mỗi câu phải nói được việc NHÌN THẤY ĐƯỢC": đi liền bảng trên, mất chỗ dựa
];

/**
 * Thay cho 'khong-luan-tu-mot-sao' và 'xet-bo-sao-truoc-khi-chot'. Câu nào cũng lấy lại từ hai khối
 * đó và 'muc-chac-chan', không thêm ý mới: giữ phần bắt CÂN, bỏ phần bắt NÓI RA.
 */
export const XET_BO_SAO_GON = `XÉT BỘ SAO TRƯỚC KHI CHỐT.
Không sao nào tự nó tốt hay xấu. Một ý chỉ chốt được sau khi xem sao ấy sáng hay hãm, đi cùng những sao nào trong cung và ở tam phương, có Tuần/Triệt hay Tứ Hóa nào chạm vào. Sao ở cung đối diện đỡ hay cản tuỳ bộ sao của chính nó. Thuận và nghịch cùng mạnh thì nói cả hai; không có thì đừng dựng một mặt trái cho đủ khuôn. "Sao X nên bạn là người Y" là thứ bị cấm, trừ khi người hỏi hỏi thẳng về chính sao đó.`;

const TEN_12_CUNG = [
  'Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Điền Trạch', 'Quan Lộc', 'Nô Bộc',
  'Thiên Di', 'Tật Ách', 'Tài Bạch', 'Tử Tức', 'Phu Thê', 'Huynh Đệ',
];

/** Dòng gỡ khỏi một khối, theo ĐẦU dòng. Mỗi đầu dòng phải khớp đúng một dòng (bài kiểm canh). */
export const DONG_BO_GON: Readonly<Record<string, readonly string[]>> = {
  'cach-viet-nhip': [
    '- Nói ý nghĩa trước, thuật ngữ sau.',
    '- Ưu tiên động từ và tình huống đời sống:',
    '- Nói cả cái được lẫn cái giá phải trả.',
  ],
  'cum-tu-phai-tranh': [
    '- Chữ chuyên môn bê thẳng từ sách ra:',
    '- TÊN CUNG, ở mọi dạng.',
    ...TEN_12_CUNG.map((c) => `    ${c} -> `),
  ],
};

/**
 * Câu mẫu dịch tên cung thì mẫu ấy dạy lại đúng điều vừa gỡ: đổi về tên cung. Câu coi "dịch tên sao
 * sang hành vi" là việc mặc định cũng là lệnh dịch (quyết định 2a): gỡ câu, giữ phần còn lại của khối.
 */
export const THAY_GON: Readonly<Record<string, readonly (readonly [string, string])[]>> = {
  'cam-tieng-long': [['rơi đúng vào phần bạn đời', 'rơi đúng vào cung Phu Thê']],
  'chu-hinh-dung-duoc': [['Dịch tên sao sang hành vi là chưa đủ, vì hành vi vẫn có thể viết bằng chữ trừu tượng. ', '']],
};

export function boDong(van: string, dauDong: readonly string[]): string {
  if (!dauDong.length) return van;
  return van
    .split('\n')
    .filter((d) => !dauDong.some((p) => d.startsWith(p)))
    .join('\n');
}

/** Thay khi `cu` có ĐÚNG một lần; không thì trả nguyên. Không ném lỗi, không diễn giải `$`. */
export function thayMotLan(s: string, cu: string, moi: string): string {
  const i = s.indexOf(cu);
  if (!cu || i === -1 || s.indexOf(cu, i + 1) !== -1) return s;
  return s.slice(0, i) + moi + s.slice(i + cu.length);
}

/** Chuẩn ngôn ngữ của ô chat gọn — cùng thứ tự khối với `KHOI_CHUAN`. */
export const CHUAN_NGON_NGU_GON = KHOI_CHUAN.filter((k) => !KHOI_BO_GON.includes(k.ten))
  .map((k) => {
    if (k.ten === 'xet-bo-sao-truoc-khi-chot') return XET_BO_SAO_GON;
    let van = boDong(k.van, DONG_BO_GON[k.ten] ?? []);
    for (const [cu, moi] of THAY_GON[k.ten] ?? []) van = thayMotLan(van, cu, moi);
    return van;
  })
  .join('\n\n');

/** Chú giải ký hiệu độ sáng, dựng từ bảng của engine để khớp mệnh bàn người dùng đang xem. */
export const CHU_GIAI_DO_SANG = `Ký hiệu trong ngoặc sau tên sao: ${Object.entries(NHAN_DO_SANG)
  .map(([k, v]) => `${k} ${v.ten}`)
  .join(', ')}.`;

const DAU_KHOI_DU_KIEN = 'DỮ KIỆN LÁ SỐ';

/** Chèn chú giải ngay sau dòng tiêu đề khối dữ kiện; không thấy tiêu đề thì đặt lên đầu. */
export function chenChuGiai(khoi: string): string {
  const dong = khoi.split('\n');
  const i = dong.findIndex((d) => d.startsWith(DAU_KHOI_DU_KIEN));
  if (i === -1) return `${CHU_GIAI_DO_SANG}\n${khoi}`;
  dong.splice(i + 1, 0, CHU_GIAI_DO_SANG);
  return dong.join('\n');
}
