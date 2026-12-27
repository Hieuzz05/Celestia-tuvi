import { quetTen } from './quet-ten';
import { CHU_CAM_LOP_HAN, chuNguonLopHan } from '../kiem-lop-han';
/**
 * PROMPT — đường Focused (CEL-186 vé B, mục 5).
 *
 * Tự đứng, KHÔNG import `SYSTEM` của `prompt-co-can-cu.ts` (mục 14.3: tệp đó
 * không sửa, và SYSTEM của nó kéo theo khuôn bài dài, `THEO_Y_DINH`, mẫu vàng —
 * đúng những thứ quyết định #9 bỏ). Lời dặn chung và khuôn câu nằm ở
 * `loi-dan-chat.ts`; tệp này chỉ ghép khối.
 *
 * Mọi mốc thời gian do MÃ tính rồi đưa vào (mục 5): model không tự đổi âm–dương,
 * không tự đếm tháng còn lại. Guard luật 6 chặn mốc nào lệch khỏi khối này.
 */

import type { TinNhan } from '@/lib/ai/prompt';
import { canChiCuaNam } from '@/lib/tuvi/bay-gio';
import type { ThoiDiemAm } from '@/lib/tuvi/bay-gio';
import type { GoiBangChung } from '../bang-chung';
import { khoiDuKienChat, khoiKetLuanChat, khoiKhuonChat, SYSTEM_CHAT, type PhanThang } from './loi-dan-chat';
import { khoiNghiemLy, type NghiemLyTrongGoi } from './nghiem-ly-luot';
import type { DauMoc, LopDauMoc, NghiengVe } from '../nghieng-ve';
import type { MucAnToan } from '../an-toan';
import { chonBoiCanhHoiThoai } from '../tiep-noi';
import { nhomCuaHuong, type HuongThang, type NhomHuong } from './chot-huong';
import { cauDanNhieuNam, khoiMocNhieuNam, type ChangDoc, type KetLuanChangKhac } from './chang-van';
import { cauDanQuet } from './quet-nam';
import { cauDanQuetThang, khoiQuetThang, type KetQuaThang } from './quet-thang';
import type { KieuGoc } from './la-goc';
import { khoaTen, tapTenTuGoi } from './quet-ten';
import type { LoiCung } from './hop-dong';
import type { NgonNgu } from './ngon-ngu';
import type { BoiCanhThoiGian, PhanLoai } from './phan-loai';
import { namDuongCua, ngayDuongCua, type CuaSoAm } from './thang-am';

/* ------------------------------------------------------- khối nghiêng */

const MO_TA_HUONG: Record<NghiengVe['huong'], string> = {
  'thuan-ro': 'thuận RÕ, áp đảo. Câu trả lời nói rõ điều đó, không rào đón — nhưng không "chắc chắn".',
  'thuan-nhe': 'thuận nhưng không áp đảo. Nói có nghiêng, và phần chưa chắc nằm ở đâu.',
  'can-bang': 'hai phía ngang nhau thật. Nói thẳng là ngang — đó vẫn là câu trả lời — rồi nêu MỘT căn cứ mỗi phía.',
  'can-nhe': 'vướng nhưng không áp đảo. Nói có nghiêng, và chỗ còn mở.',
  'can-ro': 'vướng RÕ, áp đảo. Câu trả lời nói rõ điều đó, không rào đón — nhưng không "chắc chắn".',
};

/**
 * K3 (22/10/2026): hỏi MỘT tháng thì hai hướng "rõ" không được "nói rõ, không rào đón" — vận tháng
 * là lớp mỏng nhất. Đổi chính mô tả hướng thay vì thêm luật đứng trên nó. Nói về ĐỘ TIN, không ép
 * nói nhẹ đi: tháng nặng vẫn là nặng.
 */
const MO_TA_HUONG_THANG: Partial<Record<NghiengVe['huong'], string>> = {
  'thuan-ro': 'thuận RÕ ở tầng tháng. Nói rõ chiều thuận, nhưng theo độ tin (như "nghiêng về…", "dễ…") — vận một tháng không đủ để nói chắc.',
  'can-ro': 'vướng RÕ ở tầng tháng. Nói rõ chiều vướng và đúng mức nặng của nó, nhưng theo độ tin (như "nghiêng về…", "dễ…") — vận một tháng không đủ để nói chắc.',
};

const NHAN_CHIEU: Record<NhomHuong, string> = { thuan: 'thuan', ngang: 'ngang', vuong: 'vuong' };

