import { noiCanCu } from './focused/noi-can-cu';
import { suaLoiCu } from './so-loi';
import type { LaSo } from '@/lib/tuvi/ansao';
import type { CapLuanHan } from '@/lib/tuvi/luan-han';
import { PHUONG_PHAP } from '@/lib/tuvi/phuong-phap';
import { goiVoiFallback } from '@/lib/ai/fallback';
import { docObjectJson } from './doc-json';
import { soatChuyenKe } from './focused/chay-ke-han';
import { docQuang, type ChuyenQuang, type DocChuyen, type DocQuang } from './focused/doc-han-cap';
import { TEN_CHUYEN } from './focused/ke-han';
import { PHIEN_BAN_KE_HAN } from './luan-han-theo-lop';

/**
 * Phần chữ do model viết trên trang Hành trình (CELES-120).
 *
 * Model nhận đúng những câu mà chat nhận: kết luận đã viết thành lời, cộng chuyện và ngôi sao gây ra nó.
 * Không đưa mã dữ kiện, không đưa nhãn mức độ, không truy hồi sách: mọi chữ trong đề đều là chữ
 * người thật nói được, nên model có chép lại nguyên văn thì vẫn ra lời người.
 */

export interface ChuyenDong {
  tieuDe: string;
  noiDung: string;
}

export interface NhipHanhTrinh {
  dangMo: ChuyenDong;
  dangCang: ChuyenDong;
  canCho: ChuyenDong;
  ghepLai: string;
  /** id lĩnh vực -> đoạn văn. Thiếu id nào thì trang dùng câu viết sẵn của id đó. */
  linhVuc?: Record<string, string>;
}

export const LOI_DAN_HANH_TRINH = `Bạn là Celes, con Thỏ Trăng đọc lá số Tử Vi. Xưng "mình", gọi "bạn". Một người vừa mở trang Hành trình để xem quãng này của họ ra sao, và bạn viết cho họ.

Celes nói thẳng. Mỗi đoạn kể một hai chuyện dễ xảy ra ngoài đời, và chỉ vào ngôi sao khiến mình nói vậy. Tốt thì nói tốt, khó thì nói khó. Celes ấm nhưng khô: gọi đúng tên tình huống, đôi khi buồn cười vì đúng quá, không bao giờ cười người đang đọc.

Mỗi đoạn 2 tới 3 câu ngắn. Chỉ dùng sao và chuyện có trong phần "Mình đã xem lá số". Trả về một khối JSON có đúng các khoá như bài mẫu.`;

interface Mau {
  sao: string[];
  bai: NhipHanhTrinh;
}

