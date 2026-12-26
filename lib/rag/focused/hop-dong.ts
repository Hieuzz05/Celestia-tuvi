/**
 * HỢP ĐỒNG TRẢ LỜI v2 — đường Focused (CEL-186 Answer Contract v2, spec 2.2 + 5.1).
 *
 * Model viết TRỌN bài (`answer`) và khai các kết luận ẩn (`claims`) kèm mã căn cứ.
 * Mã không ghép, không cắt, không thay câu: `answer` là đúng chuỗi người dùng đọc.
 * `claims` không hiển thị — chỉ để validator kiểm và để lưu kết luận chính.
 *
 * Tệp này chỉ có kiểu, hằng và hàm đọc JSON. Luật kiểm nằm ở `kiem.ts`.
 */

import { docObjectJson } from '../doc-json';
import { docChieu, type NhomHuong } from './chot-huong';

/** AnswerClaim */
export interface KetLuan {
  /** Một câu tóm ý, ≤200 ký tự; không bắt trùng nguyên văn answer */
  claim: string;
  /** F### và/hoặc E### (và T### khi có nghiệm lý — luôn kèm ≥1 F###) có trong gói lượt này; ≥1 */
  evidenceIds: string[];
  /** Bắt buộc ở claims[0] khi lượt có hướng engine */
  direction?: NhomHuong;
  /** Mã cửa sổ ('W1', 'W2') hoặc 'nam' — chỉ khi claim nói về một mốc */
  timeRefs?: string[];
}

/** AnswerDraft */
export interface BanNhap {
  /** Văn xuôi hoàn chỉnh, người dùng đọc đúng chuỗi này */
  answer: string;
  /** Ẩn: claims[0] là kết luận chính */
  claims: KetLuan[];
  /** 0–3 chip */
  suggestedQuestions: string[];
  /** Câu hoàn toàn ngoài đời sống cá nhân: miễn KHONG_CAN_CU */
  outOfScope?: boolean;
  /** ≤3 nhãn ngắn ≤6 từ ("đang thất nghiệp") — lượt sau dùng */
  hoanCanhNhanRa?: string[];
}

export type MaLoiCung =
  | 'SCHEMA'
  | 'KHONG_CAN_CU'
  | 'MA_KHONG_HOP_LE'
  | 'TEN_NGOAI_GOI'
  | 'LUU_HOA'
  | 'HOA_SAI_QUAN_HE'
  | 'CHU_LOP_HAN'
  | 'TEN_BIA'
  | 'MOC_BIA'
  | 'MOC_NHO_HON_NAM'
  | 'PHAN_TRAM'
  | 'CHAC_CHAN_GIA'
  | 'CHON_HO'
  | 'LO_NGUON'
  | 'LO_MA'
  | 'NGUOC_HUONG'
  | 'THIEU_THANG'
  // K3 (22/10/2026): hỏi một tháng mà nói chắc — tháng là lớp mỏng nhất, chỉ nói theo độ tin
  | 'THANG_CHAC_CAO'
  // CEL-196: claim dẫn T### mà không dẫn F###
  | 'T_THIEU_F'
  // Tầng C (CEL-191): chỉ đo, không chặn
  | 'GIONG_BAO_CAO'
  | 'PHAN_QUYET';

/**
 * Tầng của mã lỗi (CEL-191 §7). A = sai sự thật / hợp đồng: viết lại một lần, vẫn sai thì 502.
 * B = vi phạm chính sách câu chữ: viết lại một lần, vẫn sai thì sửa riêng câu còn chữ cấm rồi VẪN TRẢ
 * bài, ghi vết — lỗi từ ngữ không bao giờ làm mất câu trả lời (chủ dự án quyết 21/11/2026, CELES-95).
 * C = chất lượng: chỉ ghi điểm vào vết, KHÔNG viết lại, KHÔNG chặn.
 */
export type TangLoi = 'A' | 'B' | 'C';
export const TANG_CUA: Record<MaLoiCung, TangLoi> = {
  SCHEMA: 'A',
  KHONG_CAN_CU: 'A',
  MA_KHONG_HOP_LE: 'A',
  TEN_NGOAI_GOI: 'A',
  LUU_HOA: 'A',
  HOA_SAI_QUAN_HE: 'A',
  CHU_LOP_HAN: 'B',
  TEN_BIA: 'A',
  MOC_BIA: 'A',
  MOC_NHO_HON_NAM: 'A',
  NGUOC_HUONG: 'A',
  THIEU_THANG: 'A',
  LO_MA: 'A',
  T_THIEU_F: 'A',
  CHON_HO: 'B',
  PHAN_TRAM: 'B',
  CHAC_CHAN_GIA: 'B',
  THANG_CHAC_CAO: 'B',
  LO_NGUON: 'B',
  GIONG_BAO_CAO: 'C',
  PHAN_QUYET: 'C',
};

