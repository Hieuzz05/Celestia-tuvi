/**
 * Câu hỏi nói về nhiều năm ("mười năm tới công việc của tôi ra sao?", "mấy năm nay tôi hay ốm"):
 * đại vận nào phủ quãng ấy (CEL-200 #18).
 *
 * Chỉ đọc đại vận đang chạy thì hụt hai chỗ. Đại vận ấy hết giữa chừng: phần sau của quãng được hỏi
 * không có căn cứ nào. Đại vận ấy chỉ còn năm nay: cả câu trả lời nói về một vận sắp xong.
 * Quãng hai năm ("một, hai năm tới") thì đọc từng năm: nói mười năm cho câu ấy là nói chung chung.
 */
import { cungDaiVan, type LaSo } from '@/lib/tuvi/ansao';
import { chonBoiCanh, type DuKienLaSo } from '../boi-canh-la-so';
import type { NghiengVe } from '../nghieng-ve';
import { soNamDuocHoi, type KeHoachTruyVan, type LopHan } from '../planner';
import { khopCum } from './khop';
import { KIEU_QUET, khoiMocQuet, type KetQuaQuet, type KieuQuet } from './quet-nam';

/** `so` > 0: quãng phía trước, < 0: quãng tới giờ, 0: chính đại vận đang chạy */
export interface QuangNam {
  so: number;
  /** Hỏi đích danh đại vận kế tiếp */
  vanSau?: true;
  /** "Bao giờ", "năm nào", "năm nay hay sang năm": chấm từng năm, `so` năm kể từ năm `tu` */
  quet?: KieuQuet;
  tu?: number;
  /** Các năm người hỏi tự nêu */
  nam?: number[];
}

const VAN_SAU = '(?:đại vận|đại hạn|vận) (?:sau|kế|kế tiếp|tiếp theo|sắp tới)|(?:đại vận|đại hạn) tới|giai đoạn (?:sau|kế tiếp|tiếp theo)';
const VAN_SAU_KD = '(?:dai van|dai han) (?:sau|toi|ke|ke tiep|tiep theo|sap toi)|giai doan (?:sau|ke tiep|tiep theo)';
const VAN_NAY = '(?:10|mười|chục) năm này|(?:vận|hạn) (?:10|mười|chục) năm nay';
const VAN_NAY_KD = '(?:10|muoi|chuc) nam nay|(?:van|han) (?:10|muoi|chuc) nam nay';
const VE_SAU = 'tương lai|sau này|về sau|về lâu|lâu dài|dài hạn|giai đoạn tới';
const VE_SAU_KD = 'tuong lai|sau nay|ve sau|ve lau|lau dai|dai han|giai doan toi';

/** "Tương lai", "sau này" không nói con số: đọc như mười năm, tức luôn có đại vận kế */
const NAM_VE_SAU = 10;

export function docQuangNam(cauHoi: string): QuangNam {
  if (khopCum(cauHoi, VAN_SAU, VAN_SAU_KD)) return { so: NAM_VE_SAU, vanSau: true };
  // "Mười năm này", "vận mười năm nay" là đại vận đang đi, không phải mười năm đã qua
  if (khopCum(cauHoi, VAN_NAY, VAN_NAY_KD)) return { so: 0 };
  const so = soNamDuocHoi(cauHoi);
  if (so !== null) return { so };
  return { so: khopCum(cauHoi, VE_SAU, VE_SAU_KD) ? NAM_VE_SAU : 0 };
}

export function quangNamHopLe(x: unknown): x is QuangNam {
  if (typeof x !== 'object' || x === null) return false;
  const { so, vanSau, quet, tu, nam } = x as Record<string, unknown>;
  const laNam = (n: unknown) => Number.isInteger(n) && (n as number) >= 1900 && (n as number) <= 2200;
  return (
    Number.isInteger(so) &&
    Math.abs(so as number) <= 30 &&
    (vanSau === undefined || vanSau === true) &&
    (quet === undefined ? tu === undefined && nam === undefined : KIEU_QUET.includes(quet as KieuQuet) && (so as number) > 0 && laNam(tu)) &&
    (nam === undefined || (Array.isArray(nam) && nam.length >= 2 && nam.length <= 6 && nam.every(laNam)))
  );
}