/** Lớp nào có F### trong gói — `dauMoc` của lớp vắng mặt không được đưa ra (mục 4.4). */
export function lopCoTrongGoi(goi: Pick<GoiBangChung, 'duKien'>): Set<LopDauMoc> {
  const loai = new Set(goi.duKien.map((d) => d.loai));
  const ra = new Set<LopDauMoc>(['nen']);
  if (loai.has('dai-van')) ra.add('dai-van');
  if (loai.has('luu-nien') || loai.has('luu-tinh')) ra.add('nam');
  if (loai.has('nguyet-han')) ra.add('thang');
  return ra;
}

const TEN_LOP: Record<LopDauMoc, (n: NghiengVe) => string> = {
  nen: () => 'sẵn trên lá số gốc',
  'dai-van': (n) => `thuộc đại vận${n.khoangTuoi ? ` ${n.khoangTuoi}` : ''}`,
  nam: (n) => `chạy theo năm ${n.namXem}`,
  thang: () => 'thuộc tháng đang xét',
};

export interface NghiengHienThi {
  /** Đầu mốc in KÈM tên: tên có trong chữ dữ kiện */
  dauMoc: DauMoc[];
  /** Đầu mốc in KHÔNG tên: sao chỉ có ở `d.sao` — giữ nét đời sống cho hướng, không cấp quyền gọi tên */
  anTen: DauMoc[];
  cachCuc: string[];
}

/**
 * Đầu mốc và cách cục mà `khoiNghiengFocused` thực sự in ra. Guard tên đọc
 * cùng hàm này, nên tên được phép gọi không lệch khỏi chữ model thấy.
 *
 * Chỉ in lớp có F### trong gói. Sao chỉ có ở `d.sao` (phụ tinh không trọng yếu,
 * không có trong câu dữ kiện) vẫn vào khối nhưng mất tên: in tên là để metadata
 * cấp quyền gọi tên qua cửa sau (A/B 04/10/2026: Phá Toái, Thiên Y).
 */
export function nghiengHienThi(
  n: NghiengVe | null,
  goi: Pick<GoiBangChung, 'duKien'>,
  khuon: PhanLoai['khuon']
): NghiengHienThi | null {
  if (!n || khuon === 'G') return null;
  const lop = lopCoTrongGoi(goi);
  const trongChu = tapTenTuGoi(goi.duKien);
  const trongSao = new Set(goi.duKien.flatMap((d) => (d.sao ?? []).map(khoaTen)));
  const dauMoc: DauMoc[] = [];
  const anTen: DauMoc[] = [];
  for (const d of n.dauMoc) {
    if (!lop.has(d.lop)) continue;
    const k = khoaTen(d.ten);
    if (trongChu.has(k)) dauMoc.push(d);
    else if (trongSao.has(k)) anTen.push(d);
  }
  return { dauMoc, anTen, cachCuc: [...n.cachCuc] };
}

/**
 * Khối kết luận của một quãng đọc. MỘT chỗ cho cả prompt lẫn bộ tên
 * được gọi: hai nơi dựng khối khác nhau là tên model vừa đọc trong prompt bị chặn thành "ngoài gói".
 */
export function khoiKetLuanLuot(
  n: NghiengVe | null,
  v: {
    goi: Pick<GoiBangChung, 'duKien'>;
    khuon: PhanLoai['khuon'];
    hoiThang?: boolean;
    /** Phần của tháng đang hỏi, khi các phần được đọc riêng */
    phanThang?: PhanThang;
    /** Khối của lượt đọc lá số gốc: thay hẳn khối kết luận của lớp hạn */
    goc?: string;
    /** Quãng còn lại của câu hỏi nhiều năm */
    chang?: KetLuanChangKhac;
    /** Tên việc đang hỏi, theo bảng lĩnh vực */
    tenViec?: string;
    /** Người hỏi muốn nghe kỹ: in thêm căn cứ */
    sau?: boolean;
  }
): string {
  if (v.goc !== undefined) return v.goc;
  if (!n?.lopHan || v.khuon === 'G') return khoiNghiengFocused(n, v.goi, v.khuon, v.hoiThang, v.phanThang?.ma);
  // Sao gốc vắng ở phần dữ kiện thì không nêu: model không có mã F nào để dẫn cho nó
  const nen = n.lopHan.nen.filter(tenCoTrongDuKien(v.goi));
  return khoiKetLuanChat({ ...n, lopHan: { ...n.lopHan, nen } }, { hoiThang: v.hoiThang, phanThang: v.phanThang, chang: v.chang, tenViec: v.tenViec, sau: v.sau });
}

/** Dấu hiệu chỉ gọi những tên sao đã in ở phần dữ kiện của lượt */
function tenCoTrongDuKien(goi: Pick<GoiBangChung, 'duKien'>): (d: DauMoc) => boolean {
  const tap = tapTenTuGoi(goi.duKien, [], [], true);
  return (d) => quetTen(d.ten).filter((t) => t.loai !== 'cung').every((t) => tap.has(khoaTen(t.ten)));
}

