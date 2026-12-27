/**
 * Đọc lá số GỐC cho câu hỏi về cả đời (CELES-102, bước e).
 *
 * Hai lối, theo `quang-doc.ts`:
 * - `chieu`: "Số tôi có giữ được tiền không?". Máy chốt thuận hay vướng từ cung được hỏi rồi tới
 *   Mệnh (hỏi chính Mệnh hay hậu vận thì tới Phúc Đức), kèm lý do từng bước. Model chỉ kể lại.
 * - `chan-dung`: "Tính cách tôi thế nào?", "Tôi hợp nghề gì?". Không có chiều để chốt; máy in nét
 *   của chính tinh theo đúng lúc sáng hay hãm, model chọn nét riêng nhất mà nói.
 *
 * Không đọc đại vận, năm, tháng: người ta hỏi con người mình thì không nghe chuyện năm nay.
 */

import type { LaSo } from '@/lib/tuvi/ansao';
import { tuHoaGoc } from '@/lib/tuvi/tu-hoa-han';
import { KHUON, netSaoGoc } from '@/lib/tuvi/quick-read-noi-dung';
import { mucNenGoc, type BucCung, type NenGoc, type XepCung } from '@/lib/tuvi/xep-cung-goc';
import { LOP_THEO_LOAI, type DuKienLaSo } from '../boi-canh-la-so';
import type { HuongNghieng, NghiengVe } from '../nghieng-ve';
import { netCuaSao } from './net-chinh-tinh';
import type { LoiGoc, ViecDoc } from './quang-doc';

/** Kiểu câu của lượt đọc lá số gốc; chữ dặn cho từng kiểu nằm ở `loi-dan-chat.ts` */
export type KieuGoc = 'net' | 'net-co-khong' | 'nghe' | 'nghe-co-khong' | 'nguoi-hop' | 'phan-doi' | 'phan-doi-co-khong';

function kieuCua(loi: LoiGoc, viec: ViecDoc, coKhong: boolean): KieuGoc {
  if (loi === 'chieu') return coKhong ? 'phan-doi-co-khong' : 'phan-doi';
  if (viec.ma === 'nguoi-hop') return 'nguoi-hop';
  const goc = viec.ma === 'nghe' ? 'nghe' : 'net';
  return coKhong ? `${goc}-co-khong` : goc;
}

export interface DocGoc {
  loi: LoiGoc;
  viec: ViecDoc;
  kieu: KieuGoc;
  /** Cung chính của chuyện được hỏi */
  cung: string;
  /** Mọi cung phải có mặt trong gói dữ kiện, cung chính đứng đầu */
  cungDoc: string[];
  khoi: string;
  nghieng: NghiengVe | null;
}

/** [bậc cung hỏi][bậc chỗ dựa]. Đo trên 3.600 cung: rõ 12%, ngang 29%, còn lại là mức vừa. */
const HUONG: Record<BucCung, Record<BucCung, HuongNghieng>> = {
  vung: { vung: 'thuan-ro', thuong: 'thuan-nhe', yeu: 'thuan-nhe' },
  thuong: { vung: 'thuan-nhe', thuong: 'can-bang', yeu: 'can-nhe' },
  yeu: { vung: 'can-nhe', thuong: 'can-nhe', yeu: 'can-ro' },
};

const CHIEU_CLAIM: Record<HuongNghieng, 'thuan' | 'ngang' | 'vuong'> = {
  'thuan-ro': 'thuan',
  'thuan-nhe': 'thuan',
  'can-bang': 'ngang',
  'can-nhe': 'vuong',
  'can-ro': 'vuong',
};

/** Tử vi tổng hợp 300: Mệnh là tiền vận, Thân là hậu vận; nên hỏi hậu vận thì Phúc Đức đỡ, không phải Mệnh */
function choDua(n: NenGoc, hauVan: boolean): XepCung {
  const { cungHoi, menh, than, phuc } = n;
  if ((hauVan || cungHoi.chiIndex === menh.chiIndex) && phuc.chiIndex !== cungHoi.chiIndex) return phuc;
  if (than && cungHoi.buc === 'thuong' && menh.buc === 'thuong') return than;
  return menh;
}

