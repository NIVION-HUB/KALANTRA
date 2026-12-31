import type {
  EvidenceClaim,
  NarrativeCitationSpan,
  NarrativeReconstruction,
} from "@/types/kalantra";

const PARTISAN_FLAG_PATTERNS: { pattern: RegExp; reason: string }[] = [
  {
    pattern: /\b(barbaric|evil|savage|fanatic|terrorist|traitors?|heroes|glorious victory)\b/i,
    reason: "Avoid partisan or loaded adjectives; attribute viewpoints calmly to sources.",
  },
  {
    pattern: /\b(obviously|undeniably|proved forever|clearly superior|fake myth)\b/i,
    reason: "Avoid editorial certainty over contested points; use evidence-graded phrasing.",
  },
];

export interface ToneLintResult {
  passed: boolean;
  warnings: { term: string; reason: string }[];
}

export function lintNeutralityTone(text: string): ToneLintResult {
  const warnings: { term: string; reason: string }[] = [];
  for (const rule of PARTISAN_FLAG_PATTERNS) {
    const match = text.match(rule.pattern);
    if (match) {
      warnings.push({ term: match[0], reason: rule.reason });
    }
  }
  return {
    passed: warnings.length === 0,
    warnings,
  };
}

export interface CitationVerificationResult {
  valid: boolean;
  verifierScore: number;
  uncoveredSentences: number[];
  invalidClaimIds: number[];
  toneWarnings: { term: string; reason: string }[];
}

/**
 * Verifies that every sentence span in a synthesized narrative reconstruction
 * maps strictly to verified, published EvidenceClaim rows and passes neutrality checks.
 */
export function verifyNarrativeCitations(
  spans: NarrativeCitationSpan[],
  verifiedClaims: EvidenceClaim[]
): CitationVerificationResult {
  if (spans.length === 0) {
    return {
      valid: false,
      verifierScore: 0,
      uncoveredSentences: [0],
      invalidClaimIds: [],
      toneWarnings: [],
    };
  }

  const claimIds = new Set(verifiedClaims.map((c) => c.id));
  const uncoveredSentences: number[] = [];
  const invalidClaimIds: number[] = [];
  const toneWarnings: { term: string; reason: string }[] = [];

  for (const span of spans) {
    if (!span.claimIds || span.claimIds.length === 0) {
      uncoveredSentences.push(span.sentenceIndex);
    } else {
      for (const cid of span.claimIds) {
        if (!claimIds.has(cid)) {
          invalidClaimIds.push(cid);
        }
      }
    }

    const tone = lintNeutralityTone(span.text);
    if (!tone.passed) {
      toneWarnings.push(...tone.warnings);
    }
  }

  const coveredCount = spans.length - uncoveredSentences.length;
  const rawScore =
    invalidClaimIds.length > 0 || toneWarnings.length > 0
      ? Math.min(0.9, coveredCount / spans.length)
      : coveredCount / spans.length;

  const valid =
    uncoveredSentences.length === 0 &&
    invalidClaimIds.length === 0 &&
    toneWarnings.length === 0;

  return {
    valid,
    verifierScore: Number(rawScore.toFixed(3)),
    uncoveredSentences,
    invalidClaimIds,
    toneWarnings,
  };
}

/**
 * Deterministically builds a citation-locked narrative reconstruction from ordered
 * verified EvidenceClaims when no external LLM synthesis is run.
 */
export function buildDeterministicNarrative(
  eventId: number,
  perspectiveId: number | null,
  claims: EvidenceClaim[]
): NarrativeReconstruction | null {
  const scoped = claims
    .filter((c) => c.eventId === eventId && c.perspectiveId === perspectiveId)
    .sort((a, b) => a.claimOrder - b.claimOrder);

  if (scoped.length === 0) return null;

  const spans: NarrativeCitationSpan[] = scoped.map((claim, idx) => ({
    sentenceIndex: idx,
    text: claim.claimText.trim().endsWith(".")
      ? claim.claimText.trim()
      : `${claim.claimText.trim()}.`,
    claimIds: [claim.id],
    sourceIds: [claim.sourceId],
  }));

  const verification = verifyNarrativeCitations(spans, scoped);
  const narrativeMarkdown = spans
    .map((s) => `${s.text} [${s.sourceIds.map((id) => `S${id}`).join(", ")}]`)
    .join(" ");

  return {
    id: perspectiveId == null ? eventId * 100 : eventId * 100 + perspectiveId,
    eventId,
    perspectiveId,
    narrativeMarkdown,
    citationMap: spans,
    aiAssisted: false,
    aiDisclosureLabel: null,
    verifierScore: verification.verifierScore,
    status: verification.valid ? "published" : "draft",
  };
}
