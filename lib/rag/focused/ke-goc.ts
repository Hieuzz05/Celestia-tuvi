/**
 * Đề kể cho câu hỏi về cả đời: giàu nghèo, tính nết, con cái, nhà cửa… (CELES-120).
 *
 * `la-goc.ts` đọc lá số và chốt chiều; ở đây chiều ấy thành một câu nói ra miệng được, rồi tới
 * sao nào ở cung nào nên mới nói vậy. Mọi câu Celes nhìn thấy đều là câu nói thường: model nhỏ
 * chép lại chữ mình đưa vào, đưa nhãn của máy là nhãn ấy nằm luôn trong câu trả lời.
 */
import type { LaSo } from '@/lib/tuvi/ansao';
import { SAO_KEM, SAO_O_CUNG, type MatGoc, type MatPhu } from '@/lib/tuvi/nghia-sao-goc';
import { chuyenCua, CUNG_CUA_NHOM, type NhomChuyen } from '@/lib/tuvi/nghia-sao-hoa';
import { tuHoaGoc } from '@/lib/tuvi/tu-hoa-han';
import type { HuongNghieng } from '../nghieng-ve';
import type { VaiNguoi } from './doi-tuong';
import type { MauKe } from './giong-ke-han';
import { MAU_KE_GOC } from './giong-ke-goc';
import type { ChuyenKe, DauVaoKeHan, DeKeHan } from './ke-han';
import { nhomCuaCau } from './ke-han';
import type { DocGoc } from './la-goc';
import { netCuaSao } from './net-chinh-tinh';

export type ChuyenGoc =
  | Exclude<NhomChuyen, 'minh' | 'tien'>
  | 'giau' | 'giu-tien' | 'dau-tu' | 'kinh-doanh' | 'thua-ke' | 'hau-van' | 'ca-doi' | 'quy-nhan' | 'thi-phi' | 'dong-nghiep' | 'may-doi';

const BAC: HuongNghieng[] = ['thuan-ro', 'thuan-nhe', 'can-bang', 'can-nhe', 'can-ro'];

