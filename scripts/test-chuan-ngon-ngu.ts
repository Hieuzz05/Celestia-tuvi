/**
 * Đối chiếu đầu ra với Chuẩn ngôn ngữ Celes — npx tsx scripts/test-chuan-ngon-ngu.ts
 *
 * Chỉ kiểm các bề mặt TẤT ĐỊNH nên chạy được offline, không tốn quota. Bề mặt
 * có model thì dùng scripts/test-rag-that.ts và test-ket-noi.ts.
 *
 * Tồn tại vì "viết giống AI quá" là thứ trôi lại rất nhanh: thêm một câu mẫu mới
 * vào bảng chữ là tỉ lệ lặp khuôn lại leo lên, mà không ai nhận ra cho tới khi
 * đọc liền tám khối.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { lapLaSo } from '../lib/tuvi/ansao';
import { docNhanh } from '../lib/tuvi/quick-read';
import { KHUON } from '../lib/tuvi/quick-read-noi-dung';
import { luanGiaiSau, mucPhang } from '../lib/tuvi/luan-giai-sau';
import { lapKeHoach } from '../lib/rag/planner';
import { duKienTheoLop, huongCuaQuang, LOP_THEO_CAP, luanHanTheoLop } from '../lib/rag/luan-han-theo-lop';
import { CAU_RA_LENH, CHUAN_NGON_NGU_CELES, KHOI_CHUAN, dungChuanNgonNgu } from '../lib/rag/chuan-ngon-ngu';
import { CHU_TRUU_TUONG, demChuTruuTuong } from '../lib/rag/chu-truu-tuong';
import { boDau, TU_DIEN_THUC_THE } from '../lib/rag/thuc-the';
import { soatNgonNgu } from '../lib/rag/ngon-ngu';
import { SYSTEM_V3_KHUNG } from '../lib/rag/v3/prompt-v3';

const MAU: [number, number, number, number, 'nam' | 'nu'][] = [
  [12, 5, 1990, 10, 'nam'],
  [24, 8, 2000, 9, 'nam'],
  [3, 11, 1985, 21, 'nu'],
  [17, 2, 1996, 4, 'nu'],
  [28, 6, 1978, 15, 'nam'],
  [9, 9, 1993, 2, 'nu'],
  [1, 1, 2001, 23, 'nam'],
  [30, 12, 1988, 12, 'nu'],
];

/** Ngưỡng: quá nửa số khối mở cùng kiểu là người đọc nhận ra khuôn */
const TRAN_LAP_MO_DAU = 0.5;

let sai = 0;
const kiem = (ten: string, ok: boolean, chiTiet?: unknown) => {
  if (!ok) sai += 1;
  console.log(`  ${ok ? 'OK  ' : 'SAI '} ${ten}${!ok && chiTiet !== undefined ? ` — ${JSON.stringify(chiTiet)}` : ''}`);
};

console.log('\n== BÀI ĐỌC SÂU (8 lĩnh vực, template tất định) ==\n');

let lapCaoNhat = 0;
for (const [ngay, thang, nam, gio, gioiTinh] of MAU) {
  const laSo = lapLaSo({ ngay, thang, nam, gio, gioiTinh });
  const khoi = mucPhang(luanGiaiSau(laSo, 2026, 'vi'));
  const van = khoi.flatMap((k) => [k.ketLuan, ...(k.doan ?? [])]).filter(Boolean);
  const kq = soatNgonNgu(van.join(' '), khoi.map((k) => k.ketLuan ?? ''));
  lapCaoNhat = Math.max(lapCaoNhat, kq.tyLeMoDauTrung);

  const nhan = `${ngay}/${thang}/${nam}`;
  kiem(
    `${nhan.padEnd(11)} qua cổng ngôn ngữ · lặp khuôn mở đầu ${(kq.tyLeMoDauTrung * 100).toFixed(0)}%`,
    kq.dat && kq.tyLeMoDauTrung < TRAN_LAP_MO_DAU,
    kq.loi.map((l) => `${l.mucDo}:${l.ma}${l.viDu ? `(${l.viDu})` : ''}`)
  );
}
console.log(`\n  Lặp khuôn mở đầu cao nhất: ${(lapCaoNhat * 100).toFixed(0)}% (trần ${TRAN_LAP_MO_DAU * 100}%)`);

