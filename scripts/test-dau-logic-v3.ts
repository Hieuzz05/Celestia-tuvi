/**
 * Kiểm dấu logic `lg` của luận giải V3 — npx tsx scripts/test-dau-logic-v3.ts
 *
 * K2 (22/10/2026, quyết định 10.19 C): sửa logic thì bài V3 viết lại khi mở, sửa giọng thì không. Câu mang
 * dấu lệch coi như thiếu; bản cũ giữ để hiện tạm. Bộ này chỉ kiểm các đường KHÔNG gọi model (đệm trong bộ
 * nhớ): dấu đúng thì trả từ đệm, khách hết lượt vẫn được bài cũ thay vì 429, tóm lại lệch dấu mà câu chưa
 * viết lại thì giữ bản cũ, và dấu không ra trình duyệt. Không chạm DB.
 */
import { lapLaSo } from '../lib/tuvi/ansao';
import { CAU_HOI_V3, PHIEN_BAN_V3 } from '../lib/rag/v3';
import { dungDuKien } from '../lib/rag/v3/du-kien';
import { khongTheoNam } from '../lib/rag/v3/khung';
import { anNoiBo, CAU_AN_THANG, cheThangBanCu, khoaDemV3, locBaiTheHeTruoc, LOGIC_V3, xuLyLuanGiaiV3, type CauTraRaV3, type MoiTruongV3 } from '../lib/rag/v3/xu-ly';

let sai = 0;
const kiem = (ten: string, dung: boolean, chiTiet?: unknown) => {
  if (!dung) sai++;
  console.log(`${dung ? 'ĐÚNG' : 'SAI '}  ${ten}${!dung && chiTiet !== undefined ? ` — ${JSON.stringify(chiTiet)}` : ''}`);
};

const laSo = { ngay: 12, thang: 5, nam: 1990, gio: 10, gioiTinh: 'nam', namXem: 2026 };

function moiTruong(o: { khach?: boolean; conLuot?: boolean } = {}) {
  const bo = new Map<string, unknown>();
  const k = (x: { chartHash: string; khoaKy: string }) => `${x.chartHash}|${x.khoaKy}`;
  const goiLuot = { n: 0 };
  const mt: MoiTruongV3 = {
    dem: {
      doc: async <T,>(x: { chartHash: string; khoaKy: string }) => (bo.has(k(x)) ? { noiDung: bo.get(k(x)) as T, provider: null, model: null, taoLuc: '' } : null),
      luu: async (x, noiDung) => void bo.set(k(x), structuredClone(noiDung)),
      docMoiNhat: async () => null,
      docNhieu: async <T,>(x: { chartHash: string }, tienTo: string, chua?: string) =>
        [...bo].filter(([kh]) => kh.startsWith(`${x.chartHash}|${tienTo}`) && (!chua || kh.includes(chua)))
          .map(([kh, noiDung]) => ({ khoaKy: kh.slice(x.chartHash.length + 1), noiDung: structuredClone(noiDung) as T })),
    },
    canDangNhap: async () => null,
    laKhach: async () => o.khach ?? false,
    xinLuotLaSoMoi: async () => (goiLuot.n++, { duocPhep: o.conLuot ?? true, tran: 3 }),
    phienBanKho: async () => null,
    docThuVien: async () => [],
    quanTri: async () => null,
  };
  return { mt, bo, k, goiLuot };
}

const cauCua = (id: string, lg?: string): CauTraRaV3 => ({
  id, cauHoi: CAU_HOI_V3.find((q) => q.id === id)!.cauHoi, luanGiai: `bài ${id} ${lg ?? 'không dấu'}`, viSao: '', doRo: 'Rõ', chuaViet: false, lg,
});

const st = (kq: Awaited<ReturnType<typeof xuLyLuanGiaiV3>>) => ('json' in kq ? kq.status : kq.traThang.status);
const idTq = CAU_HOI_V3.filter((q) => q.loai === 'tong-quan').map((q) => q.id);
const khoaTq = khoaDemV3({ ...laSo, nhom: 'tong-quan' })!;

