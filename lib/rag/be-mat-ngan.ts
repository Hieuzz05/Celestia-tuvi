import { goiVoiFallback } from '@/lib/ai/fallback';
import type { LaSo } from '@/lib/tuvi/ansao';
import { ngayDuongVietNam } from '@/lib/tuvi/bay-gio';
import { PHUONG_PHAP } from '@/lib/tuvi/phuong-phap';
import { dungGoiBangChung, dungKhoiChoPrompt } from './bang-chung';
import { chonBoiCanh, saoChinhTheoCung, tenCachCucCho } from './boi-canh-la-so';
import { boCauRaLenh, dungChuanNgonNgu } from './chuan-ngon-ngu';

/*
 * A5: bề mặt này có suaCauKeSao() nhưng KHÔNG có suaCauTiengLong(), nên chỉ
 * cắt được luật về tên sao. Bỏ thêm 'cam-tieng-long' ở đây là bỏ luật mà chỉ
 * còn cổng chặn đỡ — và cổng chặn ở bề mặt này nghĩa là thẻ không hiện ra.
 */
const CHUAN_NGON_NGU_NGAN = dungChuanNgonNgu({ khoi: ['mot-ten-sao-moi-cau'] });
import { docObjectJson } from './doc-json';
import { soatNgonNgu } from './ngon-ngu';
import { suaCauKeSao } from './sua-chua';
import { lapKeHoach, type ChuDe } from './planner';
import { nhanDangThucThe } from './thuc-the';
import { truyHoi } from './truy-hoi';
import { chonMauVang, khoiMauVang } from './mau-vang';

/**
 * Hai bề mặt ngắn của Celes, sinh bằng model thay vì ghép từ khuôn câu.
 *
 * Trước đây trang Hôm nay và Hành trình dựng chữ hoàn toàn bằng template. Mở
 * bao nhiêu lần cũng ra một bài, và bài đó là các mẩu dữ kiện nối lại chứ không
 * phải một nhận định. Giờ model viết, nhưng đi qua đúng đường đi của bài dài:
 * chọn dữ kiện theo chủ đề, truy hồi nguồn, bắt trả cấu trúc, kiểm bằng luật.
 *
 * Khác bài dài ở hai chỗ, và cả hai đều do tài liệu khung quy định:
 *
 *  - **§11.1 Home insight**: mục tiêu là một "aha" trong 20-40 giây. Một câu
 *    insight, một câu đời sống, một câu mặt trái. 60-100 từ. Không luận cả lá số.
 *  - **§11.4 Journey**: ba chuyển động — đang mở / đang căng / cần chờ. Nhịp
 *    hành động (Tiến / Giữ / Rà soát / Thu hẹp) KHÔNG do model chọn: nó đếm
 *    được từ tương quan cát/hung nên để luật quyết, model chỉ viết phần chữ.
 *
 * Cả hai đều có thể trả null. Lớp gọi phải giữ đường lùi về chữ tất định — hết
 * hạn mức model không được phép làm trắng trang chủ.
 */

export const PHIEN_BAN_BE_MAT_NGAN = '2026.12.1';

function nenChung(): string {
  return `BỐN NGUỒN SỰ THẬT, THEO THỨ TỰ:
1. DỮ KIỆN LÁ SỐ (mã F###) — do engine tính. Bất khả xâm phạm: không thêm sao, không đổi cung.
2. NGUỒN THAM CHIẾU (mã E###) — học thuyết Tử Vi. Mọi khẳng định chuyên môn phải dựa vào đây.
3. Kiến thức chung của bạn — chỉ cho ngôn ngữ đời thường, KHÔNG thay cho mục 2.

BỐN LUẬT CỨNG:
- KHÔNG chép lại danh sách sao từ dữ kiện. Người đọc không cần bản kê sao.
- Tối đa MỘT tên sao trong một câu, và chỉ khi nó giải thích được điều vừa nói bằng lời thường.
- KHÔNG viết tên cung vào câu văn: Mệnh, Phụ Mẫu, Phúc Đức, Điền Trạch, Quan Lộc, Nô Bộc, Thiên Di, Tật Ách, Tài Bạch, Tử Tức, Phu Thê, Huynh Đệ. Nói thẳng phần đời mà cung đó nói tới. Sai: "yếu tố tích cực trong cung Phúc Đức". Đúng: "phần bên trong bạn thường tự xoay xở được".
- Mã F###/E### CHỈ nằm trong trường "maDuKien"/"maNguon". Tuyệt đối không viết vào câu văn.

${CHUAN_NGON_NGU_NGAN}

KHÔNG ĐƯỢC: nhắc tên sách, tên hệ phái, số phần trăm; phán chắc chắn về sức khoẻ, tiền bạc, pháp lý.`;
}