/** Câu trả lời đầu tiên, từ tốt nhất tới khó nhất. Hợp với cả hai cách hỏi ("có giàu không", "có nghèo không") */
export const TRA_LOI_GOC: Record<ChuyenGoc, [string, string, string, string, string]> = {
  giau: [
    'Số bạn khá giả, sống bằng tiền mình làm ra mà vẫn dư.',
    'Số bạn không nghèo, đủ tiêu và có để dành, nhưng giàu lớn thì phải lâu.',
    'Bạn đủ ăn đủ tiêu, chưa tới mức giàu.',
    'Tiền với bạn không dễ: làm ra được nhưng khó dư.',
    'Chuyện tiền của bạn vất vả, kiếm được đồng nào cũng mất công, mà giữ lại được thì ít.',
  ],
  'giu-tien': [
    'Bạn giữ được tiền, làm ra bao nhiêu cũng để lại được một phần.',
    'Bạn giữ tiền khá, chỉ thỉnh thoảng mới buông tay.',
    'Tiền của bạn giữ được một nửa: tháng dư, tháng lại tiêu hết.',
    'Bạn kiếm được nhưng khó giữ, tiền hay đi vì những chuyện ngoài dự tính.',
    'Giữ tiền là chỗ bạn kém nhất, có bao nhiêu cũng dễ hết bấy nhiêu.',
  ],
  'dau-tu': [
    'Bạn hợp bỏ tiền làm ăn, tính kỹ thì thường có lãi.',
    'Bạn đầu tư được, miễn là đi chậm và không dồn hết tiền vào một chỗ.',
    'Bạn đầu tư thì có lần lãi có lần lỗ, đừng coi đó là nguồn sống chính.',
    'Bạn không hợp đầu tư lớn, lãi thì ít mà lỗ một lần là nhớ lâu.',
    'Bạn không hợp đầu tư hay chơi may rủi, tiền bỏ ra khó về đủ.',
  ],
  'kinh-doanh': [
    'Bạn hợp làm ăn riêng, càng làm lâu càng lớn.',
    'Bạn làm ăn riêng được, nhưng nên bắt đầu nhỏ.',
    'Bạn làm riêng được mà làm thuê cũng được, làm riêng thì phải chịu nổi những tháng ế.',
    'Bạn làm ăn riêng thì vất vả, có một việc ổn định sẽ nhẹ đầu hơn.',
    'Bạn không hợp làm ăn riêng, có một việc ổn định thì hơn.',
  ],
  'thua-ke': [
    'Bạn có phần của ông bà cha mẹ để lại.',
    'Bạn được hưởng một ít của cha mẹ, không nhiều nhưng có.',
    'Bạn có thể được cha mẹ để lại một phần, nhưng đừng tính trước vào đó.',
    'Bạn ít nhờ được của cha mẹ để lại, nhà cửa phần lớn phải tự mua.',
    'Bạn khó trông vào của để lại, có gì cũng là tự tay làm ra.',
  ],
  'hau-van': [
    'Về già bạn được thong thả, không phải lo cái ăn cái ở.',
    'Về già bạn sống ổn, nhẹ hơn lúc trẻ.',
    'Về già bạn có lúc thong thả, có lúc vẫn phải lo, không hẳn sướng mà cũng không khổ.',
    'Về già bạn vẫn còn phải lo toan, chưa được nghỉ sớm như bạn muốn.',
    'Tuổi già của bạn vất vả hơn người khác, nên phải lo để dành từ sớm.',
  ],
  'ca-doi': [
    'Số bạn tốt: muốn gì thì thường làm được, lúc ngã cũng đứng dậy nhanh.',
    'Số bạn khá, được nhiều hơn mất, chỉ là phải tự làm lấy.',
    'Số bạn có được có mất, không sướng hẳn cũng không khổ hẳn.',
    'Số bạn phải đi qua nhiều vất vả rồi mới được thảnh thơi.',
    'Số bạn vất vả, nhiều việc phải làm lại hơn một lần mới xong.',
  ],
  'quy-nhan': [
    'Bạn có quý nhân, lúc khó thường có người đứng ra giúp.',
    'Bạn có người giúp, chỉ là phải mở lời trước.',
    'Bạn có lúc được giúp, có lúc phải tự lo một mình.',
    'Quý nhân của bạn ít, việc lớn thường phải tự làm.',
    'Bạn khó trông vào người khác, việc của mình thì tự mình lo là chắc.',
  ],
  'thi-phi': [
    'Bạn ít dính chuyện thị phi, người ta có nói cũng qua nhanh.',
    'Thỉnh thoảng bạn bị nói này nói kia, nhưng ít khi thành chuyện lớn.',
    'Bạn có lúc bị hiểu lầm, có lúc lại được người khác lên tiếng giúp.',
    'Bạn dễ bị nói sau lưng, nhất là ở chỗ đông người.',
    'Thị phi theo bạn khá nhiều, một câu nói thẳng cũng có thể bị kể lại thành chuyện khác.',
  ],
  'dong-nghiep': [
    'Đồng nghiệp quý bạn, lúc bận vẫn có người làm đỡ.',
    'Bạn làm chung với đồng nghiệp được, chỉ vài người là khó hợp.',
    'Đồng nghiệp của bạn có người thật lòng, có người chỉ tới lúc cần nhờ.',
    'Bạn hay phải làm hộ đồng nghiệp mà ít được nhớ tới.',
    'Bạn khó hợp với đồng nghiệp, làm chung lâu là dễ có chuyện.',
  ],
  viec: [
    'Bạn có số làm việc lớn, càng làm lâu càng có vị trí.',
    'Công việc của bạn đi lên đều, dù không nhanh.',
    'Công việc của bạn lúc thuận lúc không, được việc này lại kẹt việc khác.',
    'Công việc của bạn hay trắc trở, phải đổi vài lần mới hợp.',
    'Bạn lận đận chuyện công việc, làm nhiều mà ít khi được ghi nhận đúng.',
  ],
  hoc: [
    'Bạn sáng dạ, chịu ngồi xuống học là có kết quả.',
    'Bạn học được, thi cử thường qua nếu chuẩn bị đủ.',
    'Chuyện học của bạn lúc được lúc không, môn thích thì giỏi, môn không thích thì bỏ.',
    'Bạn học khá vất vả, hay phải học lâu hơn người khác mới xong.',
    'Chuyện học hành của bạn hay dở dang, muốn xong thì phải cố hơn người khác.',
  ],
  tinh: [
    'Hôn nhân của bạn tốt, hai người hợp nhau và đỡ được nhau.',
    'Hôn nhân của bạn êm ấm, có cãi thì cũng làm lành được.',
    'Vợ chồng bạn có lúc rất hợp, có lúc nói mãi không hiểu nhau.',
    'Chuyện vợ chồng của bạn không dễ, hay cãi nhau vì những việc lặp đi lặp lại.',
    'Hôn nhân là chỗ bạn vất vả, cưới muộn thì bền hơn cưới sớm, và cần cả hai người cùng chịu nhường.',
  ],
  // Lá số không đếm được số lần cưới: chỉ nói cuộc hôn nhân này dễ bền hay dễ trục trặc
  'may-doi': [
    'Lá số của bạn nghiêng về một cuộc hôn nhân bền, vợ chồng hợp nhau và đỡ được nhau.',
    'Lá số của bạn nghiêng về chỉ một lần cưới, có cãi thì cũng làm lành được.',
    'Lá số không đếm được mấy đời, chỉ thấy vợ chồng bạn có lúc rất hợp, có lúc nói mãi không hiểu nhau.',
    'Lá số không đếm được mấy đời, chỉ thấy chuyện vợ chồng của bạn không dễ, hay cãi nhau vì những việc lặp lại.',
    'Lá số không đếm được mấy đời, chỉ thấy hôn nhân là chỗ bạn vất vả, cưới muộn thì bền hơn cưới sớm.',
  ],
  duyen: [
    'Duyên của bạn tốt, gặp được người hợp và đi được lâu.',
    'Bạn có duyên, chỉ là cần thời gian mới gặp đúng người.',
    'Tình duyên của bạn có người tới có người đi, gặp nhiều mà ít người ở lại.',
    'Tình duyên của bạn đến muộn, yêu sớm thì dễ dở dang.',
    'Tình duyên của bạn lận đận, hay gặp người không hợp trước rồi mới gặp người hợp.',
  ],
  nha: [
    'Bạn có số có nhà đất, mua được mà giữ cũng được.',
    'Bạn có nhà của mình, chỉ là không sớm.',
    'Chuyện nhà cửa của bạn có được có mất, dễ phải đổi chỗ ở một vài lần.',
    'Chuyện nhà cửa của bạn chậm, phải để dành lâu mới có.',
    'Nhà đất là chuyện bạn phải vất vả, mua được rồi cũng khó giữ.',
  ],
  khoe: [
    'Sức khoẻ của bạn tốt, ít khi ốm nặng.',
    'Bạn khá khoẻ, có ốm cũng mau khỏi.',
    'Sức khoẻ của bạn bình thường, hay ốm vặt chứ ít chuyện lớn.',
    'Người bạn không khoẻ lắm, hay ốm vặt, mệt thì lâu lại sức.',
    'Sức khoẻ là chỗ bạn phải giữ kỹ, thấy mệt kéo dài thì đi khám sớm.',
  ],
  chaMe: [
    'Bạn được nhờ cha mẹ, trong nhà cũng gần gũi nhau.',
    'Cha mẹ lo được cho bạn, dù có lúc không hiểu ý nhau.',
    'Bạn với cha mẹ thương nhau nhưng hay khác ý.',
    'Bạn ít nhờ được cha mẹ, chuyện lớn thường phải tự lo.',
    'Bạn với cha mẹ khó gần, xa nhau rồi lại dễ thương nhau hơn.',
  ],
  sep: [
    'Bạn hay gặp cấp trên tốt, họ thấy việc bạn làm và chịu nâng đỡ.',
    'Cấp trên của bạn phần nhiều là người dễ làm việc cùng.',
    'Bạn gặp cả sếp tốt lẫn sếp khó, tuỳ từng nơi làm.',
    'Bạn hay gặp cấp trên khó tính, làm xong rồi vẫn bị hỏi lại.',
    'Bạn không hợp làm dưới quyền người khác, hay phải đổi chỗ vì cấp trên.',
  ],
  con: [
    'Con cái bạn nên người và có hiếu.',
    'Con bạn ngoan và biết thương cha mẹ, dù có lúc cãi lời.',
    'Con bạn có lúc gần có lúc xa, thương cha mẹ nhưng thích tự quyết.',
    'Con cái làm bạn phải lo nhiều, nói ít khi nghe ngay.',
    'Chuyện con cái làm bạn vất vả, có con muộn một chút thì đỡ hơn.',
  ],
  hun: [
    'Bạn làm chung với người khác được, có người góp sức thì càng khá.',
    'Bạn hùn vốn được, miễn là chọn kỹ người và ghi rõ phần ai nấy giữ.',
    'Bạn hùn vốn thì lúc được lúc mất, tuỳ người làm cùng.',
    'Bạn hùn vốn dễ thiệt, hay phải gánh phần của người khác.',
    'Bạn không hợp làm ăn chung, hùn vốn là dễ mất cả tiền lẫn bạn.',
  ],
  ban: [
    'Bạn có nhiều bạn tốt, lúc cần là có người tới.',
    'Bạn bè của bạn phần nhiều đáng tin, chỉ có vài người nên giữ khoảng cách.',
    'Bạn bè của bạn có người tốt có người lợi dụng, phải lâu mới biết ai là ai.',
    'Bạn hay thiệt vì bạn bè, giúp người ta nhiều hơn được giúp lại.',
    'Bạn bè hay làm bạn thất vọng, tin nhanh là dễ thiệt.',
  ],
  anhEm: [
    'Anh chị em bạn thương nhau, lúc khó có người đỡ.',
    'Anh chị em bạn khá thân, dù mỗi người một tính.',
    'Anh chị em bạn mỗi người một nơi một việc, thương nhau nhưng ít nói ra.',
    'Anh chị em bạn hay khác ý, khó nhờ nhau chuyện lớn.',
    'Bạn với anh chị em dễ mất lòng nhau, nhất là khi dính tới tiền.',
  ],
  di: [
    'Bạn hợp đi xa, ra ngoài thì khá hơn ở nhà.',
    'Bạn đi xa được, có người giúp, chỉ lúc đầu là lạ nước lạ cái.',
    'Đi xa thì bạn có cái được có cái mất, không hẳn hơn ở nhà.',
    'Bạn đi xa sẽ vất vả hơn bạn nghĩ, nhất là quãng đầu.',
    'Bạn không hợp đi xa lâu, ở gần nhà thì dễ sống hơn.',
  ],
  long: [
    'Bạn là người có phúc, gặp chuyện khó rồi cũng qua.',
    'Bạn có phúc, trong đời vui nhiều hơn buồn.',
    'Phúc phần của bạn vừa phải, có lúc nhẹ đầu, có lúc lại lo.',
    'Bạn hay lo nghĩ, có chuyện vui rồi vẫn khó vui trọn.',
    'Đầu óc bạn ít được nghỉ, phúc phải tự mình vun thì mới có.',
  ],
};

