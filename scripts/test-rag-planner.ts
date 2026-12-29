/**
 * Kiểm chứng planner, từ điển thực thể và validator — chạy: npx tsx scripts/test-rag-planner.ts
 *
 * Không gọi mạng, không cần Supabase: ba lớp này đều là luật thuần, nên phải
 * kiểm được offline. Lớp nào cần mạng mới kiểm được thì lớp đó đã sai chỗ.
 */

import { dungGoiBangChung } from '../lib/rag/bang-chung';
import { chonBoiCanh } from '../lib/rag/boi-canh-la-so';
import { docObjectJson } from '../lib/rag/doc-json';
import { demTenSao, laCauKeSao } from '../lib/rag/sua-chua';
import { chonBoiCanhHoiThoai, gomDieuTuKe, laCauNoiTiep } from '../lib/rag/tiep-noi';
import { kiemDuyet, locYHong } from '../lib/rag/kiem-duyet';
import { lapKeHoach } from '../lib/rag/planner';
import { canTinhNghieng, chipSangNam } from '../lib/rag/tra-loi';
import { canChiCuaNam, namAmHienTai, namAmSapToi } from '../lib/tuvi/bay-gio';
import { cumVietHoa, tachTuKhoa } from '../lib/rag/cum-tu-khoa';
import { chonDaDang, doTrung, mucChacChan, NGUONG_TRUNG } from '../lib/rag/uu-tien-nguon';
import type { DoanUngVien } from '../lib/rag/truy-hoi';
import { boDau, KHONG_QUET_TU_DO, nhanDangThucThe, TEN_SAO_TRONG_TU_DIEN, TU_DIEN_THUC_THE, traThucThe } from '../lib/rag/thuc-the';
import { lapLaSo } from '../lib/tuvi/ansao';

let sai = 0;
function kiem(ten: string, dieuKien: boolean, thucTe?: unknown) {
  if (dieuKien) {
    console.log(`  OK   ${ten}`);
  } else {
    sai += 1;
    console.log(`  SAI  ${ten}${thucTe !== undefined ? ` — thực tế: ${JSON.stringify(thucTe)}` : ''}`);
  }
}

console.log(`\n== TỪ ĐIỂN THỰC THỂ (${TU_DIEN_THUC_THE.length} mục) ==`);
kiem('Hoá Kỵ viết không dấu tra được', traThucThe('hoa ky')?.id === 'TRANSFORMATION.HOA_KY');
kiem('Hoá Kỵ viết có dấu tra được', traThucThe('Hóa Kỵ')?.id === 'TRANSFORMATION.HOA_KY');
kiem('"công danh" ra cung Quan Lộc', traThucThe('công danh')?.id === 'PALACE.QUAN_LOC');
kiem('"lưu niên" ra PERIOD.LUU_NIEN', traThucThe('lưu niên')?.id === 'PERIOD.LUU_NIEN');
kiem('Tử Vi là chính tinh', traThucThe('Tử Vi')?.loai === 'STAR');

{
  const ds = nhanDangThucThe('Năm nay Hóa Kỵ ở cung quan lộc thì sao?');
  const ids = ds.map((t) => t.id);
  kiem('Nhận ra Hoá Kỵ trong câu', ids.includes('TRANSFORMATION.HOA_KY'), ids);
  kiem('Nhận ra Quan Lộc trong câu', ids.includes('PALACE.QUAN_LOC'), ids);
  kiem('Nhận ra mốc năm nay là lưu niên', ids.includes('PERIOD.LUU_NIEN'), ids);
}

// CELES-51: so chữ đã bỏ dấu thì "đã là" thành Đà La, "từ Phu Thê" thành Tử Phù. Gõ có dấu thì phải
// đúng dấu mới là tên; gõ không dấu, hoặc viết như tên (hoa cả cụm, đứng sau "sao" / "cung") vẫn nhận.
{
  const id = (cau: string) => nhanDangThucThe(cau).map((t) => t.id);
  const KHONG: [string, string][] = [
    ['Chuyện này đã là cũ rồi.', 'STAR.DA_LA'],
    ['Đã là người lớn thì tự quyết.', 'STAR.DA_LA'],
    ['Ảnh hưởng đi từ Phu Thê sang.', 'STAR.TU_PHU'],
    ['Từ Phu Thê nhìn sang Quan Lộc.', 'STAR.TU_PHU'],
    ['Mệnh có Tử Phủ đồng cung.', 'STAR.TU_PHU'],
    ['Bạn có thiên phú về ngôn ngữ.', 'STAR.THIEN_PHU'],
    ['Khoản này tiêu hao khá nhiều sức.', 'STAR.TIEU_HAO'],
    ['Bạn vốn thiện lương.', 'STAR.THIEN_LUONG'],
    ['Đó là cái cũ nhất trong nhà.', 'FORMATION.CU_NHAT'],
    ['Phần này dễ vướng ở khâu giấy tờ.', 'MARKER.DE_VUONG'],
    ['Ông ấy từng làm quan.', 'MARKER.LAM_QUAN'],
    ['Đi chơi với bạn thân.', 'PALACE.MENH'],
    ['Điều này cũng quan trọng.', 'PALACE.QUAN_LOC'],
    ['Người yếu thì nên nghỉ.', 'PALACE.PHU_THE'],
  ];
  for (const [cau, khong] of KHONG) kiem(`"${cau}" không ra ${khong}`, !id(cau).includes(khong), id(cau));
  const CO: [string, string][] = [
    ['Ảnh hưởng đi từ Phu Thê sang.', 'PALACE.PHU_THE'],
    ['da la o menh thi sao', 'STAR.DA_LA'],
    ['nam nay hoa ky o dau', 'TRANSFORMATION.HOA_KY'],
    ['Hoá Kỵ năm nay ở đâu?', 'TRANSFORMATION.HOA_KY'],
    ['Hóa Kỵ năm nay ở đâu?', 'TRANSFORMATION.HOA_KY'],
    ['đà la ở mệnh', 'STAR.DA_LA'],
    ['Mệnh có Tả Phù.', 'STAR.TA_PHU'],
    ['Mệnh có Tả Phụ.', 'STAR.TA_PHU'],
    ['Cung có Quan Phù.', 'STAR.QUAN_PHU_THAI_TUE'],
    ['Cung có Quan Phủ.', 'STAR.QUAN_PHU_LOC_TON'],
    // Sách quét sai dấu: viết như tên thì vẫn là tên.
    ['Mệnh có Thái Đương sáng sủa.', 'STAR.THAI_DUONG'],
    ['gặp sao thiên lượng thì đỡ', 'STAR.THIEN_LUONG'],
  ];
  for (const [cau, co] of CO) kiem(`"${cau}" ra ${co}`, id(cau).includes(co), id(cau));
  const thieu = TU_DIEN_THUC_THE.filter((t) => !KHONG_QUET_TU_DO.has(boDau(t.ten)))
    .filter((t) => !nhanDangThucThe(t.ten).some((x) => x.ten === t.ten)).map((t) => t.ten);
  kiem('Mọi tên trong từ điển tự nhận ra chính nó', thieu.length === 0, thieu);
  const thieuBiDanh = TU_DIEN_THUC_THE.flatMap((t) => t.biDanh.map((b) => [b, t.id] as const))
    .filter(([b, i]) => !KHONG_QUET_TU_DO.has(boDau(b)) && !id(b).includes(i)).map(([b]) => b);
  kiem('Mọi cách gọi khác gõ không dấu vẫn nhận ra', thieuBiDanh.length === 0, thieuBiDanh);
}

