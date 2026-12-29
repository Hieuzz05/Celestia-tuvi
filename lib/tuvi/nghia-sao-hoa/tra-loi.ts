/**
 * CÂU TRẢ LỜI ĐẦU TIÊN theo từng nhóm chuyện (CELES-120).
 *
 * Máy tính ra mã (`MaHan` ở `tu-hoa-lop.ts`), mã không bao giờ được đọc thành lời. Câu ở đây do người viết
 * sẵn, trả lời thẳng điều người ta hỏi. `{moc}` là "Năm 2027", "Tháng này", "Mười năm này", nên trong câu
 * không có "năm ngoái", "cuối năm". Luật chữ giống kho chuyện, cùng một máy canh.
 */

import type { MaHan } from '../tu-hoa-lop';
import type { NhomChuyen } from './kieu';
import { TRA_LOI_KHAC } from './tra-loi-khac';

export const TRA_LOI: Record<NhomChuyen, Record<MaHan, string>> = {
  minh: {
    'tot-ro': '{moc} bạn được nhiều hơn mất: việc tới đúng lúc, và có người sẵn lòng đứng về phía bạn',
    tot: '{moc} mọi chuyện của bạn dễ chịu hơn, chuyện mình muốn làm thì làm được',
    'hai-mat': '{moc} bạn được một chuyện và phải trả giá ở một chuyện khác, khó mà có cả hai',
    'tu-lam': '{moc} bạn bận hơn và phải tự quyết nhiều chuyện hơn',
    'co-nguoi-giup': '{moc} bạn không có chuyện gì quá lớn, mà lúc cần thì có người giúp',
    'khong-dong': '{moc} bạn không có chuyện gì lớn, việc đang làm thế nào thì cứ thế mà làm tiếp',
    xau: '{moc} bạn dễ mệt vì mấy chuyện không như ý, làm một việc mà phải sửa đi sửa lại',
    'xau-ro': '{moc} bạn vất vả thật, dễ có chuyện không như ý mà bạn không chủ động được',
  },
  viec: {
    'tot-ro': '{moc} công việc của bạn đi lên, có việc mới hoặc vị trí mới tới tay',
    tot: '{moc} công việc của bạn chạy tốt, làm ra kết quả và có người thấy',
    'hai-mat': '{moc} có cơ hội mới trong công việc, nhưng nhận thì phải bỏ lại một thứ đang có',
    'tu-lam': '{moc} việc của bạn nhiều lên, và phần lớn là việc bạn phải tự quyết',
    'co-nguoi-giup': '{moc} công việc của bạn không có thay đổi lớn, nhưng có người chỉ cho cách làm nên đỡ vất vả',
    'khong-dong': '{moc} công việc của bạn cứ đều đều, không có chuyện lớn',
    xau: '{moc} công việc của bạn dễ có chuyện, hay bị hỏi lại hoặc phải làm lại',
    'xau-ro': '{moc} công việc của bạn vất vả thật, dễ phải đổi khác đi khi bạn chưa kịp muốn đổi',
  },
  hoc: {
    'tot-ro': '{moc} bạn học vào và thi được, kết quả tốt hơn mức bạn tự đoán',
    tot: '{moc} việc học của bạn khá lên, bài vở theo kịp và điểm có nhích',
    'hai-mat': '{moc} bạn học được môn này thì phải buông bớt môn kia, muốn giỏi hết thì đuối',
    'tu-lam': '{moc} bạn phải tự học là chính, chịu ngồi vào bàn thì có kết quả',
    'co-nguoi-giup': '{moc} việc học của bạn có người kèm, chỗ nào chưa hiểu thì hỏi được ngay',
    'khong-dong': '{moc} việc học của bạn không khác trước mấy, học tới đâu được tới đó',
    xau: '{moc} bạn học khó vào hơn, dễ mất điểm ở những chỗ lẽ ra làm được',
    'xau-ro': '{moc} chuyện học thi của bạn dễ không như ý, có thể phải làm lại một lần',
  },
  tien: {
    'tot-ro': '{moc} tiền bạc của bạn khá lên thấy rõ, kiếm được nhiều hơn trước',
    tot: '{moc} tiền bạc của bạn dễ thở hơn, làm ra tới đâu thấy tới đó',
    'hai-mat': '{moc} tiền vào được mà ra cũng nhanh, đếm lại chưa chắc đã dư hơn',
    'tu-lam': '{moc} bạn kiếm được, nhưng phải tự tay làm nhiều hơn mới có',
    'co-nguoi-giup': '{moc} tiền bạc của bạn vừa đủ, lúc kẹt thì có người để hỏi',
    'khong-dong': '{moc} tiền bạc của bạn không có khoản lớn nào vào, mà cũng không có khoản lớn nào phải lo',
    xau: '{moc} tiền bạc của bạn chưa khá lên, có khoản phải chi ngoài tính toán',
    'xau-ro': '{moc} bạn dễ hao tiền, có khoản đi ra rồi khó lấy lại',
  },
  tinh: {
    'tot-ro': '{moc} hai người gần nhau hơn hẳn, chuyện lớn cũng ngồi xuống tính được với nhau',
    tot: '{moc} chuyện hai người dễ chịu hơn, nói với nhau được nhiều hơn',
    'hai-mat': '{moc} hai người thương nhau thật mà cãi nhau cũng thật, vui đó rồi giận đó',
    'tu-lam': '{moc} người ấy muốn việc gì cũng theo ý mình, nên hai người dễ cãi nhau chuyện ai quyết',
    'co-nguoi-giup': '{moc} hai người có giận cũng mau làm lành, vì còn nói chuyện tử tế được với nhau',
    'khong-dong': '{moc} chuyện hai người không có gì thay đổi lớn, sống sao thì vẫn vậy',
    xau: '{moc} hai người dễ giận nhau hơn, chuyện nhỏ cũng thành chuyện phải nói',
    'xau-ro': '{moc} chuyện hai người căng thật, có điều để lâu không nói giờ phải nói',
  },
  duyen: {
    'tot-ro': '{moc} bạn dễ gặp được người hợp, và quen rồi thì tiến tới khá nhanh',
    tot: '{moc} có người để bạn để ý, và người ta cũng để ý lại',
    'hai-mat': '{moc} có người tới với bạn, nhưng đi kèm một chuyện khiến bạn phải nghĩ',
    'tu-lam': '{moc} muốn có người thì bạn phải là người chủ động',
    'co-nguoi-giup': '{moc} chuyện tình cảm của bạn đi chậm, thường phải có người giới thiệu mới quen',
    'khong-dong': '{moc} chuyện tình cảm của bạn chưa thấy có người mới',
    xau: '{moc} bạn có gặp người mới thì cũng dễ lỡ, vì hiểu lầm hoặc vì chưa đúng lúc',
    'xau-ro': '{moc} chuyện tình cảm của bạn khó thành, quen rồi cũng dễ dừng giữa chừng',
  },
  nha: {
    'tot-ro': '{moc} chuyện nhà cửa của bạn có tin vui, mua sắm hay sửa sang đều làm được',
    tot: '{moc} chuyện nhà cửa của bạn tính tới đâu làm được tới đó',
    'hai-mat': '{moc} chuyện nhà cửa làm được, nhưng tốn hơn hoặc lâu hơn bạn tính',
    'tu-lam': '{moc} chuyện nhà cửa phải có bạn đứng ra thì mới xong',
    'co-nguoi-giup': '{moc} chuyện nhà cửa không có gì gấp, cần xem giấy tờ thì có người xem giúp',
    'khong-dong': '{moc} nhà cửa của bạn chưa có gì thay đổi',
    xau: '{moc} chuyện nhà cửa của bạn dễ trục trặc, hẹn rồi lùi hoặc tốn thêm khoản không tính trước',
    'xau-ro': '{moc} chuyện nhà cửa của bạn khó xong, làm vội là dễ mất tiền',
  },
  khoe: {
    'tot-ro': '{moc} người bạn khoẻ ra, ăn ngủ được và làm việc có sức',
    tot: '{moc} sức khoẻ của bạn khá hơn, có mệt thì nghỉ một hôm là lại',
    'hai-mat': '{moc} bạn khoẻ đủ để làm nhiều, và cũng vì làm nhiều quá nên hay mệt',
    'tu-lam': '{moc} bạn dễ làm quá sức, tới lúc người mệt mới chịu dừng',
    'co-nguoi-giup': '{moc} bạn có ốm vặt thì cũng tìm ra nguyên nhân sớm và chữa được',
    'khong-dong': '{moc} sức khoẻ của bạn không có gì khác trước',
    xau: '{moc} bạn hay mệt vặt, ngủ không đủ là thấy ngay',
    'xau-ro': '{moc} sức khoẻ của bạn kém đi thấy rõ, chỗ nào đau hoài thì đi khám cho biết',
  },
  chaMe: {
    'tot-ro': '{moc} cha mẹ bạn có chuyện vui, và cha mẹ với bạn cũng gần nhau hơn',
    tot: '{moc} chuyện cha mẹ dễ chịu hơn, nói với nhau được nhiều hơn',
    'hai-mat': '{moc} cha mẹ giúp bạn được việc này, đổi lại bạn phải nghe theo ở việc khác',
    'tu-lam': '{moc} cha mẹ muốn bạn làm theo ý cha mẹ, nói qua nói lại là dễ căng',
    'co-nguoi-giup': '{moc} chuyện cha mẹ có người cùng lo với bạn, nên bạn đỡ phải chạy một mình',
    'khong-dong': '{moc} chuyện cha mẹ không có gì đáng lo thêm',
    xau: '{moc} cha mẹ dễ mệt hoặc có chuyện buồn, bạn phải để ý nhiều hơn',
    'xau-ro': '{moc} chuyện cha mẹ khiến bạn lo thật, cần có mặt bạn nhiều hơn',
  },
  sep: {
    'tot-ro': '{moc} sếp tin bạn hơn hẳn, có việc tốt thì nhớ tới bạn trước',
    tot: '{moc} bạn với sếp làm việc dễ hơn, nói ra có người nghe',
    'hai-mat': '{moc} sếp cho bạn cơ hội mà cũng đòi hỏi nhiều, nhận rồi mới thấy nặng',
    'tu-lam': '{moc} sếp muốn việc phải đúng ý sếp, bạn làm khác đi là bị hỏi ngay',
    'co-nguoi-giup': '{moc} sếp không khó với bạn, có lúc còn nói đỡ cho bạn một câu',
    'khong-dong': '{moc} giữa bạn với sếp không có gì thay đổi, vẫn như trước giờ',
    xau: '{moc} bạn với sếp dễ có chuyện không vừa lòng, làm đúng mà vẫn bị hỏi',
    'xau-ro': '{moc} bạn với sếp căng thật, và phần thiệt hơn thường là bạn chịu',
  },
  con: {
    'tot-ro': '{moc} con cái cho bạn nhiều chuyện vui, con khá lên thấy rõ',
    tot: '{moc} chuyện con cái dễ chịu hơn, con chịu nghe và chịu nói',
    'hai-mat': '{moc} con làm bạn vui mà cũng làm bạn tốn công tốn của',
    'tu-lam': '{moc} con có ý riêng và muốn tự quyết, bạn càng ép thì con càng cãi',
    'co-nguoi-giup': '{moc} chuyện con cái có người phụ bạn, con cũng ngoan',
    'khong-dong': '{moc} chuyện con cái không có gì mới, con vẫn ăn học như thường',
    xau: '{moc} con dễ làm bạn lo, thường là chuyện học hoặc chuyện con giấu không nói',
    'xau-ro': '{moc} chuyện con cái làm bạn nhọc lòng thật, và mắng thì không giải quyết được',
  },
  hun: {
    'tot-ro': '{moc} làm chung với người khác thì có lời, mà người ta cũng thật lòng với bạn',
    tot: '{moc} chuyện hùn hạp làm được, ai lo phần nấy',
    'hai-mat': '{moc} làm chung thì có tiền, mà cũng có cãi nhau vì tiền',
    'tu-lam': '{moc} chuyện làm chung chạy được là nhờ bạn đứng mũi chịu sào',
    'co-nguoi-giup': '{moc} làm chung thì lời không nhiều, được cái người ta sòng phẳng',
    'khong-dong': '{moc} chuyện hùn hạp chưa có gì để nói, chưa lời mà cũng chưa lỗ',
    xau: '{moc} chuyện hùn hạp dễ có chỗ không rõ ràng, tới lúc chia mới thấy',
    'xau-ro': '{moc} hùn vốn thì bạn dễ thiệt, tiền bỏ vào khó lấy ra',
  },
  ban: {
    'tot-ro': '{moc} bạn được nhờ người quanh mình nhiều, có việc là có người tới giúp',
    tot: '{moc} bạn với người quanh mình hợp nhau hơn, nhờ gì cũng dễ nói',
    'hai-mat': '{moc} có người giúp bạn thật, và cũng có người dựa vào bạn hơi nhiều',
    'tu-lam': '{moc} trong nhóm bạn là người phải đứng ra lo, người khác làm theo',
    'co-nguoi-giup': '{moc} quanh bạn ít người mà được việc, cần thì có một người thật lòng',
    'khong-dong': '{moc} chuyện bạn bè, đồng nghiệp của bạn vẫn như trước, không thêm ai mà cũng không mất ai',
    xau: '{moc} bạn dễ mất lòng nhau với người quen, thường vì tiền hoặc vì một câu nói',
    'xau-ro': '{moc} bạn dễ bị người quen làm mình thiệt, có người phải giữ khoảng cách',
  },
  anhEm: {
    'tot-ro': '{moc} anh chị em giúp nhau được việc lớn, trong nhà vui hơn',
    tot: '{moc} anh chị em gần nhau hơn, có việc thì gọi là tới',
    'hai-mat': '{moc} anh chị em giúp nhau thật, mà tính toán với nhau cũng thật',
    'tu-lam': '{moc} trong nhà có anh chị em muốn đứng ra quyết hết, bạn góp ý là dễ cãi nhau',
    'co-nguoi-giup': '{moc} anh chị em không giúp được nhiều tiền của, nhưng góp cho bạn lời khuyên đúng',
    'khong-dong': '{moc} chuyện anh chị em không có gì mới, ai lo phần nhà nấy',
    xau: '{moc} anh chị em dễ giận nhau, thường vì chuyện tiền hoặc chuyện chung của nhà',
    'xau-ro': '{moc} chuyện anh chị em căng thật, có việc phải ngồi lại nói cho rõ',
  },
  di: {
    'tot-ro': '{moc} bạn đi ra ngoài thì được việc, càng đi càng gặp người giúp mình',
    tot: '{moc} chuyện đi lại của bạn suôn sẻ, đi về có kết quả',
    'hai-mat': '{moc} bạn đi xa thì được việc, nhưng tốn kém và mệt người',
    'tu-lam': '{moc} bạn phải đi nhiều, và chuyến nào cũng tự mình lo',
    'co-nguoi-giup': '{moc} bạn đi đâu cũng có người chỉ dẫn, nên lạ chỗ mà không lạc',
    'khong-dong': '{moc} bạn chưa có chuyến đi nào lớn, chủ yếu vẫn ở chỗ đang ở',
    xau: '{moc} chuyện đi xa của bạn dễ trục trặc, hẹn rồi đổi hoặc thiếu giấy tờ',
    'xau-ro': '{moc} bạn đi xa thì vất vả, tốn tiền mà việc chưa chắc xong',
  },
  long: {
    'tot-ro': '{moc} trong lòng bạn nhẹ hơn nhiều, có thời gian cho thứ mình thích',
    tot: '{moc} bạn thấy dễ chịu hơn, ngủ được và bớt lo vặt',
    'hai-mat': '{moc} bạn có chuyện vui mà đầu óc vẫn chưa chịu nghỉ',
    'tu-lam': '{moc} bạn tự đặt cho mình nhiều việc quá, nên khó mà ngồi không',
    'co-nguoi-giup': '{moc} bạn có người để nói chuyện, nên buồn cũng không buồn lâu',
    'khong-dong': '{moc} trong lòng bạn không có gì xáo trộn, ngày nào lo việc ngày đó',
    xau: '{moc} bạn hay nghĩ ngợi, có chuyện để trong lòng mà chưa nói với ai',
    'xau-ro': '{moc} bạn mệt trong lòng thật, và cố tỏ ra bình thường thì càng mệt',
  },
};

/**
 * Câu đầu của câu trả lời, đã có mốc và dấu chấm. `moc` viết như trong câu: "năm 2027", "tháng này".
 * Hai cách nói thay nhau theo mốc: năm liền nhau, tháng liền nhau không gặp lại cùng một câu, mà hỏi lại
 * đúng mốc cũ thì vẫn ra câu cũ.
 */
export function cauTraLoi(nhom: NhomChuyen, ma: MaHan, moc: string): string {
  const tong = [...moc].reduce((t, c) => t + c.codePointAt(0)!, 0);
  const cau = (tong % 2 ? TRA_LOI : TRA_LOI_KHAC)[nhom][ma].replace('{moc}', moc);
  return `${cau[0].toUpperCase()}${cau.slice(1)}.`;
}
