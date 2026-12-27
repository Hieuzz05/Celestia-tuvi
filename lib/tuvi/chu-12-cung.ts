import type { MucId } from './chang-cung';
import type { NgonNguDoc } from './quick-read-noi-dung';

/**
 * Chữ cho mười hai phần của bài luận.
 *
 * Tách khỏi `quick-read-noi-dung.ts` vì hai lý do, cả hai đều là lý do kỹ thuật
 * chứ không phải để cho gọn:
 *
 *  1. Tệp kia đã hơn một nghìn dòng và giữ chữ cho BỐN bề mặt khác nhau. Thêm
 *     mười hai phần × bốn tiêu đề mẫu vào đó là biến nó thành chỗ không ai đọc
 *     hết được nữa.
 *  2. Đây là chữ của MỘT bề mặt và có luật riêng của nó — luật tiêu đề ở dưới.
 *     Luật nằm cạnh thứ nó điều chỉnh thì người sửa sau đọc được ngay.
 *
 * LUẬT TIÊU ĐỀ — chỗ dễ làm sai nhất.
 *
 * Tiêu đề mỗi phần phải là một KẾT LUẬN VỀ NGƯỜI ĐỌC, không phải tên chủ đề.
 * "Tiền của bạn vào theo đợt, không theo dòng đều" — được. "Tài chính" hay
 * "Cung Tài Bạch" — không, và đó đúng là thứ mọi sản phẩm tra cứu đang làm.
 *
 * Tên cung KHÔNG ĐƯỢC xuất hiện trong tiêu đề, trong câu kết luận, và trong hai
 * câu đầu của mỗi phần. Chỗ duy nhất nó được hiện là dòng "Đọc từ:" và phần
 * "Vì sao Celes nói vậy".
 *
 * Bốn biến thể cho mỗi phần, chọn theo dạng tín hiệu trội của cung:
 *   xung  có cặp sao khắc nhau trong cung — chỗ người ta thấy mình mâu thuẫn
 *   manh  tín hiệu mạnh và cùng hướng
 *   vua   có tín hiệu nhưng không nổi
 *   mo    lá số gần như không nói gì ở phần này
 *
 * Bốn biến thể là tối thiểu để hai lá số khác nhau không ra cùng một mục lục.
 * Thêm nữa thì tốt hơn, nhưng phải giữ đúng luật trên.
 */

export type DangTinHieu = 'xung' | 'manh' | 'vua' | 'mo';

export interface MucChu {
  /** Nhãn nhóm ngắn, chỉ dùng ở chỗ cần một chữ để xếp — không phải tiêu đề */
  nhan: string;
  /** Bốn tiêu đề mẫu, chọn theo dạng tín hiệu */
  tieuDeMau: Record<DangTinHieu, string>;
  /** Câu mở sẵn khi bấm "Hỏi Celes về phần này" */
  cauHoi: string;
}