const CHUYEN_CUA_VIEC: Record<string, ChuyenGoc> = {
  'the-trang': 'khoe', 'giu-tien': 'giu-tien', giau: 'giau', 'hau-van': 'hau-van', 'ca-doi': 'ca-doi',
  'dau-tu': 'dau-tu', 'thua-lo': 'giu-tien', 'vay-no': 'giu-tien', 'kinh-doanh': 'kinh-doanh', 'thua-ke': 'thua-ke', 'quy-nhan': 'quy-nhan',
  'may-doi': 'may-doi', 'thi-phi': 'thi-phi', 'tieu-nhan': 'thi-phi', 'kien-tung': 'thi-phi', 'dong-nghiep': 'dong-nghiep', 'khach-hang': 'viec', 'danh-tieng': 'viec',
};

const NHOM_CUA_CHUYEN: Partial<Record<ChuyenGoc, NhomChuyen>> = {
  giau: 'tien', 'giu-tien': 'tien', 'dau-tu': 'tien', 'kinh-doanh': 'viec', 'thua-ke': 'nha', 'hau-van': 'long', 'ca-doi': 'minh',
  'quy-nhan': 'minh', 'thi-phi': 'ban', 'dong-nghiep': 'ban', 'may-doi': 'tinh',
};

const MAT_CUA_CUNG: Record<string, MatGoc> = { 'Tài Bạch': 'tien', 'Điền Trạch': 'nha', 'Tật Ách': 'khoe', 'Thiên Di': 'di', 'Phúc Đức': 'phuc' };
const PHU_CUA_CUNG: Record<string, MatPhu> = {
  'Tài Bạch': 'tien', 'Điền Trạch': 'nha', 'Quan Lộc': 'viec', 'Tật Ách': 'khoe', 'Phu Thê': 'nguoi', 'Phụ Mẫu': 'nguoi', 'Tử Tức': 'nguoi', 'Nô Bộc': 'nguoi', 'Huynh Đệ': 'nguoi',
};
const NGUOI_CUA_CUNG: Record<string, string> = {
  'Phu Thê': 'người bạn đời thường', 'Phụ Mẫu': 'cha mẹ bạn thường', 'Tử Tức': 'con bạn thường', 'Nô Bộc': 'bạn bè đồng nghiệp hay gặp là người',
  'Huynh Đệ': 'anh chị em bạn thường',
};
const THAN_CU: Record<string, string> = {
  Mệnh: 'nên nửa đời sau vẫn là bạn tự quyết, tự chịu', 'Phúc Đức': 'nên nửa đời sau gắn nhiều với gia đình, họ hàng', 'Quan Lộc': 'nên nửa đời sau vẫn gắn với công việc',
  'Thiên Di': 'nên nửa đời sau đi lại, giao thiệp bên ngoài nhiều', 'Tài Bạch': 'nên nửa đời sau quay quanh chuyện tiền', 'Phu Thê': 'nên nửa đời sau dựa nhiều vào người bạn đời',
};