// Từ điển phải phủ đúng những gì engine an được. Chạy engine trên nhiều can chi
// khác nhau để chạm tới cả Tứ Hóa lẫn các sao chỉ xuất hiện ở một số tuổi.
{
  const saoEngine = new Set<string>();
  for (let nam = 1984; nam <= 1995; nam++)
    for (const gio of [0, 5, 11, 17, 23])
      for (const gioiTinh of ['nam', 'nu'] as const)
        for (const thang of [1, 6, 12])
          for (const ngay of [1, 15, 28]) {
            const ls = lapLaSo({ ngay, thang, nam, gio, gioiTinh });
            for (const c of ls.cungs) {
              for (const sao of c.sao) saoEngine.add(sao.ten);
              if (c.trangSinh) saoEngine.add(c.trangSinh);
            }
          }
  const thieu = [...saoEngine].filter((x) => !TEN_SAO_TRONG_TU_DIEN.has(x));
  kiem(`Từ điển phủ hết ${saoEngine.size} sao engine an được`, thieu.length === 0, thieu);
}

console.log('\n== PLANNER ==');
{
  const k = lapKeHoach({ cauHoi: 'Năm nay tôi có nên đổi việc không?' });
  kiem('Chủ đề sự nghiệp', k.chuDe === 'su-nghiep', k.chuDe);
  kiem('Có Quan Lộc trong cung liên quan', k.cungLienQuan.includes('Quan Lộc'), k.cungLienQuan);
  kiem('Có Thiên Di trong cung liên quan', k.cungLienQuan.includes('Thiên Di'), k.cungLienQuan);
  kiem('Lớp hạn gồm lưu niên', k.lopHan.includes('luu-nien'), k.lopHan);
  kiem('Lớp hạn luôn có bản mệnh', k.lopHan.includes('ban-menh'), k.lopHan);
  kiem('Truy vấn nhắc tên cung', k.truyVan.includes('Quan Lộc'), k.truyVan);
}
{
  const k = lapKeHoach({ cauHoi: 'Chuyện tình cảm của tôi năm sau thế nào?' });
  kiem('Chủ đề tình cảm', k.chuDe === 'tinh-cam', k.chuDe);
  kiem('Cung đầu là Phu Thê', k.cungLienQuan[0] === 'Phu Thê', k.cungLienQuan);
}
{
  const k = lapKeHoach({ cauHoi: 'Sức khỏe tôi có gì đáng lo trong tháng này?' });
  kiem('Chủ đề sức khoẻ', k.chuDe === 'suc-khoe', k.chuDe);
  kiem('Lớp hạn gồm nguyệt hạn', k.lopHan.includes('nguyet-han'), k.lopHan);
}
{
  const k = lapKeHoach({ cauHoi: 'Cung Phu Thê của tôi ra sao?' });
  kiem('Gọi tên cung thì cung đó đứng đầu', k.cungLienQuan[0] === 'Phu Thê', k.cungLienQuan);
  kiem('Được đánh dấu là chắc chắn', k.chacChan);
}
{
  const k = lapKeHoach({ cauHoi: 'Cho tôi biết vài điều về tôi.' });
  kiem('Không tín hiệu thì về tổng quan', k.chuDe === 'tong-quan', k.chuDe);
  kiem('Và đánh dấu là không chắc chắn', !k.chacChan);
}

console.log('\n== PLANNER: QUAN HỆ HIỆN TẠI VÀ "VẬY" (CEL-186 P1) ==');
for (const c of ['chồng tôi có phải Nguyễn Duy Hiếu ko?', 'vợ tôi có phải người tốt không', 'chồng mình có thương mình không', 'vợ mình có giận không']) {
  const k = lapKeHoach({ cauHoi: c });
  kiem(`"${c}" → tinh-cam`, k.chuDe === 'tinh-cam', k.chuDe);
}
kiem(
  '"chồng tôi có phải X ko?" → co-khong',
  lapKeHoach({ cauHoi: 'chồng tôi có phải Nguyễn Duy Hiếu ko?' }).yDinh === 'co-khong'
);
for (const c of ['sao vậy?', 'tại sao vậy?', 'vậy thì sao', 'Vậy năm sau thì thế nào']) {
  const k = lapKeHoach({ cauHoi: c });
  kiem(`"${c}" không thành tai-chinh`, k.chuDe !== 'tai-chinh', k.chuDe);
}
for (const c of ['tôi có nên vay tiền không?', 'năm nay vay ngân hàng mua nhà có ổn không?', 'tôi định vay 500 triệu', 'toi co nen vay tien ko']) {
  const k = lapKeHoach({ cauHoi: c });
  kiem(`"${c}" vẫn là tai-chinh`, k.chuDe === 'tai-chinh', k.chuDe);
}