console.log('\n== CÂU GHÉP KHÔNG ĐƯỢC GÃY ==\n');
{
  let caiHai = 0;
  let cutDuoi = 0;
  let viDu = '';
  for (const [ngay, thang, nam, gio, gioiTinh] of MAU) {
    const laSo = lapLaSo({ ngay, thang, nam, gio, gioiTinh });
    for (const k of mucPhang(luanGiaiSau(laSo, 2026, 'vi'))) {
      for (const d of [k.ketLuan, ...(k.doan ?? [])].filter(Boolean)) {
        for (const cau of d.split(/(?<=[.!?])\s+/)) {
          // Vế ghép sẵn đã mang một gạch ngang; khuôn nào thêm vế đuôi nữa là
          // câu có hai, và chỗ nối thứ hai luôn đọc như bị chắp.
          if ((cau.match(/—/g) ?? []).length >= 2) {
            caiHai += 1;
            if (!viDu) viDu = cau.slice(0, 120);
          }
          // Câu kết thúc ngay sau dấu ngắt mệnh đề là dấu hiệu khuôn bị cắt cụt
          if (/[,;:—]\s*$/.test(cau.trim())) cutDuoi += 1;
        }
      }
    }
  }
  // Trang chi tiết Hành trình dùng cùng kho nét sao, nên dính cùng một bẫy
  for (const [ngay, thang, nam, gio, gioiTinh] of MAU) {
    const laSo = lapLaSo({ ngay, thang, nam, gio, gioiTinh });
    for (const cap of ['giai-doan', 'nam', 'thang'] as const) {
      const b = luanHanTheoLop(laSo, cap, 2026, 9, 'vi');
      const dong = [
        b.tieuDe,
        ...b.tanDung.map((y) => y.cau),
        ...b.luuY.map((y) => y.cau),
        ...b.linhVuc.map((l) => l.cau),
      ];
      for (const d of dong.filter(Boolean)) {
        for (const cau of d.split(/(?<=[.!?])\s+/)) {
          if ((cau.match(/—/g) ?? []).length >= 2) {
            caiHai += 1;
            if (!viDu) viDu = cau.slice(0, 120);
          }
          if (/[,;:—]\s*$/.test(cau.trim())) cutDuoi += 1;
        }
      }
    }
  }

  kiem('Không câu nào có hai gạch ngang', caiHai === 0, viDu);
  kiem('Không câu nào cụt sau dấu ngắt', cutDuoi === 0, cutDuoi);
}

console.log('\n== QUICK READ (/la-so) ==\n');
for (const [ngay, thang, nam, gio, gioiTinh] of MAU.slice(0, 4)) {
  const the = docNhanh(lapLaSo({ ngay, thang, nam, gio, gioiTinh }), 2026, undefined, 'vi');
  const van = the.flatMap((t) => [t.tieuDe, t.noiDung]).filter(Boolean);
  const kq = soatNgonNgu(van.join(' '), the.map((t) => t.noiDung));
  kiem(
    `${`${ngay}/${thang}/${nam}`.padEnd(11)} qua cổng · lặp khuôn ${(kq.tyLeMoDauTrung * 100).toFixed(0)}%`,
    kq.dat && kq.tyLeMoDauTrung < TRAN_LAP_MO_DAU,
    kq.loi.map((l) => l.ma)
  );
}