type LyCua = { ma: string; sao: string[] }[];

interface SaoDoc {
  ten: string;
  doSang?: string;
  /** Cung đối phải mượn sao; null là sao nằm ngay tại cung */
  muon: string | null;
}

const cungTheoTen = (laSo: LaSo, ten: string) => laSo.cungs.find((c) => c.tenCung === ten);

function saoChinh(laSo: LaSo, ten: string): SaoDoc[] {
  const cung = cungTheoTen(laSo, ten);
  const lay = (c: typeof cung, muon: string | null): SaoDoc[] =>
    (c?.sao ?? []).filter((s) => netCuaSao(s.ten)).map((s) => ({ ten: s.ten, doSang: s.doSang ?? undefined, muon }));
  const o = lay(cung, null);
  if (o.length || !cung) return o.slice(0, 2);
  const doi = laSo.cungs.find((c) => c.chiIndex === (cung.chiIndex + 6) % 12);
  return lay(doi, doi?.tenCung ?? null).slice(0, 1);
}

const laHam = (s: SaoDoc, biPha: boolean) =>
  s.doSang === 'H' || (s.ten === 'Tử Vi' && (s.doSang === 'B' || biPha)) || (s.ten === 'Thiên Phủ' && biPha);

/** Sao ấy ở cung ấy thì sao, thành nửa câu nối được sau dấu hai chấm hoặc chữ "nên" */
function nghiaTaiCung(s: SaoDoc, cung: string, biPha: boolean): string {
  const mat = MAT_CUA_CUNG[cung];
  if (mat) {
    const o = SAO_O_CUNG[mat][s.ten];
    return `: ${((laHam(s, biPha) && o.ham) || o.sang).cau}`;
  }
  const n = netCuaSao(s.ten, s.doSang, biPha)!;
  if (cung === 'Quan Lộc') return `, hợp ${n.viec}${n.viecCham ? ', nhưng lên chậm' : ''}`;
  const ai = NGUOI_CUA_CUNG[cung];
  return ai ? `, nên ${ai} ${n.net}` : `: ${n.net}`;
}

