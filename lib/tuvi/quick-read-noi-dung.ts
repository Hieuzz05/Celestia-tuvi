import type { HuongQuang } from './luan-han';
/**
 * Nội dung chữ cho Quick Read, tách theo ngôn ngữ.
 *
 * Để riêng khỏi `quick-read.ts` vì đây là phần VIẾT, không phải phần TÍNH: sửa
 * lời văn không được đụng tới logic đọc lá số, và bản tiếng Anh phải viết lại chứ
 * không dịch máy từng chữ — "Thiên Cơ" mà dịch thẳng thì người đọc tiếng Anh
 * không hiểu gì hơn.
 *
 * Giọng theo brand spec: dùng "thường / dễ / có xu hướng", nói về tình huống sống
 * chứ không về thuật ngữ, và không hứa hẹn kết quả.
 */

export type NgonNguDoc = 'vi';

export interface NetSao {
  /**
   * Điều người này thường làm tốt, dạng MẢNH CÂU.
   *
   * Mảnh vì bốn bề mặt luận giải khác nhét nó vào GIỮA một câu của chúng:
   * hanh-trinh cắt chủ ngữ rồi ghép vào khuôn, luan-han bọc nó trong câu "sao
   * X tại cung Y", luan-giai-sau và nghieng-ve cũng vậy. Đổi mảnh này thành
   * câu hoàn chỉnh là làm gãy cả bốn nơi ấy cùng lúc, và gãy im lặng.
   */
  manh: string;
  /** Điều người này thường cần để thấy đủ — cũng là mảnh câu */
  can: string;
  /**
   * Cùng ý với `manh`, nhưng viết thành CÂU HOÀN CHỈNH.
   *
   * Thẻ trên trang giới thiệu ghép hai ba nét của hai ba ngôi sao. Ghép mảnh
   * thì phải có chỗ nối, và mọi chỗ nối đều lộ — bản cũ nối bằng "— đồng thời"
   * và đọc lên như bị chắp, đúng chỗ chủ dự án chỉ ra. Câu hoàn chỉnh thì chỉ
   * cần đặt cạnh nhau, không cần chỗ nối nào.
   *
   * Có, đây là hai bản của cùng một ý và chúng có thể lệch nhau theo thời
   * gian. Đổi hết bốn bề mặt kia sang câu hoàn chỉnh là việc nên làm, nhưng là
   * một việc riêng, có bộ đo riêng — không phải thứ gài kèm vào một lần sửa
   * chữ cho trang giới thiệu.
   */
  manhCau?: string;
  /** Cùng ý với `can`, dạng câu hoàn chỉnh — xem `manhCau` */
  canCau?: string;
  /**
   * Tiêu đề thẻ "Điều bạn thường cần", lấy theo ngôi sao đứng đầu.
   *
   * Một tiêu đề cố định cho mọi lá số thì nói được rất ít: người cần được ghi
   * nhận và người cần hạn chót không cần cùng một thứ. Tiêu đề đi theo nét thì
   * người đọc biết ngay thẻ này nói về chuyện gì của riêng mình.
   */
  tieuDeCan?: string;
}

const NET_VI: Record<string, NetSao> = {
  'Tử Vi': {
    manh: 'bạn thường được đặt vào vị trí phải đứng ra quyết định, kể cả khi không chủ động nhận',
    can: 'một không gian đủ rộng để tự sắp xếp mọi thứ theo cách của mình',
    manhCau:
      'Bạn thường được đặt vào vị trí phải đứng ra quyết định, kể cả khi bạn không chủ động nhận việc đó.',
    canCau:
      'Bạn cần một khoảng đủ rộng để tự sắp xếp mọi việc theo cách của mình. Khi bị cầm tay chỉ việc quá sát, bạn dễ mất hứng.',
    tieuDeCan: 'Điều giúp bạn làm việc thoải mái nhất',
  },
  'Thiên Cơ': {
    manh: 'bạn nghĩ nhanh, thích gỡ rối và hay thấy đường đi mà người khác chưa thấy',
    can: 'việc có thay đổi liên tục để không bị chán, và người chịu nghe hết lập luận của bạn',
    manhCau: 'Bạn nghĩ nhanh, thích gỡ rối và thường nhìn ra hướng đi mà người khác chưa thấy.',
    canCau:
      'Bạn cần công việc có sự thay đổi để không thấy chán. Bạn cũng cần một người chịu nghe hết lập luận của mình trước khi kết luận.',
    tieuDeCan: 'Điều giúp bạn giữ được hứng thú',
  },
  'Thái Dương': {
    manh: 'bạn dễ trở thành người kéo nhóm đi, cho đi trước rồi mới tính tới phần mình',
    can: 'được ghi nhận rõ ràng, vì bạn ít khi tự đòi phần công của mình',
    manhCau:
      'Bạn thường chủ động dẫn dắt nhóm và sẵn lòng giúp đỡ trước khi nghĩ đến phần mình.',
    canCau:
      'Bạn cần những đóng góp của mình được nhìn nhận rõ ràng, bởi bạn ít khi chủ động nhắc đến công sức hoặc đòi hỏi sự ghi nhận.',
    tieuDeCan: 'Điều giúp bạn cảm thấy được trân trọng',
  },
  'Vũ Khúc': {
    manh: 'bạn làm thật, dứt khoát, và đo mọi thứ bằng kết quả cụ thể',
    can: 'mục tiêu rõ ràng và quyền tự quyết về nguồn lực, thay vì phải chiều lòng nhiều bên',
    manhCau: 'Bạn làm việc dứt khoát và đo mọi thứ bằng kết quả cụ thể chứ không bằng lời hứa.',
    canCau:
      'Bạn cần mục tiêu rõ ràng và được tự quyết về tiền bạc, con người. Phải chiều lòng nhiều bên cùng lúc là điều khiến bạn nản nhất.',
    tieuDeCan: 'Điều giúp bạn làm việc hiệu quả hơn',
  },
  'Thiên Đồng': {
    manh: 'bạn dễ chịu, biết tự tìm niềm vui và ít khi đẩy căng thẳng lên người khác',
    can: 'một áp lực vừa đủ từ bên ngoài, vì bạn thường hoãn việc khi không có hạn chót',
    manhCau:
      'Bạn dễ chịu, biết tự tìm niềm vui và ít khi đẩy căng thẳng của mình sang người khác.',
    canCau:
      'Bạn làm việc dễ vào guồng hơn khi có thời hạn rõ ràng hoặc một chút thúc đẩy từ bên ngoài. Nếu không có mốc cụ thể, bạn dễ để việc lại sau.',
    tieuDeCan: 'Điều giúp bạn cảm thấy thoải mái hơn',
  },
  'Liêm Trinh': {
    manh: 'bạn có nguyên tắc riêng khá chắc và giữ được nó ngay cả khi bất lợi',
    can: 'môi trường công bằng, vì bạn phản ứng mạnh khi thấy luật chơi bị bẻ cong',
    manhCau:
      'Bạn có nguyên tắc riêng khá chắc và giữ được nó ngay cả khi điều đó gây bất lợi cho mình.',
    canCau:
      'Bạn cần một môi trường công bằng. Khi thấy luật chơi bị bẻ cong, bạn khó làm ngơ dù việc đó không liên quan trực tiếp đến mình.',
    tieuDeCan: 'Điều giúp bạn yên tâm gắn bó lâu dài',
  },
  'Thiên Phủ': {
    manh: 'bạn giữ được sự ổn định cho cả nhóm và là chỗ người khác tìm đến khi rối',
    can: 'sự an toàn ở mức nền, để dám thử những thứ rủi ro hơn',
    manhCau:
      'Bạn giữ được sự ổn định cho cả nhóm và thường là người được tìm đến khi mọi thứ rối lên.',
    canCau:
      'Bạn thường cần cảm giác an toàn và ổn định trước khi sẵn sàng thử điều mới hoặc chấp nhận rủi ro. Khi biết mình có điều để dựa vào, bạn sẽ yên tâm hơn với lựa chọn của mình.',
    tieuDeCan: 'Điều giúp bạn tự tin bước tiếp',
  },
  'Thái Âm': {
    manh: 'bạn tinh ý, nhớ chi tiết và chăm sóc người khác theo cách không ồn ào',
    can: 'thời gian ở một mình để nạp lại, và người chủ động hỏi han bạn trước',
    manhCau:
      'Bạn tinh ý, nhớ chi tiết và chăm sóc người khác theo cách lặng lẽ, ít khi nói ra.',
    canCau:
      'Bạn cần thời gian ở một mình để lấy lại sức. Bạn cũng mong có người chủ động hỏi han mình trước, thay vì phải tự lên tiếng.',
    tieuDeCan: 'Điều giúp bạn lấy lại năng lượng',
  },
  'Tham Lang': {
    manh: 'bạn ham học cái mới, giao tiếp rộng và thích nghi rất nhanh',
    can: 'sự đa dạng, nhưng cũng cần một trọng tâm để không dàn trải',
    manhCau: 'Bạn ham học cái mới, giao tiếp rộng và thích nghi với hoàn cảnh mới rất nhanh.',
    canCau:
      'Bạn cần sự đa dạng để không thấy tù túng. Nhưng bạn cũng cần một trọng tâm, nếu không mọi thứ dễ dàn trải mà không đi tới đâu.',
    tieuDeCan: 'Điều giúp bạn đi được đường dài',
  },
  'Cự Môn': {
    manh: 'bạn nói có sức nặng, hay đặt đúng câu hỏi mà người khác né',
    can: 'được nói thẳng, vì phải giữ trong lòng lâu là thứ làm bạn mệt nhất',
    manhCau: 'Bạn nói có sức nặng và thường đặt đúng câu hỏi mà người khác né tránh.',
    canCau:
      'Bạn cần được nói ra suy nghĩ của mình, vì giữ trong lòng quá lâu thường khiến bạn mệt mỏi.',
    tieuDeCan: 'Điều giúp bạn thấy nhẹ lòng hơn',
  },
  'Thiên Tướng': {
    manh: 'bạn đáng tin, giữ lời và thường là người đứng giữa hoà giải',
    can: 'biết rõ mình đang đứng về phía nào, vì bạn khó chịu khi phải mập mờ',
    manhCau:
      'Bạn đáng tin, giữ lời và thường là người đứng giữa để hoà giải khi có mâu thuẫn.',
    canCau:
      'Bạn cần biết rõ mình đang đứng về phía nào. Ở trong thế mập mờ quá lâu là điều khiến bạn khó chịu nhất.',
    tieuDeCan: 'Điều giúp bạn giữ được sự thoải mái',
  },
  'Thiên Lương': {
    manh: 'bạn điềm tĩnh khi việc rối và hay là chỗ dựa cho người trẻ hơn',
    can: 'ý nghĩa trong việc đang làm, vì lương cao mà rỗng thì bạn không trụ lâu',
    manhCau:
      'Khi mọi việc trở nên rối ren, bạn vẫn giữ được bình tĩnh để cùng mọi người tìm cách giải quyết. Bạn cũng thường là người mà những người trẻ hơn tìm đến để xin lời khuyên hoặc nhờ hỗ trợ.',
    canCau:
      'Bạn cần thấy ý nghĩa trong việc mình đang làm. Một công việc trả lương cao nhưng trống rỗng thường không giữ được bạn lâu.',
    tieuDeCan: 'Điều giúp bạn gắn bó với công việc',
  },
  'Thất Sát': {
    manh: 'bạn quyết nhanh, dám chịu và không ngại bắt đầu lại từ đầu',
    can: 'một mục tiêu đủ khó và đủ có ý nghĩa để theo đến cùng, vì việc quá êm làm bạn mất lửa',
    manhCau: 'Bạn quyết nhanh, dám chịu trách nhiệm và không ngại bắt đầu lại từ đầu.',
    canCau:
      'Bạn cần một mục tiêu đủ khó và đủ đáng để theo đến cùng. Việc quá êm đềm thường làm bạn mất dần động lực.',
    tieuDeCan: 'Điều giúp bạn giữ được động lực',
  },
  'Phá Quân': {
    manh: 'khi một cách làm không còn thuyết phục, bạn khá sẵn sàng bắt đầu lại thay vì cố duy trì chỉ vì đã quen',
    can: 'người tin bạn ở giai đoạn dang dở, vì đó là lúc bạn dễ bị hiểu lầm nhất',
    manhCau:
      'Khi một cách làm không còn thuyết phục, bạn sẵn sàng bắt đầu lại thay vì giữ nó chỉ vì đã quen.',
    canCau:
      'Bạn cần người tin mình ở giai đoạn còn dang dở, vì đó là lúc bạn dễ bị hiểu lầm nhất.',
    tieuDeCan: 'Điều giúp bạn đi qua giai đoạn khó',
  },
};

