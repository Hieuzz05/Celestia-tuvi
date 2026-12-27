/**
 * Máy canh luật "không sao nào mặc định tốt hay xấu" — npx tsx scripts/test-chieu-sao.ts
 *
 * Chạy OFFLINE, không chạm database, không gọi model.
 *
 * Quyết định của chủ dự án (11/11/2026, CELES-72): "trong tử vi không được xét mặc
 * định một sao là tốt hay xấu", "phải xét các bộ sao liên kết", "không có chuyện sao
 * ở cung xung chiếu là lực cản", "không có sao nào luôn đắc". Nguồn sách và lý do:
 * docs/ra-soat/QUYET-DINH-2026-11-11.md.
 *
 * Năm tầng:
 *  1. Ca dựng tay: từng bộ sao trong quyết định ra đúng chiều (lib/tuvi/chieu-sao.ts).
 *  2. Mẫu rộng lá số thật: không vỡ, và không sát tinh / chính tinh nào chỉ ra
 *     MỘT chiều trên mọi lá số (nếu có, tức là nó đang bị gán nhãn cố định).
 *  3. Không đọc `tinhChat` để luận: chỉ mệnh bàn được dùng nó để chia cột.
 *  4. Không còn câu khuôn cũ ép "luôn có lực ngược" trong chữ gửi model / người dùng.
 *  5. Sao GỐC không mang lời của một năm (CELES-73, 87), sao ở cung người thân tả đúng người (CELES-17).
 */

import fs from 'node:fs';
import path from 'node:path';
import { lapLaSo, type Cung, type GioiTinh, type LaSo } from '../lib/tuvi/ansao';
import {
  capKhacTrongCung,
  chieuCungDoi,
  chieuSao,
  chieuSaoLuu,
  chieuTuanTriet,
  chieuTuHoaHan,
  loiTuanTriet,
  phiaCuaChieu,
  yTuanTriet,
  SAT_TINH,
  xetVoChinhDieu,
  type Chieu,
} from '../lib/tuvi/chieu-sao';
import { CHI, CHINH_TINH, type Sao } from '../lib/tuvi/constants';
import {
  coNetNguoi,
  doiSangNguoi,
  KHUON,
  netNguoi,
  netSaoGoc,
  NGUOI_CUA_CUNG,
  taDuocNguoi,
} from '../lib/tuvi/quick-read-noi-dung';
import { dungDuKien } from '../lib/rag/v3/du-kien';
import { CAU_HOI_V3 } from '../lib/rag/v3/khung';

let sai = 0;
function kiem(ten: string, ok: boolean, chiTiet?: unknown) {
  if (!ok) sai += 1;
  console.log(
    `  ${ok ? 'OK  ' : 'SAI '} ${ten}${!ok && chiTiet !== undefined ? ` — ${JSON.stringify(chiTiet)}` : ''}`
  );
}

// ---------------------------------------------------------------------------
// Lá số dựng tay
// ---------------------------------------------------------------------------

const CHINH = new Set<string>(CHINH_TINH);
type DoSang = Sao['doSang'];
type DatCung = {
  sao?: [string, DoSang?][];
  tuan?: boolean;
  triet?: boolean;
  tenCung?: string;
  trangSinh?: string;
  menh?: boolean;
};

function taoSao(ten: string, doSang?: DoSang): Sao {
  const loai = ten.startsWith('Hóa ') ? 'tu-hoa' : CHINH.has(ten) ? 'chinh-tinh' : 'phu-tinh';
  return { ten, loai, doSang: doSang ?? null };
}

/** canNamIndex 0 = Giáp: Hóa Kỵ đi với Thái Dương, Hóa Lộc với Liêm Trinh */
function laSoGia(dat: Record<number, DatCung>, canNamIndex = 0, chiNamIndex = 0): LaSo {
  const cungs: Cung[] = Array.from({ length: 12 }, (_, i) => {
    const d = dat[i] ?? {};
    return {
      chiIndex: i,
      chi: CHI[i],
      can: '',
      tenCung: d.tenCung ?? `Cung ${i}`,
      laCungMenh: !!d.menh,
      laCungThan: false,
      sao: (d.sao ?? []).map(([t, s]) => taoSao(t, s)),
      trangSinh: d.trangSinh ?? 'Trường Sinh',
      coTuan: !!d.tuan,
      coTriet: !!d.triet,
    };
  });
  return { cungs, canNamIndex, chiNamIndex } as unknown as LaSo;
}

function chieuCua(laSo: LaSo, chi: number, ten: string): Chieu | undefined {
  const cung = laSo.cungs[chi];
  const s = cung.sao.find((x) => x.ten === ten);
  return s ? chieuSao(laSo, cung, s).chieu : undefined;
}

const TY = 0, SUU = 1, DAN = 2, MAO = 3, THIN = 4, NGO = 6, THAN = 8;

console.log('\n1. Bộ sao dựng tay');