console.log('\n== BỐI CẢNH LÁ SỐ ==');
const laSo = lapLaSo({ ngay: 12, thang: 5, nam: 1990, gio: 10, gioiTinh: 'nam', hoTen: 'Thử' });
const keHoach = lapKeHoach({ cauHoi: 'Năm nay tôi có nên đổi việc không?' });
const { duKien } = chonBoiCanh({ laSo, keHoach, namXem: 2026, thangXem: 9 });
kiem('Có dữ kiện', duKien.length > 0, duKien.length);
kiem('Mã chạy từ F001', duKien[0]?.id === 'F001', duKien[0]?.id);
kiem('Mã không trùng nhau', new Set(duKien.map((d) => d.id)).size === duKien.length);
kiem(
  'Có dữ kiện cho cung Quan Lộc',
  duKien.some((d) => d.cung === 'Quan Lộc'),
  duKien.map((d) => d.cung)
);
kiem(
  'Có lớp lưu niên',
  duKien.some((d) => d.loai === 'luu-nien'),
  duKien.map((d) => d.loai)
);
console.log(`  (${duKien.length} dữ kiện) ${duKien.map((d) => d.id).join(' ')}`);

console.log('\n== VALIDATOR ==');
const goi = dungGoiBangChung('Năm nay tôi có nên đổi việc không?', keHoach, duKien, []);
const maDauTien = duKien[0].id;
const saoThatSuCo = duKien.find((d) => d.cung === 'Quan Lộc')?.sao?.[0];

{
  const kq = kiemDuyet(
    {
      tomTat: 'Tóm tắt',
      yChinh: [{ tieuDe: 'A', noiDung: 'Một nhận định bình thường.', maDuKien: [maDauTien], maNguon: [] }],
    },
    goi
  );
  kiem('Ý có mã dữ kiện thật thì qua', kq.dat, kq.loi);
}
{
  const kq = kiemDuyet(
    { tomTat: 'x', yChinh: [{ tieuDe: 'B', noiDung: 'Nhận định.', maDuKien: ['F999'], maNguon: [] }] },
    goi
  );
  kiem('Mã dữ kiện bịa bị chặn', !kq.dat && kq.loi.some((l) => l.ma === 'du-kien-khong-ton-tai'), kq.loi);
}
{
  const kq = kiemDuyet(
    { tomTat: 'x', yChinh: [{ tieuDe: 'C', noiDung: 'Nhận định.', maDuKien: [], maNguon: ['E001'] }] },
    goi
  );
  kiem('Mã nguồn bịa bị chặn (gói không có nguồn nào)', !kq.dat && kq.loi.some((l) => l.ma === 'nguon-khong-ton-tai'), kq.loi);
}
{
  const kq = kiemDuyet(
    { tomTat: 'x', yChinh: [{ tieuDe: 'D', noiDung: 'Hãy giữ nhịp sinh hoạt đều đặn.', maDuKien: [], maNguon: [] }] },
    goi
  );
  kiem(
    'Lời khuyên đời thường không mã: chỉ cảnh báo, không chặn',
    kq.dat && kq.loi.some((l) => l.ma === 'khong-can-cu' && l.mucDo === 'canh-bao'),
    kq.loi
  );
}
{
  const kq = kiemDuyet(
    {
      tomTat: 'x',
      yChinh: [{ tieuDe: 'D2', noiDung: 'Tử Vi thủ mệnh nên bạn có uy.', maDuKien: [], maNguon: [] }],
    },
    goi
  );
  kiem(
    'Khẳng định chuyên môn không mã thì bị chặn',
    !kq.dat && kq.loi.some((l) => l.ma === 'khang-dinh-chuyen-mon-khong-can-cu'),
    kq.loi
  );
}
{
  // Bỏ hết ý thì giữ nguyên bài — xem ghi chú trong locYHong
  const traLoi = {
    tomTat: 'x',
    yChinh: [{ tieuDe: 'E0', noiDung: 'Tử Vi thủ mệnh nên bạn có uy.', maDuKien: [], maNguon: [] }],
  };
  const kq = kiemDuyet(traLoi, goi);
  const { traLoi: sau, soYBiBo } = locYHong(traLoi, kq);
  kiem('Khi mọi ý đều hỏng thì không trả về bài rỗng', sau.yChinh.length === 1 && soYBiBo === 0, {
    conLai: sau.yChinh.length,
    soYBiBo,
  });
}
{
  // Chọn một sao chắc chắn KHÔNG có trong dữ kiện để thử phát hiện bịa sao
  const tatCaSao = new Set(duKien.flatMap((d) => d.sao ?? []));
  const saoBia = ['Thiên Riêu', 'Đào Hoa', 'Hồng Loan', 'Thiên Hình'].find((s) => !tatCaSao.has(s));
  if (saoBia) {
    const kq = kiemDuyet(
      {
        tomTat: 'x',
        yChinh: [
          { tieuDe: 'E', noiDung: `${saoBia} đóng ở đây nên phải cẩn thận.`, maDuKien: [maDauTien], maNguon: [] },
        ],
      },
      goi
    );
    kiem(
      `Sao bịa (${saoBia}) bị chặn`,
      !kq.dat && kq.loi.some((l) => l.ma === 'sao-khong-co-trong-du-lieu'),
      kq.loi
    );
  }
}
if (saoThatSuCo) {
  const kq = kiemDuyet(
    {
      tomTat: 'x',
      yChinh: [
        { tieuDe: 'F', noiDung: `${saoThatSuCo} tại Quan Lộc cho thấy điều này.`, maDuKien: [maDauTien], maNguon: [] },
      ],
    },
    goi
  );
  kiem(`Sao có thật (${saoThatSuCo}) không bị chặn`, kq.dat, kq.loi);
  kiem(
    'Nhưng bị cảnh báo vì diễn giải không nguồn',
    kq.loi.some((l) => l.ma === 'dien-giai-khong-nguon'),
    kq.loi
  );
}

// ---- Bộ đọc JSON dùng chung ----
console.log('\n== ĐỌC JSON CỦA MODEL ==\n');
{
  kiem('Object thường đọc được', docObjectJson('{"a":1}')?.a === 1);
  kiem('Có rào code vẫn đọc được', docObjectJson('```json\n{"a":1}\n```')?.a === 1);
  kiem('Có lời dẫn trước sau vẫn đọc được', docObjectJson('Đây:\n{"a":1}\nHết.')?.a === 1);

  // Kiểu hỏng đã gặp thật trên gpt-5.4-mini: đóng object sớm rồi mở object mới
  const dongSom = docObjectJson('{"baDieu":["x"],"cauTruc":{"noiDung":"y"}},{"ghepLai":"z"}');
  kiem('Đóng ngoặc sớm rồi viết tiếp: gộp lại được', dongSom !== null && dongSom.ghepLai === 'z', dongSom);
  kiem('Gộp xong không mất phần đầu', Array.isArray(dongSom?.baDieu), dongSom?.baDieu);

  kiem('Không có object nào thì trả null', docObjectJson('chỉ là chữ') === null);
  kiem('Cắt giữa chừng thì trả null, không đoán bừa', docObjectJson('{"a":1,"b":') === null);
  kiem('Mảng ở ngoài cùng không bị nhận nhầm là object', docObjectJson('[1,2,3]') === null);
}

