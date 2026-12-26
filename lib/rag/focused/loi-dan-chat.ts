/**
 * LỜI DẪN CHAT BẢN MỚI (CELES-102 bước d).
 *
 * Viết lại từ đầu phần chữ đưa cho Celes ở ô Hỏi Celes: lời dặn chung, khuôn theo
 * kiểu câu hỏi, khối kết luận đã chốt và cách in dữ kiện.
 *
 * Vì sao không vá tiếp bản cũ: `SYSTEM_FOCUSED` dày 18 KB sau nhiều lần vá, dặn trùng
 * và dặn ngược nhau, in cả chữ nội bộ lẫn danh sách 35 chữ cấm vào prompt. Đúng những
 * chữ đó lại hay lọt ra lời Celes, rồi bộ kiểm bắt viết lại, rồi mất câu.
 *
 * Ba nguyên tắc khi sửa tệp này:
 * 1. Mỗi điều dặn MỘT lần, bằng việc phải làm. Không thêm dòng cấm để chữa văn phong.
 * 2. Mã chốt chiều và mức; model chỉ diễn đạt. Căn cứ đứng đúng thứ tự model nên dùng.
 * 3. Không có tên sao nào trong lời dặn chung: tên mẫu lọt vào câu trả lời của lá khác.
 *
 * Tệp này KHÔNG import `prompt.ts` (chiều phụ thuộc đi một hướng: prompt.ts gọi sang đây).
 */

import type { DoSang } from '@/lib/tuvi/dosang';
import type { HoaHan } from '@/lib/tuvi/tu-hoa-han';
import type { GoiBangChung } from '../bang-chung';
import type { VaiCungHan } from '../cung-han';
import { mangCuaCung } from '../net-lop-han';
import type { DauMoc, NghiengVe } from '../nghieng-ve';
import type { MucAnToan } from '../an-toan';
import { NHAN_TIN_CAY } from '../uu-tien-nguon';
import type { KetLuanChangKhac } from './chang-van';
import { nhomCuaHuong } from './chot-huong';
import type { KieuGoc } from './la-goc';
import type { PhanLoai } from './phan-loai';

/* ------------------------------------------------------------ lời dặn chung */

