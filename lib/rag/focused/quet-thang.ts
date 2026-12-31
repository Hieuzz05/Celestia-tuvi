/**
 * "Tháng nào…": chấm từng tháng dương rồi trả lời bằng một tháng cụ thể (CELES-118).
 *
 * Cùng cách với `quet-nam.ts`: mã chấm bằng đúng phép cân của câu hỏi một tháng, chọn theo luật cố định,
 * model chỉ viết lời. Tháng đã chọn đi vào `thoiGian.thang`, nên từ đó trở đi lượt chạy y như khi người
 * dùng tự hỏi thẳng tháng ấy.
 */
import type { LaSo } from '@/lib/tuvi/ansao';
import type { ThoiDiemAm } from '@/lib/tuvi/bay-gio';
import { tinhNghiengVe, type HuongNghieng } from '../nghieng-ve';
import type { ChuDe, LopHan } from '../planner';
import { nhomCuaHuong } from './chot-huong';
import { khopCum } from './khop';
import type { PhanLoai } from './phan-loai';
import { KIEU_QUET, chonNam, kieuCua, mocNam, MUC, type KetQuaQuet, type KieuQuet, type NamQuet } from './quet-nam';
import type { ChamQuet, DiemQuet } from './quet-ke';
import { cuaSoAmCuaThangDuong, ngayDuongCua } from './thang-am';
import { themChuNam } from './nam-tran';

export interface ThangDuong {
  nam: number;
  thang: number;
}

export interface QuangThang {
  kieu: KieuQuet;
  ds: ThangDuong[];
  /** Người hỏi tự nêu các tháng: "tháng 3 hay tháng 5" */
  neuSan?: true;
}

/** Soát quãng tháng đi kèm lượt trước, trước khi dùng lại */
export function quangThangHopLe(x: unknown): x is QuangThang {
  if (typeof x !== 'object' || x === null) return false;
  const q = x as Record<string, unknown>;
  const so = (v: unknown, tu: number, den: number) => Number.isInteger(v) && (v as number) >= tu && (v as number) <= den;
  return (
    (KIEU_QUET as readonly unknown[]).includes(q.kieu) &&
    (q.neuSan === undefined || q.neuSan === true) &&
    Array.isArray(q.ds) && q.ds.length >= 1 && q.ds.length <= 12 &&
    q.ds.every((t) => typeof t === 'object' && t !== null && so(t.nam, 1900, 2200) && so(t.thang, 1, 12))
  );
}

const SO_THANG = 12;
/** Tháng đang chạy còn ít hơn chừng này ngày thì tính từ tháng sau */
const NGAY_CON_IT = 10;
const NAM_XA = 12;

const HOI_THANG = 'tháng nào|tháng mấy';
const HOI_THANG_KD = 'thang nao|thang may';
/** Hỏi chuyện đã qua, hỏi lịch, hay "tháng nào" theo nghĩa "mọi tháng" */
const KHONG_QUET =
  '(?:hồi|từ|kể từ|sinh|đẻ|sinh vào|đẻ vào|là|đã|vừa rồi) tháng (?:nào|mấy)|tháng nào(?: \\S+)? cũng|tháng nào (?:đó|đấy|ấy)|năm ngoái|năm trước|vừa qua|vừa rồi|thọ|qua đời|chết|sống (?:tới|đến|được)';
const KHONG_QUET_KD =
  '(?:hoi|tu|ke tu|sinh|sinh vao|la|da|vua roi) thang (?:nao|may)|thang nao(?: \\S+)? cung|thang nao (?:do|day|ay)|nam ngoai|nam truoc|vua qua|vua roi|qua doi|chet|song (?:toi|den|duoc)';
const HAI_THANG =
  /(?<![\p{L}\p{M}])th[aá]ng\s*(1[0-2]|[1-9])(?!\d)(?:\/(20\d{2}))?\s*(?:hay|hoặc|hoac)(?:\s+(?:là|la))?\s+th[aá]ng\s*(1[0-2]|[1-9])(?!\d)(?:\/(20\d{2}))?/iu;
