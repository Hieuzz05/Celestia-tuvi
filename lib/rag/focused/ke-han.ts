/**
 * KỂ CHUYỆN HẠN (CELES-120, CEL-211): đường trả lời riêng cho câu hỏi về vận, năm, tháng.
 *
 * Mã tính xong kết quả bằng Tứ Hoá theo lớp (`tu-hoa-lop.ts`) và lấy sẵn chuyện hay gặp (`nghia-sao-hoa`).
 * Model chỉ kể lại bằng giọng Celes. Mọi chuỗi tới model đều là câu nói thường: mã `MaHan` không bao giờ
 * thành chữ, vì model rẻ chép lại đúng chữ nó thấy ("năm nay yên" sinh ra từ đó).
 */

import { cungDaiVan, type LaSo } from '@/lib/tuvi/ansao';
import { canChiCuaNam } from '@/lib/tuvi/bay-gio';
import {
  chonChuyen,
  docCungTheoLop,
  dungBanLop,
  PHIA,
  type BanLop,
  type CapHoi,
  type ChamGom,
  type DocCung,
  type Lop,
  hangCua,
} from '@/lib/tuvi/tu-hoa-lop';
import { cauTraLoi, chuyenCua, CUNG_CUA_NHOM, NHOM_CHUYEN, type NhomChuyen } from '@/lib/tuvi/nghia-sao-hoa';
import type { TinNhan } from '@/lib/ai/prompt';
import type { ChuDe } from '../planner';
import type { VaiNguoi } from './doi-tuong';
import { chonMau, kieuHoi, LOI_DAN_KE_HAN } from './giong-ke-han';
import { netCuaSao } from './net-chinh-tinh';
import type { CuaSoAm } from './thang-am';

/** Việc nhận ra trong câu hỏi (`LINH_VUC`) thuộc nhóm chuyện nào */
const NHOM_CUA_VIEC: Record<string, NhomChuyen> = {
  'nha-chong': 'chaMe', 'hon-nhan': 'tinh', 'tinh-cam': 'tinh', 'kien-tung': 'viec', 'thua-ke': 'nha',
  'hun-von': 'hun', 'doi-nha': 'nha', 'mua-xe': 'nha', 'nha-dat': 'nha', 'dau-tu': 'tien', 'thua-lo': 'tien',
  'vay-no': 'tien', 'giu-tien': 'tien', 'di-xa': 'di', 'con-cai': 'con', 'hoc-thi': 'hoc', 'kinh-doanh': 'viec',
  'doi-viec': 'viec', 'thang-chuc': 'viec', 'kiem-tien': 'tien', sep: 'sep', 'khach-hang': 'ban',
  'dong-nghiep': 'ban', 'thi-phi': 'ban', 'tieu-nhan': 'ban', 'danh-tieng': 'minh', 'quy-nhan': 'minh',
  'phuc-phan': 'long', 'tai-nan': 'di', 'suc-khoe': 'khoe', 'ban-be': 'ban', 'cha-me': 'chaMe',
  'anh-em': 'anhEm', 'gia-dinh': 'nha', 'tinh-than': 'long',
};

const NHOM_CUA_VAI: Record<VaiNguoi, NhomChuyen> = {
  'vo-chong': 'tinh', 'nguoi-yeu': 'tinh', con: 'con', 'bo-me': 'chaMe', 'anh-chi-em': 'anhEm', 'ban-be': 'ban', 'cap-tren': 'sep',
};

const NHOM_CUA_CHU_DE: Record<ChuDe, NhomChuyen | null> = {
  'su-nghiep': 'viec', 'tai-chinh': 'tien', 'tinh-cam': 'tinh', 'gia-dao': 'nha', 'suc-khoe': 'khoe', 'tong-quan': null,
};

/** Người hỏi còn một mình, hoặc đang chờ một người mới */
const CON_MOT_MINH =
  /(?:lấy|có|gặp|tìm|kiếm)\s+(?:được\s+)?(?:chồng|vợ|người yêu|người mới|bạn trai|bạn gái|ai|một nửa)|(?:kết hôn|cưới|độc thân|ế|hết cô đơn|có đôi)(?![\p{L}])/iu;

