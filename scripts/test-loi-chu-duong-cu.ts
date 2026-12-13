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
  console.log('1. boCauLopHan: bỏ câu hoá sai, giữ bài khi chỉ vướng chữ cấm');

  /* ------------------------------------------------- 2. traLoiCoCanCu */

  let traLoiGia = '';
  let soLuotSua = 0;
  const urlLa: string[] = [];
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url instanceof Request ? url.url : url);
    if (!u.includes('api.groq.com')) {
      urlLa.push(u);
      return new Response('khong co mang trong test', { status: 500 });
    }
    // Lượt sửa câu (sua-chua.ts) luôn hỏng: chữ cấm còn nguyên sau cả hai lần sửa
    const laLuotSua = String(init?.body ?? '').includes('Bạn là biên tập viên của Celestia');
    if (laLuotSua) soLuotSua++;
    return new Response(
      JSON.stringify({
        choices: [{ message: { content: laLuotSua ? '{"cau":[]}' : traLoiGia }, finish_reason: 'stop' }],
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
      coCauTruc: { ketLuan?: string } | null;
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
    kiem(c.lopHan.some((x) => x.includes('chặn lượt chat') && x.includes('"ly":"cau-rao"')), 'c: log chặn phải mang lý do cau-rao');

    // 3. Log không chép nguyên văn: chỉ lý do cố định, chữ cấm và khuôn câu
    for (const [ten, r] of [['a', a], ['b', b], ['c', c]] as const) {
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
