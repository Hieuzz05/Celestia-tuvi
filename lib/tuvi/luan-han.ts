import {
  cungDaiVan,
  cungNguyetHan,
  cungTieuHan,
  luuTinhTheoNam,
  tamPhuongTuChinh,
  type Cung,
  type LaSo,
} from './ansao';
import { CHI, CHINH_TINH, type Sao } from './constants';
import { nhanPhuongPhap, PHUONG_PHAP } from './phuong-phap';
import { KHUON, netSaoTheoChieu, type KhuonChu, type NgonNguDoc } from './quick-read-noi-dung';
import { chieuSao, chieuSaoLuu, chieuTuanTriet } from './chieu-sao';

/**
 * Luận hạn chi tiết — tầng "Xem chi tiết" của Hành trình (spec v4 mục 5-6).
 *
 * Điều spec chốt và tệp này tuân theo: **không suy diễn chỉ từ vị trí cung mà
 * Tiểu hạn / Nguyệt hạn đi vào.** Một kết luận ở đây được ghép từ nhiều lớp:
 *
 *   1. nền lá số gốc (chính tinh, phụ tinh trọng yếu, độ sáng, Tứ Hóa, Tuần/Triệt)
 *   2. lớp Đại hạn
 *   3. lớp năm — kèm lưu tinh chạy theo năm đang xem
 *   4. tam phương tứ chính của cung trọng tâm
 *   5. lớp tháng chồng lên năm
 *
 * "Nên tận dụng" và "Nên lưu ý" không phải lời chung chung: mỗi dòng đều đến từ
 * một sao cụ thể đang đóng ở một cung cụ thể trong các lớp trên. Nhịp hành động
 * đọc từ tương quan chiều sao (chieuSao: thuận / cản), kể cả chiều của Tuần/Triệt.
 *
 * Phiên bản bộ quy tắc ghi kèm ở `phuongPhap` để kết quả tái lập được.
 */

export type CapLuanHan = 'giai-doan' | 'nam' | 'thang';

/** Chiều của một quãng, năm bậc: cùng thang với kết luận của Hỏi Celes */
export type HuongQuang = 'thuan-ro' | 'thuan-nhe' | 'can-bang' | 'can-nhe' | 'can-ro';

/**
 * Chiều của cả quãng (`null`) hoặc của một cung trong quãng. Truyền từ ngoài vào vì phép cân nằm
 * ở lib/rag (`luanHanTheoLop`); tệp này KHÔNG tự đếm sao ra chiều nữa (CELES-29).
 */
export type XetHuong = (cung: string | null) => HuongQuang | null;

export interface YeuTo {
  /** Sao sinh ra dòng này */
  sao: string;
  /** Cung nó đang đóng */
  cung: string;
  /** Lớp nào mang nó tới: nền lá số, đại hạn, năm, tháng */
  lop: string;
  cau: string;
}

export interface NhomCanCu {
  nhan: string;
  dong: string[];
}

export interface LuanHan {
  cap: CapLuanHan;
  tieuDe: string;
  subline: string;
  chuDeChinh: string;
  tanDung: YeuTo[];
  luuY: YeuTo[];
  nhip: { nhan: string; mo: string };
  /**
   * Sáu lĩnh vực, mỗi cái đọc từ cung của nó.
   *
   * `cau` là bản khuôn — vẫn giữ làm đường lùi khi model hỏng. Các trường còn
   * lại là dữ kiện luật đã chốt, để lớp trên đưa cho model viết lại thành chữ
   * đọc được mà không được phép đảo chiều kết luận.
   */
  linhVuc: {
    id: string;
    nhan: string;
    cau: string;
    /** Cung đọc ra lĩnh vực này */
    cung: string;
    /** Quãng đang xét có đi qua cung đó không (tam phương tứ chính) */
    cham: boolean;
    /** Chiều của lĩnh vực trong quãng, cùng phép cân với Hỏi Celes */
    chieu: HuongQuang;
    thuan: string[];
    can: string[];
  }[];
  canCu: NhomCanCu[];
  /** Câu mở sẵn khi bấm "Hỏi Celes về giai đoạn này" */
  cauHoiGoiY: string;
  phuongPhap: string;
}

function dien(mau: string, gt: Record<string, string | number>): string {
  return mau.replace(/\{(\w+)\}/g, (_, k) => String(gt[k] ?? ''));
}

function tenCung(cung: Cung, k: KhuonChu) {
  return k.tenCung[cung.tenCung] ?? cung.tenCung;
}

