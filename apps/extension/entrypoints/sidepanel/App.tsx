import { useCallback, useEffect, useState } from "react";
import {
  applyDocRange,
  authStatus,
  fetchDocSelection,
  generate,
  getApiUrl,
  googleAuthUrl,
  humanize,
  sendFeedback,
  type FieldType,
  type Formality,
  type Locale,
  type PipelineResponse,
} from "../../utils/api";
import { bgCaptureSelection, bgGetContext } from "../../utils/background-client";
import { pushHistory, loadHistory, type HistoryItem } from "../../utils/history";
import { parseDocIdFromUrl } from "../../utils/doc";
import { STORAGE, type TabContext } from "../../utils/storage-keys";
import { DiffPreview } from "../../components/DiffPreview";
import { MetricsCard } from "../../components/MetricsCard";

type Tab = "generate" | "humanize";

const FIELDS: { value: FieldType; label: string }[] = [
  { value: "bao_cao_mon_hoc", label: "Báo cáo môn" },
  { value: "luận_văn_ngắn", label: "Luận văn ngắn" },
  { value: "tu_luan", label: "Tự luận" },
  { value: "email", label: "Email thầy" },
  { value: "reflection", label: "Reflection" },
];

export default function App() {
  const [locale, setLocale] = useState<Locale>("en");
  const [formality, setFormality] = useState<Formality>("academic");
  const [tab, setTab] = useState<Tab>("humanize");
  const [field, setField] = useState<FieldType>("bao_cao_mon_hoc");
  const [noise, setNoise] = useState(0.35);
  const [preserveTerms, setPreserveTerms] = useState(true);
  const [targetWords, setTargetWords] = useState(300);

  const [topic, setTopic] = useState("");
  const [bullets, setBullets] = useState("");
  const [inputText, setInputText] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PipelineResponse | null>(null);
  const [sourceText, setSourceText] = useState("");

  const [email, setEmail] = useState<string | null>(null);
  const [docId, setDocId] = useState<string | null>(null);
  const [docRange, setDocRange] = useState<{
    startIndex: number;
    endIndex: number;
  } | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [suggestedNoise, setSuggestedNoise] = useState<number | null>(null);

  const refreshAuth = useCallback(async () => {
    try {
      const s = await authStatus();
      setEmail(s.authenticated ? s.email : null);
    } catch {
      setEmail(null);
    }
  }, []);

  const refreshTab = useCallback(async () => {
    const [t] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (t?.url?.includes("docs.google.com")) {
      setDocId(parseDocIdFromUrl(t.url));
    } else {
      setDocId(null);
    }
  }, []);

  const syncFromBackground = useCallback(async () => {
    const { pendingText, tabContext } = await bgGetContext();
    if (pendingText.trim()) setInputText(pendingText);
    if (tabContext?.docId) setDocId(tabContext.docId);
    else await refreshTab();
  }, [refreshTab]);

  useEffect(() => {
    refreshAuth();
    refreshTab();
    void syncFromBackground();
    loadHistory().then(setHistory);

    const onStorage = (
      changes: Record<string, chrome.storage.StorageChange>,
      area: string,
    ) => {
      if (area !== "session") return;
      if (changes[STORAGE.pendingText]?.newValue != null) {
        setInputText(String(changes[STORAGE.pendingText].newValue));
      }
      if (changes[STORAGE.tabContext]?.newValue != null) {
        const ctx = changes[STORAGE.tabContext].newValue as TabContext;
        setDocId(ctx.docId);
      }
    };
    chrome.storage.onChanged.addListener(onStorage);
    return () => chrome.storage.onChanged.removeListener(onStorage);
  }, [refreshAuth, refreshTab, syncFromBackground]);

  async function pullSelection() {
    setError(null);
    const text = await bgCaptureSelection();
    if (!text.trim()) {
      setError("Bôi đen đoạn văn trên trang trước, rồi bấm lại.");
      return;
    }
    setInputText(text);
    setSourceText(text);
  }

  async function pullFromDocs() {
    if (!docId) {
      setError("Mở Google Docs trước (tab đang active).");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const range = await fetchDocSelection(docId, docRange ?? undefined);
      setInputText(range.text);
      setSourceText(range.text);
      setDocRange({ startIndex: range.startIndex, endIndex: range.endIndex });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Lỗi Docs");
    } finally {
      setLoading(false);
    }
  }

  async function runPipeline() {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      let res: PipelineResponse;
      if (tab === "humanize") {
        if (!inputText.trim()) throw new Error("Nhập hoặc lấy văn từ Docs");
        setSourceText(inputText);
        res = await humanize({
          text: inputText,
          field,
          noiseLevel: noise,
          preserveTerms,
          targetWords,
          locale,
          formality: locale === "en" ? formality : "casual",
        });
      } else {
        const bl = bullets
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean);
        if (!topic.trim()) throw new Error("Nhập đề bài");
        if (bl.length === 0) throw new Error("Nhập bullet fact");
        setSourceText(`${topic}\n${bullets}`);
        res = await generate({
          topic,
          bullets: bl,
          field,
          noiseLevel: noise,
          preserveTerms,
          targetWords,
          locale,
          formality: locale === "en" ? formality : "casual",
        });
      }
      setResult(res);
      await pushHistory({
        mode: tab,
        preview: res.text.slice(0, 80),
        output: res.text,
      });
      setHistory(await loadHistory());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Lỗi");
    } finally {
      setLoading(false);
    }
  }

  async function copyResult() {
    if (!result?.text) return;
    await navigator.clipboard.writeText(result.text);
  }

  async function applyToDocs() {
    if (!result?.text || !docId || !docRange) {
      setError("Cần Doc + vùng chọn (dùng Lấy từ Docs trước)");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await applyDocRange({
        documentId: docId,
        startIndex: docRange.startIndex,
        endIndex: docRange.endIndex,
        text: result.text,
      });
      setInputText(result.text);
      setDocRange({
        startIndex: docRange.startIndex,
        endIndex: docRange.startIndex + result.text.length,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Apply thất bại — dùng Copy");
    } finally {
      setLoading(false);
    }
  }

  async function onFeedback(rating: "up" | "down") {
    if (!result) return;
    const fb = await sendFeedback({
      rating,
      mode: tab,
      field,
      noiseLevel: noise,
      snippet: result.text.slice(0, 200),
    });
    if (fb.suggestedNoise != null) setSuggestedNoise(fb.suggestedNoise);
  }

  return (
    <div className="app">
      <h1>Student Voice</h1>
      <div className="auth-bar">
        <span>{email ? email : "Chưa đăng nhập Google"}</span>
        <button
          type="button"
          className="secondary"
          onClick={() => chrome.tabs.create({ url: googleAuthUrl() })}
        >
          {email ? "Đổi tài khoản" : "Đăng nhập"}
        </button>
      </div>
      <p className="disclaimer">
        Dùng trung thực học thuật. API: {getApiUrl()} — LLM rẻ (DeepSeek/Groq).
      </p>

      <div className="row" style={{ marginBottom: 8 }}>
        <button
          type="button"
          className={`tab ${locale === "en" ? "active" : ""}`}
          style={{ flex: "none", padding: "6px 12px" }}
          onClick={() => setLocale("en")}
        >
          EN
        </button>
        <button
          type="button"
          className={`tab ${locale === "vi" ? "active" : ""}`}
          style={{ flex: "none", padding: "6px 12px" }}
          onClick={() => setLocale("vi")}
        >
          VI
        </button>
      </div>

      {locale === "en" && (
        <div className="row" style={{ marginBottom: 8 }}>
          <button
            type="button"
            className={`tab ${formality === "academic" ? "active" : ""}`}
            style={{ flex: "none", padding: "6px 10px", fontSize: 11 }}
            onClick={() => {
              setFormality("academic");
              if (noise > 0.4) setNoise(0.28);
            }}
          >
            Academic
          </button>
          <button
            type="button"
            className={`tab ${formality === "casual" ? "active" : ""}`}
            style={{ flex: "none", padding: "6px 10px", fontSize: 11 }}
            onClick={() => setFormality("casual")}
          >
            Casual
          </button>
        </div>
      )}

      <div className="tabs">
        <button
          type="button"
          className={`tab ${tab === "humanize" ? "active" : ""}`}
          onClick={() => setTab("humanize")}
        >
          Humanize
        </button>
        <button
          type="button"
          className={`tab ${tab === "generate" ? "active" : ""}`}
          onClick={() => setTab("generate")}
        >
          Viết mới
        </button>
      </div>

      <label>Loại bài</label>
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

      <label>Noise ({noise.toFixed(2)})</label>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={noise}
        onChange={(e) => setNoise(Number(e.target.value))}
      />
      {suggestedNoise != null && (
        <p style={{ color: "var(--warn)", fontSize: 11 }}>
          Gợi ý từ feedback: thử noise ≈ {suggestedNoise}
        </p>
      )}

      <div className="row">
        <label className="inline">
          <input
            type="checkbox"
            checked={preserveTerms}
            onChange={(e) => setPreserveTerms(e.target.checked)}
          />
          Giữ thuật ngữ
        </label>
        <label className="inline">
          ~{targetWords} từ
          <input
            type="number"
            min={50}
            max={2000}
            value={targetWords}
            onChange={(e) => setTargetWords(Number(e.target.value))}
            style={{ width: 64 }}
          />
        </label>
      </div>

      {tab === "generate" ? (
        <>
          <label>Đề bài</label>
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="VD: Báo cáo thực tập tại công ty X"
          />
          <label>Bullet (chỉ fact, mỗi dòng 1 ý)</label>
          <textarea
            value={bullets}
            onChange={(e) => setBullets(e.target.value)}
            placeholder="- 2 tháng&#10;- Nhiệm vụ data entry"
          />
        </>
      ) : (
        <>
          <div className="row">
            <button
              type="button"
              className="secondary"
              disabled={loading}
              onClick={pullSelection}
            >
              Lấy bôi đen
            </button>
            <button
              type="button"
              className="secondary"
              disabled={loading || !docId}
              onClick={pullFromDocs}
            >
              Lấy từ Docs
            </button>
          </div>
          <span style={{ fontSize: 11, color: "var(--muted)", display: "block", marginBottom: 8 }}>
            {docId
              ? `Google Doc …${docId.slice(-8)} — hoặc chuột phải → Humanize`
              : "Bôi đen trên trang → Lấy bôi đen / chuột phải → Humanize"}
          </span>
          <label>Văn AI / thô</label>
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Dán đoạn cần humanize..."
          />
        </>
      )}

      <button
        type="button"
        className="primary"
        disabled={loading}
        onClick={runPipeline}
      >
        {loading ? "Đang xử lý…" : tab === "humanize" ? "Humanize" : "Viết"}
      </button>

      {error && <p className="error">{error}</p>}

      {result && (
        <>
          <MetricsCard
            metrics={result.metrics}
            bandChecks={result.bandChecks}
            inBand={result.inBand}
            provider={result.provider}
            model={result.model}
          />
          <label>Preview</label>
          <DiffPreview before={sourceText} after={result.text} />
          <textarea value={result.text} readOnly rows={6} />
          <div className="row">
            <button type="button" className="secondary" onClick={copyResult}>
              Copy
            </button>
            <button
              type="button"
              className="primary"
              disabled={!docId || !docRange}
              onClick={applyToDocs}
            >
              Apply Docs
            </button>
          </div>
          <div className="feedback">
            <button type="button" className="secondary" onClick={() => onFeedback("up")}>
              👍
            </button>
            <button type="button" className="secondary" onClick={() => onFeedback("down")}>
              👎
            </button>
          </div>
        </>
      )}

      {history.length > 0 && (
        <>
          <label>Lịch sử (session)</label>
          {history.map((h) => (
            <div
              key={h.id}
              className="history-item"
              onClick={() => {
                setResult({
                  text: h.output,
                  metrics: result?.metrics ?? {
                    wordCount: 0,
                    sentenceCount: 0,
                    burstiness: 0,
                    typeTokenRatio: 0,
                    aiPhraseCount: 0,
                    aiPhraseScore: 0,
                    avgSentenceLength: 0,
                  },
                  bandChecks: result?.bandChecks ?? [],
                  inBand: true,
                });
                setSourceText(h.preview);
              }}
            >
              [{h.mode}] {h.preview}…
            </div>
          ))}
        </>
      )}
    </div>
  );
}
