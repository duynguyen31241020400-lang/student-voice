# Hướng xử lý khi văn vẫn “quá AI”

## Decoding ISB (đã bật — trước khi finetune weights)

App đã calibrate **temperature / top_p / frequency_penalty / presence_penalty** theo corpus ~10 bài ISB (faculty + student marketing). Slider **Style intensity** map:

- `< 0.32` → safe  
- `0.32–0.52` → balanced (khuyên dùng)  
- `≥ 0.52` → bolder  

File: `packages/style/src/data/decoding-isb-calibrated.json`

Đây là “fine-tune” theo nghĩa **lệch phân phối token khi generate**, không đổi weights model. ROI cao hơn LoRA khi chưa có 200+ cặp bài.

---

## Vì sao prompt + few-shot chưa đủ?

Model chat (DeepSeek, GPT, …) được RLHF để **trôi chảy, cân bằng, ít lỗi** — trùng hướng với “văn AI”, trái với “SV năm 2 hơi gồ ghề”. Few-shot + decoding chỉ **lệch phân phối tạm**, không đổi thói quen sâu của model.

## Đã bật trên app: pipeline **hybrid** (mặc định)

```
LLM (structure → voice → noise → QA)
  → surface (quy tắc: gỡ cụm AI, tách/gộp câu, chèn từ nối)
  → critic LLM (nếu AI-phrase score > 12%)
  → surface lần 2
```

Env:

```env
PIPELINE_MODE=hybrid   # mặc định
# PIPELINE_MODE=llm_only   # tắt lớp quy tắc
```

**Việc bạn nên làm ngay (không cần finetune):**

1. Thêm **3–5 bài mẫu** Trước/Sau (bài bạn thật, cùng loại môn).
2. Tăng **noise** lên 0.45–0.55 (đừng quá 0.8 — dễ lỗi chính tả).
3. Humanize **từng đoạn** 300–800 từ, không cả bài một lần.

---

## Khi nào nên finetune?

| Tiêu chí | Finetune hợp lý |
|----------|------------------|
| Có **≥ 200–500** cặp (input AI/thô → output bài SV thật) | Có |
| Cùng một giọng / ngành cố định | Có |
| Hybrid + mẫu vẫn không đạt sau 2 tuần chỉnh | Có |
| Chỉ vài bài mẫu | **Chưa** — dùng hybrid + mẫu |

---

## Lộ trình finetune khả thi (chi phí vừa)

### Phương án A — LoRA trên model mở (khuyên dùng)

- Base: **Qwen2.5-7B-Instruct** hoặc **Llama-3.1-8B** (tiếng Việt ổn).
- Công cụ: [Unsloth](https://github.com/unslothai/unsloth) / Hugging Face PEFT.
- Dataset JSONL:

```jsonl
{"messages":[{"role":"user","content":"PASS voice...\nINPUT:\n..."},{"role":"assistant","content":"bài SV thật..."}]}
```

- **500–2000** dòng chất lượng > 10.000 dòng rác.
- Host: GPU rental (RunPod, Vast) ~ vài USD/giờ; inference sau đó qua Groq / self-host vLLM.

### Phương án B — API fine-tune (nếu provider hỗ trợ)

- OpenAI fine-tune: đắt, ít model tiếng Việt.
- Một số nền tảng VN/cloud có fine-tune LLM — cần hỏi SLA.

### Phương án C — Không finetune: “style adapter”

1. Thu thập 50–100 đoạn bài bạn.
2. Embedding (vd `text-embedding-3-small` / bge-m3).
3. Mỗi request: retrieve 3 đoạn gần nhất → nhét nguyên văn vào prompt (RAG style).
4. Rẻ hơn finetune, dễ cập nhật khi có bài mới.

**Có thể implement Phase C trong app** (`/api/style-corpus`) nếu bạn có folder bài mẫu.

---

## Dataset cho finetune chuẩn

Mỗi mẫu:

| Trường | Nội dung |
|--------|----------|
| `input` | Bản AI / đề + bullet / outline |
| `output` | Bài SV thật (chỉ sửa nhẹ chính tả) |
| `field` | bao_cao, tu_luan, … |
| `meta` | năm học, ngành (optional) |

**Không** finetune trên bài AI-generated làm “output” — model sẽ học thêm giọng AI.

---

## Đo lường trước/sau

- `aiPhraseScore` (đã có trong app) — mục tiêu **< 0.10**
- Blind test: 5 người đọc A/B — tỷ lệ chọn “giống SV hơn”
- Không chỉ perplexity — SV thật cũng có pattern riêng của bạn

---

## Tóm tắt đề xuất

1. **Hiện tại:** dùng `PIPELINE_MODE=hybrid` + bài mẫu + noise 0.45+.
2. **1–2 tuần:** thu corpus 100+ cặp bài thật của bạn.
3. **Nếu vẫn chưa đủ:** LoRA Qwen 7B **hoặc** RAG style corpus (rẻ, nhanh hơn full finetune).
4. **Tránh:** finetune GPT-4 class qua API chỉ với 20 mẫu — không đáng tiền.

Muốn bước tiếp theo trong code: implement **style corpus RAG** (upload .txt → embedding → retrieve) — nói để làm tiếp.
