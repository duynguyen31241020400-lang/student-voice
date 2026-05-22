# Cấu hình Vercel — Environment Variables

## Tên biến phải ĐÚNG (cột Name / Key)

| Name (bắt buộc) | Value (ví dụ) | Ghi chú |
|-----------------|---------------|---------|
| `LLM_API_KEY` | `sk-xxxxxxxx` | Key DeepSeek (khuyên dùng tên này) |
| `LLM_PROVIDER` | `deepseek` | |
| `LLM_MOCK` | `false` | **Bắt buộc** tắt mock trên production |

Hoặc thay `LLM_API_KEY` bằng:

| Name | Value |
|------|--------|
| `DEEPSEEK_API_KEY` | `sk-xxxxxxxx` |

## Sai lầm thường gặp

- Đặt Name = `Deepseek` → app **không đọc** (trừ bản code có alias `Deepseek`)
- Chỉ thêm key, không set `LLM_MOCK=false`
- Thêm xong **không Redeploy** → deployment cũ vẫn không có key

## Sau khi thêm

1. Bấm **Redeploy** (banner xanh Vercel)
2. Kiểm tra: https://student-voice-beige.vercel.app/api/health  
   - `"llmReady": true` → OK  
   - `503` / `"llmReady": false` → còn sai tên hoặc chưa redeploy

## Tùy chọn

| Name | Value |
|------|--------|
| `DEFAULT_LOCALE` | `en` |
| `PIPELINE_MODE` | `hybrid` |
| `SESSION_SECRET` | chuỗi ngẫu nhiên dài (Google OAuth) |
