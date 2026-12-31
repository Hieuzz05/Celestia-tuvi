/**
 * "Bao giờ…", "năm nào…", "năm nay hay sang năm": chấm từng năm rồi trả lời bằng một năm cụ thể
 * (CELES-102).
 *
 * Trước đây câu "bao giờ tôi lấy chồng" chỉ được chấm trên năm đang xem: câu trả lời nói về năm nay,
 * còn điều người ta hỏi (năm nào) thì không ai tính. Ở đây mã chấm từng năm bằng đúng bộ luật đang
 * chấm một năm, chọn năm theo luật cố định; model chỉ viết lời cho năm đã chọn.
 */
import type { LaSo } from '@/lib/tuvi/ansao';
import { tinhNghiengVe, type HuongNghieng, type NghiengVe } from '../nghieng-ve';
import { soNamDuocHoi, type ChuDe, type LopHan } from '../planner';
import type { ChangDoc, QuangNam } from './chang-van';
import { nhomCuaHuong } from './chot-huong';
import { khopCum, tu } from './khop';
import { loaiSuKienCua, type PhanLoai } from './phan-loai';
import type { ChamQuet, DiemQuet } from './quet-ke';

/** `mo`: bao giờ chuyện mong tới · `nhat`: năm nào hợp nhất, hay so mấy năm đã nêu · `xau`: năm nào phải lo */
export type KieuQuet = 'mo' | 'nhat' | 'xau';
export const KIEU_QUET: readonly KieuQuet[] = ['mo', 'nhat', 'xau'];

/** Câu hỏi không nói bao nhiêu năm: năm đầu và năm năm sau đó */
const SO_NAM_GAN = 6;
/** Quãng gần không có năm nào thuận thì nhìn thêm tới đây, để nói được năm thuận đầu tiên */
const SO_NAM_XA = 12;
/** Từ tháng 11 âm, năm đang chạy chỉ còn vài tuần: "bao giờ" tính từ năm sau */
const THANG_HET_NAM = 11;
const NHIEU_NAM_NEU_NHAT = 4;

const LOP_QUET: LopHan[] = ['ban-menh', 'dai-van', 'luu-nien'];

/* ------------------------------------------------------------ đọc câu hỏi */

/** Hỏi khoảng cách hay tuổi thay cho "bao giờ". "Hơn mấy tuổi" là hỏi tuổi người kia, không phải hỏi lúc nào. */
const HOI_BAO_LAU =
  '(?:bao lâu|mấy năm|bao nhiêu năm) nữa|còn bao lâu|chừng nào|(?<!(?:hơn|kém|cách|chênh)(?: nhau)? )(?:mấy|bao nhiêu) tuổi (?:thì|mới|sẽ|lấy|cưới|kết hôn|lập|có con|sinh con|giàu|mua|được)';
const HOI_BAO_LAU_KD =
  '(?:bao lau|may nam|bao nhieu nam) nua|con bao lau|chung nao|(?<!(?:hon|kem|cach|chenh)(?: nhau)? )(?:may|bao nhieu) tuoi (?:thi|moi|se|lay|cuoi|ket hon|lap|co con|sinh con|giau|mua|duoc)';

/** Có chữ "bao giờ", "khi nào" mà không hỏi một năm phía trước */
const KHONG_HOI_NAM =
  '(?:hơn|kém|cách|thua)(?: \\S+){0,3} (?:mấy|bao nhiêu) tuổi|(?:từ|kể từ|hồi) (?:bao giờ|khi nào|lúc nào|năm nào|bao lâu|hồi nào)|hồi nào|(?:chưa|không|chẳng|đã|có) bao giờ|(?:bao giờ|khi nào|lúc nào|năm nào)(?: (?:tôi|mình|em|anh|chị|con|cháu|nó|họ|mà|thì))? cũng|tháng nào|tháng mấy|ngày nào|giờ nào|mùa nào|quý nào|thọ|sống (?:tới|đến|được)|qua đời|chết';