// ---- Đếm tên sao trong một câu ----
console.log('\n== ĐẾM TÊN SAO ĐỂ BẮT CÂU KÊ SAO ==\n');
{
  const keSao = 'Thể hiện qua Vũ Khúc và Thiên Phủ trong cung Mệnh.';
  const motSao = 'Vũ Khúc ở Mệnh cho cách nhìn thực tế.';
  kiem('Câu không có sao thì đếm 0', demTenSao('Bạn quyết nhanh và ít khi đổi ý.') === 0);
  kiem('Một tên sao đếm 1', demTenSao(motSao) === 1);
  kiem('Hai tên sao đếm 2 và bị coi là kê sao', demTenSao(keSao) === 2 && laCauKeSao(keSao));
  kiem(
    'Nhắc lại cùng một sao không tính thành hai',
    demTenSao('Vũ Khúc ở đây, và cũng chính Vũ Khúc làm nên nét ấy.') === 1
  );
  kiem('Một tên sao KHÔNG bị coi là kê sao', !laCauKeSao(motSao));
}

// ---- Trí nhớ hội thoại (§12.5) ----
console.log('\n== TRÍ NHỚ HỘI THOẠI ==\n');
{
  const ls: { vaiTro: 'nguoi-dung' | 'tro-ly'; noiDung: string }[] = [
    { vaiTro: 'nguoi-dung', noiDung: 'Tôi đang làm kế toán ở một công ty xây dựng.' },
    { vaiTro: 'tro-ly', noiDung: 'Celes đoán rằng bạn đang cân nhắc đổi nghề sang thiết kế.' },
    { vaiTro: 'nguoi-dung', noiDung: 'Nếu tôi nghỉ việc thì sao? Tôi muốn ổn định hơn.' },
  ];

  const tuKe = gomDieuTuKe(ls);
  kiem('Nhặt được điều người dùng tự kể', tuKe.some((d) => d.includes('kế toán')), tuKe);
  kiem(
    'KHÔNG nhặt suy đoán của Celes thành điều người dùng nói',
    !tuKe.some((d) => d.includes('thiết kế')),
    tuKe
  );
  kiem('Bỏ câu giả định, không cất thành sự thật', !tuKe.some((d) => d.includes('nghỉ việc')), tuKe);
  kiem('Vẫn nhặt được mong muốn nói thẳng', tuKe.some((d) => d.includes('ổn định')), tuKe);

  kiem('Câu ngắn sau một câu trả lời là câu nối', laCauNoiTiep('Vì sao vậy?', ls));
  kiem('Đại từ trỏ ngược là câu nối', laCauNoiTiep('Điều đó ảnh hưởng gì tới công việc?', ls));
  kiem(
    'Câu mở chủ đề mới KHÔNG phải câu nối',
    !laCauNoiTiep('Tình duyên của tôi năm nay có gì đáng chú ý không?', ls)
  );
  kiem('Chưa có lượt nào của Celes thì không thể là câu nối', !laCauNoiTiep('Vì sao vậy?', []));

  // Cửa sổ nâng 1 → 3 cặp ngày 27/09/2026 (xem tiep-noi.ts SO_CAP_GIU_KHI_NOI_TIEP) — bài kiểm
  // "quên ngữ cảnh từ lượt thứ ba" cho thấy giữ đúng 1 cặp là không đủ. `ls` chỉ có 3 tin nhắn
  // nên cửa sổ 3 cặp (6 tin nhắn) lấy trọn cả ba, không cắt bớt.
  const bcNoi = chonBoiCanhHoiThoai('Vì sao vậy?', ls);
  kiem('Câu nối thì giữ mạch đang nói', bcNoi.machDangNoi.length === ls.length);
  const bcMoi = chonBoiCanhHoiThoai('Tình duyên của tôi năm nay thế nào?', ls);
  kiem('Câu mở chủ đề mới thì KHÔNG kéo mạch cũ sang', bcMoi.machDangNoi.length === 0);
  kiem('Nhưng vẫn giữ điều người dùng tự kể', bcMoi.dieuTuKe.length > 0);

  /*
   * BUG THẬT (27/09/2026): chủ dự án báo — hỏi câu 1, bấm chip gợi ý của Celes (lượt 2) thì Celes
   * còn nhớ ngữ cảnh; bấm tiếp chip gợi ý thứ hai (lượt 3) thì QUÊN, dù câu trả lời vẫn đúng nghĩa
   * đen. Gốc: (a) nhiều chip hợp lệ là câu hỏi trọn vẹn trên 5 từ, không đại từ trỏ ngược — bị
   * `laCauNoiTiep` xếp nhầm là "chủ đề mới" ngay từ lượt nó được hỏi; (b) cửa sổ cũ chỉ giữ 1 cặp,
   * nên dù được nhận đúng là câu nối, tới lượt 3 thì câu hỏi GỐC ở lượt 1 đã rơi khỏi cửa sổ.
   * Sửa bằng cờ `laTiepTuChip` (client biết chắc — không cần đoán) + cửa sổ rộng hơn (SO_CAP_GIU_KHI_NOI_TIEP).
   */
  const hoi1 = { vaiTro: 'nguoi-dung' as const, noiDung: 'Sự nghiệp của tôi năm nay thế nào?' };
  const dap1 = { vaiTro: 'tro-ly' as const, noiDung: 'Năm nay nghiêng về giữ vị trí hơn là chuyển...' };
  // Chip hợp lệ theo đúng luật goiYTiep (viết như lời người dùng gõ) — KHÔNG khớp dấu hiệu nào của
  // laCauNoiTiep, đây chính là chip đã gây lỗi.
  const chip1 = 'Vậy tôi có nên chuyển việc trong năm nay không?';
  kiem('BUG GỐC (đối chứng): chip hợp lệ vẫn bị đoán nhầm là "chủ đề mới" nếu chỉ xét chữ', !laCauNoiTiep(chip1, [hoi1, dap1]));
  const bcChip1KhongCo = chonBoiCanhHoiThoai(chip1, [hoi1, dap1]);
  kiem('BUG GỐC (đối chứng): không có cờ, chip mất trắng ngữ cảnh dù mới ở lượt 2', bcChip1KhongCo.machDangNoi.length === 0);

  const bcChip1 = chonBoiCanhHoiThoai(chip1, [hoi1, dap1], true);
  kiem('Cờ laTiepTuChip: chip được nhận là câu nối bất kể chữ', bcChip1.noiTiep);
  kiem('Cờ laTiepTuChip: thấy đúng cặp hỏi1/đáp1 ngay trước nó', bcChip1.machDangNoi.length === 2 && bcChip1.machDangNoi[0] === hoi1);

  const dap2 = { vaiTro: 'tro-ly' as const, noiDung: 'Nghiêng về giữ lại hơn, vì tiểu hạn năm nay có Hóa Kỵ...' };
  const chip2 = 'Nếu công ty mới trả lương cao hơn thì có đáng để chuyển không?';
  const lichSuLuot3 = [hoi1, dap1, { vaiTro: 'nguoi-dung' as const, noiDung: chip1 }, dap2];
  const bcChip2 = chonBoiCanhHoiThoai(chip2, lichSuLuot3, true);
  kiem(
    'Lượt 3 (chip2): cửa sổ rộng hơn vẫn thấy CÂU HỎI GỐC ở lượt 1 — không còn "quên ngữ cảnh"',
    bcChip2.machDangNoi.includes(hoi1) && bcChip2.machDangNoi.includes(dap1)
  );
  kiem('Lượt 3 (chip2): vẫn thấy cặp ngay trước nó', bcChip2.machDangNoi.includes(dap2));

  // Kéo dài ghi nhớ (27/09/2026): điều tự kể ở lượt xa vẫn được nhớ, không chỉ vài ba lượt —
  // và trần đồng thời đã nâng 5 → 8.
  const phienDai = [{ vaiTro: 'nguoi-dung' as const, noiDung: 'Tôi đang làm việc ở một công ty phần mềm.' }];
  for (let i = 1; i <= 25; i++) {
    phienDai.push(
      { vaiTro: 'tro-ly' as const, noiDung: `Đáp ${i}...` } as never,
      { vaiTro: 'nguoi-dung' as const, noiDung: `Câu hỏi phụ số ${i}, không có gì đáng nhớ.` }
    );
  }
  kiem('Kéo dài ghi nhớ: nhớ được sự việc kể cách đây 25 lượt (51 tin nhắn)', gomDieuTuKe(phienDai).some((d) => d.includes('phần mềm')));
  const muoiSuViec = Array.from({ length: 10 }, (_, i) => ({
    vaiTro: 'nguoi-dung' as const,
    noiDung: `Lương của tôi hồi thứ ${i} là ${10 + i} triệu một tháng.`,
  }));
  const tamChuyenGanNhat = gomDieuTuKe(muoiSuViec, 8);
  kiem('Kéo dài ghi nhớ: trần đồng thời đã nâng 5 → 8', tamChuyenGanNhat.length === 8);
  kiem('Kéo dài ghi nhớ: vượt trần thì giữ chuyện MỚI NHẤT, không giữ chuyện đầu tiên', !tamChuyenGanNhat.some((d) => d.includes('thứ 0')));
}

