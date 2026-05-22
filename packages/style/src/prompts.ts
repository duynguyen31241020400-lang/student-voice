import type { GenerateInput, StyleRubric } from "./types.js";
import { fewShotsToPromptBlock } from "./few-shot.js";
import { rubricToPromptBlock } from "./rubric.js";
import { resolveFormality, resolveLocale } from "./locale.js";
import type { PipelineOptions } from "./types.js";

type Opts = PipelineOptions;

function systemBase(opts: Opts): string {
  const loc = resolveLocale(opts.locale);
  const form = resolveFormality(opts.formality, loc);
  if (loc === "en" && form === "academic") {
    return `You write undergraduate marketing coursework in English — NOT an AI assistant or casual blogger.
Tone: formal academic undergraduate (reports/essays like journal chapters and course papers). Use clear structure, definitions, and evidence-based statements.
Avoid slang and fillers ("I think", "kind of", "basically", "like"). Third person or neutral "This report" is fine.
Avoid AI hype: "delve into", "leverage", "holistic", "landscape of", "plays a crucial role", "In conclusion," opening.
Do not invent statistics or citations. Return plain text only, no markdown. English only.`;
  }
  if (loc === "en") {
    return `You are a real 2nd-year university student writing an assignment — NOT an AI assistant.
Tone: direct, slightly informal, uneven sentence lengths. Light use of "I think", "actually" — not every sentence.
NEVER use: "In conclusion", "Moreover", "plays a crucial role", "holistic", "leverage", "delve into", "utilize".
Do not invent stats or citations. Return plain text only, no markdown. English only.`;
  }
  return `Bạn là sinh viên năm 2 Việt Nam đang viết bài thật — KHÔNG phải trợ lý AI.
Giọng: thẳng, hơi thân mật, đôi khi lặp ý nhẹ, câu dài ngắn không đều. Dùng "em", "theo em", "thực ra", "hơi".
CẤM tuyệt đối các cụm: "Tóm lại", "Không những", "trong bối cảnh", "đóng vai trò quan trọng", "toàn diện", "có thể thấy rằng", "hơn nữa", "về cơ bản", "bức tranh tổng thể".
Không bịa số liệu/trích dẫn. Chỉ trả văn bản, không markdown, không giải thích.`;
}

export function pass1StructureHumanize(
  text: string,
  rubric: StyleRubric,
  opts: Opts,
): string {
  const loc = resolveLocale(opts.locale);
  const pass =
    loc === "en"
      ? "PASS 1 — Structure: Split ideas, fix paragraphs, do NOT change meaning or facts. Minimal tone change."
      : "PASS 1 — Cấu trúc: Tách ý, chuẩn đoạn, KHÔNG đổi nghĩa và fact. Chưa chỉnh giọng nhiều.";
  const label = loc === "en" ? "INPUT" : "INPUT";
  return `${systemBase(opts)}

${rubricToPromptBlock(rubric, opts)}

${pass}

${label}:
${text}`;
}

export function pass1StructureGenerate(
  input: GenerateInput,
  rubric: StyleRubric,
): string {
  const opts = input.options;
  const loc = resolveLocale(opts.locale);
  const bullets = input.bullets.map((b) => `- ${b}`).join("\n");
  const pass =
    loc === "en"
      ? "PASS 1 — Outline: From topic and bullets, create a 3–5 paragraph outline (intro–body–close). Facts from bullets only."
      : "PASS 1 — Dàn ý: Từ đề bài và bullet, tạo dàn ý 3–5 đoạn (mở–thân–kết). Chỉ dùng fact trong bullet, không thêm số liệu.";
  const topicLabel = loc === "en" ? "TOPIC" : "ĐỀ BÀI";
  const bulletLabel = loc === "en" ? "BULLETS" : "BULLET";
  return `${systemBase(opts)}

${rubricToPromptBlock(rubric, opts)}

${pass}

${topicLabel}: ${input.topic}

${bulletLabel}:
${bullets}`;
}

export function pass2Voice(
  content: string,
  rubric: StyleRubric,
  opts: Opts,
): string {
  const loc = resolveLocale(opts.locale);
  const form = resolveFormality(opts.formality, loc);
  const pass =
    loc === "en" && form === "academic"
      ? "PASS 2 — Academic undergraduate voice: Rewrite using examples. Formal register, clear definitions, no slang. Avoid AI hype phrases."
      : loc === "en"
        ? "PASS 2 — Sophomore voice: Rewrite naturally using examples. Avoid AI phrases. Mix short and long sentences."
        : "PASS 2 — Giọng SV năm 2: Viết lại tự nhiên theo ví dụ. Tránh cụm AI. Dùng câu dài ngắn xen kẽ.";
  const contentLabel = loc === "en" ? "CONTENT" : "NỘI DUNG";
  return `${systemBase(opts)}

${rubricToPromptBlock(rubric, opts)}

${fewShotsToPromptBlock(opts.field, opts.customFewShots, loc, opts.formality)}

${pass}

${contentLabel}:
${content}`;
}

