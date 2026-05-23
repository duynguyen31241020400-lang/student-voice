"use client";

import { useCallback, useEffect, useState } from "react";

type Tab = "humanize" | "generate";
type Locale = "en" | "vi";
type Formality = "academic" | "casual";
type FieldType =
  | "bao_cao_mon_hoc"
  | "luận_văn_ngắn"
  | "email"
  | "tu_luan"
  | "reflection";

interface CustomSample {
  id: string;
  input: string;
  output: string;
  field: FieldType;
}

interface BandCheck {
  metric: string;
  value: number;
  inBand: boolean;
  message?: string;
}

interface ApiResult {
  text: string;
  metrics: {
    burstiness: number;
    aiPhraseScore: number;
    wordCount: number;
    sentenceCount: number;
  };
  bandChecks: BandCheck[];
  inBand: boolean;
  provider?: string;
  model?: string;
  usedMock?: boolean;
  warning?: string;
  styleTier?: string;
  styleTierLabel?: string;
}

const FIELDS_EN: { value: FieldType; label: string }[] = [
  { value: "bao_cao_mon_hoc", label: "Course report" },
  { value: "luận_văn_ngắn", label: "Short essay" },
  { value: "tu_luan", label: "Opinion essay" },
  { value: "email", label: "Email to prof" },
  { value: "reflection", label: "Reflection" },
];

const FIELDS_VI = FIELDS_EN.map((f) => ({
  ...f,
  label:
    f.value === "bao_cao_mon_hoc"
      ? "Báo cáo môn"
      : f.value === "luận_văn_ngắn"
        ? "Luận văn ngắn"
        : f.value === "tu_luan"
          ? "Tự luận"
          : f.value === "email"
            ? "Email"
            : "Reflection",
}));

const SAMPLES_KEY = "sv_custom_samples";