console.log('\n== CỤM TỪ KHOÁ ==');
{
  kiem(
    'Cụm viết hoa: tên cách cục',
    cumVietHoa('Linh Xương Đà Vũ là cách gì?').includes('Linh Xương Đà Vũ'),
    cumVietHoa('Linh Xương Đà Vũ là cách gì?')
  );
  kiem(
    'Cụm viết hoa: bỏ chữ "Sao" đầu câu',
    cumVietHoa('Sao Thiên Cơ ở Mệnh nói gì?').includes('Thiên Cơ'),
    cumVietHoa('Sao Thiên Cơ ở Mệnh nói gì?')
  );
  kiem(
    'Dấu câu cắt cụm',
    !cumVietHoa('Thiên Cơ, Thái Âm').some((c) => c.includes(',') || c === 'Thiên Cơ Thái Âm'),
    cumVietHoa('Thiên Cơ, Thái Âm')
  );
  kiem('Gõ toàn chữ thường thì không bịa ra cụm', cumVietHoa('thiên cơ ở mệnh').length === 0);

  const t = tachTuKhoa('Thiên Cơ dị bào Mệnh', ['Thiên Cơ']);
  kiem('Âm tiết đã vào cụm không đứng lẻ nữa', !/thiên|cơ/i.test(t.tuLe), t);
  kiem('Từ lẻ còn lại được giữ', t.tuLe.includes('dị') && t.tuLe.includes('Mệnh'), t);
  kiem('Cụm một âm tiết không tính là cụm', tachTuKhoa('Mệnh', ['Mệnh']).cum.length === 0);
  const tg = tachTuKhoa('Linh Xương Đà Vũ Thiên Cơ', ['Linh Xương Đà Vũ', 'Thiên Cơ'], ['Thiên Cơ']);
  kiem(
    'Cụm người dùng gõ vẫn giữ âm tiết lẻ làm lưới đỡ, tên trong từ điển thì bỏ',
    tg.cum.length === 2 && /Xương/.test(tg.tuLe) && !/Thiên|Cơ/.test(tg.tuLe),
    tg
  );

  const kh = lapKeHoach({ cauHoi: 'Thiên La Địa Võng nằm ở cung nào?' });
  kiem(
    'Planner đưa cụm viết hoa vào cumTuKhoa',
    kh.cumTuKhoa?.includes('Thiên La Địa Võng') ?? false,
    kh.cumTuKhoa
  );
  const khCc = lapKeHoach({ cauHoi: 'công việc của tôi thế nào', tenCachCuc: ['Cơ Nguyệt Đồng Lương'] });
  kiem('Planner đưa tên cách cục vào cumTuKhoa', khCc.cumTuKhoa?.includes('Cơ Nguyệt Đồng Lương') ?? false, khCc.cumTuKhoa);
}