{
  const ls = laSoGia({ [NGO]: { sao: [['Kình Dương', 'D'], ['Thất Sát', 'M']] } });
  kiem('Kình Dương đắc đi cùng Thất Sát (cặp chỉ huy) → thuận', chieuCua(ls, NGO, 'Kình Dương') === 'thuan');
}
{
  const ls = laSoGia({ [TY]: { sao: [['Kình Dương', 'H']] } });
  kiem('Kình Dương hãm đứng một mình → cản', chieuCua(ls, TY, 'Kình Dương') === 'can');
}
{
  const ls = laSoGia({ [TY]: { sao: [['Kình Dương', 'H']] }, [THIN]: { sao: [['Tử Vi', 'M']] } });
  kiem('Kình Dương hãm bị Tử Vi sáng ở tam hợp chế → hai mặt', chieuCua(ls, TY, 'Kình Dương') === 'hai-mat');
}
{
  const ls = laSoGia({ [TY]: { sao: [['Địa Kiếp', 'H']] }, [THIN]: { sao: [['Tử Vi', 'M']] } });
  kiem('Địa Kiếp hãm: Tử Vi không chế được Không Kiếp → cản', chieuCua(ls, TY, 'Địa Kiếp') === 'can');
}
{
  const ls = laSoGia({ [DAN]: { sao: [['Đà La', 'H']] } });
  kiem('Đà La ở tứ sinh → hai mặt, không xếp cản', chieuCua(ls, DAN, 'Đà La') === 'hai-mat');
}
{
  const ls = laSoGia({ [SUU]: { sao: [['Thái Dương', 'H'], ['Hóa Kỵ']], tuan: true } });
  kiem('Hóa Kỵ đi với Thái Dương ở Sửu có Tuần → thuận (HS:1749)', chieuCua(ls, SUU, 'Hóa Kỵ') === 'thuan');
  const ls2 = laSoGia({ [SUU]: { sao: [['Thái Dương', 'H'], ['Hóa Kỵ']] } });
  kiem('Hóa Kỵ với Thái Dương ở Sửu KHÔNG Tuần Triệt → không thuận', chieuCua(ls2, SUU, 'Hóa Kỵ') !== 'thuan');
}
// Ca chuyên gia 12/11/2026 (CELES-72)
{
  const nn = (them: [string, DoSang?][], o: Partial<DatCung>) =>
    laSoGia({ [7]: { sao: [['Thái Dương', 'D'], ['Thái Âm', 'D'], ...them], ...o } });
  kiem('Nhật Nguyệt ở Mùi + Tuần → thuận', chieuCua(nn([], { tuan: true }), 7, 'Thái Âm') === 'thuan');
  kiem('Nhật Nguyệt ở Mùi + Tuần + Đà đồng cung → hai mặt', chieuCua(nn([['Đà La', 'H']], { tuan: true }), 7, 'Thái Âm') === 'hai-mat');
  kiem('Nhật Nguyệt ở Mùi chỉ có Triệt → hai mặt (nặng tiền vận)', chieuCua(nn([], { triet: true }), 7, 'Thái Dương') === 'hai-mat');
}
{
  // Mệnh Hợi tuổi Nhâm: Vũ Phá hãm, Vũ Khúc Hóa Kỵ, Lộc Tồn, Tuần → Kỵ vẫn cản (Kình Đà giáp Kỵ, VTL:761)
  const ls = laSoGia(
    { [11]: { sao: [['Vũ Khúc', 'H'], ['Phá Quân', 'H'], ['Hóa Kỵ'], ['Lộc Tồn']], tuan: true } },
    8
  );
  kiem('Kỵ gặp Tuần không nhẹ đi: Mệnh Hợi tuổi Nhâm → Kỵ cản', chieuCua(ls, 11, 'Hóa Kỵ') === 'can');
  kiem('…còn Vũ Phá hãm gặp Tuần thì giảm xấu → hai mặt', chieuCua(ls, 11, 'Phá Quân') === 'hai-mat');
}
{
  const ls = laSoGia({ [DAN]: { sao: [['Vũ Khúc', 'D'], ['Thiên Tướng', 'D'], ['Hóa Kỵ']], triet: true } }, 8);
  kiem('Vũ Tướng + Kỵ + Triệt: Kỵ không nhẹ đi → hai mặt', chieuCua(ls, DAN, 'Hóa Kỵ') === 'hai-mat');
  const ls2 = laSoGia({ [DAN]: { sao: [['Vũ Khúc', 'D'], ['Hóa Kỵ'], ['Địa Kiếp', 'H']], triet: true } }, 8);
  kiem('Kỵ + Triệt + Địa Kiếp đồng cung → nặng thêm, cản', chieuCua(ls2, DAN, 'Hóa Kỵ') === 'can');
  const ls3 = laSoGia({ [TY]: { sao: [['Kình Dương', 'H'], ['Hóa Kỵ']], tuan: true } });
  kiem('Cung có Kỵ thì Tuần không "giải" trọn → tối đa hai mặt', chieuTuanTriet(ls3, ls3.cungs[TY])?.chieu !== 'thuan');
}
{
  const ls = laSoGia({ [DAN]: { sao: [['Thiên Hình', 'D']], triet: true } });
  kiem('Thiên Hình đắc gặp Triệt → yếu (kiếm gẫy, KL:2647)', chieuCua(ls, DAN, 'Thiên Hình') === 'yeu');
  kiem('…và Tuần Triệt ở cung đó không ra "giải"', chieuTuanTriet(ls, ls.cungs[DAN])?.chieu !== 'thuan');
  const ls2 = laSoGia({ [TY]: { sao: [['Thiên Hình', 'H']], tuan: true } });
  kiem('Thiên Hình hãm gặp Tuần → hai mặt, không lên thuận', chieuCua(ls2, TY, 'Thiên Hình') === 'hai-mat');
}
{
  // Tuổi Đinh: Cự Môn Hóa Kỵ. Gốc sáng ở Tý xung sang Ngọ
  const ls = laSoGia({ [TY]: { sao: [['Cự Môn', 'V'], ['Hóa Kỵ']] } }, 3);
  const r = chieuCungDoi(ls, ls.cungs[NGO]);
  kiem('Kỵ gốc sáng xung về → kyXung, mức hai mặt', r.kyXung && r.chieu === 'hai-mat', r.chieu);
  const ls2 = laSoGia({ [TY]: { sao: [['Cự Môn', 'V'], ['Hóa Kỵ']] }, [NGO]: { sao: [['Lộc Tồn']] } }, 3);
  kiem('Lộc bị Kỵ xung → cản bất kể gốc (VTL:701)', chieuCungDoi(ls2, ls2.cungs[NGO]).chieu === 'can');
  const ls3 = laSoGia({ [THIN]: { sao: [['Cự Môn', 'H'], ['Hóa Kỵ']] }, [10]: { sao: [['Thiên Đồng', 'H']] } }, 3);
  kiem('Đồng ở Tuất tuổi Đinh, Cự Kỵ xung về là cách tốt → không xung phá', !chieuCungDoi(ls3, ls3.cungs[10]).kyXung);
}
{
  const ls = laSoGia({ [TY]: { sao: [['Thái Dương', 'H'], ['Hóa Kỵ']] } });
  kiem('Hóa Kỵ trên Thái Dương hãm ở Tý → cản', chieuCua(ls, TY, 'Hóa Kỵ') === 'can');
}
{
  const ls = laSoGia({ [TY]: { sao: [['Thiên Phủ', 'M']], tuan: true } });
  kiem('Thiên Phủ gặp Tuần (kho rỗng) → cản', chieuCua(ls, TY, 'Thiên Phủ') === 'can');
}
{
  const ls = laSoGia({ [NGO]: { sao: [['Tử Vi', 'M']], tuan: true } });
  kiem('Chính tinh sáng gặp Tuần → yếu (nét còn, không ra sức)', chieuCua(ls, NGO, 'Tử Vi') === 'yeu');
}
{
  const ls = laSoGia({ [MAO]: { sao: [['Thiên Cơ', 'H']], triet: true } });
  kiem('Chính tinh hãm gặp Triệt → hai mặt (giảm xấu)', chieuCua(ls, MAO, 'Thiên Cơ') === 'hai-mat');
}
{
  const ls = laSoGia({ [MAO]: { sao: [['Thiên Cơ', 'H']] } });
  kiem('Chính tinh hãm không gặp sát → yếu, không phải cản', chieuCua(ls, MAO, 'Thiên Cơ') === 'yeu');
}
{
  const ls = laSoGia({ [DAN]: { sao: [['Thiên Mã'], ['Đà La', 'H']] } });
  kiem('Thiên Mã gặp Đà La (chiết túc) → cản', chieuCua(ls, DAN, 'Thiên Mã') === 'can');
}
{
  const ls = laSoGia({ [DAN]: { sao: [['Thiên Mã']], tuan: true } });
  kiem('Thiên Mã gặp Tuần → cản: không có sao nào luôn đắc', chieuCua(ls, DAN, 'Thiên Mã') === 'can');
}
{
  const ls = laSoGia({ [DAN]: { sao: [['Thiên Mã'], ['Lộc Tồn']] } });
  kiem('Thiên Mã gặp Lộc Tồn → thuận', chieuCua(ls, DAN, 'Thiên Mã') === 'thuan');
}
{
  const ls = laSoGia({ [THIN]: { sao: [['Hóa Lộc'], ['Địa Kiếp', 'H']] } });
  kiem('Hóa Lộc gặp Địa Kiếp đồng cung → cản', chieuCua(ls, THIN, 'Hóa Lộc') === 'can');
}
{
  const ls = laSoGia({ [THIN]: { sao: [['Hóa Lộc'], ['Hóa Kỵ']] } });
  kiem('Cặp khắc thật: Lộc gặp Kỵ', capKhacTrongCung(ls, ls.cungs[THIN]).includes('loc-ky'));
  const ls2 = laSoGia({ [THIN]: { sao: [['Văn Xương'], ['Thiên Hình']] } });
  kiem(
    'Có sao nhóm cát lẫn nhóm sát trong cung KHÔNG tự thành cặp khắc',
    capKhacTrongCung(ls2, ls2.cungs[THIN]).length === 0
  );
}

