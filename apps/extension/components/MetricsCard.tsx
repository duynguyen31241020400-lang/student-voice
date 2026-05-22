import type { BandCheck, StyleMetrics } from "../utils/api";

interface Props {
  metrics: StyleMetrics;
  bandChecks: BandCheck[];
  inBand: boolean;
  provider?: string;
  model?: string;
}

export function MetricsCard({ metrics, bandChecks, inBand, provider, model }: Props) {
  const burst = bandChecks.find((c) => c.metric === "burstiness");
  const ai = bandChecks.find((c) => c.metric === "aiPhraseScore");

  return (
    <div className="metrics">
      <div className={`metric ${inBand ? "ok" : "bad"}`}>
        <span>Tổng thể</span>
        <strong>{inBand ? "Ổn" : "Cần chỉnh"}</strong>
      </div>
      <div className={`metric ${burst?.inBand ? "ok" : "bad"}`}>
        <span>Burstiness</span>
        <strong>{metrics.burstiness.toFixed(1)}</strong>
      </div>
      <div className={`metric ${ai?.inBand ? "ok" : "bad"}`}>
        <span>AI phrase</span>
        <strong>{(metrics.aiPhraseScore * 100).toFixed(0)}%</strong>
      </div>
      <div className="metric ok">
        <span>Từ / câu</span>
        <strong>
          {metrics.wordCount} / {metrics.sentenceCount}
        </strong>
      </div>
      {(provider || model) && (
        <div className="metric" style={{ gridColumn: "1 / -1" }}>
          <span>LLM</span>
          <strong>
            {provider}/{model}
          </strong>
        </div>
      )}
      {bandChecks
        .filter((c) => c.message)
        .map((c) => (
          <div key={c.metric} className="metric bad" style={{ gridColumn: "1 / -1" }}>
            <span>{c.metric}</span>
            <strong>{c.message}</strong>
          </div>
        ))}
    </div>
  );
}