const VI: Record<MucId, MucChu> = {
  // ---------------------------------------------- Chặng 1 · Thế giới bên trong
  menh: {
    nhan: 'Cốt cách',
    tieuDeMau: {
      xung: 'Bạn quyết nhanh, nhưng chỉ khi tự mình nắm được toàn cảnh',
      manh: 'Bạn biết mình muốn gì sớm hơn phần lớn người quanh bạn',
      vua: 'Bạn thay hình đổi dạng theo việc, và đó là một lợi thế',
      mo: 'Bạn khó bị đóng khung, kể cả bởi chính mình',
    },
    cauHoi: 'Điều gì ở tôi khiến tôi hay phản ứng khác người khác?',
  },
  'phuc-duc': {
    nhan: 'Phần bên trong',
    tieuDeMau: {
      xung: 'Bạn thấy thiếu ngay cả lúc mọi thứ đang đủ',
      manh: 'Bạn có một chỗ tựa bên trong mà hoàn cảnh khó lay',
      vua: 'Sự yên của bạn phụ thuộc vào vài điều rất cụ thể',
      mo: 'Bạn ít khi tự hỏi mình có đang ổn không — và đó vừa nhẹ vừa nguy',
    },
    cauHoi: 'Điều gì làm tôi thấy yên, và điều gì làm tôi mất yên?',
  },
  'tat-ach': {
    nhan: 'Nhịp sống',
    tieuDeMau: {
      xung: 'Bạn chịu được rất lâu, rồi sập rất nhanh',
      manh: 'Sức của bạn bền, miễn là nhịp không bị ai khác đặt hộ',
      vua: 'Bạn mệt theo đợt, và đợt ấy đoán trước được',
      mo: 'Cơ thể bạn ít lên tiếng — nên khi nó lên tiếng thì đã muộn',
    },
    cauHoi: 'Dấu hiệu nào cho thấy tôi sắp quá tải?',
  },

  // ---------------------------------------------- Chặng 2 · Con đường gây dựng
  'quan-loc': {
    nhan: 'Công việc',
    tieuDeMau: {
      xung: 'Bạn làm tốt nhất ở chỗ vừa có quyền quyết vừa có người chắn',
      manh: 'Bạn lên bằng việc làm được, không bằng việc được để ý',
      vua: 'Bạn cần một khoảng tự quyết, dù nhỏ, mới bật lên được',
      mo: 'Công việc với bạn là chỗ đi qua, không phải chỗ để định nghĩa mình',
    },
    cauHoi: 'Môi trường làm việc nào hợp với tôi nhất?',
  },
  'tai-bach': {
    nhan: 'Tiền bạc',
    tieuDeMau: {
      xung: 'Tiền của bạn vào theo đợt, không theo dòng đều',
      manh: 'Bạn kiếm được từ đúng thứ bạn giỏi, và điều đó hiếm',
      vua: 'Tiền của bạn đến chậm nhưng ở lại lâu',
      mo: 'Tiền không phải thứ lá số bạn nói nhiều — nó theo sau những phần khác',
    },
    cauHoi: 'Tiền của tôi thường rò rỉ ở chỗ nào?',
  },
  'thien-di': {
    nhan: 'Ra ngoài',
    tieuDeMau: {
      xung: 'Người ta thấy ở bạn một người khác hẳn người bạn biết',
      manh: 'Bạn được việc ở bên ngoài nhiều hơn ở trong nhà',
      vua: 'Cơ hội của bạn đến qua người, không đến qua tin tức',
      mo: 'Bạn không cần ra xa mới tìm được thứ mình cần',
    },
    cauHoi: 'Người khác thường hiểu nhầm gì về tôi?',
  },

  // ---------------------------------------------- Chặng 3 · Những người sát cánh
  'phu-the': {
    nhan: 'Bạn đời',
    tieuDeMau: {
      xung: 'Bạn cần gần, nhưng gần quá thì bạn rút',
      manh: 'Bạn chọn một lần rồi ở lại rất lâu',
      vua: 'Bạn gắn bó bằng việc làm chứ không bằng lời',
      mo: 'Chuyện đôi lứa ở bạn diễn ra êm hơn ở phần lớn người',
    },
    cauHoi: 'Tôi thực sự cần gì ở một người ở cạnh?',
  },
  'huynh-de': {
    nhan: 'Người ngang vai',
    tieuDeMau: {
      xung: 'Bạn hợp tác tốt tới đúng lúc phải chia phần',
      manh: 'Bạn có người đứng cùng, và bạn biết dùng điều đó',
      vua: 'Bạn làm cùng người khác được, nhưng cần luật rõ từ đầu',
      mo: 'Bạn quen tự xoay hơn là quen gọi người',
    },
    cauHoi: 'Tôi nên làm một mình hay nên có cộng sự?',
  },
  'no-boc': {
    nhan: 'Mạng lưới',
    tieuDeMau: {
      xung: 'Bạn quen rất nhiều người, và dựa được vào rất ít',
      manh: 'Người quanh bạn là thứ đỡ bạn đứng dậy mỗi lần vấp',
      vua: 'Bạn giữ một vòng nhỏ và không thấy cần rộng hơn',
      mo: 'Quan hệ xã hội với bạn là phương tiện, không phải chỗ dựa',
    },
    cauHoi: 'Tôi nên giữ khoảng cách với kiểu người nào?',
  },

  // ---------------------------------------------- Chặng 4 · Điều để lại
  'phu-mau': {
    nhan: 'Gốc gác',
    tieuDeMau: {
      xung: 'Bạn mang theo một chuẩn mà chính bạn không chọn',
      manh: 'Bạn được đỡ từ phía trên, và điều đó theo bạn suốt',
      vua: 'Điều bạn nhận từ nhà rõ hơn ở phần nề nếp, mờ hơn ở phần tình cảm',
      mo: 'Bạn tự dựng phần lớn những gì mình có',
    },
    cauHoi: 'Tôi đã nhận gì từ nền giáo dưỡng mà đến giờ vẫn mang theo?',
  },
  'dien-trach': {
    nhan: 'Chỗ thuộc về',
    tieuDeMau: {
      xung: 'Bạn muốn một chỗ cố định, nhưng ở yên một chỗ thì bạn ngợp',
      manh: 'Bạn tạo được chỗ mà người khác muốn tới',
      vua: 'Nơi ở đổi trạng thái của bạn nhiều hơn bạn nghĩ',
      mo: 'Chỗ ở với bạn là nơi để về, không phải thứ để dựng',
    },
    cauHoi: 'Không gian sống ảnh hưởng tới tôi thế nào?',
  },
  'tu-tuc': {
    nhan: 'Điều tạo ra',
    tieuDeMau: {
      xung: 'Bạn nuôi được một thứ từ đầu, nhưng khó buông khi nó lớn',
      manh: 'Bạn có duyên làm cho một thứ nhỏ thành một thứ sống được',
      vua: 'Bạn dẫn người non hơn bằng cách để họ tự va',
      mo: 'Bạn ít bận tâm tới việc để lại gì — bạn bận với việc đang làm',
    },
    cauHoi: 'Tôi thường vướng gì khi phải trao lại một thứ mình tạo ra?',
  },
};

