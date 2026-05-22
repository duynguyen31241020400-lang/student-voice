# Student Voice Writer

> **Open source** — một dự án nhỏ, thẳng thắn, và hơi “dễ thương” về chuyện viết bài ở trường trong thời đại AI.

**Live demo:** [student-voice-beige.vercel.app](https://student-voice-beige.vercel.app)

---

## Tôi nói thẳng luôn nhé

Mình **không thích** việc nhiều giảng viên cứ tìm mọi cách **check AI** như thể sinh viên đang phạm tội, trong khi chúng ta đã sống giữa một thời đại mà AI là công cụ bình thường — giống Google, giống Word, giống calculator.

Tại sao phải **ngồi 5 tiếng gõ từng chữ** để “trông giống người viết tay”, trong khi dùng AI (đúng cách) có thể cho ra **văn phong rõ ràng, có cấu trúc, và đôi khi chuẩn xác hơn** bản nháp vội vàng lúc 3h sáng?

Dự án này **không** khuyến khích gian lận hay bịa số liệu. Mình tin vào việc:

- Bạn vẫn **nắm ý**, **chọn fact**, **chịu trách nhiệm** với nội dung.
- AI giúp **chỉnh giọng**, **bỏ cụm văn “mùi ChatGPT”**, **humanize** bản thảo — để bài đọc như **sinh viên năm 2 thật** (tiếng Anh marketing học thuật hoặc tiếng Việt tùy chọn), không phải như brochure corporate.

Nếu trường của bạn cấm AI — tuân thủ quy định đó. Repo này là **công cụ mã nguồn mở** cho ai muốn tự host, tự chỉnh rubric, và tham gia tranh luận lành mạnh về **cách dạy & cách đánh giá** trong kỷ nguyên mới.

---

## Student Voice Writer là gì?

Chrome extension + API (Next.js) giúp:

| Tính năng | Mô tả |
|-----------|--------|
| **Humanize** | Dán bản AI/thô → ra bản có giọng SV, ít cụm AI hơn |
| **Generate** | Đề + bullet fact → draft (không tự bịa số liệu) |
| **Academic EN** | Giọng báo cáo marketing đại học (formal, không slang) |
| **Google Docs** | Đọc vùng chọn, preview, apply (OAuth) |
| **Few-shot** | Dạy style bằng cặp Before/After của bạn |

Pipeline nhiều pass (structure → voice → noise → QA), hỗ trợ LLM rẻ: **DeepSeek**, Groq, OpenRouter.

```
apps/extension   → Chrome side panel (WXT)
apps/api         → Next.js API + web UI
packages/style   → Rubric, prompts, orchestrator
packages/metrics → Burstiness, AI-phrase heuristics
```

---

## Đẩy lên GitHub (lần đầu)

Repo local đã có commit `main`. Trên máy bạn chạy (sau khi đăng nhập GitHub một lần):

```bash
gh auth login
gh repo create student-voice --public --source=. --remote=origin --push
```

Hoặc tạo repo trống tại [github.com/new](https://github.com/new) tên `student-voice`, rồi:

```bash
git push -u origin main
```

---

## Quick start

```bash
git clone https://github.com/duynguyen31241020400-lang/student-voice.git
cd student-voice
cp .env.example .env
# DeepSeek (gợi ý): LLM_PROVIDER=deepseek  LLM_API_KEY=sk-...
# Dev không key: LLM_MOCK=true

npm install
npm run build -w @student-voice/style -w @student-voice/metrics
npm run dev:api          # http://localhost:3001
npm run dev:extension    # load apps/extension/.output/chrome-mv3
```

Deploy API: xem [DEPLOY.md](./DEPLOY.md) · Biến Vercel: [VERCEL_ENV.md](./VERCEL_ENV.md)

---

## Cấu hình Google Docs (tuỳ chọn)

1. OAuth client (Web) — redirect `http://localhost:3001/api/auth/google/callback`
2. Bật **Google Docs API**
3. Scopes: `openid email profile https://www.googleapis.com/auth/documents`

---

## Đóng góp

PR và issue welcome. Bạn có thể:

- Thêm few-shot / rubric cho ngành khác
- Cải thiện metric “AI phrase”
- Dịch README sang tiếng Anh đầy đủ

Chạy test: `npm test`

---

## License

[MIT](./LICENSE) — dùng tự do, giữ attribution, không bảo hành. Dùng có trách nhiệm với quy chế học thuật của bạn.

---

*Made with ☕ and a bit of spite toward “detect AI at all costs” — nhưng vẫn tôn trọng người dạy muốn đánh giá **tư duy**, không phải **font chữ**.*