console.log('\n== HÀNH TRÌNH (luận hạn năm) ==\n');
for (const [ngay, thang, nam, gio, gioiTinh] of MAU.slice(0, 4)) {
  const bai = luanHanTheoLop(lapLaSo({ ngay, thang, nam, gio, gioiTinh }), 'nam', 2026, 9, 'vi');
  // Lấy mọi chuỗi đủ dài trong kết quả — không phụ thuộc hình dạng cụ thể của bài
  const van = (JSON.stringify(bai).match(/"[^"]{25,}"/g) ?? []).map((x) => x.slice(1, -1));
  const kq = soatNgonNgu(van.join(' '), van.slice(0, 8));
  kiem(
    `${`${ngay}/${thang}/${nam}`.padEnd(11)} qua cổng`,
    kq.dat,
    kq.loi.map((l) => `${l.ma}${l.viDu ? `(${l.viDu})` : ''}`)
  );
}

console.log('\n== NHỊP HÀNH TRÌNH = KẾT LUẬN LỚP HẠN, KHÔNG ĐẾM SAO (CELES-29) ==\n');
{
  const NHAN: Record<string, string> = {
    'thuan-ro': 'Tiến',
    'thuan-nhe': 'Tiến',
    'can-bang': 'Giữ nhịp',
    'can-nhe': 'Rà soát',
    'can-ro': 'Thu hẹp',
  };
  const dem = new Map<string, number>();
  let lech = '';
  let lechLinhVuc = '';
  let doiTheoNam = '';
  let luuNgoai = '';
  let caiNhau = '';
  for (let i = 0; i < 32; i += 1) {
    const sinh = {
      ngay: 1 + ((i * 7) % 28),
      thang: 1 + ((i * 5) % 12),
      nam: 1962 + ((i * 11) % 44),
      gio: (i * 3) % 24,
      gioiTinh: i % 2 ? ('nam' as const) : ('nu' as const),
    };
    const laSo = lapLaSo(sinh);
    const ten = `${sinh.ngay}/${sinh.thang}/${sinh.nam} ${sinh.gio}h`;
    for (const cap of ['giai-doan', 'nam', 'thang'] as const) {
      const bai = luanHanTheoLop(laSo, cap, 2026, 9);
      const huong = huongCuaQuang(laSo, cap, 2026, 9, null) ?? 'can-bang';
      dem.set(bai.nhip.nhan, (dem.get(bai.nhip.nhan) ?? 0) + 1);
      if (bai.nhip.nhan !== NHAN[huong]) lech ||= `${ten} ${cap}: ${bai.nhip.nhan} mà lớp hạn là ${huong}`;
      for (const lv of bai.linhVuc.filter((x) => x.cung)) {
        const rieng = huongCuaQuang(laSo, cap, 2026, 9, lv.cung) ?? 'can-bang';
        if (lv.chieu.endsWith('-ro') && /từ từ|xáo trộn nhiều|thay đổi nhiều nhất/.test(lv.cau)) caiNhau ||= `${ten} ${cap}: ${lv.cau}`;
        if (lv.chieu !== rieng) lechLinhVuc ||= `${ten} ${cap} ${lv.cung}: ${lv.chieu} mà lớp hạn là ${rieng}`;
      }
      // Sao lưu chỉ được kể ở cung đang xét, không kéo từ xung chiếu hay tam hợp về
      if (cap === 'giai-doan' && [...bai.tanDung, ...bai.luuY].some((y) => /Lưu (?!Hà)/.test(y.cau))) luuNgoai ||= ten;
    }
    // Đệm của một giai đoạn chỉ theo khoảng tuổi, nên chiều không được đổi giữa các năm trong đại vận
    const dv = laSo.cungs.find((c) => c.daiVan && c.daiVan.tuTuoi >= 23 && c.daiVan.tuTuoi < 33)?.daiVan;
    if (dv) {
      const cac = [0, 4, 9].map((k) => JSON.stringify(luanHanTheoLop(laSo, 'giai-doan', laSo.thongTin.amLich.nam + dv.tuTuoi - 1 + k, 1 + k)));
      if (new Set(cac).size > 1) doiTheoNam ||= ten;
    }
  }
  kiem('Nhịp của quãng khớp kết luận lớp hạn (32 lá × 3 cấp)', !lech, lech);
  kiem('Chiều từng lĩnh vực khớp kết luận lớp hạn', !lechLinhVuc, lechLinhVuc);
  kiem('Lĩnh vực đã kết luận rõ thì không nói thêm là ít thay đổi', !caiNhau, caiNhau);
  kiem('Cả bài giai đoạn không đổi giữa các năm trong đại vận', !doiTheoNam, doiTheoNam);
  kiem('Trang giai đoạn không kể sao lưu của một năm', !luuNgoai, luuNgoai);
  // Bài model viết cho mỗi trang phải thấy đúng lớp hạn của trang đó
  const la = lapLaSo({ ngay: 7, thang: 11, nam: 1987, gio: 18, gioiTinh: 'nu' });
  const duKienCua = (cap: 'giai-doan' | 'nam' | 'thang', nam = 2026) => {
    const goc = lapKeHoach({ cauHoi: 'Giai đoạn đang đi qua mở ra điều gì', saoTheoCung: {}, tenCachCuc: [] });
    const keHoach = { ...goc, lopHan: ['ban-menh' as const, ...LOP_THEO_CAP[cap]] };
    return duKienTheoLop(la, keHoach, nam, 9);
  };
  const loaiCua = (cap: 'giai-doan' | 'nam' | 'thang') => new Set<string>(duKienCua(cap).map((d) => d.loai));
  const [gd, mn, th] = [loaiCua('giai-doan'), loaiCua('nam'), loaiCua('thang')];
  kiem(
    'Trang 10 năm có đại vận, không có dữ kiện của một năm',
    gd.has('dai-van') && !['luu-nien', 'nguyet-han', 'luu-tinh', 'luu-tu-hoa'].some((l) => gd.has(l)),
    [...gd]
  );
  const chuGd = duKienCua('giai-doan').map((d) => d.noiDung).join('\n');
  kiem('Trang 10 năm có tứ hoá đại vận và không ghi năm nào', gd.has('tu-hoa-dai-van') && !/năm 20\d\d/i.test(chuGd), chuGd);
  kiem('Dữ kiện trang 10 năm như nhau ở hai năm cùng đại vận', chuGd === duKienCua('giai-doan', 2027).map((d) => d.noiDung).join('\n'));
  kiem('Trang năm có đại vận, tiểu hạn và lưu tứ hoá', ['dai-van', 'luu-nien', 'luu-tu-hoa', 'luu-tinh'].every((l) => mn.has(l)), [...mn]);
  kiem('Trang tháng có nguyệt hạn', th.has('nguyet-han'), [...th]);
  kiem('Đủ bốn nhịp cùng xuất hiện', dem.size === 4, [...dem].map(([k, v]) => `${k} ${v}`).join(', '));
  console.log('   ', [...dem].map(([k, v]) => `${k} ${v}`).join(', '));
}

console.log('\n== HAI LÁ SỐ KHÁC NHAU PHẢI KHÁC BỘ KHUNG CÂU ==\n');
{
  const a = mucPhang(luanGiaiSau(lapLaSo({ ngay: 12, thang: 5, nam: 1990, gio: 10, gioiTinh: 'nam' }), 2026, 'vi'));
  const b = mucPhang(luanGiaiSau(lapLaSo({ ngay: 3, thang: 11, nam: 1985, gio: 21, gioiTinh: 'nu' }), 2026, 'vi'));
  // So phần MỞ ĐẦU của câu kết luận, chỗ khuôn lộ ra rõ nhất
  const mo = (ds: typeof a) => ds.map((k) => (k.ketLuan ?? '').slice(0, 14));
  const giongNhau = mo(a).filter((x, i) => x === mo(b)[i]).length;
  kiem(
    `Không phải mọi khối đều mở giống nhau giữa hai lá số (${giongNhau}/${a.length} trùng)`,
    giongNhau < a.length,
    { a: mo(a).slice(0, 3), b: mo(b).slice(0, 3) }
  );
}

console.log('\n== CÙNG MỘT LÁ SỐ ĐỌC LẠI PHẢI RA ĐÚNG BÀI CŨ ==\n');
{
  const x = lapLaSo({ ngay: 12, thang: 5, nam: 1990, gio: 10, gioiTinh: 'nam' });
  const lan1 = JSON.stringify(mucPhang(luanGiaiSau(x, 2026, 'vi')));
  const lan2 = JSON.stringify(mucPhang(luanGiaiSau(x, 2026, 'vi')));
  kiem('Hai lần chạy cho kết quả giống hệt', lan1 === lan2);
}

console.log('\n== CỔNG NGÔN NGỮ KHÔNG ĐƯỢC BẮT NHẦM ==\n');
{
  /*
   * CHUẨN KHÔNG ĐƯỢC KÊ ĐƠN MỘT CHỮ MÀ CHÍNH NÓ CẤM.
   *
   * Bắt được ngay lần đầu chạy: bảng chữ trừu tượng cấm "xu hướng", trong khi
   * ba dòng phía trên cùng prompt lại dạy model viết "Bạn có xu hướng…". Model
   * nhận hai lệnh ngược nhau trong một lần đọc, và không có cách nào tuân cả
   * hai. Kiểu mâu thuẫn này không gây lỗi ở đâu cả — nó chỉ làm đầu ra tệ đi
   * một cách không giải thích được.
   *
   * Chỉ soi VẾ PHẢI của mũi tên, tức phần chuẩn bảo PHẢI viết thế nào. Chữ cấm
   * nằm trong ví dụ xấu được trích dẫn là chuyện đúng, không phải va chạm.
   */
  const keDon = CHUAN_NGON_NGU_CELES.split('\n')
    .filter((d: string) => d.includes('→') || d.includes(' -> '))
    .map((d: string) => d.split(/→| -> /).slice(1).join(' '));
  const vaCham = CHU_TRUU_TUONG.filter(([c]) =>
    keDon.some((d) => boDau(d).includes(boDau(c)))
  ).map(([c]) => c);
  kiem('Chuẩn ngôn ngữ không kê đơn chữ mà chính nó cấm', vaCham.length === 0, vaCham);

  /*
   * MỌI KHOÁ ĐỆM PHẢI MANG PHIÊN BẢN CHỮ.
   *
   * Quét mã nguồn chứ không chạy thử, vì thứ cần chặn là một dòng ai đó viết
   * SAU NÀY. Đếm được lúc thêm phép kiểm này: chỉ 2 trên 7 bề mặt có phiên bản
   * prompt trong khoá, nên tám lần bump phiên bản trong một phiên làm việc
   * không tới được người dùng nào đang có đệm.
   *
   * Hỏng kiểu này im lặng tuyệt đối: đệm trả về bài cũ, và bài cũ vẫn là một
   * bài hợp lệ. Không có lỗi nào để thấy.
   */
  /*
   * MỌI SAO TRONG TỪ ĐIỂN PHẢI CÓ NÉT ĐỜI SỐNG.
   *
   * Engine bỏ qua sao không có nét — luật đúng, vì đưa một cái tên không giải
   * nghĩa được vào prompt là mở đường cho model tự nghĩ nghĩa. Nhưng hệ quả
   * không ai thấy: sao CÓ trên lá số mà chưa bao giờ được đọc tới. Trước lần
   * bổ sung này có 48 ngôi như vậy, trong đó cả mười hai sao vòng Thái Tuế —
   * tức là nền của mọi câu luận theo năm đều trống.
   *
   * Không có phép đếm thì chuyện đó im lặng mãi: bài vẫn ra, vẫn đúng ngữ
   * pháp, chỉ là mỏng hơn mức lá số cho phép.
   */
  const CHINH_TINH_TEN = new Set([
    'Tử Vi', 'Thiên Cơ', 'Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Liêm Trinh', 'Thiên Phủ',
    'Thái Âm', 'Tham Lang', 'Cự Môn', 'Thiên Tướng', 'Thiên Lương', 'Thất Sát', 'Phá Quân',
  ]);
  const thieuNet = TU_DIEN_THUC_THE.filter(
    (t) =>
      t.loai === 'STAR' && !CHINH_TINH_TEN.has(t.ten) && !KHUON.vi.netPhuTinh[t.ten]
  ).map((t) => t.ten);
  kiem('Mọi phụ tinh đều có nét đời sống (tiếng Việt)', thieuNet.length === 0, thieuNet);

  const thieuNetEn = TU_DIEN_THUC_THE.filter(
    (t) => t.loai === 'STAR' && !CHINH_TINH_TEN.has(t.ten) && !KHUON.en.netPhuTinh[t.ten]
  ).map((t) => t.ten);
  kiem('Mọi phụ tinh đều có nét đời sống (tiếng Anh)', thieuNetEn.length === 0, thieuNetEn);

  const netXau = Object.entries(KHUON.vi.netPhuTinh)
    .filter(([, v]) => demChuTruuTuong(v).length)
    .map(([k]) => k);
  kiem('Nét phụ tinh không dùng chữ trừu tượng', netXau.length === 0, netXau);

  /*
   * THANG KHOẢNG CÁCH SÁU BẬC.
   *
   * Quét mã nguồn vì thứ cần chặn là một dòng ai đó viết sau này. Mã từng có
   * 20 giá trị rời nhau, và không có phép đếm nào thì nó cứ thế dài ra: mỗi
   * màn mới thêm một con số, không ai thấy gì sai vì từng chỗ đều hợp lý.
   *
   * Mệnh bàn (components/laso) miễn trừ — sơ đồ hình học, xem ghi chú trong
   * globals.css.
   */
  const BAC = new Set([4, 8, 12, 16, 24, 32]);
  const ngoaiThang: string[] = [];
  const quet = (thuMuc: string) => {
    for (const f of readdirSync(thuMuc, { recursive: true, encoding: 'utf-8' })) {
      // Windows trả về dấu gạch ngược; dựng ký tự bằng mã để khỏi vướng thoát chuỗi
      const duong = `${thuMuc}/${String(f).split(String.fromCharCode(92)).join('/')}`;
      if (duong.includes('components/laso/')) continue;
      if (!/\.tsx?$/.test(duong)) continue;
      let ma: string;
      try {
        ma = readFileSync(duong, 'utf-8');
      } catch {
        continue; // thư mục
      }
      for (const m of ma.matchAll(/\bgap(?:-x|-y)?-\[(\d+)px\]/g)) {
        if (!BAC.has(Number(m[1]))) ngoaiThang.push(`${duong}: ${m[0]}`);
      }
    }
  };
  quet('app');
  quet('components');
  kiem(
    'Mọi khoảng cách nằm trong thang sáu bậc',
    ngoaiThang.length === 0,
    [...new Set(ngoaiThang)].slice(0, 6).join(' | ')
  );

  const thieuPhienBan: string[] = [];
  for (const f of readdirSync('app/api', { recursive: true, encoding: 'utf-8' })) {
    if (!String(f).endsWith('route.ts')) continue;
    const ma = readFileSync(`app/api/${f}`, 'utf-8');
    for (const d of ma.split('\n')) {
      if (!/khoaKy\s*[:=]/.test(d)) continue;
      if (d.includes('kyCoPhienBan') || d.includes('khoaBangLinhVuc')) continue;
      if (/khoaKy,\s*$/.test(d.trim())) continue; // chỉ truyền biến đã dựng ở trên
      /*
       * Ngoại lệ CÓ CHỦ Ý: luận giải lá số v3 (tổng quan + chuyên sâu) sinh MỘT
       * lần cho mỗi lá số + năm + nhóm, không sinh lại khi sửa prompt (chủ dự án
       * chốt 24/09/2026). Làm mới toàn bộ thì tăng THE_HE_DEM trong route.
       */
      if (d.includes('THE_HE_DEM')) continue;
      thieuPhienBan.push(`${f}: ${d.trim().slice(0, 70)}`);
    }
  }
  kiem('Mọi khoá đệm đi qua hàm gắn phiên bản chữ', thieuPhienBan.length === 0, thieuPhienBan);

  const khongBat = (van: string, vi: string) => {
    const kq = soatNgonNgu(van, [van]);
    kiem(vi, kq.dat && kq.loi.length === 0, kq.loi.map((l) => l.ma));
  };
  khongBat(
    'Đây là xu hướng của giai đoạn, không phải một sự việc chắc chắn sẽ xảy ra.',
    'Câu miễn trừ có phủ định thì không bị coi là phán quyết'
  );
  /*
   * Câu mẫu cố ý KHÔNG chứa tên cung.
   *
   * Bản đầu viết "Thiên Cơ tại cung Quan Lộc…", và luật 'lo-ten-cung' thêm sau
   * bắt đúng nó. Luật bắt đúng — chính câu mẫu mới là câu vi phạm, vì chuẩn
   * ngôn ngữ cấm tên cung ở mọi dạng. Sửa câu mẫu, không nới luật.
   */
  khongBat(
    'Thiên Cơ đóng ở phần công việc cho thấy nhịp làm việc linh hoạt.',
    'Tên sao Thiên Cơ không bị coi là từ huyền bí'
  );
  // Và chính luật ấy phải bắt được khi tên cung lọt ra thật
  kiem(
    'Tên cung lọt ra mặt trước thì bị cảnh báo',
    soatNgonNgu('Nhịp làm việc của bạn đọc từ cung Quan Lộc.', ['x']).loi.some(
      (l) => l.ma === 'lo-ten-cung'
    )
  );
  khongBat(
    'Cách làm đó không hợp lý với nhịp hiện tại của bạn.',
    '"không hợp lý" không bị coi là phán quyết "không hợp"'
  );

  const coBat = (van: string, ma: string, vi: string) => {
    const kq = soatNgonNgu(van, [van]);
    kiem(vi, kq.loi.some((l) => l.ma === ma), kq.loi.map((l) => l.ma));
  };
  coBat('Hai người chắc chắn sẽ không hợp nhau.', 'phan-quyet', 'Vẫn bắt được phán quyết thật');
  coBat('Theo tài liệu Tử Vi Đẩu Số, sao này chủ về tiền bạc.', 'lo-nguon-rag', 'Vẫn bắt được rò rỉ nguồn');
  coBat('Bạn là người sâu sắc, nhạy cảm, mạnh mẽ.', 'tinh-tu-barnum', 'Vẫn bắt được tính từ chung chung');
}

/*
 * BA NHÓM LUẬT — chuẩn bị cho A5 (KIEN-TRUC-LUAN-GIAI.md mục 7.2).
 *
 * Chia khối là để CẮT ĐƯỢC VÀ ĐO ĐƯỢC, không phải để đổi prompt. Bốn phép kiểm
 * dưới đây giữ đúng ranh giới ấy: ghép lại phải bằng đúng bản đang chạy, bỏ
 * nhóm thì phải ngắn đi thật, và mỗi khối xếp vào nhóm "code đã cưỡng chế"
 * phải nói được code nào đang cưỡng chế nó — bằng không nhóm ấy chỉ là một
 * cái nhãn dán cho tiện tay, và nhát cắt dựa trên nó sẽ bỏ mất một luật không
 * ai đỡ.
 */
console.log('\n== BA NHÓM LUẬT (A5) ==\n');
kiem('Bản mặc định đúng bằng mọi khối ghép lại', dungChuanNgonNgu() === CHUAN_NGON_NGU_CELES);
kiem(
  'Mọi khối có tên riêng',
  new Set(KHOI_CHUAN.map((k) => k.ten)).size === KHOI_CHUAN.length,
  KHOI_CHUAN.length
);
kiem(
  'Khối nhóm code-cưỡng-chế phải chỉ ra code nào ép',
  KHOI_CHUAN.filter((k) => k.nhom === 'ma-cuong-che').every((k) => Boolean(k.coSo)),
  KHOI_CHUAN.filter((k) => k.nhom === 'ma-cuong-che' && !k.coSo).map((k) => k.ten)
);
kiem(
  'Bỏ một nhóm thì prompt ngắn đi thật',
  dungChuanNgonNgu(['ma-cuong-che']).length < CHUAN_NGON_NGU_CELES.length &&
    dungChuanNgonNgu(['mau-day-duoc']).length < CHUAN_NGON_NGU_CELES.length
);
console.log(
  `  Cỡ từng nhóm (ký tự): ${(['ma-cuong-che', 'mau-day-duoc', 'phai-giu'] as const)
    .map(
      (n) => `${n} ${KHOI_CHUAN.filter((k) => k.nhom === n).reduce((t, k) => t + k.van.length, 0)}`
    )
    .join(' · ')}`
);

console.log('\n== BỘ QUY TẮC LUẬN GIẢI CHUNG (24/09/2026) ==\n');
{
  /*
   * Mọi bề mặt dùng chung bộ quy tắc của phần lá số. Ba chỗ bộ cũ từng dạy
   * ngược nó — cắt mọi câu "bạn nên", cấm chữ bài mẫu của chủ dự án dùng, chặn
   * lời khuyên có điều kiện như phán quyết — mỗi chỗ một phép kiểm, để lần sau
   * không ai vô tình đảo lại.
   */
  kiem(
    'Khối đầu của chuẩn là bộ quy tắc luận giải chung',
    KHOI_CHUAN[0].ten === 'quy-tac-luan-giai-chung' && CHUAN_NGON_NGU_CELES.includes('QUY TẮC VIẾT')
  );
  const chan = (s: string) => soatNgonNgu(s, [s]).loi.filter((l) => l.mucDo === 'chan').map((l) => l.ma);
  kiem(
    'Lời khuyên có điều kiện không bị chặn như phán quyết',
    !chan('Nếu họ chỉ hứa về một cơ hội chưa được phê duyệt, chưa nên nghỉ việc hiện tại.').includes('phan-quyet')
  );
  kiem('Phán quyết trần vẫn bị chặn', chan('Năm nay bạn nên nghỉ việc.').includes('phan-quyet'));
  kiem('Lời hứa có điều kiện vẫn bị chặn', chan('Nếu chuyển bây giờ thì chắc chắn sẽ thành công.').includes('phan-quyet'));
  kiem('Chữ ngôn ngữ khác chen giữa câu bị chặn', chan('Khi cách làm cũ აღარ còn thuyết phục, bạn đổi hướng.').includes('ky-tu-la'));
  kiem('Dấu câu, số, gạch nối không bị bắt là chữ lạ', !chan('Bạn nghĩ nhanh — “đúng” 25–34 tuổi; 100% ổn…').includes('ky-tu-la'));
  const rong = ['Bạn nên cố gắng cân bằng hơn.', 'Cần thận trọng khi ra quyết định.', 'Đừng để áp lực ảnh hưởng tới bạn.'];
  const rieng = ['Vì vậy bạn nên để việc lớn qua một đêm rồi mới chốt.', 'Hôm nay, hãy chọn một việc cần làm lâu dài và nhờ đúng người cùng gánh.'];
  kiem('Lời khuyên rỗng bị bắt', rong.every((s) => CAU_RA_LENH.test(s)), rong.filter((s) => !CAU_RA_LENH.test(s)));
  kiem('Lời khuyên đi ra từ phần luận được giữ', rieng.every((s) => !CAU_RA_LENH.test(s)), rieng.filter((s) => CAU_RA_LENH.test(s)));
  const chuMau = ['tích lũy', 'nền tảng', 'trật tự', 'bản chất', 'biểu hiện'];
  kiem(
    'Không cấm chữ mà bài mẫu của chủ dự án dùng',
    chuMau.every((c) => !CHU_TRUU_TUONG.some(([x]) => x === c)),
    chuMau.filter((c) => CHU_TRUU_TUONG.some(([x]) => x === c))
  );
}

{
  /*
   * CELES-11 (22/10/2026): luật chung số 4 / luật V3 số 6 thôi ép "cân cả hai mặt". Bài được khép bằng
   * điểm cần lưu ý HOẶC câu khép ý; có nêu mặt nào thì mặt ấy phải có căn cứ. Đổi luật mà còn sót một
   * dòng ép "phải có lưu ý" thì model vẫn nghe dòng còn sót — nên kiểm cả khung V3 lẫn chuẩn chung.
   */
  const khung = SYSTEM_V3_KHUNG.join('\n');
  const epLuuY = [/Cân cả hai mặt/i, /Kết bằng một điểm cần lưu ý(?! hoặc)/, /rồi một điểm cần lưu ý(?! hoặc)/];
  kiem('Khung V3 không còn dòng buộc phải có điểm cần lưu ý', epLuuY.every((r) => !r.test(khung)), epLuuY.filter((r) => r.test(khung)).map(String));
  kiem('Chuẩn chung không còn "Cân cả hai mặt"', !/Cân cả hai mặt/i.test(CHUAN_NGON_NGU_CELES));
  kiem('Luật căn cứ hai mặt vẫn còn (có nêu thì phải có căn cứ)', /nếu được nêu, đều phải có căn cứ/.test(khung) && /nếu được nêu, đều phải có căn cứ/.test(CHUAN_NGON_NGU_CELES));
}

console.log(sai === 0 ? '\nTẤT CẢ ĐỀU ĐÚNG\n' : `\n${sai} KIỂM TRA SAI\n`);
process.exit(sai === 0 ? 0 : 1);
