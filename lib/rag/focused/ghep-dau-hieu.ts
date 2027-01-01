/**
 * GHÉP CÁC DẤU HIỆU CỦA NĂM (CELES-127). Chủ dự án 01/01/2027: luận hạn mà chỉ đọc Tứ Hoá thì còn sơ sài, phải kết hợp
 * tiểu hạn, lưu niên đại vận và sao lưu rồi xâu chuỗi lại.
 *
 * Mỗi thứ góp đúng phần của nó, không cộng trừ điểm:
 *   - Tứ Hoá quyết tốt hay khó (`docCungTheoLop`), tệp này KHÔNG đổi kết luận ấy;
 *   - tiểu hạn và lưu niên đại vận rơi vào cung nào thì chuyện của cung ấy nổi nhất năm (Tử vi tổng hợp, dòng 1322);
 *   - trong cung ấy có hoá nào của năm, của vận đứng hay chiếu tới thì biết chuyện ấy êm hay vướng, và VÌ SAO;
 *   - cung ấy nhìn thẳng sang cung đang hỏi thì hai chuyện kéo theo nhau; không dính thì nói thẳng là chuyện khác;
 *   - sao lưu làm chuyện ấy rõ thêm hoặc bớt đi (Tử vi tổng hợp, dòng 1096, 1331); trùng sao cùng tên ở cung gốc thì nặng
 *     gấp đôi (dòng 1102);
 *   - tiểu hạn trùng cung đại vận thì tốt hay xấu đều rõ hơn (Tử vi tổng hợp, dòng 1332).
 * "Được nhắc tới nhiều" không có nghĩa là tốt hay xấu, nên không dùng chữ "nổi nhất" đứng cạnh "dễ chịu nhất, vất vả nhất".
 * Lưu niên đại vận có sách không tin (Số Tử Vi dưới mắt khoa học, dòng 986) nên chỉ đứng làm dấu hiệu phụ.
 */

import { cungDaiVan, cungLuuDaiVan, cungTieuHan, luuTinhTheoNam, type LaSo } from '@/lib/tuvi/ansao';
import { chieuSao, chieuSaoLuu, phiaCuaChieu } from '@/lib/tuvi/chieu-sao';
import { chuyenCua, CUNG_CUA_NHOM, saoCoi, type NhomChuyen } from '@/lib/tuvi/nghia-sao-hoa';
import { dungBanLop, type BanLop, type HoaLop } from '@/lib/tuvi/tu-hoa-lop';
import { netHan } from '../net-lop-han';

export type PhiaKe = 1 | 0 | -1;

/** Chuyện của từng cung gốc, gọi như người ta nói */
const CHUYEN_CUNG: Record<string, string> = {
  'Mệnh': 'chuyện của chính bạn', 'Phụ Mẫu': 'chuyện với cha mẹ, cấp trên', 'Phúc Đức': 'chuyện họ hàng và tinh thần của bạn',
  'Điền Trạch': 'chuyện nhà cửa', 'Quan Lộc': 'công việc', 'Nô Bộc': 'chuyện bạn bè, đồng nghiệp', 'Thiên Di': 'chuyện ra ngoài, đi xa',
  'Tật Ách': 'sức khoẻ', 'Tài Bạch': 'tiền bạc', 'Tử Tức': 'chuyện con cái', 'Phu Thê': 'chuyện tình cảm', 'Huynh Đệ': 'chuyện anh chị em',
};

/** Kho chuyện kể theo nhóm, tiểu hạn thì đi theo cung */
const NHOM_CUA_CUNG: Record<string, NhomChuyen> = {
  'Mệnh': 'minh', 'Phụ Mẫu': 'chaMe', 'Phúc Đức': 'long', 'Điền Trạch': 'nha', 'Quan Lộc': 'viec', 'Nô Bộc': 'ban', 'Thiên Di': 'di',
  'Tật Ách': 'khoe', 'Tài Bạch': 'tien', 'Tử Tức': 'con', 'Phu Thê': 'tinh', 'Huynh Đệ': 'anhEm',
};
/** Chưa biết người hỏi có đôi, có con chưa thì không kể như đã có */
const NEU_CO: Record<string, string> = { 'Phu Thê': 'nếu bạn đang có đôi thì ', 'Tử Tức': 'nếu bạn có con thì ', 'Huynh Đệ': 'nếu bạn có anh chị em thì ' };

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

export interface HoaDaKe {
  sao: string;
  hoa: string;
}