/**
 * Tập tên guard cho phép trong một lượt, dựng từ đúng các mặt chữ prompt in ra:
 * `noiDung` của dữ kiện, khối nghiêng (đầu mốc có tên, cách cục) và câu hỏi khi
 * tra cứu đích danh. `tenHien` là đầu mốc + cách cục đã in, dùng cho lớp sửa tên.
 */
export function tenDuocGoiTrongLuot(v: {
  goi: Pick<GoiBangChung, 'duKien'>;
  nghieng: NghiengVe | null;
  khuon: PhanLoai['khuon'];
  cauTraCuu?: string;
  /** Hỏi một tháng — để guard đọc đúng chữ khối nghiêng model thấy (K3) */
  hoiThang?: boolean;
  /** Khối của lượt đọc lá số gốc, đúng chuỗi đưa vào prompt */
  goc?: string;
  /** Quãng còn lại của câu hỏi nhiều năm, đúng bản đưa vào prompt */
  chang?: KetLuanChangKhac;
}): { tapTen: Set<string>; tenHien: string[] } {
  const hien = nghiengHienThi(v.nghieng, v.goi, v.khuon);
  const tenHien = hien ? [...hien.dauMoc.map((d) => d.ten), ...hien.cachCuc] : [];
  const chu = [khoiKetLuanLuot(v.nghieng, v), ...(v.cauTraCuu ? [v.cauTraCuu] : [])];
  return { tapTen: tapTenTuGoi(v.goi.duKien, chu, tenHien, !!v.nghieng?.lopHan), tenHien };
}

/**
 * Khối hướng của Focused. Khác `khoiNghiengVe` (STANDARD) ở ba chỗ: chỉ in lớp
 * có F### trong gói, không có lời dặn khuôn bài dài, và nói rõ chiều mã đã chốt
 * để model điền `direction` của `claims[0]`.
 */
export function khoiNghiengFocused(
  n: NghiengVe | null,
  goi: Pick<GoiBangChung, 'duKien'>,
  khuon: PhanLoai['khuon'],
  hoiThang = false,
  cuaSo?: string
): string {
  const hien = nghiengHienThi(n, goi, khuon);
  if (!n || !hien) return '';
  if (n.lopHan) {
    const dung = tenCoTrongDuKien(goi);
    const dong = (d: DauMoc) => `- ${d.ten}: ${d.y}`;
    const ben = (h: 'do' | 'can') => n.dauMoc.filter((d) => !d.haiMat && d.huong === h && dung(d)).map(dong).join('\n') || '(không có dữ kiện tương ứng)';
    const haiMat = n.dauMoc.filter((d) => d.haiMat && dung(d)).map(dong).join('\n');
    const nen = n.lopHan.nen.filter(dung).map(dong).join('\n');
    return `DỮ KIỆN VẬN HẠN CỦA ${n.namXem} — ${n.phanDoi}
Thuận lợi:\n${ben('do')}
Điều cản trở:\n${ben('can')}${haiMat ? `\nCó cả hai mặt:\n${haiMat}` : ''}
CUNG GỐC ĐẶT TRONG VẬN:\n${nen}${hien.cachCuc.length ? `\nCách cục đọc được ở phần này: ${hien.cachCuc.join(', ')}.` : ''}
HƯỚNG ĐÃ CHỐT: ${(hoiThang && MO_TA_HUONG_THANG[n.huong]) || MO_TA_HUONG[n.huong]}. ${cuaSo ? `Claim của cửa sổ ${cuaSo} dùng timeRefs ["${cuaSo}"] và direction "${NHAN_CHIEU[nhomCuaHuong(n.huong)]}"; không gán hướng phần này cho kết luận cả tháng.` : `"direction" của claims[0] là "${NHAN_CHIEU[nhomCuaHuong(n.huong)]}".`}
Chỉ diễn đạt kết quả và căn cứ ở trên. Không tự cân lại cung gốc, không suy thêm mức hoá giải, không bắt buộc nêu hai mặt hay bịa phía không có dữ kiện.
Khi nhắc tứ hoá: nêu đúng hoá, sao nhận hoá, cung và lớp/năm như mục F được dẫn; khi có nhiều cửa sổ, nói rõ thời điểm trong answer và dùng timeRefs trong claim. Mỗi hoá viết liền với đúng một sao nhận nó theo dữ kiện, dạng "Hóa <hoá> <lớp> vào <sao nhận hoá>" hoặc "<sao nhận hoá> có Hóa <hoá> <lớp>".
Không dùng chữ thiết kế hay ẩn dụ trong answer. KHÔNG viết các chữ sau, kể cả khi dữ kiện ở trên có chúng — thay bằng việc cụ thể ngoài đời: ${CHU_CAM_LOP_HAN.map((c) => `"${c}"`).join(', ')}.`;
  }
  const coTen = new Set(hien.dauMoc);
  // Giữ thứ tự gốc (theo trọng số) — đầu mốc không tên đứng đúng chỗ của nó.
  const dauMoc = n.dauMoc.filter((d) => coTen.has(d) || hien.anTen.includes(d));
  const dong = (d: DauMoc) =>
    coTen.has(d)
      ? `- ${d.ten} (${TEN_LOP[d.lop](n)}) — ${d.y}`
      : `- Một sao phụ riêng, KHÔNG gọi tên và không gán nét này cho sao khác (${TEN_LOP[d.lop](n)}) — ${d.y}`;
  const ben = (h: 'do' | 'can') => {
    const ds = dauMoc.filter((d) => d.huong === h);
    return ds.length ? ds.map(dong).join('\n') : '- (không có)';
  };
  const cachCuc = n.cachCuc.length ? `\nCách cục đọc được ở phần này: ${n.cachCuc.join(', ')}.` : '';
  return `DỮ KIỆN CỦA PHẦN ĐANG HỎI — ĐÃ ĐỌC XONG, KHÔNG ĐẢO:
Phần đời đang hỏi: ${n.phanDoi}.

Mở đường:
${ben('do')}

Cản lại:
${ben('can')}${cachCuc}

HƯỚNG ĐÃ CHỐT: ${(hoiThang && MO_TA_HUONG_THANG[n.huong]) || MO_TA_HUONG[n.huong]}
"direction" của claims[0] lượt này phải là "${NHAN_CHIEU[nhomCuaHuong(n.huong)]}". Câu trả lời chỉ được gọi tên các dữ kiện CÓ TÊN trong hai danh sách trên.`;
}