const AM_LICH = /(?<![\p{L}\p{M}])(?:âm lịch|am lich|âm|nhuận|nhuan)(?![\p{L}\p{M}])/iu;
const MAY_THANG = /(?<!\d)(1[0-2]|[2-9])\s*th[aá]ng\s*(?:tới|toi|nữa|nua|sắp tới|sap toi)/iu;
const KHUC_NAM: [string, string, number, number][] = [
  ['nửa đầu năm|sáu tháng đầu năm|6 tháng đầu năm', 'nua dau nam|6 thang dau nam', 1, 6],
  ['nửa cuối năm|nửa sau năm|sáu tháng cuối năm|6 tháng cuối năm', 'nua cuoi nam|nua sau nam|6 thang cuoi nam', 7, 12],
  ['đầu năm', 'dau nam', 1, 4],
  ['cuối năm', 'cuoi nam', 9, 12],
];

const soThu = (t: ThangDuong) => t.nam * 12 + t.thang - 1;
const tuSo = (so: number): ThangDuong => ({ nam: Math.floor(so / 12), thang: (so % 12) + 1 });
const day = (tu: number, den: number) => Array.from({ length: Math.max(0, den - tu + 1) }, (_, i) => tuSo(tu + i));

/** `null`: lượt này không hỏi "tháng nào" về phía trước */
export function docQuetThang(v: {
  cauHoi: string;
  phanLoai: Pick<PhanLoai, 'khuon'>;
  bayGio: ThoiDiemAm;
  /** Các câu người dùng đã hỏi trước đó, cũ trước mới sau */
  cacCauTruoc?: readonly string[];
}): QuangThang | null {
  const { cauHoi, phanLoai, bayGio } = v;
  if (phanLoai.khuon === 'F1' || phanLoai.khuon === 'F2') return null;
  if (khopCum(cauHoi, KHONG_QUET, KHONG_QUET_KD)) return null;
  const homNay = ngayDuongCua(bayGio);
  const nay: ThangDuong = { nam: homNay.getUTCFullYear(), thang: homNay.getUTCMonth() + 1 };
  const het = new Date(Date.UTC(nay.nam, nay.thang, 0)).getUTCDate() - homNay.getUTCDate() + 1;
  const dau = soThu(nay) + (het < NGAY_CON_IT ? 1 : 0);
  const lich = { namAm: bayGio.nam, thangAm: bayGio.thang, namLich: nay.nam };
  // "Tổng quan 2027" rồi "tháng nào tốt nhất": tháng của 2027, không phải mười hai tháng tính từ hôm nay
  const namCuaCauTruoc = () => {
    for (const c of [...(v.cacCauTruoc ?? [])].reverse().slice(0, 3)) {
      const [m] = mocNam(themChuNam(c, nay.nam), lich);
      if (m) return m.nam >= nay.nam ? m.nam : undefined;
    }
  };
  const namHoi = mocNam(cauHoi, lich)[0]?.nam ?? (khopCum(cauHoi, HOI_THANG, HOI_THANG_KD) && !MAY_THANG.test(cauHoi) ? namCuaCauTruoc() : undefined);
  if (namHoi !== undefined && (namHoi < Math.min(nay.nam, bayGio.nam) || namHoi > nay.nam + NAM_XA)) return null;
  const kieu = kieuCua(cauHoi);

  const hai = AM_LICH.test(cauHoi) ? null : HAI_THANG.exec(cauHoi.normalize('NFC'));
  if (hai) {
    const dat = (thang: string, nam?: string): ThangDuong => {
      const t = Number(thang);
      return { thang: t, nam: nam ? Number(nam) : (namHoi ?? (t < nay.thang ? nay.nam + 1 : nay.nam)) };
    };
    const ds = [dat(hai[1], hai[2]), dat(hai[3], hai[4])].sort((a, b) => soThu(a) - soThu(b));
    if (soThu(ds[0]) === soThu(ds[1]) || soThu(ds[0]) < soThu(nay)) return null;
    return { kieu: kieu === 'xau' ? 'xau' : 'nhat', ds, neuSan: true };
  }

  if (!khopCum(cauHoi, HOI_THANG, HOI_THANG_KD)) return null;
  const khuc = KHUC_NAM.find(([co, khong]) => khopCum(cauHoi, co, khong));
  if (namHoi !== undefined || khuc) {
    // Tháng 1 dương luôn thuộc năm âm trước. Hỏi "tháng nào của 2027" mà đáp bằng tháng 1 thì căn cứ lại là
    // Hoá của năm 2026, người đọc thấy Celes nói lạc sang năm khác
    const [, , tuThang, denThang] = khuc ?? ['', '', 2, 12];
    const lay = (nam: number) => day(Math.max(dau, soThu({ nam, thang: tuThang })), soThu({ nam, thang: denThang }));
    const ds = lay(namHoi ?? nay.nam);
    // Khúc năm đã trôi qua mà không nói năm nào thì là khúc ấy của năm sau. "Năm nay" chỉ còn vài
    // tuần thì đọc thêm cho đủ ba tháng: năm âm còn chạy sang đầu năm dương sau.
    if (ds.length >= 2) return { kieu, ds };
    return { kieu, ds: khuc && namHoi === undefined ? lay(nay.nam + 1) : day(dau, dau + 2) };
  }
  const so = Number(MAY_THANG.exec(cauHoi)?.[1] ?? SO_THANG);
  return { kieu, ds: day(dau, dau + so - 1) };
}

