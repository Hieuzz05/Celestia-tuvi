/**
 * Chốt mức rõ / nhẹ và câu căn cứ của lớp hạn (CELES-102, bước c).
 *
 *   A. `chotMuc`: không bao giờ lật chiều hay đẩy "cân" sang phía nào; muốn "rõ" phải có dấu
 *      hiệu đóng ngay cung hỏi (HS:737) cộng một chỗ dựa nữa; cung gốc chỉ xê dịch một bậc
 *      (HS:763, TH:309); sát của hạn đóng ngay cung hỏi thì thuận không lên "rõ".
 *   B. `netHan`: sao nào, cung nào, chiều nào, tiếng nào cũng có câu; bản tiếng Anh không lẫn
 *      chữ Việt ngoài tên sao.
 *   C. Trên lá số thật: câu nói đúng quãng thời gian và đúng mảng đang hỏi; tên sao nêu làm lý
 *      do phải đang đứng ở cung đó; hoá gốc luôn gọi kèm sao mang nó; và không câu nào bị chính
 *      bộ soát lời chat của ta bắt lỗi (câu đúng mà bị bắt là lượt hỏi hỏng oan, CELES-92).
 *
 * Offline, không gọi model.
 *
 *   npx tsx scripts/test-muc-lop-han.ts
 */
import { lapLaSo, tamPhuongTuChinh, type LaSo } from '../lib/tuvi/ansao';
import type { Chieu, KetQuaChieu, LyDo } from '../lib/tuvi/chieu-sao';
import { tinhNghiengVe, type DauMoc, type HuongNghieng } from '../lib/rag/nghieng-ve';
import { chotMuc, type VaoChotMuc } from '../lib/rag/muc-lop-han';
import { CUNG_CO_MANG, SAO_CO_NET, netHan } from '../lib/rag/net-lop-han';
import { chonBoiCanh, saoChinhTheoCung, tenCachCucCho } from '../lib/rag/boi-canh-la-so';
import { lapKeHoach, type ChuDe } from '../lib/rag/planner';
import { bangHoaChoLoi, cacChuLopHan, cacLoiHoaLopHan } from '../lib/rag/kiem-lop-han';
import { quetTen } from '../lib/rag/focused/quet-ten';

for (const k of Object.keys(process.env)) {
  if (/SUPABASE|_API_KEY$/.test(k)) delete process.env[k];
}

let loi = 0;
let soCa = 0;
const kiem = (dk: boolean, msg: string) => {
  soCa++;
  if (!dk) {
    loi++;
    console.error('  ✗', msg);
  }
};

