import { describe, expect, it } from "vitest";
import { computeMetrics, checkBands } from "@student-voice/metrics";
import { humanize } from "./orchestrator.js";
import { resolveLlmConfig } from "./llm.js";

const mockLlm = resolveLlmConfig({ LLM_MOCK: "true" } as NodeJS.ProcessEnv);

const GOLDEN_INPUTS = [
  {
    name: "bao_cao_ai",
    text: "Dự án đã hoàn thành đúng tiến độ và đạt các KPI đề ra một cách toàn diện.",
    field: "bao_cao_mon_hoc" as const,
  },
  {
    name: "tu_luan_ai",
    text: "Tóm lại, công nghệ AI đang thay đổi giáo dục trong bối cảnh hiện đại.",
    field: "tu_luan" as const,
  },
  {
    name: "email_ai",
    text: "Kính gửi thầy, em xin phép nộp bài muộn. Em cam kết hoàn thành.",
    field: "email" as const,
  },
  {
    name: "reflection_ai",
    text: "Qua môn học em đã phát triển kỹ năng làm việc nhóm. Đây là bài học quý giá.",
    field: "reflection" as const,
  },
  {
    name: "swot_ai",
    text: "Phân tích SWOT cho thấy cần cân nhắc toàn diện các yếu tố.",
    field: "bao_cao_mon_hoc" as const,
  },
];

describe("golden cases", () => {
  for (const g of GOLDEN_INPUTS) {
    it(`processes ${g.name} with low AI score`, async () => {
      const result = await humanize(
        {
          text: g.text,
          options: {
            field: g.field,
            noiseLevel: 0.35,
            preserveTerms: true,
            locale: "vi",
          },
        },
        mockLlm,
      );
      expect(result.metrics.aiPhraseScore).toBeLessThan(0.35);
      expect(result.text).not.toBe(g.text);
    });
  }

  it("reference student sample fits bands", () => {
    const sample = `Báo cáo này em làm theo yêu cầu tuần 5. Phần đầu em giới thiệu case công ty X — thực ra ban đầu nhóm hơi phân vân nhưng sau họp thì chốt hướng này.

Ở phần phân tích em tách thị trường và nội bộ. Em không kéo số liệu quốc tế vì thời gian hạn, chủ yếu tài liệu môn tuần 3–4. Có đoạn em viết dài vì muốn giải thích vì sao chọn chỉ số A.

Cuối bài em ghi hạn chế: khảo sát ít mẫu. Em nghĩ thêm 1–2 tuần thì kết luận chắc hơn.`;
    const metrics = computeMetrics(sample);
    const checks = checkBands(metrics);
    const failed = checks.filter((c) => !c.inBand);
    expect(failed.length).toBeLessThanOrEqual(1);
  });
});
