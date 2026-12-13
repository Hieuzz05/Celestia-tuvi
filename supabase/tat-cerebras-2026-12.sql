-- CELES-19 (13/12/2026): tắt Cerebras trong chuỗi model vì hết credit.
--
-- Dò bảng su_co_ai ngày 13/12/2026: 91 lần lỗi loại "quota" (payment_required_error), lần gần nhất
-- 13/12/2026. Chuỗi đang chạy (uu_tien): openai gpt-5.6-luna (0) -> gemini (1) -> groq (2)
-- -> cerebras (3) -> openai gpt-4o-mini (4). Cerebras hỏng thì chuỗi đã đi tiếp sang model sau, nên
-- tắt nó KHÔNG đổi chi phí, chỉ bỏ một lần gọi chắc chắn hỏng (đỡ chậm, đỡ ghi sự cố).
--
-- Được phép theo AI-PHOI-HOP.md mục 2 (uỷ quyền 13/12/2026, CELES-112): AI được TẮT một model đang
-- hỏng khi không đổi chi phí. Không thêm, không đổi model, không đổi thứ tự.
--
-- Chạy lại an toàn: chỉ cập nhật dòng còn đang bật.
-- Hoàn tác (khi đã nạp credit cho Cerebras): đặt lại bat = true cho đúng dòng này, hoặc bật lại ở
-- trang quản trị model.

update public.ai_model_configs
set bat = false,
    cap_nhat_luc = now()
where provider = 'cerebras'
  and model = 'gpt-oss-120b'
  and bat = true;