console.log('\n== ĐOẠN TRÙNG GIỮA CÁC TÀI LIỆU ==');
{
  const PHU =
    'Cự Cơ đồng cung tại Mão Dậu, người có tài ăn nói, lý luận sắc bén, anh chị em dị bào, thường cùng mẹ khác cha.';
  const doan = (id: string, doc: string, noiDung: string, muc = 'tham-khao', diem = 0.03): DoanUngVien => ({
    chunkId: id,
    documentId: doc,
    versionId: `v-${doc}`,
    noiDung,
    duongDeMuc: null,
    tieuDe: doc,
    hePhai: 'chung',
    mucTinCay: muc,
    phienBanTaiLieu: '1',
    diemRRF: diem,
    duocChon: false,
  });

  kiem('Cùng câu phú, khác chỗ cắt đoạn → trùng', doTrung(PHU, `Cung Huynh Đệ. ${PHU} Xét thêm Hoá Kỵ.`) >= NGUONG_TRUNG);
  kiem(
    'Chồng lấn 150 ký tự giữa hai đoạn liền nhau → KHÔNG trùng',
    doTrung(
      'Tử Vi là đế tinh, chủ về quyền uy và khả năng lãnh đạo. Gặp Tả Hữu thì được người phò tá, làm việc lớn dễ thành. ' +
        'Gặp Kình Đà thì quyền bị cản, người dưới khó theo. ' +
        PHU.slice(0, 60),
      PHU.slice(0, 60) +
        ' Thái Dương miếu vượng ở Ngọ thì sáng sủa rộng rãi, làm việc công khai, được tiếng tốt. Hãm ở Tý thì vất vả, hay lo cho người khác.'
    ) < NGUONG_TRUNG
  );
  kiem('Đoạn quá ngắn không so được thì không coi là trùng', doTrung('Tử Vi', 'Tử Vi') === 0);

  const ds = [
    doan('a1', 'sach-A', PHU, 'tham-khao', 0.033),
    doan('b1', 'sach-B', `Phú rằng: ${PHU}`, 'tham-khao', 0.032),
    doan('c1', 'sach-C', `${PHU} Nên xét thêm cung Phụ Mẫu.`, 'tham-khao', 0.031),
    doan('d1', 'sach-D', 'Thiên Đồng ở Huynh Đệ thì anh em hoà thuận, ít tranh chấp, hay giúp đỡ nhau.', 'tham-khao', 0.03),
  ];
  const chon = chonDaDang(ds, 6);
  kiem('Ba bản chép chỉ giữ một', chon.filter((u) => u.noiDung.includes('dị bào')).length === 1, chon.map((u) => u.chunkId));
  kiem('Bản giữ lại là bản đứng trước', chon[0].chunkId === 'a1');
  kiem('Bản bị bỏ ghi rõ trùng với ai', ds[1].trungVoi === 'a1' && ds[2].trungVoi === 'a1');
  kiem('Đoạn khác nội dung vẫn vào gói', chon.some((u) => u.chunkId === 'd1'));
  kiem('Kho ít đoạn cũng không lấp bản chép vào', chon.length === 2, chon.length);
  kiem(
    'Đồng thuận giả không còn: ba cuốn chép một câu là MỘT tiếng nói',
    mucChacChan(chon.filter((u) => u.noiDung.includes('dị bào'))) === 'yeu'
  );
}

