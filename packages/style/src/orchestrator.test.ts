import { describe, expect, it } from "vitest";
import { humanize, generate } from "./orchestrator.js";
import { resolveLlmConfig } from "./llm.js";

const mockLlm = resolveLlmConfig({ LLM_MOCK: "true" } as NodeJS.ProcessEnv);

describe("orchestrator mock", () => {
  it("humanize removes obvious AI phrases", async () => {
    const input =
      "Tóm lại, giáo dục đại học đóng vai trò quan trọng trong bối cảnh hiện đại. Không những vậy sinh viên cần học một cách toàn diện.";
    const result = await humanize(
      {
        text: input,
        options: {
          field: "tu_luan",
          noiseLevel: 0.3,
          preserveTerms: true,
          locale: "vi",
        },
      },
      mockLlm,
    );
    expect(result.text.length).toBeGreaterThan(20);
    expect(result.text.toLowerCase()).not.toContain("tóm lại,");
    expect(result.metrics.wordCount).toBeGreaterThan(5);
  });

  it("generate returns text from topic", async () => {
    const result = await generate(
      {
        topic: "Báo cáo thực tập tại công ty X",
        bullets: ["Thời gian 2 tháng", "Nhiệm vụ: hỗ trợ data entry"],
        options: {
          field: "bao_cao_mon_hoc",
          noiseLevel: 0.35,
          preserveTerms: true,
          targetWords: 150,
          locale: "en",
        },
      },
      mockLlm,
    );
    expect(result.text.length).toBeGreaterThan(20);
    expect(result.passes.length).toBeGreaterThanOrEqual(1);
  });
});
