/**
 * GHÉP CÁC DẤU HIỆU CỦA NĂM (CELES-127). Chủ dự án 01/01/2027: luận hạn mà chỉ đọc Tứ Hoá thì còn sơ sài, phải kết hợp
 * tiểu hạn, lưu niên đại vận và sao lưu rồi xâu chuỗi lại.
 *
 * Mỗi thứ góp đúng phần của nó, không cộng trừ điểm:
 *   - Tứ Hoá quyết tốt hay khó (`docCungTheoLop`), tệp này KHÔNG đổi kết luận ấy;
 *   - tiểu hạn và lưu niên đại vận rơi vào cung nào thì chuyện của cung ấy nổi nhất năm (Tử vi tổng hợp, dòng 1322);
 *   - sao lưu làm chuyện ấy rõ thêm hoặc bớt đi (Tử vi tổng hợp, dòng 1331);
 *   - tiểu hạn trùng cung đại vận thì tốt hay xấu đều rõ hơn (Tử vi tổng hợp, dòng 1332).
 * Lưu niên đại vận có sách không tin (Số Tử Vi dưới mắt khoa học, dòng 986) nên chỉ đứng làm dấu hiệu phụ.
 */

import { cungDaiVan, cungLuuDaiVan, cungTieuHan, luuTinhTheoNam, type LaSo } from '@/lib/tuvi/ansao';
import { chieuSaoLuu } from '@/lib/tuvi/chieu-sao';
import { CUNG_CUA_NHOM, type NhomChuyen } from '@/lib/tuvi/nghia-sao-hoa';
import { netHan } from '../net-lop-han';

export type PhiaKe = 1 | 0 | -1;

/** Chuyện của từng cung gốc, gọi như người ta nói */
const CHUYEN_CUNG: Record<string, string> = {
  'Mệnh': 'chuyện của chính bạn', 'Phụ Mẫu': 'chuyện với cha mẹ, cấp trên', 'Phúc Đức': 'chuyện họ hàng và tinh thần của bạn',
  'Điền Trạch': 'chuyện nhà cửa', 'Quan Lộc': 'công việc', 'Nô Bộc': 'chuyện bạn bè, đồng nghiệp', 'Thiên Di': 'chuyện ra ngoài, đi xa',
  'Tật Ách': 'sức khoẻ', 'Tài Bạch': 'tiền bạc', 'Tử Tức': 'chuyện con cái', 'Phu Thê': 'chuyện tình cảm', 'Huynh Đệ': 'chuyện anh chị em',
};