const KHONG_HOI_NAM_KD =
  '(?:hon|kem|cach|thua)(?: \\S+){0,3} (?:may|bao nhieu) tuoi|(?:tu|ke tu|hoi) (?:bao gio|khi nao|luc nao|nam nao|bao lau|hoi nao)|hoi nao|(?:chua|khong|chang|da|co) bao gio|(?:bao gio|khi nao|luc nao|nam nao)(?: (?:toi|minh|em|anh|chi|con|chau|no|ho|ma|thi))? cung|thang nao|thang may|ngay nao|gio nao|mua nao|quy nao|song (?:toi|den|duoc)|qua doi|chet';

const NHAT =
  '(?:đẹp|tốt|hợp|thuận|thuận lợi|may|may mắn|khá|sáng|ổn|thích hợp|phù hợp|rực rỡ|vượng|lên)(?: \\S+){0,2} nhất';
const NHAT_KD = '(?:dep|tot|hop|thuan|thuan loi|may man|thich hop|phu hop|ruc ro|vuong)(?: \\S+){0,2} nhat';
const LO =
  '(?:xấu|khó|vất vả|nặng|tệ|xui|đen|căng|mệt|trắc trở|lận đận|đáng lo|lo)(?: \\S+){0,2} nhất|đáng lo|lo lắng|dè chừng|vất vả|khó khăn|sóng gió|xui xẻo|đen đủi|cẩn thận|đề phòng|gặp hạn|gặp nạn|hạn nặng|năm hạn';
const LO_KD =
  '(?:xau|kho|vat va|nang|xui|den|cang|met|trac tro|lan dan|lo)(?: \\S+){0,2} nhat|dang lo|lo lang|de chung|vat va|kho khan|song gio|xui xeo|den dui|can than|de phong|gap han|gap nan|han nang|nam han';
/** "Bao giờ hết khổ", "đỡ vất vả": mong chuyện xấu qua đi, tức là hỏi năm thuận */
const HET_LO = 'hết|đỡ|bớt|qua|qua khỏi|thoát|khỏi|dứt|vượt|ngớt|giảm|chấm dứt|nhẹ';
const HET_LO_KD = 'het|do|bot|qua khoi|thoat|khoi|dut|vuot|ngot|giam|cham dut';
/** "Tháng nào nên cẩn thận": có chữ "nên" mà vẫn là hỏi quãng khó */
const CAN_LO = '(?:nên|cần|phải) (?:\\S+ )?(?:cẩn thận|đề phòng|dè chừng|để ý|thận trọng|kiêng)';
const CAN_LO_KD = '(?:nen|can|phai) (?:\\S+ )?(?:can than|de phong|de chung|de y|than trong|kieng)';
/** Chuyện nghe như xấu nhưng người hỏi tự định làm */
const TU_DINH = 'nên|muốn|định|tính|nghỉ việc|bỏ việc|thôi việc|chuyển việc|nhảy việc';
const TU_DINH_KD = 'nen|muon|dinh|nghi viec|bo viec|thoi viec|chuyen viec|nhay viec';

const DUOI_CAU = tu('vậy|thế|ạ|nhỉ|đây|hả|nhé|ta|à|nha|ơi|celes|vay|the|nhi|day|ha|nhe|a');

/**
 * Phần nói ĐIỀU đang chờ. "Mấy năm nay tôi thua lỗ, bao giờ mới khá lên": chuyện được hỏi là "khá
 * lên", không phải "thua lỗ". Chữ hỏi đứng cuối ("tôi mất việc khi nào") thì lấy phần đứng trước nó.
 */
function veHoi(cauHoi: string): string {
  const cau = chuThuong(cauHoi);
  const hoi = CHU_HOI.exec(cau);
  if (!hoi) return cau;
  const cuoi = hoi.index + hoi[0].length;
  const sau = /^[^,.;?!]*/.exec(cau.slice(cuoi))![0].replace(new RegExp(DUOI_CAU.source, 'giu'), ' ').trim();
  return sau || cau.slice(0, hoi.index).split(/[,.;?!]/).at(-1)!.trim() || cau;
}

