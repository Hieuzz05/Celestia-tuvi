import { lopHanBat } from '../co-lop-han';
import { bangHoaChoLoi } from '../kiem-lop-han';
/**
 * ĐƯỜNG FOCUSED — điều phối một lượt chat (CEL-186 vé B, mục 8 + 15).
 *
 * `traLoiCoCanCu` rẽ sang đây khi `CELES_FOCUSED_CHAT=1`. Trả đúng kiểu
 * `KetQuaTraLoi` để route không phải biết có hai đường: `van` rỗng vẫn là tín
 * hiệu hỏng (502 + hoàn lượt), `coCauTruc.goiYTiep` vẫn là chip.
 *
 * Thứ tự:
 *   kế hoạch (luật, kế thừa chủ đề qua chip) → phân khuôn → mốc thời gian
 *   → trước ngày sinh / chưa hợp tuổi (ngoại lệ tạm): câu mã, KHÔNG tính lượt
 *   → F2 (hỏi lại, KHÔNG tính lượt) / tháng nhuận: câu mã, KHÔNG truy hồi, KHÔNG gọi model
 *   → mọi khuôn khác, kể cả D ("khi nào"), đi qua model (chủ dự án 04/10)
 *   → kế hoạch lượt hai (tên cách cục, có thể gọi model phân loại)
 *   → N1 → bối cảnh lá số → truy hồi → gói → nghiêng → prompt → chạy + guard.
 *
 * Không đụng khoá đệm: đường này không đọc, không ghi `noi_dung_ai` ngoài
 * hai lần ĐỌC sổ kết luận mà đường STANDARD cũng đọc.
 */

import { bayGioAm, type ThoiDiemAm } from '@/lib/tuvi/bay-gio';
import { cungDaiVan } from '@/lib/tuvi/ansao';
import type { TinNhan } from '@/lib/ai/prompt';
import { datMienTruTamLy, doAnToan } from '../an-toan';
import { dungGoiBangChung, type GoiBangChung, type TraLoiCoCauTruc } from '../bang-chung';
import { chonBoiCanh, saoChinhTheoCung, tenCachCucCho } from '../boi-canh-la-so';
import { loiDiTiep } from '../hinh-dang-tra-loi';
import { tinhNghiengVe, type NghiengVe } from '../nghieng-ve';
import { ghiLanTruyHoi } from '../nhat-ky';
import { kieuNamKeTiep, lapKeHoach, lapKeHoachVoiChuDe, soNamDuocHoi, type ChuDe, type KeHoachTruyVan, type LopHan } from '../planner';
import { canGoiModel, gopTheoTruong, phanLoaiFocused, type KetQuaGop } from './hieu-cau-truong';
import { CAU_HINH_MAC_DINH, layDoanTheoId, PHIEN_BAN_TRUY_HOI, truyHoi, type KetQuaTruyHoi } from '../truy-hoi';
import { choNguonTuHoaTheoKeHoach } from '../nguon-tu-hoa';
import type { DauVaoTraLoi, KetQuaTraLoi } from '../tra-loi';
import { chonChang, docQuangNam, duKienNhieuNam, khoiMocNhieuNam, type KetLuanChangKhac } from './chang-van';
import { docQuet, namTrongQuet, quetNam, vetQuet } from './quet-nam';
import { docQuetThang, quetThang, vetQuetThang, type KetQuaThang, type QuangThang } from './quet-thang';
import { docLaGoc, duKienNetGoc } from './la-goc';
import { quangDocLuot, type QuangDocLuot } from './quang-doc';
import { chipHaiVe, cauNhuanChuaTach, cauChuaRo, chipCuoiNam, hoiLaiChuaRo, hoiLaiVanRieng, type CauMa } from './cau-ma';
import { chayKeHan, HOI, KE_BEN, xetKeHan } from './chay-ke-han';
import { dungDeKeGoc } from './ke-goc';
import { dungDeKeHan, HOI_VI_SAO, nhomCuaCau } from './ke-han';
import { chamQuetCua } from './quet-ke';
import { chayFocused, type VetFocused } from './chay';
import { chanChuaHopTuoi, chanTruocSinh } from './gioi-han';
import type { DoiTuongCauHoi } from './doi-tuong';
import { goiTenThangDo } from './nam-tran';
import { docViec, lapKeHoachChinh, lapKeHoachFocused, type KetQuaKeThua } from './ke-thua';
import { linhVucTheoMa, type LinhVuc } from './linh-vuc';
import { coTinHieuThoiGian, keThuaVanHan } from '../van-han-qua-luot';
import {
  bamTraLoi,
  cauLaSoNguoiDuocHoi,
  claimMotDong,
  doiTuongTuMeta,
  giaiHoiLai,
  khoaMeta,
  kiemLuotTruoc,
  kyMeta,
  laGiaiThichLuotTruoc,
  thoiGianTuMeta,
  TRAN_CAN_CU_E,
  TRAN_HOAN_CANH,
  type ChoHoiLai,
  type KetQuaHoiLai,
  type LaSoCuaAi,
  type MetaLuot,
} from './hieu-cau';
import type { DauVaoPromptFocused } from './prompt';
import { cauKetLuanNgoaiTam, nhanDangNgoaiTam } from './ngoai-tam';
import type { NgonNgu } from './ngon-ngu';
import { tinhMocHopLe, type NguCanhKiem } from './kiem';
import type { BanNhap } from './hop-dong';
import { docChieu, gopHuongThang, nhomCuaHuong, type HuongThang, type NhomHuong } from './chot-huong';
import { boiCanhThoiGian, phanKhuon, type BoiCanhThoiGian, type PhanLoai } from './phan-loai';
import { tenDuocGoiTrongLuot, type MocTinhSan } from './prompt';
import { goiCoPhucDuc } from './quet-ten';
import { namDuongCua, ngayDuongCua } from './thang-am';
import { demAmTiet, kiemDuyetFocused, usdUocTinh, type ThoiGianVet, type VetPreview } from './vet';
import { chonNghiemLy, vetNghiemLy } from './nghiem-ly-luot';
import { batNghiemLyFocused, docNghiemLyDaDuyet } from '../thu-vien/nghiem-ly';

/** Ghi vào `phienBan` của vết, KHÔNG vào khoá đệm nào (mục 8). 10.16 = CEL-191 (hiểu câu theo trường, validator ba tầng); 10.22 = K3 (tháng nói theo độ tin, THANG_CHAC_CAO). */
export const PHIEN_BAN_FOCUSED = 'focused-2026.12.31';

export const focusedBat = () => process.env.CELES_FOCUSED_CHAT === '1';

/* ------------------------------------------------------------ tiện ích */

/** Khoảng tuổi được phép nêu: đại vận và tuổi âm của năm có trong gói. */
export function tuoiTrongGoi(goi: Pick<GoiBangChung, 'duKien'>): [number, number][] {
  const ra: [number, number][] = [];
  for (const d of goi.duKien) {
    // Tháng vắt qua Tết có khi sang đại vận mới: đại vận ấy chỉ có mặt ở dữ kiện tứ hoá của nó
    if (d.loai === 'dai-van' || d.loai === 'tu-hoa-dai-van') {
      const m = /(\d+)\s*[–-]\s*(\d+)\s*tuổi/u.exec(d.noiDung);
      if (m) ra.push([Number(m[1]), Number(m[2])]);
    } else if (d.loai === 'luu-nien') {
      const m = /\((\d+)\s*tuổi âm\)/u.exec(d.noiDung);
      if (m) ra.push([Number(m[1]), Number(m[1])]);
    }
  }
  return ra;
}

/**
 * N1: hỏi một tháng thì đọc cả nền đại vận và năm của tháng ấy. Sao chép kế
 * hoạch, không sửa planner (mục 14.8).
 */
