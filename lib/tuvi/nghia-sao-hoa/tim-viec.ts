/**
 * CHUYỆN CÔNG VIỆC CỦA NGƯỜI ĐANG TÌM VIỆC (CEL-211, 31/12/2026).
 *
 * Cột `viec` của kho viết cho người đang đi làm: "cấp trên nhắc nhở", "đồng nghiệp làm đỡ". Người vừa nói mình
 * thất nghiệp mà nghe vậy là biết Celes không nghe. Ở đây cùng sao, cùng hoá, cùng nghĩa sách với cột `viec`,
 * chỉ đặt vào cảnh đi tìm việc. Sửa ý ở cột kia thì sửa luôn ở đây. Cùng luật chữ, cùng máy canh.
 */

import type { TenHoa } from '../tu-hoa-han';

export const VIEC_LUC_TIM_VIEC: Record<TenHoa, Record<string, string>> = {
  'Hóa Lộc': {
    'Liêm Trinh': 'hồ sơ, thủ tục nhận việc chạy nhanh, và chỗ mới cho bạn có tiếng nói',
    'Thiên Cơ': 'bạn tìm được việc phải dùng đầu nhiều hơn, có thể khác hẳn việc từng làm',
    'Thiên Đồng': 'việc tới khá nhẹ nhàng, chỉ sợ thấy chỗ đó êm quá rồi thôi không tìm chỗ tốt hơn',
    'Thái Âm': 'bạn hợp chỗ làm ổn định, cần tỉ mỉ hơn là chỗ phải đứng ra trước mọi người',
    'Tham Lang': 'việc tới qua những buổi gặp gỡ, quen thêm người là có thêm chỗ để hỏi',
    'Vũ Khúc': 'chuyện lương nói được thẳng, hợp chỗ gắn với tiền như bán hàng, kế toán, tài chính',
    'Thái Dương': 'bạn được nhận vào chỗ có quyền thật sự, tên bạn đứng đầu một phần việc',
    'Cự Môn': 'phỏng vấn là chỗ bạn làm tốt nhất, nói ra là người ta nhớ',
    'Thiên Lương': 'có người đi trước đưa bạn vào chỗ tốt, hợp việc tư vấn, chăm sóc, dạy dỗ',
    'Phá Quân': 'có việc mới hẳn để làm, nhưng phải bỏ công học lại trước rồi mới thấy kết quả',
  },
  'Hóa Quyền': {
    'Phá Quân': 'bạn làm lại từ đầu ở một chỗ mới, quyền nhiều mà chạy cũng nhiều',
    'Thiên Lương': 'bạn hợp chỗ cần người kiểm tra, duyệt bài, chỉ dẫn người mới',
    'Thiên Cơ': 'bạn tự lên kế hoạch tìm việc và đổi cách tìm cho tới khi được mới thôi',
    'Thiên Đồng': 'bạn được nhận vào chỗ giữ tiền nong, ngân sách, hoặc coi một nhóm nhỏ',
    'Thái Âm': 'nộp nhiều nơi, đi lại nhiều, nhưng cuối cùng có một chỗ là của bạn',
    'Tham Lang': 'bạn muốn tự làm chủ hơn là đi xin việc, và kéo được người theo',
    'Vũ Khúc': 'bạn trả giá được về lương, hoặc phải chọn một trong hai chỗ mà bỏ chỗ nào cũng tiếc',
    'Thái Dương': 'bạn được nhận vào vị trí phụ trách, nói có người nghe',
    'Tử Vi': 'có người trên gọi bạn vào một vị trí cao hơn chỗ cũ',
    'Cự Môn': 'bạn nói có người nghe nên phỏng vấn dễ qua, hợp việc đàm phán, giảng dạy, pháp lý',
  },
  'Hóa Khoa': {
    'Vũ Khúc': 'những việc bạn từng làm được có người ghi nhận, nhờ vậy mà dễ được nhận vào chỗ mới',
    'Tử Vi': 'tên bạn được nhắc tới ở chỗ đang cần người, và có người tiến cử',
    'Văn Xương': 'hồ sơ, bằng cấp giúp bạn được gọi phỏng vấn',
    'Thiên Cơ': 'bạn tìm ra cách tìm việc khôn hơn, không còn gửi hồ sơ khắp nơi',
    'Hữu Bật': 'đồng nghiệp cũ hoặc bạn bè giới thiệu chỗ làm, và giới thiệu thật lòng',
    'Thiên Lương': 'có người đi trước chỉ cho nên nộp vào đâu, chọn sai vẫn kịp đổi',
    'Thái Âm': 'người từng làm chung nói tốt về bạn, chỗ mới nghe được trước khi đọc hồ sơ',
    'Văn Khúc': 'bài viết, sản phẩm bạn từng làm khiến người tuyển nhớ tới bạn',
    'Tả Phù': 'có nhiều người hỏi việc giúp bạn, người này không có chỗ thì người khác có',
  },
  'Hóa Kỵ': {
    'Thái Dương': 'nộp nhiều nơi mà ít chỗ trả lời, có chỗ hẹn rồi lại chọn người khác',
    'Thái Âm': 'chuyện nhận việc dễ bị kéo dài, hẹn báo kết quả rồi lại phải chờ thêm',
    'Liêm Trinh': 'hồ sơ dễ bị trả lại vì thủ tục, hoặc nhận việc rồi mới thấy hợp đồng có điều khoản bất lợi',
    'Cự Môn': 'phỏng vấn dễ lỡ lời, hoặc chỗ cũ nói ra nói vào làm chỗ mới ngại',
    'Thiên Cơ': 'bạn tính tới tính lui giữa mấy hướng, đổi ý liên tục mà chưa chốt được chỗ nào',
    'Văn Khúc': 'có nơi hứa miệng nhận bạn rồi thôi, chưa ký giấy thì chưa chắc',
    'Thiên Đồng': 'tìm việc uể oải, có người mời chỗ hay mà chần chừ rồi lỡ',
    'Văn Xương': 'hồ sơ dễ có lỗi: nhầm số, nhầm hạn nộp, thiếu giấy tờ, phải làm lại',
    'Vũ Khúc': 'lương người ta trả thấp hơn mức bạn cần, hoặc chỗ định nhận bạn lại cắt ngân sách',
    'Tham Lang': 'nhắm nhiều chỗ một lúc nên không chỗ nào tới nơi, hoặc mất một chỗ vì người khác giành trước',
  },
};