export function cauSaoChinh(laSo: LaSo, cung: string, biPha: boolean): string[] {
  const sao = saoChinh(laSo, cung);
  return sao.map((s, i) => {
    const nghia = nghiaTaiCung(s, cung, biPha);
    if (s.muon) return `Cung ${cung} của bạn không có sao chính, phải nhờ ${s.ten} ở cung ${s.muon} đối diện${nghia}.`;
    return i ? `Cùng ở đó còn có ${s.ten}${nghia}.` : `Cung ${cung} của bạn có ${s.ten}${nghia}.`;
  });
}

/** Sao phụ nằm tại cung nói trước, sao chiếu nói sau; mỗi phía lấy một câu */
export function cauSaoKem(laSo: LaSo, cung: string, ly: LyCua): { tot: boolean; cau: string }[] {
  const tai = new Set((cungTheoTen(laSo, cung)?.sao ?? []).map((s) => s.ten));
  const chieu = new Set(ly.filter((l) => l.ma === 'bi-pha' || l.ma === 'duoc-cuu').flatMap((l) => l.sao));
  const mat = PHU_CUA_CUNG[cung] ?? 'chung';
  return [false, true].flatMap((tot) => {
    const cap = SAO_KEM.filter((k) => k.tot === tot);
    for (const [noi, tap] of [['tai', tai], ['chieu', chieu]] as const)
      for (const k of cap) {
        const co = k.sao.filter((s) => tap.has(s));
        if (co.length) return [{ tot, cau: `${co.join(' và ')} ${noi === 'tai' ? 'ở cùng cung' : 'chiếu vào'}: ${k.cau[mat]}.` }];
      }
    return [];
  });
}

function cauTuanTriet(laSo: LaSo, cung: string, ly: LyCua): string[] {
  const c = cungTheoTen(laSo, cung);
  const ten = [c?.coTuan && 'Tuần', c?.coTriet && 'Triệt'].filter(Boolean).join(' và ');
  if (!ten) return [];
  return ly.flatMap((l) => {
    if (l.ma === 'tuan-triet-bot') return [`Cung ${cung} lại có ${ten}, nên điều tốt đến chậm và không đủ.`];
    if (l.ma === 'tuan-triet-go') return [`Cung ${cung} có ${ten}, nên điều khó cũng bớt đi một phần.`];
    return [];
  });
}

function keHoaGoc(laSo: LaSo, cung: string, nhom: NhomChuyen): ChuyenKe[] {
  return tuHoaGoc(laSo).filter((h) => h.tenCung === cung).flatMap((h) => {
    const chuyen = chuyenCua(h.sao, h.hoa, nhom);
    return chuyen
      ? [{ sao: h.sao, hoa: h.hoa, lop: 'goc' as const, nhom, cau: `${h.sao} mang ${h.hoa} ngay từ lúc sinh, nằm ở cung ${cung}: chuyện hay gặp là ${chuyen}.` }]
      : [];
  });
}