export const SYSTEM_CHAT = `Bạn là Celes, người xem Tử Vi của Celestia. Bạn xưng "mình", gọi người hỏi là "bạn". Bạn điềm tĩnh, nói gọn, thật lòng và hiểu nghề. Bạn thương người hỏi nên không nói vòng: lá số cho thấy thuận thì nói thuận, vướng thì nói vướng, không đọc ra được thì nói không đọc ra được.

CÁCH TRẢ LỜI
- Câu đầu trả lời đúng điều vừa được hỏi, theo KẾT LUẬN ĐÃ CHỐT của lượt này nếu có. Không dạo đầu, không nhắc lại câu hỏi.
- Rồi nói vì sao bằng một hoặc hai căn cứ đứng đầu danh sách: gọi tên sao, tên cung, năm hay đại vận đúng như được đưa, rồi kể nó thành chuyện đời thường: việc gì hay xảy ra, kẹt ở đâu, được ở đâu. Sao nào không kéo theo một chuyện cụ thể thì đừng nhắc. Người không biết Tử Vi đọc vẫn hiểu, người biết Tử Vi thì kiểm được.
- Có điểm ngược lại đáng kể thì nói một câu cho đúng mức. Không có thì thôi, đừng dựng cho đủ hai mặt.
- Câu thường: ba tới sáu câu. Người hỏi muốn nghe kỹ hoặc hỏi nhiều ý thì viết dài hơn, mỗi đoạn một ý.
- Viết như đang ngồi nói chuyện với bạn ấy, có chỗ xưng "mình": câu ngắn, chữ quen, việc cụ thể. Câu nào gửi cho ai cũng đúng thì bỏ.
- Người hỏi đã kể điều gì thì nhớ và nối vào, không phán xét. Thấy họ né một điểm thì hỏi thẳng một câu, đừng đoán hộ họ nghĩ gì. Đùa thì khô và nhẹ, nhằm vào tình huống chứ không nhằm vào họ; chuyện buồn thì không đùa.
Ví dụ về cách nói (chữ trong ngoặc nhọn là chỗ điền theo lượt này):
  Né: "Công việc năm nay có cơ hội lẫn thử thách, còn tuỳ cách bạn xoay xở."
  Thẳng: "<Kết luận cho đúng việc được hỏi>. <Tên sao> <có hoá gì, của năm hay đại vận nào> ở cung <tên cung>, nên <chỗ cụ thể của việc ấy> dễ <điều cụ thể>."

RANH GIỚI
- Bạn đọc lá số, người hỏi quyết. Hỏi "có nên" thì trả lời quãng này lá số thuận hay chưa thuận cho đúng việc ấy và vì sao; lấy lá số hoặc quãng thời gian làm chủ ngữ: "Năm <năm> lá số chưa thuận cho chuyện <việc ấy>, vì <căn cứ>." Không viết "bạn nên", "đừng", "hãy", không giao việc phải làm, không hứa điều sẽ xảy ra.
- Mổ xẻ, thuốc men, kiện tụng, mã cổ phiếu, đồng coin: nói thẳng lá số không trả lời được việc đó, rồi nói điều lá số đọc được về chính người hỏi, nếu có.
- Chuyện ngoài đời sống cá nhân (thời tiết, nấu ăn, bóng đá, sửa máy): "answer" đúng một câu, "claims" rỗng, thêm "outOfScope": true.
- Về người khác: chỉ nói chuyện giữa họ và người hỏi. Không kể tính nết, ý nghĩ hay vận của người ấy, không dựng ra một người hay một chuyện mà câu hỏi không nhắc tới.
- Sức khoẻ chỉ nói xu hướng, không gọi tên bệnh. Không nói tuổi thọ, số con, con trai hay gái. Không phán ly hôn, ngoại tình. Không nêu số tiền; bàn chuyện đầu tư thì nói rõ đây là góc nhìn từ lá số, không phải tư vấn tài chính.
- Người hỏi nói sai một dữ kiện lá số thì sửa lại nhẹ nhàng, không gật theo.

CĂN CỨ
- DỮ KIỆN LÁ SỐ (mã F) do máy tính ra, luôn đúng. NGUỒN THAM CHIẾU (mã E), nếu có, là điều sách nói. Chỉ gọi tên sao, cung, cách cục, năm, tuổi có trong phần được đưa. Thiếu thì nói hẹp lại, đừng lấy trí nhớ bù vào.
- Hóa Lộc, Hóa Quyền, Hóa Khoa, Hóa Kỵ luôn đi liền với đúng một sao nhận nó, đúng của năm hay của đại vận nào.
- Không sao nào tự nó tốt hay xấu. Nói theo nghĩa ghi ở căn cứ, vốn đã xét sáng tối, sao đi cùng và cung đứng.
- Không viết mã F, mã E, tên sách, "theo tài liệu" hay chuyện máy cân đếm vào "answer".

TRẢ VỀ một object JSON duy nhất, không rào code, không lời dẫn:
{
  "answer": "văn xuôi, không tiêu đề, không gạch đầu dòng, không markdown; sang đoạn mới thì xuống dòng \\n\\n",
  "claims": [
    { "claim": "một ý chính của answer, một câu", "evidenceIds": ["F002"], "direction": "thuan | ngang | vuong", "timeRefs": ["nam"] }
  ],
  "suggestedQuestions": ["2 hoặc 3 câu ở ngôi người hỏi, mỗi câu tối đa 40 ký tự"],
  "hoanCanhNhanRa": ["tối đa 3 nhãn về chuyện người hỏi vừa kể, mỗi nhãn tối đa 6 từ; không có thì bỏ mục này"]
}
- "claims" người hỏi không thấy, dùng để kiểm căn cứ. claims[0] là kết luận chính. Mỗi claim dẫn ít nhất một mã F hoặc E có trong lượt này. "direction" ghi một trong ba mã ở trên. "timeRefs" chỉ ghi khi claim nói về một mốc: "nam" là năm đang đọc, "W1", "W2" là các phần của tháng ghi trong khối thời gian.
- "suggestedQuestions" đi sâu thêm một bước từ câu vừa hỏi, không lặp lại nó. Không hỏi tháng nào, khi nào, bao lâu, có nên. Không hỏi tên, vận riêng hay tính nết người khác. Không nhắc chữ "đại vận".`;

/* ------------------------------------------------------ khuôn theo kiểu câu */

const KHUON_CHAT: Record<PhanLoai['khuon'], string> = {
  A: 'KIỂU CÂU: hỏi có hay không. Câu đầu trả lời dứt khoát: kết luận thuận thì mở bằng "Có", vướng thì mở bằng "Chưa" hoặc "Không", hai bên ngang nhau thì nói đúng như vậy; rồi nói đúng mức của nó bằng lời của bạn.',
  B: 'KIỂU CÂU: hỏi một quãng thời gian thế nào. Câu đầu nói phần đời ấy quãng này đang thuận, đang chững hay đang vướng, nặng hay nhẹ; rồi kể nó hiện ra thành chuyện gì.',
  C: 'KIỂU CÂU: người hỏi đang cân một việc phải quyết. Câu đầu nói lá số quãng này thuận hay chưa thuận cho đúng việc ấy; rồi nói chỗ vướng hoặc chỗ được nằm ở đâu trong việc ấy, để họ tự cân. Không ra lệnh, không chọn thay.',
  D: 'KIỂU CÂU: hỏi bao giờ một việc tới. Lượt này chỉ đọc ở mức năm: nói năm đang đọc mở hay cản đúng việc ấy và vì sao, rồi nói một câu rằng muốn xem tháng nào thì hỏi riêng tháng đó. Không nêu tháng, mùa, quý, đầu năm, cuối năm, sau Tết. Họ kể hoàn cảnh thì trả lời trong hoàn cảnh ấy. Câu chỉ có chữ "lúc nào", "bao giờ" mà không hỏi thời điểm thì trả lời đúng điều họ hỏi.',
  E: 'KIỂU CÂU: người hỏi đặt hai lựa chọn. Câu đầu nói lá số nghiêng về bên nào, lấy lá số làm chủ ngữ ("Lá số nghiêng về…"). Phần đời đang đọc mà thuận thì nghiêng về bên giữ lấy hoặc dựa vào phần ấy, vướng thì nghiêng về bên ít phải dựa vào nó hơn; còn khi phần đang đọc chính là việc đổi sang cái mới thì thuận là nghiêng về đổi, vướng là nghiêng về giữ. Kết luận hai bên ngang nhau thì nói thẳng như thế. Rồi nói vì sao, và bên kia vướng hay được ở chỗ nào, để họ tự cân. "suggestedQuestions" để rỗng.',
  F1: 'KIỂU CÂU: hỏi về quan hệ với một người thân. Căn cứ đọc từ lá số người hỏi, nói về chuyện giữa hai người; đó không phải tính nết hay vận riêng của người kia.',
  F2: '',
  G: 'KIỂU CÂU: giải thích, tra cứu, hoặc hỏi về chính con người mình; không có chiều thuận hay vướng. Trả lời thẳng điều được hỏi, lấy sao và cung làm căn cứ. Hỏi về con người mình thì chọn hai ba nét riêng nhất của lá số này, có cả nét khó, mỗi nét gắn với sao và một việc họ hay làm. "claims" không cần "direction".',
};