/* ------------------------------------------------------------ chấm và chọn */

export interface ThangQuet extends ThangDuong {
  /** Chiều của từng phần tháng theo tháng âm, đúng thứ tự */
  phan: HuongNghieng[];
  /** Kết quả từng phần khi tháng được đọc bằng Tứ Hoá theo lớp */
  ma?: DiemQuet['ma'][];
}

export interface KetQuaThang {
  kieu: KieuQuet;
  ds: ThangQuet[];
  chon: ThangQuet;
  /** Tháng nêu kèm: tháng còn lại khi người hỏi tự nêu, tháng đứng sau, hay tháng nhẹ đi */
  kem?: ThangQuet;
  honNua?: ThangQuet;
  neuSan?: true;
  cungMuc?: true;
  sucKhoe?: true;
}

const THU_BAC: HuongNghieng[] = ['can-ro', 'can-nhe', 'can-bang', 'thuan-nhe', 'thuan-ro'];

/**
 * Một tháng dương phủ hai tháng âm. Cùng chiều thì lấy mức nhẹ hơn, để không hứa quá; khác chiều thì
 * không bên nào được nói thay cả tháng.
 */
export function gopPhan(phan: readonly HuongNghieng[]): HuongNghieng {
  const nhom = new Set(phan.map(nhomCuaHuong));
  if (nhom.size > 1) return 'can-bang';
  return [...phan].sort((a, b) => Math.abs(THU_BAC.indexOf(a) - 2) - Math.abs(THU_BAC.indexOf(b) - 2))[0];
}

