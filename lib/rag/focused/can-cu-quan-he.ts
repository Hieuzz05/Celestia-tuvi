/**
 * Quan hệ giữa các sao GỐC ở cung đang hỏi, viết thành dữ kiện cho Hỏi Celes (CEL-200 #17).
 *
 * Bộ luật quan hệ (`lib/tuvi/luat-quan-he.ts`) đã quyết mức nặng nhẹ của cung gốc, nhưng model
 * trước đây chỉ thấy từng sao rời: nó viết "Thiên Phủ giữ được của" ngay cả khi Địa Không đang
 * phá Thiên Phủ. Ở đây mã chọn sẵn tối đa một câu "sao nào phá" và một câu "sao nào kìm, gỡ
 * hay dùng được", mỗi câu là một dữ kiện có mã F để câu trả lời dẫn về.
 *
 * Bốn ranh giới:
 * - Chỉ để GIẢI THÍCH. Chiều và mức do lớp hạn và cung gốc đã chốt, khối này không đổi được.
 * - Câu dựng từ sao và cung thật của lá số. Không in chữ của bảng luật, không tên sách.
 * - Luật mới có một nhóm sách chỉ được làm NHẸ đi (kìm, gỡ), không được làm nặng thêm.
 * - Phần tốt chỉ tính là bị phá khi sao bị phá đứng đúng cung đang hỏi (cung trống chính tinh
 *   thì lấy cung đối diện): sao ở cung khác bị phá không phải chuyện người ta đang hỏi.
 */
import type { LaSo } from '@/lib/tuvi/ansao';
import { tuHoaGoc } from '@/lib/tuvi/tu-hoa-han';
import { xetLaSo, type KhopQuanHe } from '@/lib/tuvi/xet-cung';
import { LOP_THEO_LOAI, type DuKienLaSo } from '../boi-canh-la-so';

/** Bật bằng `CELES_LUAN_QUAN_HE=1`: để tắt cho tới khi đo xong bằng model thật. Đọc lúc gọi như các cờ khác */
export const quanHeBat = () => process.env.CELES_LUAN_QUAN_HE === '1';

export interface CauQuanHe {
  /** 'can' = phần tốt kém đi; 'nang' = phần xấu nhẹ đi hoặc dùng được */
  phia: 'nang' | 'can';
  cau: string;
  sao: string[];
  /** Mã luật, chỉ để dò vết và kiểm; không in ra prompt */
  ma: string;
}

export interface VaoQuanHe {
  laSo: LaSo;
  /** Tên cung đang hỏi */
  cung: string;
  chuDe: string;
  /** Tên sao gốc khối kết luận đã nêu: quan hệ chạm vào chúng đáng nói nhất */
  tenNen?: readonly string[];
}

const noi = (ds: string[]) => (ds.length < 2 ? (ds[0] ?? '') : `${ds.slice(0, -1).join(', ')} và ${ds[ds.length - 1]}`);
const chung = (a: string[], b: string[]) => a.some((x) => b.includes(x));

/** Nơi đứng của từng sao gốc; hoá thì kèm sao mang nó */
export function viTriSao(laSo: LaSo) {
  const cungCua = new Map<string, string>();
  for (const c of laSo.cungs) for (const s of c.sao) if (!cungCua.has(s.ten)) cungCua.set(s.ten, c.tenCung);
  const mangHoa = new Map<string, string>();
  for (const h of tuHoaGoc(laSo)) {
    cungCua.set(h.hoa, h.tenCung);
    mangHoa.set(h.hoa, h.sao);
  }
  return { cungCua, mangHoa };
}

type ViTri = ReturnType<typeof viTriSao>;

/** Luật chỉ đúng trong một mảng đời thì chỉ nói khi người ta hỏi đúng mảng đó */
const CHU_DE_CUA_LINH_VUC = { 'suc-khoe': 'suc-khoe', 'tai-loc': 'tai-chinh', 'cong-danh': 'su-nghiep' } as const;

/** Thiên Tướng đứng đối diện Phá Quân ở MỌI lá số: nói ra thì đúng với tất cả, không nói gì về người này */
const LUON_DOI_DIEN: Record<string, string[]> = { TUONG_CHE_LIEM_PHA: ['Phá Quân'] };