interface DuLieuNen {
  khoi: string;
  maF: Set<string>;
  maE: Set<string>;
  saoChoPhep: Set<string>;
  phienBan: Record<string, string>;
}

async function dungNen(
  laSo: LaSo,
  cauHoi: string,
  chuDeEp: ChuDe | null,
  namXem: number,
  thangXem: number
): Promise<DuLieuNen> {
  const keHoachGoc = lapKeHoach({
    cauHoi,
    saoTheoCung: saoChinhTheoCung(laSo),
    tenCachCuc: tenCachCucCho(laSo),
  });
  const keHoach = {
    ...keHoachGoc,
    ...(chuDeEp ? { chuDe: chuDeEp } : {}),
  };

  const duKien = chonBoiCanh({ laSo, keHoach, namXem, thangXem }).duKien;
  const kq = await truyHoi(keHoach, { soCuoi: 5 });
  const goi = dungGoiBangChung(cauHoi, keHoach, duKien, kq.daChon);

  return {
    khoi: dungKhoiChoPrompt(goi),
    maF: new Set(duKien.map((f) => f.id)),
    maE: new Set(goi.bangChung.map((e) => e.id)),
    saoChoPhep: new Set(
      nhanDangThucThe(
        [...duKien.map((f) => f.noiDung), ...goi.bangChung.map((e) => e.noiDung)].join(' ')
      ).map((t) => t.id)
    ),
    phienBan: {
      beMatNgan: PHIEN_BAN_BE_MAT_NGAN,
      planner: keHoach.phienBan,
      truyHoi: kq.phienBan,
      phuongPhap: PHUONG_PHAP.phienBan,
    },
  };
}

/**
 * Bóc mã khỏi câu văn và bỏ câu nhắc sao không có trong dữ liệu.
 *
 * `nhan` chỉ để ghi log: khi một trường BẮT BUỘC bị loại thì cả khối rơi về
 * khuôn câu, và không có dòng này thì chỉ thấy hậu quả chứ không thấy lý do.
 */
function sachCau(cau: unknown, nen: DuLieuNen, nhan?: string): string | null {
  const bo = (vi: string, chiTiet?: string) => {
    if (nhan) console.warn(`[be-mat-ngan] loại ${nhan}: ${vi}${chiTiet ? ` — ${chiTiet}` : ''}`);
    return null;
  };
  if (typeof cau !== 'string') return bo('không phải chuỗi');
  const s = cau
    .replace(/\s*\((?:\s*[FE]\d{3}\s*,?)+\s*\)/g, '')
    .replace(/\b[FE]\d{3}\b/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,;])/g, '$1')
    .trim();
  if (s.length < 12) return bo('quá ngắn sau khi bóc mã', s);

  // Celes không kê đơn. Bỏ đúng câu sai vai, không bỏ cả trường.
  const khongLenh = boCauRaLenh(s);
  if (khongLenh.length < 12) return bo('chỉ còn câu ra lệnh', s);

  // Sao bịa là lỗi nặng nhất của bề mặt ngắn: cả thẻ chỉ có ba câu, sai một câu
  // là hỏng cả thẻ. Thà bỏ còn hơn hiện một cái tên không có trong lá số.
  const bia = nhanDangThucThe(khongLenh).filter(
    (t) => (t.loai === 'STAR' || t.loai === 'TRANSFORMATION') && !nen.saoChoPhep.has(t.id)
  );
  return bia.length ? bo('nhắc sao không có trong dữ liệu', bia.map((t) => t.id).join(', ')) : khongLenh;
}