/* ----------------------------------------------------- mốc tính sẵn */

export interface MocTinhSan {
  bayGio: ThoiDiemAm;
  thoiGian: BoiCanhThoiGian;
  /** Năm âm hiệu lực bước sang đại vận mới ngay sau Tết */
  doiDaiVanSauTet?: boolean;
  /** Hướng của tháng theo cửa sổ âm (spec v2 §3.3) — chỉ khi hỏi một tháng */
  huongThang?: HuongThang | null;
  /** Mã nguyệt hạn + lưu niên của từng cửa sổ */
  maTheoCuaSo?: Record<string, string[]>;
}

const TRANG_THAI: Record<CuaSoAm['trangThai'], string> = { 'da-qua': 'đã qua', dang: 'đang diễn ra', toi: 'sắp tới' };
const TEN_CHIEU: Record<NhomHuong, string> = { thuan: 'thuận', ngang: 'không nghiêng hẳn bên nào', vuong: 'vướng' };
const SO_CHU = ['', 'một', 'hai', 'ba'];
const dmy = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const ngayHom = (d: Date) =>
  `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`;

/** Chiều của một cửa sổ, nếu đã tính. */
function chieuCuaSo(h: HuongThang | null | undefined, w: string): NhomHuong | undefined {
  if (!h) return undefined;
  return h.kieu === 'mot-chieu' ? h.nhom : h.theoCuaSo.find((x) => x.cuaSo === w)?.nhom;
}

/**
 * Khối THỜI GIAN (spec v2 §3.4): tháng người hỏi đang hỏi, các tháng âm chồng
 * lên nó, chiều của từng phần, và kết luận cách nói. Cùng chiều thì nói gộp,
 * không giải thích lịch; khác chiều mới tả hai phần.
 */