const CHINH_TINH = new Set(['Tử Vi', 'Thiên Cơ', 'Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Liêm Trinh', 'Thiên Phủ', 'Thái Âm', 'Tham Lang', 'Cự Môn', 'Thiên Tướng', 'Thiên Lương', 'Thất Sát', 'Phá Quân']);

/**
 * "Kình Dương và Đà La (cung Thiên Di), Thái Âm có Hóa Kỵ gốc (cung Tài Bạch)".
 * Hoá luôn kèm sao mang nó, lớp "gốc" và cung riêng: đó là dạng bộ kiểm hoá (`kiem-lop-han.ts`) đọc được,
 * viết khác đi thì chính câu của máy bị máy chặn.
 */
export function goiSao(ten: string[], vt: ViTri): string {
  const cum: { cung: string; sao: string[]; hoa: boolean }[] = [];
  for (const t of ten) {
    const cung = vt.cungCua.get(t)!;
    const mang = vt.mangHoa.get(t);
    const cu = mang ? undefined : cum.find((c) => !c.hoa && c.cung === cung);
    if (cu) cu.sao.push(t);
    else cum.push({ cung, sao: [mang ? `${mang} có ${t} gốc` : t], hoa: !!mang });
  }
  return noi(cum.map((c) => `${noi(c.sao)} (cung ${c.cung})`));
}

/**
 * Sao tác động mang hoá thì câu phải ngắt vế ngay sau nó (", nhờ đó", ", nên"): bộ kiểm hoá đọc mọi
 * cung trong cùng vế là cung của hoá, không ngắt thì cung của sao chịu tác động bị gán nhầm cho hoá.
 */
function vietCau(k: KhopQuanHe, chu: string[], dich: string[], vt: ViTri): string {
  const X = goiSao(chu, vt);
  const Y = goiSao(dich, vt);
  const xHoa = chu.some((t) => vt.mangHoa.has(t));
  const yHoa = dich.some((t) => vt.mangHoa.has(t));
  const no = dich.length > 1 ? 'chúng' : 'nó';
  if (k.ma === 'NHAT_NGUYET_SUU_MUI_DUNG_KY') return `${Y}, nhờ đó Thái Dương và Thái Âm sáng ra chứ không bị cản.`;
  if (k.loai === 'CHE') {
    const phan = dich.every((t) => CHINH_TINH.has(t)) ? 'phần dữ' : 'sức phá';
    return xHoa ? `${X}, nhờ đó ${phan} của ${Y} bớt đi.` : `${X} kìm bớt ${phan} của ${Y}.`;
  }
  if (k.loai === 'GIAI') return xHoa ? `${X}, nhờ đó phần xấu của ${Y} nhẹ bớt.` : `${X} gỡ bớt phần xấu của ${Y}.`;
  if (k.loai === 'DUNG') {
    const duoi = `thành sức bật${k.doBen === 'khong-ben' ? ', lên nhanh nhưng khó bền' : ''}.`;
    if (xHoa) return `${X}, nhờ đó ${Y} ${duoi}`;
    return yHoa ? `${Y}, còn ${X} biến nó ${duoi}` : `${Y} gặp ${X} thì ${duoi}`;
  }
  if (k.muc === 'lat') return yHoa ? `${X} phá hẳn ${Y}.` : `${Y} gặp đủ ${X} thì nghiêng hẳn sang phần dữ.`;
  const nang = k.muc === 'chan' ? 'bị chặn nhiều' : 'giảm';
  return xHoa ? `${X}, nên phần tốt của ${Y} ${nang}.` : `${X} phá ${Y}, phần tốt của ${no} ${nang}.`;
}