console.log('\n== PLANNER: TRỤC THỜI GIAN TÁCH KHỎI Ý ĐỊNH (CEL-186 vé A) ==');
{
  const goc = lapKeHoach({ cauHoi: 'sắp tới tôi có người yêu ko? tương lai gần', namXem: 2026 });
  kiem('Ca gốc → tinh-cam', goc.chuDe === 'tinh-cam', goc.chuDe);
  kiem('Ca gốc → co-khong (không còn thoi-diem)', goc.yDinh === 'co-khong', goc.yDinh);
  kiem('Ca gốc → phạm vi gan ("tương lai" trong "tương lai gần" không thành chặng dài)', goc.phamViThoiGian === 'gan', goc.phamViThoiGian);
  kiem('Ca gốc → có lưu niên', goc.lopHan.includes('luu-nien'), goc.lopHan);
  kiem('Ca gốc → không có năm mục tiêu (neo năm đang xem)', goc.namMucTieu === undefined, goc.namMucTieu);
}
const Y_DINH_THOI_GIAN: [string, string][] = [
  ['tôi có người yêu không trong tương lai gần', 'co-khong'],
  ['sắp tới tôi có người yêu ko? tương lai gần', 'co-khong'],
  ['tôi có người yêu nhưng không hạnh phúc, vì sao', 'giai-thich'],
  ['bao giờ tôi có người yêu?', 'thoi-diem'],
  ['tôi có nên đổi việc năm sau không?', 'quyet-dinh'],
  ['tôi không thích công việc hiện tại, phải làm sao', 'mo-ta'],
  ['làm ăn không lãi, vì sao', 'giai-thich'],
  ['anh ấy có yêu tôi không ạ', 'co-khong'],
  ['có hợp không với tôi', 'co-khong'],
  ['năm 2028 tôi có người yêu không?', 'co-khong'],
];
for (const [c, y] of Y_DINH_THOI_GIAN) {
  const k = lapKeHoach({ cauHoi: c });
  kiem(`"${c}" → ${y}`, k.yDinh === y, k.yDinh);
}
const PHAM_VI: [string, string, number | undefined][] = [
  ['năm 2028 tôi có người yêu không?', 'nam', 2028],
  ['năm nay có đổi việc được không', 'nam', 2026],
  ['năm sau tình cảm thế nào', 'nam', 2027],
  ['Sang năm Đinh Mùi thì sao?', 'nam', 2027],
  ['năm ngoái tôi có hạn không', 'nam', 2025],
  ['tôi sinh năm 1990, năm nay có đổi việc được không', 'nam', 2026],
  ['sau này tôi có giàu không?', 'giai-doan', undefined],
  ['những năm tới tôi có giàu không', 'giai-doan', undefined],
  ['tương lai tôi có giàu không', 'giai-doan', undefined],
  // Một quãng nhiều năm không phải sang năm, cũng không phải năm nay
  ['Mười năm tới công việc của tôi ra sao?', 'giai-doan', undefined],
  ['3 năm nữa tôi có mua được nhà không?', 'giai-doan', undefined],
  ['trong 5-10 năm sắp tới tiền bạc thế nào', 'giai-doan', undefined],
  ['trong năm năm tới tôi có giàu không', 'giai-doan', undefined],
  ['muoi nam toi cong viec cua toi ra sao', 'giai-doan', undefined],
  ['may nam toi cong viec the nao', 'giai-doan', undefined],
  ['vài ba năm nữa tôi có con không', 'giai-doan', undefined],
  ['các năm sau công việc thế nào', 'giai-doan', undefined],
  ['Mấy năm nay tôi làm ăn cứ thua lỗ, sao vậy?', 'giai-doan', undefined],
  ['hai năm gần đây sức khoẻ tôi kém hẳn', 'giai-doan', undefined],
  ['Mấy năm nay tôi thua lỗ, năm nay có khá hơn không?', 'nam', 2026],
  ['tháng 10 năm tới tôi có nên cưới không', 'thang', 2027],
  ['từ tháng 3 đến 5 năm sau có nên mở quán không', 'thang', 2027],
  ['sinh con thứ hai năm tới được không', 'nam', 2027],
  ['vận may năm tới của tôi ra sao', 'nam', 2027],
  ['van may nam toi cua toi ra sao', 'nam', 2027],
  ['đầu tư năm tới có lời không', 'nam', 2027],
  ['anh Hai năm nay có cưới được không', 'nam', 2026],
  ['tôi là nam năm nay 30 tuổi, công việc thế nào', 'nam', 2026],
  ['em 25 năm tới có lấy chồng được không', 'nam', 2027],
  ['Việt Nam năm tới kinh tế thế nào', 'nam', 2027],
  ['tương lai gần công việc có khá hơn không?', 'gan', undefined],
  ['vài tháng tới có tiền không', 'gan', undefined],
  // "6 tháng tới" là cả nửa năm, không phải tháng kế tiếp
  ['6 tháng tới công việc ra sao', 'gan', undefined],
  ['trong 3 tháng nữa có nên đổi việc không', 'gan', undefined],
  ['thời gian tới tôi có đổi việc không', 'gan', undefined],
  ['tháng này tiền bạc có ổn không', 'thang', undefined],
  ['tháng 3 năm 2028 có cưới không', 'thang', 2028],
  ['tính cách tôi thế nào', 'khong-ro', undefined],
];
for (const [c, pv, nam] of PHAM_VI) {
  const k = lapKeHoach({ cauHoi: c, namXem: 2026 });
  kiem(`"${c}" → ${pv}${nam ? ` / ${nam}` : ''}`, k.phamViThoiGian === pv && k.namMucTieu === nam, [k.phamViThoiGian, k.namMucTieu]);
}
kiem('Không truyền năm đang xem thì "năm sau" không đoán năm', lapKeHoach({ cauHoi: 'năm sau thế nào' }).namMucTieu === undefined);
kiem('Chặng dài không kéo lưu niên', !lapKeHoach({ cauHoi: 'những năm tới tôi có giàu không' }).lopHan.includes('luu-nien'));
kiem('"vài tháng tới" không kéo nguyệt hạn', !lapKeHoach({ cauHoi: 'vài tháng tới có tiền không' }).lopHan.includes('nguyet-han'));
{
  const lh = lapKeHoach({ cauHoi: 'năm 2028 tôi có người yêu không?' }).lopHan;
  kiem('"năm 2028" có lưu niên + đại vận', lh.includes('luu-nien') && lh.includes('dai-van'), lh);
}
{
  // Bất biến: chặng dài KHÔNG rơi về lưu niên / nguyệt hạn dự phòng — kể cả câu
  // mô tả cố định của bài dài (đổi có chủ đích, lần nghiệm thu vé A thứ hai).
  const lh = lapKeHoach({ cauHoi: 'Tôi là ai? Tính cách, năng lực nổi trội, thế mạnh và điểm cần lưu ý của cả đời' }).lopHan;
  kiem('Bài dài "… của cả đời" không còn lưu niên dự phòng', [...lh].sort().join() === 'ban-menh', lh);
  for (const c of ['sau này công việc của tôi thế nào?', 'về già tôi sống ra sao', 'tương lai tình cảm của tôi thế nào']) {
    const k = lapKeHoach({ cauHoi: c, namXem: 2026, thangXem: 8 });
    kiem(`"${c}" (giai-doan) không có lưu niên / nguyệt hạn`, k.phamViThoiGian === 'giai-doan' && !k.lopHan.includes('luu-nien') && !k.lopHan.includes('nguyet-han'), [k.phamViThoiGian, k.lopHan]);
  }
}

console.log('\n== NĂM SINH KHÔNG PHẢI NĂM ĐƯỢC HỎI (CEL-186 vé A, lần 3) ==');
{
  // Năm sinh lọt làm năm mục tiêu thì engine đọc tiểu hạn ở tuổi âm 1 hoặc âm.
  const NAM: [string, number | undefined, number | undefined][] = [
    // câu, năm xem, năm mục tiêu mong
    ['Tôi 1995, năm nay có cưới không?', 2026, 2026],
    ['sinh ngày 3/5/1995 năm nay có cưới không', 2026, 2026],
    ['bố tôi 1965 năm nay sức khoẻ thế nào', 2026, 2026],
    ['tôi tuổi 1995 năm 2027 có tốt không', 2026, 2027],
    ['tôi 1995 có cưới không', 2026, undefined],
    ['tôi 1995 có cưới không', undefined, undefined],
    ['sinh năm 1990 thì năm 2027 thế nào', 2026, 2027],
    ['2028 tôi có cưới không', 2026, 2028],
    ['đến 2028 tôi có nhà không', 2026, 2028],
    ['năm 2020 tôi gặp chuyện gì', 2026, 2020],
  ];
  for (const [c, nx, mong] of NAM) {
    const k = lapKeHoach({ cauHoi: c, namXem: nx, thangXem: 8 });
    kiem(`"${c}" @${nx ?? '—'} → năm mục tiêu ${mong ?? '—'}`, k.namMucTieu === mong, k.namMucTieu);
  }
}