/** Nét chủ đạo của từng cung chức năng */
const CHU_DE_VI: Record<string, string> = {
  Mệnh: 'việc hiểu chính mình, biết mình muốn sống ra sao và mong người khác nhìn nhận mình thế nào',
  'Phụ Mẫu': 'quan hệ với thế hệ trên và những người có ảnh hưởng tới bạn',
  'Phúc Đức': 'sự bình yên trong lòng và những điều thực sự có ý nghĩa với mình',
  'Điền Trạch': 'chỗ ở, nơi làm việc và việc xây dựng cuộc sống ổn định lâu dài',
  'Quan Lộc': 'công việc, vai trò bạn đảm nhận và hướng phát triển lâu dài',
  'Nô Bộc': 'bạn bè, đồng nghiệp và những mối quan hệ quanh bạn',
  'Thiên Di': 'việc ra ngoài, đi lại và những cơ hội đến từ bên ngoài',
  'Tật Ách': 'sức khoẻ, nhịp sinh hoạt và những thứ bào mòn bạn một cách âm thầm',
  'Tài Bạch': 'tiền bạc và cách bạn tạo dựng sự ổn định cho mình',
  'Tử Tức': 'con cái, thế hệ sau hoặc những thành quả bạn muốn gìn giữ và trao lại',
  'Phu Thê': 'chuyện tình cảm và cách vun đắp mối quan hệ với người bạn đời',
  'Huynh Đệ': 'anh chị em, bạn bè đồng trang lứa hoặc những người đang cùng bạn đi qua một chặng đường',
};

const DO_SANG_VI: Record<string, string> = {
  M: 'miếu',
  V: 'vượng',
  D: 'đắc địa',
  L: 'lợi',
  B: 'bình hoà',
  H: 'hãm',
};

/** Khuôn câu — {ngoac} được thay bằng giá trị thật lúc dựng */
export interface KhuonChu {
  netSao: Record<string, NetSao>;
  /** Nét của phụ tinh trọng yếu — thứ làm hai lá số cùng chính tinh đọc ra khác nhau */
  netPhuTinh: Record<string, string>;
  /**
   * Nét CẢ ĐỜI của vòng Thái Tuế GỐC (an theo năm sinh). `netPhuTinh` của mười hai
   * sao này tả chuyện xảy tới trong một năm, vì nó là nghĩa của lưu Thái Tuế; đọc
   * sao gốc thì dùng bảng này, qua `netSaoGoc` (CELES-72, C4; mỗi sao một nét: CELES-87).
   */
  netThaiTueGoc: Record<string, string>;
  /** Nét thay khi bộ sao đảo chiều của sao (CELES-72); đọc qua `netSaoTheoChieu` */
  netTheoChieu: { thuan: Record<string, string>; can: Record<string, string>; trung: Record<string, string> };
  /** Vòng Tràng Sinh: nhịp sinh khí của một cung */
  netTrangSinh: Record<string, string>;
  chuDeCung: Record<string, string>;
  doSang: Record<string, string>;

  /**
   * Nét sao đã là CÂU HOÀN CHỈNH chưa.
   *
   * Tiếng Việt đã chuyển sang câu hoàn chỉnh; tiếng Anh còn là mảnh và vẫn nối
   * theo lối cũ. Một cờ ở đây rẻ hơn nhiều so với việc dịch lại cả kho chữ chỉ
   * để hai ngôn ngữ cùng dùng một lối ghép.
   */
  netLaCau?: boolean;

  noiVaiVe: string;
  noiVeCuoi: string;
  /** Dùng thay noiVeCuoi khi một vế đã tự mang gạch ngang — hai gạch trong một câu là câu gãy */
  noiVeCuoiKhongGach: string;

  diemNoiBat: { nhom: string; tieuDe: string; tieuDeTrong: string; trong: string };
  dieuThuongCan: { nhom: string; tieuDe: string; mo: string; moTrong: string; dong: string };
  giaiDoan: {
    nhom: string;
    tieuDe: string;
    daiVan: string;
    nam: string;
    nhacXuHuong: string;
  };
  linhVuc: {
    congViecNhom: string;
    tinhCamNhom: string;
    congViecTieuDe: string;
    tinhCamTieuDe: string;
    co: string;
    trong: string;
  };
  canCu: {
    cungTai: string;
    cungTaiY: string;
    saoDong: string;
    saoDongY: string;
    saoDongTrong: string;
    tuHoaY: string;
    tuanTriet: string;
    tuanTrietY: string;
    thanCu: string;
    thanCuY: string;
    giaiDoanTuoi: string;
    giaiDoanTuoiY: string;
    namUngVao: string;
    namUngVaoY: string;
    thangUngVao: string;
    thangUngVaoY: string;
  };
  /** Chữ cho màn luận hạn chi tiết của Hành trình */
  luanHan: {
    nhipTien: string;
    nhipGiu: string;
    nhipRaSoat: string;
    nhipThuHep: string;
    nhipTienMo: string;
    nhipTienNheMo: string;
    nhipGiuMo: string;
    nhipRaSoatMo: string;
    nhipThuHepMo: string;
    nhipHanhDong: string;
    nhomTongHop: string;
    chuDeChinh: string;
    tieuDeGiaiDoan: string;
    tieuDeNam: string;
    tieuDeThang: string;
    subline: string;
    tanDung: string;
    luuY: string;
    tanDungTrong: string;
    luuYTrong: string;
    nenLop: string;
    lopDaiVan: string;
    lopNam: string;
    lopThang: string;
    nhomLop: string;
    nhomCung: string;
    nhomSao: string;
    nhomTamPhuong: string;
    nhomTuHoa: string;
    nhomVongSao: string;
    nhomQuyTac: string;
    quyTacMo: string;
    linhVuc: Record<string, { nhan: string; cung: string }>;
    taiO: string;
    /** Dòng "nên tận dụng" — nói nét sao tạo ra gì, thay vì đọc tên sao */
    netThuan: readonly string[];
    /** Dòng "nên lưu ý" cho sao vốn mang lực cản */
    netCan: readonly string[];
    /** Dòng "nên lưu ý" cho CHÍNH TINH: nét của nó là điểm mạnh, chỗ vướng nằm ở lúc nó quá tay */
    netCanChinh: readonly string[];
    chamVao: readonly string[];
    khongChamVao: readonly string[];
    /** Tuần / Triệt bẻ bớt phần tốt của sao sáng — nhóm lưu ý */
    tuanTrietCau: string;
    /** Tuần / Triệt giải bớt phần xấu của sao hãm — nhóm thuận (HS:4252, KL:1163) */
    tuanTrietGiaiCau: string;
    /** Triệt trên cung trống đang có sát tinh: chắn luôn điều tốt từ ngoài */
    tuanTrietChanCau: string;
    /** Tuần / Triệt ở cung Tật Ách */
    tuanTrietTatAchCau: string;
    linhVucCo: readonly string[];
    linhVucTrong: string;
    /** Câu trạng thái viết riêng cho từng lĩnh vực và từng chiều; bản không có thì dùng ba câu chung dưới */
    trangThaiTheoLinhVuc?: Record<string, Record<HuongQuang, string>>;
    trangThaiThuan?: string;
    trangThaiCan?: string;
    trangThaiCanBang?: string;
    khongThayTheYTe: string;
  };
  /** Chữ cho bảng luận giải 8 lĩnh vực của người đã đăng nhập */
  luanSau: {
    linhVuc: Record<string, { nhom: string; tieuDe: string; cauHoi: string }>;
    ketLuanCo: readonly string[];
    ketLuanTrong: string;
    doanNet: readonly string[];
    doanCan: readonly string[];
    doanSangRo: readonly string[];
    doanSangKim: readonly string[];
    doanTuHoa: string;
    doanTuHoaRo: string;
    /** Tuần / Triệt ở cung có cả sao tốt lẫn sao xấu: làm dịu cả hai */
    doanTuanTriet: string;
    doanTuanTrietGiai: string;
    doanTuanTrietBe: string;
    doanTuanTrietChan: string;
    doanTuanTrietTatAch: string;
    doanTamPhuong: string;
    doanTrong: string;
    doanPhuTinh: readonly string[];
    /**
     * Cung đối chiếu sang — theo CHIỀU của sao ở đó, không mặc định là "lực ngược"
     * (chủ dự án 11/11/2026: "ko có chuyện sao ở cung xung chiếu là lực cản").
     */
    doanDoiCung: {
      thuan: readonly string[];
      can: readonly string[];
      haiMat: readonly string[];
      /** Sao bên ấy tốt mà đang hãm, không gặp sát: đỡ ít đi, không phải cản */
      yeu: readonly string[];
      ky: string;
      /** Kỵ xung mà sao gốc của Kỵ sáng hay bình (TT2:667): có trở ngại mà vẫn làm được */
      kyNhe: string;
    };
    doanDoiCungTrong: string;
    doanTrangSinh: readonly string[];
    doanGiaiDoanCham: readonly string[];
    doanGiaiDoanKhongCham: readonly string[];
    cauHoiPhanChieu: Record<string, string>;
    vanHanKetLuan: string;
    vanHanDan: string;
    phatTrienKetLuan: string;
    phatTrienManh: string;
    phatTrienCan: string;
    phatTrienHoi: string;
  };
  /** Chữ cho màn Hành trình — dòng thời gian giai đoạn / năm / tháng */
  hanhTrinh: {
    giaiDoanNhan: string;
    giaiDoanPhu: string;
    thangNhan: string;
    tuoiAm: string;
    chuDeCo: readonly string[];
    chuDeTrong: string;
    /** Câu thứ hai của một mốc: nét dùng được ở quãng đó, để mười mốc không giống hệt nhau */
    chuDeNet: readonly string[];
    nhipNhom: string;
    nhipTieuDe: string;
    nhipGiaiDoan: string;
    nhipNam: string;
    nhipThang: string;
  };
  tenCung: Record<string, string>;
}