console.log('\n2. Cung đối chiếu sang không mặc định là cản');
{
  const ls = laSoGia({ [NGO]: { sao: [['Tử Vi', 'M']] } });
  const r = chieuCungDoi(ls, ls.cungs[TY]);
  kiem('Đối diện có Tử Vi sáng, không Kỵ → thuận', r.chieu === 'thuan', r.chieu);
}
{
  const ls = laSoGia({ [TY]: { sao: [['Thái Dương', 'H'], ['Hóa Kỵ']] } });
  const r = chieuCungDoi(ls, ls.cungs[NGO]);
  kiem('Đối diện có Hóa Kỵ xung về → cản', r.chieu === 'can' && r.kyXung, r);
}
{
  const ls = laSoGia({ [SUU]: { sao: [['Thái Dương', 'H'], ['Hóa Kỵ']], tuan: true } });
  const r = chieuCungDoi(ls, ls.cungs[7]);
  kiem('Kỵ đã thành tốt ở cung đối (Nhật ở Sửu) → không xung phá', !r.kyXung && r.chieu !== 'can', r);
}
{
  const ls = laSoGia({});
  kiem('Đối diện trống → trung, không cản', chieuCungDoi(ls, ls.cungs[TY]).chieu === 'trung');
}

console.log('\n3. Tuần Triệt và vô chính diệu');
{
  const ls = laSoGia({ [TY]: { sao: [['Kình Dương', 'H']], tuan: true } });
  kiem('Tuần trên sát hãm → giải', chieuTuanTriet(ls, ls.cungs[TY])?.ly === 'giai');
  const ls2 = laSoGia({ [TY]: { sao: [['Tử Vi', 'M']], tuan: true } });
  kiem('Tuần trên chính tinh sáng → bẻ', chieuTuanTriet(ls2, ls2.cungs[TY])?.ly === 'be');
  const ls3 = laSoGia({ [TY]: { sao: [['Tử Vi', 'M']], tuan: true, tenCung: 'Tật Ách' } });
  kiem('Tuần ở Tật Ách → tốt', chieuTuanTriet(ls3, ls3.cungs[TY])?.ly === 'tat-ach');
  const trong = laSoGia({});
  kiem('Cung không Tuần Triệt → null', chieuTuanTriet(trong, trong.cungs[TY]) === null);
}
{
  // CELES-49: Tuần và Triệt không cùng một luật. Mỗi ca kèm chỗ sách nói.
  const xet = (dat: Record<number, DatCung>, chi: number) => {
    const ls = laSoGia(dat);
    return { ls, r: chieuTuanTriet(ls, ls.cungs[chi]) };
  };
  const tat = xet({ [TY]: { sao: [['Kình Dương', 'H']], triet: true, tenCung: 'Tật Ách' } }, TY).r;
  kiem('Triệt ở Tật Ách, kể cả khi có sát → điều lành (HS:4254)', tat?.chieu === 'thuan' && tat.ly === 'tat-ach', tat);

  const thatSat = xet({ [DAN]: { sao: [['Thất Sát', 'H']], triet: true } }, DAN).r;
  kiem('Thất Sát hãm gặp Triệt → giải (AB:4806)', thatSat?.ly === 'giai', thatSat);
  const phu = xet({ [TY]: { sao: [['Thiên Phủ', 'M']], tuan: true } }, TY).r;
  kiem('Thiên Phủ gặp Tuần → bẻ (KL:2671)', phu?.ly === 'be', phu);

  // CK:1238: cung trống sẵn có Kình, Kiếp: gặp Tuần thì hay, gặp Triệt thì tối nguy
  const saoXau: [string, DoSang?][] = [['Kình Dương', 'H'], ['Địa Kiếp', 'H']];
  const gapTuan = xet({ [TY]: { sao: saoXau, tuan: true } }, TY);
  kiem('Cung trống có sát sẵn, gặp Tuần → giải', gapTuan.r?.chieu === 'thuan' && gapTuan.r.ly === 'giai', gapTuan.r);
  const gapTriet = xet({ [TY]: { sao: saoXau, triet: true } }, TY);
  kiem('Cung trống có sát sẵn, chỉ gặp Triệt → chắn, cản', gapTriet.r?.chieu === 'can' && gapTriet.r.ly === 'chan', gapTriet.r);
  kiem('…và sát tinh ở đó không được gỡ', chieuCua(gapTriet.ls, TY, 'Kình Dương') === 'can');
  const gapCaHai = xet({ [TY]: { sao: saoXau, tuan: true, triet: true } }, TY).r;
  kiem('…có cả Tuần lẫn Triệt → hai mặt', gapCaHai?.chieu === 'hai-mat', gapCaHai);
  kiem('Cung trống không có sát, gặp Triệt → không phải "chắn"', xet({ [TY]: { triet: true } }, TY).r?.ly !== 'chan');
  kiem(
    'Đà La một mình ở tứ sinh gặp Triệt → không phải "chắn" (Đà La độc thủ)',
    xet({ [DAN]: { sao: [['Đà La', 'H']], triet: true } }, DAN).r?.ly !== 'chan'
  );
  kiem(
    'Có chính tinh đi cùng sát hãm, gặp Triệt → không phải "chắn"',
    xet({ [TY]: { sao: [['Thiên Đồng', 'H'], ...saoXau], triet: true } }, TY).r?.ly !== 'chan'
  );

  // KL:2671 tướng mất đầu; AB:4794 đủ bộ Tử Phủ Vũ Tướng thì không sợ lắm
  const tuong = xet({ [SUU]: { sao: [['Thiên Tướng', 'D']], triet: true } }, SUU).r;
  kiem('Thiên Tướng đơn gặp Triệt → cản', tuong?.chieu === 'can' && tuong.ly === 'be', tuong);
  const duBo = xet(
    { [THIN]: { sao: [['Tử Vi', 'V'], ['Thiên Tướng', 'V']], triet: true }, [TY]: { sao: [['Vũ Khúc', 'V'], ['Thiên Phủ', 'M']] } },
    THIN
  ).r;
  kiem('Thiên Tướng trong đủ bộ Tử Phủ Vũ Tướng gặp Triệt → hai mặt', duBo?.chieu === 'hai-mat', duBo);
  const tuongTuan = xet({ [SUU]: { sao: [['Thiên Tướng', 'D']], tuan: true } }, SUU).r;
  kiem('Thiên Tướng gặp Tuần (không phải Triệt) → bẻ như sao sáng khác', tuongTuan?.ly === 'be', tuongTuan);

  // HS:4236: Tuần chỉ làm nhẹ, Triệt mới có thể xoay hẳn
  kiem('Lời Tuần giải: nhẹ đi chứ không thành tốt', loiTuanTriet('Tuần', 'giai').includes('chứ không thành tốt'));
  kiem('Lời Triệt giải: có thể thành tốt', loiTuanTriet('Triệt', 'giai').includes('thành tốt'));
  kiem('Lời Tật Ách không hứa khỏi bệnh', loiTuanTriet('Tuần', 'tat-ach').includes('không có nghĩa là không bao giờ ốm'));
}
{
  const ls = laSoGia({ [TY]: { tuan: true }, [THIN]: { triet: true }, [THAN]: { sao: [['Địa Không', 'H']] } });
  const r = xetVoChinhDieu(ls, ls.cungs[TY]);
  kiem('Vô chính diệu gặp Tam Không → thuận', r?.chieu === 'thuan' && r.soKhong >= 3, r);
}

