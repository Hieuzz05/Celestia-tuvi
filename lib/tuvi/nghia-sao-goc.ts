/**
 * SAO GỐC Ở TỪNG CUNG, nói bằng chuyện đời (CELES-120). Dùng cho câu hỏi về cả đời: giàu nghèo, nhà cửa,
 * sức khoẻ, đi xa, tinh thần. Công việc và các cung người thân đọc bằng nét của sao (`net-chinh-tinh.ts`).
 *
 * Mỗi câu nối thẳng sau "… nằm ở cung X: ", nên phải là lời người nói được với nhau, không nhãn chấm điểm.
 * `chu` là nguyên văn trong "Tử Vi đẩu số toàn thư" (Vũ Tài Lục), `hs` là "Tử Vi hàm số" (Nguyễn Phát Lộc);
 * `scripts/test-ke-goc.ts` soát từng chữ khi máy có kho sách. Bệnh nặng, chết chóc trong sách thì không chép.
 */

export type MatGoc = 'tien' | 'nha' | 'khoe' | 'di' | 'phuc';

export interface CauSao {
  cau: string;
  chu?: string;
  hs?: string;
}

/** Không có `ham` nghĩa là sách không nói riêng, đọc như khi sáng */
export type SaoOCung = Record<string, { sang: CauSao; ham?: CauSao }>;

