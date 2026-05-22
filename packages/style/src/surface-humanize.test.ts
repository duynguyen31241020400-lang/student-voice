import { describe, expect, it } from "vitest";
import { surfaceHumanize } from "./surface-humanize.js";
import { getDefaultRubric } from "./rubric.js";
import { aiPhraseScore } from "@student-voice/metrics";

describe("surfaceHumanize", () => {
  it("scrubs common AI phrases", () => {
    const raw =
      "Tóm lại, giáo dục đóng vai trò quan trọng trong bối cảnh hiện đại. Không những vậy mà còn toàn diện.";
    const out = surfaceHumanize(raw, getDefaultRubric("vi"), 0.4);
    expect(out.toLowerCase()).not.toContain("tóm lại");
    expect(aiPhraseScore(out)).toBeLessThan(aiPhraseScore(raw));
  });
});
