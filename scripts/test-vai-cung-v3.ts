/**
 * CELES-122 — mỗi cung trong gói dữ kiện luận sâu chỉ nhận MỘT lệnh, không lệnh nào chống lệnh khác.
 * Bốn lỗi phan-bien và chuyên gia bắt được ngày 01/01/2027, quét trên bộ lá số tổng hợp.
 * Offline: npx tsx scripts/test-vai-cung-v3.ts
 */
import { lapLaSo } from '../lib/tuvi/ansao';
import { CAU_HOI_V3 } from '../lib/rag/v3/khung';
import { diemTungCung, dungDuKien } from '../lib/rag/v3/du-kien';

const NAM = 2027;
const cau = (id: string) => CAU_HOI_V3.find((q) => q.id === id)!;
const loi = new Map<string, string[]>();
const dem = new Map<string, number>();
const kiem = (ten: string, dat: boolean, o: string) => {
  dem.set(ten, (dem.get(ten) ?? 0) + 1);
  if (!dat) loi.set(ten, [...(loi.get(ten) ?? []), o]);
};
const NGUOI = new Set(['Phụ Mẫu', 'Huynh Đệ', 'Phu Thê', 'Tử Tức', 'Nô Bộc']);

for (const nam of [1965, 1978, 1988, 1995, 2003, 2012, 2014]) {
  for (const thang of [2, 7, 11]) {
    for (let gio = 0; gio < 12; gio += 1) {
      const laSo = lapLaSo({ ngay: 3 + gio * 2, thang, nam, gio, gioiTinh: gio % 2 ? 'nu' : 'nam' });
      const o = `${nam}/${thang}/${gio}`;
      const conNho = NAM - nam < 18;
      const than = laSo.thanCuCung;
      const goi = (id: string) => dungDuKien(laSo, cau(id), NAM);

      const tq03 = goi('TQ03');
      const yeu = diemTungCung(laSo)
        .filter((d) => !(conNho && (d.cung === 'Phu Thê' || d.cung === 'Tử Tức')))
        .sort((a, b) => a.diem - b.diem)[0];
      const fYeu = tq03.find((d) => d.cung === yeu.cung && d.noiDung.startsWith('Cung '));
      if (yeu.diem < 0) kiem('TQ03 đọc đủ cung yếu nhất, không cấm dựng ý từ nó', !!fYeu && !fYeu.noiDung.includes('không dựng ý riêng từ cung này'), `${o} ${yeu.cung}`);
      const viSao = tq03.find((d) => d.vaiTro.startsWith('vì sao'))!.noiDung;
      if (conNho) kiem('dưới 18: "vì sao" không nói chuyện vợ chồng, con cái', !/\(cung (?:Phu Thê|Tử Tức)\)/u.test(viSao), o);
      for (const d of tq03.filter((x) => x.noiDung.startsWith('Cung ')))
        for (const m of d.noiDung.matchAll(/(Hỏa Tinh|Linh Tinh|Kình Dương|Đà La|Địa Không|Địa Kiếp) \(ở đây bớt hại/gu))
          kiem('"vì sao" không chê sao mà phần đọc cung nói là bớt hại', !new RegExp(`cung ${d.cung}\\)[^.]*vướng vì[^.;]*${m[1]}`, 'u').test(viSao), `${o} ${d.cung} ${m[1]}`);

      for (const q of CAU_HOI_V3) {
        const dk = dungDuKien(laSo, q, NAM);
        const fCung = dk.filter((d) => d.noiDung.startsWith('Cung '));
        kiem('mỗi cung chỉ một dữ kiện đọc cung', new Set(fCung.map((d) => d.cung)).size === fCung.length, `${o} ${q.id}`);
        const goc = fCung[0]?.cung ?? '';
        const fThan = fCung.find((d) => d.cung === than);
        if (q.loai === 'chuyen-sau' && NGUOI.has(goc) && !q.cung.includes('THAN') && fThan && than !== goc && than !== 'Mệnh' && /^(?:xung|tam)/u.test(fThan.vaiTro))
          kiem('câu hỏi về người thân không kể tính cách người hỏi qua cung Thân', !fThan.noiDung.includes('Nghĩa nền'), `${o} ${q.id}`);
        for (const d of fCung)
          if (d.noiDung.includes('được dựng một ý') && NGUOI.has(d.cung!)) kiem('cung người thân được gọi đích danh có nhãn chủ ngữ', d.noiDung.includes('KHÔNG tả bạn'), `${o} ${q.id} ${d.cung}`);
        const vanNam = dk.find((d) => d.vaiTro === `vận năm ${NAM}`);
        if (vanNam) {
          kiem('vận năm nói nơi có chuyện, không phán tốt xấu', /dễ nổi lên ở: /u.test(vanNam.noiDung) && /chưa nói tốt hay xấu/u.test(vanNam.noiDung), `${o} ${q.id}`);
          if (conNho) kiem('dưới 18: nơi có chuyện trong năm không nêu tình duyên, con cái', !/dễ nổi lên ở: [^.]*(?:tình duyên|con cái)/u.test(vanNam.noiDung), `${o} ${q.id}`);
          const ten = vanNam.noiDung.match(/Lưu niên đại vận ở cung (Mệnh|Phụ Mẫu|Phúc Đức|Điền Trạch|Quan Lộc|Nô Bộc|Thiên Di|Tật Ách|Tài Bạch|Tử Tức|Phu Thê|Huynh Đệ)/u)?.[1] ?? '';
          const f = fCung.find((d) => d.cung === ten);
          if (f && q.van.includes('th') && !(conNho && (ten === 'Phu Thê' || ten === 'Tử Tức')))
            kiem('cung lưu niên đại vận không bị cấm dựng ý ở câu hỏi năm', !f.noiDung.includes('không dựng ý riêng từ cung này') && !f.noiDung.includes('không kể chuyện riêng'), `${o} ${q.id} ${ten}`);
        }
      }
    }
  }
}
for (const [ten, n] of dem) {
  const l = loi.get(ten) ?? [];
  console.log(`${l.length ? '✗' : '✓'} ${ten}: ${n - l.length}/${n}${l.length ? ` — vd ${l.slice(0, 3).join(' | ')}` : ''}`);
}
if (loi.size) process.exit(1);