export const CHU_12_CUNG: Record<NgonNguDoc, Record<MucId, MucChu>> = { vi: VI, };

/**
 * Chọn dạng tín hiệu từ điểm nổi bật và cờ xung đột.
 *
 * Xung đột xét TRƯỚC điểm: một cung vừa có lực đỡ vừa có lực cản là chỗ người
 * đọc thấy mình mâu thuẫn và không tự giải thích được — đó là tiêu đề dính
 * nhất, kể cả khi tổng điểm chỉ ở mức trung bình.
 */
export function dangTinHieu(diem: number, xungDot: boolean): DangTinHieu {
  if (xungDot) return 'xung';
  if (diem >= 70) return 'manh';
  if (diem <= 30) return 'mo';
  return 'vua';
}

// ---------------------------------------------------------------- mở đầu

/**
 * Năm kiểu mở một phần.
 *
 * Trần 3/12 cho mỗi kiểu là luật của spec, và nó được bảo đảm bằng CẤU TRÚC chứ
 * không bằng hạt ngẫu nhiên: mười hai phần chia vòng cho năm kiểu ra 3-3-2-2-2.
 * Chọn bằng hạt thì phân phối là chuyện may rủi, và lá số xui sẽ có năm phần mở
 * giống hệt nhau.
 */
export type KieuMo = 'tinh-huong' | 'cau-hoi' | 'nhan-dinh' | 'doi-lap' | 'moc-thoi-gian';

export const THU_TU_KIEU_MO: KieuMo[] = [
  'nhan-dinh',
  'tinh-huong',
  'doi-lap',
  'cau-hoi',
  'moc-thoi-gian',
];

/**
 * Khuôn câu mở, theo kiểu.
 *
 * `{net}` là nét đã bỏ chủ ngữ. `{chuDe}` là chủ đề đời thường của cung — KHÔNG
 * phải tên cung, vì tên cung bị cấm ở câu kết luận. `{tu}`/`{den}` chỉ có ở
 * kiểu mốc thời gian.
 */