console.log('\n== THÁNG MỤC TIÊU (CEL-186 vé A, lần 2) ==');
{
  const THANG: [string, number, number, number | undefined, number | undefined][] = [
    // câu, năm xem, tháng xem, tháng mong, năm mong
    ['tháng này tiền bạc có ổn không', 2026, 8, 8, undefined],
    ['tháng tới tình cảm thế nào?', 2026, 8, 9, undefined],
    ['tháng sau có nên ký hợp đồng không', 2026, 8, 9, undefined],
    ['tháng 3 tiền bạc thế nào?', 2026, 8, 3, undefined],
    ['tháng 3 năm 2028 tôi có cưới không?', 2026, 8, 3, 2028],
    ['tháng tới tình cảm thế nào?', 2026, 12, 1, 2027],
    ['vài tháng tới có tiền không', 2026, 8, undefined, undefined],
    ['năm 2028 tôi có người yêu không?', 2026, 8, undefined, 2028],
  ];
  for (const [c, nam, thang, tMong, nMong] of THANG) {
    const k = lapKeHoach({ cauHoi: c, namXem: nam, thangXem: thang });
    kiem(
      `"${c}" @${thang}/${nam} → tháng ${tMong ?? '—'}${nMong ? ` / năm ${nMong}` : ''}`,
      k.thangMucTieu === tMong && k.namMucTieu === nMong,
      [k.thangMucTieu, k.namMucTieu]
    );
  }
  const k = lapKeHoach({ cauHoi: 'tháng 3 tiền bạc thế nào?', namXem: 2026, thangXem: 8 });
  kiem('"tháng 3" → nguyệt hạn, phạm vi thang', k.phamViThoiGian === 'thang' && k.lopHan.includes('nguyet-han'), [k.phamViThoiGian, k.lopHan]);
  kiem('Không truyền tháng đang xem thì "tháng tới" không đoán tháng', lapKeHoach({ cauHoi: 'tháng tới thế nào' }).thangMucTieu === undefined);
}

console.log('\n== HƯỚNG NGHIÊNG THEO MỐC THỜI GIAN, KHÔNG CHỈ THEO Ý ĐỊNH ==');
{
  const cv = lapKeHoach({ cauHoi: 'Công việc của tôi sắp tới thế nào?', namXem: 2026 });
  kiem('Regression: "Công việc của tôi sắp tới thế nào?" → mo-ta + gan', cv.yDinh === 'mo-ta' && cv.phamViThoiGian === 'gan', [cv.yDinh, cv.phamViThoiGian]);
  kiem('Regression: "Công việc của tôi sắp tới thế nào?" VẪN tính hướng nghiêng', canTinhNghieng(cv));
  kiem('… và có lưu niên + đại vận để tính', cv.lopHan.includes('luu-nien') && cv.lopHan.includes('dai-van'), cv.lopHan);
  const BANG: [string, boolean][] = [
    ['Năm nay tình cảm của tôi thế nào?', true],
    ['tháng 3 tiền bạc thế nào?', true],
    ['tính cách tôi thế nào', false],
    ['sau này công việc của tôi thế nào?', false],
    ['bao giờ tôi có người yêu?', true],
    ['Lộc Tồn ở Tài Bạch nghĩa là gì', false],
  ];
  for (const [c, mong] of BANG) {
    const k = lapKeHoach({ cauHoi: c, namXem: 2026, thangXem: 8 });
    kiem(`"${c}" (${k.yDinh} + ${k.phamViThoiGian}) → ${mong ? 'tính' : 'không tính'} hướng nghiêng`, canTinhNghieng(k) === mong);
  }
}

console.log('\n== NĂM ÂM VÀ CHIP "SANG NĂM" (CEL-186 vé A) ==');
kiem('20/01/2027 (trước Tết) vẫn là năm âm 2026', namAmHienTai(new Date('2027-01-20T12:00:00+07:00')) === 2026);
kiem('Can Chi 2026 = Bính Ngọ', canChiCuaNam(2026) === 'Bính Ngọ', canChiCuaNam(2026));
kiem('Can Chi 2027 = Đinh Mùi', canChiCuaNam(2027) === 'Đinh Mùi', canChiCuaNam(2027));
kiem('Giữa năm âm: chưa mời năm sau', namAmSapToi(new Date('2026-06-01T12:00:00+07:00')) === null);
kiem('Tháng 10 âm: mời năm sau', namAmSapToi(new Date('2026-11-20T12:00:00+07:00')) === 2027);
{
  const moc = new Date('2026-11-20T12:00:00+07:00');
  const kh = { phamViThoiGian: 'gan' as const, yDinh: 'co-khong' as const };
  const chip = 'Sang năm Đinh Mùi thì sao?';
  kiem('Thêm chip khi còn chỗ', chipSangNam(['A', 'B'], { keHoach: kh, namHieuLuc: 2026, mucAnToan: 'NORMAL', moc }).at(-1) === chip);
  kiem('Đủ ba chip thì thay chip cuối, vẫn ba', chipSangNam(['A', 'B', 'C'], { keHoach: kh, namHieuLuc: 2026, mucAnToan: 'NORMAL', moc }).join('|') === `A|B|${chip}`);
  kiem('Không mời khi câu chạm an toàn', chipSangNam(['A'], { keHoach: kh, namHieuLuc: 2026, mucAnToan: 'SENSITIVE', moc }).length === 1);
  kiem('Không mời khi lượt đã đọc năm khác', chipSangNam(['A'], { keHoach: kh, namHieuLuc: 2028, mucAnToan: 'NORMAL', moc }).length === 1);
  kiem('Không mời cho câu chặng dài', chipSangNam(['A'], { keHoach: { phamViThoiGian: 'giai-doan', yDinh: 'co-khong' }, namHieuLuc: 2026, mucAnToan: 'NORMAL', moc }).length === 1);
  kiem('Không mời cho câu tra cứu', chipSangNam(['A'], { keHoach: { phamViThoiGian: 'khong-ro', yDinh: 'tra-cuu' }, namHieuLuc: 2026, mucAnToan: 'NORMAL', moc }).length === 1);
  kiem('Chip ≤ 40 ký tự', chip.length <= 40);
  kiem('Bấm chip thì planner đọc đúng năm sau', lapKeHoach({ cauHoi: chip, namXem: 2026 }).namMucTieu === 2027);
}

console.log(sai === 0 ? '\nTẤT CẢ ĐỀU ĐÚNG\n' : `\n${sai} KIỂM TRA SAI\n`);
process.exit(sai === 0 ? 0 : 1);