/** Tên cung hiển thị trong Quick Read */
const TEN_CUNG_VI: Record<string, string> = Object.fromEntries(
  ['Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Điền Trạch', 'Quan Lộc', 'Nô Bộc', 'Thiên Di', 'Tật Ách', 'Tài Bạch', 'Tử Tức', 'Phu Thê', 'Huynh Đệ'].map(
    (k) => [k, k]
  )
);

/**
 * Nét của phụ tinh trọng yếu.
 *
 * Hai người cùng chính tinh thủ Mệnh vẫn sống rất khác nhau, và phần lớn khác
 * biệt nằm ở nhóm sao này. Bỏ chúng đi thì mọi bản luận đều na ná nhau — đó
 * chính là lý do bảng luận giải bản đầu bị chê là nông.
 *
 * Mỗi dòng viết ở dạng mệnh đề nối được vào sau "ở phần này, bạn còn…", nên
 * không có chủ ngữ và không tự kết câu.
 */
const PHU_TINH_VI: Record<string, string> = {
  'Tả Phù': 'thường có người đứng sau đỡ một tay đúng lúc cần, nhất là khi bạn không mở lời',
  'Hữu Bật': 'hay được giúp bởi những người vốn không nợ bạn gì — và thường là người bạn từng giúp trước đó',
  'Văn Xương': 'diễn đạt mạch lạc, nên chỗ nào cần viết ra hoặc trình bày là chỗ bạn có lợi thế',
  'Văn Khúc': 'nhạy với cái hay cái đẹp, và thuyết phục người khác bằng cảm giác nhiều hơn bằng lý lẽ',
  'Thiên Khôi': 'dễ gặp người đi trước sẵn lòng chỉ đường, thường ở tình huống rất tình cờ',
  'Thiên Việt': 'hay được cất nhắc bởi người có vị thế, nhưng thường muộn hơn bạn mong',
  'Lộc Tồn': 'giữ được phần mình một cách chắc chắn, đổi lại hay ngại mạo hiểm quá mức cần thiết',
  'Thiên Mã': 'khó ngồi yên một chỗ lâu; đổi chỗ, đổi việc, đổi cách làm là thứ giúp bạn bật lên',
  'Kình Dương': 'quyết liệt khi đã chọn, nhưng cái giá thường là va chạm với người xung quanh',
  'Đà La': 'hay bị kéo dài, dây dưa — chuyện đáng xong trong một tháng dễ thành nửa năm',
  'Hỏa Tinh': 'phản ứng rất nhanh khi bị thúc ép, nhưng độ bền mới là phần cần chủ động giữ',
  'Linh Tinh': 'âm ỉ khó chịu hơn là bùng nổ: thứ làm bạn mệt thường nhỏ mà kéo dài',
  'Địa Không': 'hay mất công cho những thứ cuối cùng không thành, nhưng cũng nhờ vậy mà nghĩ khác người',
  'Địa Kiếp': 'dễ mất mát bất ngờ ở chỗ bạn tưởng đã chắc, nên phần này không nên dồn hết trứng một giỏ',
  'Thiên Hình': 'giữ nguyên tắc chặt, và thường tự phạt mình nặng hơn người khác phạt bạn',
  'Thiên Riêu': 'nhạy chuyện tình cảm, dễ bị cuốn vào thứ mình biết là không nên',
  /*
   * Nhóm đào hoa và nhóm cô quả — thêm muộn, và việc thiếu chúng là một lỗ hổng
   * thật chứ không phải chuyện làm cho đủ bảng.
   *
   * `yeuToCuaCung` và `dauMocCuaCung` đều bỏ qua sao KHÔNG có nét viết sẵn, vì
   * đưa một cái tên không giải nghĩa được vào prompt là mở đường cho model tự
   * nghĩ nghĩa. Hệ quả đo được: người hỏi "có ai đang để ý tôi không" nhận về
   * một bài không hề nhắc tới Hồng Loan hay Đào Hoa đang đóng ở đâu — đúng nhóm
   * sao mà câu hỏi ấy hỏi tới. Engine không giấu chúng; nó chưa từng đọc được.
   */
  'Đào Hoa': 'dễ được để ý, và thường là được để ý trước khi bạn kịp chủ động gì',
  'Hồng Loan': 'chuyện đôi lứa ở phần này đến theo đường tự nhiên, ít phải sắp đặt',
  'Thiên Hỷ': 'hay có tin vui do người khác mang tới, không phải từ việc bạn tự xoay',
  'Cô Thần': 'dễ thấy một mình ngay giữa chỗ đông, và hay tự chọn đứng ngoài trước khi bị bỏ lại',
  'Quả Tú': 'giữ khoảng cách như một phản xạ, nên người muốn đến gần thường phải kiên nhẫn hơn mức thường',
  'Thiên Khốc': 'hay chạm lại chuyện cũ chưa xong, và nỗi buồn thường đến muộn hơn sự việc',
  'Thiên Hư': 'thấy trống ngay cả lúc không thiếu gì — đây là cảm giác, không phải hoàn cảnh',
  'Long Trì': 'được việc nhờ giữ được chừng mực, nhất là ở chỗ cần người biết điều',
  'Phượng Các': 'có gu và có duyên bề ngoài, nên bạn hay được chọn vì ấn tượng đầu',
  'Quốc Ấn': 'được giao phần việc có thực quyền, thường sớm hơn tuổi',
  'Ân Quang': 'hay được người khác nhớ tới lúc có cơ hội, kể cả khi bạn không xin',
  'Thiên Quý': 'gặp người sẵn lòng đỡ, và thường là người chẳng liên quan gì tới bạn trước đó',
  'Thiên Không': 'thứ tưởng nắm được hay hụt vào phút cuối, nên phần này đừng tính là đã xong',
  'Kiếp Sát': 'hay mất một thứ đúng lúc đang cần nó nhất, và thường mất vì chuyện ngoài tầm',
  'Phá Toái': 'việc ở phần này hay vỡ ở đoạn cuối, chỗ đáng lẽ chỉ còn hoàn thiện',
  'Hóa Lộc': 'phần này thường mở ra cơ hội thật, không phải cảm giác dễ chịu suông',
  'Hóa Quyền': 'phần này bạn nắm được quyền quyết, đổi lại là gánh trách nhiệm nặng hơn',
  'Hóa Khoa': 'phần này được người ngoài công nhận, tiếng tốt đến trước kết quả',
  'Hóa Kỵ': 'phần này hay vướng và hay phải làm lại, nhưng cũng là chỗ bạn học được nhiều nhất',

  /*
   * BỔ SUNG 20/09/2026 — 48 phụ tinh trước đây engine KHÔNG ĐỌC ĐƯỢC.
   *
   * Engine bỏ qua mọi sao không có nét viết sẵn, và đó là luật đúng: đưa một
   * cái tên không giải nghĩa được vào prompt là mở đường cho model tự nghĩ
   * nghĩa. Nhưng hệ quả không ai thấy là gần năm chục ngôi sao CÓ trên lá số
   * mà chưa bao giờ được đọc tới — engine không giấu chúng, nó chưa từng đọc
   * được chúng.
   *
   * Nặng nhất là vòng Thái Tuế: đó là nền của mọi câu luận theo NĂM, mà cả
   * mười hai sao của vòng ấy đều trống.
   */
  // Không ghi "năm nay": dòng này còn in cho năm khác năm đang chạy, câu dữ kiện đã nói rõ là năm nào
  'Thái Tuế': 'có việc phải đứng ra nói, ký hoặc chịu trách nhiệm trước nhiều người hơn thường lệ',
  'Thiếu Dương': 'có tin vui hoặc lời mời đến sớm hơn bạn kịp chuẩn bị, thường qua một người quen',
  'Tang Môn': 'dễ gặp chuyện phải chia tay, tiễn đi hoặc khép lại một thứ đã theo mình lâu',
  'Thiếu Âm': 'chuyện được giải quyết âm thầm, ít người biết, và bạn cũng không muốn kể ra',
  'Quan Phù': 'dễ vướng giấy tờ, hợp đồng hoặc một lần phải giải thích rõ ràng với bên thứ ba',
  'Tử Phù': 'một việc đang chạy bị dừng hẳn, và phần khó là chấp nhận rằng nó không quay lại',
  'Tuế Phá': 'kế hoạch đã xếp dễ bị cắt ngang giữa chừng, thường do phía ngoài chứ không do bạn',
  'Long Đức': 'gặp người đứng ra nói giúp đúng lúc căng nhất, và chuyện dịu đi nhanh hơn bạn nghĩ',
  'Bạch Hổ': 'chuyện đến gấp và ồn, hay phải xử lý ngay trong ngày thay vì để mai tính',
  'Phúc Đức': 'có chỗ dựa từ người nhà hoặc người trên, thường hiện ra lúc bạn không kịp xoay',
  'Điếu Khách': 'bị kéo vào chuyện của người khác, phải đi lại, thăm hỏi hoặc đứng ra đáp lời',
  'Trực Phù': 'việc phải làm đúng ngày, đúng giờ, không hoãn được, dù bạn đang bận thứ khác',
  'Bác Sĩ': 'hay được nhờ gỡ rối cho người khác, kể cả việc không thuộc phần mình',
  'Lực Sĩ': 'làm được nhiều việc nặng cùng lúc, nhưng ít khi nói ra là mình đang gánh',
  'Thanh Long': 'có quãng mọi thứ trôi hẳn: việc xong nhanh, người đúng, tiền về đúng hẹn',
  'Tiểu Hao': 'tiền ra lắt nhắt nhiều lần nhỏ, cuối tháng nhìn lại mới thấy hụt',
  'Tướng Quân': 'vào việc là dứt khoát, nhưng dễ nóng với người làm chậm hơn mình',
  'Tấu Thư': 'nói và viết có trọng lượng, hay là người được chọn để trình bày thay cả nhóm',
  'Phi Liêm': 'dễ bị nói sau lưng hoặc bị hiểu sai qua lời kể của người thứ ba',
  'Hỷ Thần': 'có chuyện vui nhỏ đến đúng lúc mệt, thường từ người thân chứ không từ công việc',
  'Bệnh Phù': 'mệt kéo dài hơn mức đáng có, và hay bỏ qua cho tới khi phải nghỉ hẳn',
  'Đại Hao': 'một khoản lớn ra khỏi tay trong thời gian ngắn, thường vì việc không lùi được',
  'Phục Binh': 'có người giữ ý không nói thẳng, nên chuyện lộ ra muộn hơn bạn cần biết',
  'Quan Phủ': 'dễ phải làm rõ đúng sai với bên có thẩm quyền, từ giấy tờ tới lời hứa cũ',
  'Tam Thai': 'được xếp vào nhóm có vai vế, dù bạn không chủ động xin chỗ đó',
  'Bát Tọa': 'chỗ ngồi của bạn trong nhóm ổn định, ít bị thay dù có xáo trộn quanh mình',
  'Thai Phụ': 'hay được người có chức trách để mắt tới, nhất là trong việc học và thi cử',
  'Phong Cáo': 'công của bạn được ghi lại bằng giấy trắng mực đen chứ không chỉ bằng lời',
  'Thiên Quan': 'hợp với việc có chức trách rõ, có người trên duyệt và có quy tắc để dựa',
  'Thiên Phúc': 'lúc khó thường có đường lui, và người giúp đến từ chỗ bạn không ngờ',
  'Hoa Cái': 'thích làm một mình theo cách riêng, nên dễ bị nhìn là khó gần dù không cố ý',
  'Thiên Tài': 'học nhanh nhiều thứ khác nhau, nhưng dễ dừng lại ngay khi vừa đủ dùng',
  'Thiên Thọ': 'giữ nhịp sống đều được lâu, và hồi lại nhanh hơn người cùng tuổi',
  'Thiên Trù': 'không thiếu ăn thiếu chỗ ở, và hay được mời, được đãi trong lúc khó',
  'Thiên Y': 'biết cách tự chăm mình và hay được chỉ đúng người, đúng thuốc khi cần',
  'Giải Thần': 'chuyện tưởng lớn thường được gỡ vào phút cuối, đôi khi chỉ nhờ một lời nói đúng chỗ',
  'Thiên Giải': 'có người đứng ra nhận giúp phần khó nhất, và bạn nhẹ đi mà không phải nhờ vả',
  'Địa Giải': 'việc rối tự hạ nhiệt sau ít ngày, miễn là bạn không cố xử lý ngay trong lúc nóng',
  'Thiên Đức': 'được người khác nể và nhường, thường vì bạn từng giữ lời trong một việc nhỏ',
  'Nguyệt Đức': 'có người phụ nữ trong nhà hoặc trong nhóm đứng ra đỡ đúng lúc bạn đuối',
  'Đường Phù': 'có quãng được nâng đỡ rõ, việc và người cùng thuận trong một khoảng ngắn',
  'Thiên La': 'thấy mình bị giữ lại một chỗ, muốn đi mà chưa đi được, thường vì ràng buộc cũ',
  'Địa Võng': 'nhiều việc nhỏ trói chân cùng lúc, gỡ được cái này thì cái kia lại níu',
  'Thiên Thương': 'dễ mất một khoản hoặc một người ở chỗ bạn đã đặt nhiều công sức',
  'Thiên Sứ': 'chuyện bất ngờ đến rất nhanh, thường đúng lúc bạn vừa thấy mọi thứ đã ổn',
  'Lưu Hà': 'dễ vướng chuyện liên quan tới nước, đi xa hoặc một lần chậm trễ ngoài ý muốn',
  // Sao an theo tháng và giờ sinh, không phải mốc của một năm: chủ giữ của và khép mình (Tử vi tổng hợp 2012, 2078)
  'Đẩu Quân': 'giữ của kỹ, cân nhắc trước khi tiêu, đổi lại ít giao thiệp và khó gần lúc đầu',
  // An theo can năm sinh nên là sao gốc, tên có chữ "lưu niên" nhưng không phải sao của năm đang xem
  'LN Văn Tinh': 'chuyện học, thi hoặc viết lách dễ có kết quả rõ hơn các mặt khác',
};