console.log('\n3b. Phụ tinh không có độ sáng: xét theo cung và bộ, không mặc định cản (chuyên gia 12/11)');
{
  const TUAT = 10, DAU = 9, HOI = 11, TY_ = 5;
  // La Võng chỉ tác động khi Mệnh/Thân ở đó và có Đà La (NLTT:372, KL:2669)
  const coDa = laSoGia({ [TUAT]: { sao: [['Địa Võng'], ['Đà La', 'H']], menh: true } }, 8);
  kiem('Mệnh ở Tuất có Đà La: Địa Võng → cản', chieuCua(coDa, TUAT, 'Địa Võng') === 'can');
  const khongDa = laSoGia({ [TUAT]: { sao: [['Địa Võng']], menh: true } });
  kiem('Mệnh ở Tuất không Đà La: Địa Võng → trung', chieuCua(khongDa, TUAT, 'Địa Võng') === 'trung');
  const khongMenh = laSoGia({ [THIN]: { sao: [['Thiên La'], ['Đà La', 'H']] } });
  kiem('Thìn có Đà mà không phải Mệnh/Thân: Thiên La → trung', chieuCua(khongMenh, THIN, 'Thiên La') === 'trung');
  // Thương Sứ chỉ xem hạn (HS:4057)
  const ts = laSoGia({ [NGO]: { sao: [['Thiên Thương'], ['Kình Dương', 'H']], tenCung: 'Nô Bộc' } });
  kiem('Thiên Thương trên lá số gốc → trung', chieuCua(ts, NGO, 'Thiên Thương') === 'trung');
  // Phá Toái (KL:2649, TĐ:1030, NL74:337)
  const phaQuan = laSoGia({ [DAU]: { sao: [['Phá Quân', 'H'], ['Phá Toái']], tenCung: 'Mệnh' } });
  kiem('Phá Quân cư Mệnh có Phá Toái → thuận', chieuCua(phaQuan, DAU, 'Phá Toái') === 'thuan');
  const luong = laSoGia({ [DAU]: { sao: [['Thiên Lương', 'H'], ['Phá Toái']], tenCung: 'Mệnh' } });
  kiem('Phá Toái đi với Thiên Lương → cản', chieuCua(luong, DAU, 'Phá Toái') === 'can');
  // Cô Thần (BT:340, TĐ:618, NL74:348)
  kiem('Cô Thần ở Tài Bạch → thuận', chieuCua(laSoGia({ [DAN]: { sao: [['Cô Thần']], tenCung: 'Tài Bạch' } }), DAN, 'Cô Thần') === 'thuan');
  kiem('Cô Thần ở Phu Thê không quý tinh → cản', chieuCua(laSoGia({ [DAN]: { sao: [['Cô Thần']], tenCung: 'Phu Thê' } }), DAN, 'Cô Thần') === 'can');
  kiem('Tuổi Sửu, Cô Thần ở Dần (Phu Thê) → hai mặt', chieuCua(laSoGia({ [DAN]: { sao: [['Cô Thần']], tenCung: 'Phu Thê' } }, 0, SUU), DAN, 'Cô Thần') === 'hai-mat');
  kiem('Cô Thần ở Phụ Mẫu, không câu sách nào khớp → trung', chieuCua(laSoGia({ [DAN]: { sao: [['Cô Thần']], tenCung: 'Phụ Mẫu' } }), DAN, 'Cô Thần') === 'trung');
  // Thiên Không (HS:3916, HS:3926, NL74:288)
  kiem('Thiên Không ở Tật Ách → thuận', chieuCua(laSoGia({ [THIN]: { sao: [['Thiên Không']], tenCung: 'Tật Ách' } }), THIN, 'Thiên Không') === 'thuan');
  kiem('Thiên Không ở Tài Bạch tại Thìn → cản', chieuCua(laSoGia({ [THIN]: { sao: [['Thiên Không']], tenCung: 'Tài Bạch' } }), THIN, 'Thiên Không') === 'can');
  kiem('Thiên Không ở Hợi (đắc) → hai mặt, không thuận', chieuCua(laSoGia({ [HOI]: { sao: [['Thiên Không']], tenCung: 'Phụ Mẫu' } }), HOI, 'Thiên Không') === 'hai-mat');
  // Lưu Hà (TĐ:978, HS:3412)
  kiem('Lưu Hà + Thanh Long ở Quan → hai mặt', chieuCua(laSoGia({ [TY_]: { sao: [['Lưu Hà'], ['Thanh Long']], tenCung: 'Quan Lộc' } }), TY_, 'Lưu Hà') === 'hai-mat');
  kiem('Lưu Hà + Cự Môn Hóa Kỵ → cản', chieuCua(laSoGia({ [TY_]: { sao: [['Lưu Hà'], ['Cự Môn', 'H'], ['Hóa Kỵ']] } }), TY_, 'Lưu Hà') === 'can');
  // Kiếp Sát / Lưu Hà khắc Lộc Tồn (KL:2635-2637)
  kiem('Lộc Tồn đồng cung Kiếp Sát → cản', chieuCua(laSoGia({ [TY_]: { sao: [['Lộc Tồn'], ['Kiếp Sát']] } }), TY_, 'Lộc Tồn') === 'can');
  kiem('Kiếp Sát ở Quan Lộc với Thất Sát → thuận', chieuCua(laSoGia({ [TY_]: { sao: [['Thất Sát', 'M'], ['Kiếp Sát']], tenCung: 'Quan Lộc' } }), TY_, 'Kiếp Sát') === 'thuan');
  kiem('Kiếp Sát một mình → trung', chieuCua(laSoGia({ [TY_]: { sao: [['Kiếp Sát']] } }), TY_, 'Kiếp Sát') === 'trung');
  // GOC_TOT không mặc định thuận
  kiem('Tả Phù đồng cung Kình Dương hãm → hai mặt', chieuCua(laSoGia({ [TY_]: { sao: [['Tả Phù'], ['Kình Dương', 'H']] } }), TY_, 'Tả Phù') === 'hai-mat');
  kiem('Hồng Loan gặp Hóa Kỵ → hai mặt', chieuCua(laSoGia({ [TY_]: { sao: [['Hồng Loan'], ['Hóa Kỵ']] } }), TY_, 'Hồng Loan') === 'hai-mat');
}