export const MO_DAU: Record<NgonNguDoc, Record<KieuMo, readonly string[]>> = {
  vi: {
    // Mọi khuôn dưới đây đặt {chuDe} ở vị trí KHÔNG cần sở hữu cách theo sau.
    // Chủ đề cung là một mệnh đề dài và nhiều cái đã chứa "bạn" bên trong, nên
    // "…{chuDe} của bạn…" ra những câu hai lần sở hữu.
    'nhan-dinh': [
      'Nhìn vào {chuDe}, nét rõ nhất là {net}.',
      'Ở {chuDe}, thứ đáng nói trước tiên là {net}.',
    ],
    'tinh-huong': [
      'Có những lúc bạn {net}, và đó là chỗ {chuDe} lộ rõ nhất.',
      'Gặp chuyện phải quyết nhanh, bạn {net}.',
    ],
    'doi-lap': [
      '{netHoa}, nhưng đúng chỗ ấy cũng là chỗ bạn dễ hụt nhất.',
      '{netHoa}, và cái giá của nó nằm ngay trong chính nét đó.',
    ],
    'cau-hoi': [
      'Bạn có hay thấy mình {net} không? Điều đó không phải tình cờ.',
      'Đã khi nào bạn tự hỏi vì sao mình {net} chưa?',
    ],
    'moc-thoi-gian': [
      'Ở quãng {tu}–{den} tuổi bạn đang đi qua, {chuDe} nổi lên bằng một nét: {net}.',
      'Quãng {tu}–{den} tuổi làm rõ đúng nét này: {net}.',
    ],
  },
};

/**
 * Khuôn khi cung không có chính tinh.
 *
 * Phải là MẢNG, không phải một chuỗi. Vô chính diệu không hiếm — một lá số có
 * thể có hai ba cung như vậy, và một chuỗi đơn dùng ba lần là ba câu trùng
 * nguyên văn trong cùng một bài. Không bank nào cứu được chuyện đó.
 */
export const MO_DAU_TRONG: Record<NgonNguDoc, readonly string[]> = {
  vi: [
    'Ở {chuDe}, lá số bạn không có sao chủ nào đóng, nên nét ở đây mượn từ phía đối diện.',
    'Không sao chủ nào đóng ở {chuDe} — cách đọc phần này vì thế phải soi ngược từ phía bên kia.',
    'Chỗ này trống chính tinh, nên {chuDe} ở bạn không có một nét cố định mà đổi theo người bạn đang ở cạnh.',
  ],
};

/** Câu thành thật cho phần lá số gần như không nói gì — spec mục 5.2 */
export const CAU_PHAN_MO: Record<NgonNguDoc, readonly string[]> = {
  vi: [
    'Phần này ở lá số bạn không có nét nào nổi hẳn lên, nên chỉ nên đọc như vài nét phụ.',
    'Lá số nói khá ít ở đây, nên những điều dưới đây chỉ ở mức vừa phải.',
    'Không có gì đủ mạnh ở phần này để nói thành một nhận định chắc.',
  ],
};

// ---------------------------------------------------------------- khâu chặng

/**
 * Đoạn khâu và câu bắc cầu của từng chặng.
 *
 * Đoạn khâu trả lời "ba phần này nói cùng điều gì" — nó là thứ biến ba card rời
 * thành một chặng. Câu bắc cầu dẫn sang chặng sau, và nó đi theo GƯƠNG BẮC CẦU:
 * chặng 1 sang chặng 2 qua cặp Mệnh–Thiên Di, chặng 2 sang chặng 3 qua cặp Quan
 * Lộc–Phu Thê, chặng 3 sang chặng 4 qua tam hợp Nô Bộc–Tử Tức–Phụ Mẫu.
 *
 * Chặng 4 KHÔNG có câu bắc cầu: nó khép lại cung đường và nối ngược về chặng 1.
 */
export const CHU_CHANG: Record<
  NgonNguDoc,
  Record<string, { doanKhau: string; cauBacCau: string | null }>
