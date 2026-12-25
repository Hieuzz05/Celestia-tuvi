/**
 * CELES-96 — đường chat cũ (cờ Focused tắt) không mất bài vì chữ cấm lớp hạn.
 *
 *   npx tsx scripts/test-loi-chu-duong-cu.ts
 *
 * Chủ dự án quyết 21/11/2026: lỗi từ ngữ thì sửa câu, không bao giờ báo "chưa trả lời được".
 * Trước CELES-96, câu rào còn chữ cấm sau hai lần sửa, hay chữ cấm sót trong bản cấu trúc, làm cả
 * lượt thành rỗng (route trả 502). Chỉ câu gắn hoá sai (lỗi dữ kiện) mới được chặn lượt.
 *
 * 1. `boCauLopHan` (hàm thuần, lá số đo thật 3/11/1985 21h nữ: đại vận Hóa Quyền vào Thái Âm).
 * 2. `traLoiCoCanCu` với model giả: lượt sửa câu luôn hỏng (trả rỗng), nên chữ cấm còn nguyên sau
 *    hai lần sửa. Bài vẫn phải ra; câu rào gắn hoá sai thì vẫn chặn như trước.
 * 3. Log `[lop-han]` không chép nguyên văn câu trả lời (cùng luật vết CELES-111).
 * 4. Soát sau 13/12: lời miễn trừ tâm lý nối sau cùng, câu kết luận không bị bỏ lặng lẽ, câu kể về kho
 *    bị bỏ, lời cảnh báo ở phần phụ được giữ, bản sửa câu tự thêm tên sao thì bị loại.
 *
 * Offline: không Supabase, model giả bằng cách chặn `fetch`, không gọi mạng thật.
 */

// Trước mọi import của lib: không DB, không cờ Celes (Focused tắt, lớp hạn bật vì thiếu cờ = bật).
for (const k of Object.keys(process.env)) {
  if (/SUPABASE|_API_KEY$|^AI_GHIM_MODEL$|^AI_FALLBACK_ORDER$|^CELES_/.test(k)) delete process.env[k];
}
process.env.GROQ_API_KEY = 'khoa-gia-test';

let loi = 0;
const kiem = (dk: boolean, msg: string) => {
  if (!dk) {
    loi++;
    console.error('  ✗', msg);
  }
};

