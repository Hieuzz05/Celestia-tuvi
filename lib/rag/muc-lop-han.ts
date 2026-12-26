/**
 * Chốt MỨC (rõ / nhẹ) của kết luận vận hạn, sau khi phép cân đã ra CHIỀU (CELES-102, bước c).
 *
 * Chiều do lớp hạn quyết và hàm này không bao giờ lật nó, cũng không đẩy "cân" sang phía nào.
 * Nó chỉ đổi rõ thành nhẹ hoặc nhẹ thành rõ, nhiều nhất một bậc, theo hai việc:
 *
 *   1. Cung gốc. Cung được hỏi, Mệnh / Thân, rồi Phúc vững thì hạn tốt ăn đủ và hạn xấu đỡ;
 *      yếu thì ngược lại (HS:763, TH:309).
 *   2. Cửa "rõ". Trước đây 44% số câu "rõ" chỉ dựa vào một dấu hiệu, có khi là sao ở cung khác
 *      chiếu sang (đo 26/12/2026). Muốn nói "rõ" thì phía thắng phải có ít nhất một dấu hiệu
 *      đóng ngay cung đang hỏi (toạ thủ nặng hơn chiếu, HS:737) và có thêm một chỗ dựa nữa:
 *      là một bộ sao, hoặc từ hai sao khác nhau, hoặc sao lưu gặp đúng sao gốc cùng tên
 *      (TH:1102), hoặc cung gốc cùng phía, hoặc cung đại vận / tiểu hạn cùng phía.
 *
 * Sao lưu động chỉ kể khi cung nó đứng hội với cung tiểu hạn năm đó (TH:1096); tứ hoá của năm
 * và của đại vận không bị điều kiện này.
 */

import { tamPhuongTuChinh } from '../tuvi/ansao';
import type { NenGoc } from '../tuvi/xep-cung-goc';
import type { DauMoc, HuongNghieng } from './nghieng-ve';

/** Vì sao mức cuối khác mức thô — cho bài kiểm và lớp in, không đưa thẳng cho người đọc */
export type LyMuc =
  | 'nen-do' // cung gốc vững nâng hạn thuận hoặc đỡ hạn cản
  | 'nen-keo' // cung gốc yếu kéo hạn thuận xuống hoặc làm hạn cản nặng hơn
  | 'sat-toa-thu' // có Kỵ, Kình, Đà của hạn đóng ngay cung hỏi nên thuận không lên "rõ"
  | 'khong-toa-thu' // không dấu hiệu nào của phía thắng đóng ngay cung hỏi
  | 'mot-dau-hieu'; // chỉ một dấu hiệu, không gì khác cùng phía

export interface VaoChotMuc {
  /** Chiều và mức thô từ tổng hai phía */
  huong: HuongNghieng;
  /** MỌI dấu hiệu của lớp hạn, chưa cắt bớt để in */
  dauMoc: readonly DauMoc[];
  /** null khi không xếp được cung gốc: khi đó chỉ còn cửa "rõ" */
  nen: Pick<NenGoc, 'phia' | 'khongLenRo'> | null;
  /** Hóa Kỵ hạn, Lưu Kình Dương hay Lưu Đà La đang khó mà đóng ngay cung hỏi */
  satToaThu: boolean;
  /** Tên sao gốc đứng ở cung đang hỏi */
  saoGocTaiCung: ReadonlySet<string>;
  /** Cung tiểu hạn của năm đang xét */
  cungTieuHan: number;
}

/** Hai mốc của cùng một sao (lưu Hóa Lộc và đại vận Hóa Lộc cùng vào Thiên Cơ) chỉ là một chỗ dựa */
const khoaSao = (d: DauMoc) => d.hoaHan?.sao ?? d.ten;
/** Tên sao gốc cùng loại: "Lưu Lộc Tồn" → "Lộc Tồn", hoá hạn → tên hoá */
const tenGoc = (d: DauMoc) => d.hoaHan?.hoa ?? d.ten.replace(/^Lưu /, '');

export function chotMuc(v: VaoChotMuc): { huong: HuongNghieng; ly: LyMuc[] } {
  if (v.huong === 'can-bang') return { huong: v.huong, ly: [] };

  const thuan = v.huong.startsWith('thuan');
  const phia: 'do' | 'can' = thuan ? 'do' : 'can';
  const ly: LyMuc[] = [];

  const { tamHop, xungChieu } = tamPhuongTuChinh(v.cungTieuHan);
  const hoiTieuHan = (i: number | undefined) => i !== undefined && [v.cungTieuHan, ...tamHop, xungChieu].includes(i);
  const ben = v.dauMoc.filter((d) => !d.haiMat && d.huong === phia);
  // Cung hạn tốt hay xấu là sao gốc: làm chỗ dựa được, chứ một mình nó không mở được cửa "rõ"
  const tinhVaoCua = ben.filter((d) => !d.cungHan && (d.boSao || d.hoaHan || hoiTieuHan(d.viTri)));

  let ro = v.huong.endsWith('ro');

  // 1. Cung gốc
  if (v.nen) {
    if (thuan) {
      if (v.nen.phia === 'yeu' || v.nen.khongLenRo) {
        if (ro) ly.push('nen-keo');
        ro = false;
      } else if (v.nen.phia === 'vung') {
        if (!ro) ly.push('nen-do');
        ro = true;
      }
    } else if (v.nen.phia === 'vung') {
      if (ro) ly.push('nen-do');
      ro = false;
    } else if (v.nen.phia === 'yeu' && !ro) {
      const nangThat = ben.some(
        (d) => d.boSao || (d.toaThu && (d.hoaHan || d.ten === 'Lưu Kình Dương' || d.ten === 'Lưu Đà La'))
      );
      if (nangThat) {
        ly.push('nen-keo');
        ro = true;
      }
    }
  }

  // 2. Cửa "rõ", xét sau cùng để không gì đi vòng qua nó
  if (ro && thuan && v.satToaThu) {
    ly.push('sat-toa-thu');
    ro = false;
  }
  if (ro) {
    const toaThu = tinhVaoCua.filter((d) => d.toaThu);
    if (!toaThu.length) {
      ly.push('khong-toa-thu');
      ro = false;
    } else {
      const nenCungPhia = v.nen?.phia === (thuan ? 'vung' : 'yeu');
      const coChoDua =
        nenCungPhia ||
        ben.some((d) => d.cungHan) ||
        toaThu.some((d) => d.boSao || v.saoGocTaiCung.has(tenGoc(d))) ||
        new Set(tinhVaoCua.map(khoaSao)).size >= 2;
      if (!coChoDua) {
        ly.push('mot-dau-hieu');
        ro = false;
      }
    }
  }

  return { huong: `${thuan ? 'thuan' : 'can'}-${ro ? 'ro' : 'nhe'}` as HuongNghieng, ly };
}