/**
 * Vòng Thái Tuế GỐC: nét cả đời (CELES-72, C4; viết lại từng sao ở CELES-87).
 * Bảng `netPhuTinh` của các sao này tả chuyện trong một năm (lưu Thái Tuế); sao gốc an
 * theo năm sinh thì mang nghĩa cả đời: người ở thế nào trước việc đời.
 *
 * Bốn bộ tam hợp của vòng là bốn thế, trong mỗi thế ba sao vẫn khác nhau. Đây là cách
 * xem của cụ Thiên Lương: "Tử vi nghiệm lý" 1974 trang 18–19 và "Tử Vi nghiệm lý toàn
 * thư" dòng 230–234. Trước CELES-87 cả ba sao dùng chung một câu, và câu của thế Tuế
 * Phá (Tuế Phá, Tang Môn, Điếu Khách) lại là nghĩa của thế Trực Phù.
 *
 * Câu không có chủ ngữ và đọc được ở mọi cung, vì Luận giải sâu in cho cung bất kỳ.
 */
export const VONG_THAI_TUE = [
  'Thái Tuế', 'Thiếu Dương', 'Tang Môn', 'Thiếu Âm', 'Quan Phù', 'Tử Phù',
  'Tuế Phá', 'Long Đức', 'Bạch Hổ', 'Phúc Đức', 'Điếu Khách', 'Trực Phù',
] as const;

function theoThe(the: [string, string, string, string]): Record<string, string> {
  // Bộ tam hợp của vòng: vị trí i, i+4, i+8 cùng một thế
  return Object.fromEntries(VONG_THAI_TUE.map((ten, i) => [ten, the[i % 4]]));
}

const THAI_TUE_GOC_VI: Record<string, string> = {
  // Thế Thái Tuế: đứng về lẽ phải, việc hợp ý mình
  'Thái Tuế': 'quen đứng ra nói thẳng và nhận phần việc có tên mình, nên dễ được tin mà cũng dễ va chạm',
  'Quan Phù': 'làm gì cũng cân nhắc kỹ, muốn đúng lý đúng lẽ rồi mới nhận, nên chắc mà không nhanh',
  'Bạch Hổ': 'đã cho là đúng thì làm tới cùng, được việc nhưng hay tự nhận gánh nặng',
  // Thế Thiếu Dương: nhanh và khôn hơn người, có Thiên Không đi kèm nên khôn quá thì mất
  'Thiếu Dương': 'nhanh ý, thấy việc sớm hơn người khác, nhưng khôn quá mà thiếu rộng lượng thì dễ mất lòng',
  'Tử Phù': 'có phần hơn người nhưng hay bị kẹt giữa chừng, phải gỡ rồi mới đi tiếp được',
  'Phúc Đức': 'được việc lâu dài nhờ ăn ở tử tế, hơn là nhờ nhanh tay hay khôn khéo',
  // Thế Tuế Phá: đối lại Thái Tuế, không vừa ý với cái đang có
  'Tuế Phá': 'không chịu nổi chuyện vô lý, hay muốn làm ngược lại cái đã sắp sẵn',
  'Điếu Khách': 'hay phải giải thích, thuyết phục để giữ phần mình, mà người nghe chưa chắc đã đồng ý',
  'Tang Môn': 'hay lo xa, gánh thêm phần lo của người khác mà ít khi thấy nhẹ lòng',
  // Thế Trực Phù: làm nhiều hơn hưởng, được bù bằng chữ "đức"
  'Trực Phù': 'bỏ công nhiều hơn phần được trả, hay chịu thiệt mà không nói ra',
  'Thiếu Âm': 'dễ tin người, nên hay chịu thiệt vì tin nhầm',
  'Long Đức': 'không hợp tranh giành, giữ phần mình hiền lành thì yên hơn là cố hơn thua',
};

/** Nét của một sao GỐC trên lá số: vòng Thái Tuế lấy nét cả đời, không lấy chuyện của một năm */
export function netSaoGoc(k: KhuonChu, ten: string): string | undefined {
  return k.netThaiTueGoc[ten] ?? k.netPhuTinh[ten];
}

/*
 * Nét theo CHIỀU (CELES-72, 12/11/2026). Nét trong PHU_TINH_* viết cho trạng thái
 * thường gặp của sao. Khi bộ đi cùng đảo chiều (sát tinh đắc có sao chỉ huy, Kỵ gặp
 * Nhật Nguyệt ở Sửu Mùi… ra 'thuan'; Lộc, Khoa, Xương Khúc gặp Kỵ hay Không Kiếp ra
 * 'can'), nét cũ đứng trong khuôn "được đỡ" / "dễ vướng" thành câu tự mâu thuẫn.
 * Hai bảng dưới thay nét cho đúng chiều; sao không có trong bảng thì giữ nét gốc.
 */
const NET_THUAN_VI: Record<string, string> = {
  'Kình Dương': 'quyết liệt và dám đứng ra nhận việc khó, sức mạnh ấy ở đây được dùng đúng chỗ',
  'Đà La': 'kiên trì, làm chậm mà chắc, việc đã nhận thì theo tới cùng',
  'Hỏa Tinh': 'bứt tốc rất nhanh khi cần, và sức nóng ấy được dẫn vào việc',
  'Linh Tinh': 'nhạy và bền trong im lặng, thường nhận ra chuyện trước người khác',
  'Địa Không': 'nghĩ khác người, dám bỏ lối cũ để tìm lối mới',
  'Địa Kiếp': 'dám làm lớn và chịu được biến động, cái mới hay đến từ chỗ người khác ngại',
  'Hóa Kỵ': 'phần này được để tâm kỹ, chỗ người khác bỏ qua thì bạn giữ lại và làm cho tới',
  'Cô Thần': 'quen tự lo liệu, giữ của và giữ việc chắc tay, ít phải nhờ ai',
  'Quả Tú': 'kín đáo và biết giữ, thứ đã có ở phần này ít khi để hao',
  'Thiên Không': 'ít bị vướng chuyện ốm đau, có gì cũng qua nhanh',
  'Kiếp Sát': 'gan dạ, dám nhận việc khó và việc nguy mà người khác né',
  'Phá Toái': 'dám phá lối cũ để làm lại, sức bật ở phần này mạnh hơn người thường',
};
/*
 * Nét khi sao đứng HAI MẶT hoặc chưa đủ bộ để nói tốt xấu (chuyên gia 12/11/2026): sáu phụ
 * tinh không có độ sáng mà nét gốc chỉ viết mặt xấu. Nêu tính chất, không phán.
 */
const NET_TRUNG_VI: Record<string, string> = {
  'Cô Thần': 'thích tự xoay xở một mình, có lúc là chỗ mạnh, có lúc thành xa người',
  'Quả Tú': 'giữ khoảng cách như một thói quen, kín đáo nhưng người khác cần thời gian mới gần được',
  'Thiên Không': 'lên nhanh mà xuống cũng nhanh, xoay xở giỏi nhưng khó giữ lâu thứ đã nắm',
  'Kiếp Sát': 'nóng và dám liều, có lúc là gan dạ, có lúc thành hấp tấp',
  'Phá Toái': 'hay muốn phá ra làm lại, việc đổi mới ở phần này có được có mất',
  'Lưu Hà': 'ăn nói sắc, giỏi lý lẽ, nhưng nên cẩn thận chuyện sông nước và đi xa',
};
const NET_CAN_VI: Record<string, string> = {
  'Lộc Tồn': 'phần mình giữ ở đây dễ hao, giữ chặt quá lại thành bó tay',
  'Hóa Lộc': 'cơ hội ở phần này có đến nhưng khó giữ lâu',
  'Hóa Quyền': 'muốn nắm quyền quyết ở phần này mà chưa đủ thế, dễ thành gồng',
  'Hóa Khoa': 'làm được mà ít người thấy, tiếng tốt ở phần này khó đến đúng lúc',
  'Văn Xương': 'giấy tờ, chữ nghĩa ở phần này dễ sơ suất, cần đọc kỹ trước khi ký',
  'Văn Khúc': 'lời nói hay mà dễ lệch ý, nói ra rồi mới thấy không như mình định',
};

