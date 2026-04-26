// Deterministic prompt-variation tables for content reviews.
// Selection is driven by a hash of content.id so the same item always gets
// the same opening, but the corpus of reviews stays varied across the catalog.

export const REVIEW_START_PATTERNS = [
  "작품의 인상부터",
  "연출 스타일 분석으로",
  "주연 배우 중심으로",
  "장르적 특징으로",
  "시대 배경으로",
  "감독 필모그래피 맥락으로",
  "비슷한 작품과 비교로",
  "관전 포인트 중심으로",
] as const;

export type ReviewStartPattern = (typeof REVIEW_START_PATTERNS)[number];

export const REVIEW_LENGTH_VARIANTS = [500, 650, 800] as const;
export type ReviewLength = (typeof REVIEW_LENGTH_VARIANTS)[number];

/**
 * Stable djb2 hash. Same input → same output across runs and processes.
 * Math.abs guards against the sign bit; sufficient for index selection.
 */
export function stableHash(input: string): number {
  let h = 5381;
  for (let i = 0; i < input.length; i++) {
    h = (h << 5) + h + input.charCodeAt(i);
    h |= 0; // keep 32-bit
  }
  return Math.abs(h);
}

export function pickStartPattern(seed: string): ReviewStartPattern {
  return REVIEW_START_PATTERNS[stableHash(seed) % REVIEW_START_PATTERNS.length];
}

export function pickLength(seed: string): ReviewLength {
  // Use a different rotation of the hash so length and pattern aren't correlated.
  const h = stableHash(`L:${seed}`);
  return REVIEW_LENGTH_VARIANTS[h % REVIEW_LENGTH_VARIANTS.length];
}