/* ------------------------------------------------ A. chotMuc */
console.log('== A. Chốt mức ==');
{
  const HOI = 0; // cung đang hỏi, cũng là cung tiểu hạn trừ khi ghi khác
  const moc = (ten: string, huong: 'do' | 'can', them: Partial<DauMoc> = {}): DauMoc => ({
    ten,
    lop: 'nam',
    huong,
    trong: 2,
    y: '',
    viTri: HOI,
    toaThu: true,
    ...them,
  });
  const chieu = (ten: string, huong: 'do' | 'can', viTri: number): DauMoc => {
    const m = moc(ten, huong, { viTri });
    delete m.toaThu;
    return m;
  };
  const hoa = (h: 'Hóa Lộc' | 'Hóa Quyền' | 'Hóa Khoa' | 'Hóa Kỵ', sao: string, nguon: 'nam' | 'dai-van', them: Partial<DauMoc> = {}) =>
    moc(`${nguon === 'nam' ? `Lưu ${h}` : `${h} đại vận`} (${sao})`, h === 'Hóa Kỵ' ? 'can' : 'do', {
      hoaHan: { hoa: h, sao, cung: 'Quan Lộc', nguon },
      ...them,
    });
  const vao = (huong: HuongNghieng, dauMoc: DauMoc[], them: Partial<VaoChotMuc> = {}): VaoChotMuc => ({
    huong,
    dauMoc,
    nen: null,
    satToaThu: false,
    saoGocTaiCung: new Set<string>(),
    cungTieuHan: HOI,
    ...them,
  });
  const la = (ten: string, v: VaoChotMuc, huong: HuongNghieng, ly: string[]) => {
    const k = chotMuc(v);
    kiem(k.huong === huong && k.ly.join() === ly.join(), `${ten}: ra ${k.huong} [${k.ly.join()}], đáng lẽ ${huong} [${ly.join()}]`);
  };
  const VUNG = { phia: 'vung', khongLenRo: false } as const;
  const YEU = { phia: 'yeu', khongLenRo: false } as const;

  const haiSao = [moc('Lưu Lộc Tồn', 'do'), moc('Lưu Thiên Mã', 'do')];
  la('hai sao khác nhau đóng ngay cung hỏi', vao('thuan-ro', haiSao), 'thuan-ro', []);
  la('một sao đóng, một sao chiếu', vao('thuan-ro', [moc('Lưu Lộc Tồn', 'do'), chieu('Lưu Thiên Mã', 'do', 4)]), 'thuan-ro', []);
  la('chỉ có sao chiếu sang', vao('thuan-ro', [chieu('Lưu Lộc Tồn', 'do', 4), chieu('Lưu Thiên Mã', 'do', 6)]), 'thuan-nhe', ['khong-toa-thu']);
  la('chỉ có sao chiếu sang, phía cản', vao('can-ro', [chieu('Lưu Kình Dương', 'can', 4), chieu('Lưu Đà La', 'can', 8)]), 'can-nhe', ['khong-toa-thu']);
  la('một dấu hiệu đóng tại cung, không chỗ dựa', vao('thuan-ro', [moc('Lưu Lộc Tồn', 'do')]), 'thuan-nhe', ['mot-dau-hieu']);
  la('một sao nhận hai hoá vẫn là một chỗ dựa', vao('thuan-ro', [hoa('Hóa Lộc', 'Thiên Cơ', 'nam'), hoa('Hóa Quyền', 'Thiên Cơ', 'dai-van')]), 'thuan-nhe', ['mot-dau-hieu']);
  la('hai hoá vào hai sao khác nhau', vao('thuan-ro', [hoa('Hóa Lộc', 'Thiên Cơ', 'nam'), hoa('Hóa Quyền', 'Thái Âm', 'dai-van')]), 'thuan-ro', []);
  la('sao lưu gặp sao gốc cùng tên', vao('thuan-ro', [moc('Lưu Lộc Tồn', 'do')], { saoGocTaiCung: new Set(['Lộc Tồn']) }), 'thuan-ro', []);
  la('hoá hạn gặp hoá gốc cùng tên', vao('can-ro', [hoa('Hóa Kỵ', 'Cự Môn', 'nam')], { saoGocTaiCung: new Set(['Hóa Kỵ']) }), 'can-ro', []);
  la('cả một bộ sao', vao('can-ro', [moc('Lưu Kình Dương + Lưu Thiên Hình', 'can', { boSao: true })]), 'can-ro', []);

  la('nền vững đỡ hạn cản một bậc', vao('can-ro', [moc('Lưu Kình Dương', 'can'), moc('Lưu Đà La', 'can')], { nen: VUNG }), 'can-nhe', ['nen-do']);
  la('nền yếu kéo hạn thuận xuống', vao('thuan-ro', haiSao, { nen: YEU }), 'thuan-nhe', ['nen-keo']);
  la('nền yếu làm hạn cản nặng hơn khi có sao nặng đóng tại cung', vao('can-nhe', [moc('Lưu Kình Dương', 'can')], { nen: YEU }), 'can-ro', ['nen-keo']);
  la('nền yếu, chỉ có sao nhẹ thì không lên rõ', vao('can-nhe', [moc('Lưu Thiên Khốc', 'can'), moc('Lưu Thiên Hư', 'can')], { nen: YEU }), 'can-nhe', []);
  la('nền vững nâng hạn thuận', vao('thuan-nhe', [moc('Lưu Lộc Tồn', 'do')], { nen: VUNG }), 'thuan-ro', ['nen-do']);
  la('nền vững vẫn phải qua cửa rõ', vao('thuan-nhe', [chieu('Lưu Lộc Tồn', 'do', 4)], { nen: VUNG }), 'thuan-nhe', ['nen-do', 'khong-toa-thu']);
  la('nền của cung hỏi vững nhưng Mệnh Thân yếu', vao('thuan-ro', haiSao, { nen: { phia: 'vung', khongLenRo: true } }), 'thuan-nhe', ['nen-keo']);
  la('sát của hạn đóng ngay cung hỏi', vao('thuan-ro', haiSao, { satToaThu: true }), 'thuan-nhe', ['sat-toa-thu']);
  la('sát của hạn không hạ được phía cản', vao('can-ro', [moc('Lưu Kình Dương', 'can'), moc('Lưu Đà La', 'can')], { satToaThu: true }), 'can-ro', []);
  // TH:1096: sao lưu động phải hội với tiểu hạn. Cung 1 không nằm trong tam phương tứ chính của cung 0.
  la('sao lưu không hội tiểu hạn thì chưa tính', vao('thuan-ro', haiSao, { cungTieuHan: 1 }), 'thuan-nhe', ['khong-toa-thu']);
  la('tứ hoá không cần hội tiểu hạn', vao('thuan-ro', [hoa('Hóa Lộc', 'Thiên Cơ', 'nam'), hoa('Hóa Khoa', 'Thái Âm', 'dai-van')], { cungTieuHan: 1 }), 'thuan-ro', []);
  la('mốc hai mặt không làm chỗ dựa', vao('thuan-ro', [moc('Lưu Lộc Tồn', 'do'), moc('Lưu Thiên Mã', 'do', { haiMat: true })]), 'thuan-nhe', ['mot-dau-hieu']);

  // Quét mọi tổ hợp: chiều không bao giờ đổi, "cân" đứng yên, "rõ" luôn có dấu hiệu đóng tại cung
  let lat = 0;
  let canDoi = 0;
  let roThieu = 0;
  let thuanRoCoSat = 0;
  const kho: DauMoc[][] = [
    [],
    [moc('Lưu Lộc Tồn', 'do')],
    haiSao,
    [chieu('Lưu Lộc Tồn', 'do', 4)],
    [moc('Lưu Kình Dương', 'can')],
    [moc('Lưu Kình Dương', 'can'), moc('Lưu Đà La', 'can'), moc('Lưu Lộc Tồn', 'do')],
    [chieu('Lưu Đà La', 'can', 8), moc('Lưu Thiên Hư', 'can', { haiMat: true })],
    [hoa('Hóa Kỵ', 'Cự Môn', 'nam'), hoa('Hóa Lộc', 'Thái Dương', 'dai-van'), moc('Lưu Kình Dương + Lưu Thiên Hình', 'can', { boSao: true })],
  ];
  for (const huong of ['thuan-ro', 'thuan-nhe', 'can-bang', 'can-nhe', 'can-ro'] as HuongNghieng[])
    for (const ds of kho)
      for (const phia of ['vung', 'yeu', null] as const)
        for (const khongLenRo of [true, false])
          for (const satToaThu of [true, false])
            for (const cungTieuHan of [0, 1, 4, 6]) {
              const k = chotMuc(vao(huong, ds, { nen: { phia, khongLenRo }, satToaThu, cungTieuHan })).huong;
              if (huong === 'can-bang') {
                if (k !== 'can-bang') canDoi++;
                continue;
              }
              if (k.split('-')[0] !== huong.split('-')[0] || k === 'can-bang') lat++;
              if (k.endsWith('ro')) {
                const ben = k.startsWith('thuan') ? 'do' : 'can';
                if (!ds.some((d) => d.toaThu && !d.haiMat && d.huong === ben)) roThieu++;
                if (ben === 'do' && satToaThu) thuanRoCoSat++;
              }
            }
  kiem(lat === 0, `${lat} tổ hợp bị lật chiều`);
  kiem(canDoi === 0, `${canDoi} tổ hợp đẩy "cân" sang một phía`);
  kiem(roThieu === 0, `${roThieu} tổ hợp lên "rõ" mà không có dấu hiệu nào đóng tại cung hỏi`);
  kiem(thuanRoCoSat === 0, `${thuanRoCoSat} tổ hợp thuận "rõ" dù sát của hạn đóng ngay cung hỏi`);
}