function khoiThoiGian(m: MocTinhSan): string[] {
  const t = m.thoiGian.thang!;
  const homNay = ngayHom(ngayDuongCua(m.bayGio));
  /** Cửa sổ đầu tháng đã qua và đã bỏ khỏi lượt (`phan-loai.ts`): chỉ nói phần còn lại */
  const tuNay = !!t.cuaSo.length && t.cuaSo[0].ma !== 'W1';
  const dong: string[] = [];
  if (t.muc.loai === 'thang-duong') {
    dong.push(
      `THỜI GIAN NGƯỜI HỎI ĐANG HỎI: tháng ${t.muc.thang}/${t.muc.nam} dương lịch — ${TRANG_THAI[t.trangThai]} (hôm nay ${homNay}).`
    );
    dong.push(
      tuNay
        ? 'Vận tháng tính theo âm lịch. Phần đầu tháng thuộc tháng âm trước và đã qua, lượt này chỉ đọc phần còn lại:'
        : t.cuaSo.length > 1
          ? `Vận tháng tính theo âm lịch. Tháng này phủ ${SO_CHU[t.cuaSo.length]} tháng âm:`
          : 'Vận tháng tính theo âm lịch. Tháng này nằm trọn trong một tháng âm:'
    );
  } else {
    const w = t.cuaSo[0];
    dong.push(
      `THỜI GIAN NGƯỜI HỎI ĐANG HỎI: tháng ${t.muc.thangAm}${t.muc.nhuan ? ' nhuận' : ''} âm lịch năm ${t.muc.namAm}${
        w ? ` (${dmy(w.tuNgay)}/${w.tuNgay.slice(0, 4)}–${dmy(w.denNgay)}/${w.denNgay.slice(0, 4)} dương lịch)` : ''
      } — ${TRANG_THAI[t.trangThai]} (hôm nay ${homNay}).`
    );
    if (t.khongCoNhuan) dong.push(`Năm này không có tháng ${t.muc.thangAm} nhuận, đọc tháng ${t.muc.thangAm} âm thường.`);
  }
  for (const w of t.cuaSo) {
    const chieu = chieuCuaSo(m.huongThang, w.ma);
    const ma = m.maTheoCuaSo?.[w.ma] ?? [];
    dong.push(
      `  ${w.ma}: ${dmy(w.tuNgay)}–${dmy(w.denNgay)}, thuộc tháng ${w.thangAm}${w.nhuan ? ' nhuận' : ''} âm — ${TRANG_THAI[w.trangThai]}` +
        `${chieu ? ` — kết luận: ${TEN_CHIEU[chieu]}` : ''}${ma.length ? ` — căn cứ ${ma.join(', ')}` : ''}`
    );
  }
  const h = m.huongThang;
  if (h?.kieu === 'hai-nua') {
    const dau = t.cuaSo[0];
    dong.push(
      `KẾT LUẬN THỜI GIAN: các phần KHÁC CHIỀU → tả ${tuNay ? 'quãng từ nay' : 'đầu tháng'} (đến khoảng ${Number(dau.denNgay.slice(8, 10))}/${Number(dau.denNgay.slice(5, 7))}) và phần còn lại của tháng một cách tự nhiên; có thể nói một câu ngắn vì sao (vận tháng theo âm lịch). Không gọi tên ${t.cuaSo.map((w) => w.ma).join('/')}.`
    );
    dong.push(
      `Claim nói về một phần tháng thì "timeRefs" là đúng mã phần đó (${h.theoCuaSo
        .map((x) => `["${x.cuaSo}"]`)
        .join(' hoặc ')}) và "direction" là chiều của phần đó (${h.theoCuaSo
        .map((x) => `${x.cuaSo}: "${NHAN_CHIEU[x.nhom]}"`)
        .join(', ')}). Mỗi phần cần ít nhất một claim dẫn căn cứ của phần đó.`
    );
  } else if (t.cuaSo.length > 1) {
    dong.push(
      `KẾT LUẬN THỜI GIAN: ${t.cuaSo.length > 2 ? 'các' : 'hai'} phần CÙNG CHIỀU → nói gộp ${tuNay ? 'từ nay tới hết' : 'cả'} tháng ${t.muc.loai === 'thang-duong' ? t.muc.thang : t.muc.thangAm}, KHÔNG giải thích âm/dương lịch.`
    );
  } else {
    dong.push(`KẾT LUẬN THỜI GIAN: nói về ${tuNay ? 'quãng từ nay tới hết tháng' : 'cả tháng'}, KHÔNG giải thích âm/dương lịch.`);
  }
  dong.push('Không cộng, không chấm điểm, không gọi phần nào "nặng hơn" theo số ngày.');
  dong.push(
    'ĐỘ TIN: vận một tháng là lớp mỏng nhất của lá số. Nói theo độ tin ("nghiêng về…", "có khả năng…", "dễ…"), KHÔNG dùng "chắc chắn", "chắc luôn". ' +
      'Đổi cách nói, đừng lặp một cụm cho mọi câu; mỗi nhận định vẫn kèm lý do và việc cụ thể ngoài đời, đúng chuẩn thường. Không dùng "có thể… nhưng cũng có thể…" để né. ' +
      'Đây là chuyện độ tin, không phải độ nặng: tháng vướng nặng vẫn nói đúng là nặng.'
  );
  if (t.trangThai === 'da-qua') {
    dong.push('Tháng này ĐÃ QUA: "answer" nói như nhìn lại ("quãng đó…"), không dùng "sẽ", "sắp", "tới đây". Không viết "tháng này", "quãng này".');
  } else if (t.trangThai === 'toi') {
    dong.push(
      'Tháng này CHƯA TỚI: nói như dự báo ("tháng đó dễ…", "khi vào tháng đó…"), KHÔNG dùng "đang", KHÔNG gọi là "tháng này". ' +
        'Đây chính là tháng người dùng hỏi (kể cả khi họ nói "tháng sau", "tháng tới"). Căn cứ của tháng đó đã có trong gói — KHÔNG nói "chưa có căn cứ cho tháng sau / tháng đó"; có căn cứ vẫn nói theo độ tin như trên.'
    );
  }
  return dong;
}