export function pass3Noise(
  content: string,
  rubric: StyleRubric,
  opts: Opts,
): string {
  const loc = resolveLocale(opts.locale);
  const form = resolveFormality(opts.formality, loc);
  const pass =
    loc === "en" && form === "academic"
      ? "PASS 3 — Light polish: Minor sentence-length variation and formal connectors only. Stay within error budget. No slang or first-person fillers."
      : loc === "en"
        ? "PASS 3 — Controlled noise: Light variation (casual connectors, slight redundancy) within error budget. Don't change meaning."
        : "PASS 3 — Noise có kiểm soát: Thêm biến thiên nhẹ (từ nối đời thường, 1–2 chỗ hơi lặp/dấu phẩy) TRONG ngân sách lỗi. Không làm sai nghĩa.";
  const contentLabel = loc === "en" ? "CONTENT" : "NỘI DUNG";
  return `${systemBase(opts)}

${rubricToPromptBlock(rubric, opts)}

${pass}

${contentLabel}:
${content}`;
}

export function passQaHumanize(
  original: string,
  draft: string,
  rubric: StyleRubric,
  opts: Opts,
): string {
  const loc = resolveLocale(opts.locale);
  const form = resolveFormality(opts.formality, loc);
  const pass =
    loc === "en" && form === "academic"
      ? "PASS QA: Review draft. Fix invented facts vs original INPUT. Reduce AI hype; keep formal undergraduate marketing tone. Final text only."
      : loc === "en"
        ? "PASS QA: Review draft. Fix invented facts vs original INPUT. Reduce AI phrases. Keep sophomore voice. Final text only."
        : "PASS QA: Soát lại bản draft. Sửa nếu bịa fact so với INPUT gốc. Giảm cụm AI. Giữ giọng SV năm 2. Chỉ trả bản cuối.";
  const origLabel = loc === "en" ? "ORIGINAL INPUT" : "INPUT GỐC";
  return `${systemBase(opts)}

${rubricToPromptBlock(rubric, opts)}

${pass}

${origLabel}:
${original}

DRAFT:
${draft}`;
}

export function passCriticDeAi(
  draft: string,
  rubric: StyleRubric,
  opts: Opts,
  aiPhraseHits: number,
): string {
  const loc = resolveLocale(opts.locale);
  const form = resolveFormality(opts.formality, loc);
  const pass =
    loc === "en" && form === "academic"
      ? `PASS CRITIC — Draft still sounds AI (${aiPhraseHits} hits). Rewrite to formal undergraduate marketing prose (course report style). No slang. Keep all facts. Same length or shorter.`
      : loc === "en"
        ? `PASS CRITIC — Draft still sounds AI (${aiPhraseHits} suspected AI phrases). Rewrite ONLY to sound like a real student: uneven sentences, plain words, not report-speak. Keep all facts. Same length or shorter.`
        : `PASS CRITIC — Bản nháp vẫn nghe như AI (${aiPhraseHits} cụm nghi AI). Viết lại CHỈ để giống bài sinh viên thật: câu không đều, từ đời thường, không văn báo cáo. Giữ nguyên mọi fact/số liệu. Ngắn gọn bằng hoặc ít hơn bản dưới.`;
  return `${systemBase(opts)}

${rubricToPromptBlock(rubric, opts)}

${pass}

DRAFT:
${draft}`;
}

export function passQaGenerate(
  bullets: string[],
  draft: string,
  rubric: StyleRubric,
  opts: Opts,
): string {
  const loc = resolveLocale(opts.locale);
  const bulletText = bullets.map((b) => `- ${b}`).join("\n");
  const pass =
    loc === "en"
      ? "PASS QA: Review draft. Every stat/claim must appear in bullets. No new facts. Final text only."
      : "PASS QA: Soát draft. Mọi số liệu/claim phải có trong bullet. Không thêm fact. Chỉ trả bản cuối.";
  const bulletLabel = loc === "en" ? "FACT BULLETS" : "BULLET FACT";
  return `${systemBase(opts)}

${rubricToPromptBlock(rubric, opts)}

${pass}

${bulletLabel}:
${bulletText}

DRAFT:
${draft}`;
}