export const SAO_O_CUNG: Record<MatGoc, SaoOCung> = {
  tien: {
    'Tử Vi': {
      sang: { cau: 'trong tay thường có của, ít khi thiếu tiền lo việc', chu: 'Có sao Tử Vi thóc gạo đầy kho' },
      ham: { cau: 'có tiền nhưng khó dư ra nhiều', chu: 'bị Dương Đà, Linh Hỏa bất vượng' },
    },
    'Thiên Cơ': {
      sang: { cau: 'tiền đến từ cái đầu, phải tính toán và xoay nhiều cách mới ra', chu: 'Có sao Thiên Cơ lao tâm phí lực tính toán mới sinh tài' },
      ham: { cau: 'tính đủ đường mới ra tiền, mà làm ăn vẫn có lần hụt vốn', chu: 'làm ăn dễ thất bại' },
    },
    'Thái Dương': {
      sang: { cau: 'kiếm được và chi tiêu cũng thoải mái', chu: 'Có sao Thái Dương nhập miếu no đủ sung túc' },
      ham: { cau: 'kiếm tiền vất vả, làm nhiều mà cầm về ít', chu: 'hãm địa vất vả khốn khó' },
    },
    'Vũ Khúc': {
      sang: { cau: 'có tay kiếm tiền, làm ăn là ra của', chu: 'Hữu Cự vạn gia tư' },
      ham: { cau: 'tiền vào tay này lại ra tay kia', chu: 'tiền vào tay phải ra tay trái' },
    },
    'Thiên Đồng': {
      sang: { cau: 'tự tay làm nên, tiền về muộn chứ không sớm', chu: 'Có sao Thiên Đồng tay trắng gây cơ đồ, phát đạt muộn' },
      ham: { cau: 'tiền lúc nhiều lúc ít, khá được một đoạn lại chững', chu: 'tài khí lúc tiến lúc thoái' },
    },
    'Liêm Trinh': {
      sang: { cau: 'giỏi xoay sở, kiếm được tiền ở những chỗ người khác thấy rối', chu: 'nước đục buông câu phát tài sinh lợi' },
      ham: { cau: 'có lúc được một món lớn, rồi mất cũng nhanh', chu: 'hoạnh phát hoạnh phá' },
    },
    'Thiên Phủ': {
      sang: { cau: 'có của ăn của để, biết giữ tiền', chu: 'Có sao Thiên Phúc no ấm' },
      ham: { cau: 'có tiền nhưng khi được khi mất, khó đoán trước', chu: 'Hỏa Linh, Không Kiếp thành bại vô thường' },
    },
    'Thái Âm': {
      sang: { cau: 'tiền gom dần rồi thành khoản lớn', chu: 'Có sao Thái Âm nhập miếu tiền bạc đầy kho' },
      ham: { cau: 'tiền khó gom lại một chỗ', chu: 'ở hãm địa tiền tài nan tụ' },
    },
    'Tham Lang': {
      sang: { cau: 'thỉnh thoảng trúng một món lớn', chu: 'Có sao Tham Lang miếu vượng dễ hoạnh phát' },
      ham: { cau: 'muốn nhiều thứ mà tiền giữ lại được thì ít', chu: 'hãm địa bần cùng' },
    },
    'Cự Môn': {
      sang: { cau: 'từ tay trắng làm ra tiền, nhưng dễ mất vì chủ quan, tính không kỹ', chu: 'Có sao Cự Môn tay trắng làm giàu' },
      ham: { cau: 'làm đủ nghề, nói nhiều mới ra tiền', chu: 'cùng Thiên Cơ làm đủ nghề' },
    },
    'Thiên Lương': {
      sang: { cau: 'tiền bạc đủ đầy, ít khi phải chạy vạy', chu: 'Có sao Thiên Lương nhập miếu thượng đẳng phú quí' },
      ham: { cau: 'làm ăn vất vả mới đủ tiêu', chu: 'hãm địa làm ăn vất vả' },
    },
    'Thiên Tướng': {
      sang: { cau: 'đủ ăn đủ tiêu, ít khi phải lo bữa mai', chu: 'Có sao Thiên Tướng phú túc' },
      ham: { cau: 'làm trăm nghề mới gom được tiền', chu: 'làm cả trăm nghề kiếm tiền' },
    },
    'Thất Sát': {
      sang: { cau: 'tay trắng làm nên, tiền về từng đợt lớn chứ không đều', chu: 'cùng Thất Sát tay trắng làm nên' },
    },
    'Phá Quân': {
      sang: { cau: 'kiếm tiền dễ mà tiêu cũng mạnh tay', chu: 'Có sao Phá Quân cư Tí Ngọ nhiều tiền bạc dễ kiếm' },
      ham: { cau: 'tiền vào bao nhiêu cũng khó giữ lại', chu: 'ở hãm địa bất tụ' },
    },
  },
  nha: {
    'Tử Vi': {
      sang: { cau: 'có nhà đất đàng hoàng', chu: 'Có sao Tử Vi ruộng vườn tốt tươi' },
      ham: { cau: 'mua được nhà đất rồi có lúc lại phải bán', chu: 'lúc còn lúc bán' },
    },
    'Thiên Cơ': {
      sang: { cau: 'nhà cửa do tự tay bạn lo, ít nhờ được của cha mẹ', chu: 'Có sao Thiên Cơ tự mình gây dựng nhà cửa' },
      ham: { cau: 'có nhà rồi dễ phải đổi sang chỗ nhỏ hơn', chu: 'trước lớn sau nhỏ' },
    },
    'Thái Dương': {
      sang: { cau: 'dễ được thừa hưởng nhà đất trong nhà', chu: 'Có sao Thái Dương nhập miếu thừa hưởng tổ nghiệp' },
      ham: { cau: 'nhà đất của gia đình khó tới tay, phải tự gom', chu: 'làm hư tổ nghiệp' },
    },
    'Vũ Khúc': {
      sang: { cau: 'được hưởng nhà đất của ông bà cha mẹ', chu: 'Có sao Vũ Khúc đơn cư vượng địa được hưởng di sản lớn của ông cha' },
      ham: { cau: 'nhà đất ông bà để lại khó giữ được lâu', chu: 'hãm địa phá nghiệp' },
    },
    'Thiên Đồng': {
      sang: { cau: 'lúc trẻ có ít, về sau nhiều dần', chu: 'Có sao Thiên Đồng trước ít sau nhiều' },
      ham: { cau: 'chuyện nhà cửa tới chậm hơn bạn mong', chu: 'cùng Cự Môn kém' },
    },
    'Liêm Trinh': {
      sang: { cau: 'khó nhờ nhà đất ông bà, phải tự gây dựng', chu: 'Có sao Liêm Trinh phá tổ nghiệp' },
      ham: { cau: 'có nhà đất rồi cũng khó giữ được lâu', chu: 'cùng Tham Lang gìn giữ không được bao lâu' },
    },
    'Thiên Phủ': {
      sang: { cau: 'có duyên với đất cát, mua được là giữ được', chu: 'Có sao Thiên Phủ nhiều đất cát vườn ruộng' },
    },
    'Thái Âm': {
      sang: { cau: 'có duyên với nhà đất, nhà ở thường rộng', chu: 'Có sao Thái Âm nhập miếu nhà cao cửa rộng' },
      ham: { cau: 'phải dời chỗ ở nhiều lần rồi mới ổn định', chu: 'suốt đời lêu bêu' },
    },
    'Tham Lang': {
      sang: { cau: 'về sau mới có nhà ưng ý', chu: 'miếu vượng về sau mới hay' },
      ham: { cau: 'nhà đất cha mẹ để lại khó giữ', chu: 'Có sao Tham Lang hãm phá tổ nghiệp' },
    },
    'Cự Môn': {
      sang: { cau: 'có dịp mua được nhà đất rất nhanh', chu: 'Có sao Cự Môn miếu vượng hoạnh phát' },
      ham: { cau: 'hay khổ vì chuyện nhà đất, dễ tranh cãi giấy tờ', chu: 'hãm địa sẽ khốn khổ vì chuyện nhà cửa ruộng vườn' },
    },
    'Thiên Tướng': {
      sang: { cau: 'có chỗ ở tử tế, ít phải lo chuyện nhà cửa', chu: 'Có sao Thiên Tướng miếu vượng tốt' },
    },
    'Thiên Lương': {
      sang: { cau: 'dễ được hưởng nhà đất của gia đình', chu: 'Có sao Thiên Lương nhập miếu vượng tổ nghiệp' },
      ham: { cau: 'ban đầu chật vật chuyện chỗ ở, về sau mới khá', chu: 'ban đầu gian truân sau tốt' },
    },
    'Thất Sát': {
      sang: { cau: 'nhà cửa do tự tay bạn làm nên', chu: 'cùng Thất Sát tự gây dựng' },
    },
    'Phá Quân': {
      sang: { cau: 'giữ được và làm thêm được nhà đất của gia đình', chu: 'Có sao Phá Quân ở Tí Ngọ tổ nghiệp vinh xương' },
      ham: { cau: 'dễ phải bán nhà đất ông bà để lại', chu: 'cùng Phá Quân đại hao bán hết của cải của tổ tiên' },
    },
  },
  khoe: {
    'Tử Vi': { sang: { cau: 'ít khi ốm nặng', chu: 'Có sao Tử Vi ít tai họa tật bệnh hiểm nghèo' } },
    'Thiên Cơ': {
      sang: { cau: 'hồi nhỏ hay ốm, lớn lên đỡ dần', chu: 'Có sao Thiên Cơ lúc còn nằm trong nôi đã lắm tật bệnh' },
      ham: { cau: 'hay đau mỏi chân tay, mắt cũng dễ đau', chu: 'tứ chi dễ suội bại hay đau mắt' },
    },
    'Thái Dương': { sang: { cau: 'hay đau đầu', chu: 'Có sao Thái Dương hay đau đầu' } },
    'Vũ Khúc': { sang: { cau: 'tay chân dễ trầy xước, va quệt', chu: 'tay chân đầu mặt dễ bị sẹo' } },
    'Thiên Đồng': {
      sang: { cau: 'ít bệnh, có chăng là chuyện ăn uống, tiêu hoá', chu: 'Có sao Thiên Đồng ít tật bệnh tai hoạ' },
      ham: { cau: 'bụng dạ yếu, ăn uống thất thường là biết ngay', hs: 'Thiên Đồng chỉ toàn thể bộ máy tiêu hóa' },
    },
    'Liêm Trinh': { sang: { cau: 'hồi nhỏ hay ốm, da dễ nổi mụn nhọt', chu: 'Có sao Liêm Trinh thủa đang ăn sữa đã lắm tật' } },
    'Thiên Phủ': { sang: { cau: 'người khoẻ, có ốm cũng mau qua', chu: 'Có sao Thiên Phủ mạnh khỏe, gặp tai nạn dễ cứu' } },
    'Thái Âm': {
      sang: { cau: 'người khoẻ, ít bệnh vặt', chu: 'Có sao Thái Âm vượng địa mạnh khoẻ vô tật bệnh' },
      ham: { cau: 'dễ cảm, dễ ho, trở trời là biết', chu: 'hãm địa hay lao phổi' },
    },
    'Tham Lang': {
      sang: { cau: 'người khoẻ, ít khi phải nằm một chỗ', chu: 'cùng Tham Lang miếu vượng khoẻ mạnh' },
      ham: { cau: 'mắt là chỗ yếu, nên giữ sớm', chu: 'cùng Tham Lang hãm địa nhãn tật' },
    },
    'Cự Môn': { sang: { cau: 'mắt và tai là hai chỗ nên giữ', chu: 'nên cẩn thận con mắt, cái tai' } },
    'Thiên Tướng': { sang: { cau: 'ít tai nạn, nhưng da dễ mẩn ngứa', chu: 'Có sao Thiên Tướng ít tai nạn, thường có bệnh sũng da' } },
    'Thiên Lương': { sang: { cau: 'có ốm cũng mau khỏi, dễ gặp đúng thầy đúng thuốc', hs: 'đây là một sao giải bệnh rất hiệu lực' } },
    'Thất Sát': { sang: { cau: 'hồi nhỏ hay ngã, lớn lên vẫn dễ va chạm', chu: 'Có sao Thất Sát lúc bé lắm tai nạn' } },
    'Phá Quân': { sang: { cau: 'da dễ có chuyện, hồi nhỏ hay ghẻ lở', chu: 'Có sao Phá Quân trẻ con ghẻ lở' } },
  },
  di: {
    'Tử Vi': {
      sang: { cau: 'ra ngoài hay gặp người giúp', chu: 'xuất ngoại được quí nhân phù trợ phát phúc' },
      ham: { cau: 'đi xa hay thấp thỏm, khó thấy thoải mái', chu: 'ra ngoài bất an' },
    },
    'Thiên Cơ': { sang: { cau: 'đi xa thì gặp người giúp, ở nhà lại hay dính lời ra tiếng vào', chu: 'Có sao Thiên Cơ xuất ngoại gặp quí nhân, ở nhà hay mang tiếng thị phi' } },
    'Thái Dương': { sang: { cau: 'phải đi ra ngoài mới khá, ngồi một chỗ là bứt rứt', chu: 'Có sao Thái Dương nên xuất ngoại mới phát phúc, là người không thể tĩnh thủ' } },
    'Vũ Khúc': { sang: { cau: 'đi xa làm ăn thì được, miễn là đừng quyết vội', chu: 'cần tĩnh thủ đừng lật đật lúc cấp bách' } },
    'Thiên Đồng': {
      sang: { cau: 'đi xa có người đỡ đần', chu: 'Có sao Thiên Đồng xuất ngoại có quí nhân phù trợ' },
      ham: { cau: 'đi xa thì phải nghĩ ngợi, cực lòng nhiều', chu: 'Cùng Cự Môn lao tâm khổ trí' },
    },
    'Liêm Trinh': { sang: { cau: 'đi ra ngoài thì được việc, quen được người có vị trí', chu: 'Có sao Liêm Trinh xuất ngoại thông đạt cận quí' } },
    'Thiên Phủ': { sang: { cau: 'đi đâu cũng có người giúp', chu: 'Có sao Thiên Phủ xuất ngoại có quí nhân phù trợ' } },
    'Thái Âm': {
      sang: { cau: 'đi xa gặp người giúp, lại dễ có tiền', chu: 'Có sao Thái Âm nhập miếu xuất ngoại gặp quí nhân' },
      ham: { cau: 'ra ngoài dễ bị người ta nói này nói kia', chu: 'hãm địa chiếu thị phi' },
    },
    'Tham Lang': { sang: { cau: 'đi xa thì vất vả, nhưng cũng hay gặp dịp kiếm được món lớn', chu: 'hay gặp dịp hoạnh tài' } },
    'Cự Môn': { sang: { cau: 'ra ngoài hay mệt vì lời qua tiếng lại', chu: 'Có sao Cự Môn ra ngoài lao tâm bất an' } },
    'Thiên Tướng': { sang: { cau: 'ra ngoài có người nâng đỡ', chu: 'Có sao Thiên Tướng xuất ngoại có người đề bạt, nâng đỡ' } },
    'Thiên Lương': { sang: { cau: 'ra ngoài quen được người có tiếng nói', chu: 'Có sao Thiên Lương xuất ngoại cận quí' } },
    'Thất Sát': { sang: { cau: 'bạn sống ở ngoài nhiều hơn ở nhà', chu: 'Có sao Thất Sát sống ở bên ngoài nhiều hơn sống trong nhà' } },
    'Phá Quân': { sang: { cau: 'đi nhiều và vất vả, lúc khá lúc không', chu: 'tại ngoại cuộc sống cũng bấp bênh' } },
  },
  phuc: {
    'Tử Vi': {
      sang: { cau: 'được sống thảnh thơi, có của để hưởng', chu: 'Có sao Tử Vi hưởng phúc an lạc' },
      ham: { cau: 'hay lo nghĩ, có rồi vẫn thấy chưa vui', chu: 'cùng Phá Quân lo nghĩ buồn phiền' },
    },
    'Thiên Cơ': { sang: { cau: 'đầu óc ít khi chịu nghỉ, nhưng rồi vẫn có cái để hưởng', chu: 'cùng Thiên Cơ hưởng phúc chung thân' } },
    'Thái Dương': {
      sang: { cau: 'gặp chuyện xấu rồi vẫn có cái may đi kèm', chu: 'hoạ trung gặp phúc' },
      ham: { cau: 'hay lo, hay phiền lòng', chu: 'cùng Cự Môn lo phiền' },
    },
    'Vũ Khúc': {
      sang: { cau: 'thoải mái với những gì mình có', chu: 'Có sao Vũ Khúc nhập miếu an nhiên hưởng phúc' },
      ham: { cau: 'hay lo phiền, khó yên lòng', chu: 'hãm địa lo phiền' },
    },
    'Thiên Đồng': {
      sang: { cau: 'dễ vui, dễ thoải mái', chu: 'Có sao Thiên Đồng an ổn sung sướng' },
      ham: { cau: 'trong lòng buồn nhiều hơn vui', chu: 'cùng Cự Môn nhiều buồn hơn vui' },
    },
    'Liêm Trinh': {
      sang: { cau: 'lúc bí nhất lại có lối ra', chu: 'lúc bí lại thông' },
      ham: { cau: 'hay bồn chồn, khó ngồi không', chu: 'cùng Phá Quân bất an' },
    },
    'Thiên Phủ': {
      sang: { cau: 'sống thong thả', chu: 'Có sao Thiên Phủ an tĩnh hưởng phúc' },
      ham: { cau: 'lúc nào cũng thấy còn việc phải lo', chu: 'lao khổ độ nhật' },
    },
    'Thái Âm': {
      sang: { cau: 'sống tình cảm, có cái để hưởng về sau', chu: 'cùng Thái Âm hưởng phúc' },
    },
    'Tham Lang': { sang: { cau: 'hay lo hay tính, đầu óc ít lúc nghỉ', chu: 'Có sao Tham Lang lao tâm khổ tứ' } },
    'Cự Môn': { sang: { cau: 'làm nhiều, nghĩ nhiều, lòng khó thảnh thơi', chu: 'Có sao Cự Môn lao lực bất an' } },
    'Thiên Tướng': { sang: { cau: 'sống thong thả, ít để bụng', chu: 'Có sao Thiên Tướng an dật hưởng phúc' } },
    'Thiên Lương': { sang: { cau: 'sống nhẹ nhàng, ít chuyện phiền', chu: 'cùng Thiên Lương thanh nhàn' } },
    'Thất Sát': {
      sang: { cau: 'lúc trẻ vất vả, về sau thong thả hơn', chu: 'trước vất vả sau an nhàn' },
      ham: { cau: 'lo nhiều, làm nhiều, ít khi thấy đủ', chu: 'lao tâm phí lực' },
    },
    'Phá Quân': { sang: { cau: 'lo nhiều, làm nhiều, khó ngồi không', chu: 'Có sao Phá Quân lao tâm phí lực' } },
  },
};

