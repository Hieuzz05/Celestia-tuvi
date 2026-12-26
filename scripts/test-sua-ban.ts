/**
 * Sửa đúng câu sai thay vì viết lại cả bài (CELES-102 bước f, CELES-93). Model là hàm giả, không gọi mạng.
 * Chạy: npx tsx scripts/test-sua-ban.ts
 */
import { VuotNganSachError } from '../lib/ai/ngan-sach-thu';
import { dungGoiBangChung } from '../lib/rag/bang-chung';
import type { BangHoaLoi } from '../lib/rag/kiem-lop-han';
import { lapKeHoach } from '../lib/rag/planner';
import { tachManh } from '../lib/rag/sua-chua';
import { chayFocused, type KetQuaChayFocused } from '../lib/rag/focused/chay';
import type { BanNhap } from '../lib/rag/focused/hop-dong';
import { kiemBaTang, loiDuKienTheoManh, loiDuKienTheoY, type NguCanhKiem } from '../lib/rag/focused/kiem';
import { tinhMocHopLe } from '../lib/rag/focused/kiem';
import type { DauVaoPromptFocused } from '../lib/rag/focused/prompt';
import { tapTenTuGoi } from '../lib/rag/focused/quet-ten';
import { boCauSai, boPhanSai, dungPromptSuaCau, phanLoaiLoi, sachBangMa, sachRoi } from '../lib/rag/focused/sua-ban';
import { kiemDuyetFocused } from '../lib/rag/focused/vet';
import { chuLa } from '../lib/rag/focused/chu-la';

let hong = 0;
let so = 0;
const kiem = (dung: boolean, loi: string) => {
  so += 1;
  if (dung) return;
  hong += 1;
  console.error(`✗ ${loi}`);
};

const cauHoi = 'Năm nay công việc của tôi thế nào?';
const thoiGian = { namHieuLuc: 2026, thang: null, cuoiNam: false };
const phanLoai = { khuon: 'A' as const, loaiSuKien: 'trung-tinh' as const, sau: false };
const dk = [
  { id: 'F001', loai: 'cung' as const, lop: 'ban-menh' as const, noiDung: 'Quan Lộc có Thiên Phủ.', cung: 'Quan Lộc' },
  { id: 'F002', loai: 'cung' as const, lop: 'ban-menh' as const, noiDung: 'Tài Bạch có Vũ Khúc.', cung: 'Tài Bạch' },
  { id: 'F003', loai: 'tu-hoa-luu' as const, lop: 'luu-nien' as const, noiDung: 'Năm 2026: lưu Hóa Lộc vào Thiên Đồng (cung Quan Lộc)', cung: 'Quan Lộc' },
];
const bangHoa: BangHoaLoi = {
  nam: [2026], cuaSo: {},
  hoa: [{ hoa: 'Hóa Lộc', sao: 'Thiên Đồng', chiIndex: 0, tenCung: 'Quan Lộc', nguon: 'nam', nam: 2026, ma: 'F003', cuaSo: [] }],
};
const moc = tinhMocHopLe({ cauHoi: '', thoiGian, namSinh: [], vanGoi: [] });
const ctx: NguCanhKiem = {
  cauHoi, phanLoai, mucAnToan: 'NORMAL', chuDe: 'su-nghiep', doiTuong: null,
  tapTen: tapTenTuGoi(dk as never), phucDucLaSao: false, maHopLe: new Set(['F001', 'F002', 'F003']), maNguonHopLe: new Set(),
  nghieng: null, thoiGian, tuoiHopLe: [], cauMa: [], chipTruoc: [], mocHopLeAnswer: moc.answer, mocHopLeChip: moc.chip,
};
const ctxHoa: NguCanhKiem = { ...ctx, bangHoa };
const prompt: DauVaoPromptFocused = {
  goi: dungGoiBangChung(cauHoi, lapKeHoach({ cauHoi, namXem: 2026 } as never), dk as never, []), cauHoiGoc: cauHoi, lichSu: [], daNoiTruoc: [], nghieng: null,
  phanLoai, mucAnToan: 'NORMAL', moc: { bayGio: { nam: 2026, thang: 8, ngay: 1 }, thoiGian } as never, laTiepTuChip: false, cauMa: [],
};