/* ------------------------------------------------ B. netHan phủ đủ */
console.log('== B. Câu căn cứ phủ đủ sao, cung, chiều, tiếng ==');
const LA_MAU = lapLaSo({ ngay: 24, thang: 8, nam: 2000, gio: 20, phut: 30, gioiTinh: 'nam' });
/** Tên sao, tên cung, Tuần Triệt, tên chi: phần được phép là chữ Việt trong câu tiếng Anh */
const boTen = (s: string) =>
  quetTen(s)
    .map((t) => t.ten)
    .concat(['Tuần', 'Triệt', 'Tuyệt', 'Lưu Hà', 'Kỵ', 'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'])
    .sort((a, b) => b.length - a.length)
    .reduce((x, t) => x.split(t).join(''), s);
{
  const CHIEU: { chieu: Chieu; ly: LyDo[] }[] = [
    { chieu: 'thuan', ly: [] },
    { chieu: 'can', ly: [] },
    { chieu: 'hai-mat', ly: [] },
    { chieu: 'hai-mat', ly: ['sat-dac'] },
    { chieu: 'hai-mat', ly: ['tuan-triet-giai'] },
  ];
  let thieu = 0;
  let laVi = '';
  let chuXau = '';
  let khongKhac = '';
  for (const ten of SAO_CO_NET)
    for (const cungHoi of CUNG_CO_MANG)
      for (const kq of CHIEU) {
        const cau = (['vi', 'en'] as const).map(
          (ngonNgu) =>
            netHan({
              laSo: LA_MAU,
              ten,
              sao: ten.startsWith('Hóa') ? 'Thái Âm' : undefined,
              chiIndex: 0,
              kq: kq as KetQuaChieu,
              cungHoi,
              khi: ngonNgu === 'vi' ? 'năm 2027' : 'in 2027',
              ngonNgu,
            } as never)?.y ?? ''
        );
        if (cau.some((c) => c.length < 25)) thieu++;
        if (/undefined|null|\bNaN\b|\s{2,}|\(\)|, ,|[;,]\s*$/.test(cau.join('\n')) && !chuXau) chuXau = cau.join(' / ');
        if (/[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/iu.test(boTen(cau[1])) && !laVi) laVi = cau[1];
        // Hai mặt phải nói ra được cả mặt kia, không chỉ lặp câu một mặt
        if (kq.chieu === 'hai-mat' && !/nhưng/.test(cau[0]) && !khongKhac) khongKhac = cau[0];
      }
  kiem(SAO_CO_NET.length === 10 && CUNG_CO_MANG.length === 12, `số sao có câu ${SAO_CO_NET.length} (cần 10), số cung ${CUNG_CO_MANG.length} (cần 12)`);
  kiem(thieu === 0, `${thieu} ô sao × cung × chiều không có câu`);
  kiem(!chuXau, `câu căn cứ có chữ hỏng: ${chuXau}`);
  kiem(!laVi, `câu tiếng Anh lẫn chữ Việt: ${laVi}`);
  kiem(!khongKhac, `mốc hai mặt chỉ nói một mặt: ${khongKhac}`);
}

/* ------------------------------------------------ C. trên lá số thật */
console.log('== C. Câu căn cứ trên lá số thật ==');
{
  const CAU: Partial<Record<ChuDe, string>> = {
    'su-nghiep': 'Công việc năm NAM của tôi thế nào?',
    'tai-chinh': 'Tiền bạc năm NAM của tôi thế nào?',
    'tinh-cam': 'Chuyện tình cảm năm NAM của tôi thế nào?',
    'gia-dao': 'Chuyện nhà cửa năm NAM của tôi thế nào?',
    'suc-khoe': 'Sức khoẻ năm NAM của tôi thế nào?',
  };
  // mulberry32: nhân bằng Math.imul. Bộ LCG cũ (`hat * 1103515245`) vượt 2^53, mất bit thấp nên giới tính và
  // giờ sinh lệch hẳn về một phía (27/12/2026, cùng lỗi với bài an sao).
  let hat = 2026;
  const r = () => {
    hat = (hat + 0x6d2b79f5) | 0;
    let t = Math.imul(hat ^ (hat >>> 15), 1 | hat);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const LA: LaSo[] = Array.from({ length: 48 }, () =>
    lapLaSo({
      ngay: 1 + Math.floor(r() * 28),
      thang: 1 + Math.floor(r() * 12),
      nam: 1960 + Math.floor(r() * 45),
      gio: Math.floor(r() * 24),
      gioiTinh: r() < 0.5 ? 'nam' : 'nu',
    } as never)
  );

  const dau: Record<string, string> = {};
  const ghi = (ma: string, vd: string) => {
    dau[ma] ??= vd;
  };
  let soMoc = 0;
  let soLyCoTen = 0;
  let soHoaGoc = 0;
  let soRo = 0;
  let soHaiMat = 0;
  for (const laSo of LA)
    for (const chuDe of Object.keys(CAU) as ChuDe[])
      for (const namXem of [2026, 2028]) {
        const n = tinhNghiengVe({ laSo, chuDe, lopHan: ['ban-menh', 'dai-van', 'luu-nien'], namXem, thangXem: 11, focused: true, lopHanMoi: true });
        if (!n?.lopHan) continue;
        const hoi = laSo.cungs.find((c) => c.tenCung === n.cung)!.chiIndex;
        const hoiCung = [hoi, ...tamPhuongTuChinh(hoi).tamHop, tamPhuongTuChinh(hoi).xungChieu];
        const keHoach = lapKeHoach({ cauHoi: CAU[chuDe]!.replace('NAM', String(namXem)), saoTheoCung: saoChinhTheoCung(laSo), tenCachCuc: tenCachCucCho(laSo) });
        const goi = chonBoiCanh({ laSo, keHoach, namXem, thangXem: 11, focused: true, lopHanMoi: true });
        const bang = bangHoaChoLoi(laSo, goi.duKien, [namXem]);

        if (n.huong.endsWith('ro')) {
          soRo++;
          const ben = n.huong.startsWith('thuan') ? 'do' : 'can';
          // Trong 5 mốc một mặt in ra phải thấy được chỗ dựa của chữ "rõ"
          if (!n.dauMoc.some((d) => d.toaThu && !d.haiMat && d.huong === ben)) ghi('ro-thieu', `${n.huong} ${n.cung} ${namXem}`);
        }
        const khoa = n.dauMoc.map((d) => `${d.ten}|${d.viTri}`);
        if (new Set(khoa).size !== khoa.length) ghi('trung', khoa.join(' ; '));

        for (const d of n.dauMoc) {
          soMoc++;
          if (d.haiMat) soHaiMat++;
          if (/phần này|chỗ này|ở đây|năm nay|năm sau|giai đoạn này/.test(d.boSao ? '' : d.y)) ghi('chu-chung', d.y);
          // Cung hạn của quãng được tính dù đứng ngoài tam phương của cung hỏi (chỉ nhẹ đi)
          if (d.viTri === undefined || (!d.cungHan && !hoiCung.includes(d.viTri))) ghi('ngoai-tam-phuong', `${d.ten} ở ${d.viTri}, hỏi ${hoi}`);
          if (!!d.toaThu !== (d.viTri === hoi)) ghi('toa-thu-sai', `${d.ten} ở ${d.viTri}, hỏi ${hoi}`);
          if (d.boSao) continue;
          const dauCau = d.lop === 'dai-van' ? 'mười năm này ' : `năm ${namXem} `;
          // Câu cung hạn nói quãng ở cuối: "nên cả năm 2026 vất vả hơn"
          if (d.cungHan ? !/, nên cả (?:quãng mười năm|năm \d{4}|tháng)/.test(d.y) : !d.y.startsWith(dauCau)) ghi('sai-quang', `${d.lop} | ${d.y}`);

          const cung = laSo.cungs[d.viTri!];
          const oCung = new Set([...cung.sao.map((s) => s.ten), cung.trangSinh, cung.coTuan ? 'Tuần' : '', cung.coTriet ? 'Triệt' : '', d.hoaHan?.sao ?? '']);
          for (const t of quetTen(d.y)) {
            if (t.loai === 'cung') continue;
            soLyCoTen++;
            const ten = t.ten.replace(/^Lưu (?!Hà|Niên)/, '');
            // Tử Vi, Thiên Phủ chế sát được từ tam phương; các sao khác phải đứng ngay cung ấy
            const tuTamPhuong = ten === 'Tử Vi' || ten === 'Thiên Phủ' || (!!d.cungHan && /sáng chiếu vào|cùng về/.test(d.y));
            const { tamHop, xungChieu } = tamPhuongTuChinh(d.viTri!);
            const co = oCung.has(ten) || d.ten === `Lưu ${ten}` ? true : tuTamPhuong
              ? [d.viTri!, ...tamHop, xungChieu].some((i) => laSo.cungs[i].sao.some((s) => s.ten === ten) || (ten === 'Tuần' && laSo.cungs[i].coTuan) || (ten === 'Triệt' && laSo.cungs[i].coTriet))
              : false;
            if (!co) ghi('sao-khong-co', `${ten} | ${cung.tenCung} | ${d.y}`);
          }
          if (/Hóa (?:Lộc|Quyền|Khoa|Kỵ) gốc/.test(d.y)) {
            soHoaGoc++;
            const coSao = d.cungHan ? /\p{Lu}\p{L}+ có Hóa (?:Lộc|Quyền|Khoa|Kỵ) gốc/u.test(d.y) : !/Hóa (?:Lộc|Quyền|Khoa|Kỵ) gốc(?! \([^)]+\))/.test(d.y);
            if (!coSao) ghi('hoa-goc-tran', d.y);
          }
          const cau = `${d.y.charAt(0).toUpperCase()}${d.y.slice(1)}.`;
          const sai = cacLoiHoaLopHan(cau, bang)[0];
          if (sai) ghi('bi-soat-oan', `${sai.loi} | ${cau}`);
          const cam = cacChuLopHan(cau);
          if (cam.length) ghi('chu-thiet-ke', `${cam.join(', ')} | ${cau}`);
        }
      }

  console.log(`   ${soMoc} dấu hiệu, ${soHaiMat} hai mặt, ${soLyCoTen} lần nêu tên sao, ${soHoaGoc} lần nêu hoá gốc, ${soRo} kết luận "rõ"`);
  kiem(soMoc > 1500 && soHaiMat > 200 && soLyCoTen > 150 && soHoaGoc > 20 && soRo > 20, 'mẫu quá mỏng, bài kiểm phần C không còn ý nghĩa');
  const NHAN: Record<string, string> = {
    'ro-thieu': 'kết luận "rõ" mà danh sách in ra không có dấu hiệu nào đóng tại cung hỏi',
    'trung': 'một dấu hiệu xuất hiện hai lần trong danh sách',
    'chu-chung': 'câu còn chữ chung chung ("phần này", "năm nay"…)',
    'ngoai-tam-phuong': 'dấu hiệu đứng ngoài tam phương tứ chính của cung hỏi',
    'toa-thu-sai': 'cờ đóng tại cung không khớp vị trí',
    'sai-quang': 'câu mở sai quãng thời gian',
    'sao-khong-co': 'lý do nêu sao không đứng ở cung đó',
    'hoa-goc-tran': 'hoá gốc không gọi kèm sao mang nó',
    'bi-soat-oan': 'câu đúng bị bộ soát tứ hoá báo lỗi',
    'chu-thiet-ke': 'câu chứa chữ mà bộ soát coi là chữ thiết kế',
  };
  for (const [ma, nhan] of Object.entries(NHAN)) kiem(!dau[ma], `${nhan}: ${dau[ma]}`);
}

console.log(`\n${soCa - loi}/${soCa} ca đạt`);
if (loi) process.exit(1);
