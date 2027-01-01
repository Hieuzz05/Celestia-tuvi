/**
 * NỐI CĂN CỨ VÀO Ý (CELES-127). Chủ dự án 01/01/2027 về ba câu kiểu "Bạn có khoản tiền bất ngờ; Tham Lang Hóa Lộc chiếu cung
 * Tài Bạch.": phần giải thích dán vào sau, cụt ngủn, không ăn khớp với ý đứng trước.
 *
 * Model hay viết vậy dù đề đã viết liền. Dặn thêm thì lại thành một luật nữa, nên sửa bằng mã: đưa sao lên trước, nói sao ấy
 * coi việc gì, rồi mới "nên" tới ý. Chỉ đổi thứ tự và nối câu, không thêm điều gì ngoài đề.
 */

import { saoCoi, type NhomChuyen } from '@/lib/tuvi/nghia-sao-hoa';

export interface ChuyenNoi {
  sao: string;
  hoa: string;
  nhom: NhomChuyen;
  cau: string;
}

const HOA = 'H[óo][aá] (?:Lộc|Quyền|Khoa|Kỵ)';
const SAO = '\\p{Lu}\\p{L}+(?: \\p{Lu}\\p{L}+)?';
/** "Tham Lang Hóa Lộc của vận chiếu cung Tài Bạch", chưa nói vì sao sinh ra chuyện */
const CAN_CU = `(?<sao>${SAO}) (?:lại |còn |cũng |đang )?(?:mang (?:thêm )?)?(?<hoa>${HOA})(?<dau>[^.;!?]*?cung \\p{Lu}\\p{L}+(?: \\p{Lu}\\p{L}+)?(?: (?:gốc|của (?:năm|vận|tháng)(?: này| ấy| \\d[\\d-]*(?: tuổi)?)?))?)`;
const CHO_THAY = '(?:,? (?:cho thấy|nói lên|báo|chỉ ra) (?:điều (?:này|đó|ấy)|như vậy|vậy))?';
/** Đuôi dán sau dấu chấm phẩy hoặc dấu phẩy, không có chữ nào nối */
const DUOI = new RegExp(`^(?<y>[^;]+?)(?:;|,|:) ${CAN_CU}${CHO_THAY}[.!]?$`, 'u');
/** "Cũng năm 2032, Vũ Khúc mang…" là mốc mở câu chứ không phải một ý có căn cứ dán sau */
const laMoc = (y: string) => y.trim().split(/\s+/u).length < 6 || /^(?:Cũng |Trong |Từ |Sang |Tới |Riêng |Bước sang )?(?:năm|tháng|vận|đầu năm|cuối năm|Năm|Tháng|Vận)(?![\p{L}])[^.;]{0,30}$/u.test(y.trim());
const timDuoi = (cau: string) => { const m = DUOI.exec(cau); return m && (m[0][m.groups!.y.length] === ';' || !laMoc(m.groups!.y)) ? m : null; };
const DUNG_RIENG = new RegExp(`^(?:Vì vậy,? |Đó là vì |Đó là |Đây là vì )?${CAN_CU}${CHO_THAY}[.!]?$`, 'u');
/** Câu sau tự nối tiếp vào căn cứ thì không phải cụt */
const NOI_TIEP = /^(?:Nên|Vì|Nhờ|Thế|Đây|Sao|Ngôi sao|Đó|Do|Cũng|Bởi|Năm (?:này|như)|Hay|Thường)(?![\p{L}])/u;
const KHO_NOI = /^(?:Nhưng|Còn|Riêng|Tuy|Ngoài ra|Bù lại|Thêm|Được cái|Chỉ|Cẩn thận|Hãy|Đừng|Có,|Không,|Có\.|Không\.)/u;

const haDau = (c: string) => (/^(?:Bạn|Cha|Bố|Mẹ|Công|Tiền|Hai|Người|Chuyện|Việc|Sức|Có|Nếu|Khi|Lúc|Cấp|Sếp|Đồng|Trong|Năm|Tháng|Nhà|Con|Anh|Chị|Tinh|Ở|Dễ|Hay|Phần|Mọi|Một|Các)(?![\p{L}])/u.test(c) ? c.charAt(0).toLowerCase() + c.slice(1) : null);

export const laCanCuDan = (cau: string, sau?: string): boolean => !!timDuoi(cau) || (DUNG_RIENG.test(cau) && !(sau && NOI_TIEP.test(sau)));

/** `dau` là câu đầu của cả bài: kết luận phải đứng đầu nên không đẩy sao lên trước */
function noi(y: string, g: Record<string, string>, chuyen: readonly ChuyenNoi[], dau: boolean, van: string): string {
  const hoa = g.hoa.replace(/^H[óo][aá]/u, 'Hóa');
  const c = chuyen.find((x) => x.sao === g.sao && x.hoa === hoa) ?? chuyen.find((x) => x.sao === g.sao);
  const coi = c ? saoCoi(c.sao, c.nhom) : null;
  const yGon = y.trim().replace(/[.!;,:]+$/u, '');
  const yHa = haDau(yGon);
  if (!dau && yHa && !KHO_NOI.test(yGon)) return `${g.sao}${coi ? ` là sao của ${coi},` : ''} mang ${hoa}${g.dau}, nên ${yHa}.`;
  return c && !van.includes(c.cau) ? `${yGon}. ${c.cau}` : `${yGon}, vì ${g.sao} mang ${hoa}${g.dau}.`;
}

export function noiCanCu(van: string, chuyen: readonly ChuyenNoi[]): string {
  return van
    .split('\n')
    .map((doan, soDoan) => {
      const cau = doan.split(/(?<=[.!?…])\s+/u);
      const ra: string[] = [];
      cau.forEach((c, i) => {
        const duoi = timDuoi(c);
        if (duoi) {
          ra.push(noi(duoi.groups!.y, duoi.groups as Record<string, string>, chuyen, soDoan === 0 && i === 0, van));
          return;
        }
        const rieng = DUNG_RIENG.exec(c);
        if (rieng && !(cau[i + 1] && NOI_TIEP.test(cau[i + 1])) && ra.length && !/\?$/u.test(ra[ra.length - 1])) {
          ra.push(noi(ra.pop()!, rieng.groups as Record<string, string>, chuyen, soDoan === 0 && ra.length === 0, van));
          return;
        }
        ra.push(c);
      });
      return ra.join(' ');
    })
    .join('\n');
}