/** `null` khi phần đang hỏi không chấm được chiều, hay chỉ còn một tháng để chọn */
export function quetThang(v: {
  laSo: LaSo;
  chuDe: ChuDe;
  lopHan: LopHan[];
  cungChinh?: string;
  hoiChung?: boolean;
  q: QuangThang;
  bayGio: ThoiDiemAm;
  cham?: ChamQuet;
}): KetQuaThang | null {
  const { laSo, chuDe, lopHan, cungChinh, hoiChung, q, bayGio } = v;
  const homNay = ngayDuongCua(bayGio);
  const bang = new Map<number, ThangQuet>();
  const cham: NamQuet[] = [];
  for (const t of q.ds) {
    const tatCa = cuaSoAmCuaThangDuong(t.nam, t.thang, homNay);
    // Engine chưa tách tháng nhuận: tháng dính phần nhuận không được đem ra chọn
    if (tatCa.some((w) => w.nhuan)) continue;
    const conLai = tatCa.filter((w) => w.trangThai !== 'da-qua');
    const so = soThu(t);
    if (v.cham) {
      const ke = (conLai.length ? conLai : tatCa).map((w) => v.cham!(w.namAm, w.thangAm));
      if (!ke.length) continue;
      const phan = ke.map((n) => n.huong);
      bang.set(so, { ...t, phan, ma: ke.map((n) => n.ma) });
      cham.push({ nam: so, tuoi: 0, huong: gopPhan(phan), hon: ke.reduce((a, n) => a + n.hon, 0) / ke.length });
      continue;
    }
    const ds = (conLai.length ? conLai : tatCa).map((w) =>
      tinhNghiengVe({ laSo, chuDe, lopHan, namXem: w.namAm, thangXem: w.thangAm, cungChinh, hoiChung, focused: true, lopHanMoi: true })
    );
    if (!ds.length || ds.some((n) => !n)) continue;
    const phan = ds.map((n) => n!.huong);
    bang.set(so, { ...t, phan });
    cham.push({ nam: so, tuoi: 0, huong: gopPhan(phan), hon: ds.reduce((a, n) => a + n!.canNang.do - n!.canNang.can, 0) / ds.length });
  }
  if (cham.length < 2) return null;
  const k: KetQuaQuet = chonNam(q.kieu, cham, [], !!q.neuSan);
  const lay = (n?: NamQuet) => (n ? bang.get(n.nam) : undefined);
  // Hỏi "tháng nào" mà câu trả lời là tháng sớm nhất thì không cần tháng đứng trước nó: bảng đã nói đủ
  const kem = q.kieu === 'mo' && !q.neuSan ? undefined : lay(k.kem);
  const honNua = lay(k.honNua);
  return {
    kieu: q.kieu,
    ds: cham.map((n) => bang.get(n.nam)!),
    chon: lay(k.chon)!,
    ...(kem ? { kem } : {}),
    ...(honNua ? { honNua } : {}),
    ...(q.neuSan ? { neuSan: true as const } : {}),
    ...(k.cungMuc ? { cungMuc: true as const } : {}),
    ...(chuDe === 'suc-khoe' || cungChinh === 'Tật Ách' ? { sucKhoe: true as const } : {}),
  };
}

/* ------------------------------------------------------------ chữ cho model */

const goi = (t: ThangDuong) => `tháng ${t.thang}/${t.nam}`;
const thuan = (t: ThangQuet) => nhomCuaHuong(gopPhan(t.phan)) === 'thuan';
const vuong = (t: ThangQuet) => nhomCuaHuong(gopPhan(t.phan)) === 'vuong';

function mucThang(t: ThangQuet): string {
  if (new Set(t.phan.map(nhomCuaHuong)).size === 1) return MUC[gopPhan(t.phan)];
  const ten = t.phan.length === 2 ? ['đầu tháng', 'cuối tháng'] : ['đầu tháng', 'giữa tháng', 'cuối tháng'];
  return t.phan.map((h, i) => `${ten[i]} ${MUC[h]}`).join(', ');
}

export const vetQuetThang = (k: KetQuaThang) => {
  const ma = (t: ThangDuong) => `${t.nam}/${t.thang}`;
  return `thang-${k.kieu}:${ma(k.ds[0])}-${ma(k.ds.at(-1)!)}>${ma(k.chon)}`;
};

