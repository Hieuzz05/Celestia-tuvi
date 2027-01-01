/**
 * NỐI CĂN CỨ VÀO Ý (CELES-127). Chủ dự án 01/01/2027 về ba câu kiểu "Bạn có khoản tiền bất ngờ; Tham Lang Hóa Lộc chiếu cung
 * Tài Bạch.": phần giải thích dán vào sau, cụt ngủn, không ăn khớp với ý đứng trước.
 *
 * Model hay viết vậy dù đề đã viết liền. Dặn thêm thì lại thành một luật nữa, nên sửa bằng mã: đưa sao lên trước, nói sao ấy
 * coi việc gì, rồi mới "nên" tới ý.
 *
 * Nghĩa của sao lấy theo CUNG viết trong câu, không theo chuyện kể đầu tiên: Cự Môn chiếu cung Tật Ách là miệng, họng, dạ
 * dày chứ không phải miệng tiếng. Căn cứ đứng riêng một câu chỉ nối vào câu bên cạnh nào nói đúng chuyện của cung ấy;
 * không thấy thì để nguyên, nối bừa là gán sao cho một hậu quả không phải của nó.
 */

import { CUNG_CUA_NHOM, saoCoi, type NhomChuyen } from '@/lib/tuvi/nghia-sao-hoa';

export interface ChuyenNoi {
  sao: string;
  hoa: string;
  nhom: NhomChuyen;
  cau: string;
}

const HOA = 'H[óo][aá] (?:Lộc|Quyền|Khoa|Kỵ)';
const SAO = '\\p{Lu}\\p{L}+(?: \\p{Lu}\\p{L}+)?';
/** "Tham Lang Hóa Lộc của vận chiếu cung Tài Bạch", chưa nói vì sao sinh ra chuyện */
const CAN_CU = `(?<sao>${SAO}) (?:lại |còn |cũng |đang )?(?:mang (?:thêm )?)?(?<hoa>${HOA})(?<dau>(?:(?!H[óo][aá] (?:Lộc|Quyền|Khoa|Kỵ))[^.;!?])*?cung (?<cung>\\p{Lu}\\p{L}+(?: \\p{Lu}\\p{L}+)?)(?: (?:gốc|của (?:năm|vận|tháng)(?: này| ấy| \\d[\\d-]*(?: tuổi)?)?))?)`;
const CHO_THAY = '(?:,? (?:cho thấy|nói lên|báo|chỉ ra) (?:điều (?:này|đó|ấy)|như vậy|vậy))?';
/** Đuôi dán sau dấu chấm phẩy hoặc dấu phẩy, không có chữ nào nối */
const DUOI = new RegExp(`^(?<y>[^;]+?)(?:;|,|:) ${CAN_CU}${CHO_THAY}[.!]?$`, 'u');
/** Đuôi có chữ nối nhưng chưa nói sao ấy coi việc gì: "…, nhờ Hữu Bật Hóa Khoa của vận chiếu cung Quan Lộc." */
const DUOI_VI = new RegExp(`^(?<y>[^;]+?),? (?<noi>vì|nhờ|do|bởi) (?:có )?${CAN_CU}[.!]?$`, 'u');
/** "…mệt mấy hôm; Tham Lang Hóa Kỵ … nên đừng thức khuya": hai câu đủ ý, chỉ bị dán bằng dấu chấm phẩy */
const HAI_CAU = new RegExp(`; (?=${SAO} (?:lại |còn |cũng |đang )?(?:mang (?:thêm )?)?${HOA}[^.;!?]+(?:,? nên |,? khiến |,? làm |,? giúp |,? cho thấy (?!điều|như vậy|vậy)))`, 'gu');
/** "Cũng năm 2032, Vũ Khúc mang…" là mốc mở câu chứ không phải một ý có căn cứ dán sau */
const laMoc = (y: string) => y.trim().split(/\s+/u).length < 6 || /^(?:Cũng |Trong |Từ |Sang |Tới |Riêng |Bước sang )?(?:năm|tháng|vận|đầu năm|cuối năm|Năm|Tháng|Vận)(?![\p{L}])[^.;]{0,30}$/u.test(y.trim());
const timDuoi = (cau: string) => { const m = DUOI.exec(cau); return m && (m[0][m.groups!.y.length] === ';' || !laMoc(m.groups!.y)) ? m : null; };
const DUNG_RIENG = new RegExp(`^(?:Vì vậy,? |Đó là vì |Đó là |Đây là vì )?${CAN_CU}${CHO_THAY}[.!]?$`, 'u');
/** Câu sau tự nối tiếp vào căn cứ thì không phải cụt */
const NOI_TIEP = /^(?:Nên|Vì|Nhờ|Thế|Đây|Sao|Ngôi sao|Đó|Do|Cũng|Bởi|Năm (?:này|như)|Hay|Thường)(?![\p{L}])/u;
/** Ý mở đầu bằng chữ nối, hay đã có "nên" ở trong, thì không đặt được sau một chữ "nên" nữa */
const KHO_NOI = /^(?:Nhưng|Còn|Riêng|Tuy|Ngoài ra|Bù lại|Thêm|Được cái|Chỉ|Cẩn thận|Hãy|Đừng|Nếu|Khi|Có,|Không,|Có\.|Không\.)|(?<![\p{L}])nên(?![\p{L}])/u;