/**
 * `khuon` D: bỏ hai dòng tự mời mốc nhỏ hơn năm ("còn N tháng", "Sau Tết") —
 * "khi nào" chỉ đọc mức năm (chủ dự án 04/10).
 */
export function khoiMoc(m: MocTinhSan, khuon?: PhanLoai['khuon']): string {
  const { namHieuLuc, thang } = m.thoiGian;
  const dong = [`Năm đang đọc: năm âm ${namHieuLuc} (${canChiCuaNam(namHieuLuc)}).`];
  if (thang) dong.push(...khoiThoiGian(m));
  else dong.push('Câu hỏi không chỉ một tháng cụ thể — không tự nêu tháng nào.');
  if (namHieuLuc === m.bayGio.nam && khuon !== 'D') {
    const con = 12 - m.bayGio.thang;
    dong.push(con > 0 ? `Năm âm ${namHieuLuc} còn ${con} tháng sau tháng hiện tại.` : `Năm âm ${namHieuLuc} đang ở tháng cuối.`);
  }
  // Từ 1/1 tới Tết mà đọc năm mới: người hỏi cần biết năm ấy chưa bắt đầu. Dòng này không nêu số năm
  // cũ và không nêu ngày, vì hai thứ đó nằm ngoài bộ mốc hợp lệ của câu trả lời.
  if (!thang && khuon !== 'D' && namHieuLuc === m.bayGio.nam + 1 && namHieuLuc === namDuongCua(m.bayGio)) {
    dong.push(
      `Năm ${namHieuLuc} (${canChiCuaNam(namHieuLuc)}) tính từ mùng 1 Tết; từ nay tới Tết vẫn còn trong năm cũ. Nhắc điều này một lần, bằng một câu ngắn.`
    );
  }
  if (m.thoiGian.cuoiNam && khuon !== 'D') {
    dong.push('Người hỏi nói "sắp tới" khi năm âm sắp hết: "answer" nói rõ đang đọc quãng từ giờ đến hết năm âm này; phần sau Tết thuộc năm mới, cần xem riêng.');
  }
  if (m.doiDaiVanSauTet && khuon !== 'D') dong.push('Sau Tết, người hỏi bước sang một đại vận mới.');
  return `MỐC THỜI GIAN (do Celes tính sẵn, chỉ dùng các mốc này):\n${dong.join('\n')}`;
}

/* --------------------------------------------------------- lắp prompt */

/** Bốn âm tiết mở đầu của 3 tin trợ lý gần nhất — để dặn model đừng mở lại y như thế. */
export function moDauCu(lichSu: readonly TinNhan[]): string[] {
  return lichSu
    .filter((t) => t.vaiTro === 'tro-ly')
    .slice(-3)
    .map((t) => t.noiDung.trim().split(/\s+/).slice(0, 4).join(' '))
    .filter((x) => x.length > 0);
}

export interface DauVaoPromptFocused {
  lopHanMoi?: boolean;
  nghiengTheoCuaSo?: { cuaSo: string; n: NghiengVe }[];
  goi: GoiBangChung;
  /** Câu NGƯỜI DÙNG gõ — `goi.cauHoi` có thể là câu ghép tên cung (mục 15 L1) */
  cauHoiGoc: string;
  lichSu: TinNhan[];
  daNoiTruoc: string[];
  nghieng: NghiengVe | null;
  phanLoai: PhanLoai;
  mucAnToan: MucAnToan;
  moc: MocTinhSan;
  laTiepTuChip: boolean;
  /** Câu mã đứng đầu lượt (E, N2, N4) — model đọc để không viết trùng */
  cauMa: string[];
  ngonNgu?: NgonNgu;
  /** Bản lần một và lỗi cứng của nó — chỉ có ở lần viết lại (spec 5.3) */
  vietLai?: { answer: string; loi: LoiCung[] };
  /** Giải thích lượt trước (spec 6.2): kết luận vừa đưa + mã căn cứ THEO GÓI LƯỢT NÀY */
  luotTruoc?: { claim: string; chieu?: string; maCanCu: string[] };
  /** Câu hỏi lại F2 đã giải (spec 6.1) */
  laSoCuaAi?: { loai: 'nguoi-duoc-hoi'; vai: string; nhan: string } | { loai: 'nguoi-hoi' };
  /** Hoàn cảnh người đọc đã kể, mang từ lượt trước (spec 6.3 bước 5) */
  hoanCanhTruoc?: string[];
  /** Nghiệm lý T### (CEL-196) — chỉ có khi cờ bật và có mục khớp; rỗng = prompt y như cờ tắt */
  nghiemLy?: NghiemLyTrongGoi[];
  /** Lượt đọc lá số gốc: khối kết luận riêng và kiểu câu riêng */
  goc?: { khoi: string; kieu: KieuGoc };
  /** Câu hỏi nhiều năm: mốc của quãng đang đọc thay cho khối mốc theo năm */
  nhieuNam?: ChangDoc;
  /** Hỏi "tháng nào": bảng các tháng đã chấm; tháng được chọn nằm sẵn trong `moc.thoiGian.thang` */
  thangQuet?: KetQuaThang;
  chang?: KetLuanChangKhac;
  /** Tên việc đang hỏi, theo bảng lĩnh vực */
  tenViec?: string;
}

