/**
 * CELES-120: trang Hành trình nói cùng một điều với chat, và nói bằng lời thường.
 *
 * Lỗi mà bài này canh: trang ghi năm nay thuận trong khi chat nói khó; bài mở ra kể sao gốc của cung để
 * giải thích một kết luận đến từ hạn; chữ khuôn kiểu "năm nay yên", "nhịp thuận" lọt ra màn hình hay vào đề.
 * Offline, model là đồ giả.
 */
import { lapLaSo } from '../lib/tuvi/ansao';
import { cacGiaiDoan, cacNam, cacThang } from '../lib/tuvi/hanh-trinh';
import { CUNG_CUA_NHOM } from '../lib/tuvi/nghia-sao-hoa';
import { docCungTheoLop, dungBanLop } from '../lib/tuvi/tu-hoa-lop';
import type { CapLuanHan } from '../lib/tuvi/luan-han';
import { docQuang, type DocChuyen } from '../lib/rag/focused/doc-han-cap';
import { HUONG_CUA_MA } from '../lib/rag/focused/quet-ke';
import { huongCuaQuang, luanHanTheoLop } from '../lib/rag/luan-han-theo-lop';
import { chuMocHanhTrinh } from '../lib/rag/moc-hanh-trinh';
import { docBaiHanhTrinh, dungDeHanhTrinh, KHOA, loiGoiHanhTrinh, MAU, sinhNhipHanhTrinh } from '../lib/rag/viet-hanh-trinh';
import { timNhan } from './cham/loi-celes';

