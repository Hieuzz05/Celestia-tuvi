/**
 * Xếp cung gốc: một cung trên lá số gốc đang VỮNG, THƯỜNG hay YẾU, và vì sao.
 *
 * Dùng cho hai việc ở ô chat (CELES-102, `docs/thiet-ke/CELES-102-hoi-celes-dot-1.md` mục 2.5, 2.7):
 *  - câu hỏi có mốc thời gian: lớp hạn quyết chiều, cung gốc chỉ chỉnh mức (C1 bản 4, 18/10/2026);
 *  - câu hỏi về bản chất con người: mức xếp cung là câu kết luận.
 *
 * Không đếm sao. Đọc chính tinh (sáng, hãm, Tuần Triệt), luật quan hệ đang áp lên chính tinh đó
 * (`xet-cung.ts`), rồi hạ đúng một bậc nếu có Hóa Kỵ hay lục sát hãm toạ thủ mà không sao nào kìm.
 * Dòng ghi "suy luận" là chỗ sách không nói thẳng.
 *
 * Nguồn: HS = Tử Vi hàm số, KL = Tử Vi khảo luận, AB = Tử Vi ảo bí, TĐ = Tự điển Tử Vi (Đắc Lộc),
 * TH = Tử vi tổng hợp; số là dòng trong kho sách.
 *
 * "Vững / thường / yếu" là chữ để tính, không phải lời Celes.
 * Hàm thuần, không đọc biến môi trường, không import `lib/rag`: web và app cùng đọc qua `@tuvi/*`.
 */

import { tamPhuongTuChinh, type LaSo } from './ansao';
import { SAT_TINH, chieuSao, phiaCuaChieu, xetVoChinhDieu } from './chieu-sao';
import { tuoiAmTaiNam } from './hanh-trinh';
import { xetLaSo, type KetQuaXet } from './xet-cung';

export type BucCung = 'vung' | 'thuong' | 'yeu';

export type LyCung =
  /** Chính tinh sáng / hãm / có sao sáng có sao hãm (hoặc bình hoà) */
  | 'sang'
  | 'ham'
  | 'lan-lon'
  /** Có luật phá, luật cứu đúng chính tinh của cung */
  | 'bi-pha'
  | 'duoc-cuu'
  /** Tuần Triệt: sao sáng bị bớt, sao hãm được gỡ */
  | 'tuan-triet-bot'
  | 'tuan-triet-go'
  /** Nhật Nguyệt đồng cung Sửu Mùi: có / không có Tuần Triệt */
  | 'nhat-nguyet-co-khong'
  | 'nhat-nguyet-tranh-sang'
  /** Sát, Phá, Liêm, Tham ở Phu Thê */
  | 'vo-cach-phu-the'
  /** Phá Quân sáng mà không có sao đỡ đi kèm */
  | 'pha-quan-thieu-do'
  /** Hãm nhưng sách nói không đến nỗi xấu / hãm mà lại hợp riêng với tuổi này */
  | 'ham-nhe'
  | 'phan-cach'
  /** Vô chính diệu: đẹp nhờ nhiều sao Không / nhờ Nhật Nguyệt sáng chiếu / bị cản / bình thường */
  | 'trong-nhieu-khong'
  | 'trong-nhat-nguyet'
  | 'trong-bi-can'
  | 'trong-thuong'
  /** Tuần hay Triệt ở Tật Ách chặn bớt bệnh và tai nạn */
  | 'tat-ach-duoc-chan'
  /** Hóa Kỵ hoặc lục sát hãm toạ thủ, không sao nào kìm */
  | 'hung-toa-thu';

export interface XepCung {
  chiIndex: number;
  tenCung: string;
  buc: BucCung;
  /** Theo thứ tự đã xét; `sao` là các sao gây ra lý do đó */
  ly: { ma: LyCung; sao: string[] }[];
}