/** Nét của một sao gốc theo CHIỀU nó đang đứng (thuan / can / yeu / hai-mat / trung) */
export function netSaoTheoChieu(k: KhuonChu, ten: string, chieu: string): string | undefined {
  if (chieu === 'thuan' && k.netTheoChieu.thuan[ten]) return k.netTheoChieu.thuan[ten];
  if ((chieu === 'can' || chieu === 'yeu') && k.netTheoChieu.can[ten]) return k.netTheoChieu.can[ten];
  if ((chieu === 'hai-mat' || chieu === 'trung') && k.netTheoChieu.trung[ten]) return k.netTheoChieu.trung[ten];
  return netSaoGoc(k, ten);
}

/*
 * SAO Ở CUNG NGƯỜI THÂN (CELES-17, 27/12/2026). Nét trong các bảng trên viết cho chính người xem, chủ ngữ
 * là "bạn". Năm cung dưới đây tả NGƯỜI KHÁC, đặt nguyên nét vào là tả nhầm người: sao ở cung bạn bè ra câu
 * "Bạn có hay thấy mình điềm tĩnh khi việc rối". Mã tự đổi chủ ngữ ở đây, không nhờ model đọc hộ.
 *
 * `dt` là chữ gọi lại ở các câu sau: cha mẹ thì không gọi "họ", con thì gọi là "con".
 */
export const NGUOI_CUA_CUNG: Record<string, { ten: string; dt: string }> = {
  'Phụ Mẫu': { ten: 'cha mẹ bạn', dt: 'cha mẹ' },
  'Huynh Đệ': { ten: 'anh chị em bạn', dt: 'họ' },
  'Nô Bộc': { ten: 'bạn bè và đồng nghiệp', dt: 'họ' },
  'Phu Thê': { ten: 'người bạn đời', dt: 'người ấy' },
  'Tử Tức': { ten: 'con cái bạn', dt: 'con' },
};

/*
 * Nét viết riêng khi sao tả người thân. Chữ "bạn" trong bảng này LÀ người xem. Chỉ nói tính nết và cách
 * cư xử với nhau; không suy ra ngoại tình, bệnh tật, mất mát hay tai nạn của người ấy (celes-domain 01/10).
 * Sao không có trong bảng thì lấy nét chung rồi đổi chủ ngữ.
 */
const NET_NGUOI: Record<string, string> = {
  'Phá Quân': 'sẵn sàng bỏ cách cũ để làm lại khi thấy nó không còn thuyết phục',
  'Tả Phù': 'hay đứng về phía bạn và đỡ một tay khi cần',
  'Hữu Bật': 'sẵn lòng giúp bạn, nhất là lúc bạn không tiện mở lời',
  'Văn Xương': 'thiên về chữ nghĩa, học hành, nói năng mạch lạc',
  'Văn Khúc': 'khéo nói, nhạy với cái hay cái đẹp',
  'Thiên Khôi': 'sáng láng, dễ được người đi trước chỉ đường',
  'Thiên Việt': 'được người có vị thế nể và cất nhắc',
  'Lộc Tồn': 'biết giữ của và lo xa, đổi lại hay dè dặt, ít mở lòng',
  'Thiên Mã': 'hay đi, hay đổi chỗ, nên gần nhau theo từng đợt hơn là đều đặn',
  'Kình Dương': 'thẳng và cứng, nên dễ va chạm khi trái ý nhau',
  'Đà La': 'hay để chuyện không vui kéo dài mà không nói thẳng',
  'Hỏa Tinh': 'nóng nhanh, dễ to tiếng vì chuyện nhỏ',
  'Linh Tinh': 'bực thì giữ trong lòng, lâu ngày mới nói ra',
  'Địa Không': 'hay đổi ý bất chợt, chuyện hẹn với nhau dễ hụt vào phút cuối',
  'Địa Kiếp': 'gắn với những thay đổi bất ngờ, việc chung nên có sẵn đường lùi',
  // Hai chính tinh có nét chung nói về vai trò trong nhóm; tả người nhà thì nói thẳng về người ấy
  'Thiên Phủ': 'giữ được bình tĩnh và là chỗ người khác tìm đến khi rối',
  'Thiên Lương': 'điềm tĩnh khi việc rối và thường là chỗ dựa cho người khác',
  'Thiên Hình': 'giữ nguyên tắc chặt, khen ít mà nhắc nhiều',
  'Thiên Riêu': 'sống tình cảm, nhạy và dễ mềm lòng',
  'Đào Hoa': 'có duyên, dễ được người khác để ý',
  'Hồng Loan': 'duyên dáng, dễ gần, được nhiều người mến',
  'Thiên Hỷ': 'vui vẻ, hay mang tin vui tới cho bạn',
  'Cô Thần': 'sống khép, ít mở lời trước',
  'Quả Tú': 'giữ khoảng cách như một thói quen, cần thời gian mới gần được',
  'Thiên Khốc': 'hay nghĩ ngợi, chuyện buồn thường giữ trong lòng',
  'Thiên Hư': 'hay lo xa, dễ thấy trống trải dù không thiếu gì',
  'Ân Quang': 'hay nhớ tới bạn lúc có cơ hội, kể cả khi bạn không nhờ',
  'Thiên Quý': 'tốt bụng, đỡ bạn mà không tính toán',
  'Thiên Không': 'khó đoán, chuyện đã hẹn với nhau chưa chắc giữ được tới cùng',
  'Kiếp Sát': 'nóng và dám liều, có lúc gan dạ, có lúc hấp tấp',
  'Phá Toái': 'hay đổi ý giữa chừng, việc chung dễ phải làm lại',
  'Hóa Lộc': 'rộng rãi với bạn, qua lại với nhau thường có lợi',
  'Hóa Quyền': 'có tiếng nói nặng trong chuyện chung',
  'Hóa Khoa': 'được người ngoài nể, lời nói ra có người nghe',
  'Hóa Kỵ': 'dễ có hiểu lầm với bạn, nhiều chuyện phải nói lại mới xong',
  'Lưu Hà': 'ăn nói sắc, giỏi lý lẽ, nên cãi nhau thì khó nhường',
};
/** Cùng bảng trên, khi sao ấy ở đây đọc thuận. Sao dữ đọc thuận mà không có ở đây thì lấy `NET_THUAN_VI`. */
const NET_NGUOI_THUAN: Record<string, string> = {
  'Hóa Kỵ': 'để tâm rất kỹ, chỗ người khác bỏ qua thì vẫn giữ lại và làm cho tới',
  'Quả Tú': 'kín đáo và biết giữ, nói ít mà đáng tin',
  'Thiên Không': 'xoay xở nhanh, chuyện khó mấy cũng tìm ra lối',
};
/** Cùng bảng trên, khi sao tốt ấy bị bộ sao đi cùng làm hỏng (chiều 'can' / 'yeu') */
const NET_NGUOI_CAN: Record<string, string> = {
  'Lộc Tồn': 'biết giữ của mà vẫn dễ hao, nên chuyện tiền bạc với nhau cần rạch ròi',
  'Hóa Lộc': 'có lòng với bạn nhưng giúp được ít hơn mong đợi',
  'Hóa Quyền': 'muốn quyết thay người khác mà chưa đủ sức, dễ thành áp đặt',
  'Hóa Khoa': 'làm được việc mà ít người thấy',
  'Văn Xương': 'dễ sơ suất chuyện giấy tờ, viết một đằng người khác hiểu một nẻo',
  'Văn Khúc': 'nói hay mà dễ lệch ý, nói ra rồi mới thấy không như mình định',
};

/** Đổi chữ "bạn" (người xem) trong một nét sang người của cung ấy; "bạn bè", "bạn đời", "kết bạn" giữ nguyên */
export function doiSangNguoi(tenCung: string, cau: string): string {
  const n = NGUOI_CUA_CUNG[tenCung];
  if (!n) return cau;
  const tu = cau.replace(/^bạn /, '').split(' ');
  return tu
    .map((x, i) => {
      const m = /^bạn([.,;:!?]*)$/.exec(x);
      if (!m || tu[i - 1] === 'kết' || (!m[1] && /^(bè|đời|thân|học)/.test(tu[i + 1] ?? ''))) return x;
      return `${n.dt}${m[1]}`;
    })
    .join(' ');
}

/** Câu nói về chính người xem dù sao đóng ở cung người khác (Thiên Thương luôn ở cung bạn bè): giữ chữ "bạn" */
const NET_CUA_NGUOI_XEM = new Set(['Thiên Thương']);

/** Sao này có câu viết riêng cho người thân không */
export const coNetNguoi = (tenSao: string) => Boolean(NET_NGUOI[tenSao]);

/**
 * Sao mà lời sẵn có kể một CHUYỆN XẢY RA (ốm, hao tiền, vướng giấy tờ, được đỡ), không phải một nét người.
 * Đổi chủ ngữ những câu ấy sang cha mẹ hay con là phán việc riêng của người vắng mặt, không sách nào cho
 * căn cứ từ lá số người xem. Ở cung người thân chỉ nêu tên sao, không kèm nghĩa.
 */
const KE_CHUYEN = new Set([
  'Thanh Long', 'Tiểu Hao', 'Đại Hao', 'Phi Liêm', 'Hỷ Thần', 'Bệnh Phù', 'Phục Binh', 'Quan Phủ',
  'Thiên Phúc', 'Thiên Thọ', 'Thiên Trù', 'Thiên Y', 'Giải Thần', 'Thiên Giải', 'Địa Giải', 'Nguyệt Đức',
  'Đường Phù', 'Thiên La', 'Địa Võng', 'Thiên Sứ', 'LN Văn Tinh',
]);
export const taDuocNguoi = (tenSao: string) => coNetNguoi(tenSao) || !KE_CHUYEN.has(tenSao);

/**
 * Nét của một sao khi nó tả người thân. `net` là nét đã chọn theo chiều (`netSaoTheoChieu`) hoặc nét chính tinh;
 * sao có câu viết riêng thì lấy câu ấy, không thì đổi chủ ngữ của `net`.
 */
export function netNguoi(tenCung: string, tenSao: string, net: string, chieu = 'trung'): string {
  if (!NGUOI_CUA_CUNG[tenCung] || NET_CUA_NGUOI_XEM.has(tenSao)) return net;
  if ((chieu === 'can' || chieu === 'yeu') && NET_NGUOI_CAN[tenSao]) return NET_NGUOI_CAN[tenSao];
  if (chieu === 'thuan') {
    if (NET_NGUOI_THUAN[tenSao]) return NET_NGUOI_THUAN[tenSao];
    if (NET_THUAN_VI[tenSao]) return doiSangNguoi(tenCung, NET_THUAN_VI[tenSao]);
  }
  return NET_NGUOI[tenSao] ?? doiSangNguoi(tenCung, net);
}