/** Sao lưu ở cung đang hỏi sinh ra chuyện gì: [đỡ, cản]. Chọn bên nào là do sao ấy sáng hay hãm, đi với ai (`netHan`). */
const SAO_LUU: Record<string, [string, string]> = {
  'Lưu Lộc Tồn': ['phần bạn được là được chắc, không nhờ may', 'có được nhưng khó giữ trọn'],
  'Lưu Thiên Mã': ['có thay đổi, đi lại nhiều mà lại hay', 'phải chạy nhiều mà được ít'],
  'Lưu Kình Dương': ['dám làm phần khó thì được việc', 'hay có việc gấp, càng vội càng dễ va chạm'],
  'Lưu Đà La': ['chậm một chút nhưng theo tới cùng thì xong', 'việc hay bị kéo dài, khó dứt điểm'],
  'Lưu Thiên Khốc': ['đầu năm mệt, về sau khá hơn', 'dễ buồn vì một chuyện cũ chưa xong'],
  'Lưu Thiên Hư': ['đầu năm hụt, về sau bù lại được', 'dễ thấy hụt hẫng dù bên ngoài vẫn ổn'],
};
/** Cùng một sao mà vào chuyện khác thì nói khác */
const SAO_LUU_RIENG: Partial<Record<NhomChuyen, Record<string, [string, string]>>> = {
  khoe: {
    'Lưu Lộc Tồn': ['mệt cũng mau lại sức', 'người dễ yếu, ăn uống kém hơn'],
    'Lưu Thiên Mã': ['vận động nhiều nên người khoẻ ra', 'đi lại nhiều nên dễ mỏi chân tay, thiếu ngủ'],
    'Lưu Kình Dương': ['có bệnh thì chữa dứt được', 'dễ trầy xước, va quệt, đi đứng nên chậm lại'],
    'Lưu Đà La': ['chữa lâu một chút nhưng khỏi', 'bệnh vặt hay kéo dài, lâu khỏi'],
    'Lưu Thiên Khốc': ['đầu năm mệt, về sau khoẻ hơn', 'hay mệt trong ngực, ho hoặc ngủ không sâu'],
    'Lưu Thiên Hư': ['đầu năm yếu, về sau khoẻ lại', 'người dễ yếu, thiếu sức'],
  },
};
for (const n of ['tinh', 'duyen', 'chaMe', 'con', 'ban', 'anhEm', 'sep'] as const) {
  SAO_LUU_RIENG[n] = {
    'Lưu Lộc Tồn': ['hai bên đối với nhau chắc chắn, có trước có sau', 'thương mà ít nói ra, dễ thấy xa cách'],
    'Lưu Thiên Mã': ['có dịp đi cùng nhau, gần nhau hơn', 'mỗi người một nơi, ít gặp nhau'],
    'Lưu Kình Dương': ['nói thẳng với nhau thì xong việc', 'dễ nóng, nói câu nào cũng thành va chạm'],
    'Lưu Đà La': ['chậm hiểu nhau nhưng bền', 'giận nhau thì giận lâu, khó dứt điểm'],
    'Lưu Thiên Khốc': ['đầu năm có chuyện buồn, về sau hiểu nhau hơn', 'dễ buồn vì chuyện cũ nhắc lại'],
    'Lưu Thiên Hư': ['đầu năm lạnh nhạt, về sau gần lại', 'dễ thấy cô đơn dù vẫn có người bên cạnh'],
  };
}

export interface DauHieuNam {
  /** Tiểu hạn, lưu niên đại vận: chuyện nào nổi nhất năm */
  han: string | null;
  /** Hạn chạm đúng cung đang hỏi (hay nhìn thẳng sang), không phải nói về cung khác */
  hanCham: boolean;
  /** Sao lưu ở cung đang hỏi, đã nối với kết luận */
  luu: string | null;
}

const doi = (a: number, b: number) => (((a - b) % 12) + 12) % 12 === 6;