const SANG = new Set(['M', 'V', 'D']);
const [TY, SUU, DAN, , THIN, , NGO, MUI, THAN, , TUAT] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const [, AT, BINH, DINH, , , , TAN, , QUY] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const VO_CACH = ['Thất Sát', 'Phá Quân', 'Liêm Trinh', 'Tham Lang'];
/** Sáng gặp Tuần Triệt vẫn giữ mức: KL 1629, 1258; AB 4291, 4303 (HS 4246 nói ngược, ít sách hơn) */
const KHONG_SO_KHONG_VONG = new Set(['Phá Quân', 'Thiên Đồng']);
/** Sao đỡ đi kèm Phá Quân (HS 1457). Bỏ Xương Khúc: sách nói cả tốt lẫn xấu khi gặp Phá Quân */
const DO_PHA_QUAN = new Set(['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Lộc Tồn', 'Tả Phù', 'Hữu Bật', 'Thiên Khôi', 'Thiên Việt']);

const HA: Record<BucCung, BucCung> = { vung: 'thuong', thuong: 'yeu', yeu: 'yeu' };
const NANG: Record<BucCung, BucCung> = { yeu: 'thuong', thuong: 'vung', vung: 'vung' };

/**
 * Tuổi mụ bắt đầu nửa đời sau, dùng cho hai việc:
 *  - Triệt chỉ mạnh tới khoảng 30 tuổi (HS 4248);
 *  - Thân được xét thêm. Ranh Mệnh / Thân không cố định (TH 302 tính theo Cục, 32 đến 36 tuổi;
 *    TH 792, 2826, 3202 lấy 30), nên Mệnh giữ suốt đời, Thân chỉ xét khi Mệnh không nghiêng.
 */
const TUOI_NUA_SAU = 31;

/** Các loại Không trong tam phương tứ chính, đếm cho cung vô chính diệu (HS 4255) */
function cacKhong(laSo: LaSo, i: number, tuoi?: number): string[] {
  const { tamHop, xungChieu } = tamPhuongTuChinh(i);
  const vung = [i, ...tamHop, xungChieu].map((j) => laSo.cungs[j]);
  const ra = ['Địa Không', 'Thiên Không'].filter((t) => vung.some((c) => c.sao.some((s) => s.ten === t)));
  if (vung.some((c) => c.coTuan)) ra.push('Tuần');
  // HS 4256: cái đẹp nhờ sao Không chỉ kéo dài khi Triệt còn hiệu lực
  if (vung.some((c) => c.coTriet) && (tuoi === undefined || tuoi < TUOI_NUA_SAU)) ra.push('Triệt');
  return ra;
}