/** Dòng "lá số của ai" sau khi người dùng trả lời câu hỏi lại (spec 6.1) */
export function dongLaSoCuaAi(l: NonNullable<DauVaoPromptFocused['laSoCuaAi']>): string {
  if (l.loai === 'nguoi-hoi') {
    return 'Lá số đang mở là của chính người dùng. Câu hỏi về người thân thì đọc qua quan hệ, không luận vận riêng của người kia.';
  }
  return l.vai === 'con'
    ? "Lá số đang mở là của người được hỏi (con của người dùng). Gọi người đó bằng 'bé' hoặc 'con bạn', không gọi 'bạn'."
    : `Lá số đang mở là của người được hỏi (${l.nhan} của người dùng). Gọi người đó bằng '${l.nhan} bạn', không gọi 'bạn'.`;
}

/** Khối LƯỢT TRƯỚC (spec 6.2, nguyên văn). `claim` đã bỏ xuống dòng và cắt ≤200 ký tự. */
export function khoiLuotTruoc(l: NonNullable<DauVaoPromptFocused['luotTruoc']>): string {
  const chieu = l.chieu ? ` (chiều: ${l.chieu})` : '';
  const ma = l.maCanCu.length ? l.maCanCu.join(', ') : 'không còn mã nào trong gói lượt này';
  return (
    `LƯỢT TRƯỚC\nKết luận Celes vừa đưa: «${l.claim}»${chieu}. Căn cứ đã dùng: ${ma} (mã theo gói LƯỢT NÀY). ` +
    'Người dùng hỏi vì sao. Giải thích ĐÚNG kết luận này bằng ĐÚNG các căn cứ này; được bổ sung căn cứ khác trong gói nếu cần. Không đổi kết luận.'
  );
}

/** "Viết lại TOÀN BỘ" — không bảo "sửa câu X": model sửa vá thì lỗi trôi sang câu bên cạnh. */
export function khoiVietLai(v: NonNullable<DauVaoPromptFocused['vietLai']>): string {
  const loi = v.loi.map((l) => `- ${l.chiTiet}${l.doan ? ` (quanh đoạn: "${l.doan}")` : ''}`).join('\n');
  const cu = v.answer ? `\nBản trước (để biết chỗ sai, không chép lại):\n"${v.answer}"` : '';
  return `Viết lại TOÀN BỘ câu trả lời. Lỗi:\n${loi}${cu}`;
}

/** Khối dữ kiện của lượt, đúng chữ model viết bài thấy. Lượt sửa câu (`sua-ban.ts`) in lại y nguyên. */
export function khoiDuKienLuot(v: DauVaoPromptFocused): string {
  return khoiDuKienChat(v.goi);
}

/** Khối mốc thời gian của lượt; null khi câu hỏi chỉ đọc lá gốc. */
export function khoiMocLuot(v: DauVaoPromptFocused): string | null {
  if (v.goc) return null;
  if (v.nhieuNam) return khoiMocNhieuNam(v.nhieuNam);
  const moc = khoiMoc(v.moc, v.phanLoai.khuon);
  return v.thangQuet ? [moc, khoiQuetThang(v.thangQuet)].filter(Boolean).join('\n\n') : moc;
}

/** Dữ kiện + mốc của lượt cho lần sửa câu: đúng chữ model viết bài đã thấy, không kèm lời dặn viết bài. */
export const khoiChoSuaCau = (v: DauVaoPromptFocused): string =>
  chuNguonLopHan([khoiDuKienLuot(v), khoiMocLuot(v)].filter(Boolean).join('\n\n'), v.lopHanMoi);