/**
 * Sao đi kèm làm chuyện tốt lên hay khó thêm. `nguoi` là các cung người thân.
 * `khoe` theo sách nói về Tật Ách: Hàm số 2708 (Không Kiếp), 3079 (Hỏa Linh), 2674 (Tả Hữu là sao giải);
 * Vũ Tài Lục 1353–1370 (Kình Đà); phú Lê Quý Đôn 210–211 (Khôi Việt, Lộc Tồn).
 */
export type MatPhu = 'tien' | 'nha' | 'viec' | 'nguoi' | 'khoe' | 'chung';

export const SAO_KEM: { sao: string[]; tot: boolean; cau: Record<MatPhu, string>; chu: string }[] = [
  {
    sao: ['Địa Không', 'Địa Kiếp'], tot: false, chu: 'Không Kiếp thành bại vô thường',
    cau: {
      tien: 'đang có tiền thì hay mất một khoản vì chuyện không ngờ', nha: 'có lần sắp mua được nhà lại hỏng vào phút cuối',
      viec: 'đang làm tốt thì có lúc phải bỏ ngang, bắt đầu lại', nguoi: 'có quãng xa nhau hoặc mất liên lạc', khoe: 'cần để ý đường hô hấp và da, dễ ho lâu hoặc nổi mụn nhọt', chung: 'có những chuyện sắp được rồi lại thôi',
    },
  },
  {
    sao: ['Kình Dương', 'Đà La'], tot: false, chu: 'bị Dương Đà, Linh Hỏa, Không Kiếp thành bại vô thường',
    cau: {
      tien: 'phải làm vất vả mới có, và dễ bị chậm trả', nha: 'mua bán, sửa sang nhà cửa hay phải làm lại',
      viec: 'hay phải tranh giành, việc xong chậm hơn dự tính', nguoi: 'hay cãi vặt, mỗi người giữ một ý', khoe: 'hay đau đầu, mỏi hoặc tê tay chân', chung: 'việc gì cũng phải mất công hơn người khác một chút',
    },
  },
  {
    sao: ['Hỏa Tinh', 'Linh Tinh'], tot: false, chu: 'hoạnh phát cũng hoạnh phá',
    cau: {
      tien: 'tiền đến nhanh mà đi cũng nhanh', nha: 'chuyện nhà cửa hay quyết vội rồi tiếc',
      viec: 'nóng lên là làm luôn, có lần phải trả giá', nguoi: 'nóng lên là to tiếng, nguội cũng nhanh', khoe: 'hay nóng trong người, căng thẳng là mất ngủ', chung: 'chuyện tới nhanh, ít cho bạn thời gian nghĩ',
    },
  },
  {
    sao: ['Lộc Tồn'], tot: true, chu: 'Có sao Lộc Tồn tiền bạc đến tự nhiên ít mất công lao khó nhọc',
    cau: {
      tien: 'luôn có một khoản để dành, không tới mức trắng tay', nha: 'giữ được nhà đất gia đình để lại',
      viec: 'việc đều, thu nhập ít khi đứt', nguoi: 'có đỡ nhau về tiền bạc, nhưng hơi giữ ý', khoe: 'lúc ốm thường gặp đúng thầy, đúng thuốc', chung: 'lúc khó vẫn còn cái để dựa vào',
    },
  },
  {
    sao: ['Tả Phù', 'Hữu Bật'], tot: true, chu: 'gặp nhiều quí nhân giúp đỡ',
    cau: {
      tien: 'có người cùng làm, cùng góp', nha: 'chuyện nhà cửa có người thân đỡ một tay',
      viec: 'có đồng nghiệp chịu làm cùng', nguoi: 'lúc cần là có mặt', khoe: 'lúc ốm có người chăm, đỡ được nhiều', chung: 'lúc khó thường có người đứng ra giúp',
    },
  },
  {
    sao: ['Thiên Khôi', 'Thiên Việt'], tot: true, chu: 'Có sao Khôi Việt sống trong sự thanh cao mà vẫn phong túc',
    cau: {
      tien: 'hay được người lớn tuổi chỉ cho chỗ kiếm tiền', nha: 'mua bán nhà có người rành chỉ cho',
      viec: 'có người trên để mắt và nâng đỡ', nguoi: 'có người chịu nói đỡ, chịu chỉ bảo', khoe: 'lúc ốm hay có người chỉ cho đúng chỗ chữa', chung: 'hay gặp người chỉ đúng chỗ, đúng lúc',
    },
  },
];