let so = 0;
let hong = 0;
function kiem(ten: string, dung: boolean, them = '') {
  so += 1;
  if (dung) return;
  hong += 1;
  if (hong <= 25) console.log(`✗ ${ten}${them ? `: ${them}` : ''}`);
}
function sach(ten: string, chu: string) {
  const n = timNhan(chu);
  kiem(`${ten}: không nhãn`, !n.length, JSON.stringify(n).slice(0, 200));
  kiem(`${ten}: không gạch dài, không chữ trống`, !/[—–]|undefined|null|\{\w+\}|NaN|\[object/.test(chu), chu.slice(0, 120));
}
/** Bài mà một model chép đúng đề sẽ trả về */
function baiDung(de: ReturnType<typeof dungDeHanhTrinh>) {
  const doan = (d: DocChuyen) => [d.traLoi, ...d.chuyen.map((c) => c.cau)].join(' ');
  const o = (d: DocChuyen) => ({ tieuDe: 'Chuyện đáng nói', noiDung: `${doan(d)} Mình nói vậy để bạn liệu trước.` });
  return {
    [KHOA.dangMo]: o(de.dangMo),
    [KHOA.dangCang]: o(de.dangCang),
    [KHOA.canCho]: o(de.canCho),
    ghepLai: 'Chuyện nào tốt thì cứ làm, chuyện nào khó thì tính kỹ trước đã.',
    linhVuc: Object.fromEntries(de.linhVuc.map((l) => [l.id, `${doan(l.doc)} Mình nói vậy để bạn liệu trước.`])),
  };
}

async function chay() {
  for (const m of MAU) sach('bài mẫu', JSON.stringify(m.bai));

  const NAM = [2024, 2026, 2027];
  let treEm = 0;
  for (let i = 0; i < 60; i += 1) {
    const namSinh = 1960 + ((i * 11) % 45);
    const laSo = lapLaSo({ ngay: 1 + ((i * 7) % 28), thang: 1 + ((i * 5) % 12), nam: namSinh, gio: (i * 5) % 24, gioiTinh: i % 2 ? 'nam' : 'nu' });
    const nam = NAM[i % 3];
    const thang = 1 + (i % 12);

    const moc = [...cacGiaiDoan(laSo, nam, 'vi'), ...cacNam(laSo, nam, nam, 'vi'), ...cacThang(laSo, nam, null, 'vi')];
    const chu = chuMocHanhTrinh(laSo, moc, nam);
    for (const m of moc) {
      kiem(`mốc ${m.id} có chữ`, (chu[m.id] ?? '').length > 15);
      sach(`mốc ${m.id}`, `${chu[m.id]}\n${m.chuDe}`);
    }
    for (const m of moc.filter((x) => x.loai === 'giai-doan' && Number(x.id.split('-').pop()) < 12)) {
      treEm += 1;
      const q = docQuang(laSo, 'giai-doan', namSinh + Number(m.id.split('-').pop()), 1);
      const ds = [q.tot, q.xau, q.dau, ...Object.values(q.linhVuc)].flatMap((d) => (d ? [d.nhom] : []));
      kiem('vận tuổi nhỏ không nói việc làm, tiền, vợ chồng', !ds.some((n) => ['viec', 'tien', 'tinh', 'nha', 'di'].includes(n)), ds.join(','));
    }

    for (const cap of ['giai-doan', 'nam', 'thang'] as CapLuanHan[]) {
      const ten = `lá ${i} ${cap}`;
      const q = docQuang(laSo, cap, nam, thang);
      const bai = luanHanTheoLop(laSo, cap, nam, thang);
      sach(ten, JSON.stringify({ ...bai, canCu: null, phuongPhap: null }).replace(/"(canCu|phuongPhap)":null,?/g, ''));

      // Cùng phép đọc với chat, cho cả quãng lẫn từng lĩnh vực
      const b = dungBanLop(laSo, nam, cap === 'thang' ? thang : undefined);
      kiem(`${ten}: chiều cả quãng`, huongCuaQuang(laSo, cap, nam, thang, null) === q.huong);
      for (const lv of bai.linhVuc) {
        const nhom = q.linhVuc[lv.id].nhom;
        const ma = docCungTheoLop(b, cap === 'giai-doan' ? 'dai-van' : cap, CUNG_CUA_NHOM[nhom]).ma;
        kiem(`${ten} ${lv.id}: chiều khớp chat`, lv.chieu === HUONG_CUA_MA[ma]);
      }
      // Căn cứ phải là hoá có thật trên bàn, không phải sao gốc của cung
      for (const y of [...bai.tanDung, ...bai.luuY]) kiem(`${ten}: căn cứ là hoá trên bàn`, b.hoa.some((h) => h.sao === y.sao), y.sao);

      const de = dungDeHanhTrinh(q, bai.linhVuc);
      const { user } = loiGoiHanhTrinh(de);
      sach(`${ten} đề`, user);
      const mau = baiDung(de);
      const doc = docBaiHanhTrinh(JSON.stringify(mau), de);
      kiem(`${ten}: nhận bài đúng, đủ ô`, !!doc && Object.keys(doc.linhVuc ?? {}).length === de.linhVuc.length);
      const saoLa = { ...mau, ghepLai: 'Tham Lang mang Hóa Kỵ nằm ngay cung Mệnh nên năm này bạn dễ sa vào chuyện yêu đương.' };
      const coThat = de.veMinh?.sao === 'Tham Lang' || JSON.stringify(de).includes('Tham Lang');
      if (!coThat) kiem(`${ten}: bỏ bài kể sao không có`, docBaiHanhTrinh(JSON.stringify(saoLa), de) === null);
      if (!coThat && de.linhVuc.length) {
        const id = de.linhVuc[0].id;
        const moi = docBaiHanhTrinh(JSON.stringify({ ...mau, linhVuc: { ...mau.linhVuc, [id]: saoLa.ghepLai } }), de);
        kiem(`${ten}: ô sai thì chỉ bỏ ô đó`, !!moi && !moi.linhVuc?.[id] && Object.keys(moi.linhVuc ?? {}).length === de.linhVuc.length - 1);
      }
    }

    // Bài 10 năm đệm chung cho cả vận: bấm năm nào trong vận cũng phải ra một bài
    const dv = laSo.cungs.find((c) => (c.daiVan?.tuTuoi ?? 0) >= 22)?.daiVan;
    if (dv) {
      const namAm = laSo.thongTin.amLich.nam;
      const [dau, cuoi] = [dv.tuTuoi, dv.denTuoi].map((t) => JSON.stringify(docQuang(laSo, 'giai-doan', namAm + t - 1, 1)));
      kiem(`lá ${i}: bài 10 năm không đổi theo năm bấm`, dau === cuoi);
    }
  }
  kiem('có thử vận tuổi nhỏ', treEm >= 40, String(treEm));

  const laSo = lapLaSo({ ngay: 12, thang: 5, nam: 1990, gio: 10, gioiTinh: 'nam' });
  const de = dungDeHanhTrinh(docQuang(laSo, 'nam', 2027, 1));
  const goi = (text: string) => (async () => ({ text, tokensIn: 1, tokensOut: 1, provider: 'thu', model: 'thu' })) as never;
  const vao = { laSo, cap: 'nam' as const, namXem: 2027, thangXem: 1 };
  kiem('model viết đúng thì có bài', !!(await sinhNhipHanhTrinh({ ...vao, goi: goi(JSON.stringify(baiDung(de))) })));
  kiem('model trả chữ thường thì giữ chữ viết sẵn', (await sinhNhipHanhTrinh({ ...vao, goi: goi('Xin lỗi, mình chưa viết được.') })) === null);

  console.log(hong ? `HỎNG ${hong}/${so}` : `ĐẠT ${so}/${so}`);
  process.exit(hong ? 1 : 0);
}
void chay();