/** "mức thường" trơ trọi không nói được gì; lấy lý do đầu tiên để nói nó thường theo kiểu nào */
function ketNgang(x: XepCung): string {
  const dau = x.ly[0]?.ma;
  if (dau === 'sang' || dau === 'nhat-nguyet-co-khong') return 'phần này vốn tốt nhưng bị bớt, nên chỉ được một phần';
  if (dau === 'ham') return 'phần này vốn khó nhưng có chỗ đỡ, không đến nỗi xấu';
  if (dau === 'lan-lon' || dau === 'nhat-nguyet-tranh-sang') return 'phần này lúc được lúc không';
  return 'phần này không có nét mạnh hẳn, phải nhờ người và hoàn cảnh bên ngoài';
}

function ketLuan(hoi: XepCung, dua: XepCung): string {
  const d = `cung ${dua.tenCung}`;
  if (hoi.buc === 'vung') {
    if (dua.buc === 'vung') return 'phần này vốn tốt rõ';
    return dua.buc === 'yeu'
      ? `phần này vốn tốt, nhưng ${d} không đỡ được nhiều nên không hưởng trọn`
      : 'phần này vốn thuận: được, nhưng không trọn';
  }
  if (hoi.buc === 'yeu') {
    if (dua.buc === 'yeu') return 'phần này vốn khó rõ';
    return dua.buc === 'vung'
      ? `phần này vốn vướng, nhưng ${d} tốt đỡ lại nên vẫn làm được, chỉ tốn sức hơn`
      : 'phần này vốn vướng: làm được nhưng tốn sức hơn';
  }
  if (dua.buc === 'vung') return `phần này không nổi hẳn, nhưng ${d} tốt nên nhìn chung vẫn thuận`;
  if (dua.buc === 'yeu') return `phần này không có nét mạnh hẳn, ${d} lại không đỡ được nhiều, nên nghiêng về vướng`;
  return ketNgang(hoi);
}

const noi = (ds: string[]) => (ds.length < 2 ? (ds[0] ?? '') : `${ds.slice(0, -1).join(', ')} và ${ds[ds.length - 1]}`);

