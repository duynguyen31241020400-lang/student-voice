/**
 * LLM client — OpenAI-compatible API, mặc định provider rẻ.
 * deepseek | groq | openrouter | openai
 */

export type LlmProvider = "deepseek" | "groq" | "openrouter" | "openai" | "mock";

export interface LlmConfig {
  provider: LlmProvider;
  apiKey: string;
  model: string;
  baseUrl: string;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

const PROVIDER_DEFAULTS: Record<
  Exclude<LlmProvider, "mock">,
  { baseUrl: string; model: string }
> = {
  deepseek: {
    baseUrl: "https://api.deepseek.com",
    model: "deepseek-chat",
  },
  groq: {
    baseUrl: "https://api.groq.com/openai/v1",
    model: "llama-3.1-8b-instant",
  },
  openrouter: {
    baseUrl: "https://openrouter.ai/api/v1",
    model: "deepseek/deepseek-chat",
  },
  openai: {
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
  },
};

export function resolveLlmConfig(env: NodeJS.ProcessEnv = process.env): LlmConfig {
  const provider = (env.LLM_PROVIDER ?? "deepseek") as LlmProvider;

  const apiKey =
    env.LLM_API_KEY ??
    env.DEEPSEEK_API_KEY ??
    env.Deepseek ?? // alias hay gõ nhầm trên Vercel
    env.DEEPSEEK_KEY ??
    env.GROQ_API_KEY ??
    env.OPENROUTER_API_KEY ??
    env.OPENAI_API_KEY ??
    "";

  const mockAllowed =
    env.LLM_MOCK === "true" || env.ALLOW_MOCK_WITHOUT_KEY === "true";

  if (provider === "mock" || (!apiKey && mockAllowed)) {
    return {
      provider: "mock",
      apiKey: "",
      model: "mock",
      baseUrl: "",
    };
  }

  if (!apiKey) {
    throw new Error(
      "LLM_API_KEY chưa cấu hình trên server. Vào Vercel → Settings → Environment Variables → thêm LLM_API_KEY, LLM_MOCK=false, rồi Redeploy.",
    );
  }

  const defaults = PROVIDER_DEFAULTS[provider as keyof typeof PROVIDER_DEFAULTS];
  if (!defaults) {
    throw new Error(`Unknown LLM_PROVIDER: ${provider}`);
  }

  return {
    provider,
    apiKey,
    model: env.LLM_MODEL ?? defaults.model,
    baseUrl: (env.LLM_BASE_URL ?? defaults.baseUrl).replace(/\/$/, ""),
  };
}

export interface ChatOptions {
  temperature?: number;
  maxTokens?: number;
  top_p?: number;
  top_k?: number;
  frequency_penalty?: number;
  presence_penalty?: number;
}

export async function chatCompletion(
  prompt: string,
  config?: LlmConfig,
  options?: ChatOptions,
): Promise<string> {
  const cfg = config ?? resolveLlmConfig();

  if (cfg.provider === "mock" || !cfg.apiKey) {
    return mockTransform(prompt);
  }

  const url = `${cfg.baseUrl}/chat/completions`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${cfg.apiKey}`,
  };

  if (cfg.provider === "openrouter") {
    headers["HTTP-Referer"] = "https://student-voice.local";
    headers["X-Title"] = "Student Voice Writer";
  }

  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: cfg.model,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: options?.temperature ?? 0.75,
      top_p: options?.top_p ?? 0.9,
      ...(options?.top_k != null ? { top_k: options.top_k } : {}),
      frequency_penalty: options?.frequency_penalty ?? 0.3,
      presence_penalty: options?.presence_penalty ?? 0.1,
      max_tokens: options?.maxTokens ?? 4096,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`LLM ${cfg.provider} error ${res.status}: ${err.slice(0, 500)}`);
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error("LLM returned empty content");
  return content;
}

/** Lấy khối cuối sau nhãn (tránh bắt nhầm few-shot INPUT phía trên) */
function extractLastBlock(prompt: string, labels: string[]): string {
  let best = "";
  let bestIndex = -1;
  for (const label of labels) {
    const re = new RegExp(
      `${label}:\\s*([\\s\\S]*?)(?=\\n\\n(?:PASS |### |TOPIC:|ĐỀ BÀI:|BULLET|BULLETS:|FACT BULLETS:)|$)`,
      "gi",
    );
    let m: RegExpExecArray | null;
    while ((m = re.exec(prompt)) !== null) {
      if (m.index >= bestIndex) {
        bestIndex = m.index;
        best = m[1].trim();
      }
    }
  }
  return best;
}

/** Deterministic mock when LLM_MOCK=true — for local dev/tests only */
function mockTransform(prompt: string): string {
  const base =
    extractLastBlock(prompt, [
      "DRAFT",
      "CONTENT",
      "NỘI DUNG",
      "ORIGINAL INPUT",
      "INPUT",
    ]) ||
    extractLastBlock(prompt, ["TOPIC", "ĐỀ BÀI"]);

  if (!base) {
    throw new Error(
      "Mock LLM: không trích được nội dung từ prompt. Tắt LLM_MOCK và cấu hình LLM_API_KEY trên Vercel.",
    );
  }

  const isVi = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(
    base,
  );

  if (isVi) {
    let out = base
      .replace(/Tóm lại,/gi, "Cuối phần này,")
      .replace(/Không những/gi, "Không chỉ")
      .replace(/trong bối cảnh hiện đại/gi, "hiện nay")
      .replace(/đóng vai trò quan trọng/gi, "ảnh hưởng khá nhiều")
      .replace(/toàn diện/gi, "đủ phần nào");
    if (!/\b(em|theo em)\b/i.test(out)) {
      out = `Theo em, ${out.charAt(0).toLowerCase()}${out.slice(1)}`;
    }
    return out;
  }

  let out = base
    .replace(/In conclusion,?\s*/gi, "So ")
    .replace(/Furthermore,?\s*/gi, "Also ")
    .replace(/Moreover,?\s*/gi, "And ")
    .replace(/It is important to note that\s*/gi, "")
    .replace(/plays a crucial role/gi, "matters a lot")
    .replace(/holistic/gi, "overall")
    .replace(/leverage/gi, "use")
    .replace(/delve into/gi, "look at")
    .replace(/utilize/gi, "use");
  if (!/\b(I|I'm|we)\b/i.test(out)) {
    out = `I think ${out.charAt(0).toLowerCase()}${out.slice(1)}`;
  }
  return out;
}