/** Xếp một cung có trong `kq` (Phúc, Mệnh, Thân, cung đang hỏi). `tuoi` là tuổi mụ ở năm đang hỏi */
export function xepCungGoc(laSo: LaSo, kq: KetQuaXet, chiIndex: number, tuoi?: number): XepCung {
  const kc = kq.cung.find((c) => c.chiIndex === chiIndex);
  if (!kc) throw new Error(`xepCungGoc: cung ${chiIndex} chưa được xét`);
  const cung = laSo.cungs[chiIndex];
  const co = (ten: string) => cung.sao.some((s) => s.ten === ten);
  const ly: XepCung['ly'] = [];
  const ghi = (ma: LyCung, sao: string[]) => void ly.push({ ma, sao });
  /** Sao xấu đã được xét trong chính một ngoại lệ của sách, không hạ bậc vì nó lần nữa */
  const mien = new Set<string>();
  const tatAch = cung.tenCung === 'Tật Ách';
  let buc: BucCung;

  if (!kc.chinhTinh.length) {
    // HS 763, 764: đọc theo chính tinh cung đối. HS 4255: ba, bốn sao Không thì đẹp, hai thì tầm
    // thường, một thì kém; nên một mình Tuần hay Triệt không cứu được cung trống
    const v = xetVoChinhDieu(laSo, cung)!;
    const doi = laSo.cungs[(chiIndex + 6) % 12];
    const muonHam = v.muon.length > 0 && v.muon.every((s) => s.doSang === 'H') && !doi.coTuan && !doi.coTriet;
    const muon = v.muon.map((s) => s.ten);
    const khong = cacKhong(laSo, chiIndex, tuoi);
    if (v.nhatNguyetSangChieu) {
      buc = 'vung';
      ghi('trong-nhat-nguyet', ['Thái Dương', 'Thái Âm']);
    } else if (khong.length >= 3) {
      buc = 'vung';
      ghi('trong-nhieu-khong', khong);
    } else if (v.chieu === 'can' || muonHam) {
      buc = 'yeu';
      ghi('trong-bi-can', muon);
    } else {
      buc = 'thuong';
      ghi('trong-thuong', muon);
    }
    // Không Kiếp trong cung trống đã được `xetVoChinhDieu` tính
    mien.add('Địa Không').add('Địa Kiếp');
  } else {
    const ten = kc.chinhTinh.map((s) => s.ten);
    const chinh = new Set(ten);
    const sang = kc.chinhTinh.every((s) => s.doSangGoc && SANG.has(s.doSangGoc));
    const ham = kc.chinhTinh.every((s) => s.doSangGoc === 'H');
    // Tuần Triệt ở Tật Ách có luật riêng, xét ở cuối
    const khongVong = !tatAch && (kc.tuanTriet.coTuan || kc.tuanTriet.coTriet);
    const cham = (ds: string[]) => ds.some((t) => chinh.has(t));
    const pha = kc.khop.filter((k) => k.trangThai === 'ap' && k.loai === 'PHA' && cham(k.biTacDong));
    // HS 1461: sao hãm được cứu, hay chính nó là sao đứng ra kìm sao xấu, đều tính
    const cuu = kc.khop.filter((k) => k.trangThai === 'ap' && k.loai !== 'PHA' && (cham(k.chuDong) || cham(k.biTacDong)));
    const saoPha = [...new Set(pha.flatMap((k) => k.chuDong))];
    const saoCuu = [...new Set(cuu.flatMap((k) => [...k.chuDong, ...k.biTacDong]))].filter((t) => !chinh.has(t));

    if (chinh.has('Thái Dương') && chinh.has('Thái Âm') && (chiIndex === SUU || chiIndex === MUI)) {
      if (khongVong) {
        buc = 'vung'; // HS 1749
        ghi('nhat-nguyet-co-khong', ten);
      } else {
        buc = kc.tenCung === 'Quan Lộc' ? 'yeu' : 'thuong'; // HS 1684
        ghi('nhat-nguyet-tranh-sang', ten);
      }
    } else if (sang) {
      buc = 'vung';
      ghi('sang', ten);
      if (pha.length) {
        buc = 'thuong';
        ghi('bi-pha', saoPha);
      }
      if (khongVong && !ten.every((t) => KHONG_SO_KHONG_VONG.has(t))) {
        buc = 'thuong'; // AB 4813
        ghi('tuan-triet-bot', ten);
      }
    } else if (ham) {
      buc = 'yeu';
      ghi('ham', ten);
      const nhe = hamNhe(laSo, chiIndex, co);
      if (khongVong) {
        // KL 3070, AB 4813 nói thành tốt; HS 4253, TH 4096, AB 4820 rào lại: không lên vững
        buc = 'thuong';
        ghi('tuan-triet-go', ten);
      }
      if (nhe) {
        buc = 'thuong';
        ghi('ham-nhe', nhe.sao);
        nhe.mien.forEach((t) => mien.add(t));
      }
      if (cuu.length) {
        buc = 'thuong';
        ghi('duoc-cuu', saoCuu);
      }
      const hop = hopTuoi(laSo, chiIndex, co);
      if (hop) {
        // Sách nói về cung Mệnh; các cung khác chỉ coi là hãm nhẹ
        buc = chiIndex === laSo.menhIndex ? 'vung' : 'thuong';
        ghi('phan-cach', [hop]);
      }
    } else {
      buc = 'thuong';
      ghi('lan-lon', ten);
      if (pha.length) {
        buc = 'yeu';
        ghi('bi-pha', saoPha);
      }
    }

    if (buc === 'vung' && kc.tenCung === 'Phu Thê') {
      // HS 1393: bốn sao võ cách không hợp Phu Thê; HS 1864: trừ Thất Sát ở Dần Thân
      const vo = VO_CACH.filter((t) => chinh.has(t) && !(t === 'Thất Sát' && (chiIndex === DAN || chiIndex === THAN)));
      if (vo.length) {
        buc = 'thuong';
        ghi('vo-cach-phu-the', vo);
      }
    } else if (buc === 'vung' && chinh.has('Phá Quân')) {
      // HS 1457: Phá Quân tốt là nhờ có sao tốt hội tụ hoặc sát tinh đắc địa đi kèm
      const kem = cung.sao.some(
        (s) =>
          (DO_PHA_QUAN.has(s.ten) && phiaCuaChieu(chieuSao(laSo, cung, s).chieu) === 'do') ||
          (SAT_TINH.has(s.ten) && !!s.doSang && SANG.has(s.doSang))
      );
      if (!kem) {
        buc = 'thuong';
        ghi('pha-quan-thieu-do', ['Phá Quân']);
      }
    }
  }

  if (tatAch && (cung.coTuan || cung.coTriet)) {
    // HS 4254, 4265, 2057: "bất luận tại cung Tật có sao tốt hay xấu". Nâng một bậc là suy luận
    buc = NANG[buc];
    ghi('tat-ach-duoc-chan', [cung.coTuan ? 'Tuần' : 'Triệt']);
  }

  // Hạ đúng một bậc, bao nhiêu sao cũng chỉ một (suy luận từ HS 2263, 1753). Sao có Tuần Triệt chắn
  // hay có sao khác kìm thì đã lép vế (KL 2608), không hạ
  const hung = kq.hungKhongCuu
    .filter((h) => h.chiIndex === chiIndex && h.cungGoc === chiIndex && !h.giam)
    .filter((h) => (h.sao === 'Hóa Kỵ' || SAT_TINH.has(h.sao)) && !mien.has(h.sao))
    .map((h) => h.sao);
  if (hung.length) {
    buc = HA[buc];
    ghi('hung-toa-thu', hung);
  }
  return { chiIndex, tenCung: cung.tenCung, buc, ly };
}

