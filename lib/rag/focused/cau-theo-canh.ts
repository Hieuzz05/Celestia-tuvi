import type { NhomChuyen } from '@/lib/tuvi/nghia-sao-hoa';
import type { MaHan } from '@/lib/tuvi/tu-hoa-lop';
import type { TinNhan } from '@/lib/ai/prompt';

/**
 * Cùng là hỏi việc làm nhưng người vừa mất việc và người muốn bỏ việc ra mở quán cần hai câu trả lời khác
 * nhau. Kết quả vẫn là mã của lá số, ở đây chỉ chọn câu nói đúng cảnh của người hỏi.
 */
export type Canh = 'mat-viec' | 'ra-rieng';

const MAT_VIEC = /(?<![\p{L}])(?:mất việc|thất nghiệp|bị (?:cho |công ty )?(?:nghỉ việc|thôi việc|sa thải|đuổi việc)|(?:đang |vẫn )?(?:không|chưa) có việc(?: làm)?)(?![\p{L}])/iu;
const RA_RIENG = /(?<![\p{L}])(?:mở (?:một |cái |thêm )?(?:quán|tiệm|shop|cửa hàng|công ty|xưởng|văn phòng|phòng khám)|khởi nghiệp|ra (?:làm |mở )?riêng|tự (?:làm chủ|kinh doanh|mở)|làm chủ)(?![\p{L}])/iu;

export function canhCuaCau(cau: string, nhom: NhomChuyen | null): Canh | null {
  if (nhom !== 'viec' && nhom !== 'tien') return null;
  if (RA_RIENG.test(cau)) return 'ra-rieng';
  return nhom === 'viec' && MAT_VIEC.test(cau) ? 'mat-viec' : null;
}

const CO_VIEC_ROI = /(?<![\p{L}])(?:đi làm (?:lại|rồi)|có việc (?:mới|rồi|làm rồi)|(?:mới|vừa) (?:nhận việc|vào làm|đi làm)|nhận việc rồi|đang đi làm|đang làm (?:ở|cho|tại))(?![\p{L}])/iu;

/**
 * Cảnh của người hỏi đọc từ cả đoạn nói chuyện: ai đã nói mình thất nghiệp ở câu một thì câu ba vẫn đang thất
 * nghiệp. Đi từ câu mới về câu cũ, gặp câu "có việc rồi" trước thì thôi.
 */
export function canhCuaHoiThoai(cau: string, nhom: NhomChuyen | null, lichSu: readonly TinNhan[]): Canh | null {
  const nay = canhCuaCau(cau, nhom);
  if (nay || (nhom !== null && nhom !== 'viec')) return nay;
  for (const c of [cau, ...lichSu.filter((t) => t.vaiTro === 'nguoi-dung').map((t) => t.noiDung).reverse()]) {
    if (CO_VIEC_ROI.test(c)) return null;
    if (MAT_VIEC.test(c)) return 'mat-viec';
  }
  return null;
}

export const TRA_LOI_THEO_CANH: Record<Canh, Record<MaHan, string>> = {
  'mat-viec': {
    'tot-ro': '{moc} bạn dễ có việc trở lại, còn có chỗ để mà chọn',
    tot: '{moc} bạn tìm được việc, không phải đợi quá lâu',
    'hai-mat': '{moc} bạn có việc mới, nhưng khó được ngay chỗ vừa ý',
    'tu-lam': '{moc} bạn có việc trở lại nhờ tự đi tìm, ngồi đợi người ta gọi thì lâu',
    'co-nguoi-giup': '{moc} bạn dễ có người giới thiệu việc, nên hỏi những người từng làm chung',
    'khong-dong': '{moc} chưa thấy việc mới tự tìm tới, bạn phải chủ động đi tìm',
    xau: '{moc} tìm việc còn chậm, bạn nên tính sẵn tiền sinh hoạt cho mấy tháng',
    'xau-ro': '{moc} tìm việc khó, dễ phải nhận tạm một việc chưa ưng trong lúc chờ',
  },
  'ra-rieng': {
    'tot-ro': '{moc} bạn ra làm riêng được, tự làm có lợi cho bạn hơn đi làm thuê',
    tot: '{moc} bạn ra làm riêng được, làm ăn có khách',
    'hai-mat': '{moc} bạn mở thì có khách, có tiền vào, nhưng cũng phải mất một khoản, nên làm nhỏ trước đã',
    'tu-lam': '{moc} bạn mở được, nhưng phải tự gánh gần hết, đừng trông vào người làm chung',
    'co-nguoi-giup': '{moc} bạn mở nhỏ thì được, có người chỉ cho cách làm',
    'khong-dong': '{moc} chuyện mở ra làm riêng không có gì cản mà cũng không có ai đỡ thêm, được hay không là ở vốn và khách của bạn',
    xau: '{moc} bạn chưa nên bỏ chỗ đang làm để mở riêng, mở lúc này dễ ít khách mà tiền mặt bằng vẫn phải trả',
    'xau-ro': '{moc} bạn đừng bỏ chỗ đang làm để mở riêng, dễ mất nhiều hơn được',
  },
};

export function cauTheoCanh(canh: Canh, ma: MaHan, moc: string): string {
  const cau = TRA_LOI_THEO_CANH[canh][ma].replace('{moc}', moc);
  return `${cau[0].toUpperCase()}${cau.slice(1)}.`;
}

/** Vợ chồng, người yêu đang cãi nhau: câu hỏi nằm ở chuyện hai người dù không có chữ "tình cảm" nào */
const CAI_NHAU = /(?<![\p{L}])(?:cãi (?:nhau|vã|cọ|lộn)|lục đục|giận (?:nhau|dỗi)|chiến tranh lạnh|xích mích)(?![\p{L}])/iu;
const NGUOI_YEU_THUONG = /(?<![\p{L}])(?:vợ|chồng|người yêu|bạn trai|bạn gái|ny)(?![\p{L}])/iu;
export const laCaiNhau = (cau: string): boolean => CAI_NHAU.test(cau) && NGUOI_YEU_THUONG.test(cau);