export interface DauHieuNam {
  /** Tiểu hạn, lưu niên đại vận: chuyện nào được nhắc tới nhiều nhất trong năm, êm hay vướng, dính gì tới điều đang hỏi */
  han: string | null;
  /** Hạn chạm đúng cung đang hỏi (hay nhìn thẳng sang), không phải nói về cung khác */
  hanCham: boolean;
  /** Đã kể tiểu hạn ở lượt trước, lượt này hỏi sang chuyện khác: chỉ còn một câu nối hạn ấy với chuyện đang hỏi */
  noi: string | null;
  /** Sao lưu ở cung đang hỏi, đã nối với kết luận */
  luu: string | null;
  /** Hoá được nhắc tới trong `han`, để bước soát biết là có căn cứ */
  hoa: HoaDaKe[];
}

const doi = (a: number, b: number) => (((a - b) % 12) + 12) % 12 === 6;
const gan = (a: number, b: number) => a === b || doi(a, b);

/** Một sao lưu đang đứng ở cung này hay cung đối, kể thành chuyện của cung này */
function saoLuuO(laSo: LaSo, namXem: number, chi: number, phia: PhiaKe) {
  const cung = laSo.cungs[chi];
  return luuTinhTheoNam(namXem).flatMap((s, thu) => {
    if (!SAO_LUU[s.ten] || !gan(s.chiIndex, chi)) return [];
    const ngay = s.chiIndex === chi;
    const net = netHan({ laSo, ten: s.ten, chiIndex: s.chiIndex, kq: chieuSaoLuu(laSo, s.ten, s.chiIndex), cungHoi: cung.tenCung, khi: `năm ${namXem}`, ngonNgu: 'vi' });
    if (!net || net.haiMat) return [];
    const mat: PhiaKe = net.huong === 'do' ? 1 : -1;
    // Gặp lại sao cùng tên ở cung gốc thì nặng gấp đôi, nên đứng trước mọi sao lưu khác
    const trung = laSo.cungs[s.chiIndex].sao.some((g) => `Lưu ${g.ten}` === s.ten);
    // Sao ở ngay cung nặng hơn sao chiếu sang (Tử vi hàm số, dòng 737); cùng phía với kết luận thì kể trước
    return [{ ten: s.ten, ngay, mat, trung, hang: (trung ? -4 : 0) + (ngay ? 0 : 2) + (phia !== 0 && mat !== phia ? 1 : 0) + thu / 100 }];
  }).sort((a, b) => a.hang - b.hang);
}

function yCuaSaoLuu(ten: string, mat: PhiaKe, nhom: NhomChuyen): string {
  return (SAO_LUU_RIENG[nhom]?.[ten] ?? SAO_LUU[ten])[mat > 0 ? 0 : 1];
}

const cuaLopNao = (h: HoaLop, b: BanLop) => (h.lop === 'nam' ? `của năm ${b.namXem}` : b.daiVan ? `của vận ${b.daiVan.tuTuoi}-${b.daiVan.denTuoi} tuổi` : 'của vận này');

/**
 * Trong cung tiểu hạn có gì: hoá của năm trước, rồi hoá của vận, đứng ngay cung nặng hơn chiếu sang. Có cả hoá lành lẫn Hoá
 * Kỵ thì kể chỗ vướng trước rồi tới chỗ gỡ. Không có hoá nào thì nhìn sao lưu, rồi mới tới sao chính của cung ấy: tiểu hạn
 * đang đi vào đúng chỗ đó thì sao ở đó mới là chuyện của năm.
 */
