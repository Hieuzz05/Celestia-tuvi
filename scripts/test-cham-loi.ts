/**
 * Máy chấm lời Celes phải khớp với nhãn của chủ dự án (CELES-120).
 * Câu chủ dự án viết hay duyệt mà bị bắt = máy chấm sai. Câu bị chê vì chữ nhãn mà lọt = máy chấm sót.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { timNhan, tachCau } from './cham/loi-celes';

interface Cau {
  cau: string;
  nhan: 'dat' | 'truot';
  lyDo?: string;
}
const { cau: BANG } = JSON.parse(readFileSync(join(__dirname, 'cham', 'ngan-hang-cau.json'), 'utf8')) as { cau: Cau[] };

let loi = 0;
const dat = (ten: string, dung: boolean, them = '') => {
  if (!dung) loi++;
  if (!dung || !process.argv.includes('--gon')) console.log(`${dung ? 'DAT ' : 'TRUOT'} ${ten}${dung ? '' : ` — ${them}`}`);
};

const tot = BANG.filter((c) => c.nhan === 'dat');
const hong = BANG.filter((c) => c.nhan === 'truot');
const cheNham = tot.filter((c) => timNhan(c.cau).length > 0);
dat(`câu đạt không bị bắt nhầm (${tot.length} câu)`, cheNham.length === 0, cheNham.map((c) => `"${c.cau}" ← ${timNhan(c.cau).map((x) => x.ten)}`).join(' | '));

const sot = hong.filter((c) => timNhan(c.cau).length === 0);
// Máy chỉ biết chữ đã gặp; câu hỏng vì cách ghép ý thì để người chấm. Vì vậy đòi 80%, không đòi 100%.
dat(`câu hỏng bị bắt ít nhất 80% (${hong.length - sot.length}/${hong.length})`, (hong.length - sot.length) / hong.length >= 0.8, sot.map((c) => c.cau).join(' | '));

dat('tách câu đúng số câu', tachCau('Có, khá hơn. Bạn nhớ giữ tiền nhé! Còn gì nữa không?').length === 3);

console.log(loi ? `\n${loi} bài TRUOT` : '\nTất cả đạt');
process.exit(loi ? 1 : 0);