const ban = (answer: string, claims: object[] = [{ claim: 'công việc ổn', evidenceIds: ['F001'], direction: 'thuan' }], them: object = {}) =>
  ({ answer, claims, suggestedQuestions: ['Còn tiền bạc thì sao?'], ...them }) as unknown as BanNhap;
const sua = (...cau: [string, string][]) => ({ cau: cau.map(([id, moi]) => ({ id, moi })) });

type Luot = object | Error;
async function chay(ds: Luot[], c: NguCanhKiem = ctx, batDau?: number): Promise<{ kq: KetQuaChayFocused; reqs: { system: string; user: string; maxTokens: number }[] }> {
  const reqs: { system: string; user: string; maxTokens: number }[] = [];
  const goi = async (req: { system: string; user: string; maxTokens: number }) => {
    const x = ds[Math.min(reqs.length, ds.length - 1)];
    reqs.push(req);
    if (x instanceof Error) throw x;
    return { text: JSON.stringify(x), provider: 'gemini', model: 'gia', tokensIn: 1, tokensOut: 1, daThuHong: [] };
  };
  return { kq: await chayFocused({ prompt, ctx: c, goi: goi as never, batDau }), reqs };
}
const viec = (kq: KetQuaChayFocused) => kq.vet.lan.map((l) => l.viec).join('+');

const DAU = 'Năm nay công việc khá ổn.';
const DUNG = 'Quan Lộc có Thiên Phủ nên việc đang làm giữ được chỗ.';
const SAI = 'Có Thiên Lương che chở nên sếp dễ bênh bạn.';
const CUOI = 'Vũ Khúc ở Tài Bạch cho thấy tiền về đều.';
const noi = (...cau: string[]) => cau.join(' ');