function trongCungHan(laSo: LaSo, b: BanLop, chi: number, daKe: readonly HoaDaKe[]): { cau: string[]; hoa: HoaDaKe[] } {
  const ten = laSo.cungs[chi].tenCung;
  const nhom = NHOM_CUA_CUNG[ten];
  const neu = NEU_CO[ten] ?? '';
  const hang = (h: HoaLop) => (h.lop === 'nam' ? 0 : 2) + (h.chiIndex === chi ? 0 : 1);
  const ds = b.hoa.filter((h) => (h.lop === 'nam' || h.lop === 'dai-van') && gan(h.chiIndex, chi) && chuyenCua(h.sao, h.hoa, nhom)).sort((x, y) => hang(x) - hang(y));
  const ky = ds.find((h) => h.hoa === 'Hóa Kỵ');
  const lanh = ds.find((h) => h.hoa !== 'Hóa Kỵ' && h.sao !== ky?.sao);
  const ke = (h: HoaLop, mo: string) => {
    const mang = `${h.sao} mang ${h.hoa} ${cuaLopNao(h, b)}`;
    // Đã kể ở trên thì chỉ nối về, đây chính là chỗ hai chuyện dính vào nhau
    if (daKe.some((k) => k.sao === h.sao && k.hoa === h.hoa)) return `${mo}${h.chiIndex === chi ? 'chính' : ''} ${h.sao} ${h.hoa} ở trên ${h.chiIndex === chi ? 'đứng ở cung này' : 'cũng chiếu sang cung này'}, nên ${neu}${chuyenCua(h.sao, h.hoa, nhom)}.`.replace(/^ /u, '').replace(/^chính/u, 'Chính').replace(/ {2}/gu, ' ');
    const coi = saoCoi(h.sao, nhom);
    return `${mo}${mo ? 'cung này' : 'Cung này'} ${h.chiIndex === chi ? 'có' : h.hoa === 'Hóa Kỵ' ? 'bị' : 'được'} ${mang}${h.chiIndex === chi ? '' : ' chiếu sang'}, ${coi ? `sao của ${coi}, ` : ''}nên ${neu}${chuyenCua(h.sao, h.hoa, nhom)}.`;
  };
  if (ky || lanh) {
    const cau = [...(ky ? [ke(ky, '')] : []), ...(lanh ? [ke(lanh, ky ? 'Bù lại, ' : '')] : [])];
    return { cau, hoa: [ky, lanh].flatMap((h) => (h ? [{ sao: h.sao, hoa: h.hoa }] : [])) };
  }
  const luu = saoLuuO(laSo, b.namXem, chi, 0)[0];
  if (luu) return { cau: [`${luu.ten} ${luu.ngay ? 'đứng ở cung này' : 'chiếu sang cung này'}, nên ${neu}${yCuaSaoLuu(luu.ten, luu.mat, nhom)}.`], hoa: [] };
  const cung = laSo.cungs[chi];
  const chinh = cung.sao.find((s) => s.loai === 'chinh-tinh');
  const p = chinh ? phiaCuaChieu(chieuSao(laSo, cung, chinh).chieu) : null;
  if (!chinh || !p) return { cau: [], hoa: [] };
  return { cau: [p === 'do' ? `Ở đó có ${chinh.ten} sáng, nên chuyện này nhìn chung êm.` : `Ở đó ${chinh.ten} lại yếu, nên chuyện này dễ làm bạn mệt hơn mọi năm.`], hoa: [] };
}

const haDauCung = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