export const TEN_CHUYEN: Record<NhomChuyen, string> = {
  minh: 'chính bạn', viec: 'công việc', hoc: 'học hành', tien: 'tiền bạc', tinh: 'chuyện hai người', duyen: 'tình duyên',
  nha: 'nhà cửa', khoe: 'sức khoẻ', chaMe: 'cha mẹ', sep: 'cấp trên', con: 'con cái', hun: 'chuyện hùn vốn',
  ban: 'bạn bè, đồng nghiệp', anhEm: 'anh chị em', di: 'chuyện đi xa', long: 'tinh thần',
};

export function nhomCuaCau(v: { cauHoi: string; maViec?: string; vai?: VaiNguoi | null; chuDe: ChuDe }): NhomChuyen | null {
  const n = (v.vai ? NHOM_CUA_VAI[v.vai] : null) ?? (v.maViec ? NHOM_CUA_VIEC[v.maViec] : null) ?? NHOM_CUA_CHU_DE[v.chuDe];
  return n === 'tinh' && !v.vai && CON_MOT_MINH.test(v.cauHoi) ? 'duyen' : (n ?? null);
}

/** Câu hỏi chung thì soi những chuyện ai cũng quan tâm, rồi kể chuyện nổi nhất hai đầu */
const NHOM_HOI_CHUNG: NhomChuyen[] = ['viec', 'tien', 'tinh', 'nha', 'khoe', 'chaMe', 'ban', 'di', 'long'];

export interface DauVaoKeHan {
  laSo: LaSo;
  cauHoi: string;
  gioiTinh: 'nam' | 'nữ';
  nhom: NhomChuyen | null;
  cap: CapHoi;
  namXem: number;
  /** Các tháng âm phủ tháng đang hỏi; rỗng khi hỏi năm hoặc vận */
  cuaSo?: readonly CuaSoAm[];
  /** Cách gọi quãng đang hỏi: "tháng này", "tháng 10", "năm nay", "năm 2027" */
  moc: string;
  daQua?: boolean;
  /** Hỏi về năm mới trong quãng từ 1/1 tới Tết: phải nói rõ năm ấy chưa bắt đầu (CELES-117) */
  chuaTet?: boolean;
  /** 'YYYY-MM-DD'; tháng đang chạy thì bỏ những ngày đã qua */
  homNay?: string;
  /** Việc thứ hai trong cùng câu hỏi ("vay tiền mở quán") */
  nhomKem?: NhomChuyen | null;
  /** Chuyện nặng (bệnh, mất mát, tan vỡ): kể nhẹ nhàng, không đùa */
  nang?: boolean;
  lichSu: readonly TinNhan[];
}

export interface ChuyenKe {
  sao: string;
  hoa: ChamGom['hoa'];
  lop: Lop;
  nhom: NhomChuyen;
  /** Câu đủ, đọc lên được: sao, hoá, rơi vào đâu, chuyện hay gặp */
  cau: string;
}

export interface DeKeHan {
  nhom: NhomChuyen | null;
  /** Mã kết quả, chỉ cho vết và phép đo */
  ma: DocCung['ma'][];
  /** 1 thuận, 0 lẫn lộn, -1 khó; dùng cho sổ kết luận */
  phia: 1 | 0 | -1;
  traLoi: string[];
  chuyen: ChuyenKe[];
  veNguoi: string | null;
  /** Câu nhắc năm mới qua Tết mới bắt đầu */
  nhacTet: string | null;
  noiTiep: boolean;
  nguoiHoi: string;
}

const hoaDau = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const ngay = (iso: string) => `${Number(iso.slice(8, 10))}/${Number(iso.slice(5, 7))}`;

function tenCungGoc(laSo: LaSo, chi: number): string {
  return laSo.cungs.find((c) => c.chiIndex === chi)?.tenCung ?? '';
}

function cuaLop(c: Pick<ChamGom, 'lop'>, b: BanLop, mocThang: string): string {
  if (c.lop === 'goc') return 'gốc trong lá số';
  if (c.lop === 'dai-van') return b.daiVan ? `của vận ${b.daiVan.tuTuoi}-${b.daiVan.denTuoi} tuổi` : 'của vận này';
  return c.lop === 'nam' ? `của năm ${b.namXem}` : `của ${mocThang}`;
}

/**
 * Rơi vào đâu. Chỉ gọi tên cung khi sao nằm ở cung GỐC mang tên ấy: cùng một ô trên bản năm mang tên khác,
 * gọi lẫn thì người mở lá số ra xem sẽ thấy Celes nói sai.
 */