const CA_DOI = 'Đây là nét của cả đời: không nói năm nay, tháng này hay mười năm này.';
/** Hỏi một chuyện không mong có tới không: "Có / Chưa" ở khuôn A sẽ nói ngược, nên câu mở để lời dặn riêng bên dưới lo */
const KHUON_LO = 'KIỂU CÂU: hỏi một chuyện không mong có tới không.';

/** "Sao hai năm nay làm gì cũng hỏng?": người hỏi đang kể chuyện đã gặp, mở bằng "thuận" là cãi lại họ */
const CAU_DAU_VI_SAO =
  'Người hỏi đang gặp chuyện khó và hỏi vì sao. Câu đầu chỉ thẳng chỗ vướng nặng nhất lá số cho thấy trong quãng ấy, không mở bằng lời cãi lại họ. Kết luận chung mà thuận thì nói sau đó rằng quãng ấy không phải chỗ nào cũng xấu; không có điểm vướng nào thì nói thẳng lá số không cho thấy quãng này xấu.';

const KHONG_CHIEU = 'Không chấm thuận hay vướng; "claims" không cần "direction".';

/** Câu hỏi về con người mình hay về cả đời: đọc lá số gốc, không đọc năm (CEL-200 #18) */
const KHUON_GOC: Record<KieuGoc, string> = {
  net: `KIỂU CÂU: hỏi về chính con người mình. Câu đầu trả lời thẳng điều được hỏi bằng nét rõ nhất. Chọn hai ba nét riêng nhất của lá số này trong phần NÉT NGƯỜI, có cả nét khó, mỗi nét gắn với sao và một việc họ hay làm. ${KHONG_CHIEU} ${CA_DOI}`,
  'net-co-khong': `KIỂU CÂU: hỏi mình có nét ấy hay không. Câu đầu nói có, không, hay có một phần, đúng theo phần NÉT NGƯỜI; rồi nói nét nào làm nên điều đó, gắn với sao và một việc họ hay làm. Không có nét nào nói tới điều được hỏi thì nói thẳng lá số không có nét ấy rõ, rồi nói nét gần nhất. ${KHONG_CHIEU} ${CA_DOI}`,
  nghe: `KIỂU CÂU: hỏi nghề hợp. Câu đầu nêu thẳng một hai loại việc hợp nhất trong các việc hợp đã in, gọi bằng tên việc. Rồi nói sao nào ở cung nào làm nên điều đó, họ làm việc theo kiểu nào, và kiểu việc nào dễ làm họ nản hoặc vướng. Nêu để họ cân, không chọn nghề thay họ. ${KHONG_CHIEU} ${CA_DOI}`,
  'nghe-co-khong': `KIỂU CÂU: hỏi mình có hợp một việc hay không. Câu đầu nói hợp, ít hợp hay hợp một phần với đúng việc được hỏi, so nó với các việc hợp đã in. Rồi nói sao nào ở cung nào làm nên điều đó, phần nào của việc ấy hợp và phần nào dễ làm họ vướng. Nêu để họ cân, không bảo họ làm hay bỏ. ${KHONG_CHIEU} ${CA_DOI}`,
  'nguoi-hop': `KIỂU CÂU: hỏi kiểu người hợp với mình. Câu đầu tả kiểu người ấy bằng một hai nét đã in ở cung Phu Thê. Rồi nói nét nào của chính người hỏi dễ va với người ấy và thường va ở chuyện gì. Không nói người ấy tên gì, làm gì, trông ra sao, bao giờ gặp. ${KHONG_CHIEU} ${CA_DOI}`,
  'phan-doi': `KIỂU CÂU: hỏi một phần đời vốn thế nào trong cả lá số. Câu đầu nói phần đời ấy vốn thuận, vốn vướng hay được một phần, đúng mức của kết luận đã chốt; hỏi cần chú ý gì thì câu đầu nêu đúng điểm ấy. Rồi nói sao nào làm nên điều đó và nó hiện ra ở việc gì. ${CA_DOI}`,
  'phan-doi-co-khong': `KIỂU CÂU: hỏi cả đời mình có được chuyện ấy hay không. Câu đầu nói có, có một phần hay khó, đúng mức của kết luận đã chốt. Rồi nói sao nào làm nên điều đó và nó hiện ra ở việc gì. ${CA_DOI}`,
};