console.log('\n4. Sao lưu và tứ hoá hạn: xét như sao gốc theo cung, không bảng gán sẵn (CELES-90)');
{
  // Kình Dương đắc địa ở Thìn Tuất Sửu Mùi, hãm ở Tý Ngọ Mão Dậu (bảng đắc hãm) — TVTH:1105
  const tron = laSoGia({});
  const kinhHam = chieuSaoLuu(tron, 'Lưu Kình Dương', 0).chieu; // Tý
  const kinhDac = chieuSaoLuu(tron, 'Lưu Kình Dương', 4).chieu; // Thìn
  kiem('Lưu Kình ở chỗ hãm và chỗ đắc không cùng một chiều', kinhHam !== kinhDac, { kinhHam, kinhDac });
  kiem('Lưu Kình hãm → cản', kinhHam === 'can', kinhHam);
  kiem('Lưu Thái Tuế không đứng phía nào', phiaCuaChieu(chieuSaoLuu(tron, 'Lưu Thái Tuế', 3).chieu) === null);
  const locKiep = laSoGia({ 5: { sao: [['Địa Kiếp']] } });
  kiem('Lưu Lộc Tồn gặp Địa Kiếp → không thuận', chieuSaoLuu(locKiep, 'Lưu Lộc Tồn', 5).chieu !== 'thuan');
  const maDa = laSoGia({ 2: { sao: [['Đà La', 'H']], triet: true } });
  kiem('Lưu Thiên Mã gặp Đà La + Triệt → không thuận', chieuSaoLuu(maDa, 'Lưu Thiên Mã', 2).chieu !== 'thuan');
  // Tứ hoá hạn tuỳ sao được hoá sáng / hãm (TT2:667)
  const kyHam = laSoGia({ 6: { sao: [['Cự Môn', 'H']] } });
  const kySang = laSoGia({ 6: { sao: [['Cự Môn', 'V']] } });
  kiem('Kỵ hạn trên sao hãm → cản', chieuTuHoaHan(kyHam, 'Hóa Kỵ', 'Cự Môn', 6).chieu === 'can');
  kiem('Kỵ hạn trên sao sáng → không mặc định cản', chieuTuHoaHan(kySang, 'Hóa Kỵ', 'Cự Môn', 6).chieu !== 'can');
  const locKk = laSoGia({ 8: { sao: [['Thái Âm', 'M'], ['Địa Không']] } });
  kiem('Lộc hạn gặp Không Kiếp → cản', chieuTuHoaHan(locKk, 'Hóa Lộc', 'Thái Âm', 8).chieu === 'can');
  const locSang = laSoGia({ 8: { sao: [['Thái Âm', 'M']] } });
  kiem('Lộc hạn trên sao sáng, không sao phá → thuận', chieuTuHoaHan(locSang, 'Hóa Lộc', 'Thái Âm', 8).chieu === 'thuan');
}

