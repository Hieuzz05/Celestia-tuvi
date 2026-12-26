/**
 * Câu nét của sao lưu và tứ hoá hạn cho phép cân vận hạn (CELES-102, bước c).
 *
 * Chiều (được / vướng / hai mặt) do `lib/tuvi/chieu-sao.ts` quyết theo thế đứng và sao đi cùng.
 * Tệp này chỉ đổi chiều đó thành một câu lời thường, theo ba luật:
 *
 *   1. Nói đúng mảng đang hỏi và đúng quãng đang xét ("năm 2026 công việc…", "mười năm này
 *      tiền bạc…"). Bản cũ ghi "phần này", "ở đây" và "năm nay" cho mọi câu, kể cả khi người
 *      dùng hỏi năm khác hay sao thuộc đại vận (đo 26/12/2026: 36.084 chỗ trên 7.200 ca).
 *   2. Lý do phải đọc ra từ chính lá số: có Tuần thì ghi Tuần, có Địa Kiếp thì ghi Địa Kiếp.
 *      Bản cũ ghi "Tuần hoặc Triệt", "Địa Không, Địa Kiếp", tức là đưa vào prompt cả tên sao
 *      không có trên lá số, và model nói theo tên đó.
 *   3. Sao hai mặt là MỘT câu nói đủ hai mặt, không tách thành hai mốc ở hai phía.
 *
 * Nghĩa của mặt "được" khi hung tinh đắc địa: TĐ:477 (hung tinh đắc địa lại hoá tốt), KL:1962
 * (Kình đắc địa quả quyết, mưu trí; Đà dù đắc vẫn dở dang), Tử Vi bổ túc 294 và Tử Vi đẩu số
 * toàn thư 2249 (Khốc Hư Tý Ngọ trước khó sau khá), HS:3737 và KL:1877 (Long Kỵ là gặp thời).
 * Tên sách chỉ nằm ở chú thích, không vào câu.
 */

import { tamPhuongTuChinh, type Cung, type LaSo } from '../tuvi/ansao';
import { phiaCuaChieu, saoGocCuaHoa, type KetQuaChieu, type LyDo } from '../tuvi/chieu-sao';

type Ngon = 'vi' | 'en';

/** `chu` đứng làm chủ ngữ của câu nét, `mang` đứng sau chữ "mảng" */
const MANG: Record<Ngon, Record<string, { chu: string; mang: string }>> = {
  vi: {
    'Mệnh': { chu: 'việc của bản thân bạn', mang: 'bản thân' },
    'Phụ Mẫu': { chu: 'chuyện với cha mẹ, người trên', mang: 'cha mẹ, người trên' },
    'Phúc Đức': { chu: 'đời sống tinh thần', mang: 'đời sống tinh thần' },
    'Điền Trạch': { chu: 'chuyện nhà cửa', mang: 'nhà cửa' },
    'Quan Lộc': { chu: 'công việc', mang: 'công việc' },
    'Nô Bộc': { chu: 'quan hệ bạn bè, đồng nghiệp', mang: 'bạn bè, đồng nghiệp' },
    'Thiên Di': { chu: 'việc đi lại, giao tiếp bên ngoài', mang: 'đi lại, giao tiếp bên ngoài' },
    'Tật Ách': { chu: 'sức khoẻ', mang: 'sức khoẻ' },
    'Tài Bạch': { chu: 'tiền bạc', mang: 'tiền bạc' },
    'Tử Tức': { chu: 'chuyện con cái', mang: 'con cái' },
    'Phu Thê': { chu: 'chuyện tình cảm', mang: 'tình cảm' },
    'Huynh Đệ': { chu: 'chuyện anh chị em', mang: 'anh chị em' },
  },
  en: {
    'Mệnh': { chu: 'your own affairs', mang: 'your own affairs' },
    'Phụ Mẫu': { chu: 'parents and elders', mang: 'parents and elders' },
    'Phúc Đức': { chu: 'your inner life', mang: 'your inner life' },
    'Điền Trạch': { chu: 'home and property', mang: 'home and property' },
    'Quan Lộc': { chu: 'work', mang: 'work' },
    'Nô Bộc': { chu: 'friends and colleagues', mang: 'friends and colleagues' },
    'Thiên Di': { chu: 'travel and dealings outside home', mang: 'travel and dealings outside home' },
    'Tật Ách': { chu: 'health', mang: 'health' },
    'Tài Bạch': { chu: 'money', mang: 'money' },
    'Tử Tức': { chu: 'children', mang: 'children' },
    'Phu Thê': { chu: 'love and partnership', mang: 'love and partnership' },
    'Huynh Đệ': { chu: 'siblings', mang: 'siblings' },
  },
};