function laChinhTinh(s: Sao) {
  return (CHINH_TINH as readonly string[]).includes(s.ten);
}

/**
 * Chọn một khuôn câu theo hạt lấy từ chính lá số.
 *
 * Ngẫu nhiên thật thì mỗi lần mở trang lại ra một bài khác, và không ai đối
 * chiếu được gì nữa — kể cả chính người đọc với bản họ đọc hôm qua.
 */
function chonKhuon(bienThe: readonly string[], hat: number): string {
  return bienThe[((hat % bienThe.length) + bienThe.length) % bienThe.length];
}

/** Bỏ chủ ngữ đầu câu — nét sao viết sẵn dạng "bạn …", mà ở đây nó nối vào sau một mệnh đề */
function boChuNgu(cau: string) {
  return cau.replace(/^(?:bạn|you)\s+/i, '');
}

/**
 * Gom các yếu tố thuận / cản của một cung trong một lớp.
 *
 * Chiều của từng sao do `chieuSao` quyết theo độ sáng và bộ sao đi cùng — KHÔNG
 * theo nhãn cát / hung cố định của tên sao (CELES-72, 11/11/2026). Bản cũ đẩy
 * mọi sát tinh vào nhóm cản kể cả khi miếu vượng, và đẩy Tuần Triệt vào nhóm cản
 * kể cả khi chúng giải sao hãm.
 */
function yeuToCuaCung(laSo: LaSo, cung: Cung, lop: string, k: KhuonChu): { thuan: YeuTo[]; can: YeuTo[] } {
  const thuan: YeuTo[] = [];
  const can: YeuTo[] = [];
  const ten = tenCung(cung, k);
  const chuDe = k.chuDeCung[cung.tenCung] ?? ten;

  cung.sao.forEach((s, i) => {
    const chieu = chieuSao(laSo, cung, s).chieu;
    // 'trung' (sao vòng) và 'hai-mat' không nghiêng hẳn về bên nào — không kê
    if (chieu === 'trung' || chieu === 'hai-mat') return;

    const sang = s.doSang ? k.doSang[s.doSang] : undefined;

    /*
     * Dòng này là thứ người đọc thấy, nên nó phải nói nét sao TẠO RA gì.
     *
     * Bản cũ ghép "Tên sao (độ sáng) tại Cung — chủ đề của cung": ba mẩu dữ
     * liệu và một lần nhắc lại chính chủ đề vừa nói ở tiêu đề. Đọc sáu dòng như
     * thế xong người ta vẫn không biết nó liên quan gì tới mình. Nét của từng
     * sao đã nằm sẵn trong cùng kho chữ mà bảng tám lĩnh vực đang dùng.
     *
     * Sao nào chưa có nét viết sẵn — chủ yếu là lưu tinh theo năm — thì vẫn ghi
     * dạng gọn, thà nói ít còn hơn bịa một nét không có trong kho.
     */
    const net = laChinhTinh(s) ? k.netSao[s.ten]?.manh : netSaoTheoChieu(k, s.ten, chieu);
    const dungCau = (laThuan: boolean) => {
      if (!net) {
        return sang
          ? `${s.ten} (${sang}) ${k.luanHan.taiO} ${ten}`
          : `${s.ten} ${k.luanHan.taiO} ${ten}`;
      }
      // Chính tinh vào nhóm lưu ý cần khuôn riêng: nét viết sẵn của nó là một
      // ĐIỂM MẠNH, nên nhét vào câu "chỗ dễ vướng là chuyện …" thì thành khen
      // ngược. Chỗ vướng thật của một chính tinh là lúc nó bị dùng quá liều.
      const bank = laThuan
        ? k.luanHan.netThuan
        : laChinhTinh(s)
          ? k.luanHan.netCanChinh
          : k.luanHan.netCan;
      const mau = bank[(cung.chiIndex + i) % bank.length];
      return dien(mau, { chuDe, net: boChuNgu(net) });
    };
    const yt = (laThuan: boolean): YeuTo => ({ sao: s.ten, cung: ten, lop, cau: dungCau(laThuan) });

    if (chieu === 'thuan') thuan.push(yt(true));
    else can.push(yt(false));
  });

  // Tuần/Triệt đảo nghĩa theo độ sáng (HS:4252, KL:1163): giải sao hãm → thuận;
  // bẻ sao sáng → lưu ý; cung có cả hai loại → làm dịu cả hai, không kê.
  const tt = chieuTuanTriet(laSo, cung);
  if (tt && tt.chieu !== 'hai-mat') {
    const nhan = [cung.coTuan ? 'Tuần' : null, cung.coTriet ? 'Triệt' : null]
      .filter(Boolean)
      .join(' + ');
    const laGiai = tt.chieu === 'thuan';
    (laGiai ? thuan : can).push({
      sao: nhan,
      cung: ten,
      lop,
      cau: dien(
        tt.ly === 'tat-ach'
          ? k.luanHan.tuanTrietTatAchCau
          : tt.ly === 'chan'
            ? k.luanHan.tuanTrietChanCau
            : laGiai
              ? k.luanHan.tuanTrietGiaiCau
              : k.luanHan.tuanTrietCau,
        { ten: nhan, cung: ten, chuDe }
      ),
    });
  }

  return { thuan, can };
}