function roiVao(c: ChamGom, laSo: LaSo, nhom: NhomChuyen): string {
  const cung = CUNG_CUA_NHOM[nhom];
  if (c.chinh.ban === 'goc') {
    return c.chinh.quanHe === 'ngay-cung'
      ? `nằm ngay cung ${cung}`
      : `nằm ở cung ${tenCungGoc(laSo, c.chiIndex)}, chiếu thẳng sang cung ${cung}`;
  }
  return c.chinh.quanHe === 'ngay-cung' ? `rơi đúng vào ${TEN_CHUYEN[nhom]}` : `chiếu thẳng vào ${TEN_CHUYEN[nhom]}`;
}

function keChuyen(d: DocCung, b: BanLop, laSo: LaSo, nhom: NhomChuyen, mocThang: string, toiDa: number): ChuyenKe[] {
  return chonChuyen(d, toiDa).flatMap((c) => {
    const chuyen = chuyenCua(c.sao, c.hoa, nhom);
    if (!chuyen) return [];
    return [{ sao: c.sao, hoa: c.hoa, lop: c.lop, nhom, cau: `${c.sao} mang ${c.hoa} ${cuaLop(c, b, mocThang)}, ${roiVao(c, laSo, nhom)}: ${chuyen}.` }];
  }).concat(keXungMenh(d, b, mocThang, nhom, toiDa));
}

/** Kết luận bị kéo xuống vì Hoá Kỵ xung cung Mệnh thì phải kể đúng Hoá Kỵ ấy, trừ khi nó đã có mặt trong chuyện */
function keXungMenh(d: DocCung, b: BanLop, mocThang: string, nhom: NhomChuyen, toiDa: number): ChuyenKe[] {
  const x = d.xungMenh;
  if (!x || nhom === 'minh' || toiDa < 2 || PHIA[d.ma] > 0 || d.cham.some((c) => c.sao === x.sao && c.lop === x.lop && c.chinh.quanHe !== 'tam-hop')) return [];
  const chuyen = chuyenCua(x.sao, x.hoa, 'minh');
  return chuyen ? [{ sao: x.sao, hoa: x.hoa, lop: x.lop, nhom: 'minh', cau: `${x.sao} mang ${x.hoa} ${cuaLop(x, b, mocThang)}, chiếu thẳng vào ${TEN_CHUYEN.minh}: ${chuyen}.` }] : [];
}

/** Một nét của người hỏi, từ sao chính ở cung Mệnh; mượn sao cung đối thì bỏ qua cho khỏi phải giải thích */
function netNguoi(laSo: LaSo): string | null {
  const menh = laSo.cungs.find((c) => c.tenCung === 'Mệnh');
  for (const s of menh?.sao ?? []) {
    const n = netCuaSao(s.ten, s.doSang ?? undefined);
    if (n) return `Cung Mệnh của bạn có ${s.ten}: ${n.net}.`;
  }
  return null;
}



function docChung(b: BanLop, cap: CapHoi) {
  const doc = (nhom: NhomChuyen) => ({ nhom, d: docCungTheoLop(b, cap, CUNG_CUA_NHOM[nhom]) });
  const ds = NHOM_HOI_CHUNG.map(doc);
  const xep = [...ds].sort((x, y) => hangCua(y.d) - hangCua(x.d));
  const cuoi = xep[xep.length - 1];
  // Chuyện nổi nhất: chỗ bị chạm nặng nhất và có câu để kể, bất kể tốt xấu
  const nang = (x: (typeof ds)[number]) => chonChuyen(x.d, 1).reduce((t, c) => t + (chuyenCua(c.sao, c.hoa, x.nhom) ? c.diem : 0), 0);
  const nhat = (xs: typeof ds) => [...xs].sort((x, y) => nang(y) - nang(x))[0];
  const chung = nhat(ds);
  // Các chuyện hay hỏi đều không bị chạm thì tìm sang những chuyện còn lại
  const dau = nang(chung) > 0 ? chung : nhat([chung, ...NHOM_CHUYEN.filter((n) => !NHOM_HOI_CHUNG.includes(n)).map(doc)]);
  return { tot: PHIA[xep[0].d.ma] > 0 ? xep[0] : null, xau: PHIA[cuoi.d.ma] < 0 ? cuoi : null, dau };
}

