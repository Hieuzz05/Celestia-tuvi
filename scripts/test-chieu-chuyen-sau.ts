/**
 * Chuyên sâu và Hành trình phải nói CÙNG một chiều cho cùng một chặng, cùng một năm (01/01/2027).
 * Trước đó Chuyên sâu chấm chặng bằng sao gốc nên nói "chững" ở chặng mà Hành trình nói "thuận rõ".
 */
import assert from 'node:assert/strict';
import { lapLaSo } from '@/lib/tuvi/ansao';
import { dungDuKien } from '@/lib/rag/v3/du-kien';
import { CAU_HOI_V3 } from '@/lib/rag/v3/khung';
import { LOI_CHIEU } from '@/lib/rag/v3/chieu-quang';
import { docNhomQuang, docQuang } from '@/lib/rag/focused/doc-han-cap';

let dat = 0;
const kiem = (dk: unknown, loi: string) => { assert.ok(dk, loi); dat++; };
const cau = (id: string) => CAU_HOI_V3.find((q) => q.id === id)!;
const la = [[12, 4, 1994, 7, 'nu'], [3, 9, 1988, 23, 'nam'], [25, 1, 2001, 11, 'nu'], [17, 6, 1979, 3, 'nam']] as const;

for (const [ngay, thang, nam, gio, gioiTinh] of la) {
  const l = lapLaSo({ ngay, thang, nam, gio, gioiTinh });
  const dong = (id: string, vaiTro: string) => dungDuKien(l, cau(id), 2027, 1, true).find((d) => d.vaiTro.startsWith(vaiTro));
  const cacChang = l.cungs.filter((c) => c.daiVan && c.daiVan.tuTuoi <= 85);
  const namDau = (tu: number) => l.thongTin.amLich.nam + tu - 1;

  // Hỏi cả đời: chiều từng chặng là chiều Hành trình
  const vh = dong('VH01', 'chuỗi đại vận')!;
  for (const c of cacChang) {
    const d = vh.noiDung.split('\n').find((x) => x.startsWith(`${c.daiVan!.tuTuoi}–`))!;
    kiem(d.includes(`Nhìn chung: ${LOI_CHIEU[docQuang(l, 'giai-doan', namDau(c.daiVan!.tuTuoi), 1).huong]}`), `VH01 ${nam} ${c.daiVan!.tuTuoi}: lệch Hành trình`);
  }
  // Hỏi một mặt đời: chiều của đúng mặt ấy
  for (const [id, nhom] of [['SN03', 'viec'], ['TD02', 'tinh'], ['SK02', 'khoe']] as const) {
    const ch = dong(id, 'chuỗi đại vận')!;
    for (const c of cacChang) {
      const d = ch.noiDung.split('\n').find((x) => x.startsWith(`${c.daiVan!.tuTuoi}–`))!;
      kiem(d.includes(`Nhìn chung: ${LOI_CHIEU[docNhomQuang(l, 'giai-doan', namDau(c.daiVan!.tuTuoi), 1, nhom).huong]}`), `${id} ${nam} ${c.daiVan!.tuTuoi}: sai mặt đời`);
    }
  }
  kiem(dong('SN03', 'vận năm 2027')!.noiDung.includes(`Nhìn chung: ${LOI_CHIEU[docNhomQuang(l, 'nam', 2027, 1, 'viec').huong]}`), 'SN03: năm lệch');
  kiem(dong('VH02', 'đại vận đang chạy')!.noiDung.includes(`Nhìn chung: ${LOI_CHIEU[docQuang(l, 'giai-doan', 2027, 1).huong]}`), 'VH02: vận đang chạy lệch');
  // Ô lĩnh vực của Hành trình và phép đọc riêng ở đây là một
  if (2027 - nam > 20) kiem(docNhomQuang(l, 'nam', 2027, 1, 'viec').traLoi === docQuang(l, 'nam', 2027, 1).linhVuc['cong-viec'].traLoi, 'docNhomQuang lệch docQuang');
  for (const q of CAU_HOI_V3) for (const d of dungDuKien(l, q, 2027, 1, true)) {
    const chieu = d.noiDung.match(/Nhìn chung: [^\n]*?\./gu) ?? [];
    // Câu bản chất không nhận chiều của quãng; dòng chiều không được sinh thêm lượt tra sách
    if (q.thoiDiem === 'khong') kiem(!chieu.length, `${q.id}: câu bản chất có chiều hạn`);
    for (const x of chieu) kiem(!/Hóa (?:Lộc|Quyền|Khoa|Kỵ) vào [^(]+ \(/u.test(x) && !/undefined|ở cung [,).]/u.test(x), `${q.id}: ${x}`);
  }
}
console.log(`test-chieu-chuyen-sau: ${dat} muc dat`);