/** Câu hỏi chung cả năm, cả tháng: sao nói về mọi việc, không riêng mảng của cung hạn */
const MANG_CHUNG: Record<Ngon, { chu: string }> = { vi: { chu: 'mọi việc' }, en: { chu: 'things overall' } };

/** Tên ngắn của mảng đời một cung giữ, đứng được sau "chuyện nổi nhất là" */
export const mangCuaCung = (tenCung: string, ngon: Ngon = 'vi'): string | undefined => MANG[ngon][tenCung]?.chu;

interface HaiMatChu {
  do: string;
  can: string;
}
interface NetSao extends HaiMatChu {
  /** Chiều quen của sao. Chiều thật khác chiều quen thì câu phải nói vì sao. */
  quen: 'do' | 'can';
  /** Câu riêng cho mảng mà câu chung nghe lệch ("đổi người" trong chuyện tình cảm…) */
  rieng?: Partial<Record<string, Partial<HaiMatChu>>>;
}

/**
 * Lưu Thái Tuế, Lưu Tang Môn, Lưu Bạch Hổ không có câu: đứng một mình chúng không định chiều
 * (`sao-vong`), chỉ vào bài khi hợp thành một luật tổ hợp.
 */
const NET: Record<Ngon, Record<string, NetSao>> = {
  vi: {
    'Lưu Lộc Tồn': {
      quen: 'do',
      do: 'có thêm chỗ dựa chắc, phần được đến đều chứ không nhờ may',
      can: 'có phần được nhưng khó giữ trọn',
      rieng: {
        'Tài Bạch': { do: 'có nguồn vào đều và giữ được', can: 'có khoản vào nhưng khó giữ' },
        'Phu Thê': { do: 'có sự gắn bó chắc hơn, ấm lên từ từ' },
        'Tật Ách': { do: 'đỡ hơn, mệt cũng mau lại sức', can: 'có lúc đỡ rồi lại hụt sức' },
      },
    },
    'Lưu Thiên Mã': {
      quen: 'do',
      do: 'chạy nhanh hơn, có đổi chỗ, đổi người hay đổi cách làm cũng thuận',
      can: 'phải chạy nhiều, đổi nhiều mà ít được việc',
      rieng: {
        'Tài Bạch': { do: 'khá lên nhờ đi lại, xoay xở nhanh', can: 'phải chạy nhiều mà khoản về ít' },
        'Phu Thê': { do: 'có dịp đi lại, gặp gỡ, đổi cách ở bên nhau', can: 'dễ phải xa nhau, đổi nhiều mà chưa yên' },
        'Tật Ách': { do: 'khá hơn khi đi lại, vận động đều', can: 'dễ xuống khi đi lại, chạy việc quá sức' },
        'Điền Trạch': { do: 'dễ có việc chuyển dời, sửa sang và làm được nhanh', can: 'dễ phải dời đổi mà chưa yên chỗ' },
        'Phúc Đức': { do: 'nhẹ ra khi được đi, được đổi không khí', can: 'khó yên, việc này chưa xong đã nghĩ việc khác' },
      },
    },
    'Lưu Kình Dương': {
      quen: 'can',
      do: 'hợp việc cần quả quyết, dám nhận phần khó',
      can: 'dễ gặp việc gấp, va chạm hoặc tranh giành, càng vội càng dễ va',
      rieng: {
        'Tài Bạch': { do: 'hợp với những khoản cần quyết nhanh và dứt khoát', can: 'dễ có khoản chi gấp hoặc tranh chấp, quyết vội là hụt' },
        'Phu Thê': { do: 'hợp nói thẳng một lần cho rõ', can: 'dễ nóng vội, lời qua tiếng lại, càng ép càng căng' },
        'Tật Ách': { do: 'chịu được việc nặng khi cần', can: 'dễ có chuyện đến gấp, va quệt lúc vội' },
        'Phúc Đức': { do: 'đủ cứng cỏi để dứt một việc dây dưa', can: 'dễ bồn chồn, nóng ruột' },
      },
    },
    'Lưu Đà La': {
      quen: 'can',
      do: 'chậm mà lì, kiên trì thì vẫn theo được việc khó',
      can: 'dễ chậm, dây dưa, khó dứt điểm',
      rieng: {
        'Tài Bạch': { do: 'chậm nhưng khoản nào chắc khoản đó', can: 'về chậm, khoản nợ hay khoản chờ dễ dây dưa' },
        'Tật Ách': { do: 'chịu bền được dù hồi chậm', can: 'dễ mệt dai, hồi chậm' },
        'Phúc Đức': { do: 'chịu đựng được, nghĩ kỹ rồi mới buông', can: 'dễ nghĩ dai một chuyện, khó buông' },
      },
    },
    'Lưu Thiên Khốc': {
      quen: 'can',
      do: 'trước khó sau khá hơn',
      can: 'dễ chạm chuyện cũ chưa xong và buồn vì nó',
      rieng: {
        'Tật Ách': { can: 'dễ xuống sức theo chuyện buồn' },
      },
    },
    'Lưu Thiên Hư': {
      quen: 'can',
      do: 'trước hụt sau khá hơn',
      can: 'dễ thấy hụt, trống, dù nhìn ngoài không thiếu gì',
      rieng: {
        'Tật Ách': { can: 'dễ thấy thiếu sức, làm chút đã mệt' },
        'Tài Bạch': { can: 'dễ hụt so với tính toán ban đầu' },
      },
    },
    'Hóa Lộc': {
      quen: 'do',
      do: 'có thêm cơ hội, việc suôn hơn và dễ có kết quả',
      can: 'có phần được nhưng dễ hao, khó giữ trọn',
      rieng: {
        'Tài Bạch': { do: 'có thêm nguồn vào, làm dễ ra tiền hơn', can: 'có khoản vào nhưng dễ hao, khó giữ' },
        'Phu Thê': { do: 'có thêm duyên gặp gỡ, nói chuyện dễ thuận hơn', can: 'có lúc ấm lên nhưng dễ nguội, khó giữ đều' },
        'Tật Ách': { do: 'đỡ hơn, việc nghỉ ngơi chăm sóc dễ suôn', can: 'đỡ được một lúc rồi dễ hao sức lại' },
        'Phúc Đức': { do: 'có thêm niềm vui, dễ thấy nhẹ lòng', can: 'vui đấy nhưng khó giữ lâu' },
        'Điền Trạch': { do: 'có thêm cơ hội, mua bán sửa sang dễ suôn hơn' },
      },
    },
    'Hóa Quyền': {
      quen: 'do',
      do: 'dễ nắm thế chủ động, lời nói có trọng lượng hơn',
      can: 'muốn quyết mà không nắm trọn quyền',
      rieng: {
        'Tài Bạch': { do: 'dễ nắm thế chủ động, tự quyết được nhiều hơn', can: 'muốn tự quyết mà chưa nắm trọn' },
        'Phu Thê': { can: 'dễ thành chuyện ai đúng ai sai, không ai chịu nhường' },
        'Tật Ách': { do: 'khá lên khi bạn chủ động giữ gìn', can: 'muốn nghỉ ngơi cho đều mà khó giữ được' },
        'Phúc Đức': { do: 'vững hơn, bạn làm chủ được mình', can: 'dễ căng khi bạn muốn mọi thứ theo ý mà không được' },
      },
    },
    'Hóa Khoa': {
      quen: 'do',
      do: 'dễ được ghi nhận, chỗ khó dễ tìm ra lời giải',
      can: 'khó được ghi nhận đúng mức, lời giải đến chậm',
      rieng: {
        'Tài Bạch': { do: 'đến nhờ uy tín, giấy tờ rõ ràng, chỗ kẹt dễ tìm ra cách gỡ', can: 'kẹt ở khâu giấy tờ, gỡ được nhưng chậm' },
        'Phu Thê': { do: 'dễ hiểu nhau hơn, điều khó nói tìm được cách nói', can: 'muốn hiểu nhau mà nói chưa tới' },
        'Điền Trạch': { do: 'giấy tờ rõ ràng hơn, chỗ kẹt dễ tìm ra cách gỡ', can: 'kẹt ở khâu giấy tờ, gỡ được nhưng chậm' },
        'Tật Ách': { do: 'dễ gặp đúng người, đúng cách để gỡ chỗ khó chịu', can: 'tìm được cách gỡ nhưng chậm' },
        'Phúc Đức': { do: 'sáng ra, dễ gặp người hiểu mình', can: 'muốn nghĩ cho thông mà còn vướng, lâu mới tìm ra lời giải' },
      },
    },
    'Hóa Kỵ': {
      quen: 'can',
      do: 'có chuyện rối nhưng gỡ đúng lúc lại thành được việc',
      can: 'dễ vướng: việc tắc giữa chừng, hiểu lầm hoặc phải gỡ rối',
      rieng: {
        'Tài Bạch': { do: 'có chỗ kẹt nhưng gỡ đúng lúc lại ra được tiền', can: 'dễ kẹt, vướng giấy tờ hoặc hiểu lầm quanh chuyện tiền' },
        'Phu Thê': { do: 'có hiểu lầm nhưng nói ra đúng lúc lại hiểu nhau hơn', can: 'dễ hiểu lầm, nói không hết ý, chuyện cũ bị khơi lại' },
        'Tật Ách': { do: 'có lúc trục trặc nhưng gặp đúng cách thì gỡ ra được', can: 'dễ có chỗ khó chịu dai dẳng, nghỉ ngơi không yên' },
        'Phúc Đức': { do: 'có điều lo nghĩ nhưng đúng lúc lại thông ra', can: 'dễ lo nghĩ, để bụng, khó thấy nhẹ lòng' },
        'Điền Trạch': { can: 'dễ vướng giấy tờ, việc tắc giữa chừng hoặc trong nhà hiểu lầm nhau' },
      },
    },
  },
  en: {
    'Lưu Lộc Tồn': { quen: 'do', do: 'steady backing, with gains that come evenly rather than by luck', can: 'gains arrive but are hard to keep whole' },
    'Lưu Thiên Mã': { quen: 'do', do: 'real momentum, where a change of place or of method comes quickly', can: 'plenty of running and changing, little that settles' },
    'Lưu Kình Dương': { quen: 'can', do: 'good for what needs nerve and a firm decision', can: 'urgent matters, friction or rivalry, and rushing makes it worse' },
    'Lưu Đà La': { quen: 'can', do: 'slow but dogged, so hard things can still be carried through', can: 'delays and loose ends that are hard to close' },
    'Lưu Thiên Khốc': { quen: 'can', do: 'harder at first, better later', can: 'unfinished old business comes up, and some sadness with it' },
    'Lưu Thiên Hư': { quen: 'can', do: 'short at first, better later', can: 'a hollow feeling even when nothing is actually missing' },
    'Hóa Lộc': { quen: 'do', do: 'an opening, where things go more smoothly and tend to pay off', can: 'gains come but leak away easily' },
    'Hóa Quyền': { quen: 'do', do: 'more say and more initiative in your hands', can: 'you want to decide but do not fully hold the reins' },
    'Hóa Khoa': { quen: 'do', do: 'recognition comes more easily, and hard problems find a way out', can: 'recognition falls short of the effort, and answers come late' },
    'Hóa Kỵ': { quen: 'can', do: 'a tangle that, met at the right moment, opens something up', can: 'snags, where things stall midway, get misread or need untangling' },
  },
};