/** Các ca hãm mà sách nói không đến nỗi xấu. `mien`: sao xấu nằm ngay trong câu sách đó */
function hamNhe(laSo: LaSo, i: number, co: (ten: string) => boolean): { sao: string[]; mien: string[] } | null {
  // HS 1747: Nhật hãm "không đến nỗi xấu xa", kể Thân, Tuất, Tý
  if (co('Thái Dương') && (i === THAN || i === TUAT || i === TY)) return { sao: ['Thái Dương'], mien: [] };
  // HS 1652: Nguyệt hãm ở cung âm. "Không có sát" là suy luận
  if (co('Thái Âm') && i % 2 === 1 && ![...SAT_TINH].some(co)) return { sao: ['Thái Âm'], mien: [] };
  // HS 1286: tuổi Ất, Bính "hiển đạt, khá giả"
  if (co('Cự Môn') && (i === SUU || i === MUI) && (laSo.canNamIndex === AT || laSo.canNamIndex === BINH))
    return { sao: ['Cự Môn'], mien: [] };
  // HS 2016
  if (co('Thiên Đồng') && co('Kình Dương') && i === NGO) return { sao: ['Thiên Đồng', 'Kình Dương'], mien: ['Kình Dương'] };
  return null;
}

/**
 * Hãm mà nhiều sách khen riêng cho một vài tuổi:
 *  - Thiên Đồng ở Tuất, tuổi Đinh: HS 2018, AB 5369, TĐ 1349, Chìa khóa Tử Vi 189. Hóa Kỵ của năm
 *    Đinh nằm ở Cự Môn, cung Thìn đối diện, nên "gặp Hóa Kỵ" ở đây là bị chiếu, không phải đồng cung;
 *  - Cự Môn ở Thìn Tuất, tuổi Tân, Quý: HS 1286, AB 1981, 2582.
 */