> = {
  vi: {
    'ben-trong': {
      doanKhau:
        'Ba phần vừa rồi nói về cùng một thứ nhìn từ ba phía: cái bạn là, cái bạn thấy đủ hay thiếu, và cái thân bạn chịu được. Chúng không tách rời nhau — thứ làm bạn thấy bất an thường cũng là thứ làm bạn mệt trước khi kịp nhận ra, và cả hai đều mọc ra từ chính nét mạnh nhất của bạn.',
      cauBacCau:
        'Nhưng người khác không nhìn thấy phần bên trong ấy. Họ nhìn thấy thứ bạn dựng ra bên ngoài.',
    },
    'con-duong': {
      doanKhau:
        'Công việc, tiền bạc và cơ hội ở bạn chạy theo cùng một logic: chúng đến qua cùng một kênh và tắc ở cùng một chỗ. Nhìn riêng từng phần thì thấy ba vấn đề khác nhau — chỗ này thiếu người, chỗ kia thiếu vốn, chỗ nọ thiếu dịp. Nhìn cùng lúc thì thấy một cơ chế duy nhất, và sửa được nó ở một chỗ là ba chỗ cùng nới ra.',
      cauBacCau:
        'Và cái giá của con đường ấy không trả bằng tiền — nó trả bằng thời gian dành cho những người ở gần bạn nhất.',
    },
    'sat-canh': {
      doanKhau:
        'Ba phần này cho thấy bạn dùng người khác theo ba cách khác nhau: một người để dựa, một nhóm để làm cùng, một mạng lưới để mở đường. Chỗ bạn mạnh ở tầng này thường là chỗ bạn yếu ở tầng kia — người giỏi giữ một mối sâu hay mỏng ở mối rộng, và ngược lại. Biết mình đang mạnh ở tầng nào thì đỡ mất sức ép mình giỏi cả ba.',
      cauBacCau:
        'Những mối quan hệ ấy không bắt đầu từ bạn. Chúng bắt đầu từ cách bạn đã được đối xử trước khi bạn kịp chọn.',
    },
    'de-lai': {
      doanKhau:
        'Chặng cuối khép lại vòng: thứ bạn nhận từ trước định hình chỗ bạn muốn thuộc về, và chỗ ấy quyết định bạn nuôi lớn được cái gì. Đọc ngược lên chặng một, sẽ thấy nét bạn tưởng là của riêng mình thật ra đã có mặt từ trước khi bạn chọn — nó đến từ nếp nhà, rồi thành cách bạn dựng chỗ ở, rồi thành cách bạn trao lại. Vòng ấy không phải định mệnh; biết nó là chỗ bắt đầu cắt được nó.',
      cauBacCau: null,
    },
  },
};

/**
 * Kiểu mở "mốc thời gian" khi chặng mười năm này KHÔNG chạm cung đang đọc. Kiểu mở chia xoay vòng, còn
 * câu cuối bài nói thẳng "quãng hiện tại không chạm phần này"; mở bằng "quãng này làm rõ đúng nét ấy" là
 * hai câu trong một khối nói ngược nhau (27/12/2026).
 */
export const MO_DAU_CHANG_KHONG_CHAM: Record<NgonNguDoc, readonly string[]> = {
  vi: [
    'Đi qua quãng {tu}–{den} tuổi, nét gốc ở {chuDe} vẫn vậy: {net}.',
    'Quãng {tu}–{den} tuổi có đổi nhiều thứ, riêng {chuDe} vẫn giữ một nét: {net}.',
  ],
};

/**
 * KHUÔN CÂU CHO CUNG NGƯỜI THÂN (CELES-17): cha mẹ, anh chị em, bạn bè, bạn đời, con cái. Sao ở năm cung này
 * tả người ấy, không tả người xem, nên câu nào cũng phải có chủ ngữ là người ấy. `{nguoi}` là cách gọi đầy
 * đủ, `{dt}` là chữ gọi lại; `{Nguoi}`, `{Dt}` viết hoa đầu câu. Mỗi chỗ ít nhất ba biến thể: năm khối dùng
 * chung một bộ khuôn mà một cụm sáu chữ không được lặp quá hai khối (`test-12-cung.ts`).
 */