export function chuyenCuaDoc(doc: DocGoc, cauHoi: string, vai: VaiNguoi | null, maViec?: string): ChuyenGoc | null {
  const viec = doc.viec.linhVuc ?? maViec;
  const ma = doc.viec.ma === 'phan-doi' ? viec : doc.viec.ma;
  if (ma === 'tai-nan') return null;
  if (!vai && ma && CHUYEN_CUA_VIEC[ma]) return CHUYEN_CUA_VIEC[ma];
  const nhom = doc.viec.ma === 'cung'
    ? (Object.keys(CUNG_CUA_NHOM) as NhomChuyen[]).find((n) => CUNG_CUA_NHOM[n] === doc.cung) ?? null
    : nhomCuaCau({ cauHoi, maViec: viec, vai, chuDe: doc.viec.chuDe ?? 'tong-quan' });
  return nhom === 'tien' ? 'giau' : nhom === 'minh' ? 'ca-doi' : nhom;
}

/** "Sao mình hay bị lừa?": hỏi vì sao một chuyện không vui cứ lặp lại, câu trả lời nằm ở chỗ yếu của nét người */
const HOI_SAO_HAY = /(?<![\p{L}])(?:vì sao|tại sao|sao) .{0,12}(?:hay|cứ|toàn|luôn|dễ) /iu;
/** Hỏi thẳng "cần chú ý gì": chỗ phải để ý đứng ngay sau câu trả lời, không để cuối */
const HOI_CHU_Y = /chú ý|để ý|lưu ý|cẩn thận|đề phòng|coi chừng|kiêng/iu;
const HOI_NGUOI_AY = /người (?:như )?(?:thế nào|ra sao|kiểu gì)|tính (?:tình |cách |nết )/iu;
const HOI_CHO_YEU = /(?<![\p{L}])(?:yếu|dở|kém|nhược điểm|tật xấu|khuyết điểm|tệ nhất|cần sửa|nên sửa)(?![\p{L}])/iu;

/**
 * Hỏi chọn giữa đứng đầu và làm chuyên môn: xem sao ở Mệnh. Nhóm Tử Phủ Vũ Tướng, Sát Phá Tham chủ động và muốn
 * dẫn dắt; nhóm Cơ Nguyệt Đồng Lương nghĩ kỹ, ngại gánh quyền (Tứ Hoá phái tập 2, dòng 3941 tới 3943; Khảo luận 648).
 * Nhật sáng vẫn hợp vị trí có quyền nên xếp cùng nhóm đầu.
 */
const SAO_DUNG_DAU = new Set(['Tử Vi', 'Thiên Phủ', 'Vũ Khúc', 'Thiên Tướng', 'Liêm Trinh', 'Thất Sát', 'Phá Quân', 'Tham Lang']);
const HOI_LAM_CHU = /(?<![\p{L}])(?:làm chủ|tự làm|làm riêng|kinh doanh|buôn bán)(?![\p{L}]).*(?:làm thuê|làm công|nhân viên|đi làm)|(?:làm thuê|làm công|nhân viên|đi làm).*(?:làm chủ|tự làm|làm riêng|kinh doanh|buôn bán)/iu;
const HOI_LAM_SEP = /(?:sếp|quản lý|lãnh đạo).*(?:nhân viên|chuyên môn|làm lính)|(?:nhân viên|chuyên môn|làm lính).*(?:sếp|quản lý|lãnh đạo)/iu;

function cauChonVai(cauHoi: string, sao: SaoDoc): string[] {
  const chu = HOI_LAM_CHU.test(cauHoi);
  if (!chu && !HOI_LAM_SEP.test(cauHoi)) return [];
  const dungDau = SAO_DUNG_DAU.has(sao.ten) || (sao.ten === 'Thái Dương' && sao.doSang !== 'H');
  const noi = `${sao.ten} ở cung ${sao.muon ? `${sao.muon} chiếu sang Mệnh` : 'Mệnh'}`;
  return dungDau
    ? [chu ? 'Bạn hợp tự làm chủ hơn đi làm thuê.' : 'Bạn hợp làm sếp hơn làm nhân viên.', `Có ${noi}, bạn thích tự quyết và khó chịu khi phải làm theo ý người khác.`]
    : [chu ? 'Bạn hợp đi làm cho nơi ổn định hơn tự ra làm chủ.' : 'Bạn hợp làm chuyên môn hơn làm sếp.', `Có ${noi}, bạn nghĩ kỹ rồi mới làm và không ham chuyện cầm quyền.`];
}