/** Vòng Tràng Sinh — nhịp sinh khí của cung, đọc như giai đoạn của một chu kỳ */
const TRANG_SINH_VI: Record<string, string> = {
  'Trường Sinh': 'đang ở đầu một chu kỳ: chưa có gì rõ hình, nhưng đây là lúc gieo thì dễ mọc',
  'Mộc Dục': 'đang ở đoạn dễ phân tâm, thứ mới mẻ hấp dẫn hơn thứ đang dở',
  'Quan Đới': 'đang lên dần, sức bắt đầu đủ để nhận việc lớn hơn',
  'Lâm Quan': 'đang ở đoạn sung sức nhất của chu kỳ, làm được nhiều hơn bình thường',
  'Đế Vượng': 'đang ở đỉnh: mạnh, nhưng cũng là lúc dễ chủ quan nhất',
  'Suy': 'đang xuống dốc nhẹ, nên giữ hơn là mở thêm',
  'Bệnh': 'đang đuối sức, nên thứ gắng quá mức ở đây thường đòi bù lại về sau',
  'Tử': 'đang ở đáy chu kỳ, chuyện cũ khó kéo lại — thường là lúc nên buông',
  'Mộ': 'đang ở đoạn cất giữ: hợp với tích luỹ và sắp xếp hơn là bung ra',
  'Tuyệt': 'đang ở chỗ đứt đoạn, thứ gì đứt ở đây thường không nối lại như cũ',
  'Thai': 'đang manh nha một hướng mới, chưa thành hình nhưng đã bắt đầu',
  'Dưỡng': 'đang ở đoạn nuôi dưỡng, làm chậm mà chắc thì về sau đỡ phải sửa',
};