/** Hai bài mẫu dùng hai bộ sao khác nhau: lấy bài ít trùng sao với lá số đang viết, để model không chép nhầm chuyện */
export const MAU: Mau[] = [
  {
    sao: ['Thiên Cơ', 'Liêm Trinh', 'Văn Xương', 'Thiên Đồng'],
    bai: {
      dangMo: {
        tieuDe: 'Được giao việc lớn hơn',
        noiDung:
          'Trong công việc bạn tiến lên thấy rõ. Thiên Cơ mang Hóa Quyền rơi đúng vào cung Quan Lộc, nên người ta bắt đầu hỏi ý bạn trước khi quyết. Việc nhiều hơn, nhưng lần này là việc bạn được tự tay làm theo cách của mình.',
      },
      dangCang: {
        tieuDe: 'Khoản tiền không ai nhắc trước',
        noiDung:
          'Tiền thì khác. Liêm Trinh mang Hóa Kỵ nằm ngay cung Tài Bạch, hay có một khoản phải trả mà lúc đầu chẳng ai nói với bạn. Trước khi góp chung với ai, hỏi cho ra con số cuối cùng.',
      },
      canCho: {
        tieuDe: 'Chuyện mua nhà',
        noiDung: 'Nhà cửa thì chưa vội được. Tiền đang ra nhiều, ký thêm một khoản vay lúc này là tự làm khó mình.',
      },
      ghepLai:
        'Bạn làm việc thì được, giữ tiền thì chưa. Cứ nhận việc lớn, còn tiền thì đếm kỹ trước khi đưa cho ai.',
      linhVuc: {
        'cong-viec': 'Bạn được giao phần khó hơn và có quyền tự quyết. Thiên Cơ mang Hóa Quyền rơi đúng vào cung Quan Lộc, nên người ta hỏi ý bạn trước khi làm.',
        'tai-chinh': 'Tiền vào có mà ra cũng nhanh. Liêm Trinh mang Hóa Kỵ nằm ngay cung Tài Bạch, nên giấy tờ tiền nong phải đọc tới dòng cuối.',
        'tinh-cam': 'Hai người nói chuyện dễ chịu hơn trước. Thiên Đồng mang Hóa Lộc chiếu sang chuyện hai người, một bữa cơm tử tế giải quyết được nhiều thứ hơn một cuộc họp gia đình.',
        'gia-dinh': 'Bố mẹ vẫn khoẻ, chưa có gì phải lo. Có rảnh thì về ăn cơm, không cần đợi có việc.',
        'suc-khoe': 'Người vẫn khoẻ, chỉ hay thiếu ngủ vì ôm việc về nhà.',
        'tinh-than': 'Đầu óc bận nhưng vui. Văn Xương mang Hóa Khoa chiếu sang tinh thần, đọc sách hay học thêm một thứ là bạn thấy nhẹ người.',
      },
    },
  },
  {
    sao: ['Phá Quân', 'Thái Dương', 'Vũ Khúc'],
    bai: {
      dangMo: {
        tieuDe: 'Có người đứng ra giúp chuyện tiền',
        noiDung:
          'Tiền bạc dễ thở hơn hẳn. Vũ Khúc mang Hóa Khoa rơi đúng vào cung Tài Bạch, nên lúc bạn thiếu thì có chỗ hỏi, và hỏi đàng hoàng là được. Nợ cũ cũng dễ thương lượng lại trong quãng này.',
      },
      dangCang: {
        tieuDe: 'Lời qua tiếng lại với bố',
        noiDung:
          'Khó nhất là chuyện trong nhà, nhất là với bố. Thái Dương mang Hóa Kỵ nằm ngay cung Phụ Mẫu, hai người thương nhau nhưng hễ mở miệng là thành cãi. Chuyện nào cãi ba lần chưa xong thì để mẹ nói giúp.',
      },
      canCho: {
        tieuDe: 'Đổi chỗ làm',
        noiDung: 'Phá Quân mang Hóa Quyền chiếu sang công việc nên bạn ngứa chân muốn bỏ hết làm lại. Chờ có chỗ mới nhận bằng giấy trắng mực đen rồi hãy nộp đơn.',
      },
      ghepLai: 'Tiền đỡ lo thì đừng tiêu chỗ nhẹ người ấy vào việc cãi nhau ở nhà. Còn chỗ làm, muốn đổi thì đổi, miễn là có chỗ mới trước.',
      linhVuc: {
        'cong-viec': 'Bạn muốn đổi và đổi được, nhưng phải chịu một đoạn lộn xộn. Phá Quân mang Hóa Quyền chiếu sang công việc, làm lại từ đầu thì hợp hơn sửa chỗ cũ.',
        'tai-chinh': 'Tiền không nhiều lên đột ngột nhưng có người đỡ lúc thiếu. Vũ Khúc mang Hóa Khoa rơi đúng vào cung Tài Bạch.',
        'tinh-cam': 'Hai người vẫn như trước, chưa có chuyện gì lớn.',
        'gia-dinh': 'Với bố dễ to tiếng. Thái Dương mang Hóa Kỵ nằm ngay cung Phụ Mẫu, nói chuyện lúc cả hai đã ăn no thì đỡ hơn.',
        'suc-khoe': 'Sức khoẻ vẫn vậy, mắt và giấc ngủ là hai thứ cần để ý.',
        'tinh-than': 'Hay bực trong lòng mà không nói ra. Kể cho một người nghe là nhẹ đi một nửa.',
      },
    },
  },
];

export interface DeHanhTrinh {
  moc: string;
  dangMo: DocChuyen;
  dangCang: DocChuyen;
  canCho: DocChuyen;
  veMinh: ChuyenQuang | null;
  linhVuc: { id: string; nhan: string; doc: DocChuyen }[];
}

