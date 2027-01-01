export type ProviderId =
  | 'gemini'
  | 'groq'
  | 'cerebras'
  | 'openrouter'
  | 'openai'
  | 'anthropic';

export interface ModelConfig {
  provider: ProviderId;
  /** Tên model theo đúng định danh của nhà cung cấp */
  model: string;
  apiKey: string;
  /** Thứ tự ưu tiên, số nhỏ chạy trước */
  priority: number;
  enabled: boolean;
  /** Nhãn hiển thị cho người dùng cuối */
  nhan?: string;
}

/**
 * Tên việc của một lời gọi, để sổ token biết tiền đi vào đâu (CELES-123). Từ vựng ĐÓNG: chỉ nhãn cố định,
 * không bao giờ là chữ của người dùng.
 */
export const VIEC_AI = [
  'hoi-dap',
  'hoi-dap-viet-lai',
  'hoi-dap-sua-cau',
  'hieu-cau-hoi',
  'luan-sau',
  'luan-sau-sua-cau',
  'luan-sau-buc-tranh',
  'luan-sau-tom-lai',
  'the-ngan',
  'bang-linh-vuc',
  'bai-dai',
  'ban-doc-sau',
  'hanh-trinh',
  'ket-noi',
  'sua-chua',
] as const;
export type ViecAi = (typeof VIEC_AI)[number];

export interface ChatRequest {
  system: string;
  user: string;
  maxTokens?: number;
  temperature?: number;
  /**
   * Tắt "thinking tokens" (Gemini 3.x trở lên). Model đời mới mặc định tiêu một
   * phần hạn mức output cho bước suy nghĩ nội bộ; với lệnh test kết nối thì phần
   * đó vừa thừa vừa tốn quota.
   */
  tatSuyNghi?: boolean;
  /**
   * Mức suy nghĩ nội bộ cho dòng model suy luận (gpt-5.x, o-series).
   *
   * Tách khỏi `tatSuyNghi` vì hai thứ khác nhau: `tatSuyNghi` nghĩa là "đừng
   * nghĩ, đây chỉ là lệnh test kết nối"; trường này nói "nghĩ bao nhiêu cho
   * việc thật".
   *
   * Đây là đòn bẩy quan trọng nhất với dòng gpt-5, vì nó quyết định cùng lúc ba
   * thứ: chất lượng, độ trễ, và tiền — token nghĩ nội bộ tính tiền y như token
   * ra. Nghĩ ở mức 'high' có thể vượt trần 55 giây của tầng gọi, và lúc đó nó
   * hỏng theo cách không phân biệt được với một model chết.
   */
  mucSuyNghi?: 'low' | 'medium' | 'high';
  /**
   * Khoá gom đệm prompt (OpenAI `prompt_cache_key`). Các lượt cùng khoá được đưa tới cùng máy
   * chủ đệm, nên phần đầu prompt giống nhau (luật + khối cố định của câu hỏi) được tính giá đệm
   * (~1/10) thường xuyên hơn. KHÔNG đổi nội dung trả về. Đo 26/09/2026: chỉ 41% token vào được đệm.
   */
  cacheKey?: string;
  /**
   * Thời hạn cứng (ms) cho lời gọi này, gồm cả đọc thân phản hồi. Không truyền thì y như cũ: trần
   * 55 giây của tầng gọi. Lượt chat truyền chỗ còn lại của mình vào, để lần gọi cuối không chạy quá
   * 60 giây của route: bị nền tảng cắt ngang ở đó thì người dùng mất lượt mà không dòng hoàn lượt nào
   * kịp chạy (CELES-102). Chuỗi dự phòng tự trừ phần đã dùng trước khi gọi model kế.
   */
  hanMs?: number;
  /** Việc đang làm, chỉ để ghi sổ token. Không gửi cho nhà cung cấp, không đổi cách gọi. */
  viec?: ViecAi;
}

export interface ChatResult {
  text: string;
  provider: ProviderId;
  model: string;
  tokensIn?: number;
  tokensOut?: number;
  /** Phần token ra là suy nghĩ nội bộ (tính tiền như token ra) — để biết tiền đi vào đâu */
  tokensNghi?: number;
  /**
   * Phần token ĐẦU VÀO được nhà cung cấp lấy từ bộ đệm của chính họ.
   *
   * Không phải một con số để ngắm: nó là cách DUY NHẤT biết prompt có đang
   * được đệm hay không. Mọi nhà cung cấp lớn đều đệm theo TIỀN TỐ — cùng một
   * chuỗi đầu thì lần gọi sau rẻ hơn — nên chỉ cần một dữ kiện của người dùng
   * lọt lên đầu prompt là toàn bộ phần luật phía sau mất quyền đệm, và không
   * có gì báo cho ai biết. Con số này là thứ báo.
   *
   * Rỗng nghĩa là nhà cung cấp không nói, không phải bằng 0.
   */
  tokensDem?: number;
}

/** Lỗi khiến orchestrator chuyển sang model kế tiếp thay vì dừng hẳn */
export class AiRetryableError extends Error {
  constructor(
    message: string,
    readonly loai: 'quota' | 'rate-limit' | 'auth' | 'server' | 'network',
    readonly status?: number
  ) {
    super(message);
    this.name = 'AiRetryableError';
  }
}

export const TEN_PROVIDER: Record<ProviderId, string> = {
  gemini: 'Google Gemini',
  groq: 'Groq',
  cerebras: 'Cerebras',
  openrouter: 'OpenRouter',
  openai: 'OpenAI',
  anthropic: 'Anthropic Claude',
};

/**
 * Gợi ý model cho từng nhà cung cấp (ưu tiên rẻ/miễn phí vì ngân sách 0).
 * Danh sách Gemini lấy từ endpoint ListModels ngày 2026-09-15 — Google đã ngừng
 * phục vụ gemini-2.5-flash cho tài khoản mới, nên đừng quay lại tên model cũ.
 */
export const MODEL_GOI_Y: Record<ProviderId, string[]> = {
  gemini: ['gemini-3.6-flash', 'gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-flash-latest'],
  groq: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'openai/gpt-oss-120b'],
  cerebras: ['llama-3.3-70b', 'qwen-3-235b-a22b-instruct-2507', 'gpt-oss-120b'],
  openrouter: [
    'deepseek/deepseek-chat-v3-0324:free',
    'meta-llama/llama-3.3-70b-instruct:free',
    'qwen/qwen-2.5-72b-instruct:free',
    'google/gemma-3-27b-it:free',
  ],
  openai: ['gpt-4o-mini', 'gpt-5-mini', 'gpt-4.1-mini'],
  anthropic: ['claude-haiku-4-5-20251001', 'claude-sonnet-5'],
};