const haDau = (c: string) => (/^(?:Bạn|Cha|Bố|Mẹ|Công|Tiền|Hai|Người|Chuyện|Việc|Sức|Có|Lúc|Cấp|Sếp|Đồng|Trong|Năm|Tháng|Nhà|Con|Anh|Chị|Tinh|Ở|Dễ|Hay|Phần|Mọi|Một|Các)(?![\p{L}])/u.test(c) ? c.charAt(0).toLowerCase() + c.slice(1) : null);

/** Chữ đời thường của từng cung: để biết câu bên cạnh có đang nói đúng chuyện của cung ấy không */
const CHU_CUA_CUNG: Record<string, [NhomChuyen, RegExp]> = {
  'Mệnh': ['minh', /bạn/iu],
  'Phụ Mẫu': ['chaMe', /cha mẹ|bố mẹ|ba mẹ|người lớn|cấp trên|sếp/iu],
  'Phúc Đức': ['long', /tinh thần|trong lòng|họ hàng|lo nghĩ|tâm trạng/iu],
  'Điền Trạch': ['nha', /nhà|đất|trong nhà|hàng xóm/iu],
  'Quan Lộc': ['viec', /công việc|việc|chỗ làm|sếp|đồng nghiệp|nghề/iu],
  'Nô Bộc': ['ban', /bạn bè|đồng nghiệp|người quen|nhân viên/iu],
  'Thiên Di': ['di', /đi xa|ra ngoài|bên ngoài|đi lại|chuyển/iu],
  'Tật Ách': ['khoe', /sức kho|mệt|ngủ|bệnh|đau|uể oải/iu],
  'Tài Bạch': ['tien', /tiền|khoản|lương|thu nhập|chi tiêu/iu],
  'Tử Tức': ['con', /con cái|con bạn|đứa|sinh con/iu],
  'Phu Thê': ['tinh', /hai người|người yêu|vợ|chồng|tình cảm|hôn nhân|quen người|một mình/iu],
  'Huynh Đệ': ['anhEm', /anh em|anh chị|chị em/iu],
};

export const laCanCuDan = (cau: string, sau?: string): boolean => !!timDuoi(cau) || (DUNG_RIENG.test(cau) && !(sau && NOI_TIEP.test(sau)));

const chuHoa = (h: string) => h.replace(/^H[óo][aá]/u, 'Hóa');
function coiGi(g: Record<string, string>, y: string): string | null {
  const nhom = CHU_CUA_CUNG[g.cung]?.[0];
  return nhom ? saoCoi(g.sao, nhom === 'chaMe' && /cấp trên|sếp/iu.test(y) ? 'sep' : nhom) : null;
}
/** "Hữu Bật, sao của người giúp đỡ, mang Hóa Khoa của vận ở cung Quan Lộc" */
const kemNghia = (g: Record<string, string>, y: string, daNoi = false) => { const coi = daNoi ? null : coiGi(g, y); return `${g.sao}${coi ? `, sao của ${coi},` : ''} mang ${chuHoa(g.hoa)}${g.dau}`; };