export function kieuCua(cauHoi: string): KieuQuet {
  if (khopCum(cauHoi, NHAT, NHAT_KD)) return 'nhat';
  const ve = veHoi(cauHoi);
  if (khopCum(ve, CAN_LO, CAN_LO_KD)) return 'xau';
  if (khopCum(ve, HET_LO, HET_LO_KD) || khopCum(ve, TU_DINH, TU_DINH_KD)) return 'mo';
  return loaiSuKienCua(ve) === 'xau' || khopCum(ve, LO, LO_KD) ? 'xau' : 'mo';
}

interface MocNam {
  nam: number;
  tu: number;
  den: number;
  bangSo: boolean;
}

export interface LichNay {
  /** Năm và tháng âm đang chạy */
  namAm: number;
  thangAm: number;
  /** Năm trên tờ lịch hôm nay: từ 1/1 tới Tết, "năm nay" là năm này */
  namLich: number;
}

const chuThuong = (cau: string) => cau.normalize('NFC').toLowerCase();

const KHONG_DEM =
  '(?<!(?:\\d|một|mấy|vài|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|chục|nhiều|những|các|bao nhiêu) )';
const KHONG_DEM_KD =
  '(?<!(?:\\d|mot|may|vai|hai|ba|bon|nam|sau|bay|tam|chin|muoi|chuc|nhieu|nhung|cac|bao nhieu) )';

/** Những năm câu hỏi gọi tên, theo thứ tự xuất hiện */
export function mocNam(cauHoi: string, lich: LichNay): MocNam[] {
  const cau = chuThuong(cauHoi);
  const ra: MocNam[] = [];
  const tim = (mau: string, nam: (so: string) => number, bangSo = false) => {
    for (const m of cau.matchAll(new RegExp(tu(mau).source, 'giu'))) {
      ra.push({ nam: nam(m[1] ?? ''), tu: m.index, den: m.index + m[0].length, bangSo });
    }
  };
  // Câu gõ có dấu thì chỉ dò chữ có dấu: "nam tôi" bỏ dấu ra "nam toi", trùng với "năm tới".
  // "Mấy năm nay", "3 năm tới" là một quãng, không phải một năm được gọi tên.
  const [nay, luc, sang, kia] = /[^\u0000-\u007f]/.test(cau)
    ? [
        `${KHONG_DEM}năm nay`,
        'bây giờ|lúc này|hiện tại',
        `sang năm(?! sau)|${KHONG_DEM}(?:năm tới|năm sau(?! nữa))`,
        'năm sau nữa|(?<!mươi )hai năm nữa|(?<!\\d)2 năm nữa|sang năm sau',
      ]
    : [
        `${KHONG_DEM_KD}nam nay`,
        'bay gio|luc nay|hien tai',
        `sang nam(?! sau)|${KHONG_DEM_KD}(?:nam toi|nam sau(?! nua))`,
        'nam sau nua|(?<!muoi )hai nam nua|(?<!\\d)2 nam nua',
      ];
  tim('(?:năm |nam )?(20[2-9]\\d)', Number, true);
  tim(nay, () => lich.namLich);
  // Từ 1/1 tới Tết: "sang năm" đứng một mình là qua Tết, đứng cạnh "năm nay" thì là năm sau năm ấy
  const goc = ra.some((m) => !m.bangSo) ? lich.namLich : lich.namAm;
  tim(luc, () => lich.namAm);
  tim(sang, () => goc + 1);
  tim(kia, () => goc + 2);
  return ra.sort((a, b) => a.tu - b.tu);
}

/** "Hay" nối hai năm, không phải "hay" trong "tôi hay ốm" */
const NOI_HAY =
  /(?<!(?:tôi|mình|em|anh|chị|con|cháu|vợ|chồng|toi|minh|chi|chau|vo|chong|cũng|rất|cung|rat) )(?:hay|hoặc|hoac)(?: là| la)?(?: [^\s,.;?!]+){0,3}\s*$/u;
const NOI_VA = /^\s*(?:và|với|so với|va|voi|so voi|\/|-)\s*$/u;