export interface Chang {
  /** "đại vận 25–34 tuổi" hoặc "năm 2027" */
  ten: string;
  /** Năm âm đầu và cuối */
  tuNam: number;
  denNam: number;
}

export interface ChangDoc {
  /** Quãng hai năm thì đọc từng năm; dài hơn thì đọc đại vận */
  cap: 'dai-van' | 'nam';
  lopHan: LopHan[];
  /** Năm âm đang chạy */
  nay: number;
  /** Quãng trả lời cho câu hỏi */
  chinh: Chang;
  /** Năm âm dùng để đọc lớp hạn của `chinh` */
  namDoc: number;
  /** Đại vận đang chạy sắp hết nên `chinh` là đại vận kế: năm âm cuối của đại vận đang chạy */
  hetNam?: number;
  /** Quãng còn lại của câu hỏi */
  khac?: Chang & { viTri: 'truoc' | 'sau' };
  /** Lượt chấm từng năm: `chinh` là năm đã chọn, `khac` là năm nêu kèm */
  quet?: KetQuaQuet;
}

const changNam = (nam: number): Chang => ({ ten: `năm ${nam}`, tuNam: nam, denNam: nam });

function changTai(laSo: LaSo, nam: number): Chang | null {
  const sinh = laSo.thongTin.amLich.nam;
  const dv = cungDaiVan(laSo, nam - sinh + 1)?.daiVan;
  return dv ? { ten: `đại vận ${dv.tuTuoi}–${dv.denTuoi} tuổi`, tuNam: sinh + dv.tuTuoi - 1, denNam: sinh + dv.denTuoi - 1 } : null;
}

/** `null` khi người hỏi chưa vào đại vận đầu */
export function chonChang(laSo: LaSo, namXem: number, q: QuangNam): ChangDoc | null {
  if (Math.abs(q.so) === 2) {
    const [a, b] = q.so > 0 ? [namXem + 1, namXem + 2] : [namXem, namXem - 1];
    return {
      cap: 'nam',
      lopHan: ['ban-menh', 'dai-van', 'luu-nien'],
      nay: namXem,
      chinh: changNam(a),
      namDoc: a,
      khac: { ...changNam(b), viTri: q.so > 0 ? 'sau' : 'truoc' },
    };
  }
  const nay = changTai(laSo, namXem);
  if (!nay) return null;
  const chiNay: ChangDoc = { cap: 'dai-van', lopHan: ['ban-menh', 'dai-van'], nay: namXem, chinh: nay, namDoc: namXem };
  if (q.so < 0) {
    const truoc = namXem + q.so + 1 < nay.tuNam ? changTai(laSo, nay.tuNam - 1) : null;
    if (!truoc) return chiNay;
    // Mới sang đại vận này một hai năm: "mấy năm nay" phần lớn là chuyện của đại vận trước
    const daQua = namXem - nay.tuNam + 1;
    if (daQua <= 2 && -q.so - daQua > daQua) return { ...chiNay, chinh: truoc, namDoc: truoc.denNam, khac: { ...nay, viTri: 'sau' } };
    return { ...chiNay, khac: { ...truoc, viTri: 'truoc' } };
  }
  const sau = namXem + q.so > nay.denNam ? changTai(laSo, nay.denNam + 1) : null;
  if (!sau) return chiNay;
  // Vận này hết trong năm nay hay sang năm mà câu hỏi nhìn xa hơn: vận kế mới là phần phải trả lời
  const con = nay.denNam - namXem;
  if (q.vanSau || (con <= 1 && q.so - con > con + 1)) return { ...chiNay, chinh: sau, namDoc: sau.tuNam, hetNam: nay.denNam };
  return { ...chiNay, khac: { ...sau, viTri: 'sau' } };
}