/** Đề kể cho một quãng; null khi không có gì để kể (đường cũ trả lời) */
export function dungDeKeHan(v: DauVaoKeHan): DeKeHan | null {
  const { laSo, cap, nhom, moc } = v;
  const cuaSoDu = cap === 'thang' ? (v.cuaSo ?? []) : [];
  const conLai = v.homNay ? cuaSoDu.filter((w) => w.denNgay >= v.homNay!) : cuaSoDu;
  const cuaSo = conLai.length ? conLai : cuaSoDu;
  if (cap === 'thang' && !cuaSo.length) return null;
  const ban = cuaSo.length ? cuaSo.map((w) => dungBanLop(laSo, w.namAm, w.thangAm)) : [dungBanLop(laSo, v.namXem)];

  const traLoi: string[] = [];
  const chuyen: ChuyenKe[] = [];
  const ma: DocCung['ma'][] = [];

  if (nhom) {
    const doc = ban.map((b) => docCungTheoLop(b, cap, CUNG_CUA_NHOM[nhom]));
    const doiChieu = doc.length > 1 && doc.some((d) => PHIA[d.ma] !== PHIA[doc[0].ma]);
    if (doiChieu) {
      doc.forEach((d, i) => {
        const w = cuaSo[i];
        const quang = `từ ${ngay(w.tuNgay)} tới ${ngay(w.denNgay)}`;
        ma.push(d.ma);
        traLoi.push(cauTraLoi(nhom, d.ma, quang));
        chuyen.push(...keChuyen(d, ban[i], laSo, nhom, `tháng ${w.thangAm} âm`, 1));
      });
    } else {
      // Hai tháng âm cùng một phía: kể tháng phủ nhiều ngày hơn là đủ
      const dai = (w: CuaSoAm) => Date.parse(w.denNgay) - Date.parse(w.tuNgay);
      const i = cuaSo.reduce((g, w, k) => (dai(w) > dai(cuaSo[g]) ? k : g), 0);
      ma.push(doc[i].ma);
      traLoi.push(cauTraLoi(nhom, doc[i].ma, moc));
      chuyen.push(...keChuyen(doc[i], ban[i], laSo, nhom, cuaSo[i] ? `tháng ${cuaSo[i].thangAm} âm` : moc, 3));
    }
  } else {
    const i = ban.length > 1 && cuaSo.length ? cuaSo.reduce((g, w, k) => (Date.parse(w.denNgay) - Date.parse(w.tuNgay) > Date.parse(cuaSo[g].denNgay) - Date.parse(cuaSo[g].tuNgay) ? k : g), 0) : 0;
    const { tot, xau, dau } = docChung(ban[i], cap);
    const mocThang = cuaSo[i] ? `tháng ${cuaSo[i].thangAm} âm` : moc;
    // Người ta hỏi chuyện xấu thì nói chuyện xấu trước
    for (const x of kieuHoi(v.cauHoi) === 'chuyen-xau' ? [xau, tot] : [tot, xau]) {
      if (!x) continue;
      ma.push(x.d.ma);
      traLoi.push(cauTraLoi(x.nhom, x.d.ma, moc));
      chuyen.push(...keChuyen(x.d, ban[i], laSo, x.nhom, mocThang, tot && xau ? 1 : 2));
    }
    if (!ma.length) {
      // Chỉ nói không có chuyện gì lớn khi thật sự không hoá nào chạm tới (tập 1, dòng 8466)
      ma.push(dau.d.ma);
      traLoi.push(dau.d.ma === 'khong-dong' ? cauTraLoi('minh', 'khong-dong', moc) : cauTraLoi(dau.nhom, dau.d.ma, moc));
      chuyen.push(...keChuyen(dau.d, ban[i], laSo, dau.nhom, mocThang, 2));
    }
  }

  if (nhom && v.nhomKem && v.nhomKem !== nhom) {
    const b = ban[ban.length - 1];
    const d = docCungTheoLop(b, cap, CUNG_CUA_NHOM[v.nhomKem]);
    const w = cuaSo[cuaSo.length - 1];
    if (chuyen.length > 2) chuyen.length = 2;
    chuyen.push(...keChuyen(d, b, laSo, v.nhomKem, w ? `tháng ${w.thangAm} âm` : moc, 1));
  }

  // Chuyện người ta hỏi không có gì mới: nói thẳng như vậy, rồi chỉ sang chuyện đáng để ý nhất của quãng này
  if (nhom && !chuyen.length) {
    const { dau } = docChung(ban[0], cap);
    const w = cuaSo[0];
    const ke = keChuyen(dau.d, ban[0], laSo, dau.nhom, w ? `tháng ${w.thangAm} âm` : moc, 1);
    if (ke.length) traLoi.push(`Chuyện đáng để ý hơn ${moc} là ${TEN_CHUYEN[dau.nhom]}.`);
    chuyen.push(...ke);
  }

  // Lượt sau: chuyện nào Celes kể rồi thì nhường chỗ cho chuyện chưa kể
  const daKe = v.lichSu.filter((t) => t.vaiTro === 'tro-ly').map((t) => t.noiDung).join('\n');
  const moi = chuyen.filter((c) => !(daKe.includes(c.sao) && daKe.includes(c.hoa)));
  const noiTiep = !!daKe && moi.length < chuyen.length;

  const tuoi = v.namXem - laSo.thongTin.amLich.nam + 1;
  const { daiVan } = cungDaiVan(laSo, tuoi) ?? {};
  const van = daiVan ? `, đang ở vận ${daiVan.tuTuoi}-${daiVan.denTuoi} tuổi` : '';
  const phiaDs = ma.map((m) => PHIA[m]);
  return {
    nhom,
    ma,
    phia: phiaDs.every((p) => p === phiaDs[0]) ? phiaDs[0] : 0,
    traLoi,
    chuyen: noiTiep && moi.length ? moi : chuyen,
    // Nét người chỉ nói khi hỏi chung hoặc hỏi về chính mình; kèm vào mọi câu là model suy ra tính cách không có trong lá số
    veNguoi: daKe || (nhom && nhom !== 'minh') ? null : netNguoi(laSo),
    nhacTet: v.chuaTet && !daKe.includes('Tết') ? `Năm ${canChiCuaNam(v.namXem)} qua Tết mới bắt đầu, từ giờ tới đó vẫn còn trong năm cũ.` : null,
    noiTiep,
    nguoiHoi: `${v.gioiTinh}, năm ${v.namXem} là ${tuoi} tuổi (tuổi ta)${van}`,
  };
}

