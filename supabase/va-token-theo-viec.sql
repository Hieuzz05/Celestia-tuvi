-- CELES-123 (01/01/2027): token AI theo TỪNG VIỆC (Hỏi Celes, bài luận sâu, thẻ ngắn, hiểu câu hỏi…).
--
-- Vì sao: ai_usage_logs chỉ cộng theo ngày + model. Mọi việc dùng chung một model nên không biết việc nào
-- tốn nhất, và không có số để quyết việc nào đáng chuyển sang model rẻ hơn.
-- Chỉ có số đếm theo ngày: không câu hỏi, không lá số, không người dùng.
--
-- Chỉ cộng thêm, chạy hai lần vẫn an toàn. Mã (lib/ai/usage.ts) thiếu hàm này thì bỏ qua, không ảnh hưởng ai.

create table if not exists public.ai_token_theo_viec (
  ngay date not null,
  viec text not null,
  provider text not null,
  model text not null,
  so_goi integer not null default 0,
  tokens_vao bigint not null default 0,
  tokens_ra bigint not null default 0,
  tokens_dem bigint not null default 0,
  tokens_nghi bigint not null default 0,
  primary key (ngay, viec, provider, model)
);

alter table public.ai_token_theo_viec enable row level security;
revoke all on public.ai_token_theo_viec from anon, authenticated;

create or replace function public.ghi_token_theo_viec(
  p_viec text,
  p_provider text,
  p_model text,
  p_tokens_vao bigint default 0,
  p_tokens_ra bigint default 0,
  p_tokens_dem bigint default 0,
  p_tokens_nghi bigint default 0
)
returns void
language sql
set search_path = ''
as $fn$
  insert into public.ai_token_theo_viec as t (ngay, viec, provider, model, so_goi, tokens_vao, tokens_ra, tokens_dem, tokens_nghi)
  values ((now() at time zone 'utc')::date, p_viec, p_provider, p_model, 1, p_tokens_vao, p_tokens_ra, p_tokens_dem, p_tokens_nghi)
  on conflict (ngay, viec, provider, model) do update set
    so_goi = t.so_goi + 1,
    tokens_vao = t.tokens_vao + excluded.tokens_vao,
    tokens_ra = t.tokens_ra + excluded.tokens_ra,
    tokens_dem = t.tokens_dem + excluded.tokens_dem,
    tokens_nghi = t.tokens_nghi + excluded.tokens_nghi;
$fn$;

revoke execute on function public.ghi_token_theo_viec(text, text, text, bigint, bigint, bigint, bigint) from public, anon, authenticated;
grant execute on function public.ghi_token_theo_viec(text, text, text, bigint, bigint, bigint, bigint) to service_role;

comment on table public.ai_token_theo_viec is
  'CELES-123: số token AI cộng theo ngày + việc + model. Không chứa dữ liệu người dùng.';