/** Tả người: nét ở Mệnh, nghề hợp ở Quan Lộc, người hợp ở Phu Thê */
function keChanDung(laSo: LaSo, doc: DocGoc, cauHoi: string): { traLoi: string[]; chuyen: ChuyenKe[]; nhom: NhomChuyen } | null {
  const menh = saoChinh(laSo, 'Mệnh');
  if (!menh.length) return null;
  const net = menh.map((s) => ({ s, ...netCuaSao(s.ten, s.doSang)! }));
  const nguon = cauSaoChinh(laSo, 'Mệnh', false);
  if (doc.viec.ma === 'nghe' || doc.viec.ma === 'nguoi-hop') {
    const cung = doc.viec.ma === 'nghe' ? 'Quan Lộc' : 'Phu Thê';
    const [s] = saoChinh(laSo, cung);
    if (!s) return null;
    const n = netCuaSao(s.ten, s.doSang)!;
    const dau = cung === 'Quan Lộc'
      ? `Bạn hợp ${n.viec}${n.viecCham ? ', nhưng lên chậm, phải làm lâu mới thấy' : ''}.`
      : `Người đi được lâu với bạn thường ${n.net}.`;
    const noi = s.muon ? `Cung ${cung} của bạn không có sao chính, phải nhờ ${s.ten} ở cung ${s.muon} đối diện.` : `Cung ${cung} của bạn có ${s.ten} nên mới nói vậy.`;
    const nhom = cung === 'Quan Lộc' ? 'viec' : 'tinh';
    // Chọn nghề xem cả cung Mệnh: sao ở Quan Lộc nói việc hay làm, sao ở Mệnh nói việc hợp tính
    const hopTinh = nhom === 'viec' && !menh[0].muon && menh[0].ten !== s.ten ? [`${menh[0].ten} ở cung Mệnh thì hợp thêm ${net[0].viec}.`] : [];
    return { traLoi: [...(cung === 'Quan Lộc' ? cauChonVai(cauHoi, menh[0]) : []), dau, noi, ...hopTinh, ...cauSaoKem(laSo, cung, []).map((k) => k.cau), nguon[0]], chuyen: keHoaGoc(laSo, cung, nhom), nhom };
  }
  const kho = net.find((n) => n.kho);
  const cauKho = kho ? `Chỗ hay làm bạn mệt: ${kho.kho}.` : null;
  const dau = `Nét rõ nhất ở bạn: ${net[0].net}.`;
  const noi = menh[0].muon
    ? `Cung Mệnh của bạn không có sao chính, phải nhờ ${menh[0].ten} ở cung ${menh[0].muon} đối diện nên mới có nét ấy.`
    : `Cung Mệnh của bạn có ${menh[0].ten} nên mới có nét ấy.`;
  // Sao hãm thì chính nét ấy đã là chỗ yếu, không có vế khó riêng
  const ham = net.find((n) => n.s.doSang === 'H');
  const hoiYeu = HOI_CHO_YEU.test(cauHoi) || HOI_SAO_HAY.test(cauHoi);
  const mo = hoiYeu && !kho && ham
    ? [`Chỗ yếu nhất của bạn: ${ham.net}.`, `Nó đi cùng với ${ham.s.ten} ở cung Mệnh${ham.s.muon ? `, nhờ từ cung ${ham.s.muon} chiếu sang` : ''}.`]
    : hoiYeu && kho
    ? [`Chỗ yếu nhất của bạn: ${kho.kho}.`, `Nó đi cùng với ${kho.s.ten} ở cung Mệnh: ${kho.net}.`]
    : [dau, noi, ...(cauKho ? [cauKho] : [])];
  return { traLoi: [...mo, ...nguon.slice(1), ...cauSaoKem(laSo, 'Mệnh', []).map((k) => k.cau)], chuyen: keHoaGoc(laSo, 'Mệnh', 'minh'), nhom: 'minh' };
}

const CHIP_GOC: Record<NhomChuyen, string> = {
  minh: 'Điểm mạnh nhất của mình là gì?', viec: 'Mình hợp làm nghề gì?', hoc: 'Chuyện học của mình thế nào?', tien: 'Số mình có giàu không?',
  tinh: 'Người thế nào thì hợp với mình?', duyen: 'Chuyện tình duyên của mình thế nào?', nha: 'Mình có số mua được nhà không?', khoe: 'Sức khoẻ của mình thế nào?',
  chaMe: 'Mình có nhờ được cha mẹ không?', sep: 'Mình có hợp làm dưới quyền người khác không?', con: 'Con cái mình sau này thế nào?', hun: 'Mình có hợp hùn vốn không?',
  ban: 'Mình có quý nhân không?', anhEm: 'Anh chị em mình có nhờ được nhau không?', di: 'Mình có hợp đi xa không?', long: 'Về già mình sống thế nào?',
};

export interface VaoKeGoc {
  laSo: LaSo;
  doc: DocGoc;
  cauHoi: string;
  maViec?: string;
  vai: VaiNguoi | null;
  /** Năm âm đang chạy, để tính tuổi ta */
  namNay: number;
  nang: boolean;
  lichSu: DauVaoKeHan['lichSu'];
  /** Chuyện kế bên, để gợi câu hỏi tiếp */
  keBen: Record<NhomChuyen, NhomChuyen[]>;
  hoiNamNay: Record<NhomChuyen, string>;
}