async function chinh() {
  /* --- câu sai dữ kiện: sửa riêng câu ấy --- */
  {
    const { kq, reqs } = await chay([ban(noi(DAU, DUNG, SAI, CUOI)), sua(['C3', 'Người trên dễ giao thêm phần việc cho bạn.'])]);
    kiem(viec(kq) === 'viet+sua-cau', `(1) câu sai sao phải gọi sửa đúng một lần: ${viec(kq)}`);
    kiem(kq.van === noi(DAU, DUNG, 'Người trên dễ giao thêm phần việc cho bạn.', CUOI), `(1) văn sau sửa: "${kq.van}"`);
    kiem(kq.vet.thuLai === null && kq.vet.loi.length === 0 && kq.vet.suaCau?.nhan === 1 && kq.vet.suaCau.bo === 0, `(1) vết: ${JSON.stringify(kq.vet.suaCau)}`);
    kiem(kq.chip.includes('Còn tiền bạc thì sao?'), '(1) mất câu gợi ý');
    kiem(reqs[1].user.includes(`C3. ${SAI}`) && /LỖI\n- C3: /.test(reqs[1].user) && !/- C[124]: /.test(reqs[1].user), '(1) lời nhờ sửa không chỉ đúng câu sai');
    kiem(reqs[1].user.includes('Quan Lộc có Thiên Phủ.') && !reqs[1].system.includes('Viết lại TOÀN BỘ'), '(1) lời nhờ sửa thiếu dữ kiện');
    kiem(reqs[1].maxTokens < reqs[0].maxTokens, '(1) lượt sửa câu dùng ngân sách token của cả bài');
  }
  // Sửa mà vẫn sai → bỏ riêng câu đó, không viết lại.
  {
    const { kq } = await chay([ban(noi(DAU, DUNG, SAI, CUOI)), sua(['C3', 'Nhờ Thiên Lương nên sếp bênh bạn.'])]);
    kiem(viec(kq) === 'viet+sua-cau' && kq.van === noi(DAU, DUNG, CUOI) && kq.vet.suaCau?.bo === 1, `(2) câu vẫn sai phải bị bỏ: ${viec(kq)} "${kq.van}"`);
  }
  // Lượt sửa lỗi mạng / hết giờ → bỏ câu sai; lỗi trần tiền thì nổi lên.
  {
    const { kq } = await chay([ban(noi(DAU, DUNG, SAI, CUOI)), new Error('mang')]);
    kiem(kq.van === noi(DAU, DUNG, CUOI) && kq.vet.lanGoi === 2, `(3) lỗi mạng lúc sửa làm mất bài: "${kq.van}"`);
    const het = await chay([ban(noi(DAU, DUNG, SAI, CUOI))], ctx, Date.now() - 47_500);
    kiem(het.reqs.length === 1 && het.kq.van === noi(DAU, DUNG, CUOI), `(3) hết giờ vẫn gọi sửa / mất bài: ${het.reqs.length} "${het.kq.van}"`);
    const tran = await chay([ban(noi(DAU, DUNG, SAI, CUOI)), new VuotNganSachError('het tien' as never)]).then(() => 'khong', (e) => (e instanceof VuotNganSachError ? 'co' : 'khac'));
    kiem(tran === 'co', `(3) lỗi trần tiền bị nuốt: ${tran}`);
  }
  // Câu kết luận sai mà sửa không được → viết lại cả bài, đúng một lần; lần hai sạch thì trả.
  {
    const { kq, reqs } = await chay([ban(noi('Thiên Lương che chở nên công việc khá ổn.', DUNG)), { cau: [] }, ban(noi(DAU, DUNG))]);
    kiem(viec(kq) === 'viet+sua-cau+viet-lai' && kq.van === noi(DAU, DUNG) && kq.vet.thuLai === 'TEN_NGOAI_GOI', `(4) câu đầu sai: ${viec(kq)} / ${kq.vet.thuLai} "${kq.van}"`);
    kiem(reqs[2].user.includes('Viết lại TOÀN BỘ'), '(4) lần viết lại không nêu lỗi cũ');
    // Lần viết lại vẫn sai câu: không gọi sửa lần hai, bỏ câu bằng mã. Nhiều nhất ba lần gọi.
    const lai = await chay([ban(noi('Thiên Lương che chở nên công việc khá ổn.', DUNG)), { cau: [] }, ban(noi(DAU, DUNG, SAI))]);
    kiem(lai.kq.vet.lanGoi === 3 && lai.kq.van === noi(DAU, DUNG), `(4) bản viết lại sai một câu: ${lai.kq.vet.lanGoi} "${lai.kq.van}"`);
    const hong2 = await chay([ban('Thiên Lương che chở nên công việc khá ổn.')]);
    kiem(hong2.kq.van === '' && hong2.kq.vet.lanGoi === 3 && hong2.kq.vet.loi.length > 0, `(4) sai mãi phải ra rỗng để hoàn lượt: ${hong2.kq.vet.lanGoi} "${hong2.kq.van}"`);
  }
  // Câu dặn cẩn thận không bao giờ bị bỏ, và bản sửa đánh rơi lời dặn không được nhận.
  {
    const DAN = 'Cẩn thận Thiên Lương dễ kéo bạn vào chuyện giấy tờ, nên đọc kỹ trước khi ký.';
    kiem(boCauSai(noi(DAU, DUNG, DAN), [tachManh(noi(DAU, DUNG, DAN)).findIndex((m) => m.text.includes('Cẩn thận'))]) === null, '(5) bỏ mất câu dặn cẩn thận');
    const { kq } = await chay([ban(noi(DAU, DUNG, DAN)), sua(['C3', 'Chuyện giấy tờ suôn sẻ.']), ban(noi(DAU, DUNG))]);
    kiem(viec(kq) === 'viet+sua-cau+viet-lai', `(5) bản sửa rơi lời dặn vẫn được nhận: ${viec(kq)} "${kq.van}"`);
    const giu = await chay([ban(noi(DAU, DUNG, DAN)), sua(['C3', 'Cẩn thận chuyện giấy tờ, nên đọc kỹ trước khi ký.'])]);
    kiem(giu.kq.van === noi(DAU, DUNG, 'Cẩn thận chuyện giấy tờ, nên đọc kỹ trước khi ký.'), `(5) bản sửa giữ lời dặn bị từ chối: "${giu.kq.van}"`);
  }
  // Câu trỏ về câu vừa bỏ đi theo nó; chỉ còn một câu thì không bỏ.
  {
    const bo = (van: string, chu: string) => boCauSai(van, [tachManh(van).findIndex((m) => m.text.includes(chu))]);
    kiem(bo(noi(DAU, DUNG, SAI, 'Nhờ vậy bạn đỡ lo.', CUOI), 'Thiên Lương') === noi(DAU, DUNG, CUOI), '(6) còn sót câu hệ quả của câu đã bỏ');
    kiem(bo(noi(DAU, DUNG, SAI, 'Sao này còn giúp chuyện giấy tờ.', CUOI), 'Thiên Lương') === noi(DAU, DUNG, CUOI), '(6) còn sót câu "Sao này" trỏ vào chỗ trống');
    // Đo 26/12: câu sai nằm cuối đoạn trên, đoạn dưới mở bằng " Nhưng cung này…" thành trỏ vào chỗ trống.
    kiem(bo(noi(DAU, DUNG, SAI, 'Nhưng sao này không hợp chuyện giấy tờ.', CUOI), 'Thiên Lương') === noi(DAU, DUNG, CUOI), '(6) còn sót câu "Nhưng sao này" trỏ vào chỗ trống');
    kiem(bo(noi(DAU, DUNG, SAI, 'Nhưng Vũ Khúc vẫn giữ được tiền.', CUOI), 'Thiên Lương') === noi(DAU, DUNG, 'Vũ Khúc vẫn giữ được tiền.', CUOI), '(6) chữ "Nhưng" nối vào câu đã bỏ');
    kiem(bo(noi(DAU, DUNG, 'Nhưng Vũ Khúc vẫn giữ được tiền.', SAI, CUOI), 'Thiên Lương') === noi(DAU, DUNG, 'Nhưng Vũ Khúc vẫn giữ được tiền.', CUOI), '(6) gỡ nhầm chữ "Nhưng" của câu không đứng sau câu bị bỏ');
    kiem(bo(noi(DAU, DUNG, SAI, 'Song Lộc gặp nhau ở Tài Bạch.', CUOI), 'Thiên Lương') === noi(DAU, DUNG, 'Song Lộc gặp nhau ở Tài Bạch.', CUOI), '(6) cắt nhầm tên bộ Song Lộc');
    kiem(bo(`${noi(DAU, DUNG)}\n\n${noi(SAI, CUOI)}`, 'Thiên Lương') === `${noi(DAU, DUNG)}\n\n${CUOI}`, `(6) đoạn sau câu đã bỏ mở bằng dấu cách: ${JSON.stringify(bo(`${noi(DAU, DUNG)}\n\n${noi(SAI, CUOI)}`, 'Thiên Lương'))}`);
    kiem(bo(noi(DAU, SAI), 'Thiên Lương') === null, '(6) bỏ câu mà bài chỉ còn một câu');
    kiem(bo(noi(DAU, SAI, 'Bạn cứ bình tĩnh.'), 'Thiên Lương') === null, '(6) bỏ câu mà bài không còn căn cứ nào');
  }
  /* --- lỗi chữ: đúng một lần gọi --- */
  for (const [vao, ra, ma] of [
    ['Năm nay công việc chắc chắn sẽ khá ổn.', 'Năm nay công việc nhiều khả năng sẽ khá ổn.', 'CHAC_CHAN_GIA'],
    ['Có khoảng 70% khả năng công việc khá ổn.', 'Có khả năng công việc khá ổn.', 'PHAN_TRAM'],
    ['Năm nay công việc khá ổn (F001).', DAU, 'LO_NGUON'],
    ['Theo tài liệu, năm nay công việc khá ổn.', DAU, 'LO_NGUON'],
  ] as const) {
    const { kq } = await chay([ban(noi(vao, DUNG))]);
    kiem(kq.vet.lanGoi === 1 && kq.van === noi(ra, DUNG), `(7) "${vao}" → ${kq.vet.lanGoi} lần "${kq.van}" [${kq.vet.lan[0].loi.map((l) => l.ma)}]`);
    kiem(!!kq.vet.suaMa?.length && kq.vet.loi.length === 0, `(7) "${vao}" vết thiếu ${ma}: ${JSON.stringify(kq.vet.suaMa)} / ${kq.vet.loi.map((l) => l.ma)}`);
  }
  /* --- căn cứ --- */
  {
    const la = await chay([ban(noi(DAU, DUNG), [{ claim: 'công việc ổn', evidenceIds: ['F001', 'F999'], direction: 'thuan' }, { claim: 'tiền đều', evidenceIds: ['F998'] }])]);
    kiem(la.kq.vet.lanGoi === 1 && JSON.stringify(la.kq.banNhap?.claims.map((c) => c.evidenceIds)) === '[["F001"]]', `(8) mã lạ: ${la.kq.vet.lanGoi} ${JSON.stringify(la.kq.banNhap?.claims)}`);
    const quen = sachBangMa(ban(noi(DAU, DUNG), [{ claim: 'Lưu Hóa Lộc vào Thiên Đồng ở Quan Lộc', evidenceIds: ['F001'], direction: 'thuan' }]), ctxHoa);
    kiem(quen.ban.claims[0].evidenceIds.includes('F003') && sachRoi(phanLoaiLoi(quen.ban, ctxHoa)), `(8) quên mã hoá: ${JSON.stringify(quen.ban.claims[0])}`);
    // Ý ẩn sai (không phải ý chính): sửa được thì sửa, không thì bỏ ý, bài giữ nguyên.
    const yAn = [{ claim: 'công việc ổn', evidenceIds: ['F001'], direction: 'thuan' }, { claim: 'Thiên Lương che chở', evidenceIds: ['F002'] }];
    const an = await chay([ban(noi(DAU, DUNG), yAn), sua(['Y2', 'Vũ Khúc giữ tiền'])]);
    kiem(viec(an.kq) === 'viet+sua-cau' && an.kq.banNhap?.claims[1].claim === 'Vũ Khúc giữ tiền' && an.kq.van === noi(DAU, DUNG), `(8) ý ẩn sửa được: ${viec(an.kq)} ${JSON.stringify(an.kq.banNhap?.claims)}`);
    const boY = await chay([ban(noi(DAU, DUNG), yAn), { cau: [] }]);
    kiem(viec(boY.kq) === 'viet+sua-cau' && boY.kq.banNhap?.claims.length === 1 && boY.kq.van === noi(DAU, DUNG), `(8) ý ẩn không sửa được phải bỏ ý: ${viec(boY.kq)}`);
    // Ý chính sai, viết lại cũng hỏng → vẫn trả phần văn đã sạch.
    const yDau = [{ claim: 'Thiên Lương che chở', evidenceIds: ['F001'], direction: 'thuan' }];
    const du = await chay([ban(noi(DAU, DUNG), yDau), { cau: [] }, new Error('mang')]);
    kiem(du.kq.van === noi(DAU, DUNG) && du.kq.banNhap?.claims[0].claim === DAU, `(8) ý chính sai + viết lại lỗi mạng: "${du.kq.van}" ${JSON.stringify(du.kq.banNhap?.claims)}`);
    const trang = await chay([ban(noi(DAU, DUNG), [{ claim: 'ổn', evidenceIds: [] }])]);
    kiem(viec(trang.kq) === 'viet+viet-lai' && trang.kq.van === '', `(8) bài không căn cứ phải viết lại rồi rỗng: ${viec(trang.kq)} "${trang.kq.van}"`);
    kiem(boPhanSai(ban(noi(DAU, DUNG), yDau), phanLoaiLoi(ban(noi(DAU, DUNG), yDau), ctx)) === null, '(8) ý chính bị bỏ');
  }
  /* --- ngoài phạm vi --- */
  {
    const nham = await chay([ban(noi(DAU, DUNG), undefined, { outOfScope: true })]);
    kiem(nham.kq.vet.lanGoi === 1 && nham.kq.van === noi(DAU, DUNG) && !nham.kq.banNhap?.outOfScope, `(9) trả lời có căn cứ mà gắn nhầm ngoài phạm vi: ${nham.kq.vet.lanGoi} "${nham.kq.van}"`);
    const that = await chay([ban('Chuyện chọn mã cổ phiếu thì mình không xem được từ lá số.', [], { outOfScope: true })]);
    kiem(that.kq.vet.lanGoi === 1 && !!that.kq.banNhap?.outOfScope && !!that.kq.van, `(9) ngoài phạm vi thật: ${that.kq.vet.lanGoi} "${that.kq.van}"`);
  }
  /* --- chỗ chỉ câu sai phải khớp bộ kiểm cả bài: không sót, không thừa --- */
  {
    const manh = [DAU, DUNG, SAI, CUOI, 'Lưu Hóa Lộc vào Thiên Đồng ở Quan Lộc.', 'Lưu Hóa Lộc vào Vũ Khúc ở Tài Bạch.', 'Từ 2031 việc mới đổi hẳn.', 'Chừng 30% việc sẽ trễ.', 'Ngày 12 có tin.'];
    const THEO_CAU = new Set(['TEN_NGOAI_GOI', 'LUU_HOA', 'TEN_BIA', 'HOA_SAI_QUAN_HE', 'MOC_BIA', 'MOC_NHO_HON_NAM', 'PHAN_TRAM']);
    let coLoi = 0;
    for (let a = 0; a < manh.length; a++) for (let b = 0; b < manh.length; b++) for (const y of [manh[0], manh[2], manh[5]]) {
      const nhap = ban(noi(DAU, manh[a], manh[b]), [{ claim: y, evidenceIds: ['F001', 'F002', 'F003'], direction: 'thuan' }]);
      const caBo = new Set(kiemBaTang(nhap, ctxHoa).chan.map((l) => l.ma).filter((m) => THEO_CAU.has(m)));
      const tung = new Set([...loiDuKienTheoManh(tachManh(nhap.answer), ctxHoa).values(), ...loiDuKienTheoY(nhap.claims, ctxHoa).values()].flat().map((l) => l.ma));
      if (caBo.size) coLoi += 1;
      kiem([...caBo].sort().join() === [...tung].sort().join(), `(10) "${nhap.answer}" + ý "${y}": cả bài [${[...caBo]}] khác từng câu [${[...tung]}]`);
    }
    kiem(coLoi > 100, `(10) chỉ ${coLoi} ca có lỗi, bài kiểm không canh gì`);
  }
  // Lời nhờ sửa bằng tiếng Anh nhắc giữ tên sao tiếng Việt.
  {
    const b = ban(noi(DAU, DUNG, SAI));
    const p = dungPromptSuaCau({ ban: b, pl: phanLoaiLoi(b, ctx), khoi: 'x', cauHoi, ngonNgu: 'en' });
    kiem(/tiếng Anh/.test(p.system) && !/—/.test(p.system), '(11) lời nhờ sửa bản tiếng Anh');
  }
  // (13) Chữ nước ngoài lọt vào câu tiếng Việt: nhờ viết lại đúng một lần, không được thì giữ nguyên, không bao giờ mất câu.
  {
    const LA = 'Chuyện này vẫn chưa settled nên cứ giữ nhịp cũ.';
    kiem(chuLa(LA).join() === 'settled' && chuLa(LA, 'đã settled chưa?').length === 0, `(13) dò chữ lạ: ${chuLa(LA)}`);
    const SACH = [DAU, DUNG, SAI, CUOI, 'Khuya nguều ngoào quýnh quáng, xoong nồi loảng xoảng.', 'Bạn làm marketing online, freelance hay mở shop đều được.', 'Giữ gìn quyển vở, ghế gỗ, nghiêng nghiêng.'];
    kiem(SACH.every((c) => chuLa(c).length === 0), `(13) báo nhầm: ${SACH.flatMap((c) => chuLa(c))}`);
    const { kq, reqs } = await chay([ban(noi(DAU, DUNG, LA, CUOI)), sua(['C3', 'Chuyện này vẫn chưa ngã ngũ nên cứ giữ nhịp cũ.'])]);
    kiem(viec(kq) === 'viet+sua-cau' && kq.van === noi(DAU, DUNG, 'Chuyện này vẫn chưa ngã ngũ nên cứ giữ nhịp cũ.', CUOI), `(13) sửa chữ lạ: ${viec(kq)} "${kq.van}"`);
    kiem(/- C3: có chữ nước ngoài \("settled"\)/.test(reqs[1].user), '(13) lời nhờ sửa không nêu chữ lạ');
    for (const lan2 of [sua(['C3', 'Chuyện này chưa settled, cứ giữ nhịp cũ.']), { cau: [] }, new Error('mang')]) {
      const { kq: k2 } = await chay([ban(noi(DAU, DUNG, LA, CUOI)), lan2]);
      kiem(k2.van === noi(DAU, DUNG, LA, CUOI) && k2.vet.lanGoi === 2, `(13) sửa không được mà mất câu: ${k2.vet.lanGoi} "${k2.van}"`);
    }
    const anh = await chay([ban('This year your work holds steady. The person above you backs you.')], { ...ctx, ngonNgu: 'en' });
    kiem(!anh.kq.vet.lan.some((l) => l.viec === 'sua-cau'), '(13) bài tiếng Anh bị coi là chữ lạ');
  }
  // (12) Vết production của lượt: chỉ mã và số, đủ để đếm lượt đúng ngay, lượt sửa câu, lượt báo lỗi.
  {
    const lan = (stt: number, ma: string[]) => ({ stt, viec: 'viet' as const, ms: 1, loi: ma.map((m) => ({ ma: m })) });
    const y = [{ evidenceIds: ['F001'] }, { evidenceIds: [] }];
    const chung = { claims: y, phienBan: 'v1' };
    const a = kiemDuyetFocused({ ...chung, van: 'x', vet: { lanGoi: 1, loi: [], lan: [lan(1, [])] } });
    kiem(JSON.stringify(a) === JSON.stringify({ dat: true, loi: [], phuSong: 0.5, phienBan: 'v1', soLanGoi: 1 }), `(12) lượt đúng ngay: ${JSON.stringify(a)}`);
    const b = kiemDuyetFocused({
      ...chung,
      van: 'x',
      vet: { lanGoi: 2, loi: [{ ma: 'CHU_LOP_HAN' }], lan: [lan(1, ['HOA_SAI_QUAN_HE', 'CHU_LOP_HAN'])], suaMa: ['PHAN_TRAM'], suaCau: { nhan: 1, bo: 0 } },
    });
    kiem(!b.dat && b.loi.length === 1 && b.loi[0].ma === 'CHU_LOP_HAN' && b.loi[0].mucDo === 'canh-bao', `(12) lỗi chữ trả kèm: ${JSON.stringify(b)}`);
    kiem(b.daSua?.join() === 'HOA_SAI_QUAN_HE,PHAN_TRAM' && b.soCauSua === 1 && b.soCauBo === 0 && b.soLanGoi === 2, `(12) mã đã sửa: ${JSON.stringify(b)}`);
    const c = kiemDuyetFocused({ ...chung, claims: [], van: '', vet: { lanGoi: 3, loi: [{ ma: 'TEN_BIA' }, { ma: 'TEN_BIA' }], lan: [lan(1, ['TEN_BIA'])] } });
    kiem(!c.dat && c.loi.length === 1 && c.loi[0].mucDo === 'chan' && c.phuSong === 0 && !c.daSua, `(12) lượt báo lỗi: ${JSON.stringify(c)}`);
    kiem([a, b, c].every((k) => k.loi.every((l) => l.moTa === '')), '(12) vết mang chữ mô tả');
  }
  console.log(hong ? `HỎNG ${hong}/${so}` : `Tất cả đạt (${so} phép kiểm).`);
  process.exit(hong ? 1 : 0);
}
void chinh();