export function dungPromptFocused(v: DauVaoPromptFocused): { system: string; user: string } {
  const bc = chonBoiCanhHoiThoai(v.cauHoiGoc, v.lichSu, v.laTiepTuChip);
  const phan: string[] = [khoiDuKienLuot(v)];
  // T### đứng ngay sau dữ kiện + nguồn, trước mọi khối dẫn khác: cách đọc ưu tiên của lượt.
  const t = khoiNghiemLy(v.nghiemLy ?? []);
  if (t) phan.push(t);

  const hoiThang = !!v.moc.thoiGian.thang;
  const khoi = (n: NghiengVe | null, cuaSo?: string) =>
    khoiKetLuanLuot(n, {
      goi: v.goi,
      khuon: v.phanLoai.khuon,
      hoiThang,
      phanThang: cuaSo ? { ...v.moc.thoiGian.thang?.cuaSo.find((w) => w.ma === cuaSo), ma: cuaSo } : undefined,
      goc: v.goc?.khoi,
      chang: v.chang,
      tenViec: v.tenViec,
      sau: v.phanLoai.sau,
    });
  const nghieng = v.lopHanMoi && v.nghiengTheoCuaSo?.length
    ? v.nghiengTheoCuaSo.map((x) => khoi(x.n, x.cuaSo)).join('\n\n')
    : khoi(v.nghieng);
  if (nghieng) phan.push(nghieng);
  // Chuyện của cả đời thì không đưa mốc thời gian: thấy "năm nay" là model kéo câu trả lời về năm nay
  const moc = khoiMocLuot(v);
  if (moc) phan.push(moc);
  // N1: hỏi một tháng thì phải có câu dựa trên lớp tháng (eval 03/10: một ca chỉ dẫn sao gốc).
  const maThang = v.goi.duKien.filter((d) => d.loai === 'nguyet-han').map((d) => d.id);
  if (v.moc.thoiGian.thang && maThang.length && v.moc.huongThang?.kieu !== 'hai-nua') {
    phan.push(
      `Câu hỏi về MỘT tháng: ít nhất một claim phải dẫn dữ kiện của tháng đang đọc (${maThang.join(', ')}). ` +
        'Phần đó nói sao ở cung tháng làm phần ĐANG HỎI thuận hay vướng hơn trong tháng; KHÔNG mượn nghĩa của tên cung đó ' +
        '(cha mẹ, nhà cửa, anh em…) để suy sang phần đang hỏi.'
    );
  }

  if (v.daNoiTruoc.length) {
    phan.push(
      `ĐÃ NÓI VỚI NGƯỜI NÀY Ở BÀI LUẬN (không phải dữ kiện, không trích mã; giữ nhất quán, đừng lặp nguyên văn):\n${v.daNoiTruoc
        .map((d) => `- ${d}`)
        .join('\n')}`
    );
  }
  const tuKe = [...new Set([...bc.dieuTuKe, ...(v.hoanCanhTruoc ?? [])])];
  if (tuKe.length) {
    phan.push(`ĐIỀU NGƯỜI ĐỌC TỰ KỂ (bối cảnh, KHÔNG phải dữ kiện lá số):\n${tuKe.map((d) => `- ${d}`).join('\n')}`);
  }
  if (v.luotTruoc) phan.push(khoiLuotTruoc(v.luotTruoc));
  if (v.laSoCuaAi) phan.push(dongLaSoCuaAi(v.laSoCuaAi));
  if (bc.machDangNoi.length) {
    phan.push(
      `ĐANG NÓI DỞ — đi tiếp mạch này, đừng luận lại từ đầu:\n${bc.machDangNoi
        .map((t) => `${t.vaiTro === 'nguoi-dung' ? 'Người hỏi' : 'Bạn'}: ${t.noiDung}`)
        .join('\n')}`
    );
  }
  const cu = moDauCu(v.lichSu);
  const dan: string[] = [
    khoiKhuonChat(
      v.phanLoai,
      v.mucAnToan,
      v.goc?.kieu,
      v.nhieuNam && !v.nhieuNam.quet ? cauDanNhieuNam(v.nhieuNam, !!v.chang) : undefined,
      v.thangQuet ? cauDanQuetThang(v.thangQuet) : v.nhieuNam?.quet && cauDanQuet(v.nhieuNam.quet)
    ),
  ];
  if (v.cauMa.length) {
    dan.push(`Câu mở của lượt đã có sẵn, người đọc sẽ thấy nó trước phần của bạn:\n"${v.cauMa.join(' ')}"\nĐừng viết lại ý đó.`);
  }
  if (cu.length) dan.push(`Mấy tin trước đã mở bằng: ${cu.map((c) => `"${c}…"`).join(', ')}. Đừng mở lại như vậy.`);
  if (v.vietLai) dan.push(khoiVietLai(v.vietLai));
  phan.push(dan.filter(Boolean).join('\n'));

  return {
    system: chuNguonLopHan(SYSTEM_CHAT, v.lopHanMoi),
    user: chuNguonLopHan(`${phan.join('\n\n')}\n\nCÂU HỎI HIỆN TẠI\n${v.cauHoiGoc}`, v.lopHanMoi),
  };
}