/** Lưu tinh của năm đang xem, đổ về từng cung */
function luuTinhTheoCung(namXem: number) {
  const theoCung = new Map<number, { ten: string }[]>();
  for (const s of luuTinhTheoNam(namXem)) {
    if (!theoCung.has(s.chiIndex)) theoCung.set(s.chiIndex, []);
    theoCung.get(s.chiIndex)!.push({ ten: s.ten });
  }
  return theoCung;
}

function nhipTu(huong: HuongQuang | null, k: KhuonChu) {
  if (huong === 'thuan-ro') return { nhan: k.luanHan.nhipTien, mo: k.luanHan.nhipTienMo };
  if (huong === 'thuan-nhe') return { nhan: k.luanHan.nhipTien, mo: k.luanHan.nhipTienNheMo };
  if (huong === 'can-ro') return { nhan: k.luanHan.nhipThuHep, mo: k.luanHan.nhipThuHepMo };
  if (huong === 'can-nhe') return { nhan: k.luanHan.nhipRaSoat, mo: k.luanHan.nhipRaSoatMo };
  return { nhan: k.luanHan.nhipGiu, mo: k.luanHan.nhipGiuMo };
}

/**
 * Dựng một bài luận hạn.
 *
 * @param cap  đang xem quãng dài, một năm, hay một tháng
 * @param nam  năm đang xem (âm lịch, cùng hệ với engine)
 * @param thang tháng đang xem — chỉ dùng khi cap = 'thang'
 * @param xetHuong phép cân ra chiều; gọi qua `luanHanTheoLop`, đừng tự chế ở chỗ gọi
 */