const HANG: Record<string, number> = { 'tot-ro': 4, tot: 3, 'co-nguoi-giup': 2, 'hai-mat': 1, 'tu-lam': 0, 'khong-dong': 0, xau: -2, 'xau-ro': -3 };

/** Ba chuyện cho ba ô, không ô nào trùng ô nào; ô thứ ba ưu tiên chuyện khó kế tiếp vì đó là điều cần biết trước */
export function chonBaChuyen(q: DocQuang): Pick<DeHanhTrinh, 'dangMo' | 'dangCang' | 'canCho'> {
  const ds = Object.values(q.linhVuc);
  const xep = (tot: boolean, tru: DocChuyen[]) =>
    ds
      .filter((x) => !tru.some((t) => t.nhom === x.nhom))
      .sort((a, b) => (tot ? HANG[b.ma] - HANG[a.ma] : HANG[a.ma] - HANG[b.ma]) || b.chuyen.length - a.chuyen.length)[0];
  const dangMo = q.tot ?? xep(true, q.xau ? [q.xau] : []);
  const dangCang = q.xau ?? xep(false, [dangMo]);
  return { dangMo, dangCang, canCho: xep(false, [dangMo, dangCang]) };
}

/** Tên khoá trong bài mẫu và bài model trả về: nói được bằng lời thường, để tên khoá không thành chữ lạ trong bài */
export const KHOA = { dangMo: 'totNhat', dangCang: 'khoNhat', canCho: 'nenBiet' } as const;

const keDoc = (d: DocChuyen): string => [d.traLoi, ...d.chuyen.map((c) => c.cau)].join(' ');

export function dungDeHanhTrinh(q: DocQuang, linhVuc: { id: string; nhan: string }[] = []): DeHanhTrinh {
  return {
    moc: q.moc,
    ...chonBaChuyen(q),
    veMinh: q.veMinh,
    linhVuc: linhVuc.flatMap((lv) => (q.linhVuc[lv.id] ? [{ ...lv, doc: q.linhVuc[lv.id] }] : [])),
  };
}

export function loiGoiHanhTrinh(de: DeHanhTrinh): { system: string; user: string } {
  const sao = new Set([de.dangMo, de.dangCang, de.canCho, ...de.linhVuc.map((l) => l.doc)].flatMap((d) => d.chuyen.map((c) => c.sao)));
  const trung = (m: Mau) => m.sao.filter((s) => sao.has(s)).length;
  const mau = trung(MAU[1]) < trung(MAU[0]) ? MAU[1].bai : MAU[0].bai;
  const bai = {
    [KHOA.dangMo]: mau.dangMo,
    [KHOA.dangCang]: mau.dangCang,
    [KHOA.canCho]: mau.canCho,
    ghepLai: mau.ghepLai,
    ...(de.linhVuc.length ? { linhVuc: Object.fromEntries(de.linhVuc.map((l) => [l.id, mau.linhVuc![l.id]])) } : {}),
  };
  const muc = (ten: string, d: DocChuyen) => `- ${ten} (${TEN_CHUYEN[d.nhom]}): ${keDoc(d)}`;
  return {
    system: `${LOI_DAN_HANH_TRINH}\n\nBài mẫu, viết cho một người khác:\n${JSON.stringify(bai, null, 1)}`,
    user: [
      `Quãng đang nói: ${de.moc}`,
      'Mình đã xem lá số:',
      muc('totNhat, chuyện tốt nhất', de.dangMo),
      muc('khoNhat, chuyện khó nhất', de.dangCang),
      muc('nenBiet, chuyện cũng nên biết trước', de.canCho),
      ...(de.veMinh ? [`- Về chính bạn: ${de.veMinh.cau}`] : []),
      ...(de.linhVuc.length ? ['Từng ô riêng (linhVuc):', ...de.linhVuc.map((l) => muc(l.id, l.doc))] : []),
      '',
      'Celes viết:',
    ].join('\n'),
  };
}

