import { describe, expect, it } from "vitest";
import { resolveLlmConfig } from "@student-voice/style";

describe("api config", () => {
  it("uses deepseek when API key present", () => {
    const cfg = resolveLlmConfig({
      LLM_PROVIDER: "deepseek",
      LLM_API_KEY: "sk-test",
    } as NodeJS.ProcessEnv);
    expect(cfg.provider).toBe("deepseek");
    expect(cfg.model).toBe("deepseek-chat");
  });

  it("mock mode when LLM_MOCK set", () => {
    const cfg = resolveLlmConfig({ LLM_MOCK: "true" } as NodeJS.ProcessEnv);
    expect(cfg.provider).toBe("mock");
  });

  it("throws when no key on server without mock flag", () => {
    expect(() =>
      resolveLlmConfig({
        LLM_PROVIDER: "deepseek",
        VERCEL: "1",
      } as NodeJS.ProcessEnv),
    ).toThrow(/LLM_API_KEY/);
  });
});