// ---------------------------------------------------------------------------
// Mẫu rộng lá số thật
// ---------------------------------------------------------------------------

console.log('\n5. Mẫu rộng lá số thật');
{
  const chieuTheoSao = new Map<string, Set<Chieu>>();
  const doiTheoChieu = new Map<Chieu, number>();
  const demTuanTriet = new Map<string, number>();
  const ttSai: string[] = [];
  let soLaSo = 0;
  let loi: unknown = null;
  const xemHanSai: string[] = [];
  try {
    for (let nam = 1960; nam <= 2005; nam += 3) {
      for (const thang of [1, 4, 7, 10]) {
        for (const gio of [0, 3, 6, 9]) {
          for (const gioiTinh of ['nam', 'nu'] as GioiTinh[]) {
            const laSo = lapLaSo({ ngay: 5 + (nam % 20), thang, nam, gio, gioiTinh });
            soLaSo += 1;
            for (const cung of laSo.cungs) {
              for (const s of cung.sao) {
                const c = chieuSao(laSo, cung, s).chieu;
                if ((s.ten === 'Thiên Thương' || s.ten === 'Thiên Sứ') && c !== 'trung') xemHanSai.push(`${s.ten}@${cung.chi}`);
                if ((s.ten === 'Thiên La' || s.ten === 'Địa Võng') && c === 'can' &&
                    !((cung.laCungMenh || cung.laCungThan) && cung.sao.some((x) => x.ten === 'Đà La'))) {
                  xemHanSai.push(`${s.ten}@${cung.chi}`);
                }
                if (!chieuTheoSao.has(s.ten)) chieuTheoSao.set(s.ten, new Set());
                chieuTheoSao.get(s.ten)!.add(c);
              }
              const d = chieuCungDoi(laSo, cung).chieu;
              doiTheoChieu.set(d, (doiTheoChieu.get(d) ?? 0) + 1);
              const tt = chieuTuanTriet(laSo, cung);
              if (tt) {
                demTuanTriet.set(tt.ly, (demTuanTriet.get(tt.ly) ?? 0) + 1);
                const trong = !cung.sao.some((x) => CHINH.has(x.ten));
                if (cung.tenCung === 'Tật Ách' && tt.chieu !== 'thuan') ttSai.push(`Tật Ách ${cung.chi}`);
                if (tt.ly === 'chan' && !(cung.coTriet && !cung.coTuan && trong)) ttSai.push(`chắn ${cung.chi}`);
              }
              xetVoChinhDieu(laSo, cung);
              capKhacTrongCung(laSo, cung);
            }
          }
        }
      }
    }
  } catch (e) {
    loi = e instanceof Error ? e.message : String(e);
  }
  kiem(`Chạy ${soLaSo} lá số không vỡ`, loi === null, loi);

  const motChieu = [...SAT_TINH, ...CHINH_TINH, 'Thiên Mã', 'Hóa Kỵ', 'Hóa Lộc'].filter(
    (t) => (chieuTheoSao.get(t)?.size ?? 0) < 2
  );
  kiem(
    'Không sát tinh / chính tinh / Mã / Lộc / Kỵ nào chỉ ra một chiều trên mọi lá số',
    motChieu.length === 0,
    motChieu.map((t) => [t, [...(chieuTheoSao.get(t) ?? [])]])
  );
  kiem('Thương Sứ La Võng không bị đóng dấu cản trên lá số gốc (trừ La Võng có Mệnh/Thân + Đà La)', xemHanSai.length === 0, xemHanSai.slice(0, 5));
  const muoiSao = ['Kiếp Sát', 'Thiên Không', 'Cô Thần', 'Quả Tú', 'Lưu Hà', 'Phá Toái'].filter(
    (t) => (chieuTheoSao.get(t)?.size ?? 0) < 2
  );
  kiem('Phụ tinh không có độ sáng không ra một chiều trên mọi lá số', muoiSao.length === 0,
    muoiSao.map((t) => [t, [...(chieuTheoSao.get(t) ?? [])]]));
  kiem('Tuần Triệt trên lá số thật: Tật Ách luôn lành, "chắn" chỉ ở cung trống chỉ gặp Triệt', ttSai.length === 0, ttSai.slice(0, 5));
  kiem(
    'Tuần Triệt trên lá số thật ra đủ các ca, không ca nào nuốt hết',
    ['giai', 'be', 'chan', 'hai-mat', 'tat-ach'].every((k) => (demTuanTriet.get(k) ?? 0) > 0),
    Object.fromEntries(demTuanTriet)
  );
  const tong = [...doiTheoChieu.values()].reduce((a, b) => a + b, 0);
  const tiCan = (doiTheoChieu.get('can') ?? 0) / Math.max(tong, 1);
  kiem(
    `Cung đối chiếu sang không mặc định là cản (cản ${(tiCan * 100).toFixed(0)}% < 60%)`,
    tiCan < 0.6 && (doiTheoChieu.get('thuan') ?? 0) > 0,
    Object.fromEntries(doiTheoChieu)
  );
}