export function themLopChoThang(keHoach: KeHoachTruyVan): KeHoachTruyVan {
  if (keHoach.phamViThoiGian !== 'thang') return keHoach;
  const lop = new Set<LopHan>(keHoach.lopHan);
  lop.add('dai-van');
  lop.add('luu-nien');
  return { ...keHoach, lopHan: [...lop] };
}

/**
 * Chip lượt trước không nằm trong lịch sử (route chỉ gửi văn), nên lấy câu
 * người dùng vừa hỏi — đó là chip họ vừa bấm, hoặc câu họ đã tự gõ. Gợi lại
 * đúng câu ấy thì không còn "đi sâu một lớp".
 */
function chipTruocTu(lichSu: readonly TinNhan[]): string[] {
  return lichSu
    .filter((t) => t.vaiTro === 'nguoi-dung')
    .slice(-3)
    .map((t) => t.noiDung.trim());
}

/** Sau Tết của năm đang đọc, người hỏi bước sang đại vận khác. */
function doiDaiVanSauTet(laSo: DauVaoTraLoi['laSo'], namHieuLuc: number): boolean {
  const tuoi = namHieuLuc - laSo.thongTin.amLich.nam + 1;
  const nay = cungDaiVan(laSo, tuoi);
  const sau = cungDaiVan(laSo, tuoi + 1);
  return !!nay && !!sau && nay.tenCung !== sau.tenCung;
}

/**
 * Kết quả kèm vết của vòng gọi model (`vetFocused`, lượt trả bằng mã không có) và vết
 * Preview (`vetPreview`, mọi lượt — route ghi nó qua `ghiVetPreview`, spec 5.4).
 */
export type KetQuaFocused = KetQuaTraLoi & {
  vetFocused?: VetFocused;
  vetPreview?: VetPreview;
  /** Bản nháp đã qua validator — chỉ bộ đo đọc (claims, chiều) */
  banNhap?: BanNhap;
  /** Chiều engine đã chốt của lượt — bộ đo so với `claims[0].direction` */
  huongEngine?: NhomHuong;
  /** Meta lượt đã ký (spec 2.3) — chỉ khi có `CELES_META_KHOA` và lượt có văn */
  meta?: MetaLuot;
  /**
   * Câu phát lại sau F2 rơi vào lối an toàn (spec 6.1: câu phát lại đi qua `doAnToan`). Route
   * trả đúng JSON của lối đó và hoàn lượt. Không đi qua `traNgay`: đây không phải lối dừng bằng mã.
   */
  anToanPhatLai?: 'CRITICAL' | 'tien-luong';
};

const KHONG_TRUY_HOI: KetQuaTruyHoi = {
  ungVien: [], daChon: [], truyVan: '', cauHinh: CAU_HINH_MAC_DINH, phienBan: PHIEN_BAN_TRUY_HOI, doTreMs: 0, khoTrong: false,
};

/** Phụ thuộc tiêm được — chỉ test thay (truy hồi, lấy lại đoạn theo id) */
export interface PhuThuocFocused {
  truyHoi?: typeof truyHoi;
  /** Bỏ đường kể chuyện hạn để soát khối kết luận của đường cũ (câu "bao giờ", việc ngoài lá số vẫn dùng) */
  boKeHan?: boolean;
  /** Phân loại bằng model (CEL-191) — test tiêm vào để không gọi model. */
  phanLoai?: typeof phanLoaiFocused;
  layDoanTheoId?: typeof layDoanTheoId;
  /** Nghiệm lý đã duyệt (CEL-196) — test tiêm vào để không chạm DB. */
  docNghiemLy?: typeof docNghiemLyDaDuyet;
}

/** Mục tiêu thời gian cho vết: chỉ loại và số. Không nêu tháng = năm hiệu lực (spec v2 §3.1). */
function thoiGianVet(tg: BoiCanhThoiGian): ThoiGianVet {
  return tg.thang ? tg.thang.muc : { loai: 'nam', nam: tg.namHieuLuc };
}

/** Cửa sổ âm cho vết: mã, số, chiều — không ngày. */
function cuaSoVet(tg: BoiCanhThoiGian, h?: HuongThang | null): VetPreview['cuaSo'] {
  if (!tg.thang) return undefined;
  return tg.thang.cuaSo.map((w) => {
    const nhom = !h ? undefined : h.kieu === 'mot-chieu' ? h.nhom : h.theoCuaSo.find((x) => x.cuaSo === w.ma)?.nhom;
    return { ma: w.ma, thangAm: w.thangAm, nhuan: w.nhuan, soNgay: w.soNgay, ...(nhom ? { nhom } : {}) };
  });
}

const phienBanFocused = (base: Record<string, string>, khuon: PhanLoai['khuon']) => ({
  ...base,
  focused: khuon,
  phienBanFocused: PHIEN_BAN_FOCUSED,
});

/* ---------------------------------------------------------- điều phối */