const chuot = (s: unknown): string =>
  typeof s === 'string'
    ? s
        .replace(/\*\*|__|`/g, '')
        .replace(/\s*[—–]\s*(?=\p{L})/gu, (m, vi: number, ca: string) => (/\d\s*$/.test(ca.slice(0, vi)) ? m : ', '))
        .replace(/\s+/g, ' ')
        .trim()
    : '';

/** Lỗi cách nói đã gặp ở chat thì Hành trình cũng không được mắc lại: cùng một sổ lỗi */
const lien = (van: string, chuyen: DocChuyen['chuyen']) => suaLoiCu(noiCanCu(van, chuyen));

/** Đọc bài model trả về. Ba ô chính sai một ô là bỏ cả bài; ô lĩnh vực sai thì chỉ bỏ ô đó. */
export function docBaiHanhTrinh(text: string, de: DeHanhTrinh): NhipHanhTrinh | null {
  const d = docObjectJson(text) as Record<string, unknown> | null;
  if (!d) return null;
  const minh = de.veMinh ? [de.veMinh] : [];
  const kho = (ds: DocChuyen[]) => ({
    chuyen: [...ds.flatMap((x) => x.chuyen), ...minh],
    biet: [de.moc, ...ds.map(keDoc), ...minh.map((c) => c.cau)].join('\n'),
  });
  const ca = kho([de.dangMo, de.dangCang, de.canCho]);
  const o = (k: 'dangMo' | 'dangCang' | 'canCho'): ChuyenDong | null => {
    const v = d[KHOA[k]] as { tieuDe?: unknown; noiDung?: unknown } | undefined;
    const tieuDe = chuot(v?.tieuDe).replace(/\.$/, '');
    const noiDung = lien(chuot(v?.noiDung), de[k].chuyen);
    if (!tieuDe || noiDung.length < 40) return null;
    return soatChuyenKe(`${tieuDe}. ${noiDung}`, kho([de[k]])).length ? null : { tieuDe, noiDung };
  };
  const [dangMo, dangCang, canCho] = [o('dangMo'), o('dangCang'), o('canCho')];
  const ghepLai = lien(chuot(d.ghepLai), ca.chuyen);
  if (!dangMo || !dangCang || !canCho || ghepLai.length < 30 || soatChuyenKe(ghepLai, ca).length) return null;

  const vao = (d.linhVuc ?? {}) as Record<string, unknown>;
  const linhVuc: Record<string, string> = {};
  for (const l of de.linhVuc) {
    const van = lien(chuot(vao[l.id]), l.doc.chuyen);
    if (van.length >= 30 && !soatChuyenKe(van, kho([l.doc])).length) linhVuc[l.id] = van;
  }
  return { dangMo, dangCang, canCho, ghepLai, ...(Object.keys(linhVuc).length ? { linhVuc } : {}) };
}

export async function sinhNhipHanhTrinh(vao: {
  laSo: LaSo;
  cap: CapLuanHan;
  namXem: number;
  thangXem: number;
  /** Sáu ô lĩnh vực. Bỏ trống thì model không viết phần này. */
  linhVuc?: { id: string; nhan: string }[];
  goi?: typeof goiVoiFallback;
}): Promise<{ noiDung: NhipHanhTrinh; provider: string; model: string; phienBan: Record<string, string> } | null> {
  const de = dungDeHanhTrinh(docQuang(vao.laSo, vao.cap, vao.namXem, vao.thangXem), vao.linhVuc);
  try {
    const kq = await (vao.goi ?? goiVoiFallback)({ viec: 'hanh-trinh', ...loiGoiHanhTrinh(de), maxTokens: de.linhVuc.length ? 4800 : 2000 });
    const noiDung = docBaiHanhTrinh(kq.text, de);
    if (!noiDung) {
      console.warn('[nhip-hanh-trinh] bài model viết không dùng được, trang giữ chữ viết sẵn');
      return null;
    }
    return { noiDung, provider: kq.provider, model: kq.model, phienBan: { nhip: PHIEN_BAN_KE_HAN, phuongPhap: PHUONG_PHAP.phienBan } };
  } catch (e) {
    console.warn('[nhip-hanh-trinh] gọi model hỏng', e instanceof Error ? e.name : 'loi');
    return null;
  }
}
