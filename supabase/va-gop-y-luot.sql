-- CELES-125 (01/01/2027): câu hỏi và câu trả lời người dùng TỰ CHỌN gửi kèm khi bấm "Chưa đúng".
--
-- Vì sao có bảng riêng: ai_requests không giữ văn người dùng (PRIV-01), và user_id ở đó là "set null" khi xoá
-- tài khoản. Văn gửi kèm phải mất theo tài khoản, nên bảng này dùng "on delete cascade".
-- Chỉ có dòng khi người dùng tự đánh dấu đồng ý; mặc định không gửi. Giữ 90 ngày (lib/rag/don-nhat-ky.ts).
-- Chỉ máy chủ đọc / ghi: bật RLS và không có policy nào.
--
-- Chỉ cộng thêm, chạy hai lần vẫn an toàn. Hoàn tác: bảng đứng một mình, không mã nào khác phụ thuộc.

create table if not exists public.gop_y_luot (
  request_id text primary key,
  user_id uuid not null references auth.users on delete cascade,
  ly_do text not null,
  cau_hoi text not null,
  tra_loi text not null,
  tao_luc timestamptz not null default now()
);

create index if not exists gop_y_luot_tao_luc_idx on public.gop_y_luot (tao_luc desc);

alter table public.gop_y_luot enable row level security;
revoke all on public.gop_y_luot from anon, authenticated;

comment on table public.gop_y_luot is
  'CELES-125: câu hỏi + câu trả lời người dùng tự chọn gửi kèm khi chê một lượt. Giữ 90 ngày, mất theo tài khoản.';