function hopTuoi(laSo: LaSo, i: number, co: (ten: string) => boolean): string | null {
  const can = laSo.canNamIndex;
  if (co('Thiên Đồng') && i === TUAT && can === DINH) return 'Thiên Đồng';
  if (co('Cự Môn') && (i === THIN || i === TUAT) && (can === TAN || can === QUY)) return 'Cự Môn';
  return null;
}

export interface NenGoc {
  /** Phía cung gốc kéo về; null = không chỉnh mức */
  phia: 'vung' | 'yeu' | null;
  /** Cung hỏi vững mà Mệnh yếu: không được lên mức "rõ" (TH 309) */
  khongLenRo: boolean;
  cungHoi: XepCung;
  menh: XepCung;
  /** Chỉ có khi đã sang nửa đời sau và Mệnh không nghiêng về phía nào */
  than: XepCung | null;
  phuc: XepCung;
  /** Hai cung trái nhau nên Phúc Đức quyết */
  phucQuyet: boolean;
  /** Các cung đã tính ở lớp vận hạn nên không xét lại ở đây */
  boQua: readonly number[];
}


const phiaCuaBuc = (b: BucCung): 'vung' | 'yeu' | null => (b === 'thuong' ? null : b);

/**
 * Ghép ba cung theo thứ tự đã duyệt 18/10: cung hỏi → Mệnh (thêm Thân ở nửa đời sau) → Phúc Đức.
 * Cùng phía thì lấy phía đó; một bên không nghiêng thì theo bên kia; trái nhau thì Phúc Đức quyết
 * (TĐ 478, 479), Phúc Đức cũng không nghiêng thì thôi.
 *
 * `boQua`: cung tiểu hạn, đại vận mà lớp vận hạn đã tính sao gốc rồi. Một cung chỉ được kể một
 * lần, nên cung ấy bỏ qua và xét cung kế tiếp (cách đọc vận hạn đã duyệt 18/10/2026).
 */
export function mucNenGoc(laSo: LaSo, cungHoi: number, namXem?: number, boQua: readonly number[] = []): NenGoc {
  const kq = xetLaSo(laSo, { cungHoi, namXem });
  const tuoi = namXem === undefined ? undefined : tuoiAmTaiNam(laSo, namXem);
  const hoi = xepCungGoc(laSo, kq, cungHoi, tuoi);
  const menh = xepCungGoc(laSo, kq, laSo.menhIndex, tuoi);
  const phuc = xepCungGoc(laSo, kq, laSo.cungs.findIndex((c) => c.tenCung === 'Phúc Đức'), tuoi);
  const sauNuaDoi = tuoi !== undefined && tuoi >= TUOI_NUA_SAU;

  const daTinh = (i: number) => boQua.includes(i);
  const pHoi = daTinh(cungHoi) ? null : phiaCuaBuc(hoi.buc);
  // Một cung chỉ được tính một lần, dù giữ hai vai
  let pMenh = menh.chiIndex === cungHoi || daTinh(menh.chiIndex) ? null : phiaCuaBuc(menh.buc);
  let than: XepCung | null = null;
  if (sauNuaDoi && !pMenh && laSo.thanIndex !== cungHoi && laSo.thanIndex !== laSo.menhIndex && !daTinh(laSo.thanIndex)) {
    than = xepCungGoc(laSo, kq, laSo.thanIndex, tuoi);
    pMenh = phiaCuaBuc(than.buc);
  }

  const traiNhau = !!pHoi && !!pMenh && pHoi !== pMenh;
  const phucQuyet = traiNhau && phuc.chiIndex !== cungHoi && !daTinh(phuc.chiIndex) && phiaCuaBuc(phuc.buc) !== null;
  const phia = traiNhau ? (phucQuyet ? phiaCuaBuc(phuc.buc) : null) : (pHoi ?? pMenh);
  return { phia, khongLenRo: pHoi === 'vung' && pMenh === 'yeu', cungHoi: hoi, menh, than, phuc, phucQuyet, boQua };
}