// Import động: import tĩnh bị kéo lên trước đoạn dọn biến môi trường ở trên.
async function main() {
  const { lapLaSo } = await import('../lib/tuvi/ansao');
  const { chonBoiCanh, saoChinhTheoCung } = await import('../lib/rag/boi-canh-la-so');
  const { lapKeHoach } = await import('../lib/rag/planner');
  const { bangHoaChoLoi } = await import('../lib/rag/kiem-lop-han');
  const { boCauLopHan, traLoiCoCanCu } = await import('../lib/rag/tra-loi');
  const { datMienTruTamLy, doAnToan } = await import('../lib/rag/an-toan');

  /* ------------------------------------------------------- 1. boCauLopHan */

  const ls85 = lapLaSo({ ngay: 3, thang: 11, nam: 1985, gio: 21, gioiTinh: 'nu' });
  const dk = chonBoiCanh({
    laSo: ls85,
    keHoach: lapKeHoach({ cauHoi: 'Năm 2026 công việc thế nào?', saoTheoCung: saoChinhTheoCung(ls85), namXem: 2026, thangXem: 8 }),
    namXem: 2026,
    thangXem: 8,
    lopHanMoi: true,
  }).duKien;
  const bang = bangHoaChoLoi(ls85, dk, [2026]);

  const SACH_1 = 'Năm 2026 bạn được giao thêm việc mới.';
  const SACH_2 = 'Bạn nên nhận thêm phần việc quản lý khi được đề nghị.';
  const HOA_SAI = 'Hóa Quyền đại vận vào Thiên Cơ cho thấy bạn có thêm tiếng nói.';
  const HOA_SAI_RAO = 'Nhưng Hóa Quyền đại vận vào Thiên Cơ nên chưa vội đổi việc.';
  const CHU_CAM = 'Năm nay công việc có lực đỡ tốt từ cấp trên.';
  const CHU_CAM_RAO = 'Năm nay công việc cần giữ nhịp đều, chưa nên đổi chỗ vội.';

  kiem(boCauLopHan(`${SACH_1} ${HOA_SAI_RAO}`, bang) === null, 'câu rào gắn hoá sai phải trả null (lớp gọi chặn lượt)');
  kiem(boCauLopHan(`${SACH_1} ${HOA_SAI} ${SACH_2}`, bang) === `${SACH_1} ${SACH_2}`, 'câu gắn hoá sai phải bị bỏ');
  kiem(boCauLopHan(`${SACH_1} ${HOA_SAI}`, bang) === SACH_1, 'câu gắn hoá sai bị bỏ cả khi chỉ còn một câu');
  kiem(boCauLopHan(`${SACH_1} ${CHU_CAM} ${SACH_2}`, bang) === `${SACH_1} ${SACH_2}`, 'câu chỉ vướng chữ cấm bị bỏ khi còn đủ hai câu');
  kiem(boCauLopHan(`${SACH_1} ${CHU_CAM}`, bang) === `${SACH_1} ${CHU_CAM}`, 'bỏ câu chữ cấm mà chỉ còn một câu thì phải giữ nguyên bài');
  kiem(boCauLopHan(`${SACH_1} ${CHU_CAM}`, bang, 1) === SACH_1, 'một trường (tối thiểu 1): bỏ câu chữ cấm khi trường còn câu khác');
  kiem(boCauLopHan(CHU_CAM, bang, 1) === CHU_CAM, 'một trường chỉ có câu chữ cấm thì giữ nguyên, không để trống');
  kiem(boCauLopHan(`${SACH_1} ${CHU_CAM_RAO} ${SACH_2}`, bang) === `${SACH_1} ${CHU_CAM_RAO} ${SACH_2}`, 'câu rào vướng chữ cấm phải giữ (không bỏ lời cảnh báo)');
  kiem(
    boCauLopHan(`${SACH_1} ${CHU_CAM} ${HOA_SAI}`, bang) === `${SACH_1} ${CHU_CAM}`,
    'bỏ cả hai câu thì còn một câu: chỉ bỏ câu hoá sai, giữ câu chữ cấm'
  );
  // Câu cảnh báo không có "nhưng / chưa / nếu" vẫn là câu rào: bỏ nó là để lại mỗi vế lạc quan
  kiem(
    boCauLopHan(`${SACH_1} Hóa Quyền đại vận vào Thiên Cơ, nên tránh chi khoản lớn kẻo hao.`, bang) === null,
    'câu "nên tránh … hao" gắn hoá sai phải tính là câu rào'
  );
  // Câu kết luận gắn hoá sai: để nguyên cho bước kiểm sau chặn cả lượt, không lặng lẽ bỏ
  kiem(boCauLopHan(`${HOA_SAI} ${SACH_1} ${SACH_2}`, bang, 2, true) === `${HOA_SAI} ${SACH_1} ${SACH_2}`, 'giuCauDau: câu kết luận gắn hoá sai phải còn nguyên');
  kiem(boCauLopHan(`${SACH_1} ${HOA_SAI} ${SACH_2}`, bang, 2, true) === `${SACH_1} ${SACH_2}`, 'giuCauDau: câu sau gắn hoá sai vẫn bị bỏ');
  // Câu kể về kho bỏ được kể cả khi có chữ rào, và kể cả khi chỉ còn một câu
  const KE_KHO = 'Kho chưa có tài liệu riêng về chuyện này nên khó nói chắc.';
  kiem(boCauLopHan(`${SACH_1} ${KE_KHO}`, bang) === SACH_1, 'câu kể về kho phải bị bỏ');
  // Tiêu đề ý không phải câu nội dung: bỏ câu duy nhất dưới tiêu đề là mất ý, nên giữ câu
  kiem(boCauLopHan(`### Việc làm\n${CHU_CAM}`, bang, 1) === `### Việc làm\n${CHU_CAM}`, 'tiêu đề không được tính là một câu nội dung');
  console.log('1. boCauLopHan: bỏ câu hoá sai, giữ bài khi chỉ vướng chữ cấm');

  /* ------------------------------------------------- 2. traLoiCoCanCu */

  let traLoiGia = '';
  /** Câu model giả trả cho lượt sửa; rỗng = lượt sửa hỏng, chữ cấm còn nguyên sau cả hai lần. */
  let suaGia = '';
  let soLuotSua = 0;
  const urlLa: string[] = [];
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url instanceof Request ? url.url : url);
    if (!u.includes('api.groq.com')) {
      urlLa.push(u);
      return new Response('khong co mang trong test', { status: 500 });
    }
    const laLuotSua = String(init?.body ?? '').includes('Bạn là biên tập viên của Celestia');
    if (laLuotSua) soLuotSua++;
    const banSua = JSON.stringify({ cau: suaGia ? [{ id: 'C1', moi: suaGia }] : [] });
    return new Response(
      JSON.stringify({
        choices: [{ message: { content: laLuotSua ? banSua : traLoiGia }, finish_reason: 'stop' }],
        usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  const canhBao: string[] = [];
  const warnGoc = console.warn;
  console.warn = (...a: unknown[]) => {
    canhBao.push(a.map(String).join(' '));
  };

  const hoi = async (cauHoi: string, traLoi: Record<string, unknown>) => {
    traLoiGia = JSON.stringify({ lienKet: 'Mệnh và phần công việc cùng hướng về sự ổn định.', canNhac: [], buocTiepTheo: [], goiYTiep: ['Tiền bạc năm nay thế nào?'], ...traLoi });
    soLuotSua = 0;
    canhBao.length = 0;
    const kq = (await traLoiCoCanCu({ laSo: ls85, cauHoi, namXem: 2026, thangXem: 10, ghiNhatKy: false, dungModelPhanLoai: false })) as unknown as {
      van: string;
      coCauTruc: { ketLuan?: string; canNhac?: string[] } | null;
    };
    return { kq, soLuotSua, lopHan: canhBao.filter((c) => c.startsWith('[lop-han]')) };
  };

  try {
    // a. Câu rào ở kết luận còn "nhịp" sau hai lần sửa: trước CELES-96 cả lượt rỗng
    const a = await hoi('Năm nay công việc của tôi thế nào?', {
      ketLuan: CHU_CAM_RAO,
      tomTat: SACH_1,
      yChinh: [{ noiDung: SACH_2, canCu: ['F002'] }],
    });
    kiem(a.soLuotSua >= 2, `a: lớp hạn phải chạy đủ hai lượt sửa (gọi ${a.soLuotSua})`);
    kiem(a.kq.van.includes('đổi chỗ vội'), 'a: câu rào còn chữ cấm vẫn phải nằm trong bài');
    kiem(!!a.kq.coCauTruc?.ketLuan?.includes('đổi chỗ vội'), 'a: bản cấu trúc phải giữ kết luận');
    kiem(a.lopHan.some((c) => c.includes('trả kèm chữ cấm') && c.includes('nhịp')), 'a: phải log chữ cấm còn sót');

    // b. Mọi câu nội dung đều vướng chữ cấm (không câu rào): bỏ hết thì mất bài, nên giữ nguyên
    const b = await hoi('Năm 2026 sự nghiệp của tôi ra sao?', {
      ketLuan: CHU_CAM,
      tomTat: 'Việc năm 2026 đi theo nhịp tăng dần.',
      yChinh: [{ noiDung: 'Phần công việc có tín hiệu tốt cho việc thăng tiến.', canCu: ['F002'] }],
      lienKet: 'Mệnh và phần công việc cùng đi một con đường.',
    });
    kiem(b.soLuotSua >= 2, `b: lớp hạn phải chạy đủ hai lượt sửa (gọi ${b.soLuotSua})`);
    kiem(b.kq.van.includes('cấp trên') && b.kq.van.includes('thăng tiến'), 'b: bài phải còn nội dung, không trơ câu dẫn');
    kiem(!!b.kq.coCauTruc?.ketLuan, 'b: bản cấu trúc phải còn kết luận');

    // c. Câu rào gắn hoá sai: vẫn chặn cả lượt như trước (lỗi dữ kiện, không phải lỗi chữ)
    const c = await hoi('Năm nay tôi có nên đổi việc không?', {
      ketLuan: HOA_SAI_RAO,
      tomTat: SACH_1,
      yChinh: [{ noiDung: SACH_2, canCu: ['F002'] }],
    });
    kiem(c.soLuotSua >= 2, `c: lớp hạn phải chạy đủ hai lượt sửa (gọi ${c.soLuotSua})`);
    kiem(c.kq.van === '' && c.kq.coCauTruc === null, 'c: câu rào gắn hoá sai phải chặn lượt');
    kiem(c.lopHan.some((x) => x.includes('chặn lượt chat') && x.includes('"ly":"hoa"')), 'c: kết luận gắn hoá sai thì log chặn mang lý do hoa');

    // c2. Câu rào gắn hoá sai nằm SAU kết luận: không bỏ lẻ được, chặn lượt với lý do cau-rao
    const c2 = await hoi('Năm nay tôi có nên đổi việc không?', {
      ketLuan: SACH_1,
      tomTat: HOA_SAI_RAO,
      yChinh: [{ noiDung: SACH_2, canCu: ['F002'] }],
    });
    kiem(c2.kq.van === '' && c2.kq.coCauTruc === null, 'c2: câu rào gắn hoá sai ở phần tóm tắt phải chặn lượt');
    kiem(c2.lopHan.some((x) => x.includes('chặn lượt chat') && x.includes('"ly":"cau-rao"')), 'c2: log chặn phải mang lý do cau-rao');

    // d. Câu kết luận gắn hoá sai, không có chữ rào: trước đây bị bỏ lặng lẽ, bài ra mất câu trả lời thẳng
    const d = await hoi('Năm nay công việc của tôi thế nào?', {
      ketLuan: HOA_SAI,
      tomTat: SACH_1,
      yChinh: [{ noiDung: SACH_2, canCu: ['F002'] }],
    });
    kiem(d.kq.van === '' && d.kq.coCauTruc === null, 'd: kết luận gắn hoá sai phải chặn lượt, không trả bài mất kết luận');

    // e. Lời cảnh báo ở phần phụ chỉ vướng một chữ cấm thì giữ; câu kể về kho thì bỏ khỏi cả văn lẫn cấu trúc
    const e = await hoi('Năm nay công việc của tôi thế nào?', {
      ketLuan: SACH_1,
      tomTat: `${SACH_2} ${KE_KHO}`,
      yChinh: [{ noiDung: 'Phần việc quản lý hợp với bạn ở nửa cuối năm.', canCu: ['F002'] }],
      canNhac: ['Cần giữ nhịp đều, chưa nên đổi chỗ vội.', KE_KHO],
    });
    kiem(e.kq.van.includes('quản lý'), 'e: bài phải còn nội dung');
    kiem(!/kho|tài liệu/iu.test(`${e.kq.van} ${JSON.stringify(e.kq.coCauTruc)}`), 'e: câu kể về kho còn sót');
    kiem(e.kq.coCauTruc?.canNhac?.length === 1 && e.kq.coCauTruc.canNhac[0].includes('đổi chỗ vội'), 'e: lời cảnh báo ở phần phụ phải được giữ');

    // f. Câu hỏi nhạy cảm: lời miễn trừ đứng cuối bài; lượt bị chặn thì không nối gì để route còn hoàn lượt
    const NHAY_CAM = 'Dạo này mình thấy tuyệt vọng về mọi thứ, năm nay công việc có khá hơn không?';
    const MIEN_TRU = datMienTruTamLy('Thân.').slice('Thân.'.length);
    kiem(doAnToan(NHAY_CAM).muc === 'SENSITIVE', 'f: câu mẫu phải là SENSITIVE');
    const f = await hoi(NHAY_CAM, { ketLuan: SACH_1, tomTat: CHU_CAM_RAO, yChinh: [{ noiDung: SACH_2, canCu: ['F002'] }] });
    kiem(f.kq.van.includes('việc mới') && f.kq.van.endsWith(MIEN_TRU.trim()), 'f: lời miễn trừ phải đứng cuối bài');
    kiem(f.kq.van.split(MIEN_TRU.trim()).length === 2, 'f: lời miễn trừ chỉ được nối một lần');
    const f2 = await hoi(NHAY_CAM, { ketLuan: HOA_SAI, tomTat: SACH_1, yChinh: [{ noiDung: SACH_2, canCu: ['F002'] }] });
    kiem(f2.kq.van === '', 'f2: lượt bị chặn phải rỗng hẳn, không trơ lời miễn trừ');

    // g. Bản sửa câu tự thêm tên sao không có trong bài: loại bản sửa. Bản sửa sạch thì dùng.
    const baiG = { ketLuan: CHU_CAM, tomTat: SACH_1, yChinh: [{ noiDung: SACH_2, canCu: ['F002'] }] };
    suaGia = 'Năm nay công việc có Thiên Phủ giúp đỡ từ cấp trên.';
    const g1 = await hoi('Năm nay công việc của tôi thế nào?', baiG);
    kiem(g1.kq.van !== '' && !g1.kq.van.includes('Thiên Phủ'), 'g: bản sửa thêm tên sao mới phải bị loại');
    suaGia = 'Năm nay công việc được cấp trên đứng ra giúp tận tay.';
    const g2 = await hoi('Năm nay công việc của tôi thế nào?', baiG);
    kiem(g2.kq.van.includes('giúp tận tay') && !g2.kq.van.includes('lực đỡ'), 'g: bản sửa sạch phải được dùng');
    suaGia = '';

    // 3. Log không chép nguyên văn: chỉ lý do cố định, chữ cấm và khuôn câu
    for (const [ten, r] of [['a', a], ['b', b], ['c', c], ['c2', c2], ['d', d], ['e', e], ['f', f], ['f2', f2], ['g1', g1], ['g2', g2]] as const) {
      for (const dong of r.lopHan) {
        kiem(!/đổi chỗ vội|cấp trên|thăng tiến|đổi việc|tiếng nói|quản lý/u.test(dong), `${ten}: log lớp hạn chép nguyên văn: ${dong.slice(0, 120)}`);
      }
    }
  } finally {
    console.warn = warnGoc;
  }
  kiem(urlLa.length === 0, `fetch lạ: ${urlLa.join(', ')}`);
  console.log('2. traLoiCoCanCu: chữ cấm sót không làm rỗng lượt; câu rào hoá sai vẫn chặn');
  console.log('3. log lớp hạn không chép nguyên văn bài');
  console.log('4. miễn trừ nối sau cùng; kết luận không bị bỏ lặng lẽ; câu kể kho bị bỏ; tên sao mới bị loại');

  if (loi) {
    console.error(`\nTRƯỢT: ${loi} lỗi`);
    process.exit(1);
  }
  console.log('\nĐẠT');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
