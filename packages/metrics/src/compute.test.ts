import { describe, expect, it } from "vitest";
import { computeBurstiness, computeMetrics } from "./compute.js";
import { checkBands, overallInBand } from "./bands.js";

describe("metrics", () => {
  it("computes burstiness for varied sentences", () => {
    const text =
      "Em thấy bài này khó. " +
      "Theo em thì phần lý thuyết ở chương 2 liên quan trực tiếp đến case study mà nhóm mình chọn, nên em viết dài một chút để giải thích rõ hơn. " +
      "Xong phần đó thì em tóm lại ngắn thôi.";
    expect(computeBurstiness(text)).toBeGreaterThan(2);
  });

  it("student-like sample passes most bands", () => {
    const sample = `Báo cáo này em làm theo yêu cầu của thầy ở tuần 5. Phần đầu em giới thiệu sơ qua về đề tài vì nhóm em chọn case ở công ty X — thực ra ban đầu em hơi phân vân giữa hai hướng nhưng sau khi họp nhóm thì mọi người thống nhất hướng này.

Ở phần phân tích, em tách làm hai mục: thị trường và nội bộ doanh nghiệp. Em không đi sâu số liệu quốc tế vì thời gian có hạn, chủ yếu dựa tài liệu môn và bài giảng tuần 3–4. Có chỗ em viết hơi dài, nhưng em muốn nêu rõ lý do nhóm chọn chỉ số A thay vì B.

Cuối bài em đưa vài hạn chế: dữ liệu chưa đủ, và phần khảo sát nhóm chưa làm được nhiều mẫu. Em nghĩ nếu có thêm 1–2 tuần thì phần kết luận sẽ chắc hơn.`;

    const metrics = computeMetrics(sample);
    const checks = checkBands(metrics);
    expect(metrics.wordCount).toBeGreaterThan(50);
    expect(metrics.aiPhraseScore).toBeLessThan(0.3);
    expect(overallInBand(checks) || checks.filter((c) => !c.inBand).length <= 1).toBe(
      true,
    );
  });
});
