/**
 * Kho chuyện sao và hoá phải đủ, nói ra miệng được và đúng dòng sách (CELES-120).
 * Model nhỏ chép lại chữ mình đưa vào, nên chữ nhãn nằm trong kho là chữ nhãn trong câu trả lời.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { TU_HOA } from '../lib/tuvi/constants';
import { THU_TU_HOA } from '../lib/tuvi/tu-hoa-han';
import { KHO, VIEC_LUC_TIM_VIEC, NHOM_CHUYEN, TRA_LOI, TRA_LOI_KHAC, cauTraLoi } from '../lib/tuvi/nghia-sao-hoa';
import { demAmTiet, timNhan } from './cham/loi-celes';

let loi = 0;
const dat = (ten: string, hong: string[]) => {
  if (hong.length) loi++;
  if (hong.length || !process.argv.includes('--gon'))
    console.log(`${hong.length ? 'TRUOT' : 'DAT '} ${ten}${hong.length ? ` (${hong.length}): ${hong.slice(0, 12).join(' | ')}` : ''}`);
};

const canCo = new Set(Object.values(TU_HOA).flatMap((bon) => bon.map((sao, i) => `${THU_TU_HOA[i]}/${sao}`)));
const dangCo = THU_TU_HOA.flatMap((hoa) => Object.keys(KHO[hoa]).map((sao) => `${hoa}/${sao}`));
dat(`đủ ${canCo.size} cặp sao và hoá, không thừa`, [
  ...[...canCo].filter((k) => !dangCo.includes(k)).map((k) => `thiếu ${k}`),
  ...dangCo.filter((k) => !canCo.has(k)).map((k) => `thừa ${k}`),
]);

const coTim = THU_TU_HOA.flatMap((hoa) => Object.keys(VIEC_LUC_TIM_VIEC[hoa]).map((sao) => `${hoa}/${sao}`));
dat('người đang tìm việc cũng đủ từng ấy cặp', [...dangCo.filter((k) => !coTim.includes(k)).map((k) => `thiếu ${k}`), ...coTim.filter((k) => !dangCo.includes(k)).map((k) => `thừa ${k}`)]);

const O = [
  ...THU_TU_HOA.flatMap((hoa) =>
    Object.entries(KHO[hoa]).flatMap(([sao, c]) => NHOM_CHUYEN.map((nhom) => ({ ma: `${sao} ${hoa} ${nhom}`, chu: c?.[nhom] ?? '' }))),
  ),
  ...THU_TU_HOA.flatMap((hoa) => Object.entries(VIEC_LUC_TIM_VIEC[hoa]).map(([sao, chu]) => ({ ma: `tìm việc ${sao} ${hoa}`, chu }))),
  // câu trả lời đầu: bỏ chỗ điền mốc rồi soi như một ô
  ...[TRA_LOI, TRA_LOI_KHAC].flatMap((bang, i) => NHOM_CHUYEN.flatMap((nhom) => Object.entries(bang[nhom]).map(([ma, c]) => ({ ma: `trả lời ${i + 1} ${nhom} ${ma}`, chu: c.replace(/^\{moc\} /, '') })))),
];
const thieuMoc = [TRA_LOI, TRA_LOI_KHAC].flatMap((bang) => NHOM_CHUYEN.flatMap((nhom) => Object.entries(bang[nhom]).filter(([, c]) => !c.startsWith('{moc} ')).map(([ma]) => `${nhom} ${ma}`)));
const haiNam = NHOM_CHUYEN.filter((nhom) => cauTraLoi(nhom, 'xau', 'năm 2027').slice(9) === cauTraLoi(nhom, 'xau', 'năm 2028').slice(9));
dat('hai năm liền nhau không gặp lại cùng một câu', haiNam);
dat('câu trả lời đầu nào cũng mở bằng mốc', thieuMoc);
const loc = (sai: (chu: string) => boolean) => O.filter((o) => sai(o.chu)).map((o) => `${o.ma}: ${o.chu}`);

dat(`đủ ${O.length} ô`, loc((c) => !c.trim()));
dat('không có chữ nhãn của máy', O.flatMap((o) => timNhan(o.chu).map((n) => `${o.ma}: ${JSON.stringify(n)}`)));
dat('chữ đầu viết thường, không chấm cuối', loc((c) => c[0] !== c[0]?.toLowerCase() || /[.!?;,]$/.test(c)));
dat('không có mốc thời gian', loc((c) => /(năm nay|năm ngoái|sang năm|cuối năm|đầu năm|tháng này|tháng sau|cuối tháng|cả năm|cả tháng|tuần này)/i.test(c)));
dat('dài tối đa 30 âm tiết', loc((c) => demAmTiet(c) > 30));
dat('không có gạch ngang dài', loc((c) => /[—–]/.test(c)));
dat('không nói tai nạn, mất người, tù tội, bệnh nặng', loc((c) => /(tai nạn|qua đời|chết|tang |tù(?!ng|y)|phá sản|ung thư|đột quỵ|phẫu thuật|mổ )/i.test(c)));
dat('không tiết lộ tên phái hay thuật ngữ sách', loc((c) => /(đắc địa|hãm|tọa thủ|toạ thủ|hội chiếu|xung chiếu|phi hoá|đào hoa)/i.test(c)));
const dem = new Map<string, string[]>();
for (const o of O) dem.set(o.chu, [...(dem.get(o.chu) ?? []), o.ma]);
dat('không có hai ô trùng nhau', [...dem].filter(([, ma]) => ma.length > 1).map(([c, ma]) => `${ma.join(' = ')}: ${c}`));
const deDau = O.filter((o) => /^dễ /.test(o.chu)).length;
dat(`ít hơn 8% ô mở đầu bằng "dễ" (${deDau})`, deDau / O.length < 0.08 ? [] : [`${deDau}/${O.length}`]);

const kho = process.env.KHO_SACH_TUVI;
const tep = kho ? join(kho, 'Tứ Hoá Phái - Tập 2.md') : '';
if (tep && existsSync(tep)) {
  const dong = readFileSync(tep, 'utf8').split('\n');
  const hong: string[] = [];
  for (const hoa of THU_TU_HOA)
    for (const [sao, c] of Object.entries(KHO[hoa]))
      for (const n of c?.nguon ?? []) if (!dong[n.dong - 1]?.includes(n.chu)) hong.push(`${sao} ${hoa} dòng ${n.dong}: ${n.chu}`);
  dat('nguồn đúng nguyên văn trên dòng sách', hong);
} else console.log('BO QUA đối chiếu dòng sách: máy này không có kho sách');
dat('cặp nào cũng có nguồn', THU_TU_HOA.flatMap((hoa) => Object.entries(KHO[hoa]).filter(([, c]) => !c?.nguon.length).map(([sao]) => `${sao} ${hoa}`)));

console.log(loi ? `\n${loi} bài TRUOT` : '\nTất cả đạt');
process.exit(loi ? 1 : 0);
