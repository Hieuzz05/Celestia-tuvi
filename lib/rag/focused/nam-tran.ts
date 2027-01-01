/**
 * NĂM NÓI TRẦN (CEL-211, 31/12/2026): "tổng quan 2027 của tôi thế nào" không có chữ "năm" đứng trước nên
 * planner bỏ qua mốc, Celes quay sang tả con người theo lá số gốc. Vá ở lớp Focused: thêm chữ "năm" rồi mới
 * lập kế hoạch, để cả câu đang hỏi lẫn câu lượt trước đều đọc ra cùng một năm.
 */

const SO_NAM = /(?<![\d.,/])((?:19|20)\d{2})(?!\d|[.,/]\d|\s*(?:đ|k|tr|triệu|tỷ|tỉ|nghìn|ngàn|đồng|usd|người|cái|bước|km|m2)(?!\p{L}))/giu;

/** Chữ đứng ngay trước cho biết con số không phải năm đang hỏi: năm sinh của ai đó, hoặc đã có sẵn chữ "năm" */
const KHONG_PHAI_NAM_HOI = /(?<!\p{L})(?:sinh|sn|tuổi|đời|năm|nam|nay|con|bé|cháu|vợ|chồng|em|anh|chị|bạn trai|bạn gái|người yêu|giá|số|mã|phòng|hết|tốn|lương)\s*$/iu;

const LUI = 3;
const TOI = 40;

/** Trả câu đã thêm chữ "năm" trước năm nói trần, hoặc nguyên câu */
export function themChuNam(cau: string, namXem: number): string {
  return cau.replace(SO_NAM, (so: string, _n: string, viTri: number) => {
    const nam = Number(so);
    if (nam < namXem - LUI || nam > namXem + TOI || KHONG_PHAI_NAM_HOI.test(cau.slice(0, viTri))) return so;
    return `năm ${so}`;
  });
}

/** Hỏi "tháng nào tốt nhất" thì mốc lượt trước là cả năm, còn tháng nằm trong lời Celes vừa đáp. Kể nhiều tháng thì không đoán. */
function thangVuaNoi(van: string, nam?: number): string | null {
  const so = new Set([...van.matchAll(/(?<!\p{L})tháng (\d{1,2})(?![\d/]| âm)/giu)].map((m) => Number(m[1])).filter((t) => t >= 1 && t <= 12));
  return so.size === 1 ? `tháng ${[...so][0]}${nam ? ` năm ${nam}` : ''}` : null;
}

/**
 * "Vậy tháng đó nên làm gì" ngay sau câu Celes chỉ ra tháng 7: gọi thẳng tên tháng ấy. Để nguyên thì câu không có mốc nào
 * đọc được và Celes trả lời sang cả năm (đo 01/01/2027).
 */
export function goiTenThangDo(
  cau: string,
  moc: { loai: string; nam?: number; thang?: number; namAm?: number; thangAm?: number } | null | undefined,
  traLoiTruoc = ''
): string {
  const ten = moc?.loai === 'thang-duong' ? `tháng ${moc.thang} năm ${moc.nam}` : moc?.thangAm ? `tháng ${moc.thangAm} âm lịch năm ${moc.namAm}` : thangVuaNoi(traLoiTruoc, moc?.nam ?? moc?.namAm);
  return ten ? cau.replace(/(?<!(?:mấy|các|những|vài|mỗi|\d) )(?<!\p{L})tháng (?:đó|ấy)(?!\p{L})/iu, ten) : cau;
}