// ---------------------------------------------------------------- Điểm nổi bật

export interface DiemNoiBat {
  insight: string;
  doiSong: string;
  matTrai: string;
  cauMangTheo: string;
}

/**
 * GÓC CỦA NGÀY (25/09/2026). Thẻ này trước đây ngày nào cũng hỏi đúng một câu
 * "điểm mạnh nổi bật nhất" — rà lá số A: bảy ngày liền cùng một nhận định (Tử
 * Phủ Vũ Tướng Liêm dựng nền, Khốc Hư thấy thiếu, có người cùng gánh). Người mở
 * trang chủ mỗi sáng thấy lại đúng điều hôm qua. Giờ xoay vòng bảy góc theo
 * ngày, và thẻ biết mấy ngày trước đã nói gì.
 */
export const GOC_THEO_NGAY: { chuDe: ChuDe; cauHoi: string; nhan: string }[] = [
  { chuDe: 'tong-quan', nhan: 'điểm mạnh', cauHoi: 'Điểm mạnh nổi bật nhất của người này là gì, và nó thể hiện ra đời sống thế nào' },
  { chuDe: 'su-nghiep', nhan: 'công việc', cauHoi: 'Điểm sáng rõ nhất của người này trong công việc là gì, và nó hiện ra thế nào trong một ngày làm việc' },
  { chuDe: 'tinh-cam', nhan: 'cách thương yêu', cauHoi: 'Nét rõ nhất trong cách người này thương yêu, gắn bó với người khác là gì' },
  { chuDe: 'tai-chinh', nhan: 'chuyện tiền', cauHoi: 'Cách người này kiếm, giữ và tiêu tiền có điểm gì rõ nhất' },
  { chuDe: 'gia-dao', nhan: 'gia đình', cauHoi: 'Người này hiện ra thế nào trong gia đình, với cha mẹ và người thân' },
  { chuDe: 'suc-khoe', nhan: 'nhịp sức lực', cauHoi: 'Nhịp sức lực và cách người này nạp lại năng lượng có điểm gì rõ nhất' },
  { chuDe: 'tong-quan', nhan: 'mặt bên trong', cauHoi: 'Mặt bên trong ít người thấy của người này là gì, và nó lộ ra lúc nào' },
];

/** Góc của một ngày — đếm theo ngày lịch, nên cùng một ngày luôn ra cùng một góc */
export function gocCuaNgay(d = new Date()) {
  const homNay = ngayDuongVietNam(d);
  const ngayThu = Math.floor(Date.UTC(homNay.nam, homNay.thang - 1, homNay.ngay) / 86_400_000);
  return GOC_THEO_NGAY[ngayThu % GOC_THEO_NGAY.length];
}