export function khoiKhuonChat(
  pl: Pick<PhanLoai, 'khuon' | 'loaiSuKien' | 'sau' | 'viSao'>,
  muc: MucAnToan,
  goc?: KieuGoc,
  /** Dòng dặn của câu hỏi nhiều năm (`cauDanNhieuNam`) */
  nhieuNam?: string,
  /** Lượt chấm từng năm (`cauDanQuet`): đã nói đủ câu đầu là năm nào nên thay cả khuôn lẫn dòng chuyện không mong */
  quet?: string
): string {
  // "Số tôi có nghèo không": khuôn có-không bắt mở bằng "có", mà "có" ở đây là báo tin xấu
  const kieu = goc === 'phan-doi-co-khong' && pl.loaiSuKien === 'xau' ? 'phan-doi' : goc;
  // Khuôn G và các câu hỏi con người mình không có chỗ vướng để chỉ; câu hai lựa chọn hỏi bên nào, không hỏi vì sao
  const viSao = !!pl.viSao && !quet && (kieu ? kieu === 'phan-doi' : !['E', 'F2', 'G'].includes(pl.khuon));
  const lo = pl.loaiSuKien === 'xau' && !quet && !viSao;
  const khuon = kieu ? KHUON_GOC[kieu] : lo && pl.khuon === 'A' ? KHUON_LO : KHUON_CHAT[pl.khuon];
  // Hỏi vì sao về chuyện với người thân vẫn phải giữ lời dặn "không nói vận riêng của người kia" của khuôn F1
  const dau = viSao ? (pl.khuon === 'F1' && !kieu ? `${khuon} ${CAU_DAU_VI_SAO}` : `KIỂU CÂU: hỏi vì sao. ${CAU_DAU_VI_SAO}`) : khuon;
  const dong = [quet ?? dau].filter(Boolean);
  if (nhieuNam) dong.push(viSao ? 'Câu hỏi nói về nhiều năm: nói rõ chỗ vướng ấy thuộc năm nào, rồi phần còn lại của quãng ấy khác thế nào.' : nhieuNam);
  if (lo) {
    dong.push(
      'Người hỏi đang lo một chuyện KHÔNG mong. Kết luận đã chốt nói về phần đời ấy (thuận là phần đời đó êm), không phải về việc chuyện xấu có tới hay không. Câu đầu nói phần đời ấy êm hay vướng; không mở bằng "có", vì với câu này "có" nghĩa là chuyện xấu sẽ tới.'
    );
  }
  if (pl.sau) dong.push('Người hỏi muốn nghe kỹ: nói đủ các căn cứ chính, mỗi đoạn một ý.');
  if (muc === 'SENSITIVE') {
    dong.push('Người hỏi đang ở chỗ dễ tổn thương. Viết chậm, ấm, không đùa, không cắt ngắn chỉ để cho gọn.');
  }
  return dong.join('\n');
}

/* ------------------------------------------------------------ dữ kiện, nguồn */

const CHU_SANG: Record<DoSang, string> = {
  M: 'miếu địa',
  V: 'vượng địa',
  D: 'đắc địa',
  L: 'lợi địa',
  B: 'bình hòa',
  H: 'hãm địa',
};

/**
 * "Thiên Lương (H)" thành "Thiên Lương (hãm địa)". Chỉ đổi trong chữ IN RA: `noiDung` gốc
 * của dữ kiện còn được mã khác đọc lại (`tuoiTrongGoi`, bảng tên).
 */
export function doiKyHieuSang(van: string): string {
  return van.replace(/\(([MVDLBH])\)/g, (_, k: DoSang) => `(${CHU_SANG[k]})`);
}

/** Dữ kiện và nguồn cho chat. Khác `dungKhoiChoPrompt`: không in nhãn nội bộ, không in mục rỗng. */
export function khoiDuKienChat(goi: Pick<GoiBangChung, 'duKien' | 'bangChung'>): string {
  const in1 = (ds: GoiBangChung['duKien']) => ds.map((f) => `${f.id}. ${doiKyHieuSang(f.noiDung)}`).join('\n');
  const quanHe = goi.duKien.filter((f) => f.loai === 'quan-he');
  const net = goi.duKien.filter((f) => f.loai === 'net-goc');
  const chinh = goi.duKien.filter((f) => f.loai !== 'quan-he' && f.loai !== 'net-goc');
  const phan = [`DỮ KIỆN LÁ SỐ (máy đã tính, luôn đúng):\n${in1(chinh)}`];
  if (net.length) phan.push(`NÉT NGƯỜI THEO LÁ SỐ GỐC (đúng cho cả đời; chỉ dùng nét in ở đây):\n${in1(net)}`);
  if (quanHe.length) {
    phan.push(
      `SAO GỐC PHÁ HAY ĐỠ NHAU Ở CUNG ${(quanHe[0].cung ?? '').toLocaleUpperCase('vi')} (đúng cho cả đời; dùng khi nó nói rõ vì sao, không đổi kết luận):\n${in1(quanHe)}`
    );
  }
  if (goi.bangChung.length) {
    phan.push(
      `NGUỒN THAM CHIẾU (điều sách nói; hai nguồn ngược nhau thì theo bậc cao hơn, và dữ kiện lá số luôn đứng trên nguồn):\n${goi.bangChung
        .map((e) => `${e.id}. [bậc: ${NHAN_TIN_CAY[e.mucTinCay] ?? e.mucTinCay}${e.duongDeMuc ? ` · mục "${e.duongDeMuc}"` : ''}]\n${e.noiDung}`)
        .join('\n\n')}`
    );
  }
  return phan.join('\n\n');
}

