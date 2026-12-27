/**
 * Cắt tài liệu thành đoạn vừa đủ để embedding.
 *
 * Cắt theo ranh giới tự nhiên (đề mục markdown → đoạn văn → câu) thay vì cắt
 * cứng theo số ký tự: tài liệu tử vi hay có cấu trúc "mỗi sao một mục", cắt
 * giữa chừng sẽ làm mất ngữ cảnh của sao đang nói tới.
 *
 * Bất biến (scripts/test-cat-doan.ts canh): không chữ nào của bản gốc biến mất,
 * không mảnh nào vượt trần, không từ nào bị cắt đôi.
 */

const KICH_THUOC_TOI_DA = 1200;
const PHAN_CHONG_LAN = 150;
/** Đoạn ngắn hơn mức này không đứng riêng được: nhập vào đoạn liền kề cùng đề mục */
const DAI_TOI_THIEU = 40;
/** Đề mục dài hơn mức này là văn bị gắn nhầm dấu "#", không ghim lên đầu mọi đoạn */
const DE_MUC_TOI_DA = 160;

const soChu = (s: string) => s.replace(/\s/g, '').length;

/** Đề mục là MỘT DÒNG bắt đầu bằng "#", kể cả khi dính liền đoạn văn không có dòng trống */
function chiaKhoi(text: string): { deMuc: boolean; chu: string }[] {
  const khoi: { deMuc: boolean; chu: string }[] = [];
  let dong: string[] = [];
  const day = () => {
    const t = dong.join('\n').trim();
    if (t) khoi.push({ deMuc: false, chu: t });
    dong = [];
  };
  for (const d of text.split('\n')) {
    const m = d.match(/^ ?#{1,6} (.+)$/);
    if (m && m[1].trim().length <= DE_MUC_TOI_DA) {
      day();
      khoi.push({ deMuc: true, chu: m[1].trim() });
    } else if (!d.trim()) day();
    else dong.push(d);
  }
  day();
  return khoi;
}

/** Cắt ở khoảng trắng gần trần nhất; chỉ cắt giữa chuỗi khi cả đoạn không có khoảng trắng nào */
function catTheoTu(chu: string, tran: number): string[] {
  const manh: string[] = [];
  let con = chu.trim();
  while (con.length > tran) {
    const cho = Math.max(con.lastIndexOf(' ', tran), con.lastIndexOf('\n', tran));
    const vt = cho > 0 ? cho : tran;
    manh.push(con.slice(0, vt).trim());
    con = con.slice(vt).trim();
  }
  if (con) manh.push(con);
  return manh;
}

/** Đuôi mang sang mảnh sau, luôn bắt đầu ở đầu một từ */
function duoi(chu: string): string {
  if (chu.length <= PHAN_CHONG_LAN) return '';
  const d = chu.slice(-PHAN_CHONG_LAN);
  const cho = d.search(/\s/);
  return cho < 0 ? '' : d.slice(cho).trim();
}

/** Cắt một khối quá dài thành nhiều mảnh, có phần chồng lấn để không đứt mạch */
function catKhoiDai(khoi: string, tran: number): string[] {
  // Tách sau dấu kết câu; giữ lại dấu để đoạn đọc được trọn vẹn
  const cau = khoi.split(/(?<=[.!?…])\s+/).filter(Boolean).flatMap((c) => catTheoTu(c, tran));
  const manh: string[] = [];
  let hienTai = '';
  for (const c of cau) {
    if (hienTai && hienTai.length + c.length + 1 > tran) {
      manh.push(hienTai);
      const noi = duoi(hienTai);
      hienTai = noi && noi.length + c.length + 1 <= tran ? `${noi} ${c}` : c;
    } else hienTai += (hienTai ? ' ' : '') + c;
  }
  if (hienTai) manh.push(hienTai);
  return manh;
}

export function catThanhDoan(noiDung: string): string[] {
  const sach = noiDung.replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').trim();
  if (!sach) return [];

  const ketQua: string[] = [];
  let gom = '';
  // Đề mục markdown được ghim vào các đoạn theo sau, để đoạn nào cũng biết nó
  // đang nói về mục gì khi bị tách khỏi tài liệu gốc
  let deMuc = '';
  /** Đề mục chưa có chữ nào bên dưới (Chương ngay trước Tiết), hoặc mẩu quá ngắn: chờ ghép vào đoạn kế */
  let cho = '';
  let daDung = false;

  const tran = () => KICH_THUOC_TOI_DA - (deMuc ? deMuc.length + 1 : 0);
  const them = (t: string) => ketQua.push(deMuc ? `${deMuc}\n${t}` : t);
  const day = () => {
    const t = gom.trim();
    gom = '';
    if (!t) return;
    if (soChu(deMuc + t) < DAI_TOI_THIEU) cho = [cho, deMuc, t].filter(Boolean).join('\n');
    else them(t);
  };

  for (const k of chiaKhoi(sach)) {
    if (k.deMuc) {
      const trong = !gom && deMuc && !daDung;
      day();
      if (trong) cho = [cho, deMuc].filter(Boolean).join('\n');
      deMuc = k.chu;
      daDung = false;
      continue;
    }
    daDung = true;
    const chu = cho ? `${cho}\n${k.chu}` : k.chu;
    cho = '';
    if (gom && gom.length + chu.length + 2 > tran()) day();
    if (chu.length > tran()) {
      day();
      catKhoiDai(chu, tran()).forEach(them);
      continue;
    }
    gom += (gom ? '\n\n' : '') + chu;
  }
  const trong = !gom && deMuc && !daDung;
  day();
  if (trong) cho = [cho, deMuc].filter(Boolean).join('\n');
  // Mẩu cuối tài liệu không còn đoạn kế để ghép: nối vào đoạn cuối nếu vừa, không thì đứng riêng
  if (cho) {
    const cuoi = ketQua.at(-1);
    if (cuoi && cuoi.length + cho.length + 2 <= KICH_THUOC_TOI_DA) ketQua[ketQua.length - 1] = `${cuoi}\n\n${cho}`;
    else ketQua.push(...catTheoTu(cho, KICH_THUOC_TOI_DA));
  }
  return ketQua;
}