// ---------------------------------------------------------------------------
// Quét mã nguồn
// ---------------------------------------------------------------------------

const GOC = path.resolve(__dirname, '..');
const THU_MUC = ['lib', 'app', 'components', 'apps/celes-app/src', 'apps/celes-app/app'];

function duyet(thuMuc: string, ra: string[] = []): string[] {
  const tuyetDoi = path.join(GOC, thuMuc);
  if (!fs.existsSync(tuyetDoi)) return ra;
  for (const ten of fs.readdirSync(tuyetDoi, { withFileTypes: true })) {
    if (ten.name === 'node_modules' || ten.name.startsWith('.')) continue;
    const tuongDoi = `${thuMuc}/${ten.name}`;
    if (ten.isDirectory()) duyet(tuongDoi, ra);
    else if (/\.(ts|tsx)$/.test(ten.name)) ra.push(tuongDoi);
  }
  return ra;
}
const TEP = THU_MUC.flatMap((t) => duyet(t));

/** Dòng chú thích không tính: chú thích được phép nhắc luật cũ để giải thích vì sao bỏ */
const laChuThich = (dong: string) => /^\s*(\*|\/\/|\/\*)/.test(dong);

console.log('\n6. Không đọc tinhChat để luận');
{
  // Chỉ mệnh bàn được dùng nhãn nhóm sách để CHIA CỘT; engine sinh ra nó; chieu-sao giải thích nó
  const DUOC_PHEP = new Set([
    'lib/tuvi/constants.ts',
    'lib/tuvi/ansao.ts',
    'lib/tuvi/chieu-sao.ts',
    'components/laso/PalaceCell.tsx',
    'components/laso/DanhSachCung.tsx',
    'components/laso/TuViChart.tsx',
    'apps/celes-app/src/giao-dien/menh-ban.tsx',
  ]);
  const vi: string[] = [];
  for (const tep of TEP) {
    if (DUOC_PHEP.has(tep)) continue;
    fs.readFileSync(path.join(GOC, tep), 'utf8')
      .split('\n')
      .forEach((dong, i) => {
        if (!laChuThich(dong) && /tinhChat/.test(dong)) vi.push(`${tep}:${i + 1}`);
      });
  }
  kiem(
    'tinhChat chỉ xuất hiện ở engine và mệnh bàn (luận phải qua lib/tuvi/chieu-sao.ts)',
    vi.length === 0,
    vi
  );
}

console.log('\n7. Không còn câu khuôn ép "luôn có lực ngược"');
{
  const CAM: RegExp[] = [
    /TÌM LỰC NGƯỢC/,
    /luôn kéo bạn về hướng ngược lại/,
    /hay kéo bạn về hướng ngược lại/,
    /giữ không kịp/,
    /bắt buộc, chỉ để rỗng nếu thật sự không có/,
    /lực kéo ngược lại\./,
  ];
  const vi: string[] = [];
  for (const tep of TEP) {
    fs.readFileSync(path.join(GOC, tep), 'utf8')
      .split('\n')
      .forEach((dong, i) => {
        if (laChuThich(dong)) return;
        const trung = CAM.find((r) => r.test(dong));
        if (trung) vi.push(`${tep}:${i + 1} ${trung}`);
      });
  }
  kiem('Không câu khuôn cũ nào trong chữ gửi model hay người dùng', vi.length === 0, vi);
}

