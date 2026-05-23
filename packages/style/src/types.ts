export type Locale = "vi" | "en";

/** casual = conversational sophomore; academic = formal undergrad report/essay */
export type Formality = "casual" | "academic";

export type FieldType =
  | "bao_cao_mon_hoc"
  | "luận_văn_ngắn"
  | "email"
  | "tu_luan"
  | "reflection";

export interface StyleRubric {
  version: string;
  persona: string;
  register: string;
  sentence_length: { min: number; max: number; burstiness: string };
  connectors: string[];
  avoid_phrases: string[];
  error_budget: { typos: number; comma: number; redundancy: number };
  noise_level: number;
  field: FieldType;
  locale?: Locale;
  formality?: Formality;
  avoid_informal?: string[];
}

export interface FewShotSample {
  id: string;
  field: FieldType;
  input: string;
  output: string;
}

export interface PipelineOptions {
  field: FieldType;
  noiseLevel: number;
  preserveTerms: boolean;
  targetWords?: number;
  customFewShots?: FewShotSample[];
  /** Ngôn ngữ output — mặc định en nếu không truyền (tối ưu tiếng Anh) */
  locale?: Locale;
  /** academic = giọng báo cáo marketing (từ mẫu PDF của bạn); casual = hội thoại hơn */
  formality?: Formality;
}

export interface GenerateInput {
  topic: string;
  bullets: string[];
  options: PipelineOptions;
}

export interface HumanizeInput {
  text: string;
  options: PipelineOptions;
}

export type StyleTier = "safe" | "balanced" | "bolder";

export interface PipelineResult {
  text: string;
  passes: { name: string; output: string }[];
  metrics: import("@student-voice/metrics").StyleMetrics;
  bandChecks: import("@student-voice/metrics").BandCheck[];
  inBand: boolean;
  /** Decoding tier derived from noise slider (ISB-calibrated sampling) */
  styleTier?: StyleTier;
}
