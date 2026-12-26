/**
 * Sao gốc ở cung đại vận, tiểu hạn và nguyệt hạn: quãng ấy tự nó tốt hay xấu (CELES-102).
 *
 * TH:305 "Môĩ đại hạn đóng ở một cung. Cung đó tốt hay xấu thì đại hạn cũng có ý nghĩa đó." Tiểu
 * hạn đọc y như vậy, nhưng chỉ "gia giảm cho hạn lớn" (TH:1328); hai hạn vào cùng một cung thì
 * cung tốt "tốt cả đôi, còn xấu thì xấu cả cặp" (TH:1332). Tháng cũng được "12 cung lần lượt mô
 * tả" trong khuôn khổ một năm (TH:380).
 *
 * Thiếu lớp này thì kết luận của một năm chỉ còn sao lưu, mà phần lớn sao lưu là sao dữ: 57% số
 * năm ra "vướng" (đo 26/12/2026) dù cung hạn rất đẹp.
 *
 * Cung tốt hay xấu lấy nguyên từ `xepCungGoc`, không chấm lại ở đây. Sức nặng phải nhỏ hơn sao
 * lưu: sao gốc ở cung đại vận đứng yên mười năm, nặng ngang sao lưu thì mười năm ra cùng một
 * chiều (cách đọc vận hạn đã duyệt 18/10/2026).
 */

import type { LaSo } from '../tuvi/ansao';
import { CHINH_TINH } from '../tuvi/constants';
import { tuHoaGoc } from '../tuvi/tu-hoa-han';
import { xetLaSo } from '../tuvi/xet-cung';
import { xepCungGoc, type XepCung } from '../tuvi/xep-cung-goc';

type Ngon = 'vi' | 'en';
const LA_CHINH_TINH: ReadonlySet<string> = new Set(CHINH_TINH);

export type VaiCungHan = 'nguyet-han' | 'tieu-han' | 'dai-van';

export interface CungHan {
  /** Những hạn cùng vào cung này, hạn nhỏ đứng trước */
  vai: VaiCungHan[];
  chiIndex: number;
  tenCung: string;
  /** null khi cung không nghiêng hẳn: không thành dấu hiệu */
  huong: 'do' | 'can' | null;
  /** Vì sao, rồi quãng ấy được đỡ hay vất vả hơn. Rỗng khi `huong` là null */
  y: string;
}

const noi = (s: readonly string[], ngon: Ngon) =>
  s.length < 2 ? (s[0] ?? '') : `${s.slice(0, -1).join(', ')} ${ngon === 'vi' ? 'và' : 'and'} ${s[s.length - 1]}`;

/** Vì sao cung ấy tốt hay xấu, bằng lời. null khi lý do chỉ đúng cho chuyện riêng của cung, không nói lên cả quãng */
function lyDo(laSo: LaSo, x: XepCung, ngon: Ngon): string | null {
  const vi = ngon === 'vi';
  const cung = laSo.cungs[x.chiIndex];
  const o = new Set(cung.sao.map((s) => s.ten));
  const co = (ma: XepCung['ly'][number]['ma']) => x.ly.find((l) => l.ma === ma);
  const chinh = cung.sao.filter((s) => LA_CHINH_TINH.has(s.ten)).map((s) => s.ten);
  const khong = [cung.coTuan && 'Tuần', cung.coTriet && 'Triệt'].filter((t): t is string => !!t);
  // Tứ hoá phải nói kèm sao mang nó, để không ai gắn nhầm Hóa Kỵ sang sao khác; đứng sau cùng cho khỏi đọc lẫn
  const keHoa = (ds: readonly string[], duoi = '') => {
    const hoa = ds.filter((t) => t.startsWith('Hóa ')).map((t) => {
      const h = tuHoaGoc(laSo).find((g) => `Hóa ${g.hoa}` === t || g.hoa === t);
      return h ? (vi ? `${h.sao} có ${t} gốc` : `${h.sao} with natal ${t}`) : t;
    });
    const sat = ds.filter((t) => !t.startsWith('Hóa '));
    return [sat.length ? noi(sat, ngon) + duoi : '', ...hoa].filter(Boolean).join(vi ? ' và ' : ' and ');
  };

  if (x.buc === 'vung') {
    // Tuần Triệt ở Tật Ách chỉ chặn bớt bệnh (HS 4254), không làm cả năm hay cả mười năm tốt lên
    if (co('tat-ach-duoc-chan') && !co('trong-nhat-nguyet') && !co('trong-nhieu-khong') && (!co('sang') || co('bi-pha'))) return null;
    const sang = co('sang');
    if (sang) return vi ? `${noi(sang.sao, ngon)} ở đó đang sáng` : `${noi(sang.sao, ngon)} sit${sang.sao.length > 1 ? '' : 's'} bright there`;
    if (co('trong-nhat-nguyet'))
      return vi
        ? 'cung ấy không có chính tinh nhưng được Thái Dương và Thái Âm sáng chiếu vào'
        : 'the house has no major star but bright Thái Dương and Thái Âm shine on it';
    const nhieu = co('trong-nhieu-khong');
    if (nhieu)
      return vi
        ? `cung ấy không có chính tinh, lại có ${noi(nhieu.sao, ngon)} cùng về nên thành tốt`
        : `the house has no major star, and ${noi(nhieu.sao, ngon)} together turn it good`;
    if (co('nhat-nguyet-co-khong'))
      return vi
        ? `Thái Dương và Thái Âm cùng ở đó, gặp ${noi(khong, ngon) || 'Tuần Triệt'} nên lại thành tốt`
        : `Thái Dương and Thái Âm share it, and ${noi(khong, ngon) || 'Tuần Triệt'} turns that good`;
    if (co('phan-cach')) return vi ? 'sao hãm ở đó lại hợp riêng với tuổi của bạn' : 'the dim stars there happen to suit your birth year';
    return null;
  }

  // Sao đóng ngay cung mà không có gì kìm lại nói sau cùng, vì nó là thứ hạ bậc cuối cùng
  const hung = co('hung-toa-thu');
  const them = hung
    ? vi
      ? `, lại thêm ${keHoa(hung.sao, ' đóng ngay đó')} mà không có gì kìm lại`
      : `, and ${keHoa(hung.sao)} sit${hung.sao.length > 1 ? '' : 's'} right there with nothing to hold back`
    : '';
  const ham = co('ham');
  if (ham) return (vi ? `${noi(ham.sao, ngon)} ở đó đang hãm` : `${noi(ham.sao, ngon)} sit${ham.sao.length > 1 ? '' : 's'} dim there`) + them;
  if (co('trong-bi-can'))
    return (vi ? 'cung ấy không có chính tinh, sao phải nhờ chiếu tới lại bị cản' : 'the house has no major star, and the ones it borrows are blocked') + them;
  if (co('nhat-nguyet-tranh-sang'))
    return (vi ? 'Thái Dương và Thái Âm cùng ở đó nên tranh sáng nhau' : 'Thái Dương and Thái Âm share it and compete') + them;
  const pha = (co('bi-pha')?.sao ?? []).filter((t) => o.has(t) && !hung?.sao.includes(t));
  const biPha = pha.length ? (vi ? `, bị ${keHoa(pha)} làm hại` : `, harmed by ${keHoa(pha)}`) : '';
  // Một sao thì "không sáng đều" là vô nghĩa: sao ấy ở mức giữa, không sáng cũng không hãm
  if (co('lan-lon') && chinh.length === 1)
    return (vi ? `${chinh[0]} ở đó chỉ ở mức bình thường` : `${chinh[0]} there is only middling`) + biPha + them;
  if (co('lan-lon') && chinh.length)
    return (vi ? `${noi(chinh, ngon)} ở đó không sáng đều` : `${noi(chinh, ngon)} there are not all bright`) + biPha + them;
  if (co('pha-quan-thieu-do')) return (vi ? 'Phá Quân ở đó thiếu sao đỡ' : 'Phá Quân there lacks support') + them;
  if (chinh.length && (biPha || them))
    return (vi ? `${noi(chinh, ngon)} ở đó tuy sáng` : `${noi(chinh, ngon)} there are bright`) + biPha + them;
  return null;
}