export function luanHan(
  laSo: LaSo,
  cap: CapLuanHan,
  nam: number,
  thang: number,
  xetHuong: XetHuong,
  ngonNgu: NgonNguDoc = 'vi'
): LuanHan {
  const k = KHUON[ngonNgu];
  const tuoi = nam - laSo.thongTin.amLich.nam + 1;

  const cungMenh = laSo.cungs[laSo.menhIndex];
  const cungDai = cungDaiVan(laSo, tuoi) ?? cungMenh;
  const cungNam = laSo.cungs[cungTieuHan(laSo, tuoi)];
  const cungThang = laSo.cungs[cungNguyetHan(laSo, tuoi, thang)];

  // Cung trọng tâm đổi theo cấp đang xem, nhưng các lớp dưới vẫn được tính vào
  const trongTam = cap === 'giai-doan' ? cungDai : cap === 'nam' ? cungNam : cungThang;

  const lopDangXet: string[] = [
    dien(k.luanHan.lopDaiVan, {
      tu: cungDai.daiVan?.tuTuoi ?? '',
      den: cungDai.daiVan?.denTuoi ?? '',
      cung: tenCung(cungDai, k),
    }),
    // Trang 10 năm đệm theo khoảng tuổi: kể thêm tiểu hạn của năm đang bấm là bài cả quãng nói chuyện một năm
    ...(cap === 'giai-doan' ? [] : [dien(k.luanHan.lopNam, { nam, cung: tenCung(cungNam, k) })]),
    ...(cap === 'thang'
      ? [dien(k.luanHan.lopThang, { thang, cung: tenCung(cungThang, k) })]
      : []),
  ];

  // --- Gom yếu tố từ từng lớp ---
  const gom = [
    yeuToCuaCung(laSo, cungMenh, k.luanHan.nenLop, k),
    yeuToCuaCung(laSo, cungDai, lopDangXet[0], k),
    ...(cap === 'giai-doan' ? [] : [yeuToCuaCung(laSo, cungNam, lopDangXet[1], k)]),
    ...(cap === 'thang' ? [yeuToCuaCung(laSo, cungThang, lopDangXet[2], k)] : []),
  ];

  // Lưu tinh của năm đang xem, chỉ lấy những sao rơi đúng vào cung trọng tâm
  const luu = cap === 'giai-doan' ? [] : (luuTinhTheoCung(nam).get(trongTam.chiIndex) ?? []);
  const thuanLuu: YeuTo[] = [];
  const canLuu: YeuTo[] = [];
  for (const s of luu) {
    const yt: YeuTo = {
      sao: s.ten,
      cung: tenCung(trongTam, k),
      lop: lopDangXet[1],
      cau: `${s.ten} ${k.luanHan.taiO} ${tenCung(trongTam, k)}`,
    };
    // Lưu tinh xét như sao gốc cùng tên: độ sáng theo bảng đắc hãm và bộ sao ở
    // cung nó đứng (TVTH:1101-1106, CELES-90). Không gán sẵn thuận / cản theo tên.
    const c = chieuSaoLuu(laSo, s.ten, trongTam.chiIndex).chieu;
    if (c === 'thuan') thuanLuu.push(yt);
    else if (c === 'can') canLuu.push(yt);
  }

  // Lấy xen kẽ giữa các lớp chứ không đổ hết lớp đầu: ba dòng cùng đến từ cung
  // Mệnh thì người đọc không thấy được rằng kết luận đang tổng hợp nhiều lớp.
  const xenKe = (ds: YeuTo[][], toiDa: number) => {
    const ra: YeuTo[] = [];
    for (let i = 0; ra.length < toiDa; i++) {
      const conHang = ds.some((d) => d.length > i);
      if (!conHang) break;
      for (const d of ds) {
        if (d[i] && ra.length < toiDa) ra.push(d[i]);
      }
    }
    return ra;
  };

  const tanDung = xenKe([...gom.map((g) => g.thuan), thuanLuu], 3);
  const luuY = xenKe([...gom.map((g) => g.can), canLuu], 3);

  const nhip = nhipTu(xetHuong(null), k);

  const chuDe = k.chuDeCung[trongTam.tenCung] ?? tenCung(trongTam, k);
  const tieuDe =
    cap === 'giai-doan'
      ? dien(k.luanHan.tieuDeGiaiDoan, { chuDe })
      : cap === 'nam'
        ? dien(k.luanHan.tieuDeNam, { nam, chuDe })
        : dien(k.luanHan.tieuDeThang, { thang, nam, chuDe });

  // --- Luận theo lĩnh vực: mỗi lĩnh vực đọc từ cung của nó, đối chiếu tam phương ---
  // Đủ các cung hạn mà quãng này đọc, không riêng cung trọng tâm: chiều của lĩnh vực được cân từ tất cả
  const cungHan = cap === 'giai-doan' ? [cungDai] : cap === 'nam' ? [cungDai, cungNam] : [cungDai, cungNam, cungThang];
  const { tamHop, xungChieu } = tamPhuongTuChinh(trongTam.chiIndex);
  const lienQuan = new Set(
    cungHan.flatMap((c) => {
      const t = tamPhuongTuChinh(c.chiIndex);
      return [c.chiIndex, ...t.tamHop, t.xungChieu];
    })
  );

  const linhVuc = Object.entries(k.luanHan.linhVuc).map(([id, lv]) => {
    const cung = laSo.cungs.find((c) => c.tenCung === lv.cung);
    if (!cung) {
      return {
        id,
        nhan: lv.nhan,
        cau: dien(k.luanHan.linhVucTrong, { nhan: lv.nhan }),
        cung: '',
        cham: false,
        chieu: 'can-bang' as const,
        thuan: [],
        can: [],
      };
    }

    // Mọi lĩnh vực đều đọc được từ cung của chính nó. Việc quãng đang xét có
    // chạm vào cung đó hay không là một thông tin THÊM, không phải lý do để bỏ
    // trống: nói "không có gì nổi bật" cho năm trên sáu phần là vô dụng.
    const { thuan, can } = yeuToCuaCung(laSo, cung, lopDangXet[0], k);
    const chieu = xetHuong(cung.tenCung) ?? 'can-bang';
    const chung = chieu.startsWith('thuan')
      ? k.luanHan.trangThaiThuan
      : chieu === 'can-bang'
        ? k.luanHan.trangThaiCanBang
        : k.luanHan.trangThaiCan;
    const trangThai = k.luanHan.trangThaiTheoLinhVuc?.[id]?.[chieu] ?? chung ?? '';
    return {
      id,
      nhan: lv.nhan,
      // Chọn khuôn theo chi của chính cung đang đọc: sáu lĩnh vực đọc từ sáu cung
      // khác nhau nên gần như luôn ra sáu khuôn khác nhau, mà cùng một lá số mở
      // lại vẫn ra đúng bài cũ.
      cau: dien(chonKhuon(k.luanHan.linhVucCo, cung.chiIndex), {
        nhan: lv.nhan,
        cung: tenCung(cung, k),
        trangThai,
        them: lienQuan.has(cung.chiIndex)
          ? chonKhuon(k.luanHan.chamVao, cung.chiIndex)
          : // Đã kết luận rõ một chiều thì không nói thêm "ít biến động", hai câu cãi nhau
            chieu.endsWith('-ro')
            ? ''
            : chonKhuon(k.luanHan.khongChamVao, cung.chiIndex),
      }),
      cung: tenCung(cung, k),
      cham: lienQuan.has(cung.chiIndex),
      chieu,
      thuan: thuan.map((y) => y.cau),
      can: can.map((y) => y.cau),
    };
  });

  // --- Căn cứ, gom theo nhóm chứ không đổ dữ liệu thô ---
  const saoTrongTam = trongTam.sao.filter((s) => laChinhTinh(s) || s.loai === 'phu-tinh').slice(0, 6);
  const cungDangXet = [
    ...new Set([
      cungMenh,
      cungDai,
      ...(cap === 'giai-doan' ? [] : [cungNam]),
      ...(cap === 'thang' ? [cungThang] : []),
    ]),
  ];
  const tuHoa = cungDangXet.flatMap((c) =>
    c.sao.filter((s) => s.loai === 'tu-hoa').map((s) => `${s.ten} tại ${tenCung(c, k)}`)
  );
  const vongSao = [
    ...cungDangXet
      .filter((c) => c.coTuan || c.coTriet)
      .map(
        (c) =>
          `${[c.coTuan ? 'Tuần' : null, c.coTriet ? 'Triệt' : null].filter(Boolean).join(' + ')} tại ${tenCung(c, k)}`
      ),
    ...luu.map((s) => `${s.ten} tại ${tenCung(trongTam, k)}`),
  ];

  const canCu: NhomCanCu[] = [
    { nhan: k.luanHan.nhomLop, dong: lopDangXet },
    {
      nhan: k.luanHan.nhomCung,
      dong: [`${tenCung(trongTam, k)} (${CHI[trongTam.chiIndex]}) — ${chuDe}`],
    },
    {
      nhan: k.luanHan.nhomSao,
      dong: saoTrongTam.map((s) =>
        s.doSang ? `${s.ten} · ${k.doSang[s.doSang] ?? s.doSang}` : s.ten
      ),
    },
    {
      nhan: k.luanHan.nhomTamPhuong,
      dong: [
        ...tamHop.map((i) => `${tenCung(laSo.cungs[i], k)} (${CHI[i]})`),
        `${tenCung(laSo.cungs[xungChieu], k)} (${CHI[xungChieu]})`,
      ],
    },
    ...(tuHoa.length ? [{ nhan: k.luanHan.nhomTuHoa, dong: tuHoa }] : []),
    ...(vongSao.length ? [{ nhan: k.luanHan.nhomVongSao, dong: vongSao }] : []),
    {
      nhan: k.luanHan.nhomQuyTac,
      dong: [nhanPhuongPhap(), `${k.luanHan.quyTacMo}`, PHUONG_PHAP.lopHoTro.join(' · ')],
    },
  ].filter((n) => n.dong.length > 0);

  const cauHoiGoiY =
    cap === 'thang'
      ? `Tháng ${thang}/${nam} tôi nên chú ý điều gì nhất?`
      : cap === 'nam'
        ? `Năm ${nam} tôi nên ưu tiên điều gì?`
        : 'Giai đoạn này đang muốn nói gì với tôi?';

  return {
    cap,
    tieuDe,
    subline: k.luanHan.subline,
    chuDeChinh: chuDe,
    tanDung,
    luuY,
    nhip,
    linhVuc,
    canCu,
    cauHoiGoiY,
    phuongPhap: nhanPhuongPhap(),
  };
}
