/**
 * Công tắc nhận tiền (CELES-52). Mặc định TẮT: không tạo được đơn, không khoá phần nào chỉ tiền mới mở.
 * Bật thì đường cũ chạy lại nguyên. Webhook không được phụ thuộc công tắc: đơn đã trả vẫn phải mở quyền.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

async function dungDon(): Promise<string> {
  const { POST } = await import('../app/api/support/payments/route');
  try {
    const res = await POST(new Request('http://localhost/api/support/payments', { method: 'POST', body: '{}' }));
    const d = (await res.json()) as { error?: { code?: string } };
    return d.error?.code ?? 'KHONG_LOI';
  } catch {
    // Ngoài máy chủ Next thì bước đọc phiên đăng nhập hỏng: đã đi qua công tắc
    return 'QUA_CONG_TAC';
  }
}

async function main() {
  if (process.argv[2] === '--con') {
    console.log(`MA=${await dungDon()}`);
    return;
  }
  const chay = (giaTri: string) => {
    const kq = spawnSync(process.execPath, [...process.execArgv, 'scripts/test-tat-nhan-tien.ts', '--con'], {
      encoding: 'utf8',
      env: { ...process.env, SUPPORT_NHAN_TIEN: giaTri },
    });
    return /MA=(\S+)/.exec(kq.stdout)?.[1] ?? `HỎNG ${kq.stderr.slice(0, 300)}`;
  };
  assert.equal(chay(''), 'PAYMENT_CLOSED', 'mặc định phải tắt nhận tiền');
  assert.equal(chay('0'), 'PAYMENT_CLOSED');
  const bat = chay('1');
  assert.ok(!bat.startsWith('HỎNG') && bat !== 'PAYMENT_CLOSED', `bật thì phải đi tiếp, ra ${bat}`);

  const doc = (p: string) => readFileSync(p, 'utf8');
  assert.ok(!doc('app/api/webhooks/payos/route.ts').includes('nhanUngHo'), 'webhook không được phụ thuộc công tắc');
  // Mọi nơi mời ủng hộ phải hỏi công tắc trước
  for (const p of [
    'components/SiteNav.tsx',
    'components/support/CongUngHo.tsx',
    'components/support/TrangUngHo.tsx',
    'components/laso/BangLuanGiai.tsx',
    'app/tai-khoan/page.tsx',
    'lib/support/quota-bai-sau.ts',
    'app/api/hop-tuoi/route.ts',
  ]) {
    assert.ok(doc(p).includes('nhanUngHo'), `${p} mời ủng hộ mà không hỏi công tắc`);
  }
  console.log('Công tắc nhận tiền: ĐẠT');
}
void main();