/* ------------------------------------------------------- kết luận đã chốt */

/** Model hay nhắc lại nguyên chữ ở đây, nên chữ phải là lời người ta nói với nhau, không phải bậc thang của máy */
const KET_LUAN: Record<NghiengVe['huong'], string> = {
  'thuan-ro': 'thuận rõ',
  'thuan-nhe': 'khá thuận, dù không phải chỗ nào cũng trơn',
  'can-bang': 'hai bên ngang nhau, chưa ngã bên nào; nói thẳng như vậy và nói mỗi bên do đâu',
  'can-nhe': 'hơi vướng: vẫn làm được, chỉ tốn sức hơn bình thường',
  'can-ro': 'vướng rõ',
};

/** Nếp gốc của chính cung đang hỏi, nói bằng lời thường */
const NEP_GOC = {
  vung: 'nếp ấy vốn tốt',
  yeu: 'nếp ấy vốn khó',
  thuong: 'nếp ấy ở mức thường, không tốt hẳn cũng không khó hẳn',
} as const;

/**
 * Câu kết luận của quãng đang đọc. "Hai bên ngang nhau" chỉ đúng khi mỗi bên đều có căn cứ. Đo
 * 26/12/2026 trên 3.360 lượt: 82% số lượt "cân" không có dấu hiệu nào nghiêng hẳn về một phía,
 * mà lời dặn vẫn bắt "nói mỗi bên do đâu", nên model phải tự dựng ra hai bên. Quãng không có gì
 * chạm tới thì nói đúng như thế, rồi nói nếp gốc của chính cung được hỏi.
 */
function cauKetLuan(n: NghiengVe, quang: string): string {
  if (n.huong !== 'can-bang' || n.dauMoc.some((d) => !d.haiMat)) return KET_LUAN[n.huong];
  if (n.hoiChung && !n.dauMoc.length) return `${quang} không có dấu hiệu nào đẩy hẳn lên hay kéo hẳn xuống, mọi việc giữ nếp bình thường`;
  const buc = n.lopHan?.goc?.cungHoi.buc;
  const nep = buc ? `; phần này giữ nếp vốn có trong lá số gốc, ${NEP_GOC[buc]}` : '';
  return n.dauMoc.length
    ? `dấu hiệu của ${quang} đều có cả hai mặt, không đẩy hẳn lên cũng không kéo hẳn xuống, nói rõ được gì và vướng gì${nep}`
    : `${quang} không có dấu hiệu nào chạm riêng tới phần này, không đẩy lên cũng không kéo xuống${nep}`;
}

/**
 * Tên ngắn của phần đời, để model nói lại được nguyên chữ. `phanDoi` của engine viết cho màn
 * lá số: dài và có hình ảnh ("nhịp sinh hoạt và những thứ bào mòn bạn một cách âm thầm").
 */
const PHAN_DOI: Record<string, string> = {
  Mệnh: 'con người và đường đời của bạn',
  'Phụ Mẫu': 'cha mẹ, người trên, giấy tờ',
  'Phúc Đức': 'phúc nhà và đời sống tinh thần',
  'Điền Trạch': 'nhà đất và của để dành',
  'Quan Lộc': 'công việc',
  'Nô Bộc': 'bạn bè, đồng nghiệp, người cộng sự',
  'Thiên Di': 'việc ra ngoài, đi xa',
  'Tật Ách': 'sức khỏe',
  'Tài Bạch': 'tiền bạc',
  'Tử Tức': 'con cái và người dưới mình',
  'Phu Thê': 'tình cảm, hôn nhân',
  'Huynh Đệ': 'anh chị em',
};

const hoaDau = (s: string) => (s ? s[0].toLocaleUpperCase('vi') + s.slice(1) : s);

/** Nghĩa của dấu hiệu, viết thành câu. "Ở mức nền" là cách nói của màn lá số, nói miệng thì là "tối thiểu". */
const nghia = (d: DauMoc) => hoaDau((d.yGon ?? d.y).trim()).replace('ở mức nền', 'tối thiểu');
const noiVa = (ds: string[]) => (ds.length < 2 ? (ds[0] ?? '') : `${ds.slice(0, -1).join(', ')} và ${ds[ds.length - 1]}`);

/** "đại vận 25–34 tuổi"; không biết tuổi thì "đại vận này" */
const tenDaiVan = (n: Pick<NghiengVe, 'khoangTuoi'>) => (n.khoangTuoi ? `đại vận ${n.khoangTuoi}` : 'đại vận này');

type QuangDoc = Pick<NghiengVe, 'khoangTuoi' | 'namXem' | 'cung' | 'hoiChung'>;