function cauHan(laSo: LaSo, namXem: number, nhom: NhomChuyen | null, phia: PhiaKe, daKe: readonly HoaDaKe[]): { cau: string; cham: boolean; hoa: HoaDaKe[]; noi: string | null } {
  const b = dungBanLop(laSo, namXem);
  const tieu = cungTieuHan(laSo, b.tuoiAm);
  const luu = cungLuuDaiVan(laSo, b.tuoiAm);
  const ten = (chi: number) => laSo.cungs[chi].tenCung;
  const chuyen = (chi: number) => CHUYEN_CUNG[ten(chi)];
  const hoi = nhom ? laSo.cungs.find((c) => c.tenCung === CUNG_CUA_NHOM[nhom])!.chiIndex : null;
  const trungVan = cungDaiVan(laSo, b.tuoiAm)?.chiIndex === tieu;

  const cungVao = tieu === luu ? `Tiểu hạn và lưu niên đại vận năm ${namXem} cùng đi vào` : `Tiểu hạn năm ${namXem} đi vào`;
  const hai = luu !== null && luu !== tieu && (hoi === null || luu === hoi)
    ? `, còn lưu niên đại vận đi vào${luu === hoi ? ' đúng' : ''} cung ${ten(luu)} gốc nên ${chuyen(luu)} cũng nhiều chuyện hơn mọi năm` : '';
  // Hỏi chuyện khác thì tiểu hạn chỉ là một câu nhắc nối vào chuyện đang hỏi. Kể tiếp con cái ra sao cho người hỏi việc làm là lạc đề
  if (hoi !== null && hoi !== tieu && !doi(tieu, hoi)) {
    const nhac = hoi === luu
      ? `Lưu niên đại vận năm ${namXem} đi đúng vào cung ${ten(luu)} gốc, nên ${chuyen(luu)} nhiều chuyện hơn mọi năm. Tiểu hạn thì đi vào cung ${ten(tieu)} gốc, nên ${NEU_CO[ten(tieu)] ?? ''}bạn còn bận tâm nhiều về ${chuyen(tieu)}.`
      : `Ngoài ${chuyen(hoi)}, ${NEU_CO[ten(tieu)] ?? ''}trong năm bạn còn bận tâm nhiều về ${chuyen(tieu)}, vì ${haDauCung(cungVao)} cung ${ten(tieu)} gốc.`;
    return { noi: hoi === luu ? nhac.slice(0, nhac.indexOf('.') + 1) : null, cham: hoi === luu, cau: nhac, hoa: [] };
  }
  const cau = [
    hoi === tieu ? `${cungVao} đúng cung ${ten(tieu)} gốc, nên ${chuyen(tieu)} đúng là chuyện bạn bận tâm nhiều nhất trong năm.`
    : `${cungVao} cung ${ten(tieu)} gốc, nên ${chuyen(tieu)} ${hoi === null || hai ? 'là' : 'mới là'} chuyện bạn bận tâm nhiều nhất trong năm${hai}.`,
  ];
  if (trungVan) cau.push(`Cung này cũng là cung đại vận, nên đây vừa là chuyện của năm, vừa là chuyện của cả mười năm, ${phia > 0 && hoi === tieu ? 'cái tốt càng rõ' : phia < 0 && hoi === tieu ? 'cái khó cũng rõ hơn, cần để ý sớm' : 'rõ hơn hẳn các chuyện khác'}.`);
  // Hỏi đúng chuyện của cung tiểu hạn thì phần "vì sao" đã kể ở trên
  const trong = hoi === tieu ? { cau: [], hoa: [] } : trongCungHan(laSo, b, tieu, daKe);
  // Câu đầu đã kể cả hai cung thì "cung này" phải trỏ lại cho rõ
  cau.push(...trong.cau.map((c, i) => (i === 0 && hai ? c.replace(/^Cung này/u, `Cung ${ten(tieu)}`).replace('cung này', `cung ${ten(tieu)}`) : c)));
  if (hoi !== null && doi(tieu, hoi)) cau.push(`Cung ${ten(tieu)} nhìn thẳng sang cung ${ten(hoi)}, nên ${chuyen(tieu)} có gì thay đổi là ${chuyen(hoi)} thay đổi theo.`);
  const thaiTue = luuTinhTheoNam(namXem).find((s) => s.ten === 'Lưu Thái Tuế');
  // Thái Tuế xung tiểu hạn, cung ấy lại đang vướng thì mới thành chuyện (Tinh thành tập 2, dòng 325)
  if (hoi === null && thaiTue && doi(thaiTue.chiIndex, tieu) && trong.hoa.some((h) => h.hoa === 'Hóa Kỵ')) cau.push('Lưu Thái Tuế lại chiếu thẳng sang đây, nên giấy tờ và lời nói quanh chuyện này phải cẩn thận hơn.');
  const noi = hoi === null ? null
    : hoi === tieu ? `Tiểu hạn năm ${namXem} cũng đi đúng vào cung ${ten(tieu)}, nên ${chuyen(tieu)} là chuyện bạn bận tâm nhiều nhất trong năm.`
    : hoi === luu ? `Lưu niên đại vận năm ${namXem} đi đúng vào cung ${ten(luu)} gốc, nên ${chuyen(luu)} nhiều chuyện hơn mọi năm.`
    : doi(tieu, hoi) ? `Cung tiểu hạn ${ten(tieu)} nhìn thẳng sang cung ${ten(hoi)}, nên ${chuyen(tieu)} có gì thay đổi là ${chuyen(hoi)} thay đổi theo.`
    : null;
  return { noi, cham: hoi === null || hoi === tieu || hoi === luu || doi(tieu, hoi), cau: cau.join(' '), hoa: trong.hoa };
}

function cauLuu(laSo: LaSo, namXem: number, nhom: NhomChuyen, phia: PhiaKe): string | null {
  const cung = laSo.cungs.find((c) => c.tenCung === CUNG_CUA_NHOM[nhom])!;
  const x = saoLuuO(laSo, namXem, cung.chiIndex, phia)[0];
  if (!x) return null;
  const noi = phia !== 0 && x.mat === phia ? 'Thêm vào đó,' : x.mat > 0 ? 'Bù lại,' : 'Nhưng';
  const trung = x.trung ? `, gặp lại ${x.ten.replace('Lưu ', '')} có sẵn ở đó nên càng rõ` : '';
  return `${noi} ${x.ten} ${x.ngay ? 'đứng ngay ở' : 'chiếu sang'} cung ${cung.tenCung} gốc${trung}${trung ? ':' : ', nên'} ${yCuaSaoLuu(x.ten, x.mat, nhom)}.`;
}

export function dauHieuNam(laSo: LaSo, namXem: number, nhom: NhomChuyen | null, phia: PhiaKe, daKe: readonly HoaDaKe[] = []): DauHieuNam {
  const han = cauHan(laSo, namXem, nhom, phia, daKe);
  return { han: han.cau, hanCham: han.cham, noi: han.noi, luu: nhom ? cauLuu(laSo, namXem, nhom, phia) : null, hoa: han.hoa };
}
