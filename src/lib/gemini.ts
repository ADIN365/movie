import "server-only";

import {
  GoogleGenerativeAI,
  HarmBlockThreshold,
  HarmCategory,
  type GenerationConfig,
  type SafetySetting,
} from "@google/generative-ai";

import { getEnv } from "@/lib/env";
import type { ContentType } from "@/lib/supabase/types";
import {
  pickLength,
  pickStartPattern,
} from "@/lib/prompts/review-templates";

const MODEL_NAME = "gemini-1.5-flash";
const MIN_REQUEST_INTERVAL_MS = 4000; // ≈15 RPM ceiling
const MIN_REVIEW_LENGTH = 300;
const MAX_ATTEMPTS = 3;

// =========================================================================
// Inputs
// =========================================================================
export interface ContentReviewInput {
  /** Stable identifier — used as the seed for prompt variation. */
  id: string;
  titleKo: string;
  year: number | null;
  type: ContentType;
  directors: string[];
  mainCast: string[];
  genres: string[];
  overview: string;
  runtime: number | null;
}

// =========================================================================
// Errors
// =========================================================================
class GeminiError extends Error {
  constructor(
    message: string,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = "GeminiError";
  }
}

// =========================================================================
// Throttle (module-level)
// =========================================================================
let lastRequestAt = 0;

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function throttle() {
  const elapsed = Date.now() - lastRequestAt;
  if (elapsed < MIN_REQUEST_INTERVAL_MS) {
    await sleep(MIN_REQUEST_INTERVAL_MS - elapsed);
  }
  lastRequestAt = Date.now();
}

// =========================================================================
// Client (lazy singleton)
// =========================================================================
let cachedModel: ReturnType<
  ReturnType<typeof getGenAI>["getGenerativeModel"]
> | null = null;

function getGenAI() {
  const env = getEnv();
  return new GoogleGenerativeAI(env.GEMINI_API_KEY);
}

function getModel() {
  if (cachedModel) return cachedModel;

  const generationConfig: GenerationConfig = {
    temperature: 0.85,
    topP: 0.9,
    maxOutputTokens: 2048,
  };

  const safetySettings: SafetySetting[] = [
    {
      category: HarmCategory.HARM_CATEGORY_HARASSMENT,
      threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
    },
    {
      category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
      threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
    },
    {
      category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
      threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
    },
    {
      category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
      threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
    },
  ];

  cachedModel = getGenAI().getGenerativeModel({
    model: MODEL_NAME,
    generationConfig,
    safetySettings,
  });
  return cachedModel;
}

// =========================================================================
// Banned-word check (post-generation safety net)
// =========================================================================
const BANNED_PATTERNS: RegExp[] = [
  /씨발|시발|좆|개새끼|병신|좆같|꺼져/i,
  /\b(?:fuck|shit|bitch|asshole)\b/i,
];

function containsBanned(text: string): boolean {
  return BANNED_PATTERNS.some((re) => re.test(text));
}

// =========================================================================
// Prompt construction
// =========================================================================
const TYPE_LABEL: Record<ContentType, string> = {
  movie: "영화",
  drama: "드라마",
  variety: "예능",
  anime: "애니메이션",
};

function buildPrompt(input: ContentReviewInput): string {
  const startPattern = pickStartPattern(input.id);
  const length = pickLength(input.id);

  const directors = input.directors.length ? input.directors.join(", ") : "정보 없음";
  const cast = input.mainCast.length ? input.mainCast.join(", ") : "정보 없음";
  const genres = input.genres.length ? input.genres.join(", ") : "정보 없음";
  const overview = input.overview?.trim() || "정보 없음";
  const runtime = input.runtime ? `${input.runtime}분` : "정보 없음";
  const year = input.year ?? "정보 없음";
  const typeLabel = TYPE_LABEL[input.type];

  return `당신은 한국의 영화·드라마 큐레이터로서 작품 해설을 작성합니다.

[작품 정보]
- 제목: ${input.titleKo}
- 연도: ${year}
- 종류: ${typeLabel}
- 감독: ${directors}
- 주연: ${cast}
- 장르: ${genres}
- 러닝타임: ${runtime}
- 공식 줄거리(참고용 원본): ${overview}

[작성 지침]
1. 첫 문장은 "${startPattern}" 접근으로 시작합니다.
2. 위 [작품 정보]에 명시되지 않은 사실(출연진, 제작 연도, 감독, 수상 내역 등)은 절대 추측하거나 새로 만들어 넣지 마세요. 정보가 부족하면 "정보가 공개되지 않았다" 식으로 우회합니다.
3. 공식 줄거리 문장을 그대로 옮기거나 의역만 한 수준으로 베끼지 마세요. 새로운 관점에서 재구성합니다.
4. 정치적 입장 표명, 종교 비교, 노골적 성적 묘사는 피합니다.
5. 평가는 양면적으로 — 장점 1개 이상과 한계/아쉬운 점 1개 이상을 모두 다룹니다.
6. 마지막 단락에 "비슷한 분위기의 추천 작품 1~2개"를 자연스러운 한 문장으로 포함합니다 (작품명만 언급, 작품 정보 추가 설명 금지).
7. 분량은 한국어 약 ${length}자(±50자) 분량으로 작성합니다.
8. 마크다운 헤더(#)·불릿(-)·리스트는 사용하지 않고 평문 단락으로만 작성합니다.

이제 위 지침을 모두 지켜 해설을 작성하세요. 메타 발언("아래는 해설입니다" 등) 없이 본문만 출력합니다.`;
}

// =========================================================================
// Public API
// =========================================================================
/**
 * Generates a 500–800자 Korean review for a content item.
 *
 * Returns null if the model fails to produce acceptable output after
 * MAX_ATTEMPTS retries (length too short or banned words detected).
 * Throws GeminiError for transport-level failures.
 */
export async function generateContentReview(
  input: ContentReviewInput,
): Promise<string | null> {
  const model = getModel();
  const prompt = buildPrompt(input);

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    await throttle();
    let text: string;
    try {
      const result = await model.generateContent(prompt);
      text = result.response.text().trim();
    } catch (err) {
      if (attempt === MAX_ATTEMPTS) {
        throw new GeminiError(
          `Gemini generation failed after ${MAX_ATTEMPTS} attempts`,
          err,
        );
      }
      continue;
    }

    if (text.length < MIN_REVIEW_LENGTH) continue;
    if (containsBanned(text)) continue;

    return text;
  }

  return null;
}

export { GeminiError };