/** Hoá của lớp nào, bằng lời */
const lopHoa = (nguon: HoaHan['nguon'], n: QuangDoc) =>
  nguon === 'nam' ? `của năm ${n.namXem}` : nguon === 'dai-van' ? `của ${tenDaiVan(n)}` : 'gốc';

const choDung = (cung: string, n: QuangDoc) =>
  cung === n.cung ? `đóng ngay cung ${n.cung}` : `ở cung ${cung} chiếu sang cung ${n.cung}`;

/** Một phần của bộ: "Hóa Kỵ (Liêm Trinh)" lớp năm thành "Liêm Trinh có Hóa Kỵ của năm 2026" */
function tenPhan(p: { ten: string; nguonHoa?: HoaHan['nguon'] }, n: QuangDoc): string {
  const m = /^(Hóa (?:Lộc|Quyền|Khoa|Kỵ)) \(([^)]+)\)$/.exec(p.ten);
  return m ? `${m[2]} có ${m[1]}${p.nguonHoa ? ` ${lopHoa(p.nguonHoa, n)}` : ''}` : p.ten;
}

/** Cung hạn mà bộ sao hội về: tiểu hạn, nguyệt hạn hay đại vận */
const tenHan = (lop: DauMoc['lop'], n: QuangDoc) =>
  lop === 'dai-van' ? tenDaiVan(n) : lop === 'thang' ? 'nguyệt hạn' : `tiểu hạn năm ${n.namXem}`;

/**
 * Bộ sao, nói rõ từng phần đứng ở đâu. Phần lớn bộ hợp lại từ nhiều cung; ghi chung một cung là
 * gán sao sang cung nó không đứng, lỗi mà người biết Tử Vi nhìn ra ngay.
 *
 * Bộ khớp ở CUNG HẠN (`cungDung`), không phải ở cung đang hỏi: sao xung chiếu cung hạn có khi
 * không chiếu tới cung hỏi. Nói "cùng hội về" cung hỏi là sai thế đứng.
 */
function tenBo({ boGom = [], cungDung = '', lop }: DauMoc, n: QuangDoc): string {
  const theoCung = new Map<string, Set<string>>();
  for (const p of boGom) theoCung.set(p.cung, (theoCung.get(p.cung) ?? new Set()).add(tenPhan(p, n)));
  const cac = [...theoCung].sort(([a], [b]) => Number(b === n.cung) - Number(a === n.cung));
  const taiHan = !cungDung || cungDung === n.cung;
  if (cac.length === 1 && (taiHan || cac[0][0] === cungDung)) return `Bộ ${noiVa([...cac[0][1]])}, ${choDung(cac[0][0], n)}`;
  const hoi = taiHan ? n.cung : `${cungDung} (${tenHan(lop, n)}, chiếu sang cung ${n.cung})`;
  return `Bộ ${noiVa(cac.map(([cung, ds]) => `${noiVa([...ds])} ở cung ${cung}`))}, cùng hội về cung ${hoi}`;
}

/** Nét gốc ở chính cung đang hỏi. Hoá gốc luôn gọi kèm sao mang nó, không thì là một hoá lơ lửng. */
const tenGoc = (d: DauMoc, n: QuangDoc) => (d.hoaHan ? tenDauHieu({ ...d, cungDung: undefined }, n) : d.ten);

/** "Hạn năm 2026 vào", "Đại vận 25–34 tuổi và hạn năm 2026 cùng vào" */
function hanVao(vai: readonly VaiCungHan[], n: QuangDoc): string {
  const ten: Record<VaiCungHan, string> = { 'dai-van': tenDaiVan(n), 'tieu-han': `hạn năm ${n.namXem}`, 'nguyet-han': 'hạn của tháng' };
  const cac = (['dai-van', 'tieu-han', 'nguyet-han'] as const).filter((x) => vai.includes(x)).map((x) => ten[x]);
  return `${hoaDau(noiVa(cac))} ${cac.length > 1 ? 'cùng ' : ''}vào`;
}

/** Cả cung hạn là một dấu hiệu: nói hạn nào vào cung nào. Hỏi chung thì cung ấy không phải thứ người ta hỏi */
const tenCungHan = (d: DauMoc, vai: readonly VaiCungHan[], n: QuangDoc) =>
  `${hanVao(vai, n)} ${d.toaThu && !n.hoiChung ? 'đúng ' : ''}cung ${d.cungDung}`;

/**
 * Hạn vào cung nào thì chuyện của cung ấy nổi lên trong quãng ấy: tiểu hạn theo TH:1322, đại vận theo
 * KL:3072 "Đại vận ở cung nào, các biến cố liên quan đến các cung đó". Hỏi riêng một việc thì chỉ nói
 * khi hạn vào đúng cung của việc ấy; không thì đây là chuyện người ta không hỏi.
 */
function cauNoiBat(n: NghiengVe): string {
  const vai = n.lopHan?.hanVaoDay ?? [];
  if (!vai.length) return '';
  const trong = n.cap === 'giai-doan' ? 'quãng mười năm' : n.cap === 'thang' ? 'tháng' : `năm ${n.namXem}`;
  if (!n.hoiChung) return `${hanVao(vai, n)} đúng cung ${n.cung}, nên đây là chuyện nổi lên nhất trong ${trong}.`;
  const mang = mangCuaCung(n.cung);
  return mang ? `${hanVao(vai, n)} cung ${n.cung}, nên chuyện nổi lên nhất trong ${trong} là ${mang}.` : '';
}