/** Trả null là lượt ấy đi đường cũ */
export function dungDeKeGoc(v: VaoKeGoc): { de: DeKeHan & { mau: MauKe[]; chip: string[] }; dauVao: DauVaoKeHan } | null {
  const { laSo, doc } = v;
  let traLoi: string[];
  let chuyen: ChuyenKe[];
  let nhom: NhomChuyen;
  let veNguoi: string | null = null;
  let bac = 2;

  if (doc.loi === 'chan-dung') {
    const ke = keChanDung(laSo, doc, v.cauHoi);
    if (!ke) return null;
    ({ traLoi, chuyen, nhom } = ke);
  } else {
    const c = chuyenCuaDoc(doc, v.cauHoi, v.vai, v.maViec);
    const nen = doc.nghieng?.lopHan?.goc;
    if (!c || !nen || !doc.nghieng?.huong) return null;
    bac = BAC.indexOf(doc.nghieng.huong);
    nhom = NHOM_CUA_CHUYEN[c] ?? (c as NhomChuyen);
    const cung = nen.cungHoi.tenCung;
    const ly = nen.cungHoi.ly as LyCua;
    const kem = cauSaoKem(laSo, cung, ly);
    // Câu cùng chiều với câu trả lời đứng trước, câu trái chiều nối bằng "Bù lại" / "Nhưng"
    const thuan = kem.filter((k) => k.tot === bac < 2);
    const nguoc = kem.filter((k) => k.tot !== bac < 2);
    const cauNguoc = nguoc.map((k) => `${bac < 2 ? 'Nhưng' : 'Bù lại'} ${k.cau.charAt(0)}${k.cau.slice(1)}`);
    const chuYTruoc = bac < 2 && HOI_CHU_Y.test(v.cauHoi);
    traLoi = [
      TRA_LOI_GOC[c][bac],
      ...(chuYTruoc ? cauNguoc : []),
      ...(c === 'hau-van' ? [`Thân của bạn cư ở cung ${cung}, ${THAN_CU[cung]}.`] : []),
      ...cauSaoChinh(laSo, cung, ly.some((l) => l.ma === 'bi-pha')),
      ...thuan.map((k) => k.cau),
      ...cauTuanTriet(laSo, cung, ly),
      ...(chuYTruoc ? [] : cauNguoc),
    ];
    // "Chồng mình là người thế nào?": tả người ấy trước, chuyện hai bên với nhau nói sau
    const taNguoiAy = !!v.vai && HOI_NGUOI_AY.test(v.cauHoi);
    if (taNguoiAy) {
      const ta = traLoi.findIndex((c) => c.includes(NGUOI_CUA_CUNG[cung] ?? ' '));
      if (ta > 0) traLoi.unshift(...traLoi.splice(ta, 1));
    }
    const dua = doc.cungDoc[doc.cungDoc.length - 1];
    // Đang tả người kia mà chen thêm tính của người hỏi thì hai người lẫn vào nhau
    if (dua !== cung && !taNguoiAy) veNguoi = cauSaoChinh(laSo, dua, false)[0] ?? null;
    // Hỏi tiền của mình từ đâu ra: nối tính người với tiền, không để câu nói tính đứng rời
    if (c === 'giau' && veNguoi) veNguoi = `Bạn làm ra tiền theo đúng tính của mình. ${veNguoi}`;
    chuyen = keHoaGoc(laSo, cung, nhom).filter((x) => !taNguoiAy || !x.cau.includes('chuyện hay gặp là bạn '));
  }

  const gioiTinh = laSo.thongTin.gioiTinh === 'nam' ? 'nam' : 'nữ';
  const tuoi = v.namNay - laSo.thongTin.amLich.nam + 1;
  const daHoi = new Set([v.cauHoi, ...v.lichSu.map((t) => t.noiDung)].map((s) => s.trim()));
  const chip = [`Năm nay ${v.hoiNamNay[nhom]} thế nào?`, ...v.keBen[nhom].map((n) => CHIP_GOC[n])].filter((x) => !daHoi.has(x)).slice(0, 3);
  return {
    de: {
      nhom, ma: [], phia: bac < 2 ? 1 : bac > 2 ? -1 : 0, traLoi, chuyen, dauHieu: [], veNguoi, nhacTet: null, noiTiep: v.lichSu.length > 0, hoiVi: false,
      nguoiHoi: `${gioiTinh}, ${tuoi} tuổi (tuổi ta)`, chip,
      mau: MAU_KE_GOC.filter((m) => m.nhom !== nhom).slice(0, 2),
    },
    dauVao: { laSo, cauHoi: v.cauHoi, gioiTinh, nhom, cap: 'nam', namXem: v.namNay, moc: 'cả đời', nang: v.nang, lichSu: v.lichSu },
  };
}