/** Quan hệ đáng nói nhất ở cung đang hỏi: nhiều nhất một câu mỗi phía, câu quan trọng hơn đứng trước */
export function cauQuanHe(v: VaoQuanHe): CauQuanHe[] {
  const cungHoi = v.laSo.cungs.find((c) => c.tenCung === v.cung);
  if (!cungHoi) return [];
  const khop = xetLaSo(v.laSo, { cungHoi: cungHoi.chiIndex }).cung.find((c) => c.chiIndex === cungHoi.chiIndex)?.khop ?? [];
  const vt = viTriSao(v.laSo);
  const oCung = (ten: string) => vt.cungCua.get(ten) === v.cung;
  const chinhTinh = cungHoi.sao.filter((s) => s.loai === 'chinh-tinh').map((s) => s.ten);
  // Cung trống chính tinh mượn sao của cung đối diện
  const doiDien = v.laSo.cungs.find((c) => c.chiIndex === (cungHoi.chiIndex + 6) % 12)?.tenCung;
  const nhuToaThu = (ten: string) => oCung(ten) || (!chinhTinh.length && vt.cungCua.get(ten) === doiDien);

  const ungVien = khop.flatMap((k) => {
    if (k.trangThai !== 'ap' || k.chacChan === 'thap') return [];
    if (k.muc === 'giam-luat' || k.muc === 'thu-hep') return [];
    if (k.linhVuc && !k.linhVuc.some((l) => CHU_DE_CUA_LINH_VUC[l] === v.chuDe)) return [];
    if (k.loai !== 'CHE' && k.loai !== 'GIAI' && k.soNhom < 2) return [];
    const du = k.muc === 'lat' || k.muc === 'chan';
    const gon = (ds: string[]) => (du ? ds : ds.slice(0, 2));
    const coCho = (ds: string[]) => ds.filter((t) => vt.cungCua.has(t)).sort((a, b) => Number(oCung(b)) - Number(oCung(a)));
    const chu = gon(coCho(k.chuDong));
    const caDich = coCho(k.biTacDong).filter((t) => !(LUON_DOI_DIEN[k.ma] ?? []).includes(t));
    // Sao ngay cung đang hỏi chịu tác động thì chỉ kể nó, không kéo thêm sao ở cung khác vào câu
    const taiCho = caDich.filter(nhuToaThu);
    if (k.loai === 'PHA' ? !taiCho.length : !taiCho.length && !chu.some(oCung)) return [];
    const dich = gon(taiCho.length ? taiCho : caDich);
    if (!chu.length || !dich.length) return [];
    const ca = [...chu, ...dich];
    const diem =
      (ca.some((t) => v.tenNen?.some((n) => n.includes(t))) ? 8 : 0) +
      (ca.some((t) => chinhTinh.includes(t)) ? 4 : 0) +
      (chu.some(oCung) ? 2 : 0) +
      (dich.some(oCung) ? 2 : 0) +
      (du ? 1 : 0) +
      0.5 * k.soNhom -
      (k.biGiamBoi || k.bienDoi.includes('giam') ? 2 : 0);
    return [{ k, chu, dich, diem }];
  });
  ungVien.sort((a, b) => b.diem - a.diem);

  const chon = ungVien.slice(0, 1);
  const dau = chon[0];
  if (dau) {
    const ben = (u: (typeof ungVien)[number]) => u.k.loai === 'PHA';
    // Hai câu không được nói ngược nhau về cùng một sao: sao vừa bị phá thì không kể nó đang kìm sao
    // khác, sao đang phá thì không kể nó thành sức bật
    const nguoc = (u: (typeof ungVien)[number]) => {
      const [pha, kia] = ben(u) ? [u, dau] : [dau, u];
      return chung(pha.k.biTacDong, kia.k.chuDong) || (kia.k.loai === 'DUNG' && chung(pha.k.chuDong, kia.k.biTacDong));
    };
    const kia = ungVien.find((u) => ben(u) !== ben(dau) && !nguoc(u));
    if (kia) chon.push(kia);
  }
  return chon.map(({ k, chu, dich }) => ({
    phia: k.loai === 'PHA' ? 'can' : 'nang',
    cau: vietCau(k, chu, dich, vt),
    sao: [...chu, ...dich],
    ma: k.ma,
  }));
}

/** Các câu trên thành dữ kiện đánh mã tiếp theo gói của lượt */
export function duKienQuanHe(v: VaoQuanHe & { tuSo: number }): DuKienLaSo[] {
  return cauQuanHe(v).map((c, i) => ({
    id: `F${String(v.tuSo + i).padStart(3, '0')}`,
    loai: 'quan-he',
    lop: LOP_THEO_LOAI['quan-he'],
    noiDung: c.cau,
    cung: v.cung,
    sao: c.sao,
  }));
}