function cauHan(laSo: LaSo, namXem: number, nhom: NhomChuyen | null, phia: PhiaKe): { cau: string; cham: boolean } {
  const tuoi = namXem - laSo.thongTin.amLich.nam + 1;
  const tieu = cungTieuHan(laSo, tuoi);
  const luu = cungLuuDaiVan(laSo, tuoi);
  const ten = (chi: number) => laSo.cungs[chi].tenCung;
  const chuyen = (chi: number) => CHUYEN_CUNG[ten(chi)];
  const trungVan = cungDaiVan(laSo, tuoi)?.chiIndex === tieu ? `, lại trùng cung đại vận nên ${phia > 0 ? 'cái tốt càng rõ' : phia < 0 ? 'cái khó cũng rõ hơn, cần để ý sớm' : 'tốt hay khó đều rõ hơn'}` : '';
  const hoi = nhom ? laSo.cungs.find((c) => c.tenCung === CUNG_CUA_NHOM[nhom])!.chiIndex : null;

  if (tieu === luu && (hoi === null || hoi === tieu)) return { cham: true, cau: `Tiểu hạn và lưu niên đại vận năm ${namXem} cùng đi vào cung ${ten(tieu)} gốc, nên ${chuyen(tieu)} là chuyện nổi nhất trong năm${trungVan}.` };
  if (hoi === null) {
    const kem = luu !== null && luu !== tieu ? `, sau đó tới ${chuyen(luu)} vì lưu niên đại vận đi vào cung ${ten(luu)} gốc` : '';
    return { cham: true, cau: `Tiểu hạn năm ${namXem} đi vào cung ${ten(tieu)} gốc, nên ${chuyen(tieu)} là chuyện nổi nhất trong năm${kem || trungVan}.` };
  }
  if (tieu === hoi) return { cham: true, cau: `Tiểu hạn năm ${namXem} đi vào đúng cung ${ten(tieu)} gốc, nên ${chuyen(tieu)} là chuyện nổi nhất trong năm${trungVan}.` };
  if (luu === hoi) return { cham: true, cau: `Lưu niên đại vận năm ${namXem} đi vào đúng cung ${ten(hoi)} gốc, nên năm nay bạn phải để tâm tới ${chuyen(hoi)} nhiều hơn mọi năm.`.replace('năm nay bạn', `năm ${namXem} bạn`) };
  if (doi(tieu, hoi)) return { cham: true, cau: `Tiểu hạn năm ${namXem} đi vào cung ${ten(tieu)} gốc, chiếu thẳng sang cung ${ten(hoi)} gốc, nên ${chuyen(tieu)} có gì thay đổi là ${chuyen(hoi)} thay đổi theo.` };
  return { cham: false, cau: `Tiểu hạn năm ${namXem} đi vào cung ${ten(tieu)} gốc, nên ${chuyen(tieu)} mới là chuyện nổi nhất trong năm.` };
}

function cauLuu(laSo: LaSo, namXem: number, nhom: NhomChuyen, phia: PhiaKe): string | null {
  const cung = laSo.cungs.find((c) => c.tenCung === CUNG_CUA_NHOM[nhom])!;
  const ds = luuTinhTheoNam(namXem).flatMap((s, thu) => {
    if (!SAO_LUU[s.ten]) return [];
    const ngay = s.chiIndex === cung.chiIndex;
    if (!ngay && !doi(s.chiIndex, cung.chiIndex)) return [];
    const net = netHan({ laSo, ten: s.ten, chiIndex: s.chiIndex, kq: chieuSaoLuu(laSo, s.ten, s.chiIndex), cungHoi: cung.tenCung, khi: `năm ${namXem}`, ngonNgu: 'vi' });
    if (!net || net.haiMat) return [];
    const mat = net.huong === 'do' ? 1 : -1;
    // Sao ở ngay cung nặng hơn sao chiếu sang (Tử vi hàm số, dòng 737); cùng phía với kết luận thì kể trước
    return [{ ten: s.ten, ngay, mat, hang: (ngay ? 0 : 2) + (phia !== 0 && mat !== phia ? 1 : 0) + thu / 100 }];
  });
  const x = ds.sort((a, b) => a.hang - b.hang)[0];
  if (!x) return null;
  const y = (SAO_LUU_RIENG[nhom]?.[x.ten] ?? SAO_LUU[x.ten])[x.mat > 0 ? 0 : 1];
  const noi = phia !== 0 && x.mat === phia ? 'Thêm vào đó,' : x.mat > 0 ? 'Bù lại,' : 'Nhưng';
  return `${noi} ${x.ten} ${x.ngay ? 'đứng ngay ở' : 'chiếu sang'} cung ${cung.tenCung} gốc, nên ${y}.`;
}

export function dauHieuNam(laSo: LaSo, namXem: number, nhom: NhomChuyen | null, phia: PhiaKe): DauHieuNam {
  const han = cauHan(laSo, namXem, nhom, phia);
  const luu = nhom ? cauLuu(laSo, namXem, nhom, phia) : null;
  // Tiểu hạn đi sang cung khác thì chỉ nói khi cung đang hỏi không có dấu hiệu nào của riêng năm
  return { han: han.cham || !luu ? han.cau : null, hanCham: han.cham, luu };
}