/** Người hỏi đang đặt mấy năm cạnh nhau: "2027 hay 2028", "năm nay hay sang năm" */
function namDatCanhNhau(cauHoi: string, ds: readonly MocNam[]): number[] | null {
  const cau = chuThuong(cauHoi);
  const ra: number[] = [];
  for (let i = 1; i < ds.length; i++) {
    const giua = cau.slice(ds[i - 1].den, ds[i].tu);
    if ((giua.length <= 48 && NOI_HAY.test(giua)) || NOI_VA.test(giua)) ra.push(ds[i - 1].nam, ds[i].nam);
  }
  const nam = [...new Set(ra)].sort((a, b) => a - b);
  return nam.length >= 2 && nam.length <= NHIEU_NAM_NEU_NHAT ? nam : null;
}

/**
 * Lượt này có cần chấm từng năm không. `null`: không; người hỏi đã khoanh vào một năm, hỏi tháng,
 * hỏi chuyện đã qua, hay chỉ dùng chữ "bao giờ" theo nghĩa khác.
 */
export function docQuet(v: { cauHoi: string; phanLoai: Pick<PhanLoai, 'khuon'>; lich: LichNay }): QuangNam | null {
  const { cauHoi, phanLoai, lich } = v;
  if (phanLoai.khuon === 'F1' || phanLoai.khuon === 'F2') return null;
  const moc = mocNam(cauHoi, lich);
  const neu = namDatCanhNhau(cauHoi, moc);
  if (neu) {
    if (neu[0] < Math.min(lich.namAm, lich.namLich) || khopCum(cauHoi, KHONG_HOI_NAM, KHONG_HOI_NAM_KD)) return null;
    const kieu = kieuCua(cauHoi);
    return { so: neu.length, quet: kieu === 'xau' ? 'xau' : 'nhat', tu: neu[0], nam: neu };
  }
  if (phanLoai.khuon !== 'D' && !khopCum(cauHoi, HOI_BAO_LAU, HOI_BAO_LAU_KD)) return null;
  if (khopCum(cauHoi, KHONG_HOI_NAM, KHONG_HOI_NAM_KD)) return null;
  // "Năm nay khi nào tôi có việc" khoanh vào năm nay; "Năm nay em 29 tuổi, bao giờ em cưới" thì không
  const khoanh = moc.some((m) => m.bangSo || !/[,.;?!]/.test(phanGiua(cauHoi, m)));
  if (khoanh) return null;
  const so = soNamDuocHoi(cauHoi);
  return {
    so: so !== null && so >= 2 ? Math.min(so, SO_NAM_XA) : SO_NAM_GAN,
    quet: kieuCua(cauHoi),
    tu: lich.thangAm >= THANG_HET_NAM ? lich.namAm + 1 : lich.namAm,
  };
}

const CHU_HOI = tu(
  'bao giờ|khi nào|lúc nào|năm nào|bao lâu|(?:mấy|bao nhiêu) năm nữa|chừng nào|mấy tuổi|bao nhiêu tuổi|bao gio|khi nao|luc nao|nam nao|bao lau|(?:may|bao nhieu) nam nua|chung nao|may tuoi|bao nhieu tuoi'
);
/** Phần chữ nằm giữa mốc năm và chữ hỏi */
function phanGiua(cauHoi: string, m: MocNam): string {
  const cau = chuThuong(cauHoi);
  const hoi = CHU_HOI.exec(cau)?.index ?? 0;
  return hoi >= m.den ? cau.slice(m.den, hoi) : cau.slice(hoi, m.tu);
}

/* ------------------------------------------------------------ chấm và chọn */

export interface NamQuet extends Partial<Pick<DiemQuet, 'ma' | 'dauHieu'>> {
  nam: number;
  /** Tuổi âm */
  tuoi: number;
  huong: HuongNghieng;
  /** Phần đỡ trừ phần vướng: chỉ để phân hơn kém hai năm cùng mức, không bao giờ đi vào prompt */
  hon: number;
}

