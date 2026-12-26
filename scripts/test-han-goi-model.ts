/**
 * HẠN CỨNG MỖI LẦN GỌI MODEL (`ChatRequest.hanMs`, CELES-74 H4 + CELES-102).
 *
 * Vì sao có bài này: đồng hồ cắt cũ tắt ngay khi có phần đầu phản hồi, nên thân treo thì không ai cắt;
 * và lượt chat không nói được cho tầng gọi biết mình còn bao lâu. Lần gọi cuối chạy quá 60 giây của
 * route thì nền tảng cắt ngang: người dùng mất lượt, không dòng hoàn lượt nào kịp chạy.
 *
 * HTTP giả hoàn toàn, không mạng, không DB. Chạy: npx tsx scripts/test-han-goi-model.ts
 */
process.env.GEMINI_API_KEY = 'key-gemini';
process.env.OPENAI_API_KEY = 'key-openai';
process.env.AI_FALLBACK_ORDER = 'gemini|gemini-2.5-flash,openai|gpt-4o-mini';
delete process.env.AI_GHIM_MODEL;
delete process.env.AI_NHAN;

import { goiModel } from '../lib/ai/providers';
import { goiVoiFallback } from '../lib/ai/fallback';
import { AiRetryableError, type ProviderId } from '../lib/ai/types';

let loi = 0;
const kiem = (dung: boolean, ten: string, chiTiet = '') => {
  console.log(`${dung ? '✓' : '✗'} ${ten}${dung || !chiTiet ? '' : `\n    ${chiTiet}`}`);
  if (!dung) loi++;
};

const THAN: Record<string, unknown> = {
  gemini: { candidates: [{ content: { parts: [{ text: 'chữ gemini' }] } }], usageMetadata: {} },
  openai: { choices: [{ message: { content: 'chữ openai' } }], usage: {} },
  anthropic: { content: [{ type: 'text', text: 'chữ anthropic' }], usage: {} },
};
const nhaNao = (url: string) => (url.includes('googleapis') ? 'gemini' : url.includes('anthropic') ? 'anthropic' : 'openai');

type Kieu = 'tot' | 'khong-phan-dau' | 'than-treo' | 'than-dut' | 'khong-phai-json';
const daGoi: string[] = [];

/** Phản hồi giả nghe theo tín hiệu cắt như `fetch` thật: cắt là hỏng ngay cả bước đang đọc thân */
function dat(kieu: (nha: string) => Kieu) {
  daGoi.length = 0;
  global.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    const nha = nhaNao(String(url));
    daGoi.push(nha);
    const cat = init?.signal;
    const choCat = () =>
      new Promise<never>((_, hong) => cat?.addEventListener('abort', () => hong(new Error('This operation was aborted'))));
    const k = kieu(nha);
    if (k === 'khong-phan-dau') return choCat();
    if (k === 'khong-phai-json') return new Response('<html>cổng đang bảo trì</html>', { status: 200 });
    if (k === 'tot') return new Response(JSON.stringify(THAN[nha]), { status: 200 });
    const dong = new ReadableStream<Uint8Array>({
      start(c) {
        c.enqueue(new TextEncoder().encode('{"choices":['));
        if (k === 'than-dut') c.error(new Error('socket hang up'));
        else cat?.addEventListener('abort', () => c.error(new Error('This operation was aborted')));
      },
    });
    return new Response(dong, { status: 200 });
  }) as typeof fetch;
}

/** Chạy và đo: lỗi gì, mất bao lâu */
async function do1(chay: () => Promise<unknown>) {
  const t = Date.now();
  try {
    return { kq: await chay(), loi: null as unknown, ms: Date.now() - t };
  } catch (e) {
    return { kq: null, loi: e, ms: Date.now() - t };
  }
}

async function chay() {
  const req = { system: 's', user: 'u' };
  const nhaCc: [ProviderId, string][] = [
    ['gemini', 'gemini-2.5-flash'],
    ['openai', 'gpt-4o-mini'],
    ['anthropic', 'claude-haiku-4-5'],
  ];

  for (const [nha, model] of nhaCc) {
    dat(() => 'tot');
    const binh = await do1(() => goiModel(nha, model, 'k', req));
    kiem((binh.kq as { text?: string } | null)?.text === `chữ ${nha}`, `${nha}: không truyền hạn thì đọc như cũ`, String(binh.loi));

    for (const kieu of ['khong-phan-dau', 'than-treo'] as Kieu[]) {
      dat(() => kieu);
      const r = await do1(() => goiModel(nha, model, 'k', { ...req, hanMs: 120 }));
      const e = r.loi as AiRetryableError;
      kiem(
        e instanceof AiRetryableError && e.loai === 'network' && r.ms >= 100 && r.ms < 1500,
        `${nha}: ${kieu === 'than-treo' ? 'thân treo' : 'phần đầu không về'} thì cắt đúng hạn, báo lỗi mạng`,
        `${r.ms}ms ${String(r.loi)}`
      );
      kiem(/đã cắt/.test(e?.message ?? ''), `${nha}: câu lỗi nói rõ là mình cắt vì quá hạn`, e?.message);
    }

    dat(() => 'than-dut');
    const dut = await do1(() => goiModel(nha, model, 'k', req));
    kiem(dut.loi instanceof AiRetryableError && !/đã cắt/.test((dut.loi as Error).message), `${nha}: thân đứt là lỗi mạng, không nhận nhầm là mình cắt`, String(dut.loi));
  }

  // Chuỗi dự phòng: 200 mà thân không phải JSON thì lùi sang model kế, không vỡ cả lượt
  dat((n) => (n === 'gemini' ? 'khong-phai-json' : 'tot'));
  const lui = await do1(() => goiVoiFallback(req));
  kiem((lui.kq as { provider?: string } | null)?.provider === 'openai', 'Thân không phải JSON: lùi sang model kế', String(lui.loi));

  // Hạn là của CẢ lượt: model đầu ăn hết thì model kế không được cấp lại từ đầu
  dat(() => 'than-treo');
  const het = await do1(() => goiVoiFallback({ ...req, hanMs: 250 }));
  kiem(het.loi instanceof Error && het.ms < 1500 && daGoi.length === 2, 'Hai model cùng treo: tổng thời gian vẫn trong một hạn', `${het.ms}ms, gọi ${daGoi.join(', ')}`);

  console.log(loi ? `\nHONG ${loi} ca` : '\nHan goi model: DAT');
  process.exit(loi ? 1 : 0);
}

void chay();