export interface LoiCung {
  ma: MaLoiCung;
  tang: TangLoi;
  /** Mô tả cho prompt viết lại — KHÔNG chép câu người dùng, KHÔNG ghi vào vết */
  chiTiet: string;
  /** ≤60 ký tự quanh chỗ lỗi trong answer, chỉ để đưa vào prompt viết lại */
  doan?: string;
}

export const CLAIM_TOI_DA = 200;

/**
 * Cắt ý ngầm cho vừa trần mà không bỏ dở một cái tên: lùi về hết câu, không có thì hết vế, không có nữa thì hết từ
 * và bỏ luôn cụm viết hoa đang dở, cả hoá chưa kịp nói tới sao. Cắt cứng theo ký tự từng để lại "Hóa Kh" và "phần được của Hóa Lộc" (mất sao đi
 * kèm), bộ kiểm báo sai rồi bắt viết lại một câu vốn đúng.
 */
export function catYNgam(s: string, toiDa: number = CLAIM_TOI_DA): string {
  if (s.length <= toiDa) return s;
  const dau = s.slice(0, toiDa);
  const itNhat = Math.min(40, Math.floor(toiDa / 3));
  /** Vị trí ngay sau dấu cuối cùng thoả `mau` mà ký tự kế tiếp trong câu gốc là khoảng trắng */
  const sauDau = (mau: RegExp): number => {
    let viTri = -1;
    for (const m of dau.matchAll(mau)) if (/\s/u.test(s[m.index + 1] ?? ' ')) viTri = m.index + 1;
    return viTri;
  };
  const hetCau = sauDau(/[.!?…]/gu);
  if (hetCau >= itNhat) return dau.slice(0, hetCau).trim();
  const hetVe = sauDau(/[,;:]/gu);
  const hetTu = dau.search(/\s\S*$/u);
  let gon = hetVe >= itNhat ? dau.slice(0, hetVe - 1) : hetTu > 0 ? dau.slice(0, hetTu).replace(/(?:\s+\p{Lu}\p{L}*)+$/u, '').replace(/\s+Hóa\s+\p{Lu}\p{L}*(?:\s+\p{Ll}+)*$/u, '') : dau;
  const mo = gon.lastIndexOf('(');
  if (mo > 0 && mo > gon.lastIndexOf(')')) gon = gon.slice(0, mo);
  return gon.trim();
}
const HOAN_CANH_TOI_DA = 3;
const HOAN_CANH_TU_TOI_DA = 6;

const chuoi = (x: unknown) => (typeof x === 'string' ? x.trim() : '');
const dsChuoi = (x: unknown) => (Array.isArray(x) ? x.map(chuoi).filter(Boolean) : []);

/**
 * Đọc bản nháp. Không đọc được object JSON thì `null` (lỗi SCHEMA). Trường sai
 * kiểu bị bỏ, KHÔNG đoán thay: `answer` rỗng vẫn trả về để validator báo SCHEMA.
 */
export function docBanNhap(text: string): BanNhap | null {
  const o = docObjectJson(text);
  if (!o) return null;
  const claims: KetLuan[] = Array.isArray(o.claims)
    ? o.claims.flatMap((c): KetLuan[] => {
        if (!c || typeof c !== 'object') return [];
        const r = c as Record<string, unknown>;
        const claim = chuoi(r.claim);
        if (!claim) return [];
        const direction = docChieu(r.direction);
        const timeRefs = dsChuoi(r.timeRefs);
        return [
          {
            claim: catYNgam(claim),
            evidenceIds: dsChuoi(r.evidenceIds),
            ...(direction ? { direction } : {}),
            ...(timeRefs.length ? { timeRefs } : {}),
          },
        ];
      })
    : [];
  const hoanCanh = dsChuoi(o.hoanCanhNhanRa)
    .filter((h) => h.split(/\s+/u).length <= HOAN_CANH_TU_TOI_DA)
    .slice(0, HOAN_CANH_TOI_DA);
  return {
    answer: typeof o.answer === 'string' ? o.answer.normalize('NFC').trim() : '',
    claims,
    suggestedQuestions: dsChuoi(o.suggestedQuestions),
    ...(o.outOfScope === true ? { outOfScope: true } : {}),
    ...(hoanCanh.length ? { hoanCanhNhanRa: hoanCanh } : {}),
  };
}