export interface KetQuaQuet {
  kieu: KieuQuet;
  /** Các năm đã chấm, theo thứ tự thời gian */
  ds: NamQuet[];
  chon: NamQuet;
  /** Năm nêu kèm để người đọc thấy khác ở đâu */
  kem?: NamQuet;
  /** Quãng đã xét không có năm nào thuận: năm thuận đầu tiên sau quãng ấy */
  xa?: NamQuet;
  /** Có năm còn thuận hơn năm sớm nhất */
  honNua?: NamQuet;
  /** Người hỏi tự nêu các năm */
  neuSan?: true;
  /** Hai năm đứng đầu cùng mức */
  cungMuc?: true;
  /** Năm được chọn là năm đang chạy và chỉ còn vài tuần */
  sapHet?: true;
  /** Hỏi về sức khoẻ: "thuận" là người nhẹ hơn, không phải khỏi bệnh */
  sucKhoe?: true;
}

const BAC: Record<HuongNghieng, number> = { 'thuan-ro': 2, 'thuan-nhe': 1, 'can-bang': 0, 'can-nhe': -1, 'can-ro': -2 };
const thuan = (n: NamQuet) => nhomCuaHuong(n.huong) === 'thuan';
/** Âm: `a` hơn `b` */
const soNam = (a: NamQuet, b: NamQuet) => BAC[b.huong] - BAC[a.huong] || b.hon - a.hon || a.nam - b.nam;

export function chonNam(kieu: KieuQuet, ds: readonly NamQuet[], xaHon: readonly NamQuet[], neuSan: boolean): KetQuaQuet {
  const xep = [...ds].sort(soNam);
  const goc = { kieu, ds: [...ds], ...(neuSan ? { neuSan: true as const } : {}) };
  if (kieu === 'xau') {
    // Cùng nặng như nhau thì nói năm gần: đó là năm còn kịp chuẩn bị
    const chon = [...ds].sort((a, b) => BAC[a.huong] - BAC[b.huong] || a.hon - b.hon || a.nam - b.nam)[0];
    const kem = neuSan
      ? ds.find((n) => n !== chon)
      : ds.find((n) => n.nam > chon.nam && BAC[n.huong] > BAC[chon.huong] && nhomCuaHuong(n.huong) !== 'vuong');
    return { ...goc, chon, ...(kem ? { kem } : {}), ...(kem && kem.huong === chon.huong ? { cungMuc: true as const } : {}) };
  }
  const som = kieu === 'mo' ? ds.find(thuan) : undefined;
  const chon = som ?? xep[0];
  const xa = thuan(chon) ? undefined : xaHon.find(thuan);
  // Năm có dấu hiệu riêng của việc đang hỏi (năm cưới, năm mua nhà) đứng trước năm chỉ dễ chịu
  const dauHieu = kieu === 'mo' ? ds.find((n) => n.dauHieu) : undefined;
  if (dauHieu && som && dauHieu !== som) return { ...goc, chon: dauHieu, kem: som };
  if (som) {
    const honNua = BAC[som.huong] < 2 ? ds.find((n) => n.nam > som.nam && n.huong === 'thuan-ro') : undefined;
    const kem = som === ds[0] ? undefined : ds[0];
    return { ...goc, chon, ...(kem ? { kem } : {}), ...(honNua ? { honNua } : {}) };
  }
  const nhi = xep[1];
  // Cả quãng chưa thuận mà sau đó có năm thuận: năm ấy đáng nêu kèm hơn năm đứng nhì
  const kem = neuSan || (kieu === 'nhat' && !xa) ? nhi : undefined;
  return {
    ...goc,
    chon,
    ...(kem ? { kem } : {}),
    ...(xa ? { xa } : {}),
    ...(nhi && nhi.huong === chon.huong ? { cungMuc: true as const } : {}),
  };
}

const mocCua = (nam: number) => ({ ten: `năm ${nam}`, tuNam: nam, denNam: nam });

