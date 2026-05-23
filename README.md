# Student Voice Writer

> **Open source** — humanize & write assignments with **ISB-calibrated decoding**, not generic AI corporate tone.

**Live:** [student-voice-beige.vercel.app](https://student-voice-beige.vercel.app) · **Code:** [github.com/duynguyen31241020400-lang/student-voice](https://github.com/duynguyen31241020400-lang/student-voice)

---

## Tôi nói thẳng luôn nhé

Mình **không thích** việc giảng viên cứ săn **check AI** như tội phạm, trong khi AI đã là công cụ bình thường — như Google hay Excel.

Tại sao phải **ngồi 5 tiếng gõ từng chữ** để “giống người”, trong khi AI (dùng đúng) có thể cho **văn rõ, có cấu trúc, đôi khi chuẩn hơn** bản nháp 3h sáng?

Repo này **không** khuyến khích gian lận hay bịa số liệu. Nó giúp bạn:

- Giữ **ý & fact** của bạn
- **Lệch phân phối từ** khỏi văn AI an toàn (leverage, foster, seamless…)
- Nghe như **sinh viên marketing ISB** trình bày — không như brochure

Nếu trường cấm AI → tuân thủ quy chế. Còn đây là công cụ mở để tự host, tự chỉnh rubric, và tranh luận lành mạnh về **đánh giá tư duy**, không phải font chữ.

---

## Ba tầng điều khiển “độ AI”

```text
1. Prompt + few-shot     → tránh cụm cliché, giọng báo cáo
2. Decoding (sampling)   → temperature, top_p, penalties theo corpus ISB
3. Hybrid surface + critic → gỡ cụm AI còn sót
```

**Fine-tune weights** chỉ cần khi có hàng trăm cặp bài thật. Trước đó, **decoding + mẫu** là ROI cao nhất — đúng hướng bạn mô tả.

---

## Decoding ISB (đã calibrate trong app)

Tham số lấy từ corpus **~10 tài liệu** giảng viên + sinh viên ISB (marketing / presentation), map vào slider **Style intensity**:

| Noise | Tier | Ý nghĩa | Ví dụ setting |
|-------|------|---------|----------------|
| &lt; 0.32 | **safe** | Rõ, an toàn, ít lạ | temp 0.65, top_p 0.85 |
| 0.32–0.52 | **balanced** | Tự nhiên, presentation-ready (mặc định) | temp **0.75**, top_p **0.9**, freq **0.3** |
| ≥ 0.52 | **bolder** | Bớt corporate, vẫn kiểm soát | temp 0.85, penalties cao hơn |

Mỗi pass pipeline dùng profile riêng (structure thấp hơn, voice/noise cao hơn, QA thấp lại) — xem `packages/style/src/data/decoding-isb-calibrated.json`.

**Không phải random** — model chọn token **ít cliché hơn** nhưng vẫn trong vùng hợp lý (nucleus `top_p`).

---

## Tính năng

| | |
|--|--|
| **Humanize** | AI/draft → giọng SV marketing EN (Academic) hoặc VI |
| **Generate** | Đề + bullet fact → bài (không bịa số) |
| **Extension** | Side panel, context menu, lấy bôi đen / Google Docs |
| **Few-shot** | Dạy style bằng Before/After của bạn |

```
apps/extension   → Chrome (WXT)
apps/api         → Next.js API + web UI
packages/style   → Rubric, prompts, decoding, orchestrator
packages/metrics → Burstiness, AI-phrase score
```

---

## Quick start

```bash
git clone https://github.com/duynguyen31241020400-lang/student-voice.git
cd student-voice
cp .env.example .env
# DeepSeek: LLM_PROVIDER=deepseek  LLM_API_KEY=sk-...
# Dev: LLM_MOCK=true

npm install
npm run build -w @student-voice/style -w @student-voice/metrics
npm run dev:api
npm run dev:extension   # load apps/extension/.output/chrome-mv3
```

**Vercel:** [DEPLOY.md](./DEPLOY.md) · Env: [VERCEL_ENV.md](./VERCEL_ENV.md)

```env
LLM_API_KEY=...
LLM_MOCK=false
PIPELINE_MODE=hybrid
DEFAULT_LOCALE=en
```

---

## Gợi ý dùng (marketing / ISB)

1. **English** + **Academic (course report)**
2. **Style intensity ~0.38** (balanced) — tăng nếu vẫn generic, giảm nếu lan man
3. Thêm **1–5 mẫu** Before/After từ bài bạn thật
4. Humanize **300–800 từ/lần**, không cả luận văn một phát

Workflow mạnh (không cần code thêm): generate 3 bản ngoài (safe / balanced / bolder) rồi ghép câu hay nhất — app đã encode **balanced** làm mặc định.

---

## Calibrate thêm

- Chỉnh JSON: `packages/style/src/data/decoding-isb-calibrated.json`
- Rubric / few-shot: `packages/style/src/data/`
- Chiến lược finetune weights: [FINETUNE.md](./FINETUNE.md)

`npm test`

---

## License

[MIT](./LICENSE) — dùng có trách nhiệm với quy chế học thuật của bạn.

---

*Less generic. More specific. Still controlled.*
