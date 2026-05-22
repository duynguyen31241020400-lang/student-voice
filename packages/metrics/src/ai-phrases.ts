/** Common Vietnamese AI/marketing phrases to penalize */
export const AI_PHRASES_VI = [
  "Tóm lại,",
  "Tóm lại ",
  "Không những",
  "mà còn",
  "trong bối cảnh",
  "hiện đại ngày nay",
  "đóng vai trò quan trọng",
  "một cách toàn diện",
  "hơn nữa,",
  "cuối cùng,",
  "tổng kết lại",
  "có thể thấy rằng",
  "điều này cho thấy",
  "về cơ bản",
  "nhìn chung",
  "đáng chú ý",
  "đáng kể",
  "sâu sắc",
  "toàn diện",
  "tối ưu hóa",
  "bức tranh tổng thể",
  "mở ra triển vọng",
  "bước ngoặt",
  "then chốt",
  "đa dạng hóa",
  "bền vững",
  "đột phá",
  "cụ thể hóa",
  "nâng cao nhận thức",
];

export function countAiPhrases(text: string): number {
  const lower = text.toLowerCase();
  let count = 0;
  for (const phrase of AI_PHRASES_VI) {
    const p = phrase.toLowerCase();
    let idx = 0;
    while ((idx = lower.indexOf(p, idx)) !== -1) {
      count++;
      idx += p.length;
    }
  }
  return count;
}

export function aiPhraseScore(text: string, wordCount?: number): number {
  const words = wordCount ?? splitWords(text).length;
  if (words === 0) return 0;
  const hits = countAiPhrases(text);
  return Math.min(1, hits / Math.max(1, words / 80));
}

function splitWords(text: string): string[] {
  return text.split(/\s+/).filter((w) => w.length > 0);
}