export default function StudentVoiceApp() {
  const [locale, setLocale] = useState<Locale>("en");
  const [formality, setFormality] = useState<Formality>("academic");
  const [tab, setTab] = useState<Tab>("humanize");
  const FIELDS = locale === "en" ? FIELDS_EN : FIELDS_VI;
  const t =
    locale === "en"
      ? {
          title: "Student Voice Writer",
          sub: "Undergraduate marketing voice — formal reports (from your PDFs), not casual blog tone.",
          formality: "Tone",
          academic: "Academic (course report)",
          casual: "Casual (conversational)",
          humanize: "Humanize",
          generate: "Write new",
          lang: "Language",
          type: "Assignment type",
          noise: "Style intensity (ISB decoding)",
          noiseHelp: "Low = safe · Mid = balanced · High = bolder wording",
          terms: "Keep discipline terms",
          words: "words",
          paste: "Paste AI / draft text",
          topic: "Topic",
          bullets: "Bullets — facts only (one per line)",
          runH: "Humanize",
          runG: "Write draft",
          loading: "Processing (multi-pass LLM)…",
          samples: "Your writing samples (teach the style)",
          samplesHelp:
            "Add 1–5 Before (AI/raw) → After (your real writing). Same assignment type works best.",
          before: "Before (input)",
          after: "After (your voice)",
          add: "Add sample",
          result: "Result",
          copy: "Copy",
          disclaimer:
            "Use with academic integrity. Generate mode: only put facts you trust in bullets.",
        }
      : {
          title: "Student Voice Writer",
          sub: "Giọng sinh viên năm 2 tiếng Việt — mọi đề tài.",
          humanize: "Humanize",
          generate: "Viết mới",
          lang: "Ngôn ngữ",
          formality: "Giọng",
          academic: "Học thuật (báo cáo)",
          casual: "Thân mật",
          type: "Loại bài",
          noise: "Cường độ giọng (decoding ISB)",
          noiseHelp: "Thấp = an toàn · Giữa = cân bằng · Cao = táo bạo hơn",
          terms: "Giữ thuật ngữ",
          words: "từ",
          paste: "Văn AI / thô",
          topic: "Đề bài",
          bullets: "Bullet — chỉ fact",
          runH: "Humanize",
          runG: "Viết bài",
          loading: "Đang xử lý…",
          samples: "Bài mẫu của bạn",
          samplesHelp:
            "Thêm 1–5 cặp Trước (AI) → Sau (bài bạn thật).",
          before: "Trước (input)",
          after: "Sau (giọng bạn)",
          add: "Thêm mẫu",
          result: "Kết quả",
          copy: "Copy",
          disclaimer: "Trung thực học thuật. Viết mới: chỉ fact trong bullet.",
        };
  const [field, setField] = useState<FieldType>("bao_cao_mon_hoc");
  const [noise, setNoise] = useState(0.38);
  const [preserveTerms, setPreserveTerms] = useState(true);
  const [targetWords, setTargetWords] = useState(300);

  const [inputText, setInputText] = useState("");
  const [topic, setTopic] = useState("");
  const [bullets, setBullets] = useState("");

  const [samples, setSamples] = useState<CustomSample[]>([]);
  const [newIn, setNewIn] = useState("");
  const [newOut, setNewOut] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ApiResult | null>(null);

  const [llmReady, setLlmReady] = useState<boolean | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAMPLES_KEY);
      if (raw) setSamples(JSON.parse(raw));
    } catch {
      /* ignore */
    }
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => setLlmReady(Boolean(d.llmReady)))
      .catch(() => setLlmReady(null));
  }, []);

  const saveSamples = useCallback((list: CustomSample[]) => {
    setSamples(list);
    localStorage.setItem(SAMPLES_KEY, JSON.stringify(list));
  }, []);

  function addSample() {
    if (!newIn.trim() || !newOut.trim()) return;
    const item: CustomSample = {
      id: `s_${Date.now()}`,
      input: newIn.trim(),
      output: newOut.trim(),
      field,
    };
    saveSamples([item, ...samples].slice(0, 5));
    setNewIn("");
    setNewOut("");
  }

  function removeSample(id: string) {
    saveSamples(samples.filter((s) => s.id !== id));
  }

  const customFewShots = samples.map((s) => ({
    id: s.id,
    field: s.field,
    input: s.input,
    output: s.output,
  }));

  async function run() {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const url =
        tab === "humanize" ? "/api/humanize" : "/api/generate";
      const body =
        tab === "humanize"
          ? {
              text: inputText,
              field,
              noiseLevel: noise,
              preserveTerms,
              targetWords,
              customFewShots,
              locale,
              formality: locale === "en" ? formality : "casual",
            }
          : {
              topic,
              bullets: bullets
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean),
              field,
              noiseLevel: noise,
              preserveTerms,
              targetWords,
              customFewShots,
              locale,
              formality: locale === "en" ? formality : "casual",
            };

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Lỗi server");
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Lỗi không xác định");
    } finally {
      setLoading(false);
    }
  }

  function copyOutput() {
    if (result?.text) navigator.clipboard.writeText(result.text);
  }

  return (
    <div className="app-shell">
      <header className="hero">
        <h1>{t.title}</h1>
        <p>{t.sub}</p>
      </header>

      {llmReady === false && (
        <div
          className="card"
          style={{ borderColor: "var(--warn)", marginBottom: 12 }}
        >
          <strong style={{ color: "var(--warn)" }}>
            LLM chưa cấu hình trên server
          </strong>
          <p style={{ margin: "8px 0 0", fontSize: "0.85rem", color: "var(--muted)" }}>
            Vercel → project student-voice → Settings → Environment Variables:
            Name phải đúng: <code>LLM_API_KEY</code> (value = sk-…),{" "}
            <code>LLM_MOCK</code>=<code>false</code>,{" "}
            <code>LLM_PROVIDER</code>=<code>deepseek</code> — không đặt tên{" "}
            <code>Deepseek</code> làm tên biến (trừ khi đã redeploy bản mới hỗ trợ
            alias). Sau đó bấm <strong>Redeploy</strong>.
          </p>
        </div>
      )}

      {result?.usedMock && (
        <div
          className="card"
          style={{ borderColor: "var(--warn)", marginBottom: 12 }}
        >
          <strong style={{ color: "var(--warn)" }}>Mock mode</strong>
          <p style={{ margin: "8px 0 0", fontSize: "0.85rem" }}>
            {result.warning}
          </p>
        </div>
      )}

      <div className="card" style={{ marginBottom: 12 }}>
        <label>{t.lang}</label>
        <div className="row">
          <button
            type="button"
            className={`tab ${locale === "en" ? "active" : ""}`}
            style={{ flex: "none", padding: "8px 16px" }}
            onClick={() => setLocale("en")}
          >
            English
          </button>
          <button
            type="button"
            className={`tab ${locale === "vi" ? "active" : ""}`}
            style={{ flex: "none", padding: "8px 16px" }}
            onClick={() => setLocale("vi")}
          >
            Tiếng Việt
          </button>
        </div>
        {locale === "en" && (
          <>
            <label style={{ marginTop: 12 }}>{t.formality}</label>
            <div className="row">
              <button
                type="button"
                className={`tab ${formality === "academic" ? "active" : ""}`}
                style={{ flex: "none", padding: "8px 16px" }}
                onClick={() => {
                  setFormality("academic");
                  if (noise > 0.4) setNoise(0.28);
                }}
              >
                {t.academic}
              </button>
              <button
                type="button"
                className={`tab ${formality === "casual" ? "active" : ""}`}
                style={{ flex: "none", padding: "8px 16px" }}
                onClick={() => setFormality("casual")}
              >
                {t.casual}
              </button>
            </div>
          </>
        )}
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab ${tab === "humanize" ? "active" : ""}`}
          onClick={() => setTab("humanize")}
        >
          {t.humanize}
        </button>
        <button
          type="button"
          className={`tab ${tab === "generate" ? "active" : ""}`}
          onClick={() => setTab("generate")}
        >
          {t.generate}
        </button>
      </div>

      <div className="card">
        <label>{t.type}</label>
        <select
          value={field}
          onChange={(e) => setField(e.target.value as FieldType)}
        >
          {FIELDS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>

        <label>
          {t.noise} ({noise.toFixed(2)})
        </label>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={noise}
          onChange={(e) => setNoise(Number(e.target.value))}
        />
        <p style={{ margin: "4px 0 12px", fontSize: "0.8rem", color: "var(--muted)" }}>
          {t.noiseHelp}
          {result?.styleTierLabel ? ` · ${result.styleTierLabel}` : ""}
        </p>

        <div className="row">
          <label className="check">
            <input
              type="checkbox"
              checked={preserveTerms}
              onChange={(e) => setPreserveTerms(e.target.checked)}
            />
            {t.terms}
          </label>
          <label className="check">
            ~{targetWords} {t.words}
            <input
              type="number"
              min={50}
              max={2500}
              value={targetWords}
              onChange={(e) => setTargetWords(Number(e.target.value))}
              style={{ width: 72, marginBottom: 0, marginLeft: 6 }}
            />
          </label>
        </div>

        {tab === "humanize" ? (
          <>
            <label>{t.paste}</label>
            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                locale === "en"
                  ? "Paste ChatGPT or overly polished draft..."
                  : "Dán đoạn ChatGPT hoặc bản nháp quá máy..."
              }
            />
          </>
        ) : (
          <>
            <label>{t.topic}</label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={
                locale === "en"
                  ? "e.g. Internship report at Company X"
                  : "VD: Báo cáo thực tập tại công ty X"
              }
            />
            <label>{t.bullets}</label>
            <textarea
              value={bullets}
              onChange={(e) => setBullets(e.target.value)}
              placeholder={
                locale === "en"
                  ? "2-month internship\nTask: data entry"
                  : "Thời gian 2 tháng\nNhiệm vụ: data entry"
              }
            />
          </>
        )}

        <button
          type="button"
          className="btn btn-primary"
          disabled={loading}
          onClick={run}
        >
          {loading && <span className="spinner" />}
          {loading
            ? t.loading
            : tab === "humanize"
              ? t.runH
              : t.runG}
        </button>
        {error && <p className="error">{error}</p>}
      </div>

      <details className="card collapsible" open={samples.length === 0}>
        <summary>📚 {t.samples}</summary>
        <p style={{ color: "var(--muted)", fontSize: "0.85rem", marginTop: 0 }}>
          {t.samplesHelp}
        </p>
        <label>{t.before}</label>
        <textarea
          value={newIn}
          onChange={(e) => setNewIn(e.target.value)}
          placeholder="Đoạn AI hoặc ý thô..."
          rows={3}
          style={{ minHeight: 60 }}
        />
        <label>{t.after}</label>
        <textarea
          value={newOut}
          onChange={(e) => setNewOut(e.target.value)}
          placeholder="Đoạn bạn tự viết, đúng giọng SV năm 2..."
          rows={4}
        />
        <button
          type="button"
          className="btn btn-secondary"
          onClick={addSample}
          disabled={!newIn.trim() || !newOut.trim() || samples.length >= 5}
        >
          + {t.add} ({samples.length}/5)
        </button>
        {samples.length > 0 && (
          <div className="samples-list" style={{ marginTop: 14 }}>
            {samples.map((s) => (
              <div key={s.id} className="sample-item">
                <header>
                  <span>{FIELDS.find((f) => f.value === s.field)?.label}</span>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: "4px 8px", fontSize: "0.75rem" }}
                    onClick={() => removeSample(s.id)}
                  >
                    Xóa
                  </button>
                </header>
                <div>
                  <strong>Trước:</strong> {s.input.slice(0, 80)}…
                </div>
                <div>
                  <strong>Sau:</strong> {s.output.slice(0, 80)}…
                </div>
              </div>
            ))}
          </div>
        )}
      </details>

      {result && (
        <div className="card">
          <label>{t.result}</label>
          <div className="output-box">{result.text}</div>
          <div className="row" style={{ marginTop: 12 }}>
            <button type="button" className="btn btn-secondary" onClick={copyOutput}>
              {t.copy}
            </button>
            {result.provider && (
              <span style={{ color: "var(--muted)", fontSize: "0.85rem" }}>
                {result.provider} / {result.model}
              </span>
            )}
          </div>
          <div className="metrics">
            <div className={`metric ${result.inBand ? "ok" : "bad"}`}>
              <span>Tổng thể</span>
              <strong>{result.inBand ? "Ổn" : "Chỉnh thêm"}</strong>
            </div>
            <div className="metric ok">
              <span>Burstiness</span>
              <strong>{result.metrics.burstiness.toFixed(1)}</strong>
            </div>
            <div className="metric ok">
              <span>AI phrase</span>
              <strong>
                {(result.metrics.aiPhraseScore * 100).toFixed(0)}%
              </strong>
            </div>
            <div className="metric ok">
              <span>Từ / câu</span>
              <strong>
                {result.metrics.wordCount} / {result.metrics.sentenceCount}
              </strong>
            </div>
          </div>
        </div>
      )}

      <p className="disclaimer">{t.disclaimer}</p>
    </div>
  );
}