export const KHUON: Record<NgonNguDoc, KhuonChu> = {
  vi: {
    netSao: NET_VI,
    netPhuTinh: PHU_TINH_VI,
    netThaiTueGoc: THAI_TUE_GOC_VI,
    netTheoChieu: { thuan: NET_THUAN_VI, can: NET_CAN_VI, trung: NET_TRUNG_VI },
    netTrangSinh: TRANG_SINH_VI,
    chuDeCung: CHU_DE_VI,
    doSang: DO_SANG_VI,
    netLaCau: true,
    noiVaiVe: ' ',
    noiVeCuoi: ' ',
    noiVeCuoiKhongGach: ' ',
    diemNoiBat: {
      nhom: 'Điểm nổi bật',
      tieuDe: 'Điểm mạnh của bạn',
      tieuDeTrong: 'Bạn linh hoạt trong cách thể hiện bản thân',
      trong:
        'Cung Mệnh của bạn không có chính tinh tọa thủ, còn gọi là Mệnh vô chính diệu. Khi luận giải, cần xét thêm các chính tinh ở cung đối diện để hiểu rõ hơn về tính cách. Theo cách đọc này, bạn có thể dễ thích nghi với hoàn cảnh và bộc lộ những nét khác nhau khi ở trong những môi trường khác nhau.',
    },
    dieuThuongCan: {
      nhom: 'Điều bạn thường cần',
      tieuDe: 'Điều giúp bạn thấy dễ chịu hơn',
      mo: '{net}',
      moTrong: '{chuDe} là những điều bạn dành nhiều tâm sức.',
      dong: ' {chuDe} là những điều bạn dành nhiều tâm sức.',
    },
    giaiDoan: {
      nhom: 'Giai đoạn hiện tại',
      tieuDe: 'Điều đáng chú ý trong năm {nam}',
      daiVan: 'Trong giai đoạn này, bạn quan tâm nhiều hơn đến {chuDe}.',
      nam: 'Riêng năm {nam}, sự chú ý có thể hướng nhiều hơn đến {chuDe}.',
      nhacXuHuong:
        'Đây là những chủ đề có thể được bạn quan tâm hơn, không có nghĩa một sự việc cụ thể chắc chắn sẽ xảy ra.',
    },
    linhVuc: {
      congViecNhom: 'Về công việc',
      tinhCamNhom: 'Về chuyện tình cảm',
      congViecTieuDe: 'Cách bạn thường vận hành trong công việc',
      tinhCamTieuDe: 'Cách bạn thường ở cạnh một người',
      co: 'Ở phần {chuDe}, nét nổi lên là: {net}.',
      trong:
        'Phần {chuDe} trong lá số của bạn không có chính tinh nào đóng, nên nét ở đây mượn từ cung đối diện — thường khiến bạn linh hoạt, nhưng cũng dễ thấy mình thay đổi tuỳ hoàn cảnh và tuỳ người.',
    },
    canCu: {
      cungTai: '{ten} tại {chi}',
      cungTaiY:
        'Trong lá số, {ten} rơi vào vị trí {chi}. Đây là điểm xuất phát để đọc mọi thứ còn lại.',
      saoDong: '{sao} {sang}',
      saoDongY:
        '{sao} đóng tại đây ở mức {sang} — mức này cho biết nét của sao thể hiện rõ hay bị kìm lại.',
      saoDongTrong: '{sao} đóng tại đây.',
      tuHoaY:
        '{sao} làm lệch cách nét trên biểu hiện ra, nên cùng một bộ sao vẫn cho ra trải nghiệm khác nhau.',
      tuanTriet: 'Có {ten} tại cung này',
      tuanTrietY: '{ten} chặn bớt cung nó đóng: sao đang thuận thì giảm phần tốt, sao đang khó thì thường bớt nặng.',
      thanCu: 'Thân cư {cung}',
      thanCuY:
        'Cung Thân cho biết phần đời bạn dồn sức vào nhiều nhất, thường rõ dần từ tuổi trung niên. Của bạn rơi vào {cung}.',
      giaiDoanTuoi: 'Giai đoạn {tu}–{den} tuổi ở {cung}',
      giaiDoanTuoiY:
        'Lá số chia đời thành các giai đoạn 10 năm. Giai đoạn bạn đang đi qua rơi vào cung {cung} ({chi}), nên chủ đề của cung đó nổi rõ hơn bình thường.',
      namUngVao: 'Năm {nam} ứng vào {cung}',
      namUngVaoY:
        'Mỗi năm ứng vào một cung khác nhau. Năm {nam} (tuổi âm {tuoi}) rơi vào cung {cung}, nên chủ đề của cung này dễ được nhắc tới trong năm.',
      thangUngVao: 'Tháng {thang} ứng vào {cung}',
      thangUngVaoY:
        'Trong một năm, mỗi tháng lại ứng vào một cung. Tháng {thang} năm {nam} rơi vào cung {cung}, nên chuyện của cung đó dễ nổi lên trong khoảng thời gian ngắn này.',
    },
    luanHan: {
      nhipTien: 'Tiến',
      nhipGiu: 'Giữ nhịp',
      nhipRaSoat: 'Rà soát',
      nhipThuHep: 'Thu hẹp',
      /*
       * Bốn câu này người dùng đọc thẳng trên màn Hành trình, nên chúng phải là
       * tiếng Việt chứ không phải sổ sách của engine.
       *
       * Bản cũ viết "các yếu tố thuận đang nhiều hơn yếu tố cản" — đúng về mặt
       * kế toán và vô nghĩa với người đọc: "yếu tố" là yếu tố nào, và họ tra ở
       * đâu? Cùng một lỗi đã rò ra mặt trước ở khối chat, và nó có gốc ở đây.
       */
      nhipTienMo:
        'Quãng này mở hơn là khép: việc đẩy ra thường có chỗ đi, ít gặp cửa đóng. Đẩy đúng chỗ bạn vốn mạnh thì đi được xa hơn bình thường.',
      nhipTienNheMo:
        'Quãng này nghiêng về mở, dù không phải chỗ nào cũng trơn. Chọn một hai việc chắc tay mà đẩy sẽ hợp hơn đẩy tất cả cùng lúc.',
      nhipGiuMo:
        'Không có chiều nào thắng hẳn chiều nào. Giữ nguyên guồng đang chạy thường có lợi hơn mở thêm một mặt trận mới.',
      nhipRaSoatMo:
        'Có vài chỗ cần kiểm lại trước khi đi tiếp. Không phải dừng, mà là xem lại thứ mình đang dựa vào.',
      nhipThuHepMo:
        'Quãng này khép hơn là mở: việc dễ tắc ở đoạn giữa, và thứ đang dàn mỏng là thứ tốn sức nhất. Thu gọn lại thường đỡ mệt hơn cố giữ hết.',
      chuDeChinh: 'Chủ đề chính',
      tieuDeGiaiDoan: 'Một quãng dài nghiêng về {chuDe}',
      tieuDeNam: 'Năm {nam}: {chuDe} là thứ dễ nổi lên',
      tieuDeThang: 'Tháng {thang}/{nam}: nhịp ngắn xoay quanh {chuDe}',
      subline:
        'Dưới đây là điều đáng chú ý trong quãng này, và những gì đã dẫn Celes tới nhận định đó.',
      tanDung: 'Nên tận dụng',
      luuY: 'Nên lưu ý',
      tanDungTrong:
        'Quãng này không có chỗ dựa nào nổi hẳn lên — thường là lúc kết quả đến từ việc làm đều, không từ cơ hội bất ngờ.',
      luuYTrong:
        'Không có chỗ vướng nào nổi hẳn lên. Điều dễ hỏng nhất trong một quãng như vậy lại là chủ quan.',
      nhipHanhDong: 'Nhịp hành động',
      nhomTongHop: 'Nếu ghép lại',
      nenLop: 'Nền của quãng này',
      lopDaiVan: 'Quãng {tu}–{den} tuổi tại {cung}',
      lopNam: 'Năm {nam} tại {cung}',
      lopThang: 'Tháng {thang} tại {cung}',
      nhomLop: 'Lớp đang xét',
      nhomCung: 'Cung trọng tâm',
      nhomSao: 'Chính tinh / phụ tinh',
      nhomTamPhuong: 'Tam phương tứ chính',
      nhomTuHoa: 'Tứ Hóa',
      nhomVongSao: 'Tuần / Triệt / lưu tinh',
      nhomQuyTac: 'Nguồn quy tắc',
      quyTacMo:
        'Bộ quy tắc và phiên bản đã dùng để tính quãng này. Ghi lại để kết quả đọc lại về sau vẫn tái lập được.',
      linhVuc: {
        'cong-viec': { nhan: 'Công việc & định hướng', cung: 'Quan Lộc' },
        'tai-chinh': { nhan: 'Tài chính', cung: 'Tài Bạch' },
        'tinh-cam': { nhan: 'Tình cảm & quan hệ', cung: 'Phu Thê' },
        'gia-dinh': { nhan: 'Gia đình', cung: 'Phụ Mẫu' },
        'suc-khoe': { nhan: 'Sức khoẻ & năng lượng', cung: 'Tật Ách' },
        'tinh-than': { nhan: 'Đời sống tinh thần', cung: 'Phúc Đức' },
      },
      taiO: 'tại',
      netThuan: [
        'Ở phần {chuDe}, thứ đang đỡ bạn là chuyện {net}.',
        'Phần {chuDe} đang có chỗ dựa: {net}.',
        'Cái chạy thuận trong quãng này nằm ở {chuDe}, cụ thể là {net}.',
      ],
      netCan: [
        'Ở phần {chuDe}, chỗ dễ vướng là chuyện {net}.',
        'Phần {chuDe} là nơi phải giữ ý: {net}.',
        'Chỗ tiêu sức trong quãng này nằm ở {chuDe}, cụ thể là {net}.',
      ],
      netCanChinh: [
        'Ở phần {chuDe}, chỗ cần canh là lúc quá tay với nét {net}.',
        'Phần {chuDe} vướng không phải vì thiếu sức, mà vì dùng quá liều cái nết {net}.',
        'Trong quãng này, {chuDe} là nơi điểm mạnh dễ quay ra làm khó chính bạn: {net}.',
      ],
      chamVao: [
        ' Đây là một trong những phần có nhiều chuyển động của quãng này.',
        ' Quãng này chạm thẳng tới đây, nên chuyện ở phần này dễ hiện ra rõ.',
        ' Thay đổi ở phần này dễ nhận ra trong quãng này.',
      ],
      khongChamVao: [
        ' Thay đổi ở đây thường đến từ từ, không dồn dập.',
        ' Phần này không phải nơi xáo trộn nhiều trong quãng này.',
        ' Đây chưa phải phần thay đổi nhiều nhất của quãng này.',
      ],
      tuanTrietCau: '{ten} đóng tại {cung} bẻ bớt phần tốt của sao sáng ở đó — {chuDe} thường chậm hiện ra đúng lúc cần',
      tuanTrietGiaiCau: '{ten} đóng tại {cung} giải bớt phần khó của sao hãm ở đó — {chuDe} nhẹ hơn mức các sao ấy báo',
      tuanTrietChanCau: '{ten} đóng tại {cung} chắn luôn điều tốt từ ngoài tới, nên {chuDe} cần đi chậm và chắc',
      tuanTrietTatAchCau: '{ten} đóng tại {cung}: bệnh nặng, tai nạn lớn được giảm nhẹ. Có dấu hiệu bất thường thì vẫn nên đi khám',
      linhVucCo: [
        '{trangThai}.{them}',
      ],
      linhVucTrong: 'Phần {nhan} không đọc được từ lá số này.',
      /*
       * Những câu này hiện thẳng trên màn Hành trình, mỗi lĩnh vực một câu, dưới tên lĩnh vực.
       * Viết riêng từng lĩnh vực: một câu chung "việc ở đây hay tắc ở đoạn giữa" đứng dưới
       * Sức khoẻ hay Gia đình là câu vô nghĩa (CELES-29).
       *
       * Bản cũ viết "các yếu tố đang đỡ nhiều hơn cản" — người đọc không tra
       * được "yếu tố" nào và không đối chiếu được gì. Cổng ngôn ngữ giờ CHẶN
       * đúng cách nói ấy, và bộ kiểm bắt được nó ở chính đây.
       *
       * Viết lại thành thứ QUAN SÁT ĐƯỢC: nói việc ở phần đó chạy ra sao, chứ
       * không nói về sổ sách của engine.
       */
      trangThaiTheoLinhVuc: {
        'cong-viec': {
          'thuan-ro': 'Công việc đang thuận: việc bạn đưa ra dễ được nhận, công bỏ ra thấy được kết quả',
          'thuan-nhe': 'Công việc khá thuận, phần lớn việc đi đến nơi dù vẫn có đoạn phải làm lại',
          'can-bang': 'Công việc chưa nghiêng hẳn về thuận hay vướng, kết quả tuỳ nhiều vào cách bạn làm',
          'can-nhe': 'Công việc hơi vướng: dễ chậm hơn dự tính và hay phải sửa lại giữa chừng',
          'can-ro': 'Công việc vướng rõ: dễ chậm, dễ bị đổi ý, nên chừa thêm thời gian cho việc quan trọng',
        },
        'tai-chinh': {
          'thuan-ro': 'Tiền bạc đang thuận: tiền vào đều hơn và dễ giữ lại hơn',
          'thuan-nhe': 'Tiền bạc khá thuận: thu chi dễ thở hơn, dù vẫn có lúc phải chi ngoài dự tính',
          'can-bang': 'Tiền bạc chưa nghiêng hẳn về thuận hay vướng, giữ được bao nhiêu tuỳ nhiều vào cách bạn chi',
          'can-nhe': 'Tiền bạc hơi vướng: tiền dễ về chậm hơn hẹn, hoặc vào rồi lại ra nhanh',
          'can-ro': 'Tiền bạc vướng rõ: dễ hụt khoản đang chờ hoặc phải chi ngoài dự tính, nên giữ sẵn một khoản phòng khi cần',
        },
        'tinh-cam': {
          'thuan-ro': 'Tình cảm đang thuận: dễ hiểu nhau, chuyện để lâu cũng dễ nói ra hơn',
          'thuan-nhe': 'Tình cảm khá thuận, dễ nhường nhau hơn dù vẫn có lúc lệch ý',
          'can-bang': 'Tình cảm chưa nghiêng hẳn về thuận hay vướng, gần hay xa tuỳ nhiều vào cách nói với nhau',
          'can-nhe': 'Tình cảm hơi vướng: dễ hiểu lầm, chuyện nhỏ cũng có thể phải nói đi nói lại',
          'can-ro': 'Tình cảm vướng rõ: dễ giận nhau hoặc xa cách, chuyện lớn nên nói kỹ trước khi quyết',
        },
        'gia-dinh': {
          'thuan-ro': 'Chuyện cha mẹ, gia đình đang thuận: trong nhà dễ đồng lòng, lúc cần thì có người đỡ',
          'thuan-nhe': 'Chuyện cha mẹ, gia đình khá thuận, có việc thì vẫn ngồi lại nói được với nhau',
          'can-bang': 'Chuyện cha mẹ, gia đình chưa nghiêng hẳn về thuận hay vướng, êm hay không tuỳ nhiều vào cách mỗi người nhường nhau',
          'can-nhe': 'Chuyện cha mẹ, gia đình hơi vướng: dễ khác ý với người lớn, hoặc có việc nhà cần bạn để tâm thêm',
          'can-ro': 'Chuyện cha mẹ, gia đình vướng rõ: dễ bất đồng hoặc phải gánh thêm việc nhà, nên chia việc sớm với người thân',
        },
        'suc-khoe': {
          'thuan-ro': 'Sức khoẻ đang ổn: ngủ nghỉ đủ là lại sức nhanh',
          'thuan-nhe': 'Sức khoẻ khá ổn, có lúc xuống sức nhưng lấy lại được',
          'can-bang': 'Sức khoẻ chưa nghiêng hẳn về bên nào, khoẻ hay mệt tuỳ nhiều vào giấc ngủ và giờ giấc',
          'can-nhe': 'Sức khoẻ hơi yếu đi: dễ mệt và lâu lại sức hơn thường ngày',
          'can-ro': 'Sức khoẻ là phần cần giữ: dễ xuống sức, thấy mệt kéo dài thì nên nghỉ sớm và đi khám',
        },
        'tinh-than': {
          'thuan-ro': 'Tinh thần đang nhẹ: dễ thấy yên trong lòng, họ hàng cũng là chỗ dựa được',
          'thuan-nhe': 'Tinh thần khá nhẹ, có lúc lo nghĩ nhưng gỡ ra được',
          'can-bang': 'Tinh thần chưa nghiêng hẳn về bên nào, yên hay bận lòng tuỳ nhiều vào việc bạn có chừa thời gian cho mình không',
          'can-nhe': 'Tinh thần hơi nặng: dễ lo nghĩ nhiều, khó thấy yên dù việc bên ngoài vẫn chạy',
          'can-ro': 'Tinh thần là phần nặng rõ: dễ lo âu hoặc thấy một mình, nên có người để nói chuyện',
        },
      },
      khongThayTheYTe: 'Phần sức khoẻ nói về nhịp sống và mức năng lượng, không thay thế tư vấn y tế.',
    },
    luanSau: {
      linhVuc: {
        'tinh-cach': {
          nhom: 'Tính cách',
          tieuDe: 'Khí chất và cách bạn phản ứng',
          cauHoi: 'Giải thích cung Mệnh của tôi theo cách dễ hiểu.',
        },
        'cong-viec': {
          nhom: 'Công việc & định hướng',
          tieuDe: 'Môi trường nào khiến bạn phát huy được',
          cauHoi: 'Tôi dễ mắc kẹt ở đâu trong công việc?',
        },
        'tai-loc': {
          nhom: 'Tài lộc',
          tieuDe: 'Cách bạn tạo ra và giữ nguồn lực',
          cauHoi: 'Tôi đang mất cân bằng ở đâu về tiền bạc?',
        },
        'tinh-duyen': {
          nhom: 'Tình duyên',
          tieuDe: 'Cách bạn gắn kết với một người',
          cauHoi: 'Tình cảm hiện tại đang cho tôi bài học gì?',
        },
        'gia-dao': {
          nhom: 'Gia đạo',
          tieuDe: 'Vai trò bạn thường đảm nhận trong nhà',
          cauHoi: 'Tôi đang gánh vai trò gì trong gia đình mà không nhận ra?',
        },
        'quan-he': {
          nhom: 'Quan hệ xã hội',
          tieuDe: 'Cách bạn đứng giữa những người xung quanh',
          cauHoi: 'Kiểu quan hệ nào đang tiêu hao năng lượng của tôi?',
        },
        'van-han': {
          nhom: 'Giai đoạn hiện tại',
          tieuDe: 'Nhịp bạn đang đi qua',
          cauHoi: 'Giai đoạn này tôi nên ưu tiên điều gì?',
        },
        'phat-trien': {
          nhom: 'Gợi ý phát triển',
          tieuDe: 'Chỗ đáng rèn nếu muốn đi xa hơn',
          cauHoi: 'Điểm mạnh nào của tôi đang bị bỏ quên?',
        },
      },
      ketLuanCo: [
        'Ở phần {chuDe}, nét rõ nhất của bạn là {net}.',
        'Nói về {chuDe}: điều dễ thấy nhất ở bạn là {net}.',
        'Khi chuyện chạm tới {chuDe}, thứ nổi lên trước tiên là {net}.',
        'Về {chuDe}, một nét khá rõ trong cách bạn vận hành là {net}.',
      ],
      ketLuanTrong:
        'Phần {chuDe} của bạn không có sao chính nào đóng, nên nét ở đây mượn từ cung đối diện.',
      doanNet: [
        'Trong đời sống hằng ngày, điều đó hiện ra thành việc {net}.',
        'Nét ấy không đứng một mình: nó đi cùng chuyện {net}.',
        'Kéo theo đó là việc {net}.',
        'Đủ lâu thì nó thành nếp: {net}.',
      ],
      doanCan: [
        'Thiếu điều kiện sau thì nét mạnh ở trên chùng xuống rất nhanh: {can}.',
        'Cái giá phải trả là một điều kiện bạn hiếm khi nói ra: {can}.',
        'Muốn nét trên bền chứ không bật lên từng đợt, bạn cần {can}.',
        'Phần này mạnh hay yếu không do sao quyết, mà do bạn có được {can}.',
      ],
      doanSangRo: [
        'Vì ở mức {sang}, nó lộ ra sớm và gần như không cần hoàn cảnh thuận — người ngoài thường thấy trước cả bạn.',
        'Ở mức {sang}, phần này đã thành nếp từ sớm chứ không phải thứ bạn phải tập.',
        'Độ sáng {sang} khiến nó bật ra mặc định, kể cả những lúc bạn không định thể hiện.',
        'Mức {sang} nghĩa là nó chạy được cả khi bạn đang cạn sức, nên bạn ít khi nhận ra mình đang dùng nó.',
        'Đủ {sang} để không phải gồng: thứ người khác phải cố thì ở bạn là mặc định.',
        'Với mức {sang}, nét này ổn định tới mức bạn dễ tưởng ai cũng như vậy.',
      ],
      doanSangKim: [
        'Chỉ ở mức {sang} nên nó có thật mà hay bị hoàn cảnh chặn lại — cảm giác muốn một đằng làm được một nẻo là chuyện quen thuộc.',
        'Ở mức {sang}, phần này còn là tiềm năng hơn là nếp sẵn: nó cần đúng hoàn cảnh mới bật ra.',
        'Độ sáng {sang} bắt phần này trả giá bằng thời gian trước khi thành hình, nên đừng đọc sự chậm ấy thành thiếu năng lực.',
        'Ở mức {sang}, nét này phải có hoàn cảnh đỡ mới ra được — nên nó hay bị hiểu nhầm là bạn không có.',
        'Mức {sang} không làm mất nét ấy, nó chỉ làm nét ấy tới muộn hơn người khác vài năm.',
        'Vì {sang}, phần này chạy dưới ngưỡng người ngoài nhìn thấy, kể cả khi bạn đang dùng nó nhiều nhất.',
      ],
      doanTuHoa:
        'Có {sao} rơi vào đây, nên cùng một bộ sao vẫn cho ra trải nghiệm khác: phần này thường đậm hơn, hoặc lệch đi so với mức bình thường.',
      doanTuHoaRo: 'Có {sao} rơi vào đây: {net}.',
      doanTuanTriet:
        'Có {ten} đóng ở đây, làm dịu cả mặt tốt lẫn mặt khó, nên phần này thường hiện ra chậm và nhẹ hơn.',
      doanTuanTrietGiai:
        'Có {ten} đóng ở đây và giải bớt phần khó, nên chuyện ở phần này nhẹ hơn mức các sao báo.',
      doanTuanTrietBe:
        'Có {ten} đóng ở đây, bẻ bớt phần tốt của các sao đang thuận, nên phần này hay đến muộn: nhiều người phải qua một quãng chệch nhịp rồi mới thấy rõ mình thế nào ở chỗ này.',
      doanTuanTrietChan:
        'Có {ten} đóng ở đây trong khi cung không có chính tinh mà sẵn có sao xấu, nên điều tốt từ bên ngoài khó tới, cái sẵn có cũng khó phát huy. Đây là chỗ nên đi chậm và chắc.',
      doanTuanTrietTatAch:
        'Có {ten} đóng ở đây, giúp bệnh nặng, tai nạn lớn được giảm nhẹ. Như vậy không có nghĩa là không bao giờ ốm, và giảm tới đâu còn tuỳ cả lá số. Có dấu hiệu bất thường thì nên đi khám.',
      doanTamPhuong:
        'Phần này không đứng một mình: nó nhận ảnh hưởng từ {hoTro}, và {xung} ở phía đối diện chiếu sang.',
      doanTrong:
        'Vì mượn nét từ cung đối diện nên bạn thường linh hoạt ở phần này, nhưng cũng dễ thấy mình thay đổi tuỳ hoàn cảnh và tuỳ người.',
      doanPhuTinh: [
        'Cùng chỗ đó, bạn {net}.',
        'Chồng lên trên là chuyện bạn {net}.',
        'Thực tế hơn: bạn {net}.',
        'Đi liền với nó, bạn {net}.',
      ],
      doanDoiCung: {
        thuan: [
          '{cung} chiếu sang với {sao} và đỡ cho phần này: chỗ còn thiếu ở đây thường được bù từ phía ấy.',
          'Từ {cung}, {sao} chiếu sang cùng một chiều, nên phần này có thêm chỗ dựa.',
          'Nhìn sang {cung} thấy {sao} chiếu về đây khá thuận, nên phần này có thêm người hoặc hoàn cảnh tiếp sức.',
        ],
        can: [
          '{cung} chiếu sang với {sao} đang ở thế khó, nên phần này hay gánh thêm chuyện từ phía ấy; tuy vậy, sao chiếu tác động nhẹ hơn sao đóng tại chỗ.',
          'Từ {cung}, {sao} chiếu sang không thuận, nên chuyện ở phần này hay bị chuyện bên {cung} làm chậm lại.',
        ],
        haiMat: [
          '{cung} chiếu sang với {sao}, có phần đỡ mà cũng có phần làm khó, tuỳ lúc nào bên đó mạnh hơn.',
          'Từ {cung}, {sao} chiếu sang cho cả hai mặt: được thêm chỗ dựa, nhưng cũng phải chia sức cho chuyện bên đó.',
        ],
        yeu: [
          '{cung} chiếu sang với {sao}, nhưng sao ấy đang yếu, nên phần này được đỡ ít hơn mức thường.',
          'Từ {cung}, {sao} chiếu sang mà chưa đủ sức, nên chỗ dựa từ phía ấy có nhưng mỏng.',
        ],
        ky: 'Hóa Kỵ đóng ở {cung} và chiếu thẳng sang đây, nên phần này hay vướng vì chuyện bên {cung}.',
        kyNhe: 'Hóa Kỵ đóng ở {cung} và chiếu thẳng sang đây, nên chuyện bên {cung} hay làm phần này chậm lại, nhưng vẫn làm được.',
      },
      doanDoiCungTrong:
        'Đối diện là {cung} và cũng không có sao chính nào đóng, nên phần này ít bị kéo về một hướng cố định; bạn tự do hơn, nhưng cũng ít điểm tựa hơn.',
      doanTrangSinh: [
        'Phần này nên đọc theo quãng chứ đừng đọc theo một lát cắt, vì về nhịp thì nó {net}.',
        'Đặt vào vòng sinh khí, phần này {net}.',
        'Về nhịp thì chỗ này {net}.',
        'Xét theo thời điểm, nó {net}.',
        'Nhịp của phần này không đều: nó {net}.',
        'Cùng một cấu trúc nhưng đọc ở hai thời điểm ra hai kết quả, và lúc này nó {net}.',
      ],
      doanGiaiDoanCham: [
        'Quãng {tu}–{den} tuổi bạn đang đi qua có chạm vào đây, nên đây là lúc phần này dễ có chuyện hơn bình thường — cả cơ hội lẫn va vấp.',
        'Giai đoạn {tu}–{den} tuổi rọi thẳng vào phần này: những gì lâu nay còn âm ỉ thì quãng này hay nổi lên thành chuyện cụ thể.',
        'Vì giai đoạn {tu}–{den} tuổi đi qua đúng chỗ này, đây là phần đáng để tâm bây giờ chứ không phải để dành.',
        'Khoảng {tu}–{den} tuổi là lúc phần này được bật lên, nên những gì bạn làm ở đây có sức nặng hơn bình thường.',
        'Trong quãng {tu}–{den} tuổi, đây là chỗ dễ đổi nhất — và đổi được theo cả hai chiều.',
        'Phần này nằm đúng đường đi của quãng {tu}–{den} tuổi, nên đừng đọc nó như một nét cố định.',
      ],
      doanGiaiDoanKhongCham: [
        'Giai đoạn bạn đang đi qua không rọi vào đây, nên phần này thường giữ nhịp cũ cho tới quãng sau.',
        'Quãng hiện tại không chạm trực tiếp vào phần này — nó vẫn chạy, chỉ là chạy lặng.',
        'Đây không phải phần được giai đoạn này làm nổi lên, nên đừng sốt ruột nếu thấy nó im.',
        'Quãng đang đi không đi qua chỗ này, nên thay đổi ở đây nếu có thì đến từ việc bạn chủ động chứ không từ hoàn cảnh.',
        'Phần này nằm ngoài tầm của giai đoạn hiện tại: nó ổn định, và sự ổn định đó là tin tốt.',
        'Giai đoạn này không làm gì phần đây cả — đó là chỗ bạn có thể để yên mà không mất gì.',
      ],
      cauHoiPhanChieu: {
        'tinh-cach': 'Lần gần nhất bạn hành xử đúng như mô tả trên là khi nào — và lúc đó bạn thấy nhẹ hay thấy mệt?',
        'cong-viec': 'Công việc hiện tại của bạn đang cho phép hay đang chặn đúng cái nét mạnh ở trên?',
        'tai-loc': 'Tiền của bạn đang chảy ra theo thói quen nào mà bạn chưa từng đặt câu hỏi?',
        'tinh-duyen': 'Điều bạn thường mong người kia hiểu mà chưa nói thành lời là gì?',
        'gia-dao': 'Vai trò bạn đang giữ trong nhà là do bạn chọn, hay do không ai khác nhận?',
        'quan-he': 'Trong những người quanh bạn, ai làm bạn đầy lên và ai làm bạn cạn đi?',
      },
      vanHanKetLuan: 'Giai đoạn bạn đang đi qua nghiêng về {chuDe}.',
      vanHanDan: 'Xem theo quãng dài, từng năm và từng tháng ở phần Hành trình.',
      phatTrienKetLuan: 'Nếu muốn đi xa hơn, chỗ đáng rèn nhất của bạn nằm quanh {chuDe}.',
      phatTrienManh: 'Vốn liếng bạn đã có sẵn, và hay quên dùng hơn là phải xây thêm, là chuyện {net}.',
      phatTrienCan: 'Chỗ lệch nằm ở phía còn lại, và nó không tự đến mà phải chủ động tạo ra: {can}.',
      phatTrienHoi:
        'Một câu đáng tự hỏi: lần gần nhất bạn dùng đúng điểm mạnh đó là khi nào, và vì sao sau đó bạn ngừng dùng?',
    },
    hanhTrinh: {
      giaiDoanNhan: '{tu}–{den} tuổi',
      giaiDoanPhu: 'Khoảng {tuNam}–{denNam}',
      thangNhan: 'Tháng {thang} âm',
      tuoiAm: 'tuổi âm {tuoi}',
      chuDeCo: [
        'Nghiêng về {chuDe}.',
        'Trọng tâm rơi vào {chuDe}.',
        'Quãng này xoay quanh {chuDe}.',
      ],
      chuDeNet: [
        'Nét dùng được nhất ở đây là {net}.',
        'Thứ đỡ bạn trong quãng đó thường là {net}.',
        'Phần này hay bật lên qua chuyện {net}.',
      ],
      chuDeTrong: 'Quãng này không có chủ đề nào nổi hẳn lên — thường là lúc mọi thứ giữ nhịp cũ.',
      nhipNhom: 'Điều đang chuyển động',
      nhipTieuDe: 'Tháng {thang} âm lịch năm {nam} của bạn',
      nhipGiaiDoan: 'Bạn đang trong quãng {tu}–{den} tuổi, trọng tâm nghiêng về {chuDe}.',
      nhipNam: 'Riêng năm {nam}, chủ đề dễ nổi lên là {chuDe}.',
      nhipThang: 'Trong tháng {thang} âm ({khoang} dương lịch), phần dễ được nhắc tới là {chuDe}.',
    },
    tenCung: TEN_CUNG_VI,
  },
};
