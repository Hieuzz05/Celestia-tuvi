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
import { KHUON, type KhuonChu, type NgonNguDoc } from './quick-read-noi-dung';

/**
 * Khung của trang "Xem chi tiết" ở Hành trình: căn cứ, sáu lĩnh vực đọc từ cung nào, câu hỏi gợi ý.
 *
 * Kết luận và lời kể KHÔNG nằm ở đây. Chúng lấy từ Tứ Hoá của quãng đang xem, xem
 * `lib/rag/luan-han-theo-lop.ts` (CELES-120).
 */

export type CapLuanHan = 'giai-doan' | 'nam' | 'thang';

/** Chiều của một quãng, năm bậc: cùng thang với kết luận của Hỏi Celes */
export type HuongQuang = 'thuan-ro' | 'thuan-nhe' | 'can-bang' | 'can-nhe' | 'can-ro';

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
  /** Sáu lĩnh vực, mỗi cái đọc từ cung của nó. `cau` là câu hiện khi bài AI chưa có */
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

/** Phần của bài không phụ thuộc kết luận */
export type KhungLuanHan = Pick<LuanHan, 'cap' | 'subline' | 'canCu' | 'cauHoiGoiY' | 'phuongPhap'> & {
  linhVuc: Pick<LuanHan['linhVuc'][number], 'id' | 'nhan' | 'cung' | 'cham'>[];
};

function dien(mau: string, gt: Record<string, string | number>): string {
  return mau.replace(/\{(\w+)\}/g, (_, k) => String(gt[k] ?? ''));
}

function tenCung(cung: Cung, k: KhuonChu) {
  return k.tenCung[cung.tenCung] ?? cung.tenCung;
}

function laChinhTinh(s: Sao) {
  return (CHINH_TINH as readonly string[]).includes(s.ten);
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

/**
 * @param cap  đang xem quãng dài, một năm, hay một tháng
 * @param nam  năm đang xem (âm lịch, cùng hệ với engine)
 * @param thang tháng đang xem, chỉ dùng khi cap = 'thang'
 */
export function khungLuanHan(
  laSo: LaSo,
  cap: CapLuanHan,
  nam: number,
  thang: number,
  ngonNgu: NgonNguDoc = 'vi'
): KhungLuanHan {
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

  // Lưu tinh của năm đang xem, chỉ lấy những sao rơi đúng vào cung trọng tâm
  const luu = cap === 'giai-doan' ? [] : (luuTinhTheoCung(nam).get(trongTam.chiIndex) ?? []);
  const chuDe = k.chuDeCung[trongTam.tenCung] ?? tenCung(trongTam, k);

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
    return { id, nhan: lv.nhan, cung: cung ? tenCung(cung, k) : '', cham: cung ? lienQuan.has(cung.chiIndex) : false };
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
    subline: k.luanHan.subline,
    linhVuc,
    canCu,
    cauHoiGoiY,
    phuongPhap: nhanPhuongPhap(),
  };
}