export async function traLoiFocused(
  vao: DauVaoTraLoi,
  phienBan: (lopHan?: boolean) => Record<string, string>,
  docSoKetLuan: (namHieuLuc: number) => Promise<string[]>,
  bayGio: ThoiDiemAm = bayGioAm(),
  pt: PhuThuocFocused = {}
): Promise<KetQuaFocused> {
  const coLopHan = lopHanBat();
  const batDau = Date.now();
  const nn: NgonNgu = 'vi';
  const lichSu = vao.lichSu ?? [];
  const saoTheoCung = saoChinhTheoCung(vao.laSo);
  // "Năm nay" theo lịch treo tường. Khác năm âm (`vao.namXem`) trong quãng từ 1/1 tới Tết.
  const namNay = namDuongCua(bayGio);

  // Bước 0 (spec 6.3): xác thực lượt trước — ràng buộc server tự tính, không lấy từ meta.
  // Planner luật THÔ một lần trên câu người dùng vừa gõ; bước 1–2 dùng nó.
  const { meta: luotTruoc, bo: luotTruocBo } = kiemLuotTruoc(
    vao.luotTruoc,
    { laSo: vao.chartHashLaSo ?? '', nguoiDung: vao.nguoiDung ?? '' },
    lichSu,
    PHIEN_BAN_FOCUSED,
    coLopHan
  );
  const tho = lapKeHoach({ cauHoi: vao.cauHoi, saoTheoCung, namXem: vao.namXem, thangXem: vao.thangXem, namNay });

  // Bước 1 (spec 6.1): câu hỏi lại F2 đang chờ → phát lại câu gốc.
  const cho: ChoHoiLai | null = luotTruoc?.choHoiLai ?? null;
  const hoiLai: KetQuaHoiLai | null = cho ? await giaiHoiLai(vao.cauHoi, cho, tho.chuDe, nn) : null;
  const phatLai = !!cho && (hoiLai === 'nguoi-duoc-hoi' || hoiLai === 'nguoi-hoi');
  const cauDay = !cho || !phatLai ? vao.cauHoi : hoiLai === 'nguoi-duoc-hoi' ? (cauLaSoNguoiDuocHoi(cho) ?? cho.cauHoiGoc) : cho.cauHoiGoc;
  const cauHoi = goiTenThangDo(cauDay, luotTruoc?.thoiGian, lichSu.filter((t) => t.vaiTro === 'tro-ly').at(-1)?.noiDung);
  const laSoCuaAi: LaSoCuaAi = phatLai && hoiLai === 'nguoi-duoc-hoi' ? 'nguoi-duoc-hoi' : 'nguoi-hoi';

  let mucAnToan = vao.mucAnToan ?? doAnToan(vao.cauHoi).muc;
  if (cauHoi !== vao.cauHoi) {
    // Câu phát lại chưa qua cổng an toàn của route (spec 6.1) — đo lại ở đây.
    const at = doAnToan(cauHoi);
    if (at.muc === 'CRITICAL' || at.tienLuong) {
      return {
        van: '',
        loiDi: [],
        coCauTruc: null,
        goi: dungGoiBangChung(cauHoi, tho, [], []),
        kiemDuyet: null,
        ngonNgu: null,
        soYBiBo: 0,
        provider: 'an-toan',
        model: 'focused-an-toan-phat-lai',
        runId: null,
        khoTrong: false,
        phienBan: phienBanFocused(phienBan(coLopHan), 'F2'),
        doTreMs: { truyHoi: 0, model: 0, tong: Date.now() - batDau },
        khongTinhLuot: true,
        anToanPhatLai: at.muc === 'CRITICAL' ? 'CRITICAL' : 'tien-luong',
      };
    }
    if (at.muc === 'SENSITIVE') mucAnToan = 'SENSITIVE';
  }

  // Lá số là của người dùng: đọc người được hỏi qua quan hệ (F1). Của người được hỏi mà chip 1
  // không viết lại được câu: ép không đối tượng, bỏ nhánh F2 (spec 6.1).
  const apHoiLai = (k: KetQuaKeThua, tenCachCuc?: string[]): KetQuaKeThua => {
    if (!phatLai || !k.doiTuong) return k;
    if (hoiLai === 'nguoi-hoi') return { ...k, doiTuong: { ...k.doiTuong, loai: 'quan-he' } };
    const keHoach = lapKeHoach({ cauHoi, saoTheoCung, tenCachCuc, namXem: vao.namXem, thangXem: vao.thangXem, namNay });
    return docViec({ ...dauVaoKeHoach, tenCachCuc }, keHoach, null);
  };

  const dauVaoKeHoach = {
    cauHoi,
    laTiepTuChip: vao.laTiepTuChip || cauHoi !== cauDay,
    lichSu,
    saoTheoCung,
    namXem: vao.namXem,
    thangXem: vao.thangXem,
    namNay,
    // Đọc đúng cung của việc đang hỏi
    theoLinhVuc: coLopHan,
  };

  // Câu nối không mốc nhận trục thời gian của câu gốc — xem van-han-qua-luot.ts.
  const lapLaiCau = (cau: string) => lapKeHoachChinh({ cauHoi: cau, saoTheoCung, namXem: vao.namXem, thangXem: vao.thangXem, namNay });
  /** "Còn năm sau nữa?" sau câu hỏi 2027 là 2028: đếm tiếp từ năm vừa hỏi, không đếm lại từ năm nay */
  const namKeTiep = (() => {
    const kieu = kieuNamKeTiep(cauHoi);
    if (!kieu || !coLopHan) return undefined;
    const cauTruoc = lichSu.filter((t) => t.vaiTro === 'nguoi-dung' && t.noiDung.trim() !== cauHoi.trim()).at(-1)?.noiDung;
    const namTruoc = (cauTruoc ? lapLaiCau(cauTruoc).namMucTieu : undefined) ?? vao.namXem;
    return (kieu === 'nua' ? Math.max(namTruoc, vao.namXem + 1) : namTruoc) + 1;
  })();
  const keThuaHan = (k: KetQuaKeThua): KetQuaKeThua => {
    const keHoach = keThuaVanHan(k.keHoach, cauHoi, lichSu, lapLaiCau, !!k.keThuaTu);
    return { ...k, keHoach: namKeTiep === undefined ? keHoach : { ...keHoach, namMucTieu: namKeTiep, phamViThoiGian: 'nam' } };
  };

  // Lượt một: chỉ luật, đủ để phân khuôn và bắt F2 trước mọi việc tốn kém.
  const so = keThuaHan(apHoiLai(lapKeHoachFocused(dauVaoKeHoach)));
  const phanLoaiSo = phanKhuon({ cauHoi, keHoach: so.keHoach, doiTuong: so.doiTuong });
  const cacCauTruoc = lichSu.filter((t) => t.vaiTro === 'nguoi-dung').map((t) => t.noiDung);
  const thoiGianSo = boiCanhThoiGian({ cauHoi, keHoach: so.keHoach, namXem: vao.namXem, bayGio, cacCauTruoc });

  // Bước 2 (spec 6.2): "vì sao" trỏ về kết luận lượt trước — mượn tham số lượt trước, bỏ bước 3.
  const mGT: MetaLuot | null = cauDay === vao.cauHoi && luotTruoc && laGiaiThichLuotTruoc(vao.cauHoi, tho, luotTruoc) ? luotTruoc : null;

  const vetHieu = (kh: KeHoachTruyVan, khuon: PhanLoai['khuon'], coDoiTuong: boolean, tg: BoiCanhThoiGian, nguon: string) => ({
    chuDe: kh.chuDe,
    yDinh: kh.yDinh,
    khuon,
    coDoiTuong,
    thoiGian: thoiGianVet(tg),
    nguon,
    giaiThichLuotTruoc: !!mGT,
    coChoHoiLai: khuon === 'F2',
  });
  const nguonSo = phatLai ? 'phat-lai-hoi-lai' : so.keThuaTu ? 'ke-thua' : 'luat';

  /** Meta của lượt (spec 2.3) — thiếu khoá thì không phát. Ký trên văn cuối cùng đã trả. */
  const phatMeta = (o: {
    van: string;
    keHoach: KeHoachTruyVan;
    khuon: PhanLoai['khuon'];
    goc?: MetaLuot['goc'];
    quangNam?: MetaLuot['quangNam'];
    quangThang?: MetaLuot['quangThang'];
    linhVuc?: MetaLuot['linhVuc'];
    cungChinh?: MetaLuot['cungChinh'];
    tg: BoiCanhThoiGian;
    doiTuong: MetaLuot['doiTuong'];
    laSoCuaAi: LaSoCuaAi;
    ketLuanChinh: MetaLuot['ketLuanChinh'];
    canCuF: string[];
    canCuE: MetaLuot['canCuE'];
    hoanCanh: string[];
    choHoiLai: ChoHoiLai | null;
  }): MetaLuot | undefined => {
    const khoa = khoaMeta();
    if (!khoa || !o.van) return undefined;
    return kyMeta(
      {
        v: 1,
        ...(coLopHan ? { lopHanMoi: true as const } : {}),
        phienBan: PHIEN_BAN_FOCUSED,
        chuDe: o.keHoach.chuDe,
        yDinh: o.keHoach.yDinh,
        khuon: o.khuon,
        ...(o.goc ? { goc: o.goc } : {}),
        ...(o.quangNam ? { quangNam: o.quangNam } : {}),
        ...(o.quangThang ? { quangThang: o.quangThang } : {}),
        ...(o.linhVuc ? { linhVuc: o.linhVuc } : {}),
        ...(o.cungChinh ? { cungChinh: o.cungChinh } : {}),
        keHoach: { cungLienQuan: [...o.keHoach.cungLienQuan], lopHan: [...o.keHoach.lopHan] },
        namHieuLuc: o.tg.namHieuLuc,
        cuaSo: o.tg.thang?.cuaSo ?? null,
        doiTuong: o.doiTuong,
        laSoCuaAi: o.laSoCuaAi,
        thoiGian: thoiGianVet(o.tg),
        ketLuanChinh: o.ketLuanChinh,
        canCuF: o.canCuF,
        canCuE: o.canCuE.slice(0, TRAN_CAN_CU_E),
        hoanCanh: o.hoanCanh.slice(0, TRAN_HOAN_CANH).map((h) => h.slice(0, 60)),
        choHoiLai: o.choHoiLai,
        laSo: vao.chartHashLaSo ?? '',
        nguoiDung: vao.nguoiDung ?? '',
        bamTraLoi: bamTraLoi(o.van),
      },
      khoa
    );
  };

  const traNgay = (cm: CauMa, model: string, khuon: PhanLoai['khuon'], khongTinhLuot = false): KetQuaFocused => {
    const van = mucAnToan === 'SENSITIVE' ? datMienTruTamLy(cm.cau) : cm.cau;
    const coCauTruc: TraLoiCoCauTruc = { ketLuan: cm.cau, tomTat: cm.cau, yChinh: [], goiYTiep: cm.chip };
    // Chỉ lượt F2 mang câu hỏi lại đang chờ (spec 6.1); giải xong thì lượt sau không mang nữa.
    const choMoi: ChoHoiLai | null =
      model === 'focused-f2' && so.doiTuong
        ? { loai: 'la-so-cua-ai', cauHoiGoc: cauHoi, doiTuong: { vai: so.doiTuong.vai, nhan: so.doiTuong.nhan }, daGiai: false }
        : null;
    const meta = phatMeta({
      van,
      keHoach: so.keHoach,
      khuon,
      tg: thoiGianSo,
      doiTuong: so.doiTuong ? { vai: so.doiTuong.vai, nhan: so.doiTuong.nhan, cung: so.doiTuong.cung || null } : null,
      laSoCuaAi: choMoi ? 'chua-ro' : laSoCuaAi,
      ketLuanChinh: null,
      canCuF: [],
      canCuE: [],
      hoanCanh: luotTruoc?.hoanCanh ?? [],
      choHoiLai: choMoi,
    });
    return {
      van,
      loiDi: cm.loiDi,
      coCauTruc,
      // Gói rỗng nhưng đủ trường: nhánh quản trị ở route đọc `goi.duKien`, `phienBan.engine`.
      goi: dungGoiBangChung(cauHoi, so.keHoach, [], []),
      kiemDuyet: null,
      ngonNgu: null,
      soYBiBo: 0,
      provider: 'ma',
      model,
      runId: null,
      khoTrong: false,
      phienBan: phienBanFocused(phienBan(coLopHan), khuon),
      doTreMs: { truyHoi: 0, model: 0, tong: Date.now() - batDau },
      ...(khongTinhLuot ? { khongTinhLuot: true } : {}),
      ...(meta ? { meta } : {}),
      vetPreview: {
        requestId: vao.requestId ?? '',
        phienBan: PHIEN_BAN_FOCUSED,
        loiRa: `ma-${model}`,
        hieu: vetHieu(so.keHoach, khuon, !!so.doiTuong, thoiGianSo, nguonSo),
        hoanCanhSo: 0,
        ...(thoiGianSo.thang ? { cuaSo: cuaSoVet(thoiGianSo) } : {}),
        maDuKien: [],
        maNguon: [],
        chunkIds: [],
        lan: [],
        msTong: Date.now() - batDau,
        msTruyHoi: 0,
        ...(luotTruocBo ? { luotTruocBo } : {}),
      },
    };
  };

  // AGE-01 (dữ kiện) / AGE-02 (ngoại lệ tạm, đóng băng): dừng bằng mã, không tính lượt.
  // Mọi lối dừng ở tệp này phải có trong danh sách của `scripts/test-loi-chi-ma.ts`.
  // `luotMot`: chủ đề lượt một là của luật (tất định); lượt hai có thể do model phân loại — không chặn theo chủ đề nữa.
  const gioiHan = (tg: BoiCanhThoiGian, kh: KeHoachTruyVan, dt: typeof so.doiTuong, khuon: PhanLoai['khuon'], luotMot: boolean) => {
    const truoc = chanTruocSinh(vao.laSo, tg, kh, nn);
    if (truoc) return traNgay(truoc, 'focused-truoc-sinh', khuon, true);
    const tuoi = chanChuaHopTuoi(vao.laSo, tg, cauHoi, kh, dt, nn, luotMot);
    if (tuoi) return traNgay(tuoi, 'focused-chua-hop-tuoi', khuon, true);
    return null;
  };

  let keHoachGoc: KeHoachTruyVan;
  let doiTuong: DoiTuongCauHoi | null;
  let nguonKeHoach: string;
  /** CEL-191: nguồn từng trường + ký hiệu thời gian của model — chỉ mã, ghi vào trace. */
  let hieuTruong: { nguonTruong: KetQuaGop['nguonTruong']; timeIntentModel: KetQuaGop['timeIntentModel']; cong: string | null } | null = null;
  let thoiGian: BoiCanhThoiGian;
  let phanLoai: PhanLoai;
  let thangQuet: KetQuaThang | null = null;
  let quangThang: QuangThang | null = null;
  // CELES-120: "bao giờ", "tháng nào" chấm bằng đúng cách đọc mà đường kể chuyện hạn sẽ kể lại
  const keDuoc = !pt.boKeHan && laSoCuaAi === 'nguoi-hoi';
  /** "Vì sao lại vậy?" không mang chủ đề: đọc theo câu hỏi trước đó */
  const cauChuDe = ((mGT || (so.keThuaTu && HOI_VI_SAO.test(cauHoi))) && [...lichSu].reverse().find((t) => t.vaiTro === 'nguoi-dung' && !HOI_VI_SAO.test(t.noiDung))?.noiDung) || cauHoi;
  const chamKe = (chuDe: ChuDe) => chamQuetCua(vao.laSo, nhomCuaCau({ cauHoi: cauChuDe, lichSu, vai: doiTuong?.vai, chuDe, maViec: linhVuc?.ma }), cauChuDe);
  const chamThang = (q: QuangThang, kh: KeHoachTruyVan) => {
    const cung = doiTuong?.cung ?? cungViec;
    return quetThang({
      laSo: vao.laSo,
      chuDe: kh.chuDe,
      lopHan: themLopChoThang({ ...kh, phamViThoiGian: 'thang', lopHan: [...new Set<LopHan>([...kh.lopHan, 'nguyet-han'])] }).lopHan,
      cungChinh: cung,
      hoiChung: !cung && kh.chuDe === 'tong-quan',
      q,
      bayGio,
      ...(keDuoc ? { cham: chamKe(kh.chuDe) } : {}),
    });
  };
  /** Việc và cung đang hỏi về chính người hỏi; hỏi về người khác thì cung nằm ở `doiTuong` */
  let linhVuc: LinhVuc | undefined;
  let cungViec: string | undefined;

  if (mGT) {
    // Chủ đề, khuôn, người được hỏi, mốc: của lượt trước. Cung và lớp hạn đúng bộ đã dựng F### lượt trước.
    const kh0 = lapKeHoachVoiChuDe({ cauHoi, saoTheoCung, namXem: mGT.namHieuLuc, thangXem: vao.thangXem }, mGT.chuDe);
    keHoachGoc = {
      ...kh0,
      yDinh: 'giai-thich',
      chacChan: true,
      cungLienQuan: [...mGT.keHoach.cungLienQuan],
      lopHan: [...mGT.keHoach.lopHan],
      phamViThoiGian: mGT.cuaSo?.length ? 'thang' : kh0.phamViThoiGian,
    };
    doiTuong = doiTuongTuMeta(mGT);
    linhVuc = (mGT.linhVuc && linhVucTheoMa(mGT.linhVuc)) || undefined;
    cungViec = mGT.cungChinh;
    nguonKeHoach = 'luot-truoc';
    thoiGian = thoiGianTuMeta(mGT, bayGio);
    phanLoai = { ...phanKhuon({ cauHoi, keHoach: keHoachGoc, doiTuong }), khuon: mGT.khuon };
    if (coLopHan && keDuoc && mGT.quangThang) {
      quangThang = mGT.quangThang;
      thangQuet = chamThang(quangThang, keHoachGoc);
    }
  } else {
    const chanSo = gioiHan(thoiGianSo, so.keHoach, so.doiTuong, phanLoaiSo.khuon, true);
    if (chanSo) return chanSo;

    // F2: chưa biết lá số đang mở là của ai — hỏi lại, không tính lượt; chip đầu là câu gốc trên chủ lá số.
    if (phanLoaiSo.khuon === 'F2' && so.doiTuong) {
      return traNgay(hoiLaiVanRieng(cauHoi, so.doiTuong, nn), 'focused-f2', 'F2', true);
    }
    // Tin đầu tiên chỉ là lời chào hay gõ vu vơ: hỏi lại, không gọi model, không tính lượt. Đã có hội thoại thì
    // không hỏi lại nữa, nên không ai bị hỏi vòng vòng.
    if (!lichSu.length && mucAnToan !== 'SENSITIVE' && !so.doiTuong && so.keHoach.chuDe === 'tong-quan' && cauChuaRo(cauHoi)) {
      return traNgay(hoiLaiChuaRo(), 'focused-hoi-ro', phanLoaiSo.khuon, true);
    }
    // Có cửa sổ tháng nhuận: engine chưa tách nguyệt hạn tháng nhuận → dừng, KHÔNG đọc tháng thường
    // thay vào, không tính lượt (spec v2 §3.3).
    if (thoiGianSo.thang?.cuaSo.some((w) => w.nhuan)) {
      return traNgay(cauNhuanChuaTach(thoiGianSo.thang, bayGio.nam, nn), 'focused-nhuan-chua-tach', phanLoaiSo.khuon, true);
    }

    // Lượt hai: tên cách cục của cung trọng tâm, như đường STANDARD.
    const tenCachCuc = tenCachCucCho(vao.laSo, so.keHoach.cungLienQuan[0]);
    const hai = keThuaHan(apHoiLai(lapKeHoachFocused({ ...dauVaoKeHoach, tenCachCuc }), tenCachCuc));
    keHoachGoc = hai.keHoach;
    // CEL-191: luật trước; model chỉ điền chỗ trống, gộp theo TỪNG TRƯỜNG (hieu-cau-truong.ts).
    // Câu có người được hỏi hay câu kế thừa đã chắc chủ đề — để model đoán lại là mở lại cờ #2.
    const parserRong =
      keHoachGoc.phamViThoiGian === 'khong-ro' &&
      boiCanhThoiGian({ cauHoi, keHoach: keHoachGoc, namXem: vao.namXem, bayGio, cacCauTruoc }).thang === null;
    const cong = canGoiModel({
      keHoach: keHoachGoc,
      cauHoi,
      parserRong,
      coDoiTuong: !!hai.doiTuong,
      keThua: !!hai.keThuaTu,
      dungModelPhanLoai: vao.dungModelPhanLoai,
    });
    if (cong.goi) {
      const gop = gopTheoTruong({
        luat: keHoachGoc,
        model: await (pt.phanLoai ?? phanLoaiFocused)(cauHoi),
        vao: { cauHoi, saoTheoCung, tenCachCuc, namXem: vao.namXem, thangXem: vao.thangXem, namNay },
        parserRong,
      });
      keHoachGoc = gop.keHoach;
      hieuTruong = { nguonTruong: gop.nguonTruong, timeIntentModel: gop.timeIntentModel, cong: cong.lyDo };
    }
    doiTuong = hai.doiTuong;
    linhVuc = hai.linhVuc;
    cungViec = hai.cungChinh;
    nguonKeHoach = phatLai ? 'phat-lai-hoi-lai' : hai.keThuaTu ? 'ke-thua' : keHoachGoc === hai.keHoach ? 'luat' : 'model-phan-loai';
    thoiGian = boiCanhThoiGian({ cauHoi, keHoach: keHoachGoc, namXem: vao.namXem, bayGio, cacCauTruoc });
    // "Tháng nào": chấm từng tháng, chọn một, rồi đọc tháng ấy như khi người dùng hỏi thẳng nó (CELES-118)
    if (coLopHan) {
      const q = docQuetThang({ cauHoi, phanLoai: phanKhuon({ cauHoi, keHoach: keHoachGoc, doiTuong }), bayGio, cacCauTruoc });
      if (q && (q.neuSan || !thoiGian.thang)) {
        quangThang = q;
        thangQuet = chamThang(q, keHoachGoc);
      }
      if (thangQuet) thoiGian = boiCanhThoiGian({ cauHoi, keHoach: keHoachGoc, namXem: vao.namXem, bayGio, thangChon: thangQuet.chon });
    }
    // Tháng mà planner bỏ sót ("this October"): đọc như câu hỏi một tháng. Sao chép, không sửa planner.
    if (thoiGian.thang && keHoachGoc.phamViThoiGian !== 'thang') {
      keHoachGoc = {
        ...keHoachGoc,
        phamViThoiGian: 'thang',
        lopHan: [...new Set<LopHan>([...keHoachGoc.lopHan, 'nguyet-han'])],
      };
    }
    phanLoai = phanKhuon({ cauHoi, keHoach: keHoachGoc, doiTuong });
    if (thangQuet) phanLoai = { ...phanLoai, khuon: 'D' };
    // Lưới thứ hai: kế hoạch đầy đủ (model phân loại) có thể ra tháng khác lượt một.
    const chanHai = gioiHan(thoiGian, keHoachGoc, doiTuong, phanLoai.khuon, false);
    if (chanHai) return chanHai;
    if (thoiGian.thang?.cuaSo.some((w) => w.nhuan)) {
      return traNgay(cauNhuanChuaTach(thoiGian.thang, bayGio.nam, nn), 'focused-nhuan-chua-tach', phanLoai.khuon, true);
    }
  }
  // Lượt này đọc tầng nào (CEL-200 #18): hỏi con người mình hay chuyện cả đời thì đọc lá số gốc;
  // hỏi chuyện lúc này mà không nêu thời gian thì phải có kết luận của năm đi kèm. "Vì sao?" giữ
  // đúng tầng của lượt trước.
  const quang: QuangDocLuot =
    !coLopHan
      ? { tang: 'giu' }
      : mGT
        ? mGT.goc
          ? { tang: 'goc', loiGoc: mGT.goc.loi, viec: mGT.goc.viec }
          : { tang: 'giu' }
        : quangDocLuot({ cauHoi, khuon: phanLoai.khuon, keHoach: keHoachGoc, coThang: !!thoiGian.thang, linhVuc, nguoi: doiTuong });
  const docGoc =
    quang.tang === 'goc'
      ? docLaGoc({ laSo: vao.laSo, loi: quang.loiGoc, viec: quang.viec, namXem: thoiGian.namHieuLuc, coKhong: phanLoai.khuon === 'A' })
      : null;
  // Tả nét thì không có chiều (G); còn lại phải có kết luận đi kèm, nên G thành B
  if (docGoc?.loi === 'chan-dung') phanLoai = { ...phanLoai, khuon: 'G' };
  else if (quang.tang !== 'giu' && phanLoai.khuon === 'G') phanLoai = { ...phanLoai, khuon: 'B' };
  // "Sao hai năm nay làm gì cũng hỏng?" là hỏi vận của mình, không phải nhờ giảng một khái niệm
  else if (
    coLopHan && !mGT && phanLoai.khuon === 'G' && keHoachGoc.yDinh === 'giai-thich' &&
    !keHoachGoc.thucThe.some((t) => ['STAR', 'FORMATION', 'TRANSFORMATION', 'MARKER'].includes(t.loai)) &&
    (coTinHieuThoiGian(keHoachGoc) || soNamDuocHoi(cauHoi) !== null)
  )
    phanLoai = { ...phanLoai, khuon: 'B' };
  const keHoachThang = themLopChoThang(keHoachGoc);
  const keHoachLuot: KeHoachTruyVan = docGoc
    ? {
        ...keHoachThang,
        chuDe: docGoc.viec.chuDe ?? keHoachThang.chuDe,
        lopHan: ['ban-menh'],
        cungLienQuan: [...new Set([...docGoc.cungDoc, ...keHoachThang.cungLienQuan])],
      }
    : quang.tang === 'han'
      ? { ...keHoachThang, lopHan: quang.lopHan }
      : keHoachThang;

  const namHieuLuc = thoiGian.namHieuLuc;
  // Cung lấy làm kết luận. Hỏi chung ("năm nay tôi thế nào", "bao giờ tôi hết khổ") thì đọc cung hạn của chính
  // quãng ấy (TH:305, TH:1322), phép cân tự tìm cung. Không có cung nào thì câu trả lời không có chiều nào.
  const cungHoi = doiTuong?.cung ?? cungViec;
  const hoiChung = !cungHoi && coLopHan && !docGoc && keHoachLuot.chuDe === 'tong-quan';
  // Câu hỏi nhiều năm: đại vận hay năm nào phủ quãng ấy (CEL-200 #18). Lượt "vì sao" đọc lại đúng quãng lượt trước
  const chiDaiVan = keHoachLuot.lopHan.includes('dai-van') && keHoachLuot.lopHan.every((l) => l === 'dai-van' || l === 'ban-menh');
  // "Bao giờ", "năm nào", "năm nay hay sang năm": chấm từng năm rồi đọc kỹ năm đã chọn (CELES-102)
  const docQuangNamLuot = () =>
    docQuet({ cauHoi, phanLoai, lich: { namAm: bayGio.nam, thangAm: bayGio.thang, namLich: namNay } }) ?? (chiDaiVan ? docQuangNam(cauHoi) : undefined);
  const quangNam = !coLopHan || docGoc || thoiGian.thang ? undefined : mGT ? mGT.quangNam : docQuangNamLuot();
  const nhieuNam = !quangNam
    ? null
    : quangNam.quet
      ? quetNam({
          laSo: vao.laSo,
          chuDe: keHoachLuot.chuDe,
          cungChinh: cungHoi,
          hoiChung,
          q: quangNam,
          namNay: bayGio.nam,
          thangNay: bayGio.thang,
          ...(keDuoc ? { cham: chamKe(keHoachLuot.chuDe) } : {}),
        })
      : chonChang(vao.laSo, namHieuLuc, quangNam);
  if (nhieuNam?.quet) phanLoai = { ...phanLoai, khuon: 'D' };
  const keHoach = nhieuNam ? { ...keHoachLuot, lopHan: nhieuNam.lopHan } : keHoachLuot;
  const namDoc = nhieuNam?.namDoc ?? namHieuLuc;
  const cuaSo = thoiGian.thang?.cuaSo;
  const thangHieuLuc = cuaSo?.[0]?.thangAm ?? vao.thangXem;

  const { duKien, maTheoCuaSo } = chonBoiCanh({
    laSo: vao.laSo,
    keHoach,
    namXem: namDoc,
    thangXem: thangHieuLuc,
    focused: true,
    ...(coLopHan ? { lopHanMoi: true } : {}),
    ...(cuaSo?.length ? { cuaSo } : {}),
  });

  const ai: LaSoCuaAi = mGT ? mGT.laSoCuaAi : laSoCuaAi;
  // CELES-120: câu hỏi về một năm, một tháng, một vận thì mã đọc trước kết quả, Celes chỉ kể lại
  const duocKe = !pt.boKeHan && nn === 'vi' && !nhanDangNgoaiTam(cauHoi) && laSoCuaAi === 'nguoi-hoi' && ai !== 'nguoi-duoc-hoi';
  const keGoc = duocKe && docGoc
    ? dungDeKeGoc({
        laSo: vao.laSo, doc: docGoc, cauHoi, maViec: linhVuc?.ma, vai: doiTuong?.vai ?? null, namNay, nang: mucAnToan === 'SENSITIVE', lichSu,
        keBen: KE_BEN, hoiNamNay: HOI,
      })
    : null;
  const deKe =
    duocKe && coLopHan && !docGoc
      ? xetKeHan({
          laSo: vao.laSo, cauHoi, cauChuDe, lichSu, khuon: phanLoai.khuon, keHoach, maViec: linhVuc?.ma, doiTuong, thoiGian,
          namXem: namDoc, namNay, homNay: ngayDuongCua(bayGio).toISOString().slice(0, 10), chuaTet: namNay === bayGio.nam + 1, mucAnToan,
          nhieuNam, haiVe: phanLoai.haiVe, thangQuet,
        })
      : null;
  const dauVaoKe = keGoc?.dauVao ?? deKe;
  const de = keGoc?.de ?? (deKe ? dungDeKeHan(deKe) : null);

  // Có đề thì lời kể chỉ dựa vào lá số: khỏi tra kho sách, người hỏi đỡ chờ khoảng 3 giây rưỡi
  const kqTruyHoi = de
    ? KHONG_TRUY_HOI
    : await (pt.truyHoi ?? truyHoi)(keHoach, {
        nguonTuHoa: choNguonTuHoaTheoKeHoach(keHoach, cauHoi),
        ...vao.cauHinhTruyHoi,
      });
  const runId =
    vao.ghiNhatKy === false || de
      ? null
      : await ghiLanTruyHoi(keHoach, kqTruyHoi, {
          requestId: vao.requestId,
          cauHoi: cauHoi,
          namHieuLuc,
          thangHieuLuc,
          ...(hieuTruong
            ? {
                boLocThem: {
                  nguonTruongChuDe: hieuTruong.nguonTruong.chuDe,
                  nguonTruongYDinh: hieuTruong.nguonTruong.yDinh,
                  nguonTruongThoiGian: hieuTruong.nguonTruong.thoiGian,
                  timeIntentModel: hieuTruong.timeIntentModel,
                  congPhanLoai: hieuTruong.cong,
                },
              }
            : {}),
        });

  // Giải thích lượt trước: đoạn RAG lượt trước đã dẫn lấy lại theo định danh bền, đứng trước
  // đoạn truy hồi mới, khử trùng theo chunkId (spec 2.3, delta #2). Không truy hồi lại để tìm chúng.
  const doanCu = mGT?.canCuE.length ? await (pt.layDoanTheoId ?? layDoanTheoId)(mGT.canCuE) : [];
  const canCuEMat = mGT ? mGT.canCuE.length - doanCu.length : 0;
  const daCo = new Set(doanCu.map((d) => d.chunkId));
  const daChon = [...doanCu, ...kqTruyHoi.daChon.filter((d) => !daCo.has(d.chunkId))];
  const goi = dungGoiBangChung(cauHoi, keHoach, duKien, daChon);
  if (nhieuNam) goi.duKien = duKienNhieuNam({ laSo: vao.laSo, keHoach, thangXem: thangHieuLuc, duKien: goi.duKien, chang: nhieuNam });

  // Hướng theo từng cửa sổ âm (spec v2 §3.3): cùng chiều → một hướng; khác chiều → hai nửa,
  // không có hướng chung cho claims[0], mỗi nửa kiểm theo timeRefs.
  const nghiengDs: { cuaSo: string; n: NghiengVe }[] =
    docGoc
      ? docGoc.nghieng
        ? [{ cuaSo: '', n: docGoc.nghieng }]
        : []
      : phanLoai.khuon === 'G'
      ? []
      : (cuaSo?.length ? cuaSo : [null]).flatMap((w) => {
          const n = tinhNghiengVe({
            laSo: vao.laSo,
            chuDe: keHoach.chuDe,
            lopHan: keHoach.lopHan,
            namXem: w?.namAm ?? namDoc,
            thangXem: w?.thangAm ?? thangHieuLuc,
            cungChinh: cungHoi,
            hoiChung,
            focused: true,
            ...(coLopHan ? { lopHanMoi: true } : {}),
          });
          return n ? [{ cuaSo: w?.ma ?? '', n }] : [];
        });
  const khac = nhieuNam?.khac;
  const nKhac =
    khac && nghiengDs.length
      ? tinhNghiengVe({
          laSo: vao.laSo,
          chuDe: keHoach.chuDe,
          lopHan: keHoach.lopHan,
          namXem: khac.tuNam,
          thangXem: thangHieuLuc,
          cungChinh: cungHoi,
          hoiChung,
          focused: true,
          lopHanMoi: true,
        })
      : null;
  const chang: KetLuanChangKhac | undefined = khac && nKhac ? { viTri: khac.viTri, tuNam: khac.tuNam, denNam: khac.denNam, n: nKhac } : undefined;

  // Nét của chính tinh theo sáng hãm: căn cứ của câu hỏi về con người và nghề hợp (CEL-200 #18)
  if (docGoc) goi.duKien = [...goi.duKien, ...duKienNetGoc({ laSo: vao.laSo, doc: docGoc, tuSo: goi.duKien.length + 1 })];

  // CEL-196: nghiệm lý của chủ dự án — cờ tắt thì không đọc DB, không đổi prompt, không đổi validator.
  const kqNghiemLy = batNghiemLyFocused()
    ? chonNghiemLy(vao.laSo, await (pt.docNghiemLy ?? docNghiemLyDaDuyet)(), keHoach.cungLienQuan)
    : null;
  const nghiemLy = kqNghiemLy?.ds ?? [];
  const maF = new Set(goi.duKien.map((d) => d.id));
  const canCuFMat = mGT ? mGT.canCuF.filter((m) => !maF.has(m)).length : 0;
  const luotTruocPrompt: DauVaoPromptFocused['luotTruoc'] =
    mGT?.ketLuanChinh
      ? {
          claim: claimMotDong(mGT.ketLuanChinh.claim),
          ...(mGT.ketLuanChinh.direction ? { chieu: mGT.ketLuanChinh.direction } : {}),
          maCanCu: [
            ...mGT.canCuF.filter((m) => maF.has(m)),
            ...goi.bangChung.filter((e) => daCo.has(e.chunkId)).map((e) => e.id),
          ],
        }
      : undefined;
  // Lá số của ai: lượt vừa phát lại sau F2, hoặc lượt "vì sao" mang theo từ lượt trước.
  const nguoiCuaLaSo = mGT ? mGT.doiTuong : cho ? cho.doiTuong : null;
  const laSoCuaAiPrompt: DauVaoPromptFocused['laSoCuaAi'] =
    ai === 'nguoi-duoc-hoi' && nguoiCuaLaSo
      ? { loai: 'nguoi-duoc-hoi', vai: nguoiCuaLaSo.vai, nhan: nguoiCuaLaSo.nhan }
      : phatLai && hoiLai === 'nguoi-hoi'
        ? { loai: 'nguoi-hoi' }
        : undefined;
  const hoanCanhTruoc = luotTruoc?.hoanCanh ?? [];
  const daNoiTruoc = await docSoKetLuan(namHieuLuc);

  const huongThang: HuongThang | null = cuaSo?.length
    ? gopHuongThang(nghiengDs.map((x) => ({ cuaSo: x.cuaSo, huong: x.n.huong })))
    : null;
  const nghieng: NghiengVe | null = huongThang?.kieu === 'hai-nua' ? null : (nghiengDs[0]?.n ?? null);

  // Tên được phép gọi: chỉ những gì prompt của lượt này thực sự in — chữ dữ kiện, khối
  // nghiêng (đầu mốc có tên, cách cục), câu tra cứu. `d.sao` không cấp quyền (xem `nghiengHienThi`).
  // Nhiều cửa sổ: hợp tên của mọi cửa sổ.
  const tapTen = new Set<string>();
  for (const x of nghiengDs.length ? nghiengDs.map((y) => y.n) : [null]) {
    const { tapTen: t } = tenDuocGoiTrongLuot({
      goi,
      nghieng: x,
      khuon: phanLoai.khuon,
      cauTraCuu: keHoach.yDinh === 'tra-cuu' ? cauHoi : undefined,
      hoiThang: !!thoiGian.thang,
      goc: docGoc?.khoi,
      chang,
    });
    for (const ten of t) tapTen.add(ten);
  }
  // Sao trong điều kiện của T### đã được engine xác nhận đúng quan hệ — được gọi tên.
  for (const n of nghiemLy) for (const ten of n.sao) tapTen.add(ten);

  // Câu mã đứng đầu và chip mã. Spec v2 bỏ câu E / N2 / N4 do mã viết: model tự
  // nói giới hạn của quyết định, tháng đã qua, quãng cuối năm (prompt.ts).
  const cauMa: string[] = [];
  const chipMa = phanLoai.khuon === 'E' && phanLoai.haiVe ? chipHaiVe(phanLoai.haiVe, nn) : undefined;
  // Hỏi danh tính bạn đời ("chồng tôi có phải tên X"): câu đã duyệt (brief §11) đứng
  // đầu. Giữ là câu mã vì nó chỉ nói GIỚI HẠN ("lá số không xác nhận được tên"), không kết luận.
  const ngoaiTam = nhanDangNgoaiTam(cauHoi);
  if (ngoaiTam) cauMa.unshift(cauKetLuanNgoaiTam(cauHoi, ngoaiTam, nn));

  const mocHopLe = tinhMocHopLe({
    cauHoi: cauHoi,
    thoiGian,
    namSinh: [vao.laSo.thongTin.nam, vao.laSo.thongTin.amLich.nam],
    vanGoi: [...goi.duKien.map((d) => d.noiDung), ...goi.bangChung.map((e) => e.noiDung), ...(nhieuNam ? [khoiMocNhieuNam(nhieuNam)] : [])],
    thangThem: thangQuet?.ds,
  });
  const ctx: NguCanhKiem = {
    cauHoi: cauHoi,
    phanLoai,
    mucAnToan,
    chuDe: keHoach.chuDe,
    doiTuong,
    tapTen,
    phucDucLaSao: goiCoPhucDuc(goi.duKien),
    maHopLe: new Set(goi.duKien.map((d) => d.id)),
    maNguonHopLe: new Set(goi.bangChung.map((e) => e.id)),
    ...(kqNghiemLy ? { maNghiemLyHopLe: new Set(nghiemLy.map((n) => n.id)) } : {}),
    nghieng,
    thoiGian,
    tuoiHopLe: [...tuoiTrongGoi(goi), ...(nhieuNam?.quet ? namTrongQuet(nhieuNam.quet).map((n): [number, number] => [n.tuoi, n.tuoi]) : [])],
    mocHopLeAnswer: mocHopLe.answer,
    mocHopLeChip: mocHopLe.chip,
    cauMa,
    chipMa,
    // D đọc mức năm: lối đi tiếp là năm sau, không phải một tháng.
    chipCuoiNam:
      !docGoc && !nhieuNam && (thoiGian.cuoiNam || (phanLoai.khuon === 'D' && namHieuLuc === bayGio.nam))
        ? (g) => chipCuoiNam(bayGio.nam, g, nn)
        : undefined,
    chipTruoc: chipTruocTu(lichSu),
    maNguyetHan: new Set(goi.duKien.filter((d) => d.loai === 'nguyet-han').map((d) => d.id)),
    ...(mGT?.ketLuanChinh?.direction ? { huongLuotTruoc: docChieu(mGT.ketLuanChinh.direction) } : {}),
    ...(huongThang ? { huongThang } : {}),
    ...(maTheoCuaSo ? { maTheoCuaSo } : {}),
    ngonNgu: nn,
    ...(coLopHan && (docGoc || keHoach.lopHan.some((l) => l !== 'ban-menh')) ? { bangHoa: bangHoaChoLoi(vao.laSo, goi.duKien, cuaSo?.length ? cuaSo.map((w) => w.namAm) : [namDoc, ...(khac ? [khac.tuNam] : [])], maTheoCuaSo) } : {}),
  };

  const moc: MocTinhSan = {
    bayGio,
    thoiGian,
    doiDaiVanSauTet: thoiGian.cuoiNam ? doiDaiVanSauTet(vao.laSo, namHieuLuc) : undefined,
    huongThang,
    maTheoCuaSo,
  };

  const truocModel = Date.now();
  const kqKe = dauVaoKe && de
    ? await chayKeHan({
        dauVao: dauVaoKe,
        de,
        mucAnToan,
        namNay,
        maCanCu: (sao, hoa) => {
          const co = goi.duKien.filter((d) => d.noiDung.includes(sao));
          const dung = co.filter((d) => d.noiDung.includes(hoa));
          return (dung.length ? dung : co).slice(0, 2).map((d) => d.id);
        },
        batDau,
      })
    : null;
  const kq = kqKe ?? await chayFocused({
    prompt: {
      goi,
      cauHoiGoc: cauHoi,
      lichSu,
      // Điều đã nói ở bài luận là chuyện của năm; hỏi về cả đời mà đưa vào thì câu trả lời lại nói năm nay
      daNoiTruoc: docGoc || nhieuNam ? [] : daNoiTruoc,
      nghieng,
      ...(docGoc ? { goc: docGoc } : {}),
      ...(nhieuNam ? { nhieuNam, chang } : {}),
      ...(thangQuet ? { thangQuet } : {}),
      phanLoai,
      mucAnToan,
      ...(coLopHan ? { lopHanMoi: true, ...(cuaSo?.length ? { nghiengTheoCuaSo: nghiengDs } : {}) } : {}),
      moc,
      laTiepTuChip: vao.laTiepTuChip === true,
      cauMa,
      ngonNgu: nn,
      ...(luotTruocPrompt ? { luotTruoc: luotTruocPrompt } : {}),
      ...(laSoCuaAiPrompt ? { laSoCuaAi: laSoCuaAiPrompt } : {}),
      ...(hoanCanhTruoc.length ? { hoanCanhTruoc } : {}),
      ...(nghiemLy.length ? { nghiemLy } : {}),
      ...(linhVuc ? { tenViec: linhVuc.ten } : {}),
    },
    ctx,
    batDau,
  });
  const doTreModel = Date.now() - truocModel;

  const lan = kq.vet.lan;
  const vetPreview: VetPreview = {
    requestId: vao.requestId ?? '',
    phienBan: PHIEN_BAN_FOCUSED,
    loiRa: kq.van ? 'ok' : '502',
    hieu: vetHieu(
      keHoach,
      phanLoai.khuon,
      !!doiTuong,
      thoiGian,
      nguonKeHoach
    ),
    hoanCanhSo: hoanCanhTruoc.length,
    ...(thoiGian.thang ? { cuaSo: cuaSoVet(thoiGian, huongThang) } : {}),
    maDuKien: goi.duKien.map((d) => d.id),
    maNguon: goi.bangChung.map((e) => e.id),
    chunkIds: daChon.map((d) => d.chunkId),
    lan,
    ...(lan[0]?.loi.length ? { lyDoVietLai: lan[0].loi.map((l) => l.ma) } : {}),
    ...(kq.vet.diemC.length ? { diemC: kq.vet.diemC } : {}),
    ...(kq.van && kq.banNhap
      ? {
          ketQua: {
            soKyTu: kq.van.length,
            soAmTiet: demAmTiet(kq.van),
            soClaim: kq.banNhap.claims.length,
            maClaim: [...new Set(kq.banNhap.claims.flatMap((c) => c.evidenceIds))],
            soChip: kq.chip.length,
          },
        }
      : {}),
    msTong: Date.now() - batDau,
    msTruyHoi: kqTruyHoi.doTreMs,
    usdUocTinh: usdUocTinh(lan),
    ...(luotTruocBo ? { luotTruocBo } : {}),
    ...(canCuEMat ? { canCuEMat } : {}),
    ...(canCuFMat ? { canCuFMat } : {}),
    ...(kqNghiemLy ? { nghiemLy: vetNghiemLy(kqNghiemLy) } : {}),
    ...(docGoc ? { goc: docGoc.viec.ma } : {}),
    ...(linhVuc ? { linhVuc: linhVuc.ma } : {}),
    ...(nhieuNam?.quet ? { quet: vetQuet(nhieuNam.quet) } : thangQuet ? { quet: vetQuetThang(thangQuet) } : {}),
  };

  const ban = kq.banNhap;
  const maClaim = [...new Set(ban?.claims.flatMap((c) => c.evidenceIds) ?? [])];
  const theoMaE = new Map(goi.bangChung.map((e) => [e.id, e]));
  const meta = phatMeta({
    van: kq.van,
    keHoach,
    khuon: phanLoai.khuon,
    ...(docGoc ? { goc: { loi: docGoc.loi, viec: docGoc.viec } } : {}),
    ...(nhieuNam ? { quangNam } : {}),
    ...(thangQuet && quangThang ? { quangThang } : {}),
    linhVuc: linhVuc?.ma,
    cungChinh: cungViec,
    tg: thoiGian,
    doiTuong: doiTuong
      ? { vai: doiTuong.vai, nhan: doiTuong.nhan, cung: doiTuong.cung || null }
      : ai === 'nguoi-duoc-hoi' && nguoiCuaLaSo
        ? { vai: nguoiCuaLaSo.vai, nhan: nguoiCuaLaSo.nhan, cung: null }
        : null,
    laSoCuaAi: ai,
    ketLuanChinh: ban?.claims[0]
      ? {
          claim: claimMotDong(ban.claims[0].claim),
          ...(ban.claims[0].direction ? { direction: ban.claims[0].direction } : {}),
        }
      : null,
    canCuF: maClaim.filter((m) => m.startsWith('F')),
    canCuE: maClaim.flatMap((m) => {
      const e = theoMaE.get(m);
      return e ? [{ chunkId: e.chunkId, documentId: e.documentId, versionId: e.versionId }] : [];
    }),
    hoanCanh: [...new Set([...(ban?.hoanCanhNhanRa ?? []), ...hoanCanhTruoc])],
    choHoiLai: null,
  });
  const coCauTruc: TraLoiCoCauTruc | null = ban
    ? {
        ketLuan: ban.claims[0]?.claim,
        tomTat: ban.claims[0]?.claim || cauMa.join(' '),
        // Route đọc `yChinh` cho phần căn cứ của quản trị; Focused không có mức chắc chắn (mục 13.9).
        // `claims` không hiển thị — chỉ là căn cứ của bài (spec 2.2).
        yChinh: ban.claims.map((c) => ({
          tieuDe: '',
          noiDung: c.claim,
          maDuKien: c.evidenceIds.filter((m) => m.startsWith('F')),
          maNguon: c.evidenceIds.filter((m) => m.startsWith('E')),
          ...(nghiemLy.length ? { maNghiemLy: c.evidenceIds.filter((m) => m.startsWith('T')) } : {}),
        })),
        goiYTiep: kq.chip,
      }
    : null;

  return {
    van: kq.van,
    loiDi: kq.van
      ? loiDiTiep({
          chuDe: keHoach.chuDe,
          lopHan: keHoach.lopHan,
          yDinh: keHoach.yDinh,
          cungTrongTam: keHoach.cungLienQuan[0],
        })
      : [],
    coCauTruc,
    goi,
    kiemDuyet: kiemDuyetFocused({
      van: kq.van,
      claims: kq.banNhap?.claims ?? [],
      vet: kq.vet,
      phienBan: phienBan(coLopHan).validator,
    }),
    ngonNgu: null,
    soYBiBo: 0,
    provider: kq.provider,
    model: kq.model,
    runId,
    khoTrong: kqTruyHoi.khoTrong,
    phienBan: phienBanFocused(phienBan(coLopHan), phanLoai.khuon),
    doTreMs: { truyHoi: kqTruyHoi.doTreMs, model: doTreModel, tong: Date.now() - batDau },
    // Chỉ cho scripts/eval-focused.ts đọc (thử lại, dự phòng, chiều thô). Route chọn trường, không gửi khoá này.
    vetFocused: kq.vet,
    vetPreview,
    ...(ban ? { banNhap: ban } : {}),
    // Model không trả lời được, bài do mã ghép: người hỏi vẫn có câu trả lời nhưng không mất lượt
    ...(kq.vet.ghepSan ? { khongTinhLuot: true } : {}),
    ...(nghieng ? { huongEngine: nhomCuaHuong(nghieng.huong) } : {}),
    ...(meta ? { meta } : {}),
  };
}
