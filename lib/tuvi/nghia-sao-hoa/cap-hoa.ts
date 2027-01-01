/**
 * MỘT SAO MANG HAI HOÁ: hoá của vận mười năm có từ trước, hoá của năm vừa tới (CELES-127). Đây là chỗ năm đang hỏi khác
 * các năm trước rõ nhất, nên kể nối vào nhau thành MỘT chuyện, không kể thành hai chuyện rời.
 * Câu đứng sau "Năm 2027 Thái Âm mang thêm Hóa Lộc, nên …".
 *
 * Nguồn: T1 = Tứ Hoá Phái tập 1, TT2 = Tử Vi đẩu số tinh thành tập 2.
 */

import type { TenHoa } from '../tu-hoa-han';
import type { NhomChuyen } from './kieu';

interface CapHoa {
  nguon: string;
  /** Việc, tiền, học, nhà, hùn vốn, đi xa */
  viec: string;
  /** Chuyện với người, sức khoẻ, tinh thần */
  nguoi: string;
}

const NHOM_VIEC: NhomChuyen[] = ['viec', 'tien', 'hoc', 'nha', 'hun', 'di'];

export const CAP_HOA: Record<string, CapHoa> = {
  'Hóa Lộc>Hóa Quyền': { nguon: 'T1:7749', viec: 'bạn phải tự tay làm nhiều hơn mấy năm trước, mà cũng được nhiều hơn', nguoi: 'bạn chủ động hơn mấy năm trước và cũng bận hơn' },
  'Hóa Lộc>Hóa Khoa': { nguon: 'T1:7758', viec: 'ngoài phần lợi vẫn có từ mấy năm trước, bạn còn được tiếng tốt', nguoi: 'mọi chuyện còn nhẹ nhàng hơn mấy năm trước' },
  'Hóa Lộc>Hóa Kỵ': { nguon: 'TT2:153, TT2:668', viec: 'được rồi lại dễ mất, không giữ được như mấy năm trước', nguoi: 'không còn dễ chịu như mấy năm trước, hay sinh chuyện từ những điều nhỏ' },
  'Hóa Quyền>Hóa Lộc': { nguon: 'T1:7745', viec: 'phần bạn gánh từ mấy năm trước bắt đầu có cơ hội ra kết quả, ra tiền', nguoi: 'bạn đỡ phải một mình đứng ra lo như mấy năm trước' },
  'Hóa Quyền>Hóa Khoa': { nguon: 'T1:7759', viec: 'công sức từ mấy năm trước bắt đầu có người nhìn thấy', nguoi: 'mọi chuyện bớt căng hơn mấy năm trước' },
  'Hóa Quyền>Hóa Kỵ': { nguon: 'TT2:153, TT2:2531', viec: 'phần bạn đang gánh nặng hơn mấy năm trước, thường phải chịu thiệt một chút rồi mới được việc', nguoi: 'chỗ mấy năm trước ai cũng muốn quyết dễ thành cãi nhau' },
  'Hóa Khoa>Hóa Lộc': { nguon: 'T1:7746', viec: 'tiếng tốt có từ mấy năm trước bắt đầu đem lại lợi thật', nguoi: 'mọi chuyện còn dễ chịu hơn mấy năm trước' },
  'Hóa Khoa>Hóa Quyền': { nguon: 'T1:7755', viec: 'người ta đã tin bạn từ mấy năm trước thì bắt đầu giao phần lớn hơn cho bạn', nguoi: 'bạn có tiếng nói hơn mấy năm trước, chỉ cần đừng áp đặt' },
  'Hóa Khoa>Hóa Kỵ': { nguon: 'TT2:668', viec: 'dễ có tiếng ra tiếng vào vì giấy tờ hoặc lời đã hứa, nhưng gỡ được nhờ uy tín có từ mấy năm trước', nguoi: 'một lời hứa không giữ được cũng thành chuyện, dù mấy năm trước vẫn nhẹ nhàng' },
  'Hóa Kỵ>Hóa Lộc': { nguon: 'TT2:153, TT2:668', viec: 'chỗ bị kẹt từ mấy năm trước bắt đầu có cách ra', nguoi: 'chuyện mệt mỏi từ mấy năm trước bắt đầu có cách giải quyết' },
  'Hóa Kỵ>Hóa Quyền': { nguon: 'TT2:668', viec: 'chỗ bị kẹt từ mấy năm trước phải tự sức bạn gỡ, dễ lời qua tiếng lại', nguoi: 'chuyện mệt mỏi từ mấy năm trước phải do bạn đứng ra giải quyết, dễ lời qua tiếng lại' },
  'Hóa Kỵ>Hóa Khoa': { nguon: 'TT2:668; T1:7761', viec: 'chỗ bị kẹt từ mấy năm trước gỡ được dần, nhưng chưa xong ngay', nguoi: 'chuyện mệt mỏi từ mấy năm trước đỡ dần, nhưng chưa hết ngay' },
};

export function cauCapHoa(tren: TenHoa, duoi: TenHoa, nhom: NhomChuyen): string | null {
  return CAP_HOA[`${tren}>${duoi}`]?.[NHOM_VIEC.includes(nhom) ? 'viec' : 'nguoi'] ?? null;
}

/**
 * Sao vốn mang hoá trong lá số gốc, tới vận hay năm lại mang hoá khác (Tinh thành tập 2, dòng 668). Chỉ giữ những cặp sách
 * nói rõ; cặp nào không có thì không kể.
 */
const CAP_GOC: Record<string, (khi: string) => string> = {
  'Hóa Lộc>Hóa Kỵ': (khi) => `chỗ vốn dễ với bạn thì ${khi} lại dễ hao`,
  'Hóa Khoa>Hóa Kỵ': (khi) => `chỗ bạn vốn có tiếng tốt thì ${khi} lại dễ bị hiểu lầm, nói không hay`,
  'Hóa Kỵ>Hóa Lộc': (khi) => `chỗ vốn khó với bạn thì ${khi} dễ thở hơn`,
  'Hóa Kỵ>Hóa Khoa': (khi) => `chỗ vốn khó với bạn thì ${khi} dễ thở hơn`,
  'Hóa Kỵ>Hóa Quyền': (khi) => `chỗ vốn khó với bạn thì ${khi} càng dễ có người tranh giành, hơn thua`,
};

export const cauCapGoc = (goc: TenHoa, han: TenHoa, khi: string): string | null => CAP_GOC[`${goc}>${han}`]?.(khi) ?? null;