export async function sinhDiemNoiBat(vao: {
  laSo: LaSo;
  namXem: number;
  thangXem: number;
  /** Ngày của thẻ — quyết định góc nhìn. Mặc định hôm nay */
  ngayThe?: Date;
  /** Nhận định của mấy ngày gần đây — thẻ hôm nay không được nói lại */
  truoc?: string[];
}): Promise<{ noiDung: DiemNoiBat; provider: string; model: string; phienBan: Record<string, string> } | null> {
  const goc = gocCuaNgay(vao.ngayThe);
  const nen = await dungNen(vao.laSo, goc.cauHoi, goc.chuDe, vao.namXem, vao.thangXem);

  const system = `Bạn là Celes, người luận giải Tử Vi của Celestia. Viết tiếng Việt, bình tĩnh, nói với người đối diện.

Đây là THẺ ĐIỂM NỔI BẬT của trang chủ. Mục tiêu: tạo một khoảnh khắc "đúng rồi" trong 20-40 giây. KHÔNG luận cả lá số. Tổng cả thẻ 60-100 từ.
GÓC HÔM NAY: ${goc.nhan} — ${goc.cauHoi}. Cả thẻ bám đúng góc này.

${nenChung()}

TRẢ VỀ DUY NHẤT MỘT OBJECT JSON, không rào code:
{
  "insight": "1 câu: nét rõ nhất ở GÓC HÔM NAY, CỤ THỂ cho lá số này. Cấm câu ai đọc cũng thấy đúng.",
  "doiSong": "1 câu: nét đó thường lộ ra ở đâu trong đời sống thường ngày.",
  "matTrai": "1 câu: cái giá của chính nét đó, hoặc lúc nó quay ra làm khó người ta.",
  "cauMangTheo": "1 câu ngắn để mang theo hôm nay, mọc ra TỪ điểm mạnh vừa nói. Không phải châm ngôn chung chung, không hô khẩu hiệu.",
  "maDuKien": ["F001"],
  "maNguon": []
}`;

  // Mẫu vàng đứng sau khối dữ kiện — xem `mau-vang.ts`
  const tranh = (vao.truoc ?? []).filter(Boolean);
  const khoiTranh = tranh.length
    ? `MẤY NGÀY TRƯỚC THẺ ĐÃ NÓI (người đọc mở trang mỗi ngày, đã đọc những câu này) — KHÔNG nói lại ý, ví dụ hay tên cách cục đã dùng; chọn một nét KHÁC của lá số:\n${tranh.map((x) => `- ${x}`).join('\n')}`
    : '';
  const userNoiBat = [nen.khoi, khoiTranh, khoiMauVang(chonMauVang({ beMat: 'be-mat-ngan', loai: ['cau-khep'] }))]
    .filter(Boolean)
    .join('\n\n');

  const kq = await goiVoiFallback({ viec: 'the-ngan', system, user: userNoiBat, maxTokens: 1200 });
  const tho = docObjectJson(kq.text);
  if (!tho) return null;

  const insight = sachCau(tho.insight, nen);
  const doiSong = sachCau(tho.doiSong, nen);
  const matTrai = sachCau(tho.matTrai, nen);
  const cauMangTheo = sachCau(tho.cauMangTheo, nen);

  // Thiếu mặt trái là hỏng theo luật counterweight §5.3: một thẻ chỉ khen là
  // thẻ không dùng được, dù nó đọc dễ chịu. Ba trường này là bắt buộc.
  if (!insight || !doiSong || !matTrai) {
    console.warn('[diem-noi-bat] thiếu trường bắt buộc', {
      insight: Boolean(insight),
      doiSong: Boolean(doiSong),
      matTrai: Boolean(matTrai),
    });
    return null;
  }

  /*
   * Câu mang theo KHÔNG bắt buộc.
   *
   * Nó là dòng trích dẫn dưới thẻ, và giao diện đã tự ẩn khi không có. Bắt nó
   * bắt buộc thì một câu ra lệnh ở đúng chỗ đó làm mất cả thẻ — đo được: hai
   * trên ba lượt sinh trả về rỗng chỉ vì dòng này.
   *
   * Cổng ngôn ngữ cũng chỉ soát phần thân thẻ, vì đó mới là phần người đọc
   * nhận như một nhận định.
   */
  /*
   * Bước sửa chữa trước khi qua cổng.
   *
   * Thẻ này chỉ có ba câu, nên một câu kê hai tên sao là một phần ba thẻ hỏng.
   * Loại cả thẻ thì mất một bài đúng vì một câu sai hình; bỏ qua thì luật thành
   * lời khuyên. Sửa đúng câu ấy là cách thứ ba, và chỉ tốn thêm một lượt gọi
   * nhỏ khi thật sự có câu phạm.
   */
  const daSua = await suaCauKeSao({ insight, doiSong, matTrai });

  const gate = soatNgonNgu(
    [daSua.insight, daSua.doiSong, daSua.matTrai].join(' '),
    [daSua.insight]
  );
  if (!gate.dat) {
    console.warn('[diem-noi-bat] không qua cổng ngôn ngữ', gate.loi.map((l) => l.ma));
    return null;
  }

  return {
    noiDung: {
      insight: daSua.insight,
      doiSong: daSua.doiSong,
      matTrai: daSua.matTrai,
      cauMangTheo: cauMangTheo ?? '',
    },
    provider: kq.provider,
    model: kq.model,
    phienBan: nen.phienBan,
  };
}

