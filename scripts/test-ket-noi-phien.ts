/** Bài Kết nối còn nguyên khi tải lại trang, và không lọt sang tài khoản khác (CEL-009). */
import { docPhienKetNoi, ghiPhienKetNoi } from '../lib/store/ket-noi-phien';

let hong = 0;
const kiem = (ten: string, dung: boolean) => {
  if (!dung) {
    hong++;
    console.error('HONG', ten);
  }
};
const khoGia = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    so: () => m.size,
    dat: (v: string) => [...m.keys()].forEach((k) => m.set(k, v)),
  };
};
const bai = { a: { gio: 9 }, b: { gio: 15 }, yDinh: 'tinh-cam', cauHoi: '', ketQua: { soSanh: { tieuChi: [] } } };

const k = khoGia();
kiem('chưa có gì thì null', docPhienKetNoi('u1', k) === null);
ghiPhienKetNoi('u1', bai, k);
kiem('đọc lại đủ', JSON.stringify(docPhienKetNoi('u1', k)) === JSON.stringify(bai));
kiem('tài khoản khác không thấy', docPhienKetNoi('u2', k) === null);
kiem('và bài cũ bị xoá', k.so() === 0);
ghiPhienKetNoi('u1', bai, k);
k.dat('{hỏng');
kiem('dữ liệu hỏng thì null', docPhienKetNoi('u1', k) === null);
kiem('không có kho thì null', docPhienKetNoi('u1', null) === null);
ghiPhienKetNoi('u1', bai, {
  ...k,
  setItem: () => {
    throw new Error('đầy');
  },
});
if (hong) process.exit(1);
console.log('ĐẠT: bài Kết nối giữ được khi tải lại, đúng tài khoản');