/** Quãng rộng đứng trước: "cả quãng mười năm này lẫn riêng năm 2027 đều" */
function ketQuang(vai: readonly VaiCungHan[], huong: 'do' | 'can', namXem: number, ngon: Ngon): string {
  const rong = (['dai-van', 'tieu-han', 'nguyet-han'] as const).filter((x) => vai.includes(x));
  if (ngon === 'en') {
    const ten = { 'dai-van': 'the ten years', 'tieu-han': `${namXem}`, 'nguyet-han': 'the month' };
    const quang = noi(rong.map((x) => ten[x]), ngon);
    return huong === 'do' ? `so there is more support across ${quang}` : `so things weigh heavier across ${quang}`;
  }
  // Không viết "này": quãng đang hỏi có thể là tháng khác, năm khác, đại vận sau
  const ten = { 'dai-van': 'quãng mười năm', 'tieu-han': `năm ${namXem}`, 'nguyet-han': 'tháng' };
  const [dau, ...sau] = rong.map((x) => ten[x]);
  const cuoi = rong[rong.length - 1] === 'nguyet-han' ? 'trong tháng' : sau[sau.length - 1];
  const quang = sau.length ? `cả ${[dau, ...sau.slice(0, -1)].join(', ')} lẫn riêng ${cuoi} đều` : `cả ${dau}`;
  return `nên ${quang} ${huong === 'do' ? 'được đỡ hơn' : 'vất vả hơn'}`;
}

/** Mỗi cung hạn một dòng, hạn nhỏ trước; nhiều hạn vào cùng một cung thì gộp lại làm một */
export function xetCungHan(v: {
  laSo: LaSo;
  /** chiIndex; null khi quãng hỏi không có lớp ấy */
  nguyetHan: number | null;
  tieuHan: number | null;
  daiVan: number | null;
  namXem: number;
  ngonNgu?: Ngon;
}): CungHan[] {
  const ngon = v.ngonNgu ?? 'vi';
  const tuoi = v.namXem - v.laSo.thongTin.amLich.nam + 1;
  const theoCung = new Map<number, VaiCungHan[]>();
  const vao: [VaiCungHan, number | null][] = [['nguyet-han', v.nguyetHan], ['tieu-han', v.tieuHan], ['dai-van', v.daiVan]];
  for (const [vai, i] of vao) if (i !== null) theoCung.set(i, [...(theoCung.get(i) ?? []), vai]);
  return [...theoCung].map(([chiIndex, vai]) => {
    const x = xepCungGoc(v.laSo, xetLaSo(v.laSo, { cungHoi: chiIndex, namXem: v.namXem }), chiIndex, tuoi);
    const chieu = x.buc === 'vung' ? 'do' : x.buc === 'yeu' ? 'can' : null;
    const vi = chieu && lyDo(v.laSo, x, ngon);
    const huong = vi ? chieu : null;
    return { vai, chiIndex, tenCung: x.tenCung, huong, y: huong ? `${vi}, ${ketQuang(vai, huong, v.namXem, ngon)}` : '' };
  });
}