/** Thay cho khối mốc thời gian theo năm: thấy "năm đang đọc" là model kéo câu trả lời về riêng năm nay */
export function khoiMocNhieuNam(c: ChangDoc): string {
  if (c.quet) return khoiMocQuet(c.quet, c.nay);
  const dai = (x: Chang) => (c.cap === 'nam' ? x.ten : `${x.ten}, từ năm âm ${x.tuNam} tới hết năm âm ${x.denNam}`);
  const dong = [`Bây giờ là năm âm ${c.nay}. Câu hỏi nói về ${c.cap === 'nam' ? 'hai năm' : 'một quãng nhiều năm, không phải riêng năm nay'}.`];
  if (c.hetNam) dong.push(`Đại vận đang chạy hết vào cuối năm âm ${c.hetNam}, nên lượt này đọc đại vận kế tiếp.`);
  dong.push(`Đang đọc: ${dai(c.chinh)}.`);
  if (c.khac) dong.push(`${c.khac.viTri === 'sau' ? 'Sau đó' : 'Trước đó'} là ${dai(c.khac)}.`);
  dong.push(c.cap === 'nam' ? 'Không chấm riêng một tháng nào.' : 'Không chấm riêng một năm hay một tháng nào trong quãng.');
  return `MỐC THỜI GIAN (do Celes tính sẵn, chỉ dùng các mốc này):\n${dong.join('\n')}`;
}

/** Dòng dặn đi cùng kiểu câu. `coKhac`: quãng còn lại có kết luận trong prompt */
export function cauDanNhieuNam(c: ChangDoc, coKhac: boolean): string {
  if (!c.khac || !coKhac) return `Câu hỏi nói về nhiều năm: trả lời cho cả ${c.chinh.ten}, không thu về riêng năm nay.`;
  const dau = `Câu hỏi nói về ${c.cap === 'nam' ? 'hai năm' : 'nhiều năm, qua hai đại vận'}: câu đầu trả lời cho ${c.chinh.ten}, sau đó nói `;
  if (c.khac.viTri === 'truoc') return `${dau}${c.khac.ten} trước đấy khác thế nào.`;
  return `${dau}${c.cap === 'nam' ? c.khac.ten : `từ năm ${c.khac.tuNam} sang ${c.khac.ten}`} phần này khác đi thế nào.`;
}

/** Dữ kiện của lượt nhiều năm: đại vận nào cũng nói rõ năm nào tới năm nào, quãng còn lại có dữ kiện riêng */
export function duKienNhieuNam(v: { laSo: LaSo; keHoach: KeHoachTruyVan; thangXem: number; duKien: readonly DuKienLaSo[]; chang: ChangDoc }): DuKienLaSo[] {
  const { cap, chinh, khac } = v.chang;
  const kemNam = (d: DuKienLaSo, c: Chang): DuKienLaSo => {
    if (cap !== 'dai-van') return d;
    if (d.loai === 'dai-van') return { ...d, noiDung: d.noiDung.replace(/ tuổi(?= đóng tại)/, ` tuổi (năm âm ${c.tuNam} tới ${c.denNam})`) };
    // Tứ hoá của đại vận theo suốt mười năm: để "tại năm 2026" thì câu trả lời gán nó cho riêng năm ấy
    if (d.loai === 'tu-hoa-dai-van') return { ...d, noiDung: d.noiDung.replace(/, tại năm \d{4}(?=:)/, '') };
    return d;
  };
  const ra = v.duKien.map((d) => kemNam(d, chinh));
  if (!khac) return ra;
  const lay = new Set<DuKienLaSo['lop']>(cap === 'nam' ? ['tieu-han', 'luu-nien'] : ['dai-han']);
  if (changTai(v.laSo, khac.tuNam)?.ten !== changTai(v.laSo, chinh.tuNam)?.ten) lay.add('dai-han');
  const cua = chonBoiCanh({
    laSo: v.laSo,
    keHoach: { ...v.keHoach, lopHan: v.chang.lopHan },
    namXem: khac.tuNam,
    thangXem: v.thangXem,
    focused: true,
    lopHanMoi: true,
  }).duKien.filter((d) => lay.has(d.lop));
  let so = Math.max(0, ...ra.map((d) => Number(/^F(\d+)$/.exec(d.id)?.[1] ?? 0)));
  return [...ra, ...cua.map((d) => ({ ...kemNam(d, khac), id: `F${String(++so).padStart(3, '0')}` }))];
}

/** Kết luận của quãng còn lại, đưa vào khối kết luận của lượt */
export interface KetLuanChangKhac {
  viTri: 'truoc' | 'sau';
  tuNam: number;
  denNam: number;
  n: NghiengVe;
}