/** Lý do chỉ nhắc lại chiều quen của sao: có lý do khác thì khỏi nói */
const LY_THUONG = new Set<LyDo>(['goc-tot', 'goc-xau', 'hoa-goc-sang', 'sat-ham', 'ky-goc-ham', 'ma-thuan', 'ky-triet']);
/** Lý do cho sao khó một mặt được thật, không chỉ nhẹ đi */
const LY_DUOC = new Set<LyDo>(['sat-dac', 'chi-huy', 'da-la-tu-sinh', 'ky-thanh-long', 'ky-nhat-nguyet-suu-mui']);
/** Lý do làm sao khó nhẹ đi */
const LY_NHE = new Set<LyDo>(['tuan-triet-giai', 'sat-bi-che', 'ky-khoa-quyen', 'ky-tu-mo', 'ky-goc-sang']);
/** Lý do làm sao khó nặng thêm */
const LY_NANG = new Set<LyDo>(['ky-van-khuc', 'ky-nhat-nguyet-ham', 'ky-triet-kiep']);

const SANG = new Set(['M', 'V', 'D']);

export interface VaoNetHan {
  laSo: LaSo;
  /** 'Lưu Kình Dương', 'Hóa Kỵ'… */
  ten: string;
  /** Sao nhận hoá; chỉ có ở tứ hoá hạn */
  sao?: string;
  /** Cung mà sao lưu / hoá đang đứng */
  chiIndex: number;
  kq: KetQuaChieu;
  /** Tên cung đang được hỏi */
  cungHoi: string;
  /** Hỏi chung cả quãng: câu nét nói "mọi việc" thay vì mảng của `cungHoi` */
  hoiChung?: boolean;
  /** 'năm 2026', 'mười năm này' */
  khi: string;
  ngonNgu: Ngon;
}