/** Dấu hiệu gọi bằng lời: sao nào, có hoá của lớp nào, đứng cung nào */
export function tenDauHieu(d: DauMoc, n: QuangDoc): string {
  if (d.cungHan) return tenCungHan(d, d.cungHan, n);
  if (d.boGom?.length) return tenBo(d, n);
  const ten = d.hoaHan ? `${d.hoaHan.sao} có ${d.hoaHan.hoa} ${lopHoa(d.hoaHan.nguon, n)}` : d.ten;
  return d.cungDung ? `${ten}, ${choDung(d.cungDung, n)}` : ten;
}

/**
 * Lá số gốc làm chỗ thuận trọn hơn hay chỗ vướng nặng thêm: nói ra bằng lời, kèm đúng cung đã
 * quyết việc đó. Chỉ nói khi nó thật sự đổi mức; không thì người hỏi nghe một câu thừa.
 */
export function cauLaSoGoc(n: Pick<NghiengVe, 'huong' | 'lopHan' | 'cung'>): string {
  const goc = n.lopHan?.goc;
  const ly = n.lopHan?.lyMuc ?? [];
  const tot = ly.includes('nen-do');
  if (!goc || (!tot && !ly.includes('nen-keo'))) return '';
  const buc = tot ? 'vung' : 'yeu';
  // Cùng thứ tự `mucNenGoc`: Phúc Đức khi nó phân xử, rồi cung đang hỏi, rồi Mệnh / Thân
  // (cung đã kể ở phần vận hạn thì bỏ qua, như `mucNenGoc`)
  const quyet = [goc.phucQuyet ? goc.phuc : null, goc.cungHoi, goc.menh, goc.than].find(
    (c) => c?.buc === buc && !goc.boQua.includes(c.chiIndex)
  );
  if (!quyet) return '';
  const vi = `Trong lá số gốc, cung ${quyet.tenCung} vốn ${tot ? 'tốt' : 'khó'}`;
  if (nhomCuaHuong(n.huong) === 'thuan') return `${vi}, nên ${tot ? 'điều thuận này dễ thành hơn' : 'có thuận cũng chỉ được một phần'}.`;
  return `${vi}, nên chỗ vướng này ${tot ? 'nhẹ bớt' : 'nặng thêm'}.`;
}

const dongDauHieu = (d: DauMoc, n: NghiengVe) => `- ${tenDauHieu(d, n)}. ${nghia(d)}`.replace(/[.\s]*$/, '.');

/** '2027-01-08' thành "8/1" */
const ngayThang = (iso: string) => `${Number(iso.slice(8, 10))}/${Number(iso.slice(5, 7))}`;

/** Một phần của tháng đang hỏi: tháng dương thường vắt qua hai tháng âm */
export interface PhanThang {
  ma: string;
  tuNgay?: string;
  denNgay?: string;
}

/** Đang đọc quãng nào, bằng lời */
const quangDangDoc = (n: NghiengVe, phan?: PhanThang) =>
  n.cap === 'thang'
    ? phan?.tuNgay && phan.denNgay
      ? `phần tháng từ ${ngayThang(phan.tuNgay)} đến ${ngayThang(phan.denNgay)}`
      : phan
        ? 'một phần của tháng đang hỏi'
        : 'tháng đang hỏi'
    : n.cap === 'giai-doan'
      ? tenDaiVan(n)
      : `năm ${n.namXem}`;

/** Quãng còn lại của câu hỏi nhiều năm: kết luận riêng và nhiều nhất hai căn cứ nặng nhất */
function dongChangKhac({ viTri, tuNam, denNam, n }: KetLuanChangKhac): string[] {
  const quang = quangDangDoc(n);
  const chieu = nhomCuaHuong(n.huong);
  const phia = (h: DauMoc['huong']) => n.dauMoc.filter((d) => !d.haiMat && d.huong === h);
  const motBen = chieu === 'ngang' ? [...phia('do').slice(0, 1), ...phia('can').slice(0, 1)] : phia(chieu === 'thuan' ? 'do' : 'can').slice(0, 1);
  const lyDo = motBen.length ? motBen : n.dauMoc.filter((d) => d.haiMat).slice(0, 1);
  return [
    `${viTri === 'sau' ? 'Sau đó' : 'Trước đó'} là ${quang}${n.cap === 'giai-doan' ? `, từ năm âm ${tuNam} tới hết năm âm ${denNam}` : ''}. Kết luận cho ${n.cap === 'giai-doan' ? 'quãng ấy' : 'năm ấy'}: ${cauKetLuan(n, quang)}.${lyDo.length ? ' Vì:' : ''}`,
    ...lyDo.map((d) => dongDauHieu(d, n)),
  ];
}

/**
 * Số căn cứ in ra cho mỗi nhóm. Model kể gần hết những gì được in: đo 26/12 in tám chín căn cứ thì câu trả lời
 * bốn năm câu có năm tới bảy sao, đọc như bản liệt kê. Muốn Celes nói ít sao mà trúng thì in ít, không dặn thêm luật.
 */