console.log('\n8. Lời của sao gốc: cả đời, không phải "năm nay"; cung người thân: tả đúng người');
{
  const vong = Object.keys(KHUON.vi.netThaiTueGoc);
  kiem('Đủ mười hai sao vòng Thái Tuế', vong.length === 12, vong);
  for (const [nn, cam] of [
    ['vi', /năm nay|trong năm|năm này/i],
    ['en', /this year/i],
  ] as const) {
    const loi = vong.map((t) => netSaoGoc(KHUON[nn], t) ?? '');
    if (nn === 'vi') kiem('vi: mỗi sao một câu riêng', new Set(loi).size === 12 && loi.every((x) => x.length > 20));
    kiem(`${nn}: không câu nào nói chuyện một năm`, !loi.some((x) => cam.test(x)), loi.filter((x) => cam.test(x)));
    const phu = Object.keys(KHUON[nn].netPhuTinh).filter((t) => cam.test(netSaoGoc(KHUON[nn], t) ?? ''));
    kiem(`${nn}: không phụ tinh gốc nào mang lời một năm`, phu.length === 0, phu);
  }

  // Đổi chủ ngữ: "bạn" là người xem thì đổi, "bạn bè / bạn đời / kết bạn" là chữ thường thì giữ
  kiem(
    'Đổi "bạn" sang người của cung, giữ "bạn bè" và "kết bạn"',
    doiSangNguoi('Nô Bộc', 'bạn dễ kết bạn, và bạn bè hay tìm đến lúc bạn rảnh') ===
      'dễ kết bạn, và bạn bè hay tìm đến lúc họ rảnh'
  );
  kiem('Cung không phải người thân thì giữ nguyên', netNguoi('Quan Lộc', 'Tả Phù', 'x bạn y') === 'x bạn y');

  const NAM_NAY_GOC = /(?:^|— )(?!Lưu)([^:]+): [^;]*năm nay/;
  const loiNam: string[] = [];
  const nhamNguoi: string[] = [];
  const chuyenRieng: string[] = [];
  const nhanCu: string[] = [];
  let manhDoc = 0;
  for (const [ngay, thang, nam, gio, gioiTinh] of [
    [7, 11, 1987, 18, 'nu'],
    [30, 1, 1999, 2, 'nam'],
    [19, 6, 1979, 11, 'nam'],
    [12, 4, 1994, 7, 'nu'],
    [25, 9, 1990, 21, 'nam'],
    [3, 2, 1968, 14, 'nu'],
  ] as [number, number, number, number, GioiTinh][]) {
    const laSo = lapLaSo({ ngay, thang, nam, gio, gioiTinh });
    for (const q of CAU_HOI_V3) {
      for (const d of dungDuKien(laSo, q, 2026)) {
        for (const dong of d.noiDung.split('\n')) {
          if (/^(Nghĩa phụ tinh|Sao nhẹ)/.test(dong.trim()) && NAM_NAY_GOC.test(dong)) loiNam.push(dong.slice(0, 160));
        }
        if (!NGUOI_CUA_CUNG[d.cung ?? ''] || !d.noiDung.includes('ở cung này sao tả')) continue;
        if (/đọc là "/.test(d.noiDung)) nhanCu.push(d.noiDung.slice(0, 120));
        for (const manh of d.noiDung.split(/(?<=[.;])\s+|\n/)) {
          const m = /^(?:.*— )?(\p{Lu}[^:(—]*?)(?: \([^)]*\))?: (.+)$/u.exec(manh);
          if (!m) continue;
          const ten = m[1].trim();
          if (!CHINH_TINH.includes(ten as never) && !KHUON.vi.netPhuTinh[ten]) continue;
          manhDoc += 1;
          if (!CHINH_TINH.includes(ten as never) && !taDuocNguoi(ten)) chuyenRieng.push(`${d.cung}: ${ten}`);
          if (ten === 'Thiên Thương' || coNetNguoi(ten)) continue;
          if (/(?<!kết )(?<![\p{L}])bạn(?![\p{L}])(?! (?:bè|đời|thân|học))/u.test(m[2])) nhamNguoi.push(`${d.cung}: ${manh.slice(0, 120)}`);
        }
      }
    }
  }
  kiem('Dữ kiện bài dài: sao gốc không mang lời "năm nay"', loiNam.length === 0, loiNam.slice(0, 3));
  kiem('Có đọc thật các nét ở cung người thân', manhDoc > 200, manhDoc);
  kiem('Nét ở cung người thân không tả người xem', nhamNguoi.length === 0, nhamNguoi.slice(0, 3));
  kiem('Không phán chuyện ốm, hao, giấy tờ cho người thân', chuyenRieng.length === 0, chuyenRieng.slice(0, 3));
  kiem('Không còn nhờ model tự đọc "bạn" thành người khác', nhanCu.length === 0, nhanCu.slice(0, 2));
}

// Câu căn cứ Tuần Triệt phải theo đúng ca của cung: ca "chắn" không được nói "bớt nặng"
{
  const lech: string[] = [];
  let soChan = 0;
  for (let i = 0; i < 400; i++) {
    const laSo = lapLaSo({ ngay: 1 + (i % 28), thang: 1 + (i % 12), nam: 1950 + (i % 61), gio: (i * 5) % 24, gioiTinh: i % 2 ? 'nam' : 'nu' });
    for (const c of laSo.cungs) {
      if (!c.coTuan && !c.coTriet) continue;
      const cau = yTuanTriet(laSo, c);
      const ly = chieuTuanTriet(laSo, c)?.ly;
      if (!cau.endsWith('.')) lech.push(`${c.tenCung}: trống`);
      if (ly === 'chan') {
        soChan += 1;
        if (!/chắn luôn điều tốt/.test(cau) || /bớt nặng|gỡ phần khó|làm nhẹ/.test(cau)) lech.push(cau);
      }
    }
  }
  kiem('Có gặp ca Triệt chắn trong mẫu', soChan > 0, soChan);
  kiem('Câu căn cứ Tuần Triệt đúng ca', lech.length === 0, lech.slice(0, 3));
}

console.log(sai ? `\n${sai} SAI` : '\nTất cả ĐẠT');
process.exit(sai ? 1 : 0);