export interface NetHan {
  /** Với sao hai mặt đây chỉ là chiều quen, không được dùng để cộng hay xếp phía */
  huong: 'do' | 'can';
  y: string;
  /** Câu `y` bỏ phần chỉ chỗ đứng: ô chat đã nêu cung ngay ở tên dấu hiệu, in cả hai là lặp */
  yGon: string;
  haiMat?: true;
}

const noiTen = (ds: string[], ngon: Ngon) =>
  ds.length < 2 ? (ds[0] ?? '') : `${ds.slice(0, -1).join(', ')} ${ngon === 'vi' ? 'và' : 'and'} ${ds[ds.length - 1]}`;

/** Đọc lý do ra tên thật đang có trên lá số; không đọc được thì trả null, không đoán */
function lyRaChu(ly: LyDo, v: VaoNetHan): string | null {
  const cung: Cung = v.laSo.cungs[v.chiIndex];
  const vi = v.ngonNgu === 'vi';
  const co = (ds: string[]) => noiTen(ds.filter((t) => cung.sao.some((s) => s.ten === t)), v.ngonNgu);
  const tuanTriet = noiTen([cung.coTuan ? 'Tuần' : '', cung.coTriet ? 'Triệt' : ''].filter(Boolean), v.ngonNgu);
  const gap = (ten: string) => (ten ? (vi ? `gặp ${ten}` : `it meets ${ten}`) : null);
  /**
   * Hoá gốc phải gọi kèm sao mang nó ("Hóa Kỵ gốc (Liêm Trinh)"): cùng cung còn có hoá của hạn,
   * chỉ ghi "Hóa Kỵ gốc" là model dễ gán hoá gốc cho sao đang nhận hoá của năm.
   */
  const goc = (ten: string) => {
    if (!cung.sao.some((s) => s.ten === ten)) return '';
    const sao = saoGocCuaHoa(v.laSo, cung, ten)?.ten;
    const duoi = sao ? ` (${sao})` : '';
    return vi ? `${ten} gốc${duoi}` : `natal ${ten}${duoi}`;
  };

  switch (ly) {
    case 'loc-tuan-triet':
    case 'tuan-triet-giai':
    case 'tuan-triet-be':
    case 'triet-chan':
      return gap(tuanTriet);
    case 'ma-tuan':
    case 'ky-tuan':
      return gap('Tuần');
    case 'loc-gap-khong-kiep':
      return gap(co(['Địa Không', 'Địa Kiếp']));
    case 'theo-bo':
      return gap(co(['Kiếp Sát', 'Lưu Hà']));
    case 'loc-ky': {
      if (v.ten === 'Hóa Kỵ') {
        // Lộc Tồn đứng trước: "Hóa Lộc gốc (X) và Lộc Tồn" đọc lẫn thành một hoá gắn hai sao
        const loc = noiTen([goc('Lộc Tồn'), goc('Hóa Lộc')].filter(Boolean), v.ngonNgu);
        return loc ? (vi ? `kéo theo phần được của ${loc} cũng khó giữ` : `and the gains of ${loc} are hard to keep too`) : null;
      }
      const ky = goc('Hóa Kỵ');
      return ky ? (vi ? `đứng cùng ${ky}` : `it sits with ${ky}`) : null;
    }
    case 'hoa-goc-ham':
      return v.sao ? (vi ? `${v.sao} đứng chỗ hãm` : `${v.sao} stands weak`) : null;
    case 'ky-goc-ham':
      return v.sao ? (vi ? `${v.sao} mang Kỵ ở thế hãm` : `${v.sao}, carrying Kỵ, stands weak`) : null;
    case 'ky-goc-sang':
      return v.sao ? (vi ? `${v.sao} mang Kỵ không ở thế hãm` : `${v.sao}, carrying Kỵ, is not weak`) : null;
    case 'ky-tu-mo':
      return vi ? `Kỵ rơi vào cung ${cung.chi}` : `Kỵ falls in ${cung.chi}`;
    case 'ky-khoa-quyen': {
      const khoa = goc('Hóa Khoa');
      return khoa ? (vi ? `có ${khoa} cùng cung gỡ bớt` : `${khoa} in the same palace eases it`) : null;
    }
    // Hai lý do dưới có khi nói về chính sao nhận Kỵ: "Văn Khúc có Hóa Kỵ, nặng hơn vì đứng cùng Văn Khúc" là vô nghĩa
    case 'ky-van-khuc': {
      if (v.sao === 'Văn Xương' || v.sao === 'Văn Khúc') return vi ? `Kỵ rơi đúng vào ${v.sao}` : `Kỵ lands on ${v.sao} itself`;
      const ds = co(['Văn Xương', 'Văn Khúc']);
      return ds ? (vi ? `đứng cùng ${ds}` : `it sits with ${ds}`) : null;
    }
    case 'ky-nhat-nguyet-ham': {
      const ham = cung.sao.filter((s) => (s.ten === 'Thái Dương' || s.ten === 'Thái Âm') && s.doSang === 'H').map((s) => s.ten);
      const ds = noiTen(ham, v.ngonNgu);
      if (!ds) return null;
      if (ham.length === 1 && ham[0] === v.sao) return vi ? `${ds} đang hãm` : `${ds} stands weak`;
      return vi ? `${ds} cùng cung đang hãm` : `${ds} in the same palace stands weak`;
    }
    case 'ky-triet-kiep':
      return vi ? 'gặp cả Triệt lẫn Địa Kiếp' : 'it meets both Triệt and Địa Kiếp';
    case 'ky-thanh-long':
      return vi ? 'Kỵ gặp Thanh Long' : 'Kỵ meets Thanh Long';
    case 'ky-nhat-nguyet-suu-mui': {
      const ds = co(['Thái Dương', 'Thái Âm'].filter((t) => t !== v.sao));
      return ds ? (vi ? `Kỵ đứng cùng ${ds} ở ${cung.chi}` : `Kỵ sits with ${ds} in ${cung.chi}`) : null;
    }
    case 'sat-dac':
      return vi ? 'sao này đứng chỗ đắc địa' : 'the star is well placed';
    case 'sat-ham':
      return vi ? 'sao này đứng chỗ hãm' : 'the star stands weak';
    case 'da-la-tu-sinh':
      return vi ? `Đà La đứng ở ${cung.chi}` : `Đà La stands in ${cung.chi}`;
    case 'chi-huy':
      return vi ? 'có Thất Sát cùng cung cầm được nó' : 'Thất Sát in the same palace commands it';
    case 'sat-bi-che': {
      const { tamHop, xungChieu } = tamPhuongTuChinh(cung.chiIndex);
      const ds = noiTen(
        [
          ...new Set(
            [cung.chiIndex, ...tamHop, xungChieu]
              .flatMap((i) => v.laSo.cungs[i].sao)
              .filter((s) => (s.ten === 'Tử Vi' || s.ten === 'Thiên Phủ') && !!s.doSang && SANG.has(s.doSang))
              .map((s) => s.ten)
          ),
        ],
        v.ngonNgu
      );
      return ds ? (vi ? `có ${ds} chế bớt` : `${ds} restrains it`) : null;
    }
    case 'ma-nghich':
      return gap(
        noiTen(
          [
            ...['Đà La', 'Thiên Hình', 'Thiên Không', 'Địa Không'].filter((t) => cung.sao.some((s) => s.ten === t)),
            ...(cung.coTriet ? ['Triệt'] : []),
            ...(cung.trangSinh === 'Tuyệt' ? ['Tuyệt'] : []),
          ],
          v.ngonNgu
        )
      );
    case 'ma-hoi':
      return vi ? 'Thiên Mã đứng ở Hợi' : 'Thiên Mã stands in Hợi';
    case 'ma-hoa-linh':
      return gap(co(['Hỏa Tinh', 'Linh Tinh']));
    case 'ma-mot-minh':
      return vi ? 'Thiên Mã đi một mình, không có Lộc' : 'Thiên Mã goes alone, without Lộc';
    default:
      return null;
  }
}