/** Bài do mã ghép khi model hỏng hoặc kể sai dữ kiện: kết quả trước, rồi chuyện */
export function baiGhepSan(de: DeKeHan): string {
  return [...de.traLoi, ...de.chuyen.slice(0, 2).map((c) => hoaDau(c.cau)), ...(de.nhacTet ? [de.nhacTet] : [])].join(' ');
}

/** Lời gửi model: giọng và hai mẫu ở `system`, đề kể ở `user` */
export function loiGoiKeHan(de: DeKeHan, v: DauVaoKeHan): { system: string; user: string } {
  const mau = chonMau(de.nhom, v.cauHoi).map((m) => `Người ta hỏi: ${m.hoi}\nCeles nhắn: ${m.dap}`);
  const truoc = v.lichSu.slice(-3).map((t) => `${t.vaiTro === 'tro-ly' ? 'Celes' : 'Người hỏi'}: ${t.noiDung.slice(0, 500)}`);
  const user = [
    ...(truoc.length ? [`Vừa nói với nhau:\n${truoc.join('\n')}\n`] : []),
    `Người hỏi: ${de.nguoiHoi}.`,
    `Câu hỏi: ${v.cauHoi}`,
    ...(v.daQua ? [`${hoaDau(v.moc)} đã qua rồi, nên kể như chuyện đã xảy ra.`] : []),
    ...(v.nang ? ['Người hỏi đang mệt vì chuyện này. Nói nhẹ nhàng, không đùa.'] : []),
    '',
    'Mình đã xem lá số:',
    ...de.traLoi,
    ...de.chuyen.map((c) => `- ${c.cau}`),
    ...(de.veNguoi ? [`- ${de.veNguoi}`] : []),
    ...(de.nhacTet ? [`- ${de.nhacTet}`] : []),
    '',
    ...(de.noiTiep ? ['Những điều vừa nói ở trên thì đừng kể lại, đi thẳng vào điều mới hỏi.'] : []),
    'Celes nhắn:',
  ].join('\n');
  return { system: `${LOI_DAN_KE_HAN}\n\nVài lần Celes đã trả lời người khác:\n\n${mau.join('\n\n')}`, user };
}