/** Hai câu cùng kể một chuyện (trùng ba chữ liền, không tính tên cung): dán câu thứ hai vào là đọc thấy lặp */
function keTrung(a: string, b: string): boolean {
  const chu = (s: string) => s.toLowerCase().match(/\p{L}+/gu) ?? [];
  const x = chu(a);
  const y = ` ${chu(b).join(' ')} `;
  return x.some((_, i) => i + 3 <= x.length && y.includes(` ${x.slice(i, i + 3).join(' ')} `));
}

/** `dau` là câu đầu của cả bài: kết luận phải đứng đầu nên không đẩy sao lên trước */
function noi(y: string, g: Record<string, string>, chuyen: readonly ChuyenNoi[], dau: boolean, van: string, daNoi = false): string {
  const c = chuyen.find((x) => x.sao === g.sao && x.hoa === chuHoa(g.hoa) && CUNG_CUA_NHOM[x.nhom] === g.cung && x.cau.startsWith(x.sao));
  const yGon = y.trim().replace(/[.!;,:]+$/u, '');
  const yHa = haDau(yGon);
  const coi = daNoi ? null : coiGi(g, y);
  if (!dau && yHa && !KHO_NOI.test(yGon)) return `${g.sao}${coi ? ` là sao của ${coi},` : ''} mang ${chuHoa(g.hoa)}${g.dau}, nên ${yHa}.`;
  return c && !van.includes(c.cau) && !keTrung(yGon, c.cau) ? `${yGon}. ${c.cau}` : `${yGon}. Đó là do ${kemNghia(g, y, daNoi)}.`;
}

export function noiCanCu(van: string, chuyen: readonly ChuyenNoi[]): string {
  const daGiaiNghia = new Set<string>();
  for (const m of van.matchAll(new RegExp(`(${SAO}) (?:là|vốn là) (?:ngôi )?sao|(${SAO})[^.;]{0,120}\\. (?:Đây|Ngôi sao này) là (?:ngôi )?sao`, 'gu'))) daGiaiNghia.add(m[1] ?? m[2]);
  return van
    .split('\n')
    .map((doan, soDoan) => {
      const cau = doan.replace(HAI_CAU, '. ').split(/(?<=[.!?…])\s+/u);
      const ra: string[] = [];
      for (let i = 0; i < cau.length; i += 1) {
        const c = cau[i];
        const dau = soDoan === 0 && ra.length === 0;
        const vi = DUOI_VI.exec(c);
        if (vi) {
          const g = vi.groups as Record<string, string>;
          // Câu chọn tháng chỉ cần nói vì sao là tháng ấy, thêm nghĩa của sao vào thì dài mà không rõ hơn
          ra.push(daGiaiNghia.has(g.sao) || /tháng \d+[^.]*nhất(?![\p{L}])/iu.test(g.y) || !coiGi(g, g.y) ? c : `${g.y}, ${g.noi} ${kemNghia(g, g.y)}.`);
          daGiaiNghia.add(g.sao);
          continue;
        }
        const duoi = timDuoi(c);
        if (duoi) {
          const g = duoi.groups as Record<string, string>;
          ra.push(noi(g.y, g, chuyen, dau, van, daGiaiNghia.has(g.sao)));
          daGiaiNghia.add(g.sao);
          continue;
        }
        const g = DUNG_RIENG.exec(c)?.groups as Record<string, string> | undefined;
        const sau = cau[i + 1];
        const dung = g && CHU_CUA_CUNG[g.cung]?.[1];
        if (g && dung && !(sau && NOI_TIEP.test(sau))) {
          const truoc = ra[ra.length - 1];
          // Ngay sau căn cứ mà nói đúng chuyện của cung ấy thì đó mới là điều sao này sinh ra
          if (sau && dung.test(sau) && haDau(sau) && !KHO_NOI.test(sau) && !/\?$/u.test(sau)) {
            ra.push(noi(sau, g, chuyen, false, van));
            daGiaiNghia.add(g.sao);
            i += 1;
            continue;
          }
          if (truoc && dung.test(truoc) && !/\?$/u.test(truoc)) {
            ra.push(noi(ra.pop()!, g, chuyen, soDoan === 0 && ra.length === 0, van));
            daGiaiNghia.add(g.sao);
            continue;
          }
        }
        ra.push(c);
      }
      return ra.join(' ');
    })
    .join('\n');
}