/** Nơi đứng của từng sao gốc; hoá thì kèm sao mang nó */
function viTriSao(laSo: LaSo) {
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

/**
 * "Kình Dương và Đà La (cung Thiên Di), Thái Âm có Hóa Kỵ gốc (cung Tài Bạch)".
 * Hoá luôn kèm sao mang nó, lớp "gốc" và cung riêng: đó là dạng bộ kiểm hoá (`kiem-lop-han.ts`) đọc được,
 * viết khác đi thì chính câu của máy bị máy chặn.
 */
function goiSao(ten: string[], vt: ViTri): string {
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

/** Sao kèm cung và hoá theo đúng dạng bộ kiểm đọc được; Tuần, Triệt không có "vị trí" thì gọi tên trơn */
function goi(sao: string[], vt: ViTri): string {
  const co = sao.filter((t) => vt.cungCua.has(t));
  return [...(co.length ? [goiSao(co, vt)] : []), ...sao.filter((t) => !vt.cungCua.has(t))].join(' và ');
}

function lyDo(laSo: LaSo, x: XepCung, vt: ViTri): string[] {
  const c = laSo.cungs[x.chiIndex];
  const tenKhong = [c.coTuan && 'Tuần', c.coTriet && 'Triệt'].filter(Boolean).join(' và ') || 'Tuần Triệt';
  const ten = (s: string[]) => s.join(' và ');
  return x.ly.map(({ ma, sao }) => {
    switch (ma) {
      case 'sang':
        return `${ten(sao)} ở chỗ sáng nên phần này vốn tốt`;
      case 'ham':
        return `${ten(sao)} ở chỗ hãm nên phần này vốn khó`;
      case 'lan-lon':
        return `${ten(sao)} đứng cùng nhau mà không sáng đều, nên lúc được lúc không`;
      case 'bi-pha':
        return `${goi(sao, vt)} làm hại, nên phần tốt bị bớt`;
      case 'duoc-cuu':
        return `có ${goi(sao, vt)} đỡ, nên bớt xấu`;
      case 'tuan-triet-bot':
        return `${tenKhong} che bớt ${ten(sao)}, nên phần tốt không trọn`;
      case 'tuan-triet-go':
        return `${tenKhong} gỡ bớt cho ${ten(sao)}, nên đỡ xấu`;
      case 'nhat-nguyet-co-khong':
        return `Thái Dương và Thái Âm ở cùng một cung, có ${tenKhong} đứng đó nên lại thành tốt`;
      case 'nhat-nguyet-tranh-sang':
        return 'Thái Dương và Thái Âm ở cùng một cung nên tranh sáng nhau, lúc được lúc không';
      case 'vo-cach-phu-the':
        return `${ten(sao)} là sao mạnh tính, đứng ở cung hôn nhân thì hai người dễ va nhau`;
      case 'pha-quan-thieu-do':
        return 'Phá Quân ở chỗ sáng nhưng thiếu sao đỡ đi cùng, nên được mà không bền';
      case 'ham-nhe':
        return `${ten(sao)} hãm ở chỗ này nhưng không đến nỗi xấu`;
      case 'phan-cach':
        return 'sao hãm ở đây lại hợp riêng với tuổi này, nên chỗ xấu ấy lại dùng được';
      case 'trong-nhieu-khong':
        return `cung này không có chính tinh, nhưng có ${ten(sao)} cùng về nên lại thành tốt`;
      case 'trong-nhat-nguyet':
        return 'cung này không có chính tinh, được Thái Dương và Thái Âm sáng chiếu vào nên tốt';
      case 'trong-bi-can':
        return `cung này không có chính tinh, phải nhờ ${goi(sao, vt)} chiếu tới mà chỗ nhờ ấy lại bị cản`;
      case 'trong-thuong':
        return `cung này không có chính tinh, phải nhờ ${goi(sao, vt)} chiếu tới, nên không có nét mạnh hẳn`;
      case 'tat-ach-duoc-chan':
        return `${ten(sao)} đứng ở đây chặn bớt bệnh và tai nạn`;
      case 'hung-toa-thu':
        return `${goi(sao, vt)} đóng ngay cung này mà không có sao nào kìm lại, nên phần này kém hẳn đi`;
    }
  });
}

const CUNG_THAN = (laSo: LaSo) => laSo.cungs[laSo.thanIndex].tenCung;

export function docLaGoc(v: { laSo: LaSo; loi: LoiGoc; viec: ViecDoc; namXem: number; coKhong: boolean }): DocGoc {
  const { laSo, loi, viec, coKhong } = v;
  const cungDoc = [...new Set(viec.cung.map((c) => (c === 'than' ? CUNG_THAN(laSo) : c)))];
  const cung = cungDoc[0];
  const goc = { loi, viec, kieu: kieuCua(loi, viec, coKhong), cung, cungDoc };
  if (loi === 'chan-dung')
    return {
      ...goc,
      khoi: [
        'CÂU HỎI VỀ CẢ ĐỜI (đọc lá số gốc; không có chiều thuận hay vướng để chốt)',
        `Đang đọc: ${viec.ten} (${cungDoc.map((c) => `cung ${c}`).join(', ')}).`,
        'Nét của chính lá số này nằm ở phần NÉT NGƯỜI trong dữ kiện: trả lời bằng các nét đó, kể cả nét khó.',
        'Đây là nét của cả đời, không gắn vào năm nay, tháng này hay mười năm này.',
      ].join('\n'),
      nghieng: null,
    };

  const chi = laSo.cungs.findIndex((c) => c.tenCung === cung);
  const nen = mucNenGoc(laSo, chi, v.namXem);
  const hauVan = viec.ma === 'hau-van';
  const dua = choDua(nen, hauVan);
  const huong = HUONG[nen.cungHoi.buc][dua.buc];
  const vt = viTriSao(laSo);
  const noiCung = hauVan ? `cung Thân đóng ở cung ${cung}` : `cung ${cung}`;
  return {
    ...goc,
    // Chỗ dựa cũng phải có dữ kiện sao, không thì lý do nêu ra không có căn cứ
    cungDoc: [...new Set([...cungDoc, dua.tenCung])],
    khoi: [
      'KẾT LUẬN ĐÃ CHỐT (đã cân xong, giữ nguyên, không cân lại)',
      `Đang đọc: ${viec.ten} trong cả lá số gốc (${noiCung}).`,
      `Kết luận: ${ketLuan(nen.cungHoi, dua)}.`,
      `Vì sao, xét theo thứ tự:\n${lyDo(laSo, nen.cungHoi, vt)
        .map((l) => `- ${l}.`)
        .join('\n')}`,
      `Chỗ đỡ chung (${dua === nen.than ? `cung Thân, đóng ở cung ${dua.tenCung}` : `cung ${dua.tenCung}`}): ${lyDo(laSo, dua, vt).join('; ')}.`,
      'Đây là nét của cả đời, không gắn vào năm nay, tháng này hay mười năm này.',
      `"direction" của claims[0] là "${CHIEU_CLAIM[huong]}".`,
    ].join('\n'),
    nghieng: {
      huong,
      cap: 'giai-doan',
      cung,
      phanDoi: viec.ten,
      cham: { daiVan: false, nam: false, thang: false },
      namXem: v.namXem,
      dauMoc: [],
      cachCuc: [],
      canNang: { do: 0, can: 0 },
      lopHan: { nen: [], nhanManh: false, goc: nen, lyMuc: [], hanVaoDay: [] },
    },
  };
}

/** Phụ tinh ở Mệnh có nét người rõ; các sao còn lại nói về việc nhiều hơn nói về người */
const PHU_TINH_NET = [
  'Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Văn Xương', 'Văn Khúc', 'Thiên Khôi', 'Thiên Việt',
  'Tả Phụ', 'Hữu Bật', 'Lộc Tồn', 'Thiên Mã', 'Đào Hoa', 'Thiên Hình', 'Thiên Riêu', 'Cô Thần', 'Quả Tú',
];
const TOI_DA_PHU_TINH = 4;
const CHO = { M: 'chỗ sáng', V: 'chỗ sáng', D: 'chỗ sáng', L: 'chỗ khá', B: 'chỗ trung bình', H: 'chỗ hãm' } as const;

/** Nét theo sao của các cung được đọc, thành dữ kiện đánh mã để model dẫn được */
export function duKienNetGoc(v: { laSo: LaSo; doc: DocGoc; tuSo: number }): DuKienLaSo[] {
  const { laSo, doc } = v;
  if (doc.loi !== 'chan-dung') return [];
  const chinhTinh = (k: number) => laSo.cungs[k].sao.filter((s) => s.loai === 'chinh-tinh');
  const ra: Pick<DuKienLaSo, 'noiDung' | 'cung' | 'sao'>[] = [];
  for (const cung of doc.cungDoc) {
    const i = laSo.cungs.findIndex((c) => c.tenCung === cung);
    const trong = !chinhTinh(i).length;
    const noi = trong ? (i + 6) % 12 : i;
    const c = laSo.cungs[noi];
    const biPha = c.coTuan || c.coTriet || c.sao.some((s) => s.ten === 'Địa Không' || s.ten === 'Địa Kiếp');
    for (const s of chinhTinh(noi)) {
      const n = netCuaSao(s.ten, s.doSang ?? undefined, biPha);
      if (!n) continue;
      const cho = s.doSang ? `, ${CHO[s.doSang]}` : '';
      const dau = trong
        ? `Cung ${cung} không có chính tinh; ${s.ten} (cung ${c.tenCung}${cho}) chiếu vào, nên nét này có mà không đậm`
        : `${s.ten} (cung ${cung}${cho})`;
      const kho = n.kho ? ` Nét khó: ${n.kho}.` : '';
      const viec = `Việc hợp: ${n.viec}${n.viecCham ? ', nhưng sao ở chỗ hãm nên lên chậm và vất hơn' : ''}.`;
      let noiDung = `${dau}: ${n.net}.${kho}`;
      if (doc.viec.ma === 'nghe') noiDung = cung === 'Quan Lộc' ? `${dau}. ${viec} Nét khi làm việc: ${n.net}.${kho}` : `${noiDung} ${viec}`;
      if (doc.viec.ma === 'nguoi-hop' && cung === 'Phu Thê') noiDung = `${dau}. Kiểu người hợp: ${n.net}.${n.kho ? ` Nét khó của họ: ${n.kho}.` : ''}`;
      ra.push({ noiDung, cung: trong ? c.tenCung : cung, sao: [s.ten] });
    }
    if (cung !== 'Mệnh' || doc.viec.ma !== 'net') continue;
    const phu = PHU_TINH_NET.filter((t) => laSo.cungs[i].sao.some((s) => s.ten === t)).slice(0, TOI_DA_PHU_TINH);
    for (const t of phu) {
      const net = netSaoGoc(KHUON.vi, t);
      if (net) ra.push({ noiDung: `${t} (cung Mệnh): ${net.replace(/ — /g, ', ')}.`, cung, sao: [t] });
    }
  }
  return ra.map((x, k) => ({
    id: `F${String(v.tuSo + k).padStart(3, '0')}`,
    loai: 'net-goc',
    lop: LOP_THEO_LOAI['net-goc'],
    ...x,
  }));
}