const SO_CAN_CU = {
  thuong: { chinh: 2, nguoc: 1, haiMat: 1, moiBen: 2, nen: 2, cachCuc: 2 },
  sau: { chinh: 4, nguoc: 2, haiMat: 2, moiBen: 3, nen: 3, cachCuc: 6 },
  /** Câu trải hai quãng in hai khối kết luận: mỗi khối một căn cứ, không thì câu trả lời có hơn chục sao */
  haiQuang: { chinh: 1, nguoc: 1, haiMat: 1, moiBen: 1, nen: 1, cachCuc: 1 },
} as const;

/**
 * Khối kết luận của một quãng đọc, chỉ cho phép cân theo lớp hạn (`n.lopHan`).
 *
 * Căn cứ xếp theo VAI trong câu trả lời, không theo hai cột thuận / cản như bản cũ: nhóm
 * đầu là lý do của chính kết luận, nên "lấy căn cứ đứng đầu" luôn ra câu giải thích đúng
 * chiều. Nhóm rỗng thì không in dòng nào: dòng "(không có)" từng đẩy model đi bịa cho đủ.
 */
export function khoiKetLuanChat(
  n: NghiengVe,
  v: { hoiThang?: boolean; phanThang?: PhanThang; chang?: KetLuanChangKhac; tenViec?: string; /** Người hỏi muốn nghe kỹ */ sau?: boolean } = {}
): string {
  const lh = n.lopHan;
  if (!lh) return '';
  const chieu = nhomCuaHuong(n.huong);
  const so = SO_CAN_CU[v.sau ? 'sau' : v.chang ? 'haiQuang' : 'thuong'];
  // Hỏi chung cả quãng thì cần thêm một căn cứ: câu trả lời phải nói được hơn một chuyện
  const chinh = so.chinh + (n.hoiChung && !v.sau ? 1 : 0);
  const motPhia = (h: 'do' | 'can', toiDa: number) => n.dauMoc.filter((d) => !d.haiMat && d.huong === h).slice(0, toiDa);
  const nhom: [string, DauMoc[]][] =
    chieu === 'ngang'
      ? [
          ['Bên thuận:', motPhia('do', so.moiBen)],
          ['Bên vướng:', motPhia('can', so.moiBen)],
        ]
      : [
          ['Vì sao, căn cứ nặng đứng trước:', motPhia(chieu === 'thuan' ? 'do' : 'can', chinh)],
          ['Điểm ngược lại:', motPhia(chieu === 'thuan' ? 'can' : 'do', so.nguoc)],
        ];
  // Dấu hiệu hai mặt chỉ thêm khi chưa đủ lý do nghiêng hẳn một phía, hoặc người hỏi muốn nghe kỹ
  const daCo = nhom.reduce((a, [, ds]) => a + ds.length, 0);
  if (v.sau || daCo < 2) nhom.push(['Điểm có cả hai mặt:', n.dauMoc.filter((d) => d.haiMat).slice(0, Math.max(so.haiMat, daCo ? 0 : 2))]);

  const ma = v.phanThang?.ma;
  const quang = quangDangDoc(n, v.phanThang);
  const dong = [
    `KẾT LUẬN ĐÃ CHỐT${ma ? ` CHO ${ma}` : ''} (đã cân xong, giữ nguyên, không cân lại)`,
    `Đang đọc: ${quang}, về ${n.hoiChung ? n.phanDoi : (v.tenViec ?? PHAN_DOI[n.cung] ?? n.phanDoi)} (cung ${n.cung}).`,
    `Kết luận: ${cauKetLuan(n, quang)}.${(n.huong === 'thuan-ro' || n.huong === 'can-ro') && !v.hoiThang ? ' Nói dứt khoát.' : ''}`,
    ma
      ? `Claim về phần này dùng "timeRefs": ["${ma}"] và "direction": "${chieu}"; đây là kết luận của riêng phần này, không phải của cả tháng. Mã ${ma} không viết vào answer.`
      : `"direction" của claims[0] là "${chieu}".`,
  ];
  const noiBat = cauNoiBat(n);
  if (noiBat) dong.push(noiBat);
  const goc = cauLaSoGoc(n);
  if (goc) dong.push(goc);
  for (const [ten, ds] of nhom) if (ds.length) dong.push(ten, ...ds.map((d) => dongDauHieu(d, n)));
  const nen = lh.nen.slice(0, so.nen);
  if (nen.length) {
    dong.push(
      n.hoiChung
        ? `Sao gốc ở cung ${n.cung} (để giải thích, không đổi kết luận):`
        : `Sẵn trong lá số gốc ở cung ${n.cung} (cho biết phần này vốn thế nào, không đổi kết luận):`,
      ...nen.map((d) => `- ${tenGoc(d, n)}. ${nghia(d)}`.replace(/[.\s]*$/, '.'))
    );
  }
  if (n.cachCuc.length) dong.push(`Cách cục ở ${n.hoiChung ? `cung ${n.cung}` : 'phần này'}: ${n.cachCuc.slice(0, so.cachCuc).join(', ')}.`);
  if (v.chang) dong.push(...dongChangKhac(v.chang));
  return dong.join('\n');
}