export function khoiQuetThang(k: KetQuaThang): string {
  return [
    'Phần đang hỏi đã được xét riêng cho từng tháng dương:',
    ...k.ds.map((t) => `- ${goi(t)}: ${mucThang(t)}${t === k.chon ? ' (đang đọc kỹ tháng này)' : ''}`),
  ].join('\n');
}

/** Câu đầu phải là một tháng, và là đúng tháng mã đã chọn */
export function cauDanQuetThang(k: KetQuaThang): string {
  const { chon, kem, honNua } = k;
  const t = goi(chon);
  const quang = `từ ${goi(k.ds[0])} tới ${goi(k.ds[k.ds.length - 1])}`;
  const cau: string[] = [];
  if (k.kieu === 'xau') {
    cau.push('Người hỏi muốn biết tháng nào phải lo.');
    if (!vuong(chon)) {
      cau.push(`Câu đầu nói thẳng: ${quang} không có tháng nào phần này vướng hẳn. Rồi nói vì sao, lấy ${t} làm chỗ dựa; đừng tìm thêm chuyện để lo.`);
    } else {
      cau.push(`Câu đầu nói thẳng tháng phần này vướng nhất: ${t}. Đó là tháng cần để ý hơn, không phải tháng chuyện xấu chắc chắn tới. Rồi nói vướng ở đâu, trong đời thường là chuyện gì.`);
      if (k.cungMuc && kem) cau.push(`${hoaDau(goi(kem))} cũng ở mức ấy; nói rõ như vậy.`);
      else if (kem) cau.push(`Rồi một câu: ${goi(kem)} thì nhẹ hơn.`);
    }
  } else if (k.neuSan) {
    cau.push(`Người hỏi đang đặt ${k.ds.map(goi).join(' và ')} cạnh nhau. Câu đầu nói thẳng tháng nào hơn: ${t}.`);
    if (k.cungMuc) cau.push('Hai tháng cùng một mức, hơn nhau không nhiều; nói rõ như vậy.');
    else if (!thuan(chon)) cau.push('Tháng ấy đỡ hơn, chưa phải là thuận; nói rõ như vậy.');
    if (kem) cau.push(`Rồi một câu cho ${goi(kem)}, đúng mức đã ghi trong bảng.`);
  } else if (thuan(chon)) {
    cau.push(
      k.kieu === 'mo'
        ? `Người hỏi muốn biết tháng nào. Câu đầu nói thẳng: sớm nhất là ${t}.`
        : `Người hỏi muốn biết tháng nào hợp nhất. Câu đầu nói thẳng: ${t}, hợp nhất trong quãng ${quang}.`
    );
    cau.push('Rồi nói vì sao là tháng ấy, bằng đúng sao và cung của tháng.');
    if (honNua) cau.push(`${hoaDau(goi(honNua))} còn thuận hơn, nhắc trong một câu.`);
    else if (kem) cau.push(k.cungMuc ? `${hoaDau(goi(kem))} cũng ở mức ấy; nói rõ như vậy.` : `Rồi một câu cho tháng đứng sau, ${goi(kem)}.`);
  } else {
    cau.push(
      `Người hỏi muốn biết tháng nào, mà ${quang} chưa có tháng nào thuận hẳn cho phần này. Câu đầu nói thẳng điều đó, rồi nói tháng đỡ nhất là ${t}, đúng mức đã ghi trong bảng, và vì sao chưa thuận.`
    );
  }
  if (new Set(chon.phan.map(nhomCuaHuong)).size > 1) cau.push('Tháng này hai phần khác nhau: nói rõ phần nào đỡ hơn.');
  if (k.sucKhoe) cau.push('Đây là chuyện sức khoẻ: "thuận" là người nhẹ hơn, không phải khỏi bệnh; đừng hứa khỏi vào tháng nào.');
  cau.push('Chỉ nhắc các tháng có trong bảng, và không đọc cả bảng ra. Không chọn ngày.');
  return cau.join(' ');
}

const hoaDau = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