/** `null` khi phần đang hỏi không chấm được chiều: khi ấy lượt chạy như câu hỏi một năm */
export function quetNam(v: {
  laSo: LaSo;
  chuDe: ChuDe;
  cungChinh?: string;
  /** Hỏi chung: mỗi năm đọc cung tiểu hạn của chính năm ấy */
  hoiChung?: boolean;
  q: QuangNam;
  namNay: number;
  thangNay: number;
  /** Đường kể chuyện hạn đọc từng năm bằng Tứ Hoá theo lớp */
  cham?: ChamQuet;
}): ChangDoc | null {
  const { laSo, chuDe, cungChinh, hoiChung, q, namNay, thangNay } = v;
  if (!q.quet || q.tu === undefined) return null;
  const sinh = laSo.thongTin.amLich.nam;
  const cham = (nam: number): NamQuet | null => {
    if (v.cham) return { nam, tuoi: nam - sinh + 1, ...v.cham(nam) };
    const n: NghiengVe | null = tinhNghiengVe({ laSo, chuDe, lopHan: LOP_QUET, namXem: nam, thangXem: thangNay, cungChinh, hoiChung, focused: true, lopHanMoi: true });
    return n ? { nam, tuoi: nam - sinh + 1, huong: n.huong, hon: n.canNang.do - n.canNang.can } : null;
  };
  const day = (tu: number, den: number) => Array.from({ length: Math.max(0, den - tu + 1) }, (_, i) => cham(tu + i)).filter((n) => n !== null);
  const ds = q.nam ? q.nam.map(cham).filter((n) => n !== null) : day(q.tu, q.tu + q.so - 1);
  if (ds.length < 2) return null;
  const kq = chonNam(q.quet, ds, day(ds[ds.length - 1].nam + 1, q.tu + SO_NAM_XA - 1), !!q.nam);
  if (chuDe === 'suc-khoe' || cungChinh === 'Tật Ách') kq.sucKhoe = true;
  if (kq.chon.nam === namNay && thangNay >= THANG_HET_NAM) kq.sapHet = true;
  const kem = kq.kem ?? kq.xa;
  return {
    cap: 'nam',
    lopHan: LOP_QUET,
    nay: namNay,
    chinh: mocCua(kq.chon.nam),
    namDoc: kq.chon.nam,
    ...(kem ? { khac: { ...mocCua(kem.nam), viTri: kem.nam > kq.chon.nam ? ('sau' as const) : ('truoc' as const) } } : {}),
    quet: kq,
  };
}

/* ------------------------------------------------------------ chữ cho model */

export const MUC: Record<HuongNghieng, string> = {
  'thuan-ro': 'thuận rõ',
  'thuan-nhe': 'khá thuận',
  'can-bang': 'hai bên ngang nhau',
  'can-nhe': 'hơi vướng',
  'can-ro': 'vướng rõ',
};
const goiNam = (n: NamQuet) => `${n.nam} (${n.tuoi} tuổi âm)`;

/** Vết để soát sau này: kiểu chấm và số năm, không có chữ của câu hỏi */
export const vetQuet = (k: KetQuaQuet) => `${k.kieu}:${k.ds[0].nam}-${k.ds.at(-1)!.nam}>${k.chon.nam}`;

/** Mọi năm Celes được nhắc trong lượt này, kèm tuổi */
export function namTrongQuet(k: KetQuaQuet): NamQuet[] {
  return [...k.ds, ...(k.xa ? [k.xa] : [])];
}

export function khoiMocQuet(k: KetQuaQuet, namNay: number): string {
  const dong = [
    `Bây giờ là năm âm ${namNay}. Phần đang hỏi đã được xét riêng cho từng năm âm:`,
    ...k.ds.map((n) => `- ${goiNam(n)}: ${MUC[n.huong]}`),
  ];
  if (k.xa) dong.push(`Sau quãng ấy, năm thuận đầu tiên là ${goiNam(k.xa)}: ${MUC[k.xa.huong]}.`);
  dong.push(`Đang đọc kỹ: năm ${k.chon.nam}${k.kem ?? k.xa ? `, kèm năm ${(k.kem ?? k.xa)!.nam}` : ''}. Không xét riêng tháng nào.`);
  return `MỐC THỜI GIAN (do Celes tính sẵn, chỉ dùng các mốc này):\n${dong.join('\n')}`;
}