async function main() {
  // 1. Dấu đúng: trả từ đệm, không xin lượt, dấu không ra trình duyệt
  {
    const { mt, bo, k, goiLuot } = moiTruong({ khach: true, conLuot: false });
    bo.set(k(khoaTq), idTq.map((id) => cauCua(id, LOGIC_V3)));
    const kq = await xuLyLuanGiaiV3({ ...laSo, nhom: 'tong-quan' }, mt);
    const json = 'json' in kq ? kq.json : {};
    const cau = (json.cau ?? []) as Record<string, unknown>[];
    kiem('dấu đúng: trả từ đệm', st(kq) === 200 && json.tuDem === true && cau.length === idTq.length, json);
    kiem('dấu đúng: không xin lượt khách', goiLuot.n === 0);
    kiem('dấu lg không ra trình duyệt', cau.every((c) => !('lg' in c)));
  }

  // 2. Dấu lệch + khách hết lượt: trả bài cũ, không 429
  {
    const { mt, bo, k } = moiTruong({ khach: true, conLuot: false });
    bo.set(k(khoaTq), idTq.map((id) => cauCua(id, 'logic-cu')));
    const kq = await xuLyLuanGiaiV3({ ...laSo, nhom: 'tong-quan' }, mt);
    const json = 'json' in kq ? kq.json : {};
    const cau = (json.cau ?? []) as CauTraRaV3[];
    kiem('dấu lệch, khách hết lượt: 200 kèm bài cũ', st(kq) === 200 && cau.length === idTq.length && cau.every((c) => c.luanGiai.includes('logic-cu')), json);
  }

  // 3. Thiếu hẳn một câu + khách hết lượt: vẫn 429 như trước (không có bài cũ để trả)
  {
    const { mt, bo, k } = moiTruong({ khach: true, conLuot: false });
    bo.set(k(khoaTq), idTq.slice(1).map((id) => cauCua(id, 'logic-cu')));
    const kq = await xuLyLuanGiaiV3({ ...laSo, nhom: 'tong-quan' }, mt);
    kiem('thiếu hẳn câu, khách hết lượt: vẫn 429', st(kq) === 429);
  }

  // 4. Tóm lại
  const cd = CAU_HOI_V3.find((q) => q.loai === 'chuyen-sau')!.chuDe!;
  const idCd = CAU_HOI_V3.filter((q) => q.loai === 'chuyen-sau' && q.chuDe === cd).map((q) => q.id);
  const khoaCd = khoaDemV3({ ...laSo, nhom: cd })!;
  const khoaTom = { chartHash: khoaCd.chartHash, khoaKy: `${khoaCd.khoaKy}|tom-lai|k:${PHIEN_BAN_V3.khung}` };
  {
    const { mt, bo, k } = moiTruong();
    bo.set(k(khoaCd), idCd.map((id) => cauCua(id, LOGIC_V3)));
    bo.set(k(khoaTom), { tomLai: 'tóm đúng dấu', lg: LOGIC_V3 });
    const kq = await xuLyLuanGiaiV3({ ...laSo, nhom: cd, tomLai: true }, mt);
    kiem('tóm lại đúng dấu: trả từ đệm', 'json' in kq && kq.json.tomLai === 'tóm đúng dấu' && kq.json.tuDem === true);
  }
  {
    const { mt, bo, k } = moiTruong();
    bo.set(k(khoaCd), idCd.map((id) => cauCua(id, 'logic-cu')));
    bo.set(k(khoaTom), { tomLai: 'tóm cũ', lg: 'logic-cu' });
    const kq = await xuLyLuanGiaiV3({ ...laSo, nhom: cd, tomLai: true }, mt);
    kiem('tóm lại lệch dấu, câu chưa viết lại: giữ tóm lại cũ (không ghép từ câu cũ)', 'json' in kq && kq.json.tomLai === 'tóm cũ', 'json' in kq ? kq.json : kq);
  }
  {
    const { mt, bo, k } = moiTruong();
    bo.set(k(khoaCd), idCd.map((id) => cauCua(id, 'logic-cu')));
    const kq = await xuLyLuanGiaiV3({ ...laSo, nhom: cd, tomLai: true }, mt);
    kiem('chưa có tóm lại, câu lệch dấu: chưa đủ (không viết tóm lại từ câu logic cũ)', 'json' in kq && kq.json.chuaDu === true, 'json' in kq ? kq.json : kq);
  }

  // 5. anNoiBo gỡ dấu
  const ra = anNoiBo([cauCua(idTq[0], LOGIC_V3)])[0] as Record<string, unknown>;
  kiem('anNoiBo gỡ lg', !('lg' in ra));

  // 6. T-05: đường lùi thế hệ trước không trả bài logic cũ cho câu có nguyệt hạn (X2, 22/10/2026)
  {
    const idNguyet = CAU_HOI_V3.filter((q) => q.van.includes('nguyet')).map((q) => q.id);
    const idKhac = CAU_HOI_V3.find((q) => !q.van.includes('nguyet'))!.id;
    kiem('có câu mang dữ kiện nguyệt hạn để kiểm', idNguyet.length > 0);
    const loc = locBaiTheHeTruoc([...idNguyet.map((id) => cauCua(id, 'logic-cu')), cauCua(idKhac, 'logic-cu')]);
    kiem('câu nguyệt hạn + logic cũ: không trả qua đường lùi', idNguyet.every((id) => !loc.has(id)), [...loc.keys()]);
    kiem('câu nguyệt hạn + bài chưa có dấu (trước K2): không trả', !locBaiTheHeTruoc([cauCua(idNguyet[0])]).has(idNguyet[0]));
    kiem('câu nguyệt hạn + logic đúng: vẫn trả', locBaiTheHeTruoc([cauCua(idNguyet[0], LOGIC_V3)]).has(idNguyet[0]));
    kiem('câu không có nguyệt hạn + logic cũ: vẫn trả (đường lùi giữ nguyên)', loc.has(idKhac));
  }

  // 7. Bản cũ khác phienBan đang hiện tạm: che phần tháng, giữ phần khác (X2, 22/10/2026)
  {
    const lgCu = ['2026.10.1', ...LOGIC_V3.split('|').slice(1)].join('|');
    const thang = /nguyệt hạn|tháng (?:\d|giêng|chạp|tư|chín)|các tháng/i;
    const vanCu = 'Năm nay chủ đề là tích luỹ. Tháng 3 âm và tháng Chạp nổi bật vì nguyệt hạn gặp Hoá Lộc. Rủi ro lớn nhất ở giấy tờ.';
    const baiCu = (id: string, lg?: string): CauTraRaV3 => ({ ...cauCua(id, lg), luanGiai: vanCu, yChinh: ['Tích luỹ', 'Các tháng giữa năm thuận'], goiY: 'Để ý tháng chín.' });
    const ra = cheThangBanCu(baiCu('VH03', lgCu));
    kiem('bản cũ khác phienBan: bỏ câu nói tháng', !thang.test(ra.luanGiai) && !ra.yChinh!.some((y) => thang.test(y)) && !ra.goiY, ra);
    kiem('bản cũ khác phienBan: giữ câu khác + thêm câu không hứa hẹn', ra.luanGiai.includes('tích luỹ') && ra.luanGiai.includes('giấy tờ') && ra.luanGiai.endsWith(CAU_AN_THANG) && ra.yChinh!.includes('Tích luỹ'), ra.luanGiai);
    kiem('bài chưa có dấu (trước K2) cũng bị che', cheThangBanCu(baiCu('VH03')).luanGiai !== vanCu);
    kiem('bản đúng dấu: không đổi', cheThangBanCu(baiCu('VH03', LOGIC_V3)).luanGiai === vanCu);
    kiem('bản cũ không nói tháng: không đổi, không thêm câu', cheThangBanCu(cauCua('VH01', lgCu)).luanGiai === cauCua('VH01', lgCu).luanGiai);
    kiem('tóm lại cũ: che tháng', !thang.test(cheThangBanCu({ tomLai: vanCu, lg: lgCu }).tomLai!));

    // Qua route: khách hết lượt, chủ đề vận hạn chỉ có bản cũ → trả bản cũ đã che
    const cdVh = 'van-han';
    const idVh = CAU_HOI_V3.filter((q) => q.loai === 'chuyen-sau' && q.chuDe === cdVh).map((q) => q.id);
    const khoaVh = khoaDemV3({ ...laSo, nhom: cdVh })!;
    const { mt, bo, k } = moiTruong({ khach: true, conLuot: false });
    bo.set(k(khoaVh), idVh.map((id) => baiCu(id, lgCu)));
    const kq = await xuLyLuanGiaiV3({ ...laSo, nhom: cdVh }, mt);
    const cau = ('json' in kq ? (kq.json.cau ?? []) : []) as CauTraRaV3[];
    kiem('route trả bản cũ: không còn chữ tháng', cau.length > 0 && cau.every((c) => !thang.test(c.luanGiai)), 'json' in kq ? kq.json : kq);
    kiem('route: đệm giữ nguyên bản gốc', (bo.get(k(khoaVh)) as CauTraRaV3[])[0].luanGiai === vanCu);
  }

  // CELES-69: đổi năm xem thì câu bản chất giữ nguyên bài, câu có hạn viết theo năm
  {
    const theoNam = CAU_HOI_V3.filter((q) => !khongTheoNam(q)).map((q) => q.id);
    kiem('có cả hai loại câu', theoNam.length >= 14 && CAU_HOI_V3.length - theoNam.length >= 24, theoNam);
    for (const m of [[7, 11, 1987, 18, 'nu'], [30, 1, 1999, 2, 'nam'], [19, 6, 1979, 11, 'nam']] as const) {
      const la = lapLaSo({ ngay: m[0], thang: m[1], nam: m[2], gio: m[3], gioiTinh: m[4] });
      const chu = (q: (typeof CAU_HOI_V3)[number], nam: number) => JSON.stringify(dungDuKien(la, q, nam, 1, true));
      const lech = CAU_HOI_V3.filter((q) => khongTheoNam(q) && [2027, 2031].some((n) => chu(q, n) !== chu(q, 2026))).map((q) => q.id);
      kiem(`lá ${m[2]}: dữ kiện câu bản chất không đổi theo năm xem`, !lech.length, lech);
      const dung = CAU_HOI_V3.filter((q) => !khongTheoNam(q) && chu(q, 2027) === chu(q, 2026)).map((q) => q.id);
      kiem(`lá ${m[2]}: dữ kiện câu có hạn đổi theo năm xem`, !dung.length, dung);
    }
    const banChat = idTq.filter((id) => !theoNam.includes(id));
    const goi = async (sua: (c: CauTraRaV3) => CauTraRaV3, them: Record<string, unknown> = {}) => {
      const { mt, bo, k, goiLuot } = moiTruong({ khach: true, conLuot: false });
      // `cauCua` in cả dấu logic (có chữ "2026") vào thân bài: bài nhắc năm thì không được mượn, nên thay chữ.
      bo.set(k(khoaTq), idTq.map((id) => sua({ ...cauCua(id, LOGIC_V3), luanGiai: `bài cũ ${id}` })));
      const kq = await xuLyLuanGiaiV3({ ...laSo, namXem: 2027, nhom: 'tong-quan', chi: banChat, ...them }, mt);
      return { kq, bo, k, goiLuot };
    };
    const khoa27 = khoaDemV3({ ...laSo, namXem: 2027, nhom: 'tong-quan' })!;
    const a = await goi((c) => c);
    const cat = a.bo.get(a.k(khoa27)) as CauTraRaV3[] | undefined;
    kiem('đổi năm: câu bản chất lấy bài cũ, không xin lượt', st(a.kq) === 200 && a.goiLuot.n === 0, 'json' in a.kq ? a.kq.json : null);
    kiem('đổi năm: cất dưới khoá năm mới, câu có hạn để trống', !!cat && cat.length === idTq.length && cat.every((c) => Boolean(c.chuaViet) === theoNam.includes(c.id)), cat?.map((c) => [c.id, c.chuaViet]));
    kiem('đổi năm: câu có hạn vẫn phải viết mới', st((await goi((c) => c, { chi: theoNam.filter((id) => idTq.includes(id)) })).kq) === 429);
    kiem('không mượn bài lệch dấu logic', st((await goi((c) => ({ ...c, lg: 'logic-cu' }))).kq) === 429);
    kiem('không mượn bài lỡ nhắc tuổi', st((await goi((c) => ({ ...c, luanGiai: 'Ở 36 tuổi bạn khác.' }))).kq) === 429);
    kiem('không mượn khi sang lứa tuổi khác', st((await goi((c) => c, { namXem: 2055 })).kq) === 429);
  }

  console.log(sai ? `\n${sai} ca SAI` : '\nTất cả đúng.');
  process.exit(sai ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