export const CHU_NGUOI = {
  moDau: {
    'nhan-dinh': [
      'Nhìn vào {nguoi}, nét rõ nhất là {net}.',
      'Nói tới {nguoi}, điều đáng kể trước tiên là {net}.',
    ],
    'tinh-huong': [
      'Có việc cần tới nhau mới thấy rõ một nét ở {nguoi}: {net}.',
      'Gặp chuyện phải quyết nhanh là thấy ngay một nét ở {nguoi}: {net}.',
    ],
    'doi-lap': [
      '{Nguoi} {net}. Ở gần lâu mới thấy hết mặt được lẫn mặt khó của nét ấy.',
      '{Nguoi} {net}. Cái giá của nét đó, người ở gần thấy rõ nhất.',
    ],
    'cau-hoi': ['Bạn có để ý {nguoi} {net} không?', 'Đã khi nào bạn nhận ra {nguoi} {net} chưa?'],
    'moc-thoi-gian': [
      'Quãng {tu}–{den} tuổi này, muốn hiểu {nguoi} thì bắt đầu từ một nét: {net}.',
      'Bước qua quãng {tu}–{den} tuổi, nhìn {nguoi} vẫn thấy một nét: {net}.',
    ],
  } satisfies Record<KieuMo, readonly string[]>,
  moDauTrong: [
    'Không sao chính nào đóng ở phần của {nguoi}, nên chỗ này phải nhìn sang cung đối diện mà đọc.',
    'Muốn hiểu {nguoi} thì nhìn sang cung đối diện, vì chỗ này không có sao chính đóng.',
    'Phần của {nguoi} trống sao chính, không gói được vào một nét cố định.',
  ],
  net: ['{Dt} cũng {net}.', 'Đi cùng nét ấy, {dt} {net}.', 'Thêm vào đó, {dt} {net}.'],
  can: [
    'Điều {dt} cần nhất: {can}.',
    'Thứ giữ {dt} ở trạng thái tốt nhất: {can}.',
    'Muốn gần nhau dễ hơn, nhớ điều {dt} cần: {can}.',
  ],
  phuTinh: [
    'Ngoài ra, {dt} {net}.',
    'Bên cạnh đó, {dt} {net}.',
    '{Dt} còn {net}.',
    'Thêm một nét nữa: {dt} {net}.',
  ],
  tuHoa: 'Có {sao} rơi vào đây: {dt} {net}.',
  sangRo: [
    'Ở mức {sang}, nét ấy lộ rõ và gần như lúc nào cũng có.',
    'Độ sáng {sang} khiến nét ấy dễ thấy ngay cả khi không thuận.',
    'Vì ở mức {sang}, nét ấy bền, ít thay đổi theo hoàn cảnh.',
  ],
  sangKim: [
    'Chỉ ở mức {sang} nên nét ấy có thật mà không phải lúc nào cũng hiện ra.',
    'Ở mức {sang}, nét ấy cần đúng hoàn cảnh mới lộ.',
    'Độ sáng {sang} làm nét ấy không đậm, tuỳ lúc mới thấy rõ.',
  ],
  trong: [
    'Vì mượn nét từ cung đối diện nên {nguoi} khó gói vào một chữ, mỗi hoàn cảnh thấy một khác.',
    'Nét ở đây mượn từ cung đối diện, nên {nguoi} hiện ra khác đi tuỳ lúc, tuỳ việc.',
    'Không có sao chính giữ chỗ, {nguoi} dễ đổi theo hoàn cảnh hơn là theo một nét cố định.',
  ],
  tuanTrietBe: [
    'Có {ten} đóng ở đây, bẻ bớt phần tốt của các sao đang thuận, nên phần được nhờ ở {nguoi} hay đến muộn hoặc không trọn.',
    'Có {ten} đóng ở đây làm phần tốt ở {nguoi} giảm đi, nên đừng đặt hết trông đợi vào một phía.',
    'Có {ten} chặn bớt các sao đang thuận, nên điều tốt từ {nguoi} đến chậm hơn.',
  ],
} as const;