/** Thay cho khuôn "khi nào": câu đầu phải là một năm, và là đúng năm mã đã chọn */
export function cauDanQuet(k: KetQuaQuet): string {
  const { chon, kem, xa, honNua } = k;
  const nam = `năm ${chon.nam}, khi họ ${chon.tuoi} tuổi âm`;
  const quang = `từ ${k.ds[0].nam} tới ${k.ds[k.ds.length - 1].nam}`;
  const cau: string[] = [];
  if (k.kieu === 'xau') {
    cau.push('Người hỏi muốn biết năm nào phải lo.');
    if (nhomCuaHuong(chon.huong) !== 'vuong') {
      cau.push(`Câu đầu nói thẳng: ${quang} không có năm nào phần này vướng. Rồi nói vì sao, lấy năm ${chon.nam} làm chỗ dựa; đừng tìm thêm chuyện để lo.`);
    } else {
      cau.push(
        `Câu đầu nói thẳng năm phần này vướng nhất: ${nam}. Đó là năm cần để ý hơn cả, không phải năm chuyện xấu chắc chắn tới. Rồi nói vướng ở đâu, trong đời là chuyện gì.`
      );
      if (k.cungMuc) cau.push(`Năm ${kem!.nam} cũng ở mức ấy, hơn nhau không nhiều; nói rõ như vậy.`);
      else if (kem) cau.push(k.neuSan ? `Rồi một câu cho năm ${kem.nam}, nhẹ hơn.` : `Rồi một câu: tới năm ${kem.nam} thì nhẹ hơn.`);
    }
  } else if (k.neuSan) {
    const ten = k.ds.map((n) => n.nam).join(' và ');
    cau.push(`Người hỏi đang đặt các năm ${ten} cạnh nhau. Câu đầu nói thẳng năm nào hơn: ${nam}.`);
    if (k.cungMuc) cau.push('Các năm này cùng một mức, hơn nhau không nhiều; nói rõ như vậy.');
    else if (!thuan(chon)) cau.push('Năm ấy đỡ hơn, chưa phải là thuận; nói rõ như vậy.');
    if (kem) cau.push(`Rồi nói năm ${chon.nam} được gì, năm ${kem.nam} vướng hay kém ở đâu.`);
    if (k.sapHet) cau.push(`Năm ${chon.nam} sắp hết: nói rõ như vậy, và nói nếu không kịp thì năm ${kem?.nam ?? chon.nam + 1} ra sao.`);
    if (xa) cau.push(`Cuối cùng một câu: năm thuận gần nhất sau đó là ${xa.nam}.`);
  } else if (thuan(chon)) {
    cau.push(
      k.kieu === 'mo'
        ? `Người hỏi muốn biết bao giờ. Câu đầu nói thẳng năm: sớm nhất là ${nam}.`
        : `Người hỏi muốn biết năm nào hợp nhất. Câu đầu nói thẳng: ${nam}, hợp nhất trong quãng ${quang}.`
    );
    cau.push(`Rồi nói vì sao là năm ấy, bằng đúng sao và cung của năm ${chon.nam}.`);
    if (kem) cau.push(k.kieu === 'mo' ? `Rồi một câu vì sao chưa phải năm ${kem.nam}.` : `Rồi một câu cho năm đứng sau, ${kem.nam}.`);
    if (honNua) cau.push(`Năm ${honNua.nam} còn thuận hơn, nhắc trong một câu.`);
  } else {
    cau.push(
      `Người hỏi muốn biết ${k.kieu === 'mo' ? 'bao giờ' : 'năm nào hợp nhất'}. Câu đầu nói thẳng: ${quang} chưa có năm nào thật thuận, đỡ nhất là ${nam}${
        xa ? `, còn thuận hẳn thì phải tới năm ${xa.nam}` : ''
      }.`
    );
    cau.push(`Rồi nói năm ${chon.nam} còn vướng ở đâu${xa ? `, và năm ${xa.nam} khác ở chỗ nào` : ''}.`);
  }
  if (k.sucKhoe) cau.push('Đây là chuyện sức khoẻ: nói năm ấy trong người thấy nhẹ hơn hay mệt hơn, không hứa khỏi bệnh.');
  cau.push(
    'Năm thuận là năm chuyện ấy dễ thành, không phải lời hứa chắc chắn xảy ra. Chỉ nói tới năm, không nói tháng hay mùa. Câu chỉ có chữ "lúc nào", "bao giờ" mà không hỏi thời điểm thì trả lời đúng điều họ hỏi.'
  );
  return cau.join(' ');
}