const lyTrong = (v: VaoNetHan, loc: (l: LyDo) => boolean, toiDa = 2): string =>
  noiTen(
    [...new Set(v.kq.ly.filter(loc).map((l) => lyRaChu(l, v)).filter((x): x is string => !!x))].slice(0, toiDa),
    v.ngonNgu
  );

/**
 * Câu nét của một sao lưu / tứ hoá hạn, theo đúng chiều engine đã xét. Trả null khi sao
 * không định chiều (yếu, trung) hoặc không có câu.
 */
export function netHan(v: VaoNetHan): NetHan | null {
  const net = NET[v.ngonNgu][v.ten];
  const mang = v.hoiChung ? MANG_CHUNG[v.ngonNgu] : MANG[v.ngonNgu][v.cungHoi];
  if (!net || !mang) return null;
  const mat = (phia: 'do' | 'can') => (v.hoiChung ? undefined : net.rieng?.[v.cungHoi]?.[phia]) ?? net[phia];
  const vi = v.ngonNgu === 'vi';

  const cungDung = v.laSo.cungs[v.chiIndex];
  const mangDung = MANG[v.ngonNgu][cungDung?.tenCung];
  const viTri =
    !mangDung || cungDung.tenCung === v.cungHoi
      ? ''
      : vi
        ? ` (đứng ở mảng ${mangDung.mang}, chiếu sang)`
        : ` (from ${mangDung.mang}, reaching across)`;
  const cau = (than: string) => {
    const yGon = vi ? `${v.khi} ${mang.chu} ${than}` : `${v.khi}, for ${mang.chu}: ${than}`;
    return { y: yGon + viTri, yGon };
  };

  if (v.kq.chieu === 'hai-mat') {
    if (net.quen === 'do') {
      const ly = lyTrong(v, (l) => !LY_THUONG.has(l));
      const duoi = ly ? (vi ? `, nhưng ${ly} nên không trọn` : `, but ${ly}, so not in full`) : vi ? ', nhưng không trọn' : ', but not in full';
      return { huong: 'do', ...cau(mat('do') + duoi), haiMat: true };
    }
    const duoc = lyTrong(v, (l) => LY_DUOC.has(l));
    if (duoc) {
      return {
        huong: 'can',
        ...cau(vi ? `${mat('can')}; nhưng ${duoc} nên cũng có mặt được: ${mat('do')}` : `${mat('can')}; but ${duoc}, so there is a good side too: ${mat('do')}`),
        haiMat: true,
      };
    }
    const nhe = lyTrong(v, (l) => LY_NHE.has(l));
    const duoi = nhe ? (vi ? `, nhưng ${nhe} nên nhẹ đi` : `, but ${nhe}, so it is lighter`) : vi ? ', nhưng ở mức nhẹ' : ', but only lightly';
    return { huong: 'can', ...cau(mat('can') + duoi), haiMat: true };
  }

  const phia = phiaCuaChieu(v.kq.chieu);
  if (!phia) return null;
  if (phia === net.quen) {
    const nang = phia === 'can' ? lyTrong(v, (l) => LY_NANG.has(l), 1) : '';
    // Kỵ gặp Lộc gốc: cái nặng thêm là Lộc bị hao theo, nói thẳng điều đó thay vì "nặng hơn vì có Lộc"
    const locHao = phia === 'can' && v.ten === 'Hóa Kỵ' ? lyTrong(v, (l) => l === 'loc-ky') : '';
    const duoi = (nang ? (vi ? `, nặng hơn vì ${nang}` : `, heavier because ${nang}`) : '') + (locHao ? `, ${locHao}` : '');
    return { huong: phia, ...cau(mat(phia) + duoi) };
  }
  const ly = lyTrong(v, (l) => !LY_THUONG.has(l));
  return { huong: phia, ...cau(mat(phia) + (ly ? (vi ? `, vì ${ly}` : `, because ${ly}`) : '')) };
}

/** Tên sao lưu có câu nét — để bài kiểm biết sao nào cố ý không có */
export const SAO_CO_NET = Object.keys(NET.vi);
/** Các cung có tên mảng — để bài kiểm thấy ngay cung nào thiếu */
export const CUNG_CO_MANG = Object.keys(MANG.vi);
